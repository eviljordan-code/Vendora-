import nodemailer from 'nodemailer';
import { db } from './db.js';
import { AUTHORIZED_OWNER_EMAIL } from './auth.js';
import { SupportAttachment, SupportComplaintCategory, SupportUserType } from '../types/index.js';

export interface SupportComplaintEmailPayload {
  referenceNumber: string;
  createdAt: string;
  userType: SupportUserType;
  vendorUserId?: string | null;
  vendorShopName?: string | null;
  reporterName?: string | null;
  contactEmail?: string | null;
  category: SupportComplaintCategory;
  description: string;
  productReference?: string | null;
  vendorReference?: string | null;
  attachmentUrls: SupportAttachment[];
  conversationSummary?: string | null;
}

export interface EmailDispatchResult {
  delivered: boolean;
  provider: 'resend' | 'smtp' | 'unconfigured';
  error?: string;
}

const CATEGORY_LABELS: Record<SupportComplaintCategory, string> = {
  order_issue: 'Order & Delivery Issue',
  vendor_complaint: 'Vendor / Store Complaint',
  customer_complaint: 'Customer Behavior Complaint',
  payment_dispute: 'Payment / Bank Transfer Dispute',
  account_store_issue: 'Vendor Account & Verification Issue',
  technical_bug: 'Technical Bug / Platform Error',
  product_listing_issue: 'Product Listing / Counterfeit Report',
  other: 'General Support Complaint',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Private admin escalation recipient resolved strictly on the backend.
 * Never exposed to client bundles, frontend pages, or public API payloads.
 */
function getPrivateSupportAdminEmail(): string {
  const configured =
    process.env.SUPPORT_ADMIN_EMAIL ||
    process.env.ADMIN_SUPPORT_EMAIL ||
    AUTHORIZED_OWNER_EMAIL;
  return configured.trim();
}

export function buildComplaintNotificationEmail(payload: SupportComplaintEmailPayload) {
  const subject = `New Vendora Support Complaint – ${payload.referenceNumber}`;
  const submittedAtReadable = new Date(payload.createdAt).toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  });
  const categoryLabel = CATEGORY_LABELS[payload.category] || payload.category;
  const userTypeLabel =
    payload.userType === 'authenticated_vendor' ? 'Authenticated Vendor' : 'Guest Customer';

  const baseAppUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  const attachmentsList = payload.attachmentUrls || [];

  const textLines = [
    `NEW VENDORA SUPPORT COMPLAINT`,
    `Reference: ${payload.referenceNumber}`,
    `Submitted: ${submittedAtReadable} (${payload.createdAt})`,
    `Reporter Type: ${userTypeLabel}`,
    payload.reporterName ? `Name: ${payload.reporterName}` : null,
    payload.contactEmail ? `Contact Email: ${payload.contactEmail}` : null,
    payload.vendorUserId ? `Verified Vendor User ID: ${payload.vendorUserId}` : null,
    payload.vendorShopName ? `Verified Store Name: ${payload.vendorShopName}` : null,
    `Category: ${categoryLabel}`,
    payload.productReference ? `Product / Order Reference: ${payload.productReference}` : null,
    payload.vendorReference ? `Vendor Reference: ${payload.vendorReference}` : null,
    ``,
    `Description:`,
    payload.description,
    ``,
    attachmentsList.length > 0
      ? `Attachments (${attachmentsList.length}):\n${attachmentsList
          .map((a) => `- ${a.name} (${a.mimeType}, ${Math.round(a.size / 1024)} KB): ${baseAppUrl}${a.url}`)
          .join('\n')}`
      : 'Attachments: None',
    payload.conversationSummary
      ? `\nAI Assistant Conversation Context:\n${payload.conversationSummary}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const safeAttachmentsHtml =
    attachmentsList.length > 0
      ? `<ul style="margin:8px 0 0;padding-left:18px;font-size:13px;color:#44403c;">
          ${attachmentsList
            .map(
              (a) =>
                `<li style="margin-bottom:4px;"><strong>${escapeHtml(a.name)}</strong> (${escapeHtml(
                  a.mimeType
                )}, ${Math.round(a.size / 1024)} KB) — <code>${escapeHtml(baseAppUrl + a.url)}</code></li>`
            )
            .join('')}
        </ul>`
      : `<p style="margin:4px 0 0;font-size:13px;color:#78716c;">None provided</p>`;

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f5f5f4;margin:0;padding:24px;color:#1c1917;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;padding:28px;">
    <div style="display:inline-block;background:#1c1917;color:#ffffff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:6px;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:14px;">Vendora Support Escalation</div>
    <h1 style="font-size:20px;font-weight:800;margin:0 0 6px;color:#1c1917;">${escapeHtml(subject)}</h1>
    <p style="font-size:12px;color:#78716c;margin:0 0 20px;">Submitted on ${escapeHtml(submittedAtReadable)} (WAT)</p>

    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
      <tr>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;background:#fafaf9;font-weight:600;width:180px;">Reference Number</td>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;font-family:monospace;font-weight:700;">${escapeHtml(payload.referenceNumber)}</td>
      </tr>
      <tr>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;background:#fafaf9;font-weight:600;">Reporter Type</td>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;">${escapeHtml(userTypeLabel)}</td>
      </tr>
      <tr>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;background:#fafaf9;font-weight:600;">Reporter Name</td>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;">${escapeHtml(payload.reporterName || 'Not provided')}</td>
      </tr>
      <tr>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;background:#fafaf9;font-weight:600;">Contact Email</td>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;">${escapeHtml(payload.contactEmail || 'Not provided')}</td>
      </tr>
      ${
        payload.vendorUserId
          ? `<tr>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;background:#fafaf9;font-weight:600;">Verified Vendor Info</td>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;">Store: ${escapeHtml(
          payload.vendorShopName || 'Onboarding'
        )} (User ID: <code>${escapeHtml(payload.vendorUserId)}</code>)</td>
      </tr>`
          : ''
      }
      <tr>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;background:#fafaf9;font-weight:600;">Category</td>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;">${escapeHtml(categoryLabel)}</td>
      </tr>
      ${
        payload.productReference
          ? `<tr>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;background:#fafaf9;font-weight:600;">Product / Order Ref</td>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;">${escapeHtml(payload.productReference)}</td>
      </tr>`
          : ''
      }
      ${
        payload.vendorReference
          ? `<tr>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;background:#fafaf9;font-weight:600;">Vendor Reference</td>
        <td style="padding:8px 10px;border:1px solid #e7e5e4;">${escapeHtml(payload.vendorReference)}</td>
      </tr>`
          : ''
      }
    </table>

    <div style="background:#fafaf9;border:1px solid #e7e5e4;border-radius:12px;padding:16px;margin-bottom:18px;">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#57534e;margin-bottom:8px;">Complaint Description</div>
      <div style="font-size:14px;line-height:1.6;color:#1c1917;white-space:pre-wrap;">${escapeHtml(payload.description)}</div>
    </div>

    <div style="margin-bottom:18px;">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#57534e;">Supporting Attachments</div>
      ${safeAttachmentsHtml}
    </div>

    ${
      payload.conversationSummary
        ? `<div style="background:#f5f5f4;border:1px solid #e7e5e4;border-radius:12px;padding:14px;margin-bottom:14px;">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#57534e;margin-bottom:6px;">AI Support Conversation Summary</div>
      <div style="font-size:12px;line-height:1.5;color:#44403c;white-space:pre-wrap;">${escapeHtml(payload.conversationSummary)}</div>
    </div>`
        : ''
    }
  </div>
</body>
</html>`;

  return { subject, text: textLines, html };
}

