import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { cloudSqlRepo } from './cloudsql-repo.js';

export const STORE_PICTURES_BUCKET = 'store-profile-pictures';
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const SUPABASE_CONFIG_FILE = path.resolve(process.cwd(), 'data', 'supabase_config.json');

interface ResolvedSupabaseStorageEnv {
  url: string;
  serviceRoleKey: string;
}

function readSupabaseStorageEnv(): ResolvedSupabaseStorageEnv {
  let url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!url) {
    try {
      if (fs.existsSync(SUPABASE_CONFIG_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(SUPABASE_CONFIG_FILE, 'utf-8'));
        if (typeof parsed?.url === 'string') {
          url = parsed.url.trim();
        }
      }
    } catch (err) {
      console.warn('Supabase Storage: Could not read data/supabase_config.json:', err);
    }
  }

  return { url, serviceRoleKey };
}

export function isSupabaseStorageConfigured(): boolean {
  const { url, serviceRoleKey } = readSupabaseStorageEnv();
  return Boolean(
    url &&
      url.startsWith('https://') &&
      serviceRoleKey &&
      serviceRoleKey.length >= 20
  );
}

function getSupabaseStorageAdminClient(): SupabaseClient | null {
  const { url, serviceRoleKey } = readSupabaseStorageEnv();
  if (!url || !url.startsWith('https://') || !serviceRoleKey || serviceRoleKey.length < 20) {
    return null;
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

let bucketReadyPromise: Promise<void> | null = null;
let bucketEnsuredForUrl: string | null = null;

/**
 * Ensures the `store-profile-pictures` bucket exists and is strictly PUBLIC (`public: true`)
 * so permanent public object URLs work across all devices and sessions without authentication or expiry.
 */
export async function ensureStorePicturesBucket(): Promise<void> {
  const { url } = readSupabaseStorageEnv();
  const client = getSupabaseStorageAdminClient();
  if (!client) {
    return;
  }

  if (bucketReadyPromise && bucketEnsuredForUrl === url) {
    return bucketReadyPromise;
  }

  bucketEnsuredForUrl = url;
  bucketReadyPromise = (async () => {
    const { data: existing, error: getErr } = await client.storage.getBucket(STORE_PICTURES_BUCKET);

    if (getErr || !existing) {
      const { error: createErr } = await client.storage.createBucket(STORE_PICTURES_BUCKET, {
        public: true,
        fileSizeLimit: MAX_FILE_SIZE_BYTES,
        allowedMimeTypes: ALLOWED_MIME_TYPES,
      });

      if (createErr && !/already exists/i.test(createErr.message || '')) {
        throw new Error(`Failed to create Supabase storage bucket "${STORE_PICTURES_BUCKET}": ${createErr.message}`);
      }
      return;
    }

    if (!existing.public) {
      const { error: updateErr } = await client.storage.updateBucket(STORE_PICTURES_BUCKET, {
        public: true,
        fileSizeLimit: MAX_FILE_SIZE_BYTES,
        allowedMimeTypes: ALLOWED_MIME_TYPES,
      });
      if (updateErr) {
        console.warn(`Supabase Storage: Could not update bucket "${STORE_PICTURES_BUCKET}" visibility:`, updateErr.message);
      }
    }
  })().catch((err) => {
    bucketReadyPromise = null;
    bucketEnsuredForUrl = null;
    throw err;
  });

  return bucketReadyPromise;
}

/**
 * Extracts the storage object path inside `store-profile-pictures` from a Supabase public/object URL.
 */
export function extractSupabaseObjectPath(imageUrl?: string | null): string | null {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  const cleanUrl = imageUrl.split('?')[0].trim();
  const markers = [
    `/storage/v1/object/public/${STORE_PICTURES_BUCKET}/`,
    `/storage/v1/object/authenticated/${STORE_PICTURES_BUCKET}/`,
    `/storage/v1/object/sign/${STORE_PICTURES_BUCKET}/`,
  ];

  for (const marker of markers) {
    const idx = cleanUrl.indexOf(marker);
    if (idx !== -1) {
      const rel = cleanUrl.slice(idx + marker.length).replace(/^\/+/, '');
      return rel ? decodeURIComponent(rel) : null;
    }
  }
  return null;
}

export function isSupabaseStorePictureUrl(imageUrl?: string | null): boolean {
  return extractSupabaseObjectPath(imageUrl) !== null;
}

function resolveExtension(mimeType: string, originalName?: string): string {
  const mime = (mimeType || '').toLowerCase().trim();
  if (mime === 'image/webp') return '.webp';
  if (mime === 'image/png') return '.png';
  if (mime === 'image/jpeg' || mime === 'image/jpg') return '.jpg';
  const ext = originalName ? path.extname(originalName).toLowerCase() : '';
  if (['.webp', '.png', '.jpg', '.jpeg'].includes(ext)) {
    return ext === '.jpeg' ? '.jpg' : ext;
  }
  return '.webp';
}

export interface StorePictureUploadResult {
  url: string;
  storageProvider: 'supabase' | 'cloudsql';
  objectPath: string;
}

/**
 * Uploads a seller store profile picture permanently to Supabase Storage (`store-profile-pictures` public bucket)
 * using a permanent non-expiring `getPublicUrl`.
 * Falls back cleanly to Cloud SQL persistent DB storage ONLY if Supabase Storage credentials are not configured.
 */
export async function uploadStoreProfilePicture(params: {
  ownerKey: string;
  sellerIdForFallback: string;
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  previousUrl?: string | null;
}): Promise<StorePictureUploadResult> {
  const normalizedMime = (params.mimeType || '').toLowerCase().trim();
  if (!ALLOWED_MIME_TYPES.includes(normalizedMime)) {
    throw new Error('Invalid file format. Only JPG, JPEG, PNG, and WEBP images are supported.');
  }
  if (!params.buffer || params.buffer.length === 0) {
    throw new Error('Uploaded image file is empty.');
  }
  if (params.buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error('File too large. Maximum allowed size is 5 MB.');
  }

  const safeOwnerKey = params.ownerKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'seller';
  const ext = resolveExtension(normalizedMime, params.originalName);
  const uniqueFileName = `store_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  const objectPath = `sellers/${safeOwnerKey}/${uniqueFileName}`;

  const client = getSupabaseStorageAdminClient();
  if (client) {
    await ensureStorePicturesBucket();

    const { error: uploadErr } = await client.storage
      .from(STORE_PICTURES_BUCKET)
      .upload(objectPath, params.buffer, {
        contentType: normalizedMime,
        cacheControl: '31536000',
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(`Supabase Storage upload failed: ${uploadErr.message}`);
    }

    const { data: pubData } = client.storage
      .from(STORE_PICTURES_BUCKET)
      .getPublicUrl(objectPath);

    const publicUrl = pubData?.publicUrl;
    if (!publicUrl || !publicUrl.startsWith('https://')) {
      throw new Error('Supabase Storage did not return a valid permanent public URL.');
    }

    if (params.previousUrl && isSupabaseStorePictureUrl(params.previousUrl)) {
      await deleteStoreProfilePicture(params.previousUrl).catch((err) => {
        console.warn('Supabase Storage: Failed deleting previous store picture:', err);
      });
    }

    return {
      url: publicUrl,
      storageProvider: 'supabase',
      objectPath,
    };
  }

  // Permanent Cloud SQL PostgreSQL fallback (only when Supabase Storage credentials are not configured in runtime)
  console.warn(
    'Supabase Storage (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) is not configured; saving store profile picture to permanent Cloud SQL PostgreSQL storage.'
  );
  const fallbackId = `store_${safeOwnerKey}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
  await cloudSqlRepo.saveUploadedImage({
    id: fallbackId,
    sellerId: params.sellerIdForFallback,
    filename: params.originalName || fallbackId,
    mimeType: normalizedMime,
    size: params.buffer.length,
    data: params.buffer.toString('base64'),
  });

  // Also cache locally for zero-latency reads in this instance
  try {
    const uploadsDir = path.resolve(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadsDir, fallbackId), params.buffer);
  } catch {
    // Cloud SQL still serves the image cleanly even without local disk cache
  }

  return {
    url: `/uploads/${fallbackId}`,
    storageProvider: 'cloudsql',
    objectPath: fallbackId,
  };
}

/**
 * Deletes an existing store profile picture from Supabase Storage if it resides in `store-profile-pictures`.
 */
export async function deleteStoreProfilePicture(imageUrl?: string | null): Promise<{ deleted: boolean }> {
  if (!imageUrl) return { deleted: false };
  const objectPath = extractSupabaseObjectPath(imageUrl);
  if (!objectPath) return { deleted: false };

  const client = getSupabaseStorageAdminClient();
  if (!client) {
    return { deleted: false };
  }

  const { error } = await client.storage.from(STORE_PICTURES_BUCKET).remove([objectPath]);
  if (error) {
    console.warn(`Supabase Storage: Failed to remove object "${objectPath}":`, error.message);
    return { deleted: false };
  }
  return { deleted: true };
}
