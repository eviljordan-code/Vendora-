-- ====================================================================
-- Vendora PostgreSQL / Supabase Relational Schema & RLS Policies
-- ====================================================================

-- 1. Profiles Table (linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'seller', 'admin')) DEFAULT 'customer',
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- 2. Sellers Table
CREATE TABLE IF NOT EXISTS public.sellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE RESTRICT NOT NULL UNIQUE,
  shop_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  logo_url TEXT,
  whatsapp_number TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  approval_status TEXT NOT NULL CHECK (approval_status IN ('pending', 'approved', 'rejected', 'suspended')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sellers_approval ON public.sellers(approval_status);
CREATE INDEX IF NOT EXISTS idx_sellers_slug ON public.sellers(slug);

-- 3. Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  display_order INT DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

-- 4. Products Table
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID REFERENCES public.sellers(id) ON DELETE CASCADE NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE RESTRICT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  previous_price NUMERIC(12, 2) CHECK (previous_price IS NULL OR previous_price >= 0),
  stock_quantity INT DEFAULT 0 NOT NULL CHECK (stock_quantity >= 0),
  availability_status TEXT NOT NULL CHECK (availability_status IN ('in_stock', 'out_of_stock', 'preorder')) DEFAULT 'in_stock',
  moderation_status TEXT NOT NULL CHECK (moderation_status IN ('approved', 'pending', 'rejected', 'archived')) DEFAULT 'approved',
  is_featured BOOLEAN DEFAULT FALSE NOT NULL,
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_seller ON public.products(seller_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(is_featured);

-- 5. Product Images Table
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  display_order INT DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id);

-- 6. Seller Applications Table
CREATE TABLE IF NOT EXISTS public.seller_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  requested_shop_name TEXT NOT NULL,
  requested_whatsapp TEXT NOT NULL,
  requested_description TEXT DEFAULT '',
  contact_email TEXT NOT NULL,
  application_status TEXT NOT NULL CHECK (application_status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- 7. Marketplace Settings Table
CREATE TABLE IF NOT EXISTS public.marketplace_settings (
  id INT PRIMARY KEY DEFAULT 1,
  marketplace_name TEXT NOT NULL DEFAULT 'Vendora Nigeria',
  currency_code TEXT NOT NULL DEFAULT 'NGN',
  currency_symbol TEXT NOT NULL DEFAULT '₦',
  support_whatsapp TEXT NOT NULL DEFAULT '2348000000000',
  contact_email TEXT NOT NULL DEFAULT 'support@vendora.ng',
  auto_approve_sellers BOOLEAN DEFAULT FALSE NOT NULL,
  enable_product_moderation BOOLEAN DEFAULT FALSE NOT NULL,
  announcement_text TEXT DEFAULT 'Direct seller-to-buyer WhatsApp checkout • Zero intermediary fees',
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: Public can read, users can update own profile, admins can read/write all
CREATE POLICY "Public profiles can be viewed" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Sellers:
-- Public can view approved sellers
CREATE POLICY "Public can view approved sellers" ON public.sellers
  FOR SELECT USING (approval_status = 'approved');

-- Sellers can view and update their own shop
CREATE POLICY "Sellers can view own shop" ON public.sellers
  FOR SELECT USING (auth.uid() = owner_user_id);

CREATE POLICY "Sellers can update own shop" ON public.sellers
  FOR UPDATE USING (auth.uid() = owner_user_id);

-- Admins full access on sellers
CREATE POLICY "Admins full access on sellers" ON public.sellers
  FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Categories:
-- Public can view active categories
CREATE POLICY "Public can view active categories" ON public.categories
  FOR SELECT USING (is_active = true);

-- Admins manage categories
CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Products:
-- Public can view approved products from approved sellers with positive stock
CREATE POLICY "Public can view active products" ON public.products
  FOR SELECT USING (
    moderation_status = 'approved' AND
    availability_status != 'out_of_stock' AND
    stock_quantity > 0 AND
    EXISTS (
      SELECT 1 FROM public.sellers
      WHERE sellers.id = products.seller_id AND sellers.approvalStatus = 'approved'
    )
  );

-- Approved Sellers can view and manage only their own products
CREATE POLICY "Sellers view own products" ON public.products
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.sellers
      WHERE sellers.id = products.seller_id AND sellers.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Approved sellers insert own products" ON public.products
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.sellers
      WHERE sellers.id = products.seller_id
        AND sellers.owner_user_id = auth.uid()
        AND sellers.approval_status = 'approved'
    )
  );

CREATE POLICY "Approved sellers update own products" ON public.products
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.sellers
      WHERE sellers.id = products.seller_id
        AND sellers.owner_user_id = auth.uid()
        AND sellers.approval_status = 'approved'
    )
  );

CREATE POLICY "Approved sellers delete own products" ON public.products
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.sellers
      WHERE sellers.id = products.seller_id
        AND sellers.owner_user_id = auth.uid()
        AND sellers.approval_status = 'approved'
    )
  );

-- Admins full access on products
CREATE POLICY "Admins full access on products" ON public.products
  FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Settings:
CREATE POLICY "Public can view settings" ON public.marketplace_settings FOR SELECT USING (true);
CREATE POLICY "Admins can update settings" ON public.marketplace_settings
  FOR UPDATE USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
