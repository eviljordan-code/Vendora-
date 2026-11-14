import nodemailer, { type TestAccount } from 'nodemailer';
import crypto from 'crypto';
import { db } from './db.js';

interface OtpRecord {
  code: string;
  type: 'email_verification' | 'password_reset';
  createdAt: number;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

// In-memory secure OTP store keyed by email:type
const otpStore = new Map<string, OtpRecord>();

// Cache ethereal test account if created to avoid re-generating on every email
let etherealAccount: TestAccount | null = null;

async function getTransporter() {
  const settings = db.getSettings();
  const smtp = settings.smtpConfig;

  // 1. Check custom SMTP in settings or process environment
  const host = smtp?.host || process.env.SMTP_HOST;
  const port = smtp?.port || (process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined);
  const user = smtp?.user || process.env.SMTP_USER;
  const pass = smtp?.pass || process.env.SMTP_PASS;
  const secure = smtp?.secure !== undefined ? smtp.secure : (process.env.SMTP_SECURE === 'true' || port === 465);

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port: port || 587,
      secure,
      auth: { user, pass },
    });
  }

  // 2. Fall back to Nodemailer Ethereal real test SMTP service
  try {
    if (!etherealAccount) {
      etherealAccount = await nodemailer.createTestAccount();
      console.log('📬 Initialized Ethereal test email account:', etherealAccount.user);
    }

    return nodemailer.createTransport({
      host: etherealAccount.smtp.host,
      port: etherealAccount.smtp.port,
      secure: etherealAccount.smtp.secure,
      auth: {
        user: etherealAccount.user,
        pass: etherealAccount.pass,
      },
    });
  } catch (err: any) {
    throw new Error(`Email delivery service configuration error: Unable to initialize mail transporter (${err.message}). Please configure SMTP settings in the Owner Admin Dashboard or set SMTP environment variables.`);
  }
}

/**
 * Send 6-digit Email Verification OTP
 */
