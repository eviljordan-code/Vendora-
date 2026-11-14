/**
 * Automatic Client-Side Image Compression & Optimization Utility
 *
 * Automatically optimizes product images, merchant profile pictures, and store banners:
 * - Resizes large images to optimal marketplace dimensions while preserving aspect ratio.
 * - Converts images to high-efficiency WebP format (with graceful JPEG fallback).
 * - Preserves sharp textures, natural colors, and high visual clarity without blurriness.
 * - Computes cryptographic SHA-256 content fingerprints to prevent duplicate uploads.
 * - Provides real-time compression progress and statistics.
 */

export interface ImageOptimizationOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0 (default: 0.85)
  format?: 'image/webp' | 'image/jpeg';
}

export interface OptimizationResult {
  file: File;
  originalSize: number;
  optimizedSize: number;
  savedBytes: number;
  compressionRatio: number; // e.g. 65 means 65% size reduction
  width: number;
  height: number;
  format: string;
  fingerprint: string;
}

export interface OptimizationProgress {
  current: number;
  total: number;
  stage: 'optimizing' | 'complete';
  currentFileName: string;
  savedBytes: number;
  percent: number;
}

export interface BatchOptimizationResult {
  optimizedFiles: File[];
  results: OptimizationResult[];
  duplicatesSkipped: number;
  totalOriginalBytes: number;
  totalOptimizedBytes: number;
  totalSavedBytes: number;
  overallRatio: number;
}

/**
 * Format bytes into human-readable string (e.g. 1.4 MB, 320 KB)
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Computes a SHA-256 hex fingerprint of a file's content
 */
export async function calculateImageFingerprint(file: File | Blob): Promise<string> {
  try {
    if (window.crypto && window.crypto.subtle) {
      const arrayBuffer = await file.arrayBuffer();
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', arrayBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback based on metadata
  }
  return `fp_${file.size}_${file.type}_${(file as File).name || 'img'}_${Date.now()}`;
}

/**
 * Optimizes a single image file:
 * - Resizes if larger than maxWidth/maxHeight (default: 1600x1600)
 * - Converts to WebP at crisp 0.85 quality
 * - Computes fingerprint and compression ratio
 */
export async function optimizeImage(
  file: File,
  options: ImageOptimizationOptions = {}
): Promise<OptimizationResult> {
  const maxWidth = options.maxWidth || 1600;
  const maxHeight = options.maxHeight || 1600;
  const quality = options.quality ?? 0.85;
  const targetFormat = options.format || 'image/webp';

  const originalSize = file.size;

  return new Promise<OptimizationResult>((resolve, reject) => {
    // If not an image, reject
    if (!file.type.startsWith('image/')) {
      return reject(new Error(`File "${file.name}" is not an image.`));
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = async () => {
      try {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        // Calculate proportional dimensions
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        // Draw onto high-resolution offscreen canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          return reject(new Error('Canvas 2D context unavailable'));
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to Blob (try WebP first, fallback to JPEG if needed)
        const exportBlob = (formatToUse: string): Promise<Blob | null> => {
          return new Promise((blobResolve) => {
            canvas.toBlob(
              (b) => blobResolve(b),
              formatToUse,
              quality
            );
          });
        };

        let blob = await exportBlob(targetFormat);
        let actualFormat = targetFormat;

        // Fallback to image/jpeg if WebP export is unsupported
        if (!blob || blob.size === 0) {
          blob = await exportBlob('image/jpeg');
          actualFormat = 'image/jpeg';
        }

        if (!blob) {
          URL.revokeObjectURL(objectUrl);
          return reject(new Error('Failed to encode optimized image.'));
        }

        URL.revokeObjectURL(objectUrl);

        // Build clean optimized file name
        const ext = actualFormat === 'image/webp' ? '.webp' : '.jpg';
        const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
        const optimizedFileName = `${baseName || 'product'}${ext}`;

        const optimizedFile = new File([blob], optimizedFileName, {
          type: actualFormat,
          lastModified: Date.now(),
        });

        const optimizedSize = optimizedFile.size;
        const savedBytes = Math.max(0, originalSize - optimizedSize);
        const compressionRatio =
          originalSize > 0 ? Math.round((savedBytes / originalSize) * 100) : 0;

        const fingerprint = await calculateImageFingerprint(optimizedFile);

        resolve({
          file: optimizedFile,
          originalSize,
          optimizedSize,
          savedBytes,
          compressionRatio,
          width,
          height,
          format: actualFormat,
          fingerprint,
        });
      } catch (err: any) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Failed to read image file "${file.name}". The image may be corrupt.`));
    };

    img.src = objectUrl;
  });
}

/**
 * Optimizes a batch of image files sequentially or in parallel with progress updates,
 * automatically filtering out exact duplicate files.
 */
export async function optimizeImages(
  files: File[],
  options: ImageOptimizationOptions = {},
  existingFingerprints: Set<string> = new Set(),
  onProgress?: (progress: OptimizationProgress) => void
): Promise<BatchOptimizationResult> {
  const optimizedFiles: File[] = [];
  const results: OptimizationResult[] = [];
  const seenFingerprints = new Set<string>(existingFingerprints);
  let duplicatesSkipped = 0;

  let totalOriginalBytes = 0;
  let totalOptimizedBytes = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    if (onProgress) {
      onProgress({
        current: i + 1,
        total: files.length,
        stage: 'optimizing',
        currentFileName: file.name,
        savedBytes: totalOriginalBytes - totalOptimizedBytes,
        percent: Math.round(((i) / files.length) * 100),
      });
    }

    try {
      const result = await optimizeImage(file, options);

      // Duplicate check
      if (seenFingerprints.has(result.fingerprint)) {
        duplicatesSkipped++;
        continue;
      }

      seenFingerprints.add(result.fingerprint);
      optimizedFiles.push(result.file);
      results.push(result);

      totalOriginalBytes += result.originalSize;
      totalOptimizedBytes += result.optimizedSize;
    } catch (err) {
      console.warn(`Could not optimize image "${file.name}", using original:`, err);
      // Fallback: keep original if optimization fails
      optimizedFiles.push(file);
      totalOriginalBytes += file.size;
      totalOptimizedBytes += file.size;
    }
  }

  const totalSavedBytes = Math.max(0, totalOriginalBytes - totalOptimizedBytes);
  const overallRatio =
    totalOriginalBytes > 0 ? Math.round((totalSavedBytes / totalOriginalBytes) * 100) : 0;

  if (onProgress) {
    onProgress({
      current: files.length,
      total: files.length,
      stage: 'complete',
      currentFileName: '',
      savedBytes: totalSavedBytes,
      percent: 100,
    });
  }

  return {
    optimizedFiles,
    results,
    duplicatesSkipped,
    totalOriginalBytes,
    totalOptimizedBytes,
    totalSavedBytes,
    overallRatio,
  };
}
