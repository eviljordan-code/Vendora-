import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { db } from './db.js';
import { User, Seller } from '../types/index.js';

export const AUTHORIZED_OWNER_EMAIL = 'antonioelyudo@gmail.com';

export interface AuthenticatedRequest extends Request {
  user?: User;
  seller?: Seller | null;
}

/**
 * Check if the user is the authorized marketplace owner (Antonio El Yudo)
 */
export function isOwnerAdmin(user?: User | null): boolean {
  if (!user) return false;
  return (
    user.role === 'admin' &&
    user.email.toLowerCase() === AUTHORIZED_OWNER_EMAIL.toLowerCase()
  );
}

/**
 * Verify Google ID token cryptographically via Google's tokeninfo endpoint.
 * Strictly rejects unsigned, expired, or unverified tokens.
 */
export async function verifyGoogleCredential(
  credential: string,
  expectedClientId?: string
): Promise<{
  googleId: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified: boolean;
}> {
  if (!credential || typeof credential !== 'string') {
    throw new Error('Google ID credential token is required');
  }

  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
  );
  if (!res.ok) {
    throw new Error('Invalid or expired Google credential token');
  }

  const data = await res.json();
  if (!data.email || (data.email_verified !== 'true' && data.email_verified !== true)) {
    throw new Error('Google account email could not be verified');
  }

  if (expectedClientId && data.aud && data.aud !== expectedClientId) {
    throw new Error('Google credential audience mismatch');
  }

  return {
    googleId: data.sub,
    email: data.email.toLowerCase().trim(),
    name: data.name || data.email.split('@')[0],
    picture: data.picture,
    emailVerified: true,
  };
}

/**
 * Verify a real Google OAuth2 access_token directly with Google's OAuth endpoints.
 */
export async function verifyGoogleAccessToken(
  accessToken: string,
  expectedClientId?: string
): Promise<{
  googleId: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified: boolean;
}> {
  if (!accessToken || typeof accessToken !== 'string') {
    throw new Error('Google OAuth access token is required');
  }

  const tokenInfoRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
  );
  if (!tokenInfoRes.ok) {
    throw new Error('Invalid or expired Google OAuth access token');
  }
  const tokenInfo = await tokenInfoRes.json();
  if (expectedClientId && tokenInfo.aud && tokenInfo.aud !== expectedClientId) {
    throw new Error('Google OAuth client mismatch');
  }

  const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!userRes.ok) {
    throw new Error('Failed to verify Google profile from OAuth access token');
  }

  const profile = await userRes.json();
  if (!profile.email || !profile.sub || profile.email_verified === false) {
    throw new Error('Google OAuth did not return a verified Google email address');
  }

  return {
    googleId: profile.sub,
    email: profile.email.toLowerCase().trim(),
    name: profile.name || profile.email.split('@')[0],
    picture: profile.picture,
    emailVerified: true,
  };
}

/**
 * Verify a Supabase access_token and strictly enforce that it originated from Google OAuth.
 * Rejects Supabase email/password, email OTP, phone, or magic-link sessions.
 */
export async function verifySupabaseGoogleToken(
  supabaseAccessToken: string,
  supabaseUrl: string,
  supabaseAnonKey: string
): Promise<{
  googleId: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified: boolean;
}> {
  if (!supabaseAccessToken || !supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase Google OAuth session token is required');
  }

  const userRes = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${supabaseAccessToken}`,
      apikey: supabaseAnonKey,
    },
  });

  if (!userRes.ok) {
    throw new Error('Invalid or expired Supabase Google OAuth session');
  }

  const sbUser = await userRes.json();
  const provider = sbUser?.app_metadata?.provider;
  const googleIdentity = Array.isArray(sbUser?.identities)
    ? sbUser.identities.find((i: any) => i.provider === 'google')
    : null;

  if (provider !== 'google' && !googleIdentity) {
    throw new Error('Only Google OAuth authentication is permitted on Vendora. Email sign-in is disabled.');
  }

  if (!sbUser.email || (!sbUser.email_confirmed_at && !sbUser.confirmed_at)) {
    throw new Error('Verified Google email address is required');
  }

  return {
    googleId: googleIdentity?.id || sbUser.id,
    email: sbUser.email.toLowerCase().trim(),
    name:
      sbUser.user_metadata?.full_name ||
      sbUser.user_metadata?.name ||
      sbUser.email.split('@')[0],
    picture: sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture,
    emailVerified: true,
  };
}

/**
 * Generate a secure random token
 */
export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Express middleware to extract bearer token and populate req.user
 */
export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  const session = db.getSession(token);

  if (!session) {
    return next();
  }

  const user = db.getUserById(session.userId);
  if (!user) {
    return next();
  }

  // Enforce server-side ban protection across all authenticated requests
  if (user.isBanned || db.isIdentityBanned(user.email, user.googleId).isBanned) {
    db.deleteUserSessions(user.id);
    return res.status(403).json({
      error: 'Your account has been permanently restricted from Vendora by the marketplace administrator.',
      isBanned: true,
      banReason: user.banReason || 'Policy violations and seller misconduct',
    });
  }

  req.user = user;
  if (user.role === 'seller') {
    req.seller = db.getSellerByUserId(user.id);
  }

  next();
}

/**
 * Enforce authenticated user
 */
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

/**
 * Enforce approved seller access
 */
export function requireApprovedSeller(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'seller' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access restricted to registered sellers' });
  }

  if (req.user.role === 'seller') {
    const seller = db.getSellerByUserId(req.user.id);
    if (!seller) {
      return res.status(403).json({ error: 'Seller profile not found' });
    }
    if (seller.approvalStatus !== 'approved') {
      return res.status(403).json({
        error: `Your seller account is currently ${seller.approvalStatus}. You cannot publish or modify products until the marketplace owner approves your account.`,
        approvalStatus: seller.approvalStatus,
        statusNotes: seller.statusNotes,
      });
    }
    req.seller = seller;
  }

  next();
}

/**
 * Enforce Exclusive Owner Administrator access (Antonio El Yudo, antonioelyudo@gmail.com)
 */
export function requireOwnerAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (!isOwnerAdmin(req.user)) {
    return res.status(403).json({
      error: 'Access denied: Administrative privileges required.',
    });
  }

  next();
}

// Alias for backwards compatibility if needed
export const requireAdmin = requireOwnerAdmin;