export async function sendOtpEmail(
  email: string,
  otp: string,
  recipientName: string = 'Merchant'
): Promise<{ success: boolean; previewUrl?: string }> {
  const transporter = await getTransporter();
  const settings = db.getSettings();
  const from = settings.smtpConfig?.fromEmail || process.env.SMTP_FROM || `Vendora Nigeria <no-reply@vendora.ng>`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f6f4; margin: 0; padding: 24px; color: #1c1917; }
        .card { max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e7e5e4; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        .badge { display: inline-block; padding: 4px 10px; background: #1c1917; color: #ffffff; font-size: 11px; font-weight: 700; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 16px; }
        .h1 { font-size: 20px; font-weight: 800; margin: 0 0 12px; color: #1c1917; letter-spacing: -0.02em; }
        .p { font-size: 13px; line-height: 1.6; color: #57534e; margin: 0 0 20px; }
        .otp-box { background: #fafaf9; border: 2px dashed #d6d3d1; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
        .otp-code { font-family: 'SF Mono', Consolas, Menlo, monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.2em; color: #0c0a09; }
        .expiry { font-size: 11px; color: #78716c; margin-top: 8px; }
        .footer { font-size: 11px; color: #a8a29e; text-align: center; margin-top: 28px; line-height: 1.5; border-top: 1px solid #f5f5f4; padding-top: 16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <span class="badge">Vendora Nigeria</span>
        <h1 class="h1">Verify Your Email Address</h1>
        <p class="p">Hello <strong>${recipientName}</strong>,</p>
        <p class="p">Thank you for registering on Vendora. To activate your account and initiate automated seller verification, enter the following 6-digit one-time code:</p>
        
        <div class="otp-box">
          <div class="otp-code">${otp}</div>
          <div class="expiry">Expires in 10 minutes • Single-use verification code</div>
        </div>
        
        <p class="p">If you did not request this registration, please disregard this email. Never share this code with anyone.</p>
        
        <div class="footer">
          Vendora Multi-Vendor Marketplace • Lagos, Nigeria<br>
          Direct WhatsApp Click-to-Chat Commerce
        </div>
      </div>
    </body>
    </html>
  `;

  const info = await transporter.sendMail({
    from,
    to: email,
    subject: `${otp} is your Vendora Verification Code`,
    text: `Your Vendora verification code is: ${otp}. It expires in 10 minutes.`,
    html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
  if (previewUrl) {
    console.log(`📨 Verification email dispatched to ${email}. Preview: ${previewUrl}`);
  }

  return { success: true, previewUrl: previewUrl || undefined };
}

/**
 * Send Password Reset OTP
 */
export async function sendPasswordResetEmail(
  email: string,
  otp: string,
  recipientName: string = 'User'
): Promise<{ success: boolean; previewUrl?: string }> {
  const transporter = await getTransporter();
  const settings = db.getSettings();
  const from = settings.smtpConfig?.fromEmail || process.env.SMTP_FROM || `Vendora Security <security@vendora.ng>`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f6f4; margin: 0; padding: 24px; color: #1c1917; }
        .card { max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e7e5e4; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
        .badge { display: inline-block; padding: 4px 10px; background: #b91c1c; color: #ffffff; font-size: 11px; font-weight: 700; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 16px; }
        .h1 { font-size: 20px; font-weight: 800; margin: 0 0 12px; color: #1c1917; letter-spacing: -0.02em; }
        .p { font-size: 13px; line-height: 1.6; color: #57534e; margin: 0 0 20px; }
        .otp-box { background: #fef2f2; border: 2px dashed #fca5a5; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
        .otp-code { font-family: 'SF Mono', Consolas, Menlo, monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.2em; color: #991b1b; }
        .expiry { font-size: 11px; color: #991b1b; margin-top: 8px; }
        .footer { font-size: 11px; color: #a8a29e; text-align: center; margin-top: 28px; line-height: 1.5; border-top: 1px solid #f5f5f4; padding-top: 16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <span class="badge">Security Notice</span>
        <h1 class="h1">Reset Your Password</h1>
        <p class="p">Hello <strong>${recipientName}</strong>,</p>
        <p class="p">A password reset request was received for your Vendora account. Use the code below to set a new password:</p>
        
        <div class="otp-box">
          <div class="otp-code">${otp}</div>
          <div class="expiry">Expires in 15 minutes • Single-use security code</div>
        </div>
        
        <p class="p">If you did not initiate this request, someone may be trying to access your account. Please log in and check your security settings immediately.</p>
        
        <div class="footer">
          Vendora Nigeria Security Team<br>
          Protected Account Administration
        </div>
      </div>
    </body>
    </html>
  `;

  const info = await transporter.sendMail({
    from,
    to: email,
    subject: `Reset your Vendora password (Code: ${otp})`,
    text: `Your password reset code is: ${otp}. It expires in 15 minutes.`,
    html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
  if (previewUrl) {
    console.log(`🔐 Password reset email dispatched to ${email}. Preview: ${previewUrl}`);
  }

  return { success: true, previewUrl: previewUrl || undefined };
}

/**
 * Generate 6-digit numeric OTP and send via email
 */
export async function generateAndSendOtp(
  email: string,
  type: 'email_verification' | 'password_reset',
  recipientName: string = 'User'
): Promise<{ success: boolean; message: string; previewUrl?: string }> {
  const cleanEmail = email.toLowerCase().trim();
  const key = `${cleanEmail}:${type}`;
  const now = Date.now();

  const existing = otpStore.get(key);
  // Enforce 60-second cooldown between resends
  if (existing && now - existing.lastSentAt < 60 * 1000) {
    const waitSec = Math.ceil((60 * 1000 - (now - existing.lastSentAt)) / 1000);
    throw new Error(`Please wait ${waitSec} seconds before requesting another verification code.`);
  }

  // Generate 6-digit cryptographically secure code
  const code = (100000 + crypto.randomInt(900000)).toString();
  const ttl = type === 'password_reset' ? 15 * 60 * 1000 : 10 * 60 * 1000;

  // Attempt real email dispatch
  let previewUrl: string | undefined;
  try {
    if (type === 'email_verification') {
      const res = await sendOtpEmail(cleanEmail, code, recipientName);
      previewUrl = res.previewUrl;
    } else {
      const res = await sendPasswordResetEmail(cleanEmail, code, recipientName);
      previewUrl = res.previewUrl;
    }
  } catch (err: any) {
    console.error('Failed to dispatch email:', err);
    throw new Error(`Email delivery failed: ${err.message || 'Could not connect to mail server.'} Please verify that the email address is reachable or check SMTP configuration.`);
  }

  // Store in memory only after successful dispatch
  otpStore.set(key, {
    code,
    type,
    createdAt: now,
    expiresAt: now + ttl,
    attempts: 0,
    lastSentAt: now,
  });

  return {
    success: true,
    message: `A 6-digit verification code was sent to ${cleanEmail}. Please check your inbox.`,
    previewUrl,
  };
}

/**
 * Validate submitted OTP with rate limiting & expiry checks
 */
export function verifyOtp(
  email: string,
  inputCode: string,
  type: 'email_verification' | 'password_reset'
): { valid: boolean; error?: string } {
  const cleanEmail = email.toLowerCase().trim();
  const key = `${cleanEmail}:${type}`;
  const record = otpStore.get(key);

  if (!record) {
    return {
      valid: false,
      error: 'No active verification code found for this email. Please request a new code.',
    };
  }

  const now = Date.now();
  if (now > record.expiresAt) {
    otpStore.delete(key);
    return {
      valid: false,
      error: 'Verification code has expired. Please request a new code.',
    };
  }

  if (record.attempts >= 5) {
    otpStore.delete(key);
    return {
      valid: false,
      error: 'Too many incorrect attempts. For security, this code has been invalidated. Please request a new code.',
    };
  }

  record.attempts += 1;

  // Constant-time comparison
  const isMatch =
    inputCode.trim().length === record.code.length &&
    crypto.timingSafeEqual(Buffer.from(inputCode.trim()), Buffer.from(record.code));

  if (!isMatch) {
    const remaining = 5 - record.attempts;
    return {
      valid: false,
      error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    };
  }

  // Success: consume OTP
  otpStore.delete(key);
  return { valid: true };
}
