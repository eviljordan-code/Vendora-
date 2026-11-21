import crypto from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { db as pgDb, createPool } from '../db/index.js';
import * as schema from '../db/schema.js';
import { and, desc, eq } from 'drizzle-orm';
import {
  SupportAttachment,
  SupportChatMessage,
  SupportComplaintCategory,
  SupportComplaintRecord,
  SupportUserType,
} from '../types/index.js';

let tablesReadyPromise: Promise<void> | null = null;

/**
 * Ensure support_conversations & support_complaints tables exist cleanly in PostgreSQL.
 * Checks via to_regclass first so non-DDL runtime roles do not fail on CREATE TABLE.
 */
export async function ensureSupportTables(): Promise<void> {
  if (tablesReadyPromise) return tablesReadyPromise;

  tablesReadyPromise = (async () => {
    const pool = createPool();
    const check = await pool.query(`
      SELECT
        to_regclass('public.support_conversations') AS conv_tbl,
        to_regclass('public.support_complaints') AS cmp_tbl
    `);
    const row = check.rows[0] || {};
    if (row.conv_tbl && row.cmp_tbl) {
      return;
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS support_conversations (
        id TEXT PRIMARY KEY,
        owner_key TEXT NOT NULL,
        user_type TEXT NOT NULL DEFAULT 'guest_customer',
        vendor_user_id TEXT,
        messages JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_support_conversations_owner_key ON support_conversations(owner_key);

      CREATE TABLE IF NOT EXISTS support_complaints (
        id TEXT PRIMARY KEY,
        reference_number TEXT NOT NULL UNIQUE,
        user_type TEXT NOT NULL,
        vendor_user_id TEXT,
        vendor_shop_name TEXT,
        reporter_name TEXT,
        contact_email TEXT,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        product_reference TEXT,
        vendor_reference TEXT,
        attachment_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
        conversation_id TEXT,
        conversation_summary TEXT,
        status TEXT NOT NULL DEFAULT 'received',
        email_delivery_status TEXT NOT NULL DEFAULT 'pending',
        email_error TEXT,
        email_retry_count INTEGER NOT NULL DEFAULT 0,
        last_email_attempt_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_support_complaints_vendor_user_id ON support_complaints(vendor_user_id);
      CREATE INDEX IF NOT EXISTS idx_support_complaints_created_at ON support_complaints(created_at DESC);
    `);
  })().catch((err) => {
    tablesReadyPromise = null;
    console.error('Failed ensuring support tables:', err);
    throw err;
  });

  return tablesReadyPromise;
}

/**
 * Optional Supabase server client when Supabase URL + Service Role Key are configured.
 */
function getSupabaseAdminClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !url.startsWith('https://') || !serviceKey || serviceKey.length < 20) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function hashGuestSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateGuestSessionToken(): string {
  return `gst_${crypto.randomBytes(24).toString('hex')}`;
}

export function generateComplaintReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomInt(100000, 999999).toString();
  return `CMP-${datePart}-${randomPart}`;
}

export function sanitizeShortText(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<[^>]*>?/gm, '')
    .trim()
    .slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

export function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const VALID_CATEGORIES = new Set<SupportComplaintCategory>([
  'order_issue',
  'vendor_complaint',
  'customer_complaint',
  'payment_dispute',
  'account_store_issue',
  'technical_bug',
  'product_listing_issue',
  'other',
]);

export function normalizeCategory(cat: unknown): SupportComplaintCategory {
  if (typeof cat === 'string' && VALID_CATEGORIES.has(cat as SupportComplaintCategory)) {
    return cat as SupportComplaintCategory;
  }
  return 'other';
}

// ==========================================
// CONVERSATION PERSISTENCE (Scoped by ownerKey)
// ==========================================

export async function getScopedConversation(params: {
  conversationId: string;
  ownerKey: string;
}): Promise<{ id: string; messages: SupportChatMessage[] } | null> {
  await ensureSupportTables();
  const rows = await pgDb
    .select()
    .from(schema.supportConversations)
    .where(
      and(
        eq(schema.supportConversations.id, params.conversationId),
        eq(schema.supportConversations.ownerKey, params.ownerKey)
      )
    )
    .limit(1);

  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    messages: Array.isArray(rows[0].messages) ? (rows[0].messages as SupportChatMessage[]) : [],
  };
}

export async function saveScopedConversation(params: {
  id: string;
  ownerKey: string;
  userType: SupportUserType;
  vendorUserId: string | null;
  messages: SupportChatMessage[];
}): Promise<void> {
  await ensureSupportTables();
  const boundedMessages = params.messages.slice(-40);
  await pgDb
    .insert(schema.supportConversations)
    .values({
      id: params.id,
      ownerKey: params.ownerKey,
      userType: params.userType,
      vendorUserId: params.vendorUserId,
      messages: boundedMessages,
    })
    .onConflictDoUpdate({
      target: schema.supportConversations.id,
      set: {
        messages: boundedMessages,
        updatedAt: new Date(),
      },
    });
}

// ==========================================
// COMPLAINT PERSISTENCE (Cloud SQL + Supabase mirror)
// ==========================================

function mapComplaintRow(row: typeof schema.supportComplaints.$inferSelect): SupportComplaintRecord {
  return {
    id: row.id,
    referenceNumber: row.referenceNumber,
    userType: (row.userType === 'authenticated_vendor' ? 'authenticated_vendor' : 'guest_customer'),
    vendorUserId: row.vendorUserId || null,
    vendorShopName: row.vendorShopName || null,
    reporterName: row.reporterName || null,
    contactEmail: row.contactEmail || null,
    category: normalizeCategory(row.category),
    description: row.description,
    productReference: row.productReference || null,
    vendorReference: row.vendorReference || null,
    attachmentUrls: Array.isArray(row.attachmentUrls) ? (row.attachmentUrls as SupportAttachment[]) : [],
    conversationId: row.conversationId || null,
    status: row.status || 'received',
    emailDeliveryStatus:
      row.emailDeliveryStatus === 'delivered' || row.emailDeliveryStatus === 'failed'
        ? row.emailDeliveryStatus
        : 'pending',
    emailError: row.emailError ? 'Pending external mail relay delivery' : null,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt),
  };
}

export async function createSupportComplaint(params: {
  userType: SupportUserType;
  vendorUserId: string | null;
  vendorShopName: string | null;
  reporterName: string | null;
  contactEmail: string | null;
  category: SupportComplaintCategory;
  description: string;
  productReference: string | null;
  vendorReference: string | null;
  attachmentUrls: SupportAttachment[];
  conversationId: string | null;
  conversationSummary: string | null;
}): Promise<SupportComplaintRecord> {
  await ensureSupportTables();

  const id = `scmp_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
  const referenceNumber = generateComplaintReference();
  const now = new Date();

  const [inserted] = await pgDb
    .insert(schema.supportComplaints)
    .values({
      id,
      referenceNumber,
      userType: params.userType,
      vendorUserId: params.vendorUserId,
      vendorShopName: params.vendorShopName,
      reporterName: params.reporterName,
      contactEmail: params.contactEmail,
      category: params.category,
      description: params.description,
      productReference: params.productReference,
      vendorReference: params.vendorReference,
      attachmentUrls: params.attachmentUrls,
      conversationId: params.conversationId,
      conversationSummary: params.conversationSummary,
      status: 'received',
      emailDeliveryStatus: 'pending',
      emailRetryCount: 0,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  // Mirror cleanly to Supabase when service role is configured
  const sb = getSupabaseAdminClient();
  if (sb) {
    try {
      await sb.from('support_complaints').insert({
        id,
        reference_number: referenceNumber,
        user_type: params.userType,
        vendor_user_id: params.vendorUserId,
        vendor_shop_name: params.vendorShopName,
        reporter_name: params.reporterName,
        contact_email: params.contactEmail,
        category: params.category,
        description: params.description,
        product_reference: params.productReference,
        vendor_reference: params.vendorReference,
        attachment_urls: params.attachmentUrls,
        conversation_id: params.conversationId,
        conversation_summary: params.conversationSummary,
        status: 'received',
        email_delivery_status: 'pending',
        email_retry_count: 0,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      });
    } catch (sbErr) {
      console.warn('Supabase complaint mirror notice:', sbErr);
    }
  }

  return mapComplaintRow(inserted);
}

export async function updateComplaintEmailStatus(params: {
  referenceNumber: string;
  delivered: boolean;
  errorMessage?: string;
}): Promise<SupportComplaintRecord | null> {
  await ensureSupportTables();

  const existing = await pgDb
    .select()
    .from(schema.supportComplaints)
    .where(eq(schema.supportComplaints.referenceNumber, params.referenceNumber))
    .limit(1);

  if (!existing[0]) return null;

  const nextStatus = params.delivered ? 'delivered' : 'failed';
  const nextRetry = (existing[0].emailRetryCount || 0) + 1;
  const now = new Date();

  const [updated] = await pgDb
    .update(schema.supportComplaints)
    .set({
      emailDeliveryStatus: nextStatus,
      emailError: params.delivered ? null : (params.errorMessage || 'Email dispatch failed').slice(0, 400),
      emailRetryCount: nextRetry,
      lastEmailAttemptAt: now,
      updatedAt: now,
    })
    .where(eq(schema.supportComplaints.referenceNumber, params.referenceNumber))
    .returning();

  const sb = getSupabaseAdminClient();
  if (sb) {
    try {
      await sb
        .from('support_complaints')
        .update({
          email_delivery_status: nextStatus,
          email_error: params.delivered ? null : (params.errorMessage || 'Email dispatch failed').slice(0, 400),
          email_retry_count: nextRetry,
          last_email_attempt_at: now.toISOString(),
          updated_at: now.toISOString(),
        })
        .eq('reference_number', params.referenceNumber);
    } catch (sbErr) {
      console.warn('Supabase complaint status update notice:', sbErr);
    }
  }

  return updated ? mapComplaintRow(updated) : null;
}

export async function getComplaintRawByReference(
  referenceNumber: string
): Promise<typeof schema.supportComplaints.$inferSelect | null> {
  await ensureSupportTables();
  const rows = await pgDb
    .select()
    .from(schema.supportComplaints)
    .where(eq(schema.supportComplaints.referenceNumber, referenceNumber))
    .limit(1);
  return rows[0] || null;
}

/**
 * Strictly isolated per-vendor complaint history query.
 * Only returns complaints owned by the authenticated vendorUserId.
 */
export async function getVendorOwnComplaints(vendorUserId: string): Promise<SupportComplaintRecord[]> {
  await ensureSupportTables();
  const rows = await pgDb
    .select()
    .from(schema.supportComplaints)
    .where(eq(schema.supportComplaints.vendorUserId, vendorUserId))
    .orderBy(desc(schema.supportComplaints.createdAt))
    .limit(50);
  return rows.map(mapComplaintRow);
}

// ==========================================
// IN-MEMORY RATE LIMITER (Anti-Spam)
// ==========================================

const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => ts > cutoff);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}