/**
 * Forward saved complaint securely to the private administrator inbox.
 * Requires real configured transport (Resend API or real SMTP server).
 * Never fakes delivery via test/Ethereal sandbox accounts.
 */
export async function sendSupportComplaintToAdmin(
  payload: SupportComplaintEmailPayload
): Promise<EmailDispatchResult> {
  const adminEmail = getPrivateSupportAdminEmail();
  const { subject, text, html } = buildComplaintNotificationEmail(payload);

  // 1. Check Resend HTTP API first if configured
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendApiKey) {
    try {
      const fromEmail =
        (process.env.RESEND_FROM_EMAIL || process.env.SMTP_FROM || 'Vendora Support <onboarding@resend.dev>').trim();

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          reply_to: payload.contactEmail || undefined,
          subject,
          text,
          html,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        return {
          delivered: false,
          provider: 'resend',
          error: `Email gateway rejected notification (HTTP ${res.status})${errBody ? `: ${errBody.slice(0, 140)}` : ''}`,
        };
      }

      return { delivered: true, provider: 'resend' };
    } catch (err: any) {
      return {
        delivered: false,
        provider: 'resend',
        error: `Email gateway request failed (${err?.message || 'network error'})`,
      };
    }
  }

  // 2. Check configured SMTP credentials in MarketplaceSettings or environment
  const settings = db.getSettings();
  const smtp = settings.smtpConfig;
  const host = smtp?.host || process.env.SMTP_HOST;
  const port = smtp?.port || (process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587);
  const user = smtp?.user || process.env.SMTP_USER;
  const pass = smtp?.pass || process.env.SMTP_PASS;
  const secure =
    smtp?.secure !== undefined ? smtp.secure : process.env.SMTP_SECURE === 'true' || port === 465;

  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
      });

      const from =
        smtp?.fromEmail || process.env.SMTP_FROM || `Vendora Support <${user}>`;

      const info = await transporter.sendMail({
        from,
        to: adminEmail,
        replyTo: payload.contactEmail || undefined,
        subject,
        text,
        html,
      });

      const accepted = Array.isArray(info.accepted) && info.accepted.length > 0;
      if (!accepted) {
        return {
          delivered: false,
          provider: 'smtp',
          error: 'Mail server did not confirm recipient acceptance.',
        };
      }

      return { delivered: true, provider: 'smtp' };
    } catch (err: any) {
      return {
        delivered: false,
        provider: 'smtp',
        error: `SMTP dispatch error: ${err?.message || 'Unable to connect to mail server'}`,
      };
    }
  }

  // 3. No real outbound mail service configured: do NOT claim delivered!
  return {
    delivered: false,
    provider: 'unconfigured',
    error: 'Outbound email transport (SMTP or Resend) is not configured on the server.',
  };
}
