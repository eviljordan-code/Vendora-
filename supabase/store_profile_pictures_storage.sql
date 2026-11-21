-- Vendora Store Profile Pictures - Supabase Storage Bucket & Public Read Permissions
-- Run this in your Supabase SQL Editor to explicitly provision/verify public read policies
-- (Note: Vendora's server also auto-ensures the public bucket on first upload using SUPABASE_SERVICE_ROLE_KEY).

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'store-profile-pictures',
  'store-profile-pictures',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public read access for store profile pictures" ON storage.objects;
CREATE POLICY "Public read access for store profile pictures"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'store-profile-pictures');

DROP POLICY IF EXISTS "Authenticated upload for store profile pictures" ON storage.objects;
CREATE POLICY "Authenticated upload for store profile pictures"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'store-profile-pictures');

DROP POLICY IF EXISTS "Authenticated update for store profile pictures" ON storage.objects;
CREATE POLICY "Authenticated update for store profile pictures"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'store-profile-pictures')
WITH CHECK (bucket_id = 'store-profile-pictures');

DROP POLICY IF EXISTS "Authenticated delete for store profile pictures" ON storage.objects;
CREATE POLICY "Authenticated delete for store profile pictures"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'store-profile-pictures');
