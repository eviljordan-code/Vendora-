import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, authStorage } from '../services/api';
import { AuthResponse, Seller, User } from '../types';
import {
  supabase,
  isSupabaseConfigured,
  signInWithSupabaseGoogle,
  signOutSupabase,
  syncServerSupabaseConfig,
} from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  seller: Seller | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSeller: boolean;
  isAdmin: boolean;
  isOwnerAdmin: boolean;
  isSupabaseConfigured: boolean;
  onboardingComplete: boolean;
  loginWithGoogle: (data: { credential?: string; accessToken?: string; supabaseAccessToken?: string }) => Promise<AuthResponse>;
  signInWithGooglePopup: () => Promise<AuthResponse>;
  signInWithSupabase: () => Promise<{ error?: string }>;
  openGoogleOAuthPopup: () => Promise<void>;
  completeOnboarding: (data: {
    shopName: string;
    description: string;
    contactPhone: string;
    whatsappNumber: string;
    location: string;
    country?: string;
    state?: string;
    city?: string;
    lga?: string;
    pickupAddress?: string;
    latitude?: number;
    longitude?: number;
    logoUrl?: string;
  }) => Promise<{ seller: Seller; user: User }>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [seller, setSeller] = useState<Seller | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const updateCurrentUser = (newUser: User | null, newSeller: Seller | null) => {
    setUser(newUser);
    setSeller(newSeller);
    authStorage.setUser(newUser);
    window.dispatchEvent(new CustomEvent('markethub_wishlist_updated'));
  };

  const refreshAuth = async () => {
    const token = authStorage.getToken();
    if (!token) {
      updateCurrentUser(null, null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await api.getMe();
      updateCurrentUser(data.user, data.seller || null);
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      const isNetworkError = (err as { isNetworkError?: boolean })?.isNetworkError;
      if (status === 401 || status === 403) {
        authStorage.removeToken();
        updateCurrentUser(null, null);
      } else if (isNetworkError || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        const cachedUser = authStorage.getUser();
        if (cachedUser) {
          setUser(cachedUser);
        }
      } else {
        authStorage.removeToken();
        updateCurrentUser(null, null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshAuth();
    syncServerSupabaseConfig();
  }, []);

  // Supabase Auth State Change Listener
  useEffect(() => {
    if (!supabase) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user && session.access_token && !authStorage.getToken()) {
        const sbUser = session.user;
        const provider = sbUser.app_metadata?.provider;
        const googleIdentity = sbUser.identities?.find((i: any) => i.provider === 'google');
        if (provider !== 'google' && !googleIdentity) {
          await signOutSupabase();
          updateCurrentUser(null, null);
          return;
        }
        try {
          const res = await api.authenticateWithGoogle({
            supabaseAccessToken: session.access_token,
          });
          authStorage.setToken(res.token);
          updateCurrentUser(res.user, res.seller || null);
        } catch (err: any) {
          console.warn('Supabase Google session rejected by backend:', err?.message || err);
          await signOutSupabase().catch(() => {});
          updateCurrentUser(null, null);
        }
      } else if (event === 'SIGNED_OUT') {
        updateCurrentUser(null, null);
      }
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  // Listen for Google OAuth popup callback cross-origin postMessage
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }

      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        const { token, user: authedUser, seller: authedSeller } = event.data;
        if (token) {
          authStorage.setToken(token);
          updateCurrentUser(authedUser, authedSeller || null);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const loginWithGoogle = async (data: { credential?: string; accessToken?: string; supabaseAccessToken?: string }) => {
    setIsLoading(true);
    try {
      const res = await api.authenticateWithGoogle(data);
      authStorage.setToken(res.token);
      updateCurrentUser(res.user, res.seller || null);
      return res;
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithSupabase = async (): Promise<{ error?: string }> => {
    return signInWithSupabaseGoogle();
  };

  const signInWithGooglePopup = async (): Promise<AuthResponse> => {
    setIsLoading(true);
    try {
      if (isSupabaseConfigured) {
        const sbRes = await signInWithSupabaseGoogle();
        if (sbRes.error) {
          throw new Error(sbRes.error);
        }
        // Redirecting to Supabase OAuth...
        return new Promise(() => {});
      }

      // Check if server Google OAuth is configured
      const { url, configured } = await api.getGoogleAuthUrl();
      if (configured) {
        await openGoogleOAuthPopup();
        return new Promise(() => {});
      }

      throw new Error('NO_EXTERNAL_OAUTH_CONFIGURED');
    } finally {
      setIsLoading(false);
    }
  };

  const openGoogleOAuthPopup = async (): Promise<void> => {
    const { url, configured } = await api.getGoogleAuthUrl();
    if (!configured) {
      throw new Error('GOOGLE_OAUTH_NOT_CONFIGURED');
    }

    const width = 600;
    const height = 700;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    const popup = window.open(
      url,
      'google_oauth_popup',
      `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes`
    );

    if (!popup) {
      throw new Error('POPUP_BLOCKED');
    }
  };

  const completeOnboarding = async (data: {
    shopName: string;
    description: string;
    contactPhone: string;
    whatsappNumber: string;
    location: string;
    country?: string;
    state?: string;
    city?: string;
    lga?: string;
    pickupAddress?: string;
    latitude?: number;
    longitude?: number;
    logoUrl?: string;
  }) => {
    setIsLoading(true);
    try {
      const res = await api.submitSellerOnboarding(data);
      updateCurrentUser(res.user, res.seller);
      return res;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.logout();
      await signOutSupabase();
    } catch {
      authStorage.removeToken();
    } finally {
      authStorage.removeToken();
      updateCurrentUser(null, null);
    }
  };

  const isOwner = user?.role === 'admin' && !!user?.isOwner;
  const hasCompletedOnboarding = isOwner || !!(user?.onboardingComplete && seller && seller.shopName && seller.whatsappNumber);

  return (
    <AuthContext.Provider
      value={{
        user,
        seller,
        isLoading,
        isAuthenticated: !!user,
        isSeller: user?.role === 'seller',
        isAdmin: isOwner,
        isOwnerAdmin: isOwner,
        isSupabaseConfigured,
        onboardingComplete: hasCompletedOnboarding,
        loginWithGoogle,
        signInWithGooglePopup,
        signInWithSupabase,
        openGoogleOAuthPopup,
        completeOnboarding,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
