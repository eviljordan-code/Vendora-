-- Vendora AI Customer Support Tables & Row-Level Security (RLS) Migration
-- Safe to run in Supabase SQL Editor or standard PostgreSQL 15+

CREATE TABLE IF NOT EXISTS public.support_conversations (
  id TEXT PRIMARY KEY,
  owner_key TEXT NOT NULL,
  user_type TEXT NOT NULL DEFAULT 'guest_customer',
  vendor_user_id TEXT,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_conversations_owner_key
  ON public.support_conversations (owner_key);

CREATE TABLE IF NOT EXISTS public.support_complaints (
  id TEXT PRIMARY KEY,
  reference_number TEXT NOT NULL UNIQUE,
  user_type TEXT NOT NULL CHECK (user_type IN ('guest_customer', 'authenticated_vendor')),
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
  email_delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK (email_delivery_status IN ('pending', 'delivered', 'failed')),
  email_error TEXT,
  email_retry_count INTEGER NOT NULL DEFAULT 0,
  last_email_attempt_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_complaints_vendor_user_id
  ON public.support_complaints (vendor_user_id);

CREATE INDEX IF NOT EXISTS idx_support_complaints_created_at
  ON public.support_complaints (created_at DESC);

-- Enable Row-Level Security so public/anon Supabase keys can NEVER read complaints
ALTER TABLE public.support_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_complaints ENABLE ROW LEVEL SECURITY;

-- Service role (backend server) has full access by default in Supabase.
-- Public/anonymous clients cannot SELECT, UPDATE, or DELETE complaints directly.
DROP POLICY IF EXISTS "No public read access to complaints" ON public.support_complaints;
CREATE POLICY "No public read access to complaints"
  ON public.support_complaints
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND auth.uid()::text = vendor_user_id);

DROP POLICY IF EXISTS "No direct public read access to support conversations" ON public.support_conversations;
CREATE POLICY "No direct public read access to support conversations"
  ON public.support_conversations
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND auth.uid()::text = vendor_user_id);
