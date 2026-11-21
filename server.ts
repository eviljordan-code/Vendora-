import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { db } from './src/server/db.js';
import { cloudSqlRepo } from './src/server/cloudsql-repo.js';
import {
  uploadStoreProfilePicture,
  deleteStoreProfilePicture,
  extractSupabaseObjectPath,
} from './src/server/supabase-storage.js';
import {
  authMiddleware,
  requireAuth,
  requireApprovedSeller,
  requireOwnerAdmin,
  isOwnerAdmin,
  verifyGoogleCredential,
  verifyGoogleAccessToken,
  verifySupabaseGoogleToken,
  AUTHORIZED_OWNER_EMAIL,
  AuthenticatedRequest,
} from './src/server/auth.js';
import { adminAuth } from './src/lib/firebase-admin.js';
import {
  normalizeWhatsappNumber,
  isValidWhatsappNumber,
  generateSellerWhatsappMessage,
  buildWhatsappUrl,
} from './src/utils/whatsapp.js';
import { CartProductDetail, SellerGroupedCart, SupportAttachment, SupportChatMessage } from './src/types/index.js';
import {
  generateSupportReply,
  sanitizeUserMessage,
} from './src/server/support-ai.js';
import {
  checkRateLimit,
  createSupportComplaint,
  ensureSupportTables,
  generateGuestSessionToken,
  getComplaintRawByReference,
  getScopedConversation,
  getVendorOwnComplaints,
  hashGuestSessionToken,
  isValidEmailFormat,
  normalizeCategory,
  sanitizeShortText,
  saveScopedConversation,
  updateComplaintEmailStatus,
} from './src/server/support-complaints.js';
import { sendSupportComplaintToAdmin } from './src/server/support-email.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Initialize and synchronize database with Cloud SQL PostgreSQL (wait up to 4s on boot so HTTP port 3000 binds promptly)
  await Promise.race([
    db.init().catch((err) => console.error('Initial Cloud SQL sync notice:', err)),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(authMiddleware as express.RequestHandler);

  // Persistent Product Images Storage Directory
  const uploadsDir = path.resolve(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  // Dedicated Product Image Serving Route (Publicly readable, backed by Cloud SQL permanent DB storage + local disk cache)
  app.get(['/uploads/:filename', '/api/uploads/:filename'], async (req, res) => {
    try {
      const rawFilename = req.params.filename;
      if (!rawFilename || rawFilename.includes('..') || rawFilename.includes('/')) {
        return res.status(400).json({ error: 'Invalid filename' });
      }

      const safeFilename = path.basename(rawFilename);
      const filePath = path.join(uploadsDir, safeFilename);

      const mimeTypes: Record<string, string> = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
      };
      const ext = path.extname(safeFilename).toLowerCase();
      const contentType = mimeTypes[ext] || 'image/jpeg';

      // 1. Check local disk cache first
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        if (stats.size > 0) {
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return fs.createReadStream(filePath).pipe(res);
        }
      }

      // 2. Query Cloud SQL PostgreSQL permanent storage
      const record = await cloudSqlRepo.getUploadedImage(safeFilename);
      if (record && record.data) {
        const buffer = Buffer.from(record.data, 'base64');
        // Cache to local disk for ultra-fast subsequent reads
        try {
          fs.writeFileSync(filePath, buffer);
        } catch (cacheErr) {
          console.warn('Could not write to local uploads cache:', cacheErr);
        }

        res.setHeader('Content-Type', record.mimeType || contentType);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.send(buffer);
      }

      // 3. Image not found - Return 404 image response (DO NOT call next() so Vite SPA middleware is NEVER invoked!)
      return res.status(404).send('Image not found');
    } catch (err: any) {
      console.error('Error serving product image:', err);
      return res.status(500).send('Error retrieving product image');
    }
  });

  // Configure Multer for product image uploads
  const imageStorage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      const cleanBase = path.basename(file.originalname, ext).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
      const uniqueName = `prod_${Date.now()}_${cleanBase ? `${cleanBase}_` : ''}${crypto.randomBytes(4).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });

  const uploadImages = multer({
    storage: imageStorage,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB per image limit
      files: 8, // Up to 8 images per product
    },
    fileFilter: (_req, file, cb) => {
      const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (allowed.includes(file.mimetype.toLowerCase())) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file format. Only JPG, JPEG, PNG, and WEBP images are supported.'));
      }
    },
  });

  const uploadStorePicture = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit for store profile picture
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (allowed.includes(file.mimetype.toLowerCase())) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file format. Only JPG, JPEG, PNG, and WEBP images are supported.'));
      }
    },
  });

  // Background timer for automatic seller verification (runs every 15 seconds)
  setInterval(() => {
    try {
      db.processScheduledVerifications();
    } catch (err) {
      console.error('Error during scheduled verification check:', err);
    }
  }, 15000);

  // ==========================================
  // PUBLIC API ROUTES
  // ==========================================

  // Marketplace Settings
  app.get('/api/settings', (req, res) => {
    res.json(db.getSettings());
  });

  // Categories
  app.get('/api/categories', (req, res) => {
    res.json(db.getAllCategories());
  });

  // Public Products Catalog
  app.get('/api/products', async (req, res) => {
    try {
      await db.refreshProductsFromCloudSql();
      const {
        category,
        seller,
        search,
        min_price,
        max_price,
        state,
        city,
        lga,
        lat,
        lng,
        radius_km,
        sort,
        featured,
        limit,
      } = req.query;

      const result = db.getProducts({
        categorySlug: category as string,
        sellerSlug: seller as string,
        search: search as string,
        minPrice: min_price ? parseFloat(min_price as string) : undefined,
        maxPrice: max_price ? parseFloat(max_price as string) : undefined,
        state: state as string,
        city: city as string,
        lga: lga as string,
        userLat: lat ? parseFloat(lat as string) : undefined,
        userLng: lng ? parseFloat(lng as string) : undefined,
        radiusKm: radius_km ? parseFloat(radius_km as string) : undefined,
        sort: sort as any,
        featuredOnly: featured === 'true',
        limit: limit ? parseInt(limit as string, 10) : undefined,
      });

      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch products' });
    }
  });

  // Trending Products (based on views & WhatsApp contact interactions)
  app.get('/api/products/trending', async (req, res) => {
    try {
      await db.refreshProductsFromCloudSql();
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const products = db.getTrendingProducts(limit);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ products });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch trending products' });
    }
  });

  // Recommended Products (based on category or trending metrics)
  app.get('/api/products/recommended', async (req, res) => {
    try {
      await db.refreshProductsFromCloudSql();
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const category = req.query.category as string | undefined;
      const products = db.getRecommendedProducts(limit, category);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ products });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch recommended products' });
    }
  });

  // Recently Added Products
  app.get('/api/products/recently-added', async (req, res) => {
    try {
      await db.refreshProductsFromCloudSql();
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const products = db.getRecentlyAddedProducts(limit);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ products });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch recently added products' });
    }
  });

  // Batch Products Retrieval (for Wishlist, Recently Viewed & Comparison)
  app.get('/api/products/batch', async (req, res) => {
    try {
      await db.refreshProductsFromCloudSql();
      const rawIds = req.query.ids;
      let ids: string[] = [];
      if (typeof rawIds === 'string') {
        ids = rawIds.split(',').map((id) => id.trim()).filter(Boolean);
      } else if (Array.isArray(rawIds)) {
        ids = rawIds.map((id) => String(id).trim()).filter(Boolean);
      }
      const products = db.getProductsByIds(ids);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ products });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch batch products' });
    }
  });

  // Featured Sellers List
  app.get('/api/sellers/featured', (req, res) => {
    try {
      const featured = db.getFeaturedSellers();
      res.json({ sellers: featured });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch featured sellers' });
    }
  });

  // Analytics Event Tracking (Product Views, Store Visits, WhatsApp Clicks)
  app.post('/api/analytics/track', async (req, res) => {
    try {
      const { eventType, sellerId, productId, productName, visitorId } = req.body;
      if (!eventType || !sellerId) {
        return res.status(400).json({ error: 'eventType and sellerId are required' });
      }
      await db.recordAnalyticsEvent({
        eventType,
        sellerId,
        productId,
        productName,
        visitorId,
      });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to record event' });
    }
  });

  // Public Website Visitor Tracking (Unique Visitors & Page Visits across marketplace)
  app.post('/api/analytics/visit', async (req, res) => {
    try {
      const { visitorId, sessionId, path: visitPath } = req.body || {};
      if (!visitorId || typeof visitorId !== 'string' || !sessionId || typeof sessionId !== 'string') {
        return res.status(400).json({ error: 'visitorId and sessionId are required' });
      }
      const recorded = await db.recordSiteVisit({
        visitorId: visitorId.slice(0, 120),
        sessionId: sessionId.slice(0, 120),
        path: typeof visitPath === 'string' ? visitPath : '/',
      });
      res.json({ success: true, recorded });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to record visit' });
    }
  });

  // Public Active Advertisements (Only published, started, non-expired ads)
  app.get('/api/advertisements', async (req, res) => {
    try {
      const placement = typeof req.query.placement === 'string' ? req.query.placement : undefined;
      const ads = await db.getPublicAdvertisements(placement);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ advertisements: ads });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch advertisements' });
    }
  });

  // Submit Report (Product or Merchant)
  app.post('/api/reports', async (req, res) => {
    try {
      const { reportType, targetId, targetName, sellerId, reporterName, reporterEmail, reason, details } = req.body;
      if (!reportType || !targetId || !targetName || !reporterName || !reporterEmail || !reason) {
        return res.status(400).json({ error: 'All report fields are required' });
      }
      const report = await db.createReport({
        reportType,
        targetId,
        targetName,
        sellerId,
        reporterName,
        reporterEmail,
        reason,
        details,
      });
      res.status(201).json({ success: true, report });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to submit report' });
    }
  });

  // ==========================================
  // AI CUSTOMER SUPPORT & COMPLAINT ESCALATION ROUTES (/api/support/*)
  // ==========================================

  // Ensure support tables exist cleanly on server startup
  ensureSupportTables().catch((err) => console.warn('Support tables init warning:', err));

  const supportUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB max screenshot
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (allowed.includes(file.mimetype.toLowerCase())) {
        cb(null, true);
      } else {
        cb(new Error('Only JPG, JPEG, PNG, and WEBP image screenshots (up to 5MB) are allowed.'));
      }
    },
  });

  function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
    if (!buf || buf.length < 12) return false;
    const m = mime.toLowerCase();
    // JPEG: FF D8 FF
    if (m === 'image/jpeg' || m === 'image/jpg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (m === 'image/png') {
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    }
    // WEBP: RIFF .... WEBP
    if (m === 'image/webp') {
      return (
        buf.toString('ascii', 0, 4) === 'RIFF' &&
        buf.toString('ascii', 8, 12) === 'WEBP'
      );
    }
    return false;
  }

  // AI Customer Support Chat (accessible to both guest customers and authenticated vendors)
  app.post('/api/support/chat', async (req: AuthenticatedRequest, res) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkRateLimit(`support_chat:${clientIp}`, 35, 10 * 60 * 1000)) {
        return res.status(429).json({
          error: 'Too many support requests from your network. Please wait a few minutes before sending another message.',
        });
      }

      const rawMessage = typeof req.body?.message === 'string' ? req.body.message : '';
      const cleanMessage = sanitizeUserMessage(rawMessage);
      if (!cleanMessage) {
        return res.status(400).json({ error: 'Please enter a question or describe your issue.' });
      }

      const isVendor = !!req.user;
      const userType = isVendor ? 'authenticated_vendor' : 'guest_customer';
      const vendorSeller = isVendor
        ? req.seller || db.getSellerByUserId(req.user!.id) || null
        : null;

      let guestSessionToken =
        typeof req.body?.guestSessionToken === 'string' && req.body.guestSessionToken.startsWith('gst_')
          ? req.body.guestSessionToken.slice(0, 80)
          : undefined;

      if (!isVendor && !guestSessionToken) {
        guestSessionToken = generateGuestSessionToken();
      }

      const ownerKey = isVendor
        ? `vendor:${req.user!.id}`
        : `guest:${hashGuestSessionToken(guestSessionToken!)}`;

      let conversationId =
        typeof req.body?.conversationId === 'string' && req.body.conversationId.startsWith('sconv_')
          ? req.body.conversationId.slice(0, 64)
          : '';

      let history: SupportChatMessage[] = [];
      if (conversationId) {
        const existing = await getScopedConversation({ conversationId, ownerKey });
        if (existing) {
          history = existing.messages;
        } else {
          // Do not reuse unauthorized or mismatched conversation IDs
          conversationId = '';
        }
      }

      if (!conversationId) {
        conversationId = `sconv_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
      }

      const categories = db.getAllCategories().filter((c) => c.isActive !== false);

      const aiResult = await generateSupportReply({
        message: cleanMessage,
        history,
        userType,
        vendorDisplayName: req.user?.displayName || null,
        vendorEmail: req.user?.email || null,
        vendorShopName: vendorSeller?.shopName || null,
        vendorApprovalStatus: vendorSeller?.approvalStatus || null,
        categories: categories.map((c) => ({ name: c.name, description: c.description })),
      });

      const now = new Date().toISOString();
      const userMsg: SupportChatMessage = {
        id: `msg_u_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        role: 'user',
        content: cleanMessage,
        timestamp: now,
      };
      const assistantMsg: SupportChatMessage = {
        id: `msg_a_${Date.now() + 1}_${crypto.randomBytes(3).toString('hex')}`,
        role: 'assistant',
        content: aiResult.reply,
        timestamp: now,
        intent: aiResult.intent,
      };

      const updatedMessages = [...history, userMsg, assistantMsg];

      await saveScopedConversation({
        id: conversationId,
        ownerKey,
        userType,
        vendorUserId: isVendor ? req.user!.id : null,
        messages: updatedMessages,
      });

      res.json({
        conversationId,
        guestSessionToken: isVendor ? undefined : guestSessionToken,
        reply: aiResult.reply,
        intent: aiResult.intent,
        shouldOfferComplaintForm: aiResult.shouldOfferComplaintForm,
        readyToSubmitComplaint: aiResult.readyToSubmitComplaint,
        suggestedDraft: aiResult.suggestedDraft,
        missingComplaintDetails: aiResult.missingComplaintDetails,
        aiPowered: aiResult.aiPowered,
        aiNotice: aiResult.aiNotice,
        messages: updatedMessages,
      });
    } catch (err: any) {
      console.error('Support chat route error:', err);
      res.status(500).json({
        error: err?.message || 'Unable to process support message right now. You can still submit a complaint directly using the complaint form.',
      });
    }
  });

  // Optional Screenshot / Evidence Upload for Customer Support Complaints
  app.post('/api/support/upload', (req: AuthenticatedRequest, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(`support_upload:${clientIp}`, 12, 15 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Too many file uploads. Please wait a few minutes before uploading again.',
      });
    }

    supportUpload.single('image')(req, res, async (err: any) => {
      try {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'Screenshot is too large. Maximum allowed size is 5 MB.' });
          }
          return res.status(400).json({ error: `Upload error: ${err.message}` });
        } else if (err) {
          return res.status(400).json({ error: err.message || 'Invalid screenshot upload' });
        }

        const file = req.file;
        if (!file || !file.buffer) {
          return res.status(400).json({ error: 'No screenshot image file provided.' });
        }

        if (!hasValidImageMagicBytes(file.buffer, file.mimetype)) {
          return res.status(400).json({
            error: 'Invalid or corrupted image file. Please upload a real JPG, PNG, or WEBP screenshot.',
          });
        }

        const extMap: Record<string, string> = {
          'image/jpeg': '.jpg',
          'image/jpg': '.jpg',
          'image/png': '.png',
          'image/webp': '.webp',
        };
        const safeExt = extMap[file.mimetype.toLowerCase()] || '.png';
        const safeFilename = `support_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${safeExt}`;
        const filePath = path.join(uploadsDir, safeFilename);

        fs.writeFileSync(filePath, file.buffer);
        await cloudSqlRepo.saveUploadedImage({
          id: safeFilename,
          sellerId: req.user?.id || 'support_attachment',
          filename: file.originalname.slice(0, 100),
          mimeType: file.mimetype,
          size: file.size,
          data: file.buffer.toString('base64'),
        });

        res.status(201).json({
          success: true,
          attachment: {
            url: `/uploads/${safeFilename}`,
            name: sanitizeShortText(file.originalname, 80) || safeFilename,
            mimeType: file.mimetype,
            size: file.size,
          },
        });
      } catch (uploadErr: any) {
        console.error('Support screenshot upload error:', uploadErr);
        res.status(500).json({ error: 'Failed to save screenshot securely.' });
      }
    });
  });

  // Submit Formal Customer Support Complaint (saves to DB & escalates to private admin email)
  app.post('/api/support/complaints', async (req: AuthenticatedRequest, res) => {
    try {
      // Honeypot anti-bot field
      if (typeof req.body?.website === 'string' && req.body.website.trim().length > 0) {
        return res.status(400).json({ error: 'Invalid submission.' });
      }

      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkRateLimit(`support_complaint:${clientIp}`, 6, 15 * 60 * 1000)) {
        return res.status(429).json({
          error: 'Too many complaint submissions in a short period. Please wait a few minutes and try again.',
        });
      }

      const description = sanitizeShortText(req.body?.description, 4000);
      if (!description || description.length < 15) {
        return res.status(400).json({
          error: 'Please provide a clear description of at least 15 characters explaining your complaint.',
        });
      }

      const isVendor = !!req.user;
      const vendorSeller = isVendor
        ? req.seller || db.getSellerByUserId(req.user!.id) || null
        : null;

      // Strictly bind authenticated vendor identity from backend session (never allow spoofing!)
      const userType = isVendor ? 'authenticated_vendor' : 'guest_customer';
      const vendorUserId = isVendor ? req.user!.id : null;
      const vendorShopName = isVendor ? vendorSeller?.shopName || null : null;

      let reporterName: string | null;
      let contactEmail: string | null;

      if (isVendor) {
        reporterName = sanitizeShortText(req.user!.displayName, 120) || 'Verified Vendor';
        contactEmail = sanitizeShortText(req.user!.email, 160);
      } else {
        reporterName = sanitizeShortText(req.body?.reporterName, 120);
        const rawEmail = sanitizeShortText(req.body?.contactEmail, 160);
        if (rawEmail) {
          if (!isValidEmailFormat(rawEmail)) {
            return res.status(400).json({ error: 'Please enter a valid contact email address or leave it blank.' });
          }
          contactEmail = rawEmail.toLowerCase();
        } else {
          contactEmail = null;
        }
      }

      const category = normalizeCategory(req.body?.category);
      const productReference = sanitizeShortText(req.body?.productReference, 240);
      const vendorReference = sanitizeShortText(req.body?.vendorReference, 240);

      // Validate attachment URLs strictly (must match internal /uploads/support_... files)
      const rawAttachments = Array.isArray(req.body?.attachmentUrls) ? req.body.attachmentUrls : [];
      const attachmentUrls: SupportAttachment[] = [];
      for (const item of rawAttachments.slice(0, 3)) {
        if (
          item &&
          typeof item.url === 'string' &&
          /^\/uploads\/support_[a-z0-9_.-]+\.(jpg|jpeg|png|webp)$/i.test(item.url)
        ) {
          attachmentUrls.push({
            url: item.url,
            name: sanitizeShortText(item.name, 80) || 'attachment',
            mimeType: typeof item.mimeType === 'string' ? item.mimeType.slice(0, 40) : 'image/png',
            size: typeof item.size === 'number' && item.size > 0 ? Math.min(item.size, 5 * 1024 * 1024) : 0,
          });
        }
      }

      // Include scoped conversation summary if valid conversationId belongs to this caller
      let conversationId: string | null = null;
      let conversationSummary: string | null = null;
      const reqConvId = typeof req.body?.conversationId === 'string' ? req.body.conversationId : '';
      const reqGuestToken =
        typeof req.body?.guestSessionToken === 'string' ? req.body.guestSessionToken : '';

      if (reqConvId) {
        const ownerKey = isVendor
          ? `vendor:${req.user!.id}`
          : reqGuestToken
          ? `guest:${hashGuestSessionToken(reqGuestToken)}`
          : '';
        if (ownerKey) {
          const conv = await getScopedConversation({ conversationId: reqConvId, ownerKey });
          if (conv) {
            conversationId = conv.id;
            conversationSummary = conv.messages
              .slice(-8)
              .map((m) => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content.slice(0, 400)}`)
              .join('\n\n');
          }
        }
      }

      // 1. Save complaint securely to PostgreSQL (+ Supabase when configured) BEFORE email send
      const saved = await createSupportComplaint({
        userType,
        vendorUserId,
        vendorShopName,
        reporterName,
        contactEmail,
        category,
        description,
        productReference,
        vendorReference,
        attachmentUrls,
        conversationId,
        conversationSummary,
      });

      // 2. Dispatch email notification to private admin email (never returned to client)
      const emailResult = await sendSupportComplaintToAdmin({
        referenceNumber: saved.referenceNumber,
        createdAt: saved.createdAt,
        userType: saved.userType,
        vendorUserId: saved.vendorUserId,
        vendorShopName: saved.vendorShopName,
        reporterName: saved.reporterName,
        contactEmail: saved.contactEmail,
        category: saved.category,
        description: saved.description,
        productReference: saved.productReference,
        vendorReference: saved.vendorReference,
        attachmentUrls: saved.attachmentUrls,
        conversationSummary,
      });

      const finalRecord =
        (await updateComplaintEmailStatus({
          referenceNumber: saved.referenceNumber,
          delivered: emailResult.delivered,
          errorMessage: emailResult.error,
        })) || saved;

      db.addAuditLog(
        'support_complaint_received',
        isVendor ? `${req.user!.displayName} (Vendor)` : 'Guest Customer',
        `Support complaint ${finalRecord.referenceNumber} saved (${category}). Email escalation: ${finalRecord.emailDeliveryStatus}.`,
        finalRecord.id,
        finalRecord.referenceNumber
      );

      res.status(201).json({
        success: true,
        message: 'Your complaint has been received successfully. Our support team will review your report.',
        complaint: {
          id: finalRecord.id,
          referenceNumber: finalRecord.referenceNumber,
          userType: finalRecord.userType,
          vendorShopName: finalRecord.vendorShopName,
          category: finalRecord.category,
          status: finalRecord.status,
          emailDeliveryStatus: finalRecord.emailDeliveryStatus,
          createdAt: finalRecord.createdAt,
        },
      });
    } catch (err: any) {
      console.error('Support complaint submission error:', err);
      res.status(500).json({
        error: err?.message || 'Unable to save your complaint right now. Please try again shortly.',
      });
    }
  });

  // Retry failed admin email notification for a saved complaint
  app.post('/api/support/complaints/:reference/retry-email', async (req: AuthenticatedRequest, res) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkRateLimit(`support_retry:${clientIp}`, 5, 10 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many retry attempts. Please wait a few minutes.' });
      }

      const raw = await getComplaintRawByReference(req.params.reference);
      if (!raw) {
        return res.status(404).json({ error: 'Complaint reference not found.' });
      }

      // Authorization guard: authenticated vendors can retry their own complaints;
      // guests can only retry using a valid matching conversationId or fresh submission within 30 mins
      if (raw.vendorUserId) {
        if (!req.user || (req.user.id !== raw.vendorUserId && !isOwnerAdmin(req.user))) {
          return res.status(401).json({ error: 'Not authorized to retry notification for this complaint.' });
        }
      } else {
        const ageMs = Date.now() - new Date(raw.createdAt).getTime();
        const convMatches =
          raw.conversationId &&
          typeof req.body?.conversationId === 'string' &&
          req.body.conversationId === raw.conversationId;
        if (ageMs > 30 * 60 * 1000 && !convMatches && !isOwnerAdmin(req.user)) {
          return res.status(401).json({ error: 'Retry window expired for guest session.' });
        }
      }

      if (raw.emailDeliveryStatus === 'delivered') {
        return res.json({
          success: true,
          emailDeliveryStatus: 'delivered',
          message: 'Administrator notification email has already been delivered.',
        });
      }

      const emailResult = await sendSupportComplaintToAdmin({
        referenceNumber: raw.referenceNumber,
        createdAt: raw.createdAt.toISOString(),
        userType: raw.userType === 'authenticated_vendor' ? 'authenticated_vendor' : 'guest_customer',
        vendorUserId: raw.vendorUserId,
        vendorShopName: raw.vendorShopName,
        reporterName: raw.reporterName,
        contactEmail: raw.contactEmail,
        category: normalizeCategory(raw.category),
        description: raw.description,
        productReference: raw.productReference,
        vendorReference: raw.vendorReference,
        attachmentUrls: Array.isArray(raw.attachmentUrls) ? (raw.attachmentUrls as SupportAttachment[]) : [],
        conversationSummary: raw.conversationSummary,
      });

      const updated = await updateComplaintEmailStatus({
        referenceNumber: raw.referenceNumber,
        delivered: emailResult.delivered,
        errorMessage: emailResult.error,
      });

      res.json({
        success: emailResult.delivered,
        emailDeliveryStatus: updated?.emailDeliveryStatus || (emailResult.delivered ? 'delivered' : 'failed'),
        message: emailResult.delivered
          ? 'Administrator notification email dispatched successfully.'
          : 'Complaint remains saved securely, but outbound mail relay could not deliver the email yet.',
      });
    } catch (err: any) {
      console.error('Retry email dispatch error:', err);
      res.status(500).json({ error: 'Unable to retry email notification right now.' });
    }
  });

  // Strictly isolated endpoint: authenticated vendors can view ONLY their own submitted complaints
  app.get('/api/support/my-complaints', requireAuth as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const complaints = await getVendorOwnComplaints(req.user!.id);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ complaints });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load your support complaints' });
    }
  });

  // Single Product by ID or Slug
  app.get('/api/products/:slugOrId', async (req, res) => {
    await db.refreshProductsFromCloudSql();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const product = db.getProductBySlug(req.params.slugOrId) || db.getProductById(req.params.slugOrId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Verify seller is approved
    if (product.seller && product.seller.approvalStatus !== 'approved') {
      return res.status(404).json({ error: 'Product is currently unavailable' });
    }

    // Also fetch other products from this same seller
    const otherProducts = db.getProducts({
      sellerId: product.sellerId,
      limit: 4,
    }).products.filter((p) => p.id !== product.id);

    res.json({
      product,
      otherProducts,
    });
  });

  // Approved Sellers List
  app.get('/api/sellers', (req, res) => {
    try {
      const { state, city, lga, lat, lng, radius_km, sort } = req.query;
      const sellers = db.getAllSellers(false, {
        state: state as string,
        city: city as string,
        lga: lga as string,
        userLat: lat ? parseFloat(lat as string) : undefined,
        userLng: lng ? parseFloat(lng as string) : undefined,
        radiusKm: radius_km ? parseFloat(radius_km as string) : undefined,
        sort: sort as any,
      });
      res.json(sellers);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch sellers' });
    }
  });

  // Single Seller Shop by Slug
  app.get('/api/sellers/:slug', async (req, res) => {
    await db.refreshProductsFromCloudSql();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const seller = db.getSellerBySlug(req.params.slug);
    if (!seller || seller.approvalStatus !== 'approved') {
      return res.status(404).json({ error: 'Seller shop not found or inactive' });
    }

    const { products } = db.getProducts({
      sellerId: seller.id,
      limit: 50,
    });

    const { stats } = db.getMerchantReviews(seller.id);

    res.json({
      seller: {
        ...seller,
        averageRating: stats.averageRating,
        totalReviews: stats.totalReviews,
      },
      products,
      ratingStats: stats,
    });
  });

  // Get Merchant Reviews & Rating Stats
  app.get('/api/sellers/:sellerId/reviews', (req, res) => {
    try {
      const { sort } = req.query as { sort?: 'newest' | 'highest' | 'lowest' | 'verified_only' };
      const result = db.getMerchantReviews(req.params.sellerId, { sort });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch reviews' });
    }
  });

  // Submit a Merchant Review
  app.post('/api/sellers/:sellerId/reviews', (req, res) => {
    try {
      const { orderCode, customerName, customerEmail, rating, communicationRating, serviceRating, accuracyRating, comment } = req.body;
      if (!customerName || !customerName.trim()) {
        return res.status(400).json({ error: 'Your name is required to post a review' });
      }
      if (!customerEmail || !customerEmail.trim()) {
        return res.status(400).json({ error: 'Your email is required to verify your review' });
      }
      if (!orderCode || !orderCode.trim()) {
        return res.status(400).json({
          error: 'An Order Reference Code is required to verify your completed purchase and prevent fake reviews. You can find this code in your WhatsApp checkout message.',
        });
      }

      const result = db.addMerchantReview({
        sellerId: req.params.sellerId,
        orderCode,
        customerName,
        customerEmail,
        rating: Number(rating),
        communicationRating: communicationRating ? Number(communicationRating) : undefined,
        serviceRating: serviceRating ? Number(serviceRating) : undefined,
        accuracyRating: accuracyRating ? Number(accuracyRating) : undefined,
        comment,
      });

      res.status(201).json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to submit review' });
    }
  });

  // Edit an existing Review
  app.put('/api/reviews/:reviewId', (req, res) => {
    try {
      const { customerEmail, rating, communicationRating, serviceRating, accuracyRating, comment } = req.body;
      if (!customerEmail) {
        return res.status(400).json({ error: 'Customer email is required to verify edit permissions' });
      }

      const updated = db.editMerchantReview(req.params.reviewId, customerEmail, {
        rating: rating !== undefined ? Number(rating) : undefined,
        communicationRating: communicationRating !== undefined ? Number(communicationRating) : undefined,
        serviceRating: serviceRating !== undefined ? Number(serviceRating) : undefined,
        accuracyRating: accuracyRating !== undefined ? Number(accuracyRating) : undefined,
        comment,
      });

      res.json({ review: updated, message: 'Review updated successfully' });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to update review' });
    }
  });

  // Record an Order during WhatsApp Checkout
  app.post('/api/orders/create', (req, res) => {
    try {
      const { sellerId, customerName, customerPhone, customerEmail, items, totalAmount } = req.body;
      if (!sellerId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Invalid order parameters' });
      }

      const order = db.createOrder({
        sellerId,
        customerName: customerName || 'Customer',
        customerPhone,
        customerEmail,
        items,
        totalAmount: Number(totalAmount) || 0,
      });

      res.status(201).json({ order, orderCode: order.orderCode });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to register order' });
    }
  });

  // ==========================================
  // MULTI-SELLER CART VALIDATION & WHATSAPP CHECKOUT
  // ==========================================
  app.post('/api/cart/validate', (req, res) => {
    try {
      const { items, customerInfo } = req.body as {
        items: Array<{ productId: string; quantity: number }>;
        customerInfo?: { name?: string; phone?: string; address?: string; city?: string; note?: string };
      };

      if (!Array.isArray(items) || items.length === 0) {
        return res.json({
          isValid: true,
          sellerGroups: [],
          totalAmount: 0,
          totalItems: 0,
          warnings: [],
        });
      }

      const warnings: string[] = [];
      const verifiedItems: CartProductDetail[] = [];

      for (const item of items) {
        const prod = db.getProductById(item.productId);
        if (!prod) {
          warnings.push(`One or more items in your cart are no longer available and were removed.`);
          continue;
        }

        // Check seller status
        const seller = db.getSellerById(prod.sellerId);
        if (!seller || seller.approvalStatus !== 'approved') {
          warnings.push(`"${prod.name}" from ${seller?.shopName || 'seller'} is unavailable because the seller is currently inactive.`);
          continue;
        }

        // Check stock availability
        let qty = Math.max(1, item.quantity);
        if (prod.availabilityStatus === 'out_of_stock' || prod.stockQuantity <= 0) {
          warnings.push(`"${prod.name}" is currently out of stock.`);
          continue;
        }

        if (qty > prod.stockQuantity) {
          qty = prod.stockQuantity;
          warnings.push(`Quantity for "${prod.name}" was adjusted to maximum available stock (${prod.stockQuantity}).`);
        }

        verifiedItems.push({
          productId: prod.id,
          quantity: qty,
          product: prod,
          lineTotal: prod.price * qty,
        });
      }

      // Group verified items strictly by seller ID
      const sellerMap = new Map<string, CartProductDetail[]>();
      for (const detail of verifiedItems) {
        const sId = detail.product.sellerId;
        if (!sellerMap.has(sId)) {
          sellerMap.set(sId, []);
        }
        sellerMap.get(sId)!.push(detail);
      }

      const sellerGroups: SellerGroupedCart[] = [];
      let grandTotal = 0;
      let totalItemCount = 0;

      const baseUrl = req.headers.origin || `${req.protocol}://${req.get('host')}`;

      for (const [sellerId, sellerItems] of sellerMap.entries()) {
        const seller = db.getSellerById(sellerId);
        if (!seller) continue;

        const subtotal = sellerItems.reduce((acc, it) => acc + it.lineTotal, 0);
        const count = sellerItems.reduce((acc, it) => acc + it.quantity, 0);

        grandTotal += subtotal;
        totalItemCount += count;

        const normalizedPhone = normalizeWhatsappNumber(seller.whatsappNumber);
        const hasValidPhone = isValidWhatsappNumber(normalizedPhone);

        const whatsappMessage = generateSellerWhatsappMessage(
          seller,
          sellerItems,
          customerInfo,
          baseUrl
        );

        const { url } = buildWhatsappUrl(seller.whatsappNumber, whatsappMessage);

        sellerGroups.push({
          seller,
          items: sellerItems,
          subtotal,
          itemCount: count,
          whatsappUrl: url,
          whatsappMessage,
          isValidWhatsapp: hasValidPhone,
        });
      }

      res.json({
        isValid: warnings.length === 0,
        sellerGroups,
        totalAmount: grandTotal,
        totalItems: totalItemCount,
        warnings,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Cart validation failed' });
    }
  });

  // ==========================================
  // GOOGLE-ONLY AUTHENTICATION & SELLER ONBOARDING
  // ==========================================

  // 0. Supabase Configuration (Sync credentials between backend & client)
  const SUPABASE_CONFIG_FILE = path.join(__dirname, 'data', 'supabase_config.json');

  const readSupabaseConfig = () => {
    let url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
    let anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';

    if (!url || !anonKey) {
      try {
        if (fs.existsSync(SUPABASE_CONFIG_FILE)) {
          const content = fs.readFileSync(SUPABASE_CONFIG_FILE, 'utf-8');
          const parsed = JSON.parse(content);
          if (parsed.url && parsed.anonKey) {
            url = parsed.url;
            anonKey = parsed.anonKey;
          }
        }
      } catch (err) {
        console.warn('Could not read supabase_config.json:', err);
      }
    }

    const isConfigured = Boolean(
      url &&
      url.startsWith('https://') &&
      url.includes('.supabase.co') &&
      anonKey &&
      anonKey.length > 20
    );

    return { url, anonKey, isConfigured };
  };

  app.get('/api/auth/supabase-config', (req, res) => {
    const config = readSupabaseConfig();
    res.json(config);
  });

  app.post('/api/auth/supabase-config', (req, res) => {
    try {
      const { url, anonKey } = req.body;
      if (!url || !anonKey || typeof url !== 'string' || typeof anonKey !== 'string') {
        return res.status(400).json({ error: 'Valid Supabase Project URL and Anon Key are required.' });
      }

      const cleanUrl = url.trim();
      const cleanAnonKey = anonKey.trim();

      if (!cleanUrl.startsWith('https://') || !cleanUrl.includes('.supabase.co')) {
        return res.status(400).json({ error: 'Supabase URL must start with https:// and end with .supabase.co' });
      }

      if (cleanAnonKey.length < 20) {
        return res.status(400).json({ error: 'Supabase Anon Key is invalid or too short.' });
      }

      // Save to data/supabase_config.json
      const configData = { url: cleanUrl, anonKey: cleanAnonKey, updatedAt: new Date().toISOString() };
      fs.writeFileSync(SUPABASE_CONFIG_FILE, JSON.stringify(configData, null, 2), 'utf-8');

      // Update runtime process.env
      process.env.VITE_SUPABASE_URL = cleanUrl;
      process.env.VITE_SUPABASE_ANON_KEY = cleanAnonKey;
      process.env.SUPABASE_URL = cleanUrl;
      process.env.SUPABASE_ANON_KEY = cleanAnonKey;

      res.json({ success: true, isConfigured: true, url: cleanUrl });
    } catch (err: any) {
      console.error('Failed to save Supabase config:', err);
      res.status(500).json({ error: err.message || 'Failed to save Supabase configuration' });
    }
  });

  const DEFAULT_GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID || '142160124156-9vrblthdvg1o6vnbc40afkukvpva6hb4.apps.googleusercontent.com';

  // Google OAuth / GIS Client Configuration
  app.get('/api/auth/google/config', (req, res) => {
    res.json({
      clientId: DEFAULT_GOOGLE_CLIENT_ID,
    });
  });

  // 1. Google OAuth Authorize URL for Popup Flow
  app.get('/api/auth/google/url', (req, res) => {
    const clientId = DEFAULT_GOOGLE_CLIENT_ID;
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const redirectUri = `${origin.replace(/\/$/, '')}/auth/callback`;

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
    });

    res.json({
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      clientId,
      redirectUri,
      configured: !!clientId,
    });
  });

  // 2. Google OAuth Callback Handler for Popup & SPA
  const googleCallbackHandler = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      const { code, error, error_description } = req.query;

      // If no code and no error was passed in query, this might be a Supabase hash-based redirect (#access_token=...)
      // Pass to next() so Vite / SPA serves index.html and AuthCallbackPage handles it
      if (!code && !error) {
        return next();
      }

      if (error) {
        return res.send(`
          <!DOCTYPE html>
          <html>
            <head><title>Google Authentication</title></head>
            <body style="font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #fdf2f2; color: #991b1b;">
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', error: ${JSON.stringify(error_description || error)} }, '*');
                  window.close();
                } else {
                  window.location.href = '/login?error=' + encodeURIComponent(${JSON.stringify(error_description || error)});
                }
              </script>
              <p>Authentication canceled or failed. You may close this window.</p>
            </body>
          </html>
        `);
      }

      const clientId = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET;
      const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
      const redirectUri = `${origin.replace(/\/$/, '')}/auth/callback`;

      if (!clientId || !clientSecret) {
        return next();
      }

      // Exchange authorization code for tokens
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: code as string,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      if (!tokenRes.ok) {
        const errData = await tokenRes.text();
        throw new Error(`Token exchange failed: ${errData}`);
      }

      const tokens = await tokenRes.json();

      // Fetch user profile from Google UserInfo endpoint
      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });

      if (!userRes.ok) {
        throw new Error('Failed to fetch user profile from Google');
      }

      const profile = await userRes.json();
      if (!profile.email || profile.email_verified === false) {
        throw new Error('Google account email could not be verified');
      }
      const authResult = await db.findOrCreateGoogleUser({
        googleId: profile.sub,
        email: profile.email,
        name: profile.name || profile.email.split('@')[0],
        avatarUrl: profile.picture,
      });

      const sessionToken = db.createSession(authResult.user.id, authResult.user.role);

      res.send(`
        <!DOCTYPE html>
        <html>
          <head><title>Google Sign-In Successful</title></head>
          <body style="font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f0fdf4; color: #166534;">
            <script>
              const payload = {
                type: 'GOOGLE_AUTH_SUCCESS',
                token: ${JSON.stringify(sessionToken)},
                user: ${JSON.stringify(authResult.user)},
                seller: ${JSON.stringify(authResult.seller)},
                isNewUser: ${JSON.stringify(authResult.isNewUser)},
                onboardingComplete: ${JSON.stringify(authResult.onboardingComplete)}
              };
              if (window.opener) {
                window.opener.postMessage(payload, '*');
                window.close();
              } else {
                localStorage.setItem('markethub_auth_token', ${JSON.stringify(sessionToken)});
                window.location.href = (authResult.user.role === 'admin' && authResult.user.isOwner) ? '/admin' : '/';
              }
            </script>
            <p>Signed in successfully with Google! Returning to Vendora...</p>
          </body>
        </html>
      `);
    } catch (err: any) {
      console.error('OAuth callback error:', err);
      res.send(`
        <!DOCTYPE html>
        <html>
          <body style="font-family: system-ui, sans-serif; text-align: center; padding: 40px;">
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', error: ${JSON.stringify(err.message)} }, '*');
                window.close();
              }
            </script>
            <h3>Google Authentication Error</h3>
            <p style="color: red;">${err.message}</p>
            <p><a href="/">Return to Home</a></p>
          </body>
        </html>
      `);
    }
  };

  app.get(['/auth/callback', '/auth/callback/'], googleCallbackHandler);
  app.get(['/api/auth/google/callback', '/api/auth/google/callback/'], googleCallbackHandler);

  // 3. Authenticate with Google (Strictly enforces cryptographic Google OAuth token verification)
  app.post('/api/auth/google', async (req, res) => {
    try {
      const { credential, accessToken, supabaseAccessToken } = req.body || {};

      let verifiedData: {
        googleId?: string;
        email: string;
        name: string;
        avatarUrl?: string;
      };

      if (credential && typeof credential === 'string') {
        let firebaseDecoded: any = null;
        try {
          firebaseDecoded = await adminAuth.verifyIdToken(credential);
        } catch {
          firebaseDecoded = null;
        }

        if (firebaseDecoded) {
          const signInProvider = firebaseDecoded.firebase?.sign_in_provider;
          if (
            signInProvider !== 'google.com' ||
            firebaseDecoded.email_verified === false ||
            !firebaseDecoded.email
          ) {
            return res.status(401).json({
              error: 'Only verified Google Sign-In is permitted on Vendora. Non-Google authentication providers are disabled.',
            });
          }
          verifiedData = {
            googleId: firebaseDecoded.firebase?.identities?.['google.com']?.[0] || firebaseDecoded.uid,
            email: firebaseDecoded.email.toLowerCase().trim(),
            name: firebaseDecoded.name || firebaseDecoded.email.split('@')[0],
            avatarUrl: firebaseDecoded.picture,
          };
        } else {
          // Verify Google Identity Services ID token cryptographically via Google tokeninfo
          const verified = await verifyGoogleCredential(credential, DEFAULT_GOOGLE_CLIENT_ID);
          verifiedData = {
            googleId: verified.googleId,
            email: verified.email,
            name: verified.name,
            avatarUrl: verified.picture,
          };
        }
      } else if (accessToken && typeof accessToken === 'string') {
        const verified = await verifyGoogleAccessToken(accessToken, DEFAULT_GOOGLE_CLIENT_ID);
        verifiedData = {
          googleId: verified.googleId,
          email: verified.email,
          name: verified.name,
          avatarUrl: verified.picture,
        };
      } else if (supabaseAccessToken && typeof supabaseAccessToken === 'string') {
        const sbCfg = readSupabaseConfig();
        if (!sbCfg.isConfigured) {
          return res.status(400).json({ error: 'Supabase Google OAuth is not configured on server' });
        }
        const verified = await verifySupabaseGoogleToken(supabaseAccessToken, sbCfg.url, sbCfg.anonKey);
        verifiedData = {
          googleId: verified.googleId,
          email: verified.email,
          name: verified.name,
          avatarUrl: verified.picture,
        };
      } else {
        return res.status(401).json({
          error: 'Strict Google OAuth verification required. Unverified email authentication is disabled on Vendora.',
        });
      }

      // Check / Create user in database with strict owner protection
      const result = await db.findOrCreateGoogleUser(verifiedData);
      const token = db.createSession(result.user.id, result.user.role);

      res.json({
        user: result.user,
        seller: result.seller,
        token,
        isNewUser: result.isNewUser,
        onboardingComplete: result.onboardingComplete,
        message: result.user.isOwner
          ? 'Welcome back, Administrator!'
          : (result.isNewUser ? 'Welcome to Vendora! Please complete your store profile to begin selling.' : 'Welcome back!'),
      });
    } catch (err: any) {
      const msg = err?.message || 'Google authentication failed';
      const isExpectedPolicyOrTokenRejection =
        msg.includes('permanently restricted') ||
        msg.includes('permanently deleted') ||
        msg.includes('unverified') ||
        msg.includes('Only Google') ||
        msg.includes('Invalid or expired') ||
        msg.includes('mismatch') ||
        msg.includes('verification required');
      if (isExpectedPolicyOrTokenRejection) {
        console.warn('Google auth rejected:', msg);
      } else {
        console.error('Google auth endpoint error:', err);
      }
      const statusCode = isExpectedPolicyOrTokenRejection ? 401 : 401;
      res.status(statusCode).json({ error: msg });
    }
  });

  // 4. Seller Store Onboarding Endpoint (Mandatory after Google Sign-In for new sellers)
  app.post('/api/seller/onboarding', requireAuth as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const {
        shopName,
        description,
        contactPhone,
        whatsappNumber,
        location,
        country,
        state,
        city,
        lga,
        pickupAddress,
        latitude,
        longitude,
        logoUrl,
      } = req.body;

      if (!shopName || !shopName.trim()) {
        return res.status(400).json({ error: 'Store name is required' });
      }
      if (!description || !description.trim()) {
        return res.status(400).json({ error: 'Store description is required' });
      }
      if (!contactPhone || !contactPhone.trim()) {
        return res.status(400).json({ error: 'Contact phone number is required' });
      }
      if (!whatsappNumber || !whatsappNumber.trim()) {
        return res.status(400).json({ error: 'WhatsApp phone number is required' });
      }
      if (!location || !location.trim()) {
        return res.status(400).json({ error: 'Store city / location is required (e.g. Lagos, Abuja, Port Harcourt)' });
      }

      const normalizedPhone = normalizeWhatsappNumber(whatsappNumber);
      if (!isValidWhatsappNumber(normalizedPhone)) {
        return res.status(400).json({
          error: 'Please enter a valid WhatsApp phone number (e.g. 08031234567 or +2348031234567)',
        });
      }

      const result = await db.completeSellerOnboarding({
        userId: req.user!.id,
        shopName,
        description,
        contactPhone,
        whatsappNumber: normalizedPhone,
        location,
        country: country || 'Nigeria',
        state,
        city,
        lga,
        pickupAddress,
        latitude: latitude !== undefined && latitude !== null ? parseFloat(latitude) : undefined,
        longitude: longitude !== undefined && longitude !== null ? parseFloat(longitude) : undefined,
        logoUrl,
      });

      res.status(201).json({
        seller: result.seller,
        user: result.user,
        message: 'Store onboarding completed! Your store is saved to the shared marketplace database.',
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to complete store onboarding' });
    }
  });

  // Get Current User Profile
  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    const seller = req.user.role === 'seller' ? db.getSellerByUserId(req.user.id) : null;
    res.json({
      user: req.user,
      seller,
    });
  });

  // Logout
  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      db.deleteSession(token);
    }
    res.json({ success: true });
  });

  // Explicitly block any legacy or non-Google authentication routes
  app.all(
    [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/signup',
      '/api/auth/email',
      '/api/auth/email/*',
      '/api/auth/password',
      '/api/auth/password/*',
      '/api/auth/otp',
      '/api/auth/otp/*',
      '/api/auth/magic-link',
      '/api/auth/magic-link/*',
      '/api/seller/login',
      '/api/seller/register',
    ],
    (_req, res) => {
      res.status(401).json({
        error: 'Email, password, and OTP authentication are permanently disabled. Sign in with Google only.',
      });
    }
  );

  // ==========================================
  // SELLER PROTECTED ROUTES (/api/seller/*)
  // ==========================================

  // Get my seller profile
  app.get('/api/seller/profile', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const seller = db.getSellerByUserId(req.user!.id);
    if (!seller) {
      return res.status(404).json({ error: 'Seller profile not found' });
    }
    res.json(seller);
  });

  // Update my seller profile
  app.put('/api/seller/profile', requireAuth as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    const seller = db.getSellerByUserId(req.user!.id);
    if (!seller) {
      return res.status(404).json({ error: 'Seller profile not found' });
    }

    const {
      shopName,
      description,
      whatsappNumber,
      contactPhone,
      location,
      country,
      state,
      city,
      lga,
      pickupAddress,
      latitude,
      longitude,
      logoUrl,
    } = req.body;

    const updates: any = {};
    if (shopName) updates.shopName = shopName.trim();
    if (description !== undefined) updates.description = description;
    if (logoUrl !== undefined) updates.logoUrl = typeof logoUrl === 'string' ? logoUrl.trim() : '';
    if (contactPhone !== undefined) updates.contactPhone = contactPhone;
    if (location !== undefined) updates.location = location;
    if (country !== undefined) updates.country = country;
    if (state !== undefined) updates.state = state;
    if (city !== undefined) updates.city = city;
    if (lga !== undefined) updates.lga = lga;
    if (pickupAddress !== undefined) updates.pickupAddress = pickupAddress;
    if (latitude !== undefined) updates.latitude = latitude !== null ? parseFloat(latitude) : null;
    if (longitude !== undefined) updates.longitude = longitude !== null ? parseFloat(longitude) : null;

    if (whatsappNumber) {
      const normalized = normalizeWhatsappNumber(whatsappNumber);
      if (!isValidWhatsappNumber(normalized)) {
        return res.status(400).json({ error: 'Invalid WhatsApp phone number' });
      }
      updates.whatsappNumber = normalized;
    }

    const updated = await db.updateSeller(seller.id, updates);
    res.json(updated);
  });

  // Upload / change store profile picture permanently in Supabase Storage (and persist URL on seller record)
  app.post(
    '/api/seller/store-picture',
    requireAuth as express.RequestHandler,
    (req: AuthenticatedRequest, res) => {
      if (req.user?.isBanned) {
        return res.status(401).json({ error: 'Banned accounts cannot update store profile pictures.' });
      }

      uploadStorePicture.single('image')(req, res, async (err: any) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large. Maximum allowed size is 5 MB.' });
          }
          return res.status(400).json({ error: `Upload error: ${err.message}` });
        } else if (err) {
          return res.status(400).json({ error: err.message || 'Store picture upload failed' });
        }

        const file = req.file;
        if (!file || !file.buffer) {
          return res.status(400).json({ error: 'No image file provided for store profile picture' });
        }

        try {
          const seller = req.seller || db.getSellerByUserId(req.user!.id);
          const ownerKey = seller ? seller.id : `user_${req.user!.id}`;
          const safeUserKey = `user_${req.user!.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
          const requestedPrev = typeof req.body?.previousUrl === 'string' ? req.body.previousUrl.trim() : '';
          let previousUrl: string | null = seller?.logoUrl || null;

          if (!seller && requestedPrev) {
            const sbPath = extractSupabaseObjectPath(requestedPrev);
            if (sbPath && sbPath.startsWith(`sellers/${safeUserKey}/`)) {
              previousUrl = requestedPrev;
            } else if (requestedPrev.includes(`/uploads/store_${safeUserKey}_`)) {
              const oldFilename = requestedPrev.split('/uploads/').pop()?.split('?')[0];
              if (oldFilename) {
                await cloudSqlRepo.deleteUploadedImage(oldFilename).catch(() => {});
                const localFile = path.join(uploadsDir, path.basename(oldFilename));
                if (fs.existsSync(localFile)) {
                  fs.unlinkSync(localFile);
                }
              }
            }
          }

          const uploaded = await uploadStoreProfilePicture({
            ownerKey,
            sellerIdForFallback: seller ? seller.id : req.user!.id,
            buffer: file.buffer,
            originalName: file.originalname,
            mimeType: file.mimetype,
            previousUrl,
          });

          if (seller) {
            const updatedSeller = await db.updateSeller(seller.id, { logoUrl: uploaded.url });
            return res.json({
              success: true,
              logoUrl: uploaded.url,
              storageProvider: uploaded.storageProvider,
              seller: updatedSeller,
              message: 'Store profile picture saved successfully.',
            });
          }

          return res.json({
            success: true,
            logoUrl: uploaded.url,
            storageProvider: uploaded.storageProvider,
            seller: null,
            message: 'Store profile picture uploaded successfully.',
          });
        } catch (uploadErr: any) {
          console.error('Store picture upload failed:', uploadErr);
          return res.status(500).json({ error: uploadErr.message || 'Failed to upload store profile picture' });
        }
      });
    }
  );

  // Remove store profile picture cleanly from seller profile and storage bucket
  app.delete(
    '/api/seller/store-picture',
    requireAuth as express.RequestHandler,
    async (req: AuthenticatedRequest, res) => {
      try {
        const seller = req.seller || db.getSellerByUserId(req.user!.id);
        if (seller) {
          const updatedSeller = await db.updateSeller(seller.id, { logoUrl: '' });
          return res.json({
            success: true,
            seller: updatedSeller,
            message: 'Store profile picture removed.',
          });
        }

        const pendingUrl = typeof req.body?.url === 'string'
          ? req.body.url
          : (typeof req.query?.url === 'string' ? req.query.url : '');

        if (pendingUrl) {
          const safeUserKey = `user_${req.user!.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
          const sbPath = extractSupabaseObjectPath(pendingUrl);
          if (sbPath && sbPath.startsWith(`sellers/${safeUserKey}/`)) {
            await deleteStoreProfilePicture(pendingUrl);
          } else if (pendingUrl.includes(`/uploads/store_${safeUserKey}_`)) {
            const filename = pendingUrl.split('/uploads/').pop()?.split('?')[0];
            if (filename) {
              await cloudSqlRepo.deleteUploadedImage(filename).catch(() => {});
              const localFile = path.join(uploadsDir, path.basename(filename));
              if (fs.existsSync(localFile)) {
                fs.unlinkSync(localFile);
              }
            }
          }
        }

        return res.json({
          success: true,
          seller: null,
          message: 'Store profile picture removed.',
        });
      } catch (err: any) {
        console.error('Failed removing store profile picture:', err);
        return res.status(500).json({ error: err.message || 'Failed to remove store profile picture' });
      }
    }
  );

  // Get my products
  app.get('/api/seller/products', requireAuth as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    await db.refreshProductsFromCloudSql();
    const seller = db.getSellerByUserId(req.user!.id);
    if (!seller) {
      return res.status(404).json({ error: 'Seller profile not found' });
    }

    const result = db.getProducts({
      sellerId: seller.id,
      includeUnavailable: true,
      includeUnmoderated: true,
      limit: 100,
    });
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(result);
  });

  // Upload product images (support JPG, JPEG, PNG, WEBP, up to 8 images, max 5MB each)
  app.post(
    '/api/seller/upload',
    requireAuth as express.RequestHandler,
    (req: AuthenticatedRequest, res) => {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller && !isOwnerAdmin(req.user!)) {
        return res.status(401).json({ error: 'Only authorized sellers can upload product images' });
      }

      uploadImages.array('images', 8)(req, res, async (err: any) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large. Maximum allowed size is 5 MB per image.' });
          }
          if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ error: 'Too many files. Maximum 8 images allowed per product.' });
          }
          return res.status(400).json({ error: `Upload error: ${err.message}` });
        } else if (err) {
          return res.status(400).json({ error: err.message || 'Image upload failed' });
        }

        const files = (req.files as Express.Multer.File[]) || [];
        if (!files || files.length === 0) {
          return res.status(400).json({ error: 'No image files provided for upload' });
        }

        const uploadedImages = [];
        const sellerId = seller ? seller.id : (req.user ? req.user.id : 'admin');

        for (const file of files) {
          try {
            // Read file buffer from disk
            const buffer = fs.readFileSync(file.path);
            const base64Data = buffer.toString('base64');

            // Persist permanently in Cloud SQL PostgreSQL
            await cloudSqlRepo.saveUploadedImage({
              id: file.filename,
              sellerId,
              filename: file.originalname,
              mimeType: file.mimetype,
              size: file.size,
              data: base64Data,
            });

            uploadedImages.push({
              url: `/uploads/${file.filename}`,
              name: file.originalname,
              size: file.size,
              mimetype: file.mimetype,
            });
          } catch (persistErr) {
            console.error(`Failed to persist uploaded image ${file.filename} in Cloud SQL:`, persistErr);
            // Even if DB insert fails, fallback to local URL
            uploadedImages.push({
              url: `/uploads/${file.filename}`,
              name: file.originalname,
              size: file.size,
              mimetype: file.mimetype,
            });
          }
        }

        res.json({
          success: true,
          images: uploadedImages,
          message: `Successfully uploaded ${files.length} product ${files.length === 1 ? 'image' : 'images'}`,
        });
      });
    }
  );

  // Delete product image (only the seller who uploaded it or admin)
  app.delete(
    '/api/seller/images/:filename',
    requireAuth as express.RequestHandler,
    async (req: AuthenticatedRequest, res) => {
      try {
        const rawFilename = req.params.filename;
        const safeFilename = path.basename(rawFilename);
        const seller = req.seller || db.getSellerByUserId(req.user!.id);
        const isOwner = isOwnerAdmin(req.user!);

        if (!seller && !isOwner) {
          return res.status(401).json({ error: 'Not authorized' });
        }

        const record = await cloudSqlRepo.getUploadedImage(safeFilename);
        if (record && !isOwner && seller && record.sellerId !== seller.id) {
          return res.status(401).json({ error: 'You do not have permission to delete this image' });
        }

        // Delete from Cloud SQL
        await cloudSqlRepo.deleteUploadedImage(safeFilename, isOwner ? undefined : seller?.id);

        // Delete from local disk cache if exists
        const filePath = path.join(uploadsDir, safeFilename);
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch (e) {
            console.warn('Could not remove file from local disk:', e);
          }
        }

        res.json({ success: true, message: 'Image deleted successfully' });
      } catch (err: any) {
        console.error('Error deleting image:', err);
        res.status(500).json({ error: 'Failed to delete image' });
      }
    }
  );

  // Create new product (only approved sellers)
  app.post('/api/seller/products', requireApprovedSeller as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }

      const {
        name,
        categoryId,
        description,
        price,
        previousPrice,
        stockQuantity,
        imageUrl,
        images,
        isFeatured,
        country,
        state,
        city,
        lga,
        pickupLocation,
        latitude,
        longitude,
      } = req.body;

      if (!name || !categoryId || !price) {
        return res.status(400).json({ error: 'Name, category, and price are required' });
      }

      const settings = db.getSettings();
      const moderationStatus = settings.enableProductModeration ? 'pending' : 'approved';

      const imageList = Array.isArray(images) && images.length > 0
        ? images
        : (imageUrl ? [imageUrl] : ['/src/assets/images/product_sneakers_leather_1793290988558.jpg']);
      const primaryImage = imageUrl || imageList[0];

      const product = await db.createProduct({
        sellerId: seller.id,
        categoryId,
        name,
        description: description || '',
        price: parseFloat(price),
        previousPrice: previousPrice ? parseFloat(previousPrice) : null,
        stockQuantity: parseInt(stockQuantity || '1', 10),
        imageUrl: primaryImage,
        images: imageList,
        isFeatured: !!isFeatured,
        moderationStatus,
        country: country || seller.country,
        state: state || seller.state,
        city: city || seller.city,
        lga: lga || seller.lga,
        pickupLocation: pickupLocation || seller.pickupAddress || seller.location,
        latitude: latitude !== undefined && latitude !== null ? parseFloat(latitude) : undefined,
        longitude: longitude !== undefined && longitude !== null ? parseFloat(longitude) : undefined,
      });

      res.status(201).json(product);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to create product' });
    }
  });

  // Edit product (enforces ownership!)
  app.put('/api/seller/products/:id', requireApprovedSeller as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }

      const {
        name,
        categoryId,
        description,
        price,
        previousPrice,
        stockQuantity,
        availabilityStatus,
        imageUrl,
        images,
        country,
        state,
        city,
        lga,
        pickupLocation,
        latitude,
        longitude,
      } = req.body;

      const updates: any = {};
      if (name) updates.name = name;
      if (categoryId) updates.categoryId = categoryId;
      if (description !== undefined) updates.description = description;
      if (price !== undefined) updates.price = parseFloat(price);
      if (previousPrice !== undefined) updates.previousPrice = previousPrice ? parseFloat(previousPrice) : null;
      if (stockQuantity !== undefined) updates.stockQuantity = parseInt(stockQuantity, 10);
      if (availabilityStatus) updates.availabilityStatus = availabilityStatus;
      if (imageUrl) updates.imageUrl = imageUrl;
      if (images !== undefined) updates.images = Array.isArray(images) ? images : [];
      if (country !== undefined) updates.country = country;
      if (state !== undefined) updates.state = state;
      if (city !== undefined) updates.city = city;
      if (lga !== undefined) updates.lga = lga;
      if (pickupLocation !== undefined) updates.pickupLocation = pickupLocation;
      if (latitude !== undefined) updates.latitude = latitude !== null ? parseFloat(latitude) : null;
      if (longitude !== undefined) updates.longitude = longitude !== null ? parseFloat(longitude) : null;
      if (req.body.isFeatured !== undefined) updates.isFeatured = !!req.body.isFeatured;

      const updated = await db.updateProduct(req.params.id, seller.id, updates);
      if (!updated) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to update product' });
    }
  });

  // Toggle Featured Status for a product in merchant's store
  app.put('/api/seller/products/:id/feature', requireApprovedSeller as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      const updated = await db.toggleProductFeature(req.params.id, seller.id);
      if (!updated) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json({
        success: true,
        product: updated,
        message: updated.isFeatured ? 'Product is now featured in your store' : 'Product removed from featured items',
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to toggle product featured status' });
    }
  });

  // Get Store Analytics (Product views, Store visits, WhatsApp contact clicks)
  app.get('/api/seller/analytics', requireApprovedSeller as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      const analytics = db.getStoreAnalytics(seller.id);
      res.json(analytics);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch store analytics' });
    }
  });

  // Get and Update Store Announcement
  app.get('/api/seller/announcement', requireApprovedSeller as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      res.json({ announcement: seller.announcement || '' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch announcement' });
    }
  });

  app.put('/api/seller/announcement', requireApprovedSeller as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      const { announcement } = req.body;
      const updated = await db.updateSeller(seller.id, { announcement: announcement || '' }, req.user?.displayName);
      res.json({
        success: true,
        announcement: updated?.announcement || '',
        message: 'Store announcement updated successfully',
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update store announcement' });
    }
  });

  // Delete product (enforces ownership & real PostgreSQL deletion!)
  app.delete('/api/seller/products/:id', requireApprovedSeller as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const isOwner = req.user?.isOwner || req.user?.role === 'admin';
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller && !isOwner) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }

      const sellerId = isOwner && !seller ? null : (seller ? seller.id : null);
      const success = await db.deleteProduct(req.params.id, sellerId, req.user?.displayName || 'Merchant');
      if (!success) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ success: true, message: 'Product deleted permanently' });
    } catch (err: any) {
      const status = err.message?.startsWith('Unauthorized') ? 401 : 500;
      res.status(status).json({ error: err.message || 'Failed to delete product permanently' });
    }
  });

  // Get My Seller Reviews & Rating Overview
  app.get('/api/seller/reviews', requireApprovedSeller as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      const result = db.getMerchantReviews(seller.id, { includeModeration: true });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch reviews' });
    }
  });

  // Respond to a customer review
  app.post('/api/seller/reviews/:id/reply', requireApprovedSeller as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      const { replyText } = req.body;
      const updated = db.respondToReview(req.params.id, seller.id, replyText);
      res.json({ review: updated, message: 'Your response has been published' });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to post reply' });
    }
  });

  // Report an abusive or fraudulent review for admin moderation
  app.post('/api/seller/reviews/:id/report', requireApprovedSeller as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      const { reason } = req.body;
      const updated = db.reportReview(req.params.id, seller.id, reason);
      res.json({
        review: updated,
        message: 'Review reported to marketplace administration for investigation',
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to report review' });
    }
  });

  // Get incoming customer WhatsApp orders
  app.get('/api/seller/orders', requireApprovedSeller as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      const orders = db.getSellerOrders(seller.id);
      res.json({ orders });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch orders' });
    }
  });

  // Mark an order as completed & delivered (Validates purchase verification)
  app.post('/api/seller/orders/:id/complete', requireApprovedSeller as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const seller = req.seller || db.getSellerByUserId(req.user!.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller profile not found' });
      }
      const order = db.updateOrderStatus(req.params.id, 'completed', seller.id);
      res.json({
        order,
        message: 'Order marked as completed! Any customer review with this order code is now a Verified Purchase.',
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to complete order' });
    }
  });

  // ==========================================
  // EXCLUSIVE OWNER ADMINISTRATOR ROUTES (/api/admin/*)
  // Strictly restricted to Antonio El Yudo (antonioelyudo@gmail.com)
  // ==========================================

  // Check Owner Status (Does not expose email address)
  app.get('/api/admin/owner-info', (req: AuthenticatedRequest, res) => {
    res.json({
      isOwnerLoggedIn: !!(req.user && isOwnerAdmin(req.user)),
    });
  });

  // Owner Overview Statistics
  app.get('/api/admin/stats', requireOwnerAdmin as express.RequestHandler, (req, res) => {
    res.json(db.getStats());
  });

  // Owner Audit Logs
  app.get('/api/admin/audit-logs', requireOwnerAdmin as express.RequestHandler, (req, res) => {
    res.json(db.getAuditLogs());
  });

  // View All Registered Accounts (Account Name, Email, Type, Created Date)
  app.get('/api/admin/users', requireOwnerAdmin as express.RequestHandler, (req, res) => {
    const users = db.getAllUsers();
    const enriched = users.map((u) => {
      const seller = db.getSellerByUserId(u.id);
      const accountType = u.isOwner || u.role === 'admin'
        ? 'admin'
        : (seller || u.role === 'seller' ? 'vendor' : 'customer');
      return {
        ...u,
        accountType,
        shopName: seller?.shopName || null,
        seller: seller ? {
          id: seller.id,
          shopName: seller.shopName,
          whatsappNumber: seller.whatsappNumber,
          location: seller.location,
          approvalStatus: seller.approvalStatus,
          verificationMethod: seller.verificationMethod,
          autoVerificationScheduledFor: seller.autoVerificationScheduledFor,
          verifiedAt: seller.verifiedAt,
        } : null,
      };
    });
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(enriched);
  });

  // Permanently Delete User Account & All Related Data (Owner only)
  app.delete('/api/admin/users/:id', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const targetUser = db.getUserById(req.params.id);
      if (!targetUser) {
        return res.status(404).json({ error: 'Account not found' });
      }
      if (targetUser.isOwner || targetUser.email.toLowerCase().trim() === AUTHORIZED_OWNER_EMAIL.toLowerCase()) {
        return res.status(423).json({ error: 'The authorized admin account cannot be deleted.' });
      }
      const deleted = await db.deleteUser(req.params.id, req.user?.email || 'Marketplace Administrator');
      if (!deleted) {
        return res.status(404).json({ error: 'Account not found' });
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ success: true, message: 'Account and associated records permanently deleted' });
    } catch (err: any) {
      const status = err.message?.includes('prohibited') ? 423 : 400;
      res.status(status).json({ error: err.message || 'Failed to delete user' });
    }
  });

  // Purge All Demo / Test Accounts (Owner only)
  app.post('/api/admin/purge-test-accounts', requireOwnerAdmin as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const result = db.purgeAllTestAccounts(req.user?.displayName || 'Marketplace Administrator');
    res.json({ success: true, ...result });
  });

  // Suspend User / Merchant Account (Reversible)
  app.post('/api/admin/accounts/suspend', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId, reason } = req.body;
      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
      }
      const result = await db.suspendAccount(
        userId,
        reason || 'Policy violation or suspicious activity',
        req.user?.displayName || 'Marketplace Administrator'
      );
      res.json({ success: true, message: 'Account successfully suspended.', ...result });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to suspend account' });
    }
  });

  // Restore Suspended / Restricted Account
  app.post('/api/admin/accounts/restore', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
      }
      const result = await db.restoreAccount(
        userId,
        req.user?.displayName || 'Marketplace Administrator'
      );
      res.json({ success: true, message: 'Account access successfully restored.', ...result });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to restore account' });
    }
  });

  // Permanently Ban User / Merchant Account (Irreversible, blocks Google login & re-registration)
  app.post('/api/admin/accounts/ban', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId, reason } = req.body;
      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
      }
      const result = await db.permanentlyBanAccount(
        userId,
        reason || 'Severe violation of marketplace policies',
        req.user?.displayName || 'Marketplace Administrator'
      );
      res.json({
        success: true,
        message: 'Account permanently banned. Login and re-registration with this Google account or email are permanently restricted.',
        ...result,
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to permanently ban account' });
    }
  });

  // Remove Merchant Store from Public Marketplace
  app.post('/api/admin/stores/:id/remove', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const { reason } = req.body;
      const seller = await db.removeStore(
        req.params.id,
        reason || 'Store removed by marketplace administrator',
        req.user?.displayName || 'Marketplace Administrator'
      );
      res.json({ success: true, message: 'Store removed from public visibility.', seller });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to remove store' });
    }
  });

  // Get All Permanently Banned Identities
  app.get('/api/admin/banned-identities', requireOwnerAdmin as express.RequestHandler, (req, res) => {
    res.json(db.getBannedIdentities());
  });

  // Unban Identity (Owner admin pardon)
  app.post('/api/admin/banned-identities/:id/unban', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const success = await db.unbanIdentity(req.params.id, req.user?.displayName || 'Marketplace Administrator');
      if (!success) {
        return res.status(404).json({ error: 'Banned identity record not found' });
      }
      res.json({ success: true, message: 'Ban successfully lifted. Account may now sign in or register.' });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to unban identity' });
    }
  });

  // View All Sellers (with status and notes)
  app.get('/api/admin/sellers', requireOwnerAdmin as express.RequestHandler, (req, res) => {
    const sellers = db.getAllSellers(true);
    res.json(sellers);
  });

  // View Seller Applications
  app.get('/api/admin/applications', requireOwnerAdmin as express.RequestHandler, (req, res) => {
    res.json(db.getApplications());
  });

  // Approve / Reject / Request Corrections / Suspend / Reactivate Seller
  app.put('/api/admin/sellers/:id/status', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const { status, notes } = req.body;
      const validStatuses = ['pending', 'approved', 'rejected', 'corrections_requested', 'suspended', 'banned'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: `Invalid approval status. Must be one of: ${validStatuses.join(', ')}` });
      }

      const updated = await db.updateSellerApprovalStatus(
        req.params.id,
        status,
        req.user?.displayName || 'Marketplace Administrator',
        notes
      );
      if (!updated) {
        return res.status(404).json({ error: 'Seller not found' });
      }

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update seller status' });
    }
  });

  // Toggle Featured Store Status (Admin can feature top merchants)
  app.put('/api/admin/sellers/:id/featured', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const seller = db.getSellerById(req.params.id);
      if (!seller) {
        return res.status(404).json({ error: 'Seller not found' });
      }
      const isFeatured = req.body.isFeatured !== undefined ? !!req.body.isFeatured : !seller.isFeaturedStore;
      const updated = await db.updateSeller(seller.id, { isFeaturedStore: isFeatured }, req.user?.displayName);
      res.json({
        success: true,
        seller: updated,
        message: isFeatured ? `${seller.shopName} is now a Featured Store` : `${seller.shopName} removed from featured stores`,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update featured store status' });
    }
  });

  // Strict Admin Analytics (Vendors, Products Uploaded, Website Visitors with date filtering)
  app.get('/api/admin/analytics', requireOwnerAdmin as express.RequestHandler, async (req, res) => {
    try {
      const rawRange = typeof req.query.range === 'string' ? req.query.range : 'all';
      const validRanges = ['today', '7d', '30d', 'all'];
      const range = (validRanges.includes(rawRange) ? rawRange : 'all') as 'today' | '7d' | '30d' | 'all';
      const analytics = await db.getAdminAnalytics(range);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json(analytics);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch admin analytics' });
    }
  });

  // ==========================================
  // ADMIN ADVERTISEMENT MANAGEMENT ROUTES
  // ==========================================

  // List all advertisements (with real computed status: active, scheduled, paused, expired)
  app.get('/api/admin/advertisements', requireOwnerAdmin as express.RequestHandler, async (_req, res) => {
    try {
      const ads = await db.getAllAdvertisementsAdmin();
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ advertisements: ads });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch advertisements' });
    }
  });

  // Upload advertisement image (stored permanently in PostgreSQL + served via /uploads/:filename)
  app.post(
    '/api/admin/advertisements/upload',
    requireOwnerAdmin as express.RequestHandler,
    (req: AuthenticatedRequest, res) => {
      uploadImages.single('image')(req, res, async (err: any) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'Image too large. Maximum allowed size is 5 MB.' });
          }
          return res.status(400).json({ error: `Upload error: ${err.message}` });
        } else if (err) {
          return res.status(400).json({ error: err.message || 'Advertisement image upload failed' });
        }

        const file = req.file;
        if (!file) {
          return res.status(400).json({ error: 'No advertisement image file provided' });
        }

        try {
          const buffer = fs.readFileSync(file.path);
          const base64Data = buffer.toString('base64');
          await cloudSqlRepo.saveUploadedImage({
            id: file.filename,
            sellerId: 'admin_advertisement',
            filename: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            data: base64Data,
          });
        } catch (persistErr) {
          console.error(`Failed to persist ad image ${file.filename} in Cloud SQL:`, persistErr);
        }

        res.json({
          success: true,
          url: `/uploads/${file.filename}`,
          name: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
        });
      });
    }
  );

  // Create advertisement
  app.post('/api/admin/advertisements', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const {
        title,
        description,
        advertiserName,
        imageUrl,
        destinationUrl,
        placement,
        status,
        startDate,
        endDate,
      } = req.body || {};

      if (!title || !title.trim()) {
        return res.status(400).json({ error: 'Advertisement title is required' });
      }
      if (!advertiserName || !advertiserName.trim()) {
        return res.status(400).json({ error: 'Advertiser or business name is required' });
      }
      if (!imageUrl || !imageUrl.trim()) {
        return res.status(400).json({ error: 'Advertisement image is required' });
      }
      if (!destinationUrl || !destinationUrl.trim()) {
        return res.status(400).json({ error: 'Destination link or contact URL is required' });
      }
      if (!startDate || !endDate) {
        return res.status(400).json({ error: 'Start date and end date are required' });
      }

      const startMs = new Date(startDate).getTime();
      const endMs = new Date(endDate).getTime();
      if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
        return res.status(400).json({ error: 'Invalid start or end date format' });
      }
      if (endMs <= startMs) {
        return res.status(400).json({ error: 'End date must be after start date' });
      }

      const validPlacements = ['homepage_banner', 'homepage_feed', 'products_catalog', 'all_pages'];
      const safePlacement = validPlacements.includes(placement) ? placement : 'homepage_banner';

      const ad = await db.createAdvertisement({
        title,
        description: description || '',
        advertiserName,
        imageUrl,
        destinationUrl,
        placement: safePlacement,
        status: status === 'paused' ? 'paused' : 'published',
        startDate,
        endDate,
        createdBy: req.user?.email || AUTHORIZED_OWNER_EMAIL,
      });

      res.status(201).json({ advertisement: ad });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to create advertisement' });
    }
  });

  // Update advertisement (edit details, dates, publish/pause)
  app.put('/api/admin/advertisements/:id', requireOwnerAdmin as express.RequestHandler, async (req, res) => {
    try {
      const updates = req.body || {};
      if (updates.startDate && updates.endDate) {
        const startMs = new Date(updates.startDate).getTime();
        const endMs = new Date(updates.endDate).getTime();
        if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
          return res.status(400).json({ error: 'End date must be after start date' });
        }
      }

      const updated = await db.updateAdvertisement(req.params.id, updates);
      if (!updated) {
        return res.status(404).json({ error: 'Advertisement not found' });
      }
      res.json({ advertisement: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update advertisement' });
    }
  });

  // Delete advertisement permanently
  app.delete('/api/admin/advertisements/:id', requireOwnerAdmin as express.RequestHandler, async (req, res) => {
    try {
      const deleted = await db.deleteAdvertisement(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Advertisement not found' });
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ success: true, message: 'Advertisement permanently deleted' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to delete advertisement' });
    }
  });

  // Admin Reports Management
  app.get('/api/admin/reports', requireOwnerAdmin as express.RequestHandler, (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const reports = db.getReports(status);
      res.json({ reports });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch reports' });
    }
  });

  app.put('/api/admin/reports/:id', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const { status, adminNotes, action } = req.body;
      const validStatuses = ['pending', 'reviewed', 'resolved', 'dismissed'];
      if (status && !validStatuses.includes(status)) {
        return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
      }

      // Execute quick action if requested
      if (action === 'hide_product') {
        const reports = db.getReports();
        const report = reports.find((r) => r.id === req.params.id);
        if (report && report.reportType === 'product') {
          await db.updateProduct(report.targetId, null, { moderationStatus: 'archived' }, req.user?.displayName);
        }
      } else if (action === 'suspend_seller') {
        const reports = db.getReports();
        const report = reports.find((r) => r.id === req.params.id);
        const sellerId = report?.sellerId || (report?.reportType === 'merchant' ? report?.targetId : null);
        if (sellerId) {
          await db.updateSellerApprovalStatus(sellerId, 'suspended', req.user?.displayName, 'Suspended due to customer report');
        }
      }

      const updated = await db.updateReportStatus(req.params.id, status || 'resolved', adminNotes);
      if (!updated) {
        return res.status(404).json({ error: 'Report not found' });
      }
      res.json({ success: true, report: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update report' });
    }
  });

  // Admin Products Management
  app.get('/api/admin/products', requireOwnerAdmin as express.RequestHandler, async (req, res) => {
    await db.refreshProductsFromCloudSql();
    const result = db.getProducts({
      includeUnavailable: true,
      includeUnmoderated: true,
      limit: 200,
    });
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(result);
  });

  // Admin Update / Moderate Product
  app.put('/api/admin/products/:id', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const updated = await db.updateProduct(
        req.params.id,
        null,
        req.body,
        req.user?.displayName || 'Marketplace Administrator'
      );
      if (!updated) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update product' });
    }
  });

  // Admin Delete Product
  app.delete('/api/admin/products/:id', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const success = await db.deleteProduct(
        req.params.id,
        null,
        req.user?.displayName || 'Marketplace Administrator'
      );
      if (!success) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ success: true, message: 'Product deleted permanently' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to delete product permanently' });
    }
  });

  // Admin: View all merchant reviews with filtering and reporting status
  app.get('/api/admin/reviews', requireOwnerAdmin as express.RequestHandler, (req, res) => {
    try {
      const { status, reportedOnly } = req.query;
      const reviews = db.adminGetAllReviews({
        status: status as string,
        reportedOnly: reportedOnly === 'true',
      });
      res.json({ reviews });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to fetch reviews' });
    }
  });

  // Admin: Moderate review (approve / hide / remove) with audit log
  app.post('/api/admin/reviews/:id/moderate', requireOwnerAdmin as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const { action, notes } = req.body;
      if (!['approve', 'hide', 'remove'].includes(action)) {
        return res.status(400).json({ error: 'Action must be approve, hide, or remove' });
      }
      const updated = db.adminModerateReview(
        req.params.id,
        action,
        req.user?.displayName || req.user?.email || 'Marketplace Administrator',
        notes
      );
      res.json({ review: updated, message: `Review successfully ${action}d` });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to moderate review' });
    }
  });

  // Admin Category Management
  app.post('/api/admin/categories', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const { name, description, displayOrder } = req.body;
      if (!name) {
        return res.status(400).json({ error: 'Category name is required' });
      }
      const cat = await db.createCategory(
        name,
        description || '',
        displayOrder,
        req.user?.displayName || 'Marketplace Administrator'
      );
      res.status(201).json(cat);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to create category' });
    }
  });

  app.put('/api/admin/categories/:id', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    const updated = await db.updateCategory(
      req.params.id,
      req.body,
      req.user?.displayName || 'Marketplace Administrator'
    );
    if (!updated) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json(updated);
  });

  app.delete('/api/admin/categories/:id', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    const success = await db.deleteCategory(
      req.params.id,
      req.user?.displayName || 'Marketplace Administrator'
    );
    res.json({ success });
  });

  // Admin Settings Update (including delay minutes)
  app.put('/api/admin/settings', requireOwnerAdmin as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    const updated = await db.updateSettings(req.body, req.user?.displayName || 'Marketplace Administrator');
    res.json(updated);
  });

  app.put('/api/admin/account/profile', requireOwnerAdmin as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    try {
      const { displayName } = req.body;
      if (!displayName || !displayName.trim()) {
        return res.status(400).json({ error: 'Display name cannot be empty' });
      }
      const updated = db.updateUserProfile(req.user!.id, displayName.trim());
      db.addAuditLog('owner_profile_updated', 'Marketplace Administrator', `Owner name changed to "${displayName.trim()}"`);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update profile' });
    }
  });

  // ==========================================
  // VITE DEV MIDDLEWARE / STATIC PRODUCTION
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    // Fallback for direct <img src="/src/assets/..."> paths not handled by Vite
    app.use('/src/assets', express.static(path.resolve(__dirname, 'src/assets')));
  } else {
    app.use('/src/assets', express.static(path.resolve(__dirname, 'src/assets')));
    app.use(
      express.static(path.resolve(__dirname, 'dist'), {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return res.status(404).json({ error: 'Not found' });
      }
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Vendora Full-Stack Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup failure:', err);
  process.exit(1);
});
