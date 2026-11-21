import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  User,
  Seller,
  Category,
  Product,
  SellerApplication,
  MarketplaceSettings,
  MarketplaceStats,
  SellerApprovalStatus,
  ModerationStatus,
  ProductAvailability,
  AdminAuditLog,
  MerchantReview,
  MerchantOrder,
  MerchantRatingStats,
  MarketplaceReport,
  StoreAnalyticsSummary,
  AdminAnalyticsSummary,
  AdminActivityPoint,
  EngagedVendorStat,
  AnalyticsDateRange,
  ReportStatus,
  BannedIdentity,
  Advertisement,
  AdvertisementLifecycleStatus,
  AdvertisementPlacement,
} from '../types/index.js';
import { AUTHORIZED_OWNER_EMAIL } from './auth.js';
import { cloudSqlRepo } from './cloudsql-repo.js';
import { deleteStoreProfilePicture, isSupabaseStorePictureUrl } from './supabase-storage.js';
import { calculateDistanceKm } from '../utils/distance.js';
import { CITY_COORDINATES, NIGERIAN_STATES } from '../utils/nigeria-locations.js';

export interface UserRecord extends User {
  passwordHash?: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  role: string;
  expiresAt: string;
}

interface DatabaseSchema {
  users: UserRecord[];
  sellers: Seller[];
  categories: Category[];
  products: Product[];
  sellerApplications: SellerApplication[];
  auditLogs: AdminAuditLog[];
  settings: MarketplaceSettings;
  sessions: SessionRecord[];
  reviews: MerchantReview[];
  orders: MerchantOrder[];
  reports: MarketplaceReport[];
  bannedIdentities: BannedIdentity[];
  deletedAccountBlocks?: Array<{
    id: string;
    email: string;
    googleId?: string;
    deletedBy: string;
    deletedAt: string;
  }>;
  advertisements?: Advertisement[];
  siteVisits?: Array<{
    id: string;
    visitorId: string;
    sessionId: string;
    path: string;
    createdAt: string;
  }>;
  deletedProductIds?: string[];
  events: Array<{
    id: string;
    eventType: 'product_view' | 'store_visit' | 'whatsapp_click';
    sellerId: string;
    productId?: string;
    productName?: string;
    visitorId?: string;
    createdAt: string;
  }>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'marketplace.json');

class MarketplaceDatabase {
  private data: DatabaseSchema;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;
  private pgConnected = false;
  private lastProductSyncAt = 0;

  constructor() {
    this.data = this.loadDatabase();
    this.processScheduledVerifications();
  }

  async init(): Promise<void> {
    if (this.isInitialized) return;
    if (!this.initPromise) {
      this.initPromise = (async () => {
        await this.syncFromCloudSql();
        this.processScheduledVerifications();
        this.isInitialized = true;
      })();
    }
    return this.initPromise;
  }

  private mapPgProduct(p: any): Product {
    return {
      id: p.id,
      sellerId: p.sellerId,
      categoryId: p.categoryId,
      name: p.name,
      slug: p.slug,
      description: p.description,
      price: p.price,
      previousPrice: p.previousPrice ?? null,
      stockQuantity: p.stockQuantity,
      availabilityStatus: p.availabilityStatus as ProductAvailability,
      moderationStatus: p.moderationStatus as ModerationStatus,
      isFeatured: p.isFeatured,
      imageUrl: p.imageUrl,
      images: Array.isArray(p.images)
        ? (p.images as string[])
        : p.imageUrl ? [p.imageUrl] : [],
      country: p.country || 'Nigeria',
      state: p.state || undefined,
      city: p.city || undefined,
      lga: p.lga || undefined,
      pickupLocation: p.pickupLocation || undefined,
      latitude: p.latitude !== null ? p.latitude : undefined,
      longitude: p.longitude !== null ? p.longitude : undefined,
      viewsCount: p.viewsCount ?? 0,
      whatsappClicksCount: p.whatsappClicksCount ?? 0,
      createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
      updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : String(p.updatedAt),
    };
  }

  /**
   * Refresh live product list directly from PostgreSQL (single source of truth)
   * Prevents stale in-memory state or multi-instance resurrection of deleted products.
   */
  async refreshProductsFromCloudSql(force = false): Promise<void> {
    if (!this.pgConnected && !force) return;
    if (!force && Date.now() - this.lastProductSyncAt < 2000) return;

    try {
      const pgProducts = await cloudSqlRepo.getAllProducts();
      this.pgConnected = true;
      this.data.products = pgProducts.map((p) => this.mapPgProduct(p));
      this.lastProductSyncAt = Date.now();
      this.saveDatabase();
    } catch (err) {
      console.warn('Notice: Could not refresh products from PostgreSQL:', err);
    }
  }

  async syncFromCloudSql() {
    try {
      const pgData = await cloudSqlRepo.loadAll();
      if (!pgData.connected) {
        console.warn('Cloud SQL not connected during sync; keeping local database.');
        return;
      }
      this.pgConnected = true;

      // 1. Synchronize Categories (PG authoritative once populated; seed defaults only if empty)
      if (pgData.categories && pgData.categories.length > 0) {
        this.data.categories = pgData.categories.map((cat) => ({
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          isActive: cat.isActive,
          displayOrder: cat.displayOrder,
          createdAt: cat.createdAt.toISOString(),
          updatedAt: cat.updatedAt.toISOString(),
        }));
      } else {
        for (const cat of this.data.categories) {
          await cloudSqlRepo.upsertCategory(cat).catch((e) => console.error('Cloud SQL category sync err:', e));
        }
      }

      // 2. Synchronize Users (PG authoritative; only ensure Owner Admin exists if missing)
      if (pgData.users && pgData.users.length > 0) {
        this.data.users = pgData.users.map((u) => ({
          id: u.id,
          email: u.email.toLowerCase().trim(),
          displayName: u.displayName,
          role: u.role as any,
          isOwner: u.isOwner,
          avatarUrl: u.avatarUrl || undefined,
          googleId: u.googleId || undefined,
          authProvider: u.authProvider as any,
          onboardingComplete: u.onboardingComplete,
          emailVerified: u.emailVerified,
          isBanned: !!u.isBanned,
          bannedAt: u.bannedAt ? u.bannedAt.toISOString() : undefined,
          banReason: u.banReason || undefined,
          bannedBy: u.bannedBy || undefined,
          createdAt: u.createdAt.toISOString(),
          updatedAt: u.updatedAt.toISOString(),
        }));
      }
      const ownerEmailClean = AUTHORIZED_OWNER_EMAIL.toLowerCase().trim();
      const ownerInMemory = this.data.users.find((u) => u.email.toLowerCase().trim() === ownerEmailClean);
      if (ownerInMemory && !pgData.users.some((u) => u.email.toLowerCase().trim() === ownerEmailClean)) {
        await cloudSqlRepo.upsertUser(ownerInMemory).catch((e) => console.error('Cloud SQL owner user sync err:', e));
      }

      // 3. Synchronize Sellers / Stores (PG authoritative)
      this.data.sellers = (pgData.sellers || []).map((s) => ({
        id: s.id,
        ownerUserId: s.ownerUserId,
        shopName: s.shopName,
        slug: s.slug,
        description: s.description,
        logoUrl: s.logoUrl || undefined,
        contactPhone: s.contactPhone || undefined,
        whatsappNumber: s.whatsappNumber,
        location: s.location || undefined,
        country: s.country || 'Nigeria',
        state: s.state || undefined,
        city: s.city || undefined,
        lga: s.lga || undefined,
        pickupAddress: s.pickupAddress || undefined,
        latitude: s.latitude !== null ? s.latitude : undefined,
        longitude: s.longitude !== null ? s.longitude : undefined,
        contactEmail: s.contactEmail,
        approvalStatus: s.approvalStatus as SellerApprovalStatus,
        statusNotes: s.statusNotes || undefined,
        emailVerified: s.emailVerified,
        autoVerificationScheduledFor: s.autoVerificationScheduledFor ? s.autoVerificationScheduledFor.toISOString() : undefined,
        verifiedAt: s.verifiedAt ? s.verifiedAt.toISOString() : undefined,
        verificationMethod: s.verificationMethod as any,
        averageRating: s.averageRating ?? 0,
        totalReviews: s.totalReviews ?? 0,
        announcement: s.announcement || undefined,
        isFeaturedStore: !!s.isFeaturedStore,
        viewsCount: s.viewsCount ?? 0,
        whatsappClicksCount: s.whatsappClicksCount ?? 0,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
      }));

      // 4. Synchronize Products (Strictly PG authoritative - NEVER push stale JSON products back into PostgreSQL!)
      this.data.products = (pgData.products || []).map((p) => this.mapPgProduct(p));
      this.lastProductSyncAt = Date.now();

      // 5. Synchronize Seller Applications (Strictly PG authoritative so permanently deleted accounts never resurrect stale local entries)
      this.data.sellerApplications = (pgData.sellerApplications || []).map((a) => ({
        id: a.id,
        ownerUserId: a.ownerUserId,
        requestedShopName: a.requestedShopName,
        requestedWhatsapp: a.requestedWhatsapp,
        requestedContactPhone: a.requestedContactPhone || undefined,
        requestedLocation: a.requestedLocation || undefined,
        requestedDescription: a.requestedDescription,
        contactEmail: a.contactEmail,
        applicationStatus: a.applicationStatus as SellerApprovalStatus,
        reviewNotes: a.reviewNotes || undefined,
        reviewedBy: a.reviewedBy || undefined,
        reviewedAt: a.reviewedAt ? a.reviewedAt.toISOString() : undefined,
        createdAt: a.createdAt.toISOString(),
      }));

      // 6. Synchronize Settings
      if (pgData.settings) {
        const mName = (!pgData.settings.marketplaceName || pgData.settings.marketplaceName === 'MarketHub Nigeria' || pgData.settings.marketplaceName === 'AfriMarket Multi-Vendor')
          ? 'Vendora Nigeria'
          : pgData.settings.marketplaceName;
        const cEmail = (pgData.settings.contactEmail === 'support@markethub.ng' || pgData.settings.contactEmail === 'support@afrimarket.com' || pgData.settings.contactEmail?.toLowerCase().trim() === AUTHORIZED_OWNER_EMAIL.toLowerCase().trim())
          ? 'support@vendora.ng'
          : pgData.settings.contactEmail;

        this.data.settings = {
          ...this.data.settings,
          marketplaceName: mName,
          currencyCode: pgData.settings.currencyCode,
          currencySymbol: pgData.settings.currencySymbol,
          supportWhatsapp: pgData.settings.supportWhatsapp,
          contactEmail: cEmail,
          autoApproveSellers: pgData.settings.autoApproveSellers,
          autoVerificationDelayMinutes: pgData.settings.autoVerificationDelayMinutes,
          enableProductModeration: pgData.settings.enableProductModeration,
          announcementText: pgData.settings.announcementText,
        };

        if (mName !== pgData.settings.marketplaceName || cEmail !== pgData.settings.contactEmail) {
          await cloudSqlRepo.saveSettings(this.data.settings).catch((e) => console.error('Cloud SQL settings sync rebrand err:', e));
        }
      } else {
        await cloudSqlRepo.saveSettings(this.data.settings).catch((e) => console.error('Cloud SQL settings sync err:', e));
      }

      // 7. Synchronize Audit Logs
      if (pgData.auditLogs && pgData.auditLogs.length > 0) {
        for (const log of pgData.auditLogs) {
          if (!this.data.auditLogs.some((l) => l.id === log.id)) {
            this.data.auditLogs.push({
              id: log.id,
              action: log.action,
              performedBy: log.performedBy,
              targetId: log.targetId || undefined,
              targetName: log.targetName || undefined,
              details: log.details,
              timestamp: log.timestamp.toISOString(),
            });
          }
        }
      }

        // 8. Synchronize Orders
        if (pgData.orders && pgData.orders.length > 0) {
          for (const o of pgData.orders) {
            const existing = this.data.orders.find((ord) => ord.id === o.id);
            const ordObj: MerchantOrder = {
              id: o.id,
              orderCode: o.orderCode,
              sellerId: o.sellerId,
              customerName: o.customerName,
              customerPhone: o.customerPhone || undefined,
              customerEmail: o.customerEmail || undefined,
              items: o.items as any,
              totalAmount: o.totalAmount,
              status: o.status as any,
              confirmedAt: o.confirmedAt ? o.confirmedAt.toISOString() : undefined,
              createdAt: o.createdAt.toISOString(),
            };
            if (existing) {
              Object.assign(existing, ordObj);
            } else {
              this.data.orders.push(ordObj);
            }
          }
        }

        // 9. Synchronize Reviews
        if (pgData.reviews && pgData.reviews.length > 0) {
          for (const r of pgData.reviews) {
            const existing = this.data.reviews.find((rev) => rev.id === r.id);
            const revObj: MerchantReview = {
              id: r.id,
              sellerId: r.sellerId,
              orderCode: r.orderCode || undefined,
              customerName: r.customerName,
              customerEmail: r.customerEmail,
              rating: r.rating,
              communicationRating: r.communicationRating ?? 5,
              serviceRating: r.serviceRating ?? 5,
              accuracyRating: r.accuracyRating ?? 5,
              comment: r.comment,
              isVerifiedPurchase: r.isVerifiedPurchase,
              verificationStatus: r.verificationStatus as any,
              sellerReply: r.sellerReply || undefined,
              sellerRepliedAt: r.sellerRepliedAt ? r.sellerRepliedAt.toISOString() : undefined,
              isReported: r.isReported,
              reportReason: r.reportReason || undefined,
              reportedAt: r.reportedAt ? r.reportedAt.toISOString() : undefined,
              moderationStatus: r.moderationStatus as any,
              createdAt: r.createdAt.toISOString(),
              updatedAt: r.updatedAt.toISOString(),
            };
            if (existing) {
              Object.assign(existing, revObj);
            } else {
              this.data.reviews.push(revObj);
            }
          }
        }

        // 10. Synchronize Banned Identities
        if (pgData.bannedIdentities && pgData.bannedIdentities.length > 0) {
          for (const b of pgData.bannedIdentities) {
            const cleanEmail = b.email.toLowerCase().trim();
            const existing = this.data.bannedIdentities.find(
              (item) => item.id === b.id || item.email.toLowerCase().trim() === cleanEmail
            );
            const banObj: BannedIdentity = {
              id: b.id,
              email: cleanEmail,
              googleId: b.googleId || undefined,
              originalUserId: b.originalUserId || undefined,
              originalShopName: b.originalShopName || undefined,
              reason: b.reason,
              bannedBy: b.bannedBy,
              bannedAt: b.bannedAt.toISOString(),
            };
            if (existing) {
              Object.assign(existing, banObj);
            } else {
              this.data.bannedIdentities.push(banObj);
            }
          }
        }

        // 10b. Synchronize Deleted Account Blocks
        if (pgData.deletedAccountBlocks && pgData.deletedAccountBlocks.length > 0) {
          this.data.deletedAccountBlocks = pgData.deletedAccountBlocks.map((d) => ({
            id: d.id,
            email: d.email.toLowerCase().trim(),
            googleId: d.googleId || undefined,
            deletedBy: d.deletedBy,
            deletedAt: d.deletedAt.toISOString(),
          }));
        }

        // 10c. Synchronize Advertisements (PG authoritative)
        if (pgData.advertisements) {
          this.data.advertisements = pgData.advertisements.map((ad) => ({
            id: ad.id,
            title: ad.title,
            description: ad.description || '',
            advertiserName: ad.advertiserName,
            imageUrl: ad.imageUrl,
            destinationUrl: ad.destinationUrl,
            placement: (ad.placement as AdvertisementPlacement) || 'homepage_banner',
            status: (ad.status === 'paused' ? 'paused' : 'published'),
            startDate: ad.startDate.toISOString(),
            endDate: ad.endDate.toISOString(),
            createdBy: ad.createdBy,
            createdAt: ad.createdAt.toISOString(),
            updatedAt: ad.updatedAt.toISOString(),
          }));
        }

        // 11. Process any scheduled approvals that are now due
        this.processScheduledVerifications();

        // 12. Persist synchronized state
        this.saveDatabase();
        console.log(`✅ Cloud SQL Database Synchronized: ${this.data.users.length} users, ${this.data.sellers.length} sellers, ${this.data.products.length} products, ${this.data.advertisements?.length || 0} ads.`);
      } catch (err) {
        console.error('Cloud SQL initial sync notice:', err);
      }
    }

    private loadDatabase(): DatabaseSchema {
      try {
        if (!fs.existsSync(DATA_DIR)) {
          fs.mkdirSync(DATA_DIR, { recursive: true });
        }

        if (fs.existsSync(DB_FILE)) {
          const raw = fs.readFileSync(DB_FILE, 'utf-8');
          const parsed = JSON.parse(raw);
          if (parsed.users && parsed.sellers && parsed.categories) {
            if (!Array.isArray(parsed.auditLogs)) parsed.auditLogs = [];
            if (!Array.isArray(parsed.sessions)) parsed.sessions = [];
            if (!Array.isArray(parsed.products)) parsed.products = [];
            if (!Array.isArray(parsed.sellerApplications)) parsed.sellerApplications = [];
            if (!Array.isArray(parsed.reviews)) parsed.reviews = [];
            if (!Array.isArray(parsed.orders)) parsed.orders = [];
            if (!Array.isArray(parsed.reports)) parsed.reports = [];
            if (!Array.isArray(parsed.events)) parsed.events = [];
            if (!Array.isArray(parsed.bannedIdentities)) parsed.bannedIdentities = [];
            if (!Array.isArray(parsed.deletedAccountBlocks)) parsed.deletedAccountBlocks = [];
            if (!Array.isArray(parsed.advertisements)) parsed.advertisements = [];
            if (!Array.isArray(parsed.siteVisits)) parsed.siteVisits = [];
            if (!Array.isArray(parsed.deletedProductIds)) parsed.deletedProductIds = [];

            // Permanently filter out any deleted products that might linger
            if (parsed.deletedProductIds.length > 0) {
              const deletedSet = new Set(parsed.deletedProductIds);
              parsed.products = parsed.products.filter((p: Product) => !deletedSet.has(p.id));
            }

          // Ensure default settings include autoVerificationDelayMinutes and sanitize contactEmail
          if (!parsed.settings) {
            parsed.settings = this.getDefaultSettings();
          } else {
            if (typeof parsed.settings.autoVerificationDelayMinutes !== 'number') {
              parsed.settings.autoVerificationDelayMinutes = 5;
            }
            if (parsed.settings.contactEmail?.toLowerCase().trim() === AUTHORIZED_OWNER_EMAIL.toLowerCase().trim() || parsed.settings.contactEmail === 'support@markethub.ng') {
              parsed.settings.contactEmail = 'support@vendora.ng';
            }
            if (!parsed.settings.marketplaceName || parsed.settings.marketplaceName === 'MarketHub Nigeria') {
              parsed.settings.marketplaceName = 'Vendora Nigeria';
            }
          }

          // Ensure Antonio El Yudo (antonioelyudo@gmail.com) is permanently preserved as exclusive Owner Administrator
          const ownerEmailClean = AUTHORIZED_OWNER_EMAIL.toLowerCase().trim();
          let ownerUser = parsed.users.find(
            (u: UserRecord) => u.email.toLowerCase().trim() === ownerEmailClean
          );

          const now = new Date().toISOString();
          if (!ownerUser) {
            ownerUser = {
              id: 'usr_owner_antonio',
              email: ownerEmailClean,
              displayName: 'Marketplace Administrator',
              role: 'admin',
              isOwner: true,
              authProvider: 'google',
              avatarUrl: 'https://lh3.googleusercontent.com/a/default-user=s96-c',
              emailVerified: true,
              emailVerifiedAt: now,
              onboardingComplete: true,
              createdAt: now,
              updatedAt: now,
            };
            parsed.users.unshift(ownerUser);
          } else {
            ownerUser.role = 'admin';
            ownerUser.isOwner = true;
            ownerUser.authProvider = 'google';
            ownerUser.emailVerified = true;
            ownerUser.onboardingComplete = true;
            delete ownerUser.passwordHash;
          }

          this.saveDatabase(parsed);
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Error reading database file, initializing clean seed:', err);
    }

    const seeded = this.createSeedData();
    this.saveDatabase(seeded);
    return seeded;
  }

  private getDefaultSettings(): MarketplaceSettings {
    return {
      marketplaceName: 'Vendora Nigeria',
      currencyCode: 'NGN',
      currencySymbol: '₦',
      supportWhatsapp: '2348000000000',
      contactEmail: 'support@vendora.ng',
      autoApproveSellers: false,
      autoVerificationDelayMinutes: 5, // Configurable delay (5 minutes default)
      enableProductModeration: false,
      announcementText: 'Direct seller-to-buyer WhatsApp checkout • Zero intermediary fees',
    };
  }

  private saveDatabase(dataToSave?: DatabaseSchema) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave || this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write database to disk:', err);
    }
  }

  /**
   * Delete every previously registered account from legacy email/password auth,
   * while preserving Antonio El Yudo (Owner) and 6 marketplace categories
   */
  private purgeNonGoogleAccountsInternal(dbData: DatabaseSchema): boolean {
    const ownerClean = AUTHORIZED_OWNER_EMAIL.toLowerCase().trim();

    // Accounts to purge: any user not the owner and not registered via Google
    const usersToPurge = dbData.users.filter(
      (u) => u.email.toLowerCase().trim() !== ownerClean && u.authProvider !== 'google'
    );

    if (usersToPurge.length === 0) {
      return false;
    }

    const purgedUserIds = new Set(usersToPurge.map((u) => u.id));

    // Remove users
    dbData.users = dbData.users.filter((u) => !purgedUserIds.has(u.id));

    // Find and remove associated sellers
    const sellersToPurge = dbData.sellers.filter((s) => purgedUserIds.has(s.ownerUserId));
    const purgedSellerIds = new Set(sellersToPurge.map((s) => s.id));
    dbData.sellers = dbData.sellers.filter((s) => !purgedSellerIds.has(s.id));

    // Remove applications
    dbData.sellerApplications = dbData.sellerApplications.filter(
      (a) => !purgedUserIds.has(a.ownerUserId)
    );

    // Remove products associated with purged sellers
    dbData.products = dbData.products.filter((p) => !purgedSellerIds.has(p.sellerId));

    // Remove old sessions
    dbData.sessions = dbData.sessions.filter((s) => !purgedUserIds.has(s.userId));

    // Add audit log entry
    dbData.auditLogs.unshift({
      id: `log_purge_${Date.now()}`,
      action: 'legacy_accounts_purged',
      performedBy: 'System (Maintenance)',
      details: `Purged ${usersToPurge.length} legacy email accounts. Google-only authentication enforced.`,
      timestamp: new Date().toISOString(),
    });

    return true;
  }

  private createSeedData(): DatabaseSchema {
    const now = new Date().toISOString();

    // 1. Authorized Owner Administrator Account (Antonio El Yudo)
    const ownerUser: UserRecord = {
      id: 'usr_owner_antonio',
      email: AUTHORIZED_OWNER_EMAIL.toLowerCase(),
      displayName: 'Marketplace Administrator',
      role: 'admin',
      isOwner: true,
      authProvider: 'google',
      avatarUrl: 'https://lh3.googleusercontent.com/a/default-user=s96-c',
      emailVerified: true,
      emailVerifiedAt: now,
      onboardingComplete: true,
      createdAt: now,
      updatedAt: now,
    };

    // 2. Categories
    const categories: Category[] = [
      {
        id: 'cat_001',
        name: 'Footwear & Shoes',
        slug: 'footwear-shoes',
        description: 'Handcrafted leather sneakers, boots, and casual shoes',
        isActive: true,
        displayOrder: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cat_002',
        name: 'Bags & Luggage',
        slug: 'bags-luggage',
        description: 'Durable waxed canvas backpacks, weekenders, and totes',
        isActive: true,
        displayOrder: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cat_003',
        name: 'Watches & Jewelry',
        slug: 'watches-jewelry',
        description: 'Chronographs, automatic timepieces, and accessories',
        isActive: true,
        displayOrder: 3,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cat_004',
        name: 'Tech Accessories',
        slug: 'tech-accessories',
        description: 'Leather smartphone cases, wireless stands, and sleeves',
        isActive: true,
        displayOrder: 4,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cat_005',
        name: 'Fashion & Apparel',
        slug: 'fashion-apparel',
        description: 'Contemporary African fashion and streetwear',
        isActive: true,
        displayOrder: 5,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cat_006',
        name: 'Home & Living',
        slug: 'home-living',
        description: 'Artisanal ceramics, table decor, and homeware',
        isActive: true,
        displayOrder: 6,
        createdAt: now,
        updatedAt: now,
      },
    ];

    const initialAudit: AdminAuditLog = {
      id: `log_init_${Date.now()}`,
      action: 'system_initialized',
      performedBy: 'System Administrator',
      details: 'Vendora initialized with exclusive owner administration. Google authentication active.',
      timestamp: now,
    };

    return {
      users: [ownerUser],
      sellers: [],
      categories,
      products: [],
      sellerApplications: [],
      auditLogs: [initialAudit],
      settings: this.getDefaultSettings(),
      sessions: [],
      reviews: [],
      orders: [],
      reports: [],
      events: [],
      bannedIdentities: [],
      deletedAccountBlocks: [],
      advertisements: [],
      siteVisits: [],
      deletedProductIds: [],
    };
  }

  // --- Automatic Seller Verification Background Processor ---
  /**
   * Scans for sellers that completed onboarding and whose automated delay has elapsed
   */
  processScheduledVerifications(): number {
    const now = Date.now();
    let updatedCount = 0;

    for (const seller of this.data.sellers) {
      if (
        seller.approvalStatus === 'pending' &&
        seller.autoVerificationScheduledFor
      ) {
        const scheduledTime = new Date(seller.autoVerificationScheduledFor).getTime();
        if (scheduledTime <= now) {
          // Promote to Automatically Verified
          seller.approvalStatus = 'approved';
          seller.verificationMethod = 'automatic';
          seller.verifiedAt = new Date().toISOString();
          seller.statusNotes = 'Automatically verified after scheduled validation period.';
          seller.updatedAt = new Date().toISOString();

          // Sync application record
          const app = this.data.sellerApplications.find((a) => a.ownerUserId === seller.ownerUserId);
          if (app) {
            app.applicationStatus = 'approved';
            app.reviewNotes = 'Seller automatically verified after scheduled system delay.';
            app.reviewedBy = 'System (Automated Scheduler)';
            app.reviewedAt = new Date().toISOString();
          }

          // Add audit log
          this.data.auditLogs.unshift({
            id: `log_auto_verify_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
            action: 'seller_auto_verified',
            performedBy: 'System (Automated Scheduler)',
            targetId: seller.id,
            targetName: seller.shopName,
            details: `Seller "${seller.shopName}" automatically verified after scheduled automated delay. Store is now live on marketplace.`,
            timestamp: new Date().toISOString(),
          });

          // Persist verified status immediately to Cloud SQL
          cloudSqlRepo.upsertSeller(seller).catch((err) => console.error('Cloud SQL auto-verify seller err:', err));
          if (app) {
            cloudSqlRepo.upsertApplication(app).catch((err) => console.error('Cloud SQL auto-verify app err:', err));
          }

          updatedCount++;
        }
      }
    }

    if (updatedCount > 0) {
      this.saveDatabase();
      console.log(`⚡ Automated Seller Verification: Processed ${updatedCount} scheduled approvals.`);
    }

    return updatedCount;
  }

  // --- Session Methods ---
  createSession(userId: string, role: string): string {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(); // 14 days
    this.data.sessions.push({ token, userId, role, expiresAt });
    this.saveDatabase();
    return token;
  }

  getSession(token: string): SessionRecord | undefined {
    return this.data.sessions.find(
      (s) => s.token === token && new Date(s.expiresAt) > new Date()
    );
  }

  deleteSession(token: string) {
    this.data.sessions = this.data.sessions.filter((s) => s.token !== token);
    this.saveDatabase();
  }

  deleteUserSessions(userId: string) {
    this.data.sessions = this.data.sessions.filter((s) => s.userId !== userId);
    this.saveDatabase();
  }

  // --- Audit Log Methods ---
  addAuditLog(action: string, performedBy: string, details: string, targetId?: string, targetName?: string): AdminAuditLog {
    const log: AdminAuditLog = {
      id: `log_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      action,
      performedBy,
      targetId,
      targetName,
      details,
      timestamp: new Date().toISOString(),
    };
    if (!Array.isArray(this.data.auditLogs)) {
      this.data.auditLogs = [];
    }
    this.data.auditLogs.unshift(log);
    if (this.data.auditLogs.length > 300) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 300);
    }
    this.saveDatabase();
    cloudSqlRepo.insertAuditLog(log).catch((err) => console.error('Cloud SQL audit log err:', err));
    return log;
  }

  getAuditLogs(): AdminAuditLog[] {
    return Array.isArray(this.data.auditLogs) ? this.data.auditLogs : [];
  }

  // --- User & Google Authentication Methods ---
  getUserById(id: string): User | undefined {
    const u = this.data.users.find((user) => user.id === id);
    if (!u) return undefined;
    const { passwordHash, ...cleanUser } = u;
    return {
      ...cleanUser,
      isOwner: cleanUser.email.toLowerCase().trim() === AUTHORIZED_OWNER_EMAIL.toLowerCase(),
    };
  }

  getUserRecordByEmail(email: string): UserRecord | undefined {
    if (!email) return undefined;
    const clean = email.toLowerCase().trim();
    return this.data.users.find((u) => u.email.toLowerCase().trim() === clean);
  }

  getAllUsers(): User[] {
    return this.data.users.map((u) => {
      const { passwordHash, ...cleanUser } = u;
      return {
        ...cleanUser,
        isOwner: cleanUser.email.toLowerCase().trim() === AUTHORIZED_OWNER_EMAIL.toLowerCase(),
      };
    });
  }

  /**
   * Core Google Authentication:
   * Handles sign-in and registration exclusively through Google.
   * Recognizes antonioelyudo@gmail.com permanently as Owner Administrator.
   * Tracks seller onboarding status.
   */
  async findOrCreateGoogleUser(googleData: {
    googleId?: string;
    email: string;
    name: string;
    avatarUrl?: string;
  }): Promise<{
    user: User;
    seller: Seller | null;
    isNewUser: boolean;
    onboardingComplete: boolean;
  }> {
    const now = new Date().toISOString();
    const cleanEmail = googleData.email.toLowerCase().trim();
    const isOwner = cleanEmail === AUTHORIZED_OWNER_EMAIL.toLowerCase();

    // 0. Permanent Ban & Deleted Account Firewall
    if (!isOwner) {
      const deletedBlock = this.isAccountDeleted(cleanEmail, googleData.googleId);
      if (deletedBlock) {
        this.addAuditLog(
          'deleted_account_login_rejected',
          'Security Guard',
          `Blocked sign-in attempt by permanently deleted account "${cleanEmail}".`,
          googleData.googleId || undefined,
          cleanEmail
        );
        throw new Error(
          'This Vendora account has been permanently deleted by an administrator and can no longer access the platform.'
        );
      }

      const banCheck = this.isIdentityBanned(cleanEmail, googleData.googleId);
      if (banCheck.isBanned) {
        this.addAuditLog(
          'banned_login_rejected',
          'Security Guard',
          `Blocked login/registration attempt by permanently banned identity "${cleanEmail}". Reason: ${banCheck.reason || 'Restricted account'}`,
          googleData.googleId || undefined,
          cleanEmail
        );
        throw new Error(
          `Your account has been permanently restricted from Vendora by the marketplace administrator. Reason: ${banCheck.reason || 'Policy violations and seller misconduct'}. Access, login, and new registrations are permanently prohibited.`
        );
      }
    }

    // 1. Check if user already exists with Google authentication (do NOT merge unverified non-Google accounts by email)
    let user = this.data.users.find(
      (u) =>
        (googleData.googleId && u.googleId === googleData.googleId && u.authProvider === 'google') ||
        (u.authProvider === 'google' && u.email.toLowerCase().trim() === cleanEmail)
    );

    if (!user) {
      const legacyNonGoogle = this.data.users.find(
        (u) => u.email.toLowerCase().trim() === cleanEmail && u.authProvider !== 'google'
      );
      if (legacyNonGoogle && !isOwner) {
        throw new Error(
          'An unverified email-only record exists for this address. Please contact the marketplace administrator or sign in with a Google account.'
        );
      }
    }

    if (!isOwner && user && user.isBanned) {
      throw new Error(
        `Your account has been permanently restricted from Vendora by the marketplace administrator. Reason: ${user.banReason || 'Policy violations and seller misconduct'}. Access, login, and new registrations are permanently prohibited.`
      );
    }

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const safeRole = isOwner ? 'admin' : 'seller';

      user = {
        id: isOwner ? 'usr_owner_antonio' : `usr_${crypto.randomBytes(6).toString('hex')}`,
        email: cleanEmail,
        displayName: (googleData.name || cleanEmail.split('@')[0]).trim(),
        role: safeRole,
        isOwner,
        authProvider: 'google',
        avatarUrl: googleData.avatarUrl || 'https://lh3.googleusercontent.com/a/default-user=s96-c',
        googleId: googleData.googleId,
        emailVerified: true,
        emailVerifiedAt: now,
        onboardingComplete: isOwner, // Owner never needs onboarding; new sellers must onboard
        createdAt: now,
        updatedAt: now,
      };

      this.data.users.push(user);
      this.addAuditLog(
        isOwner ? 'owner_google_signin' : 'seller_google_registered',
        user.displayName,
        `User signed in via Google: "${cleanEmail}" (${isOwner ? 'Permanent Owner' : 'Seller'}).`,
        user.id,
        user.displayName
      );
    } else {
      // Existing user: refresh Google identity metadata
      user.displayName = googleData.name || user.displayName;
      if (googleData.avatarUrl) user.avatarUrl = googleData.avatarUrl;
      if (googleData.googleId) user.googleId = googleData.googleId;
      user.authProvider = 'google';
      user.emailVerified = true;
      user.updatedAt = now;

      if (isOwner) {
        user.role = 'admin';
        user.isOwner = true;
        user.onboardingComplete = true;
      }
    }

    // Check seller record
    const seller = this.getSellerByUserId(user.id);
    const onboardingComplete = isOwner || (!!user.onboardingComplete && !!seller && !!seller.shopName && !!seller.whatsappNumber);

    this.saveDatabase();
    await cloudSqlRepo.upsertUser(user);

    const { passwordHash, ...cleanUser } = user;
    return {
      user: {
        ...cleanUser,
        isOwner,
        onboardingComplete,
      },
      seller: seller || null,
      isNewUser,
      onboardingComplete,
    };
  }

  // --- Location Resolution Helper ---
  resolveLocationCoordinates(
    lat?: number | null,
    lng?: number | null,
    city?: string,
    state?: string,
    rawLocation?: string
  ): { lat: number; lng: number } | null {
    if (lat !== undefined && lat !== null && lng !== undefined && lng !== null) {
      return { lat: Number(lat), lng: Number(lng) };
    }
    if (city) {
      const key = city.toLowerCase().trim();
      if (CITY_COORDINATES[key]) {
        return { lat: CITY_COORDINATES[key].lat, lng: CITY_COORDINATES[key].lng };
      }
    }
    if (rawLocation) {
      const rawLower = rawLocation.toLowerCase();
      for (const [key, coords] of Object.entries(CITY_COORDINATES)) {
        if (rawLower.includes(key)) {
          return { lat: coords.lat, lng: coords.lng };
        }
      }
    }
    if (state) {
      const stLower = state.toLowerCase().trim();
      const st = NIGERIAN_STATES.find((s) => s.name.toLowerCase() === stLower);
      if (st) {
        return { lat: st.latitude, lng: st.longitude };
      }
    }
    if (rawLocation) {
      const rawLower = rawLocation.toLowerCase();
      const st = NIGERIAN_STATES.find((s) => rawLower.includes(s.name.toLowerCase()));
      if (st) {
        return { lat: st.latitude, lng: st.longitude };
      }
    }
    return null;
  }

  /**
   * Complete Seller Store Onboarding after Google authentication
   */
  async completeSellerOnboarding(params: {
    userId: string;
    shopName: string;
    description: string;
    whatsappNumber: string;
    contactPhone: string;
    location: string;
    country?: string;
    state?: string;
    city?: string;
    lga?: string;
    pickupAddress?: string;
    latitude?: number | null;
    longitude?: number | null;
    logoUrl?: string;
  }): Promise<{ seller: Seller; user: User }> {
    const user = this.data.users.find((u) => u.id === params.userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.isOwner) {
      throw new Error('Owner administrator does not need seller onboarding');
    }

    const now = new Date().toISOString();
    const delayMinutes = this.data.settings.autoVerificationDelayMinutes || 5;
    const autoVerificationScheduledFor = new Date(Date.now() + delayMinutes * 60 * 1000).toISOString();
    const statusNotes = this.data.settings.autoApproveSellers
      ? 'Account automatically verified upon onboarding.'
      : `Store profile completed via Google onboarding. Automatic seller verification scheduled in ~${delayMinutes} mins.`;

    let seller = this.data.sellers.find((s) => s.ownerUserId === params.userId);

    let baseSlug = params.shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    let slug = baseSlug;
    let counter = 1;
    while (this.data.sellers.some((s) => s.slug === slug && s.id !== seller?.id)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const isAutoApproved = !!this.data.settings.autoApproveSellers;
    const initialApprovalStatus: SellerApprovalStatus = isAutoApproved ? 'approved' : 'pending';

    // Auto-detect / resolve coordinates if not provided
    let lat = params.latitude !== undefined ? params.latitude : null;
    let lng = params.longitude !== undefined ? params.longitude : null;
    if (lat === null || lng === null) {
      const resolved = this.resolveLocationCoordinates(lat, lng, params.city, params.state, params.location);
      if (resolved) {
        lat = resolved.lat;
        lng = resolved.lng;
      }
    }

    let previousOnboardingLogoUrl: string | undefined;

    if (seller) {
      // Update existing seller profile
      seller.shopName = params.shopName.trim();
      seller.slug = slug;
      seller.description = params.description.trim();
      seller.whatsappNumber = params.whatsappNumber.trim();
      seller.contactPhone = params.contactPhone.trim();
      seller.location = params.location.trim();
      seller.country = params.country || seller.country || 'Nigeria';
      if (params.state) seller.state = params.state.trim();
      if (params.city) seller.city = params.city.trim();
      if (params.lga) seller.lga = params.lga.trim();
      if (params.pickupAddress) seller.pickupAddress = params.pickupAddress.trim();
      if (lat !== null) seller.latitude = lat;
      if (lng !== null) seller.longitude = lng;
      if (params.logoUrl !== undefined) {
        const cleanLogo = params.logoUrl.trim() || undefined;
        if (seller.logoUrl && seller.logoUrl !== cleanLogo) {
          previousOnboardingLogoUrl = seller.logoUrl;
        }
        seller.logoUrl = cleanLogo;
      }
      seller.updatedAt = now;
      if (isAutoApproved) {
        seller.approvalStatus = 'approved';
        seller.verificationMethod = 'automatic';
        seller.verifiedAt = now;
        seller.statusNotes = statusNotes;
      } else if (seller.approvalStatus === 'corrections_requested' || seller.approvalStatus === 'pending') {
        seller.approvalStatus = 'pending';
        seller.autoVerificationScheduledFor = autoVerificationScheduledFor;
        seller.statusNotes = statusNotes;
      }
    } else {
      // Create new seller profile
      const initialLogoUrl =
        params.logoUrl !== undefined
          ? (params.logoUrl.trim() || undefined)
          : user.avatarUrl;
      seller = {
        id: `sel_${crypto.randomBytes(6).toString('hex')}`,
        ownerUserId: user.id,
        shopName: params.shopName.trim(),
        slug,
        description: params.description.trim(),
        logoUrl: initialLogoUrl,
        contactPhone: params.contactPhone.trim(),
        whatsappNumber: params.whatsappNumber.trim(),
        location: params.location.trim(),
        country: params.country || 'Nigeria',
        state: params.state ? params.state.trim() : undefined,
        city: params.city ? params.city.trim() : undefined,
        lga: params.lga ? params.lga.trim() : undefined,
        pickupAddress: params.pickupAddress ? params.pickupAddress.trim() : undefined,
        latitude: lat,
        longitude: lng,
        contactEmail: user.email.toLowerCase().trim(),
        approvalStatus: initialApprovalStatus,
        verificationMethod: isAutoApproved ? 'automatic' : undefined,
        verifiedAt: isAutoApproved ? now : undefined,
        emailVerified: true,
        emailVerifiedAt: user.emailVerifiedAt || now,
        verificationStartedAt: now,
        autoVerificationScheduledFor: isAutoApproved ? undefined : autoVerificationScheduledFor,
        statusNotes,
        createdAt: now,
        updatedAt: now,
      };
      this.data.sellers.push(seller);
    }

    // Update or create application
    let app = this.data.sellerApplications.find((a) => a.ownerUserId === user.id);
    if (app) {
      app.requestedShopName = params.shopName;
      app.requestedWhatsapp = params.whatsappNumber;
      app.requestedContactPhone = params.contactPhone;
      app.requestedLocation = params.location;
      app.requestedDescription = params.description;
      app.applicationStatus = initialApprovalStatus;
      app.reviewNotes = statusNotes;
      if (isAutoApproved) {
        app.reviewedBy = 'System (Automated Approval)';
        app.reviewedAt = now;
      }
    } else {
      app = {
        id: `app_${crypto.randomBytes(6).toString('hex')}`,
        ownerUserId: user.id,
        requestedShopName: params.shopName,
        requestedWhatsapp: params.whatsappNumber,
        requestedContactPhone: params.contactPhone,
        requestedLocation: params.location,
        requestedDescription: params.description,
        contactEmail: user.email,
        applicationStatus: initialApprovalStatus,
        reviewNotes: statusNotes,
        reviewedBy: isAutoApproved ? 'System (Automated Approval)' : undefined,
        reviewedAt: isAutoApproved ? now : undefined,
        createdAt: now,
      };
      this.data.sellerApplications.push(app);
    }

    // Mark user onboarding complete
    user.onboardingComplete = true;
    user.updatedAt = now;

    this.addAuditLog(
      'seller_onboarding_completed',
      user.displayName,
      `Completed store onboarding for "${seller.shopName}". ${isAutoApproved ? 'Automatically approved.' : `Automated seller verification queued for ~${delayMinutes} mins.`}`,
      seller.id,
      seller.shopName
    );

    this.saveDatabase();
    await cloudSqlRepo.upsertUser(user);
    await Promise.all([
      cloudSqlRepo.upsertSeller(seller),
      app ? cloudSqlRepo.upsertApplication(app) : Promise.resolve(),
    ]);

    if (previousOnboardingLogoUrl && previousOnboardingLogoUrl !== seller.logoUrl) {
      await this.cleanupUnusedImageRef(previousOnboardingLogoUrl);
    }

    const { passwordHash, ...cleanUser } = user;
    return {
      seller,
      user: {
        ...cleanUser,
        onboardingComplete: true,
      },
    };
  }

  updateUserProfile(userId: string, displayName: string): User | null {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return null;
    user.displayName = displayName.trim();
    user.updatedAt = new Date().toISOString();
    this.saveDatabase();
    const { passwordHash, ...cleanUser } = user;
    return cleanUser;
  }

  isAccountDeleted(email: string, googleId?: string): boolean {
    const cleanEmail = (email || '').toLowerCase().trim();
    if (!cleanEmail) return false;
    const blocks = this.data.deletedAccountBlocks || [];
    return blocks.some(
      (b) =>
        b.email.toLowerCase().trim() === cleanEmail ||
        (googleId && b.googleId && b.googleId === googleId)
    );
  }

  private async cleanupUnusedImageRef(imageUrl: string, excludeProductId?: string, excludeAdId?: string): Promise<void> {
    if (!imageUrl || typeof imageUrl !== 'string') return;

    if (isSupabaseStorePictureUrl(imageUrl)) {
      const stillReferencedInMem = this.data.sellers.some((s) => s.logoUrl === imageUrl);
      if (!stillReferencedInMem) {
        await deleteStoreProfilePicture(imageUrl).catch((e) => {
          console.warn('Notice: Could not clean up Supabase store picture:', e);
        });
      }
      return;
    }

    let filename: string | undefined;
    if (imageUrl.includes('/api/images/')) {
      filename = imageUrl.split('/api/images/').pop()?.split('?')[0];
    } else if (imageUrl.includes('/uploads/')) {
      filename = imageUrl.split('/uploads/').pop()?.split('?')[0];
    } else if (imageUrl.includes('/api/uploads/')) {
      filename = imageUrl.split('/api/uploads/').pop()?.split('?')[0];
    }
    if (!filename) return;

    const usedByProductInMem = this.data.products.some(
      (other) =>
        other.id !== excludeProductId &&
        ((other.imageUrl && other.imageUrl.includes(filename!)) ||
          (Array.isArray(other.images) && other.images.some((i) => typeof i === 'string' && i.includes(filename!))))
    );
    const usedBySellerInMem = this.data.sellers.some(
      (s) => s.logoUrl && s.logoUrl.includes(filename!)
    );
    const usedByAdInMem = (this.data.advertisements || []).some(
      (ad) => ad.id !== excludeAdId && ad.imageUrl && ad.imageUrl.includes(filename!)
    );

    const usedInPg = this.pgConnected
      ? await cloudSqlRepo.isImageReferencedByOtherProduct(filename, excludeProductId, excludeAdId).catch(() => true)
      : false;

    if (!usedByProductInMem && !usedBySellerInMem && !usedByAdInMem && !usedInPg) {
      try {
        await cloudSqlRepo.deleteUploadedImage(filename);
        const localFile = path.join(process.cwd(), 'uploads', filename);
        if (fs.existsSync(localFile)) {
          fs.unlinkSync(localFile);
        }
      } catch (e) {
        console.warn(`Notice: Could not clean up image ${filename}:`, e);
      }
    }
  }

  async deleteUser(userId: string, performedBy: string): Promise<boolean> {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return false;

    if (user.email.toLowerCase().trim() === AUTHORIZED_OWNER_EMAIL.toLowerCase() || user.isOwner) {
      throw new Error('Action prohibited: The Main Owner Administrator account cannot be deleted.');
    }

    const now = new Date().toISOString();
    const cleanEmail = user.email.toLowerCase().trim();

    // 1. Collect associated seller & product image references to clean up if unused elsewhere
    const seller = this.data.sellers.find((s) => s.ownerUserId === userId);
    const imageRefs: string[] = [];
    if (seller) {
      if (seller.logoUrl) imageRefs.push(seller.logoUrl);
      const sellerProducts = this.data.products.filter((p) => p.sellerId === seller.id);
      for (const p of sellerProducts) {
        if (p.imageUrl) imageRefs.push(p.imageUrl);
        if (Array.isArray(p.images)) {
          for (const img of p.images) {
            if (typeof img === 'string') imageRefs.push(img);
          }
        }
        if (!this.data.deletedProductIds) this.data.deletedProductIds = [];
        if (!this.data.deletedProductIds.includes(p.id)) this.data.deletedProductIds.push(p.id);
      }
      this.data.products = this.data.products.filter((p) => p.sellerId !== seller.id);
      this.data.reviews = this.data.reviews.filter((r) => r.sellerId !== seller.id);
      this.data.orders = this.data.orders.filter((o) => o.sellerId !== seller.id);
      this.data.events = this.data.events.filter((e) => e.sellerId !== seller.id);
      this.data.sellers = this.data.sellers.filter((s) => s.id !== seller.id);
    }

    // 2. Remove applications, banned entries (will replace with deletedAccountBlock), sessions, and user record
    this.data.sellerApplications = this.data.sellerApplications.filter((a) => a.ownerUserId !== userId);
    this.deleteUserSessions(userId);
    this.data.users = this.data.users.filter((u) => u.id !== userId);

    // 3. Delete permanently from PostgreSQL
    if (this.pgConnected) {
      await cloudSqlRepo.deleteUser(userId);
    }

    // 4. Record in deletedAccountBlocks so this account cannot sign back in via Google
    if (!Array.isArray(this.data.deletedAccountBlocks)) {
      this.data.deletedAccountBlocks = [];
    }
    const blockEntry = {
      id: `del_${crypto.randomBytes(6).toString('hex')}`,
      email: cleanEmail,
      googleId: user.googleId || undefined,
      deletedBy: performedBy,
      deletedAt: now,
    };
    this.data.deletedAccountBlocks = this.data.deletedAccountBlocks.filter(
      (b) => b.email.toLowerCase().trim() !== cleanEmail
    );
    this.data.deletedAccountBlocks.push(blockEntry);
    if (this.pgConnected) {
      await cloudSqlRepo.upsertDeletedAccountBlock(blockEntry);
    }

    // 5. Clean up any unreferenced images belonging strictly to the deleted vendor/products
    for (const ref of Array.from(new Set(imageRefs))) {
      await this.cleanupUnusedImageRef(ref);
    }

    this.addAuditLog(
      'user_deleted',
      performedBy,
      `Permanently deleted account "${user.email}" (${user.displayName}) and all associated store/product records.`,
      userId,
      user.email
    );

    this.saveDatabase();
    return true;
  }

  /**
   * Check whether an email or Google ID is under active permanent ban
   */
  isIdentityBanned(email: string, googleId?: string): { isBanned: boolean; reason?: string; bannedAt?: string } {
    const cleanEmail = (email || '').toLowerCase().trim();
    if (!cleanEmail) return { isBanned: false };

    // 1. Check permanent ban registry
    const bannedRecord = this.data.bannedIdentities.find(
      (b) =>
        b.email.toLowerCase().trim() === cleanEmail ||
        (googleId && b.googleId && b.googleId === googleId)
    );
    if (bannedRecord) {
      return {
        isBanned: true,
        reason: bannedRecord.reason,
        bannedAt: bannedRecord.bannedAt,
      };
    }

    // 2. Check user table for isBanned
    const userRecord = this.data.users.find(
      (u) =>
        u.email.toLowerCase().trim() === cleanEmail ||
        (googleId && u.googleId && u.googleId === googleId)
    );
    if (userRecord && userRecord.isBanned) {
      return {
        isBanned: true,
        reason: userRecord.banReason || 'Policy violations and seller misconduct',
        bannedAt: userRecord.bannedAt,
      };
    }

    return { isBanned: false };
  }

  getBannedIdentities(): BannedIdentity[] {
    return [...this.data.bannedIdentities];
  }

  /**
   * Temporarily suspend a merchant/user account.
   * Can be restored later by the administrator.
   */
  async suspendAccount(
    userId: string,
    reason: string,
    performedBy: string
  ): Promise<{ user: User; seller: Seller | null }> {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) throw new Error('User account not found');
    if (user.email.toLowerCase().trim() === AUTHORIZED_OWNER_EMAIL.toLowerCase() || user.isOwner) {
      throw new Error('Action prohibited: The Main Owner Administrator account cannot be suspended.');
    }

    const now = new Date().toISOString();
    const reasonText = reason?.trim() || 'Account suspended by administrator';

    const seller = this.data.sellers.find((s) => s.ownerUserId === userId);
    if (seller) {
      seller.approvalStatus = 'suspended';
      seller.statusNotes = reasonText;
      seller.isFeaturedStore = false;
      seller.updatedAt = now;
      await cloudSqlRepo.upsertSeller(seller);
    }

    // Terminate all user sessions immediately
    this.deleteUserSessions(userId);

    this.addAuditLog(
      'account_suspended',
      performedBy,
      `Suspended account "${user.email}" (${seller?.shopName || user.displayName}). Reason: ${reasonText}`,
      userId,
      seller?.shopName || user.email
    );

    this.saveDatabase();
    return { user, seller: seller || null };
  }

  /**
   * Restore a previously suspended or banned account.
   */
  async restoreAccount(
    userId: string,
    performedBy: string
  ): Promise<{ user: User; seller: Seller | null }> {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) throw new Error('User account not found');

    const now = new Date().toISOString();
    user.isBanned = false;
    user.banReason = undefined;
    user.bannedAt = undefined;
    user.bannedBy = undefined;
    user.updatedAt = now;

    // Remove from permanent ban registry
    const cleanEmail = user.email.toLowerCase().trim();
    this.data.bannedIdentities = this.data.bannedIdentities.filter(
      (b) => b.email.toLowerCase().trim() !== cleanEmail
    );
    await cloudSqlRepo.deleteBannedIdentity(cleanEmail);
    await cloudSqlRepo.upsertUser(user);

    // Restore seller if suspended
    const seller = this.data.sellers.find((s) => s.ownerUserId === userId);
    if (seller) {
      if (seller.approvalStatus === 'suspended' || (seller.approvalStatus as any) === 'banned') {
        seller.approvalStatus = 'approved';
        seller.statusNotes = 'Account restored by administrator';
        seller.updatedAt = now;
        await cloudSqlRepo.upsertSeller(seller);
      }
    }

    this.addAuditLog(
      'account_restored',
      performedBy,
      `Restored access for account "${user.email}" (${seller?.shopName || user.displayName}).`,
      userId,
      seller?.shopName || user.email
    );

    this.saveDatabase();
    return { user, seller: seller || null };
  }

  /**
   * Permanently ban account:
   * 1. Marked permanently banned in database.
   * 2. Added to permanent ban registry (preventing Google login & re-registration).
   * 3. Associated merchant store hidden and products de-listed.
   * 4. All active sessions invalidated immediately.
   */
  async permanentlyBanAccount(
    userId: string,
    reason: string,
    performedBy: string
  ): Promise<{ bannedIdentity: BannedIdentity; user: User }> {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) throw new Error('User account not found');
    if (user.email.toLowerCase().trim() === AUTHORIZED_OWNER_EMAIL.toLowerCase() || user.isOwner) {
      throw new Error('Action prohibited: The Main Owner Administrator account cannot be permanently banned.');
    }

    const now = new Date().toISOString();
    const reasonText = reason?.trim() || 'Permanent ban enforced for platform violations.';

    user.isBanned = true;
    user.bannedAt = now;
    user.banReason = reasonText;
    user.bannedBy = performedBy;
    user.updatedAt = now;

    // Associated seller store de-listing
    const seller = this.data.sellers.find((s) => s.ownerUserId === userId);
    if (seller) {
      seller.approvalStatus = 'banned' as any;
      seller.statusNotes = `Permanently banned: ${reasonText}`;
      seller.isFeaturedStore = false;
      seller.updatedAt = now;

      // De-list and archive all seller products so they are removed from marketplace immediately
      for (const prod of this.data.products) {
        if (prod.sellerId === seller.id) {
          prod.moderationStatus = 'archived';
          prod.updatedAt = now;
          await cloudSqlRepo.upsertProduct(prod);
        }
      }
      await cloudSqlRepo.upsertSeller(seller);
    }

    // Invalidate active sessions immediately
    this.deleteUserSessions(userId);

    // Save into permanent ban registry
    const cleanEmail = user.email.toLowerCase().trim();
    const bannedRecord: BannedIdentity = {
      id: `ban_${crypto.randomBytes(6).toString('hex')}`,
      email: cleanEmail,
      googleId: user.googleId || undefined,
      originalUserId: user.id,
      originalShopName: seller?.shopName || undefined,
      reason: reasonText,
      bannedBy: performedBy,
      bannedAt: now,
    };

    this.data.bannedIdentities = this.data.bannedIdentities.filter(
      (b) => b.email.toLowerCase().trim() !== cleanEmail
    );
    this.data.bannedIdentities.push(bannedRecord);

    await cloudSqlRepo.upsertUser(user);
    await cloudSqlRepo.upsertBannedIdentity(bannedRecord);

    this.addAuditLog(
      'account_permanently_banned',
      performedBy,
      `Permanently banned account "${user.email}" (${seller?.shopName || user.displayName}). Re-registration and Google authentication blocked. Reason: ${reasonText}`,
      userId,
      seller?.shopName || user.email
    );

    this.saveDatabase();
    return { bannedIdentity: bannedRecord, user };
  }

  /**
   * Remove store from marketplace (un-publish / take offline)
   */
  async removeStore(
    sellerId: string,
    reason: string,
    performedBy: string
  ): Promise<Seller> {
    const seller = this.data.sellers.find((s) => s.id === sellerId);
    if (!seller) throw new Error('Seller store not found');
    const owner = this.data.users.find((u) => u.id === seller.ownerUserId);
    if (owner?.isOwner) {
      throw new Error('Action prohibited: The Main Owner Administrator store cannot be removed.');
    }

    const now = new Date().toISOString();
    const reasonText = reason?.trim() || 'Store removed from public marketplace by administrator';

    seller.approvalStatus = 'suspended';
    seller.statusNotes = reasonText;
    seller.isFeaturedStore = false;
    seller.updatedAt = now;

    // Archive all products
    for (const prod of this.data.products) {
      if (prod.sellerId === seller.id) {
        prod.moderationStatus = 'archived';
        prod.updatedAt = now;
        await cloudSqlRepo.upsertProduct(prod);
      }
    }

    await cloudSqlRepo.upsertSeller(seller);

    this.addAuditLog(
      'store_removed',
      performedBy,
      `Removed merchant store "${seller.shopName}" (${seller.contactEmail}) from public marketplace. Reason: ${reasonText}`,
      seller.id,
      seller.shopName
    );

    this.saveDatabase();
    return seller;
  }

  /**
   * Unban a previously permanently banned identity
   */
  async unbanIdentity(idOrEmail: string, performedBy: string): Promise<boolean> {
    const target = idOrEmail.toLowerCase().trim();
    const record = this.data.bannedIdentities.find(
      (b) => b.id === idOrEmail || b.email.toLowerCase().trim() === target
    );
    if (!record) return false;

    this.data.bannedIdentities = this.data.bannedIdentities.filter(
      (b) => b.id !== record.id && b.email.toLowerCase().trim() !== record.email.toLowerCase().trim()
    );

    // Also unban user record if still in DB
    const user = this.data.users.find((u) => u.email.toLowerCase().trim() === record.email.toLowerCase().trim());
    if (user) {
      user.isBanned = false;
      user.banReason = undefined;
      user.bannedAt = undefined;
      user.bannedBy = undefined;
      user.updatedAt = new Date().toISOString();
      await cloudSqlRepo.upsertUser(user);
    }

    await cloudSqlRepo.deleteBannedIdentity(record.email);

    this.addAuditLog(
      'identity_unbanned',
      performedBy,
      `Removed permanent ban for "${record.email}" (${record.originalShopName || 'User'}).`,
      record.id,
      record.email
    );

    this.saveDatabase();
    return true;
  }

  purgeAllTestAccounts(performedBy: string): { purgedCount: number } {
    const beforeCount = this.data.users.length;
    this.purgeNonGoogleAccountsInternal(this.data);
    this.saveDatabase();
    const purgedCount = beforeCount - this.data.users.length;
    return { purgedCount };
  }

  // --- Seller Methods ---
  getAllSellers(
    includeAll: boolean = false,
    options?: {
      state?: string;
      city?: string;
      lga?: string;
      userLat?: number;
      userLng?: number;
      radiusKm?: number;
      sort?: 'nearest';
    }
  ): (Seller & { distanceKm?: number | null })[] {
    this.processScheduledVerifications();

    let sellers = this.data.sellers;
    if (!includeAll) {
      sellers = sellers.filter((s) => s.approvalStatus === 'approved');
    }

    if (options?.state && options.state.trim() && options.state !== 'all') {
      const targetState = options.state.toLowerCase().trim();
      sellers = sellers.filter((s) => {
        const sState = (s.state || '').toLowerCase();
        const sLoc = (s.location || '').toLowerCase();
        return sState === targetState || sLoc.includes(targetState);
      });
    }

    if (options?.city && options.city.trim() && options.city !== 'all') {
      const targetCity = options.city.toLowerCase().trim();
      sellers = sellers.filter((s) => {
        const sCity = (s.city || '').toLowerCase();
        const sLoc = (s.location || '').toLowerCase();
        return sCity === targetCity || sLoc.includes(targetCity);
      });
    }

    if (options?.lga && options.lga.trim() && options.lga !== 'all') {
      const targetLga = options.lga.toLowerCase().trim();
      sellers = sellers.filter((s) => (s.lga || '').toLowerCase() === targetLga);
    }

    let mapped = sellers.map((s) => {
      const pCount = this.data.products.filter(
        (p) => p.sellerId === s.id && p.availabilityStatus !== 'out_of_stock'
      ).length;

      let distanceKm: number | null = null;
      if (options?.userLat !== undefined && options?.userLng !== undefined) {
        const coords = this.resolveLocationCoordinates(s.latitude, s.longitude, s.city, s.state, s.location);
        if (coords) {
          distanceKm = calculateDistanceKm(options.userLat, options.userLng, coords.lat, coords.lng);
        }
      }

      return { ...s, productCount: pCount, distanceKm };
    });

    if (options?.radiusKm && options.radiusKm > 0) {
      if (options?.userLat !== undefined && options?.userLng !== undefined) {
        mapped = mapped.filter((s) => s.distanceKm !== null && s.distanceKm <= options.radiusKm!);
      }
    }

    if (options?.sort === 'nearest') {
      mapped.sort((a, b) => {
        const distA = a.distanceKm !== null && a.distanceKm !== undefined ? a.distanceKm : Infinity;
        const distB = b.distanceKm !== null && b.distanceKm !== undefined ? b.distanceKm : Infinity;
        return distA - distB;
      });
    }

    return mapped;
  }

  getSellerById(id: string): Seller | undefined {
    this.processScheduledVerifications();
    return this.data.sellers.find((s) => s.id === id);
  }

  getSellerByUserId(userId: string): Seller | undefined {
    this.processScheduledVerifications();
    return this.data.sellers.find((s) => s.ownerUserId === userId);
  }

  getSellerBySlug(slug: string): Seller | undefined {
    this.processScheduledVerifications();
    return this.data.sellers.find((s) => s.slug === slug);
  }

  async updateSeller(sellerId: string, updates: Partial<Seller>, performedBy?: string): Promise<Seller | null> {
    const index = this.data.sellers.findIndex((s) => s.id === sellerId);
    if (index === -1) return null;

    const current = this.data.sellers[index];
    const previousLogoUrl = current.logoUrl;
    const normalizedLogoUpdate =
      updates.logoUrl !== undefined
        ? (typeof updates.logoUrl === 'string' && updates.logoUrl.trim() ? updates.logoUrl.trim() : undefined)
        : undefined;

    const updated: Seller = {
      ...current,
      ...updates,
      ...(updates.logoUrl !== undefined ? { logoUrl: normalizedLogoUpdate } : {}),
      id: current.id,
      ownerUserId: current.ownerUserId,
      updatedAt: new Date().toISOString(),
    };

    if (updates.state || updates.city || updates.location) {
      if (updates.latitude === undefined && updates.longitude === undefined) {
        const resolved = this.resolveLocationCoordinates(
          updated.latitude,
          updated.longitude,
          updated.city,
          updated.state,
          updated.location
        );
        if (resolved) {
          updated.latitude = resolved.lat;
          updated.longitude = resolved.lng;
        }
      }
    }

    this.data.sellers[index] = updated;

    // If seller updated shop details while in 'corrections_requested', re-queue application
    let app: SellerApplication | undefined;
    if (current.approvalStatus === 'corrections_requested' && (updates.shopName || updates.whatsappNumber || updates.description)) {
      app = this.data.sellerApplications.find((a) => a.ownerUserId === current.ownerUserId);
      if (app) {
        app.requestedShopName = updated.shopName;
        app.requestedWhatsapp = updated.whatsappNumber;
        app.requestedDescription = updated.description;
        app.applicationStatus = 'pending';
        app.reviewNotes = `Seller submitted updated details: "${updates.statusNotes || 'Details updated by seller'}"`;
        updated.approvalStatus = 'pending';
        updated.statusNotes = 'Application resubmitted with requested corrections. Awaiting review.';
      }
    }

    if (performedBy) {
      this.addAuditLog('seller_updated', performedBy, `Updated store details for ${updated.shopName}`);
    }

    this.saveDatabase();
    await Promise.all([
      cloudSqlRepo.upsertSeller(updated),
      app ? cloudSqlRepo.upsertApplication(app) : Promise.resolve(),
    ]);

    if (updates.logoUrl !== undefined && previousLogoUrl && previousLogoUrl !== updated.logoUrl) {
      await this.cleanupUnusedImageRef(previousLogoUrl);
    }

    return updated;
  }

  async updateSellerApprovalStatus(
    sellerId: string,
    status: SellerApprovalStatus,
    reviewedBy?: string,
    notes?: string
  ): Promise<Seller | null> {
    const seller = this.data.sellers.find((s) => s.id === sellerId);
    if (!seller) return null;

    seller.approvalStatus = status;
    seller.verificationMethod = status === 'approved' ? 'manual_owner' : undefined;
    seller.verifiedAt = status === 'approved' ? new Date().toISOString() : undefined;
    seller.statusNotes = notes || (
      status === 'approved' ? 'Account verified and approved by Owner.' :
      status === 'suspended' ? 'Account suspended by Owner.' :
      status === 'rejected' ? 'Application rejected.' :
      status === 'corrections_requested' ? 'Corrections requested.' : ''
    );
    seller.updatedAt = new Date().toISOString();

    const app = this.data.sellerApplications.find((a) => a.ownerUserId === seller.ownerUserId);
    if (app) {
      app.applicationStatus = status;
      app.reviewNotes = notes || '';
      app.reviewedBy = reviewedBy;
      app.reviewedAt = new Date().toISOString();
    }

    this.addAuditLog(
      `seller_${status}`,
      reviewedBy || 'Marketplace Administrator',
      `Seller "${seller.shopName}" status updated to ${status}. Notes: ${notes || 'None'}`,
      seller.id,
      seller.shopName
    );

    this.saveDatabase();
    await Promise.all([
      cloudSqlRepo.upsertSeller(seller),
      app ? cloudSqlRepo.upsertApplication(app) : Promise.resolve(),
    ]);
    return seller;
  }

  // --- Category Methods ---
  getAllCategories(includeInactive: boolean = false): Category[] {
    let cats = [...this.data.categories];
    if (!includeInactive) {
      cats = cats.filter((c) => c.isActive);
    }
    return cats.sort((a, b) => a.displayOrder - b.displayOrder);
  }

  getCategoryById(id: string): Category | undefined {
    return this.data.categories.find((c) => c.id === id);
  }

  async createCategory(name: string, description: string, displayOrder?: number, performedBy?: string): Promise<Category> {
    const now = new Date().toISOString();
    let baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    let slug = baseSlug;
    let counter = 1;
    while (this.data.categories.some((c) => c.slug === slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const newCat: Category = {
      id: `cat_${crypto.randomBytes(4).toString('hex')}`,
      name,
      slug,
      description,
      isActive: true,
      displayOrder: displayOrder ?? this.data.categories.length + 1,
      createdAt: now,
      updatedAt: now,
    };

    this.data.categories.push(newCat);
    this.addAuditLog('category_created', performedBy || 'Marketplace Administrator', `Created category "${name}"`, newCat.id, name);
    this.saveDatabase();
    await cloudSqlRepo.upsertCategory(newCat).catch((err) => console.error('Cloud SQL category err:', err));
    return newCat;
  }

  async updateCategory(id: string, updates: Partial<Category>, performedBy?: string): Promise<Category | null> {
    const index = this.data.categories.findIndex((c) => c.id === id);
    if (index === -1) return null;

    this.data.categories[index] = {
      ...this.data.categories[index],
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    this.addAuditLog('category_updated', performedBy || 'Marketplace Administrator', `Updated category "${this.data.categories[index].name}"`, id, this.data.categories[index].name);
    this.saveDatabase();
    await cloudSqlRepo.upsertCategory(this.data.categories[index]).catch((err) => console.error('Cloud SQL category err:', err));
    return this.data.categories[index];
  }

  async deleteCategory(id: string, performedBy?: string): Promise<boolean> {
    const hasProducts = this.data.products.some((p) => p.categoryId === id);
    if (hasProducts) {
      const cat = this.data.categories.find((c) => c.id === id);
      if (cat) {
        cat.isActive = false;
        this.addAuditLog('category_deactivated', performedBy || 'Marketplace Administrator', `Deactivated category "${cat.name}" due to existing products`, id, cat.name);
        this.saveDatabase();
        await cloudSqlRepo.upsertCategory(cat).catch((err) => console.error('Cloud SQL category err:', err));
        return true;
      }
      return false;
    }

    const cat = this.data.categories.find((c) => c.id === id);
    this.data.categories = this.data.categories.filter((c) => c.id !== id);
    this.addAuditLog('category_deleted', performedBy || 'Marketplace Administrator', `Deleted category "${cat?.name || id}"`, id, cat?.name);
    this.saveDatabase();
    await cloudSqlRepo.deleteCategory(id).catch((err) => console.error('Cloud SQL category err:', err));
    return true;
  }

  // --- Product Methods ---
  getProducts(options: {
    categoryId?: string;
    categorySlug?: string;
    sellerId?: string;
    sellerSlug?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    state?: string;
    city?: string;
    lga?: string;
    userLat?: number;
    userLng?: number;
    radiusKm?: number;
    sort?: 'price_asc' | 'price_desc' | 'newest' | 'relevance' | 'nearest';
    featuredOnly?: boolean;
    includeUnavailable?: boolean;
    includeUnmoderated?: boolean;
    limit?: number;
  }): { products: Product[]; total: number } {
    this.processScheduledVerifications();
    let list = [...this.data.products];

    // Filter by seller approval: public users ONLY see products from approved sellers!
    if (!options.sellerId) {
      const approvedSellerIds = new Set(
        this.data.sellers.filter((s) => s.approvalStatus === 'approved').map((s) => s.id)
      );
      list = list.filter((p) => approvedSellerIds.has(p.sellerId));
    }

    if (!options.includeUnmoderated) {
      list = list.filter((p) => p.moderationStatus === 'approved');
    }

    if (!options.includeUnavailable) {
      list = list.filter((p) => p.availabilityStatus !== 'out_of_stock' && p.stockQuantity > 0);
    }

    if (options.categoryId) {
      list = list.filter((p) => p.categoryId === options.categoryId);
    } else if (options.categorySlug) {
      const cat = this.data.categories.find((c) => c.slug === options.categorySlug);
      if (cat) {
        list = list.filter((p) => p.categoryId === cat.id);
      } else {
        return { products: [], total: 0 };
      }
    }

    if (options.sellerId) {
      list = list.filter((p) => p.sellerId === options.sellerId);
    } else if (options.sellerSlug) {
      const seller = this.data.sellers.find((s) => s.slug === options.sellerSlug);
      if (seller) {
        list = list.filter((p) => p.sellerId === seller.id);
      } else {
        return { products: [], total: 0 };
      }
    }

    if (options.featuredOnly) {
      list = list.filter((p) => p.isFeatured);
    }

    if (options.minPrice !== undefined) {
      list = list.filter((p) => p.price >= options.minPrice!);
    }
    if (options.maxPrice !== undefined) {
      list = list.filter((p) => p.price <= options.maxPrice!);
    }

    if (options.search && options.search.trim()) {
      const q = options.search.toLowerCase().trim();
      list = list.filter((p) => {
        const seller = this.data.sellers.find((s) => s.id === p.sellerId);
        const cat = this.data.categories.find((c) => c.id === p.categoryId);
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.city && p.city.toLowerCase().includes(q)) ||
          (p.state && p.state.toLowerCase().includes(q)) ||
          (seller && seller.shopName.toLowerCase().includes(q)) ||
          (seller && seller.location && seller.location.toLowerCase().includes(q)) ||
          (cat && cat.name.toLowerCase().includes(q))
        );
      });
    }

    // Location filtering (State, City, LGA)
    if (options.state && options.state.trim() && options.state !== 'all') {
      const targetState = options.state.toLowerCase().trim();
      list = list.filter((p) => {
        const seller = this.data.sellers.find((s) => s.id === p.sellerId);
        const pState = (p.state || seller?.state || '').toLowerCase();
        const pLocation = (seller?.location || '').toLowerCase();
        return pState === targetState || pLocation.includes(targetState);
      });
    }

    if (options.city && options.city.trim() && options.city !== 'all') {
      const targetCity = options.city.toLowerCase().trim();
      list = list.filter((p) => {
        const seller = this.data.sellers.find((s) => s.id === p.sellerId);
        const pCity = (p.city || seller?.city || '').toLowerCase();
        const pLocation = (seller?.location || '').toLowerCase();
        return pCity === targetCity || pLocation.includes(targetCity);
      });
    }

    if (options.lga && options.lga.trim() && options.lga !== 'all') {
      const targetLga = options.lga.toLowerCase().trim();
      list = list.filter((p) => {
        const seller = this.data.sellers.find((s) => s.id === p.sellerId);
        const pLga = (p.lga || seller?.lga || '').toLowerCase();
        return pLga === targetLga;
      });
    }

    // Attach enriched seller, category, and distanceKm
    let enriched = list.map((p) => {
      const seller = this.data.sellers.find((s) => s.id === p.sellerId);
      const category = this.data.categories.find((c) => c.id === p.categoryId);

      let distanceKm: number | null = null;
      if (options.userLat !== undefined && options.userLng !== undefined) {
        const coords = this.resolveLocationCoordinates(
          p.latitude,
          p.longitude,
          p.city || seller?.city,
          p.state || seller?.state,
          seller?.location
        );
        if (coords) {
          distanceKm = calculateDistanceKm(options.userLat, options.userLng, coords.lat, coords.lng);
        }
      }

      return {
        ...p,
        seller,
        category,
        distanceKm,
      };
    });

    // Distance Radius Filtering
    if (options.radiusKm && options.radiusKm > 0) {
      if (options.userLat !== undefined && options.userLng !== undefined) {
        enriched = enriched.filter((p) => p.distanceKm !== null && p.distanceKm <= options.radiusKm!);
      }
    }

    // Location match prioritization scoring
    const targetState = options.state?.toLowerCase().trim();
    const targetCity = options.city?.toLowerCase().trim();
    const targetLga = options.lga?.toLowerCase().trim();

    const getLocationScore = (p: Product, seller?: Seller): number => {
      let score = 0;
      const pLga = (p.lga || seller?.lga || '').toLowerCase().trim();
      const pCity = (p.city || seller?.city || '').toLowerCase().trim();
      const pState = (p.state || seller?.state || '').toLowerCase().trim();

      if (targetLga && pLga === targetLga) score += 3;
      if (targetCity && (pCity === targetCity || (seller?.location || '').toLowerCase().includes(targetCity))) score += 2;
      if (targetState && (pState === targetState || (seller?.location || '').toLowerCase().includes(targetState))) score += 1;
      return score;
    };

    // Sorting
    if (options.sort === 'price_asc') {
      enriched.sort((a, b) => a.price - b.price);
    } else if (options.sort === 'price_desc') {
      enriched.sort((a, b) => b.price - a.price);
    } else if (options.sort === 'newest') {
      enriched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (options.sort === 'nearest' && options.userLat !== undefined) {
      enriched.sort((a, b) => {
        const distA = a.distanceKm !== null && a.distanceKm !== undefined ? a.distanceKm : Infinity;
        const distB = b.distanceKm !== null && b.distanceKm !== undefined ? b.distanceKm : Infinity;
        return distA - distB;
      });
    } else if (targetCity || targetLga || targetState) {
      // Prioritize products matching selected City or LGA first
      enriched.sort((a, b) => {
        const scoreA = getLocationScore(a, a.seller);
        const scoreB = getLocationScore(b, b.seller);
        if (scoreB !== scoreA) {
          return scoreB - scoreA;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }

    const total = enriched.length;
    if (options.limit && options.limit > 0) {
      enriched = enriched.slice(0, options.limit);
    }

    return { products: enriched, total };
  }

  getProductById(id: string): Product | undefined {
    const p = this.data.products.find((prod) => prod.id === id);
    if (!p) return undefined;
    return {
      ...p,
      seller: this.data.sellers.find((s) => s.id === p.sellerId),
      category: this.data.categories.find((c) => c.id === p.categoryId),
    };
  }

  getProductBySlug(slug: string): Product | undefined {
    const p = this.data.products.find((prod) => prod.slug === slug || prod.id === slug);
    if (!p) return undefined;
    return {
      ...p,
      seller: this.data.sellers.find((s) => s.id === p.sellerId),
      category: this.data.categories.find((c) => c.id === p.categoryId),
    };
  }

  async createProduct(data: {
    sellerId: string;
    categoryId: string;
    name: string;
    description: string;
    price: number;
    previousPrice?: number | null;
    stockQuantity: number;
    availabilityStatus?: ProductAvailability;
    imageUrl: string;
    images?: string[];
    isFeatured?: boolean;
    moderationStatus?: ModerationStatus;
    country?: string;
    state?: string;
    city?: string;
    lga?: string;
    pickupLocation?: string;
    latitude?: number | null;
    longitude?: number | null;
  }): Promise<Product> {
    const now = new Date().toISOString();
    let baseSlug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    let slug = baseSlug;
    let counter = 1;
    while (this.data.products.some((p) => p.slug === slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const seller = this.data.sellers.find((s) => s.id === data.sellerId);
    const country = data.country || seller?.country || 'Nigeria';
    const state = data.state || seller?.state;
    const city = data.city || seller?.city;
    const lga = data.lga || seller?.lga;
    const pickupLocation = data.pickupLocation || seller?.pickupAddress || seller?.location;

    let lat = data.latitude !== undefined ? data.latitude : (seller?.latitude ?? null);
    let lng = data.longitude !== undefined ? data.longitude : (seller?.longitude ?? null);
    if (lat === null || lng === null) {
      const resolved = this.resolveLocationCoordinates(lat, lng, city, state, pickupLocation);
      if (resolved) {
        lat = resolved.lat;
        lng = resolved.lng;
      }
    }

    const availability: ProductAvailability =
      data.availabilityStatus || (data.stockQuantity > 0 ? 'in_stock' : 'out_of_stock');

    const imagesList = Array.isArray(data.images) && data.images.length > 0
      ? data.images
      : (data.imageUrl ? [data.imageUrl] : ['/src/assets/images/product_sneakers_leather_1793290988558.jpg']);
    const primaryImage = imagesList[0] || data.imageUrl || '/src/assets/images/product_sneakers_leather_1793290988558.jpg';

    const newProd: Product = {
      id: `prod_${crypto.randomBytes(6).toString('hex')}`,
      sellerId: data.sellerId,
      categoryId: data.categoryId,
      name: data.name,
      slug,
      description: data.description,
      price: data.price,
      previousPrice: data.previousPrice ?? null,
      stockQuantity: data.stockQuantity,
      availabilityStatus: availability,
      moderationStatus: data.moderationStatus || 'approved',
      isFeatured: !!data.isFeatured,
      imageUrl: primaryImage,
      images: imagesList,
      country,
      state,
      city,
      lga,
      pickupLocation,
      latitude: lat,
      longitude: lng,
      createdAt: now,
      updatedAt: now,
    };

    this.data.products.push(newProd);
    this.saveDatabase();
    await cloudSqlRepo.upsertProduct(newProd).catch((err) => console.error('Cloud SQL product err:', err));
    return this.getProductById(newProd.id)!;
  }

  async updateProduct(
    id: string,
    sellerId: string | null,
    updates: Partial<Product>,
    performedBy?: string
  ): Promise<Product | null> {
    const index = this.data.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = this.data.products[index];
    if (sellerId !== null && current.sellerId !== sellerId) {
      throw new Error('Unauthorized: You can only edit your own products');
    }

    let availabilityStatus = updates.availabilityStatus || current.availabilityStatus;
    const stockQuantity = updates.stockQuantity !== undefined ? updates.stockQuantity : current.stockQuantity;
    if (stockQuantity <= 0 && availabilityStatus === 'in_stock') {
      availabilityStatus = 'out_of_stock';
    } else if (stockQuantity > 0 && availabilityStatus === 'out_of_stock' && updates.stockQuantity !== undefined) {
      availabilityStatus = 'in_stock';
    }

    let imageUrl = updates.imageUrl || current.imageUrl;
    let images = updates.images !== undefined ? updates.images : (current.images || [current.imageUrl]);
    if (updates.images && updates.images.length > 0) {
      imageUrl = updates.images[0];
    } else if (updates.imageUrl && (!images || images.length === 0)) {
      images = [updates.imageUrl];
    }

    const updated: Product = {
      ...current,
      ...updates,
      imageUrl,
      images,
      stockQuantity,
      availabilityStatus,
      id: current.id,
      sellerId: current.sellerId,
      updatedAt: new Date().toISOString(),
    };

    if (updates.state || updates.city || updates.pickupLocation) {
      if (updates.latitude === undefined && updates.longitude === undefined) {
        const resolved = this.resolveLocationCoordinates(
          updated.latitude,
          updated.longitude,
          updated.city,
          updated.state,
          updated.pickupLocation
        );
        if (resolved) {
          updated.latitude = resolved.lat;
          updated.longitude = resolved.lng;
        }
      }
    }

    this.data.products[index] = updated;

    if (performedBy) {
      this.addAuditLog('product_updated', performedBy, `Moderated product "${updated.name}"`, id, updated.name);
    }

    this.saveDatabase();
    await cloudSqlRepo.upsertProduct(updated).catch((err) => console.error('Cloud SQL product err:', err));
    return this.getProductById(id)!;
  }

  async deleteProduct(id: string, sellerId: string | null, performedBy?: string): Promise<boolean> {
    // 1. Refresh from PostgreSQL so state is current
    await this.refreshProductsFromCloudSql(true);

    const prod = this.data.products.find((p) => p.id === id);
    if (!prod) {
      // Double-check PostgreSQL directly just in case
      const pgProd = this.pgConnected ? await cloudSqlRepo.getProductById(id).catch(() => null) : null;
      if (!pgProd) {
        return false;
      }
      if (sellerId !== null && pgProd.sellerId !== sellerId) {
        throw new Error('Unauthorized: You can only delete your own products');
      }
      await cloudSqlRepo.deleteProduct(id, sellerId);
      if (!this.data.deletedProductIds) this.data.deletedProductIds = [];
      if (!this.data.deletedProductIds.includes(id)) this.data.deletedProductIds.push(id);
      this.saveDatabase();
      return true;
    }

    // 2. Enforce strict ownership
    if (sellerId !== null && prod.sellerId !== sellerId) {
      throw new Error('Unauthorized: You can only delete your own products');
    }

    // 3. Execute permanent PostgreSQL DELETE FIRST (fails loudly if DB delete fails!)
    if (this.pgConnected) {
      await cloudSqlRepo.deleteProduct(id, sellerId);
    }

    // 4. Record tombstone and purge from active in-memory catalog and events
    if (!this.data.deletedProductIds) {
      this.data.deletedProductIds = [];
    }
    if (!this.data.deletedProductIds.includes(id)) {
      this.data.deletedProductIds.push(id);
    }
    this.data.products = this.data.products.filter((p) => p.id !== id);
    this.data.events = this.data.events.filter((e) => e.productId !== id);
    this.lastProductSyncAt = Date.now();

    // 5. Clean up associated uploaded product images ONLY if no other active product uses them
    const allImages = Array.from(
      new Set([
        ...(Array.isArray(prod.images) ? prod.images : []),
        ...(prod.imageUrl ? [prod.imageUrl] : []),
      ])
    );

    for (const imgUrl of allImages) {
      if (typeof imgUrl !== 'string') continue;
      let filename: string | undefined;
      if (imgUrl.includes('/api/images/')) {
        filename = imgUrl.split('/api/images/').pop()?.split('?')[0];
      } else if (imgUrl.includes('/uploads/')) {
        filename = imgUrl.split('/uploads/').pop()?.split('?')[0];
      } else if (imgUrl.includes('/api/uploads/')) {
        filename = imgUrl.split('/api/uploads/').pop()?.split('?')[0];
      }

      if (filename) {
        const usedInMemory = this.data.products.some(
          (other) =>
            other.id !== id &&
            ((other.imageUrl && other.imageUrl.includes(filename!)) ||
              (Array.isArray(other.images) && other.images.some((i) => typeof i === 'string' && i.includes(filename!))))
        );
        const usedInPg = this.pgConnected
          ? await cloudSqlRepo.isImageReferencedByOtherProduct(filename, id).catch(() => true)
          : false;

        if (!usedInMemory && !usedInPg) {
          try {
            await cloudSqlRepo.deleteUploadedImage(filename);
            const localFile = path.join(process.cwd(), 'uploads', filename);
            if (fs.existsSync(localFile)) {
              fs.unlinkSync(localFile);
            }
          } catch (e) {
            console.warn(`Notice: Could not clean up image ${filename}:`, e);
          }
        }
      }
    }

    // 6. Add audit log
    if (performedBy) {
      this.addAuditLog(
        'product_removed',
        performedBy,
        `Permanently deleted product "${prod.name}" from marketplace`,
        id,
        prod.name
      );
    }

    // 7. Persist updated database state to disk
    this.saveDatabase();
    return true;
  }

  // --- Merchant Orders & WhatsApp Checkout Tracking ---
  createOrder(orderData: {
    sellerId: string;
    customerName: string;
    customerPhone?: string;
    customerEmail?: string;
    items: Array<{ productId: string; name: string; price: number; quantity: number }>;
    totalAmount: number;
  }): MerchantOrder {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const orderCode = `ORD-${randomSuffix}`;
    const now = new Date().toISOString();

    const order: MerchantOrder = {
      id: `ord_${crypto.randomBytes(6).toString('hex')}`,
      orderCode,
      sellerId: orderData.sellerId,
      customerName: orderData.customerName.trim(),
      customerPhone: orderData.customerPhone ? orderData.customerPhone.trim() : undefined,
      customerEmail: orderData.customerEmail ? orderData.customerEmail.toLowerCase().trim() : undefined,
      items: orderData.items,
      totalAmount: orderData.totalAmount,
      status: 'pending',
      createdAt: now,
    };

    if (!Array.isArray(this.data.orders)) {
      this.data.orders = [];
    }

    this.data.orders.unshift(order);
    this.saveDatabase();
    cloudSqlRepo.upsertOrder(order).catch((e) => console.error('Cloud SQL order sync err:', e));
    return order;
  }

  getSellerOrders(sellerId: string): MerchantOrder[] {
    if (!Array.isArray(this.data.orders)) return [];
    return this.data.orders
      .filter((o) => o.sellerId === sellerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  updateOrderStatus(orderId: string, status: 'completed' | 'cancelled', sellerId: string): MerchantOrder {
    if (!Array.isArray(this.data.orders)) {
      this.data.orders = [];
    }
    const order = this.data.orders.find((o) => o.id === orderId && o.sellerId === sellerId);
    if (!order) {
      throw new Error('Order not found or unauthorized');
    }

    order.status = status;
    if (status === 'completed') {
      order.confirmedAt = new Date().toISOString();
      // Upgrade any existing pending review for this orderCode to verified purchase!
      if (Array.isArray(this.data.reviews)) {
        const matchingReviews = this.data.reviews.filter((r) => r.orderCode === order.orderCode);
        for (const rev of matchingReviews) {
          rev.isVerifiedPurchase = true;
          rev.verificationStatus = 'verified';
          rev.updatedAt = new Date().toISOString();
          cloudSqlRepo.upsertReview(rev).catch(() => null);
        }
      }
    }

    this.saveDatabase();
    cloudSqlRepo.upsertOrder(order).catch((e) => console.error('Cloud SQL order sync err:', e));
    return order;
  }

  // --- Merchant Rating & Review Management ---
  recalculateMerchantRating(sellerId: string): void {
    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }
    const publishedReviews = this.data.reviews.filter(
      (r) => r.sellerId === sellerId && r.moderationStatus === 'published'
    );
    const seller = this.data.sellers.find((s) => s.id === sellerId);
    if (!seller) return;

    if (publishedReviews.length === 0) {
      seller.averageRating = 0;
      seller.totalReviews = 0;
    } else {
      const sum = publishedReviews.reduce((acc, r) => acc + r.rating, 0);
      seller.averageRating = Math.round((sum / publishedReviews.length) * 10) / 10;
      seller.totalReviews = publishedReviews.length;
    }
    seller.updatedAt = new Date().toISOString();
    this.saveDatabase();
    cloudSqlRepo.upsertSeller(seller).catch((e) => console.error('Cloud SQL seller rating sync err:', e));
  }

  getMerchantReviews(
    sellerId: string,
    options?: {
      sort?: 'newest' | 'highest' | 'lowest' | 'verified_only';
      includeModeration?: boolean;
    }
  ): { reviews: MerchantReview[]; stats: MerchantRatingStats } {
    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }

    let reviews = this.data.reviews.filter((r) => r.sellerId === sellerId);

    if (!options?.includeModeration) {
      reviews = reviews.filter((r) => r.moderationStatus === 'published');
    }

    // Calculate rating stats exclusively from published reviews
    const published = this.data.reviews.filter(
      (r) => r.sellerId === sellerId && r.moderationStatus === 'published'
    );
    const totalReviews = published.length;
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let ratingSum = 0;
    let commSum = 0;
    let servSum = 0;
    let accSum = 0;

    for (const r of published) {
      ratingSum += r.rating;
      const bucket = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
      distribution[bucket] = (distribution[bucket] || 0) + 1;
      commSum += r.communicationRating ?? r.rating;
      servSum += r.serviceRating ?? r.rating;
      accSum += r.accuracyRating ?? r.rating;
    }

    const averageRating = totalReviews > 0 ? Math.round((ratingSum / totalReviews) * 10) / 10 : 0;
    const averageCommunication = totalReviews > 0 ? Math.round((commSum / totalReviews) * 10) / 10 : 5;
    const averageService = totalReviews > 0 ? Math.round((servSum / totalReviews) * 10) / 10 : 5;
    const averageAccuracy = totalReviews > 0 ? Math.round((accSum / totalReviews) * 10) / 10 : 5;

    // Filter and sort
    let filtered = [...reviews];
    if (options?.sort === 'verified_only') {
      filtered = filtered.filter((r) => r.isVerifiedPurchase);
    }

    if (options?.sort === 'highest') {
      filtered.sort(
        (a, b) => b.rating - a.rating || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else if (options?.sort === 'lowest') {
      filtered.sort(
        (a, b) => a.rating - b.rating || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else {
      // Default: newest
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return {
      reviews: filtered,
      stats: {
        averageRating,
        totalReviews,
        ratingDistribution: distribution,
        averageCommunication,
        averageService,
        averageAccuracy,
      },
    };
  }

  addMerchantReview(reviewData: {
    sellerId: string;
    orderCode: string;
    customerName: string;
    customerEmail: string;
    rating: number;
    communicationRating?: number;
    serviceRating?: number;
    accuracyRating?: number;
    comment: string;
  }): { review: MerchantReview; message: string } {
    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }
    if (!Array.isArray(this.data.orders)) {
      this.data.orders = [];
    }

    const seller = this.data.sellers.find((s) => s.id === reviewData.sellerId);
    if (!seller) {
      throw new Error('Merchant shop not found');
    }

    const rating = Math.max(1, Math.min(5, Math.round(reviewData.rating)));
    if (!rating || isNaN(rating)) {
      throw new Error('Please select a star rating between 1 and 5');
    }

    if (!reviewData.comment || reviewData.comment.trim().length < 5) {
      throw new Error('Please provide a written review describing your shopping experience (min 5 characters)');
    }

    const cleanOrderCode = (reviewData.orderCode || '').trim().toUpperCase();
    if (!cleanOrderCode) {
      throw new Error('A valid Order Reference Code is required to verify your purchase and review this merchant.');
    }

    // Verify order in database
    const matchingOrder = this.data.orders.find(
      (o) => o.orderCode.toUpperCase() === cleanOrderCode && o.sellerId === reviewData.sellerId
    );

    if (!matchingOrder) {
      throw new Error(
        `Order code "${cleanOrderCode}" was not found for ${seller.shopName}. Please verify your WhatsApp order code.`
      );
    }

    // Prevent duplicate reviews for the same eligible purchase
    const existing = this.data.reviews.find(
      (r) => r.orderCode?.toUpperCase() === cleanOrderCode && r.sellerId === reviewData.sellerId
    );
    if (existing) {
      throw new Error(
        `A review for order ${cleanOrderCode} has already been submitted. You can edit your existing review if you wish to update it.`
      );
    }

    const isCompleted = matchingOrder.status === 'completed';
    const now = new Date().toISOString();

    const review: MerchantReview = {
      id: `rev_${crypto.randomBytes(6).toString('hex')}`,
      sellerId: reviewData.sellerId,
      orderCode: cleanOrderCode,
      customerName: reviewData.customerName.trim(),
      customerEmail: reviewData.customerEmail.toLowerCase().trim(),
      rating,
      communicationRating: reviewData.communicationRating
        ? Math.max(1, Math.min(5, Math.round(reviewData.communicationRating)))
        : 5,
      serviceRating: reviewData.serviceRating
        ? Math.max(1, Math.min(5, Math.round(reviewData.serviceRating)))
        : 5,
      accuracyRating: reviewData.accuracyRating
        ? Math.max(1, Math.min(5, Math.round(reviewData.accuracyRating)))
        : 5,
      comment: reviewData.comment.trim(),
      isVerifiedPurchase: isCompleted,
      verificationStatus: isCompleted ? 'verified' : 'pending_merchant_confirmation',
      moderationStatus: 'published',
      createdAt: now,
      updatedAt: now,
    };

    this.data.reviews.unshift(review);
    this.recalculateMerchantRating(reviewData.sellerId);
    this.saveDatabase();
    cloudSqlRepo.upsertReview(review).catch((e) => console.error('Cloud SQL review sync err:', e));

    const message = isCompleted
      ? 'Your verified purchase review has been published!'
      : 'Your review has been submitted with your order code. Once the merchant marks delivery as complete, it will automatically show the Verified Purchase badge!';

    return { review, message };
  }

  editMerchantReview(
    reviewId: string,
    customerEmail: string,
    updateData: {
      rating?: number;
      communicationRating?: number;
      serviceRating?: number;
      accuracyRating?: number;
      comment?: string;
    }
  ): MerchantReview {
    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }

    const review = this.data.reviews.find((r) => r.id === reviewId);
    if (!review) {
      throw new Error('Review not found');
    }

    if (review.customerEmail.toLowerCase().trim() !== customerEmail.toLowerCase().trim()) {
      throw new Error('You can only edit reviews submitted with your email address');
    }

    if (updateData.rating !== undefined) {
      review.rating = Math.max(1, Math.min(5, Math.round(updateData.rating)));
    }
    if (updateData.communicationRating !== undefined) {
      review.communicationRating = Math.max(1, Math.min(5, Math.round(updateData.communicationRating)));
    }
    if (updateData.serviceRating !== undefined) {
      review.serviceRating = Math.max(1, Math.min(5, Math.round(updateData.serviceRating)));
    }
    if (updateData.accuracyRating !== undefined) {
      review.accuracyRating = Math.max(1, Math.min(5, Math.round(updateData.accuracyRating)));
    }
    if (updateData.comment !== undefined && updateData.comment.trim().length >= 5) {
      review.comment = updateData.comment.trim();
    }
    review.updatedAt = new Date().toISOString();

    this.recalculateMerchantRating(review.sellerId);
    this.saveDatabase();
    cloudSqlRepo.upsertReview(review).catch((e) => console.error('Cloud SQL review sync err:', e));
    return review;
  }

  respondToReview(reviewId: string, sellerId: string, replyText: string): MerchantReview {
    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }

    const review = this.data.reviews.find((r) => r.id === reviewId && r.sellerId === sellerId);
    if (!review) {
      throw new Error('Review not found or unauthorized');
    }
    if (!replyText || replyText.trim().length === 0) {
      throw new Error('Response text cannot be empty');
    }

    review.sellerReply = replyText.trim();
    review.sellerRepliedAt = new Date().toISOString();
    review.updatedAt = new Date().toISOString();

    this.saveDatabase();
    cloudSqlRepo.upsertReview(review).catch((e) => console.error('Cloud SQL review sync err:', e));
    return review;
  }

  reportReview(reviewId: string, sellerId: string, reason: string): MerchantReview {
    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }

    const review = this.data.reviews.find((r) => r.id === reviewId && r.sellerId === sellerId);
    if (!review) {
      throw new Error('Review not found or unauthorized');
    }
    if (!reason || reason.trim().length < 5) {
      throw new Error('Please provide a reason for reporting this review (min 5 characters)');
    }

    review.isReported = true;
    review.reportReason = reason.trim();
    review.reportedAt = new Date().toISOString();
    review.moderationStatus = 'reported';
    review.updatedAt = new Date().toISOString();

    this.saveDatabase();
    cloudSqlRepo.upsertReview(review).catch((e) => console.error('Cloud SQL review sync err:', e));
    return review;
  }

  adminGetAllReviews(filter?: { status?: string; reportedOnly?: boolean }): Array<MerchantReview & { shopName?: string }> {
    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }

    let reviews = [...this.data.reviews];
    if (filter?.reportedOnly) {
      reviews = reviews.filter((r) => r.isReported || r.moderationStatus === 'reported');
    }
    if (filter?.status && filter.status !== 'all') {
      reviews = reviews.filter((r) => r.moderationStatus === filter.status);
    }
    reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return reviews.map((r) => {
      const seller = this.data.sellers.find((s) => s.id === r.sellerId);
      return {
        ...r,
        shopName: seller?.shopName || 'Unknown Shop',
      };
    });
  }

  adminModerateReview(
    reviewId: string,
    action: 'approve' | 'hide' | 'remove',
    adminEmail: string,
    notes?: string
  ): MerchantReview {
    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }

    const review = this.data.reviews.find((r) => r.id === reviewId);
    if (!review) {
      throw new Error('Review not found');
    }

    const seller = this.data.sellers.find((s) => s.id === review.sellerId);

    if (action === 'approve') {
      review.moderationStatus = 'published';
      review.isReported = false;
    } else if (action === 'hide') {
      review.moderationStatus = 'hidden';
    } else if (action === 'remove') {
      review.moderationStatus = 'removed';
    }
    review.updatedAt = new Date().toISOString();

    this.addAuditLog(
      `review_moderated_${action}`,
      adminEmail,
      `Moderated review by ${review.customerName} for ${seller?.shopName || review.sellerId}. Action: ${action}. Notes: ${notes || 'None'}`,
      review.id,
      review.customerName
    );

    this.recalculateMerchantRating(review.sellerId);
    this.saveDatabase();
    cloudSqlRepo.upsertReview(review).catch((e) => console.error('Cloud SQL review sync err:', e));
    return review;
  }

  // --- Seller Applications ---
  getApplications(): SellerApplication[] {
    return [...this.data.sellerApplications].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  // --- Settings ---
  getSettings(): MarketplaceSettings {
    return { ...this.data.settings };
  }

  async updateSettings(updates: Partial<MarketplaceSettings>, performedBy?: string): Promise<MarketplaceSettings> {
    this.data.settings = { ...this.data.settings, ...updates };
    this.addAuditLog('settings_updated', performedBy || 'Marketplace Administrator', 'Updated site-wide marketplace configuration');
    this.saveDatabase();
    await cloudSqlRepo.saveSettings(this.data.settings).catch((err) => console.error('Cloud SQL settings err:', err));
    return this.data.settings;
  }

  // --- Stats for Admin Overview ---
  getStats(): MarketplaceStats {
    this.processScheduledVerifications();
    const sellers = this.data.sellers;
    const products = this.data.products;
    const users = this.data.users;

    return {
      totalSellers: sellers.length,
      pendingSellers: sellers.filter((s) => s.approvalStatus === 'pending' || s.approvalStatus === 'corrections_requested').length,
      approvedSellers: sellers.filter((s) => s.approvalStatus === 'approved').length,
      suspendedSellers: sellers.filter((s) => s.approvalStatus === 'suspended').length,
      totalUsers: users.length,
      verifiedEmailsCount: users.filter((u) => u.emailVerified).length,
      totalProducts: products.length,
      activeProducts: products.filter(
        (p) => p.availabilityStatus === 'in_stock' && p.stockQuantity > 0
      ).length,
      outOfStockProducts: products.filter(
        (p) => p.availabilityStatus === 'out_of_stock' || p.stockQuantity === 0
      ).length,
      totalCategories: this.data.categories.length,
    };
  }

  // --- Analytics & Tracking ---
  async recordAnalyticsEvent(event: {
    eventType: 'product_view' | 'store_visit' | 'whatsapp_click';
    sellerId: string;
    productId?: string;
    productName?: string;
    visitorId?: string;
  }): Promise<void> {
    const id = `evt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const createdAt = new Date().toISOString();

    const seller = this.data.sellers.find((s) => s.id === event.sellerId);
    if (seller) {
      if (event.eventType === 'store_visit') {
        seller.viewsCount = (seller.viewsCount || 0) + 1;
      } else if (event.eventType === 'whatsapp_click') {
        seller.whatsappClicksCount = (seller.whatsappClicksCount || 0) + 1;
      }
      cloudSqlRepo.upsertSeller(seller).catch((e) => console.error('Cloud SQL seller stats sync err:', e));
    }

    if (event.productId) {
      const product = this.data.products.find((p) => p.id === event.productId);
      if (product) {
        if (event.eventType === 'product_view') {
          product.viewsCount = (product.viewsCount || 0) + 1;
        } else if (event.eventType === 'whatsapp_click') {
          product.whatsappClicksCount = (product.whatsappClicksCount || 0) + 1;
        }
        cloudSqlRepo.upsertProduct(product).catch((e) => console.error('Cloud SQL product stats sync err:', e));
      }
    }

    if (!Array.isArray(this.data.events)) {
      this.data.events = [];
    }
    this.data.events.unshift({
      id,
      eventType: event.eventType,
      sellerId: event.sellerId,
      productId: event.productId,
      productName: event.productName,
      visitorId: event.visitorId,
      createdAt,
    });
    // Keep max 2000 events in local file
    if (this.data.events.length > 2000) {
      this.data.events = this.data.events.slice(0, 2000);
    }

    this.saveDatabase();
    cloudSqlRepo.recordAnalyticsEvent({
      id,
      eventType: event.eventType,
      sellerId: event.sellerId,
      productId: event.productId,
      productName: event.productName,
      visitorId: event.visitorId,
    }).catch((e) => console.error('Cloud SQL record event err:', e));
  }

  getStoreAnalytics(sellerId: string): StoreAnalyticsSummary {
    const seller = this.data.sellers.find((s) => s.id === sellerId);
    const sellerProducts = this.data.products.filter((p) => p.sellerId === sellerId);

    const productViews = sellerProducts.reduce((sum, p) => sum + (p.viewsCount || 0), 0);
    const storeVisits = seller?.viewsCount || 0;
    const whatsappClicks = (seller?.whatsappClicksCount || 0) + sellerProducts.reduce((sum, p) => sum + (p.whatsappClicksCount || 0), 0);

    const topProducts = [...sellerProducts]
      .sort((a, b) => ((b.viewsCount || 0) + (b.whatsappClicksCount || 0) * 3) - ((a.viewsCount || 0) + (a.whatsappClicksCount || 0) * 3))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        name: p.name,
        views: p.viewsCount || 0,
        whatsappClicks: p.whatsappClicksCount || 0,
        price: p.price,
        imageUrl: p.imageUrl,
      }));

    const eventsList = Array.isArray(this.data.events) ? this.data.events : [];
    const recentEvents = eventsList
      .filter((e) => e.sellerId === sellerId)
      .slice(0, 15)
      .map((e) => ({
        id: e.id,
        eventType: e.eventType,
        productName: e.productName,
        createdAt: e.createdAt,
      }));

    return {
      productViews,
      storeVisits,
      whatsappClicks,
      topProducts,
      recentEvents,
    };
  }

  async recordSiteVisit(params: {
    visitorId: string;
    sessionId: string;
    path: string;
  }): Promise<boolean> {
    const cleanPath = (params.path || '/').split('?')[0].slice(0, 200) || '/';
    if (cleanPath.startsWith('/admin') || cleanPath.startsWith('/api')) {
      return false;
    }

    const id = `vis_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date();

    if (this.pgConnected) {
      const inserted = await cloudSqlRepo.recordSiteVisit({
        id,
        visitorId: params.visitorId,
        sessionId: params.sessionId,
        path: cleanPath,
      });
      if (!inserted) return false;
    } else {
      if (!Array.isArray(this.data.siteVisits)) this.data.siteVisits = [];
      const sixtySecondsAgo = now.getTime() - 60 * 1000;
      const recentDup = this.data.siteVisits.some(
        (v) =>
          v.sessionId === params.sessionId &&
          v.path === cleanPath &&
          new Date(v.createdAt).getTime() >= sixtySecondsAgo
      );
      if (recentDup) return false;
    }

    if (!Array.isArray(this.data.siteVisits)) {
      this.data.siteVisits = [];
    }
    this.data.siteVisits.unshift({
      id,
      visitorId: params.visitorId,
      sessionId: params.sessionId,
      path: cleanPath,
      createdAt: now.toISOString(),
    });
    if (this.data.siteVisits.length > 5000) {
      this.data.siteVisits = this.data.siteVisits.slice(0, 5000);
    }
    this.saveDatabase();
    return true;
  }

  private getRangeStartDate(range: AnalyticsDateRange): Date | null {
    const now = new Date();
    if (range === 'today') {
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      return startOfDay;
    }
    if (range === '7d') {
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }
    if (range === '30d') {
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    return null;
  }

  async getAdminAnalytics(range: AnalyticsDateRange = 'all'): Promise<AdminAnalyticsSummary> {
    if (this.pgConnected) {
      await this.refreshProductsFromCloudSql(true);
    }

    const sinceDate = this.getRangeStartDate(range);
    const sinceMs = sinceDate ? sinceDate.getTime() : 0;

    const sellers = this.data.sellers;
    const products = this.data.products;

    const totalVendors = sellers.length;
    const vendorsInRange = sinceDate
      ? sellers.filter((s) => new Date(s.createdAt).getTime() >= sinceMs).length
      : totalVendors;

    const totalProducts = products.length;
    const productsInRange = sinceDate
      ? products.filter((p) => new Date(p.createdAt).getTime() >= sinceMs).length
      : totalProducts;

    let uniqueVisitors = 0;
    let totalVisits = 0;
    let totalProductViews = 0;
    let totalStoreVisits = 0;
    let totalWhatsappClicks = 0;
    let activitySeries: AdminActivityPoint[] = [];
    let sellerStats: Record<string, { storeVisits: number; productViews: number; whatsappClicks: number }> = {};
    let trackingStartedAt: string | null = null;

    if (this.pgConnected) {
      const [visitMetrics, activityMetrics] = await Promise.all([
        cloudSqlRepo.getSiteVisitMetrics(sinceDate),
        cloudSqlRepo.getAdminActivityMetrics(sinceDate, range),
      ]);
      uniqueVisitors = visitMetrics.uniqueVisitors;
      totalVisits = visitMetrics.totalVisits;
      totalProductViews = activityMetrics.totalProductViews;
      totalStoreVisits = activityMetrics.totalStoreVisits;
      totalWhatsappClicks = activityMetrics.totalWhatsappClicks;
      activitySeries = activityMetrics.activitySeries;
      sellerStats = activityMetrics.sellerStats;
      trackingStartedAt = activityMetrics.trackingStartedAt || visitMetrics.trackingStartedAt;
    } else {
      const visits = Array.isArray(this.data.siteVisits) ? this.data.siteVisits : [];
      const events = Array.isArray(this.data.events) ? this.data.events : [];
      const allTimestamps = [
        ...visits.map((v) => new Date(v.createdAt).getTime()),
        ...events.map((e) => new Date(e.createdAt).getTime()),
      ].filter((t) => !Number.isNaN(t));
      if (allTimestamps.length > 0) {
        trackingStartedAt = new Date(Math.min(...allTimestamps)).toISOString();
      }

      const filteredVisits = sinceDate
        ? visits.filter((v) => new Date(v.createdAt).getTime() >= sinceMs)
        : visits;
      const filteredEvents = sinceDate
        ? events.filter((e) => new Date(e.createdAt).getTime() >= sinceMs)
        : events;

      totalVisits = filteredVisits.length;
      uniqueVisitors = new Set(filteredVisits.map((v) => v.visitorId)).size;

      for (const ev of filteredEvents) {
        if (!sellerStats[ev.sellerId]) {
          sellerStats[ev.sellerId] = { storeVisits: 0, productViews: 0, whatsappClicks: 0 };
        }
        if (ev.eventType === 'product_view') {
          totalProductViews++;
          sellerStats[ev.sellerId].productViews++;
        } else if (ev.eventType === 'store_visit') {
          totalStoreVisits++;
          sellerStats[ev.sellerId].storeVisits++;
        } else if (ev.eventType === 'whatsapp_click') {
          totalWhatsappClicks++;
          sellerStats[ev.sellerId].whatsappClicks++;
        }
      }

      const bucketMap = new Map<string, AdminActivityPoint>();
      const toKey = (iso: string) => {
        const dt = new Date(iso);
        if (range === 'today') {
          const pad = String(dt.getHours()).padStart(2, '0');
          return { key: `${dt.toISOString().slice(0, 10)}T${pad}`, label: `${pad}:00` };
        }
        return {
          key: dt.toISOString().slice(0, 10),
          label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        };
      };
      for (const v of filteredVisits) {
        const { key, label } = toKey(v.createdAt);
        const b = bucketMap.get(key) || {
          dateKey: key,
          label,
          websiteVisits: 0,
          productViews: 0,
          storeVisits: 0,
          whatsappClicks: 0,
        };
        b.websiteVisits++;
        bucketMap.set(key, b);
      }
      for (const ev of filteredEvents) {
        const { key, label } = toKey(ev.createdAt);
        const b = bucketMap.get(key) || {
          dateKey: key,
          label,
          websiteVisits: 0,
          productViews: 0,
          storeVisits: 0,
          whatsappClicks: 0,
        };
        if (ev.eventType === 'product_view') b.productViews++;
        else if (ev.eventType === 'store_visit') b.storeVisits++;
        else if (ev.eventType === 'whatsapp_click') b.whatsappClicks++;
        bucketMap.set(key, b);
      }
      activitySeries = Array.from(bucketMap.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    }

    const totalEngagement = totalProductViews + totalStoreVisits + totalWhatsappClicks;

    // Build genuine Most Engaged Vendors leaderboard using actual seller & analytics records
    const mostEngagedVendors: EngagedVendorStat[] = sellers
      .map((s) => {
        const productsCount = products.filter((p) => p.sellerId === s.id).length;
        const stats = sellerStats[s.id] || { storeVisits: 0, productViews: 0, whatsappClicks: 0 };
        const vendorTotalEngagement =
          stats.storeVisits + stats.productViews + stats.whatsappClicks;
        const locParts = [s.city, s.state].filter(Boolean);
        return {
          sellerId: s.id,
          shopName: s.shopName,
          slug: s.slug,
          location: locParts.length > 0 ? locParts.join(', ') : s.location || 'Nigeria',
          approvalStatus: s.approvalStatus,
          productsCount,
          storeVisits: stats.storeVisits,
          productViews: stats.productViews,
          whatsappClicks: stats.whatsappClicks,
          totalEngagement: vendorTotalEngagement,
        };
      })
      .sort((a, b) => {
        if (b.totalEngagement !== a.totalEngagement) return b.totalEngagement - a.totalEngagement;
        if (b.whatsappClicks !== a.whatsappClicks) return b.whatsappClicks - a.whatsappClicks;
        if (b.productViews !== a.productViews) return b.productViews - a.productViews;
        if (b.storeVisits !== a.storeVisits) return b.storeVisits - a.storeVisits;
        return b.productsCount - a.productsCount;
      });

    return {
      range,
      totalVendors,
      vendorsInRange,
      totalProducts,
      productsInRange,
      uniqueVisitors,
      totalVisits,
      totalProductViews,
      totalStoreVisits,
      totalWhatsappClicks,
      totalEngagement,
      activitySeries,
      mostEngagedVendors,
      trackingStartedAt,
      historicalDataAvailable: false,
      historicalNote:
        'Historical visitor and engagement counts prior to tracking activation are unavailable. Metrics reflect verified activity recorded in PostgreSQL.',
    };
  }

  // --- Advertisement Management ---
  computeAdvertisementStatus(ad: Advertisement, nowMs = Date.now()): AdvertisementLifecycleStatus {
    const endMs = new Date(ad.endDate).getTime();
    const startMs = new Date(ad.startDate).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) {
      return 'expired';
    }
    if (ad.status === 'paused') {
      return 'paused';
    }
    if (!Number.isNaN(startMs) && nowMs < startMs) {
      return 'scheduled';
    }
    return 'active';
  }

  private enrichAdvertisement(ad: Advertisement): Advertisement {
    return {
      ...ad,
      computedStatus: this.computeAdvertisementStatus(ad),
    };
  }

  async refreshAdvertisementsFromCloudSql(): Promise<void> {
    if (!this.pgConnected) return;
    try {
      const rows = await cloudSqlRepo.getAllAdvertisements();
      this.data.advertisements = rows.map((ad) => ({
        id: ad.id,
        title: ad.title,
        description: ad.description || '',
        advertiserName: ad.advertiserName,
        imageUrl: ad.imageUrl,
        destinationUrl: ad.destinationUrl,
        placement: (ad.placement as AdvertisementPlacement) || 'homepage_banner',
        status: ad.status === 'paused' ? 'paused' : 'published',
        startDate: ad.startDate.toISOString(),
        endDate: ad.endDate.toISOString(),
        createdBy: ad.createdBy,
        createdAt: ad.createdAt.toISOString(),
        updatedAt: ad.updatedAt.toISOString(),
      }));
      this.saveDatabase();
    } catch (err) {
      console.warn('Notice: Could not refresh advertisements from PostgreSQL:', err);
    }
  }

  async getPublicAdvertisements(placement?: string): Promise<Advertisement[]> {
    await this.refreshAdvertisementsFromCloudSql();
    const nowMs = Date.now();
    const ads = this.data.advertisements || [];
    return ads
      .filter((ad) => {
        if (this.computeAdvertisementStatus(ad, nowMs) !== 'active') return false;
        if (!placement) return true;
        return ad.placement === placement || ad.placement === 'all_pages';
      })
      .map((ad) => this.enrichAdvertisement(ad));
  }

  async getAllAdvertisementsAdmin(): Promise<Advertisement[]> {
    await this.refreshAdvertisementsFromCloudSql();
    const ads = this.data.advertisements || [];
    return [...ads]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((ad) => this.enrichAdvertisement(ad));
  }

  async createAdvertisement(input: {
    title: string;
    description: string;
    advertiserName: string;
    imageUrl: string;
    destinationUrl: string;
    placement: AdvertisementPlacement;
    status?: 'published' | 'paused';
    startDate: string;
    endDate: string;
    createdBy: string;
  }): Promise<Advertisement> {
    const now = new Date().toISOString();
    const ad: Advertisement = {
      id: `ad_${crypto.randomBytes(6).toString('hex')}`,
      title: input.title.trim(),
      description: input.description.trim(),
      advertiserName: input.advertiserName.trim(),
      imageUrl: input.imageUrl.trim(),
      destinationUrl: input.destinationUrl.trim(),
      placement: input.placement || 'homepage_banner',
      status: input.status === 'paused' ? 'paused' : 'published',
      startDate: new Date(input.startDate).toISOString(),
      endDate: new Date(input.endDate).toISOString(),
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now,
    };

    if (this.pgConnected) {
      await cloudSqlRepo.upsertAdvertisement(ad);
    }

    if (!Array.isArray(this.data.advertisements)) {
      this.data.advertisements = [];
    }
    this.data.advertisements.unshift(ad);
    this.saveDatabase();
    return this.enrichAdvertisement(ad);
  }

  async updateAdvertisement(
    adId: string,
    updates: Partial<{
      title: string;
      description: string;
      advertiserName: string;
      imageUrl: string;
      destinationUrl: string;
      placement: AdvertisementPlacement;
      status: 'published' | 'paused';
      startDate: string;
      endDate: string;
    }>
  ): Promise<Advertisement | null> {
    await this.refreshAdvertisementsFromCloudSql();
    if (!Array.isArray(this.data.advertisements)) {
      this.data.advertisements = [];
    }
    const index = this.data.advertisements.findIndex((a) => a.id === adId);
    if (index === -1) return null;

    const current = this.data.advertisements[index];
    const previousImageUrl = current.imageUrl;

    const updated: Advertisement = {
      ...current,
      title: updates.title !== undefined ? updates.title.trim() : current.title,
      description: updates.description !== undefined ? updates.description.trim() : current.description,
      advertiserName:
        updates.advertiserName !== undefined ? updates.advertiserName.trim() : current.advertiserName,
      imageUrl: updates.imageUrl !== undefined ? updates.imageUrl.trim() : current.imageUrl,
      destinationUrl:
        updates.destinationUrl !== undefined ? updates.destinationUrl.trim() : current.destinationUrl,
      placement: updates.placement !== undefined ? updates.placement : current.placement,
      status: updates.status !== undefined ? (updates.status === 'paused' ? 'paused' : 'published') : current.status,
      startDate: updates.startDate !== undefined ? new Date(updates.startDate).toISOString() : current.startDate,
      endDate: updates.endDate !== undefined ? new Date(updates.endDate).toISOString() : current.endDate,
      updatedAt: new Date().toISOString(),
    };

    if (this.pgConnected) {
      await cloudSqlRepo.upsertAdvertisement(updated);
    }

    this.data.advertisements[index] = updated;
    this.saveDatabase();

    if (previousImageUrl && previousImageUrl !== updated.imageUrl) {
      await this.cleanupUnusedImageRef(previousImageUrl, undefined, adId);
    }

    return this.enrichAdvertisement(updated);
  }

  async deleteAdvertisement(adId: string): Promise<boolean> {
    await this.refreshAdvertisementsFromCloudSql();
    if (!Array.isArray(this.data.advertisements)) {
      this.data.advertisements = [];
    }
    const existing = this.data.advertisements.find((a) => a.id === adId);
    if (!existing) return false;

    if (this.pgConnected) {
      await cloudSqlRepo.deleteAdvertisement(adId);
    }

    this.data.advertisements = this.data.advertisements.filter((a) => a.id !== adId);
    this.saveDatabase();

    if (existing.imageUrl) {
      await this.cleanupUnusedImageRef(existing.imageUrl, undefined, adId);
    }

    return true;
  }

  // --- Reports ---
  async createReport(reportData: {
    reportType: 'product' | 'merchant';
    targetId: string;
    targetName: string;
    sellerId?: string;
    reporterName: string;
    reporterEmail: string;
    reason: any;
    details?: string;
  }): Promise<MarketplaceReport> {
    const id = `rep_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    const report: MarketplaceReport = {
      id,
      reportType: reportData.reportType,
      targetId: reportData.targetId,
      targetName: reportData.targetName,
      sellerId: reportData.sellerId,
      reporterName: reportData.reporterName,
      reporterEmail: reportData.reporterEmail,
      reason: reportData.reason,
      details: reportData.details || '',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    if (!Array.isArray(this.data.reports)) {
      this.data.reports = [];
    }
    this.data.reports.unshift(report);
    this.saveDatabase();

    await cloudSqlRepo.createReport({
      id: report.id,
      reportType: report.reportType,
      targetId: report.targetId,
      targetName: report.targetName,
      sellerId: report.sellerId,
      reporterName: report.reporterName,
      reporterEmail: report.reporterEmail,
      reason: report.reason,
      details: report.details,
      status: report.status,
    }).catch((e) => console.error('Cloud SQL create report err:', e));

    return report;
  }

  getReports(status?: string): MarketplaceReport[] {
    const list = Array.isArray(this.data.reports) ? this.data.reports : [];
    if (status && status !== 'all') {
      return list.filter((r) => r.status === status);
    }
    return [...list];
  }

  async updateReportStatus(id: string, status: ReportStatus, adminNotes?: string): Promise<MarketplaceReport | null> {
    const list = Array.isArray(this.data.reports) ? this.data.reports : [];
    const report = list.find((r) => r.id === id);
    if (!report) return null;

    report.status = status;
    if (adminNotes !== undefined) {
      report.adminNotes = adminNotes;
    }
    report.updatedAt = new Date().toISOString();

    this.saveDatabase();
    await cloudSqlRepo.updateReportStatus(id, status, adminNotes).catch((e) => console.error('Cloud SQL update report status err:', e));
    return report;
  }

  // --- Discovery & Sections ---
  getTrendingProducts(limit = 10): Product[] {
    const approvedSellerIds = new Set(
      this.data.sellers.filter((s) => s.approvalStatus === 'approved').map((s) => s.id)
    );

    const candidates = this.data.products.filter(
      (p) => approvedSellerIds.has(p.sellerId) && p.moderationStatus === 'approved' && p.availabilityStatus !== 'out_of_stock'
    );

    candidates.sort((a, b) => {
      const scoreA = (a.viewsCount || 0) + (a.whatsappClicksCount || 0) * 3;
      const scoreB = (b.viewsCount || 0) + (b.whatsappClicksCount || 0) * 3;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return candidates.slice(0, limit).map((p) => ({
      ...p,
      seller: this.data.sellers.find((s) => s.id === p.sellerId),
      category: this.data.categories.find((c) => c.id === p.categoryId),
    }));
  }

  getRecentlyAddedProducts(limit = 10): Product[] {
    const approvedSellerIds = new Set(
      this.data.sellers.filter((s) => s.approvalStatus === 'approved').map((s) => s.id)
    );

    const candidates = this.data.products.filter(
      (p) => approvedSellerIds.has(p.sellerId) && p.moderationStatus === 'approved' && p.availabilityStatus !== 'out_of_stock'
    );

    candidates.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return candidates.slice(0, limit).map((p) => ({
      ...p,
      seller: this.data.sellers.find((s) => s.id === p.sellerId),
      category: this.data.categories.find((c) => c.id === p.categoryId),
    }));
  }

  getRecommendedProducts(limit = 10, preferredCategorySlug?: string): Product[] {
    const approvedSellerIds = new Set(
      this.data.sellers.filter((s) => s.approvalStatus === 'approved').map((s) => s.id)
    );

    let candidates = this.data.products.filter(
      (p) => approvedSellerIds.has(p.sellerId) && p.moderationStatus === 'approved' && p.availabilityStatus !== 'out_of_stock'
    );

    if (preferredCategorySlug) {
      const cat = this.data.categories.find((c) => c.slug === preferredCategorySlug);
      if (cat) {
        const catProducts = candidates.filter((p) => p.categoryId === cat.id);
        if (catProducts.length >= 3) {
          candidates = catProducts;
        }
      }
    }

    // Sort by rating & views
    candidates.sort((a, b) => {
      const sA = this.data.sellers.find((s) => s.id === a.sellerId);
      const sB = this.data.sellers.find((s) => s.id === b.sellerId);
      const ratingA = sA?.averageRating || 0;
      const ratingB = sB?.averageRating || 0;
      if (ratingB !== ratingA) return ratingB - ratingA;
      return (b.viewsCount || 0) - (a.viewsCount || 0);
    });

    return candidates.slice(0, limit).map((p) => ({
      ...p,
      seller: this.data.sellers.find((s) => s.id === p.sellerId),
      category: this.data.categories.find((c) => c.id === p.categoryId),
    }));
  }

  getProductsByIds(ids: string[]): Product[] {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    const idSet = new Set(ids);
    const approvedSellerIds = new Set(
      this.data.sellers.filter((s) => s.approvalStatus === 'approved').map((s) => s.id)
    );
    return this.data.products
      .filter(
        (p) =>
          idSet.has(p.id) &&
          approvedSellerIds.has(p.sellerId) &&
          p.moderationStatus === 'approved'
      )
      .map((p) => ({
        ...p,
        seller: this.data.sellers.find((s) => s.id === p.sellerId),
        category: this.data.categories.find((c) => c.id === p.categoryId),
      }));
  }

  // --- Featured Store ---

  getFeaturedSellers(): Seller[] {
    return this.data.sellers
      .filter((s) => s.approvalStatus === 'approved' && s.isFeaturedStore)
      .map((s) => ({
        ...s,
        productCount: this.data.products.filter((p) => p.sellerId === s.id && p.moderationStatus === 'approved').length,
      }));
  }

  async toggleProductFeature(productId: string, sellerId: string): Promise<Product | null> {
    const product = this.data.products.find((p) => p.id === productId && p.sellerId === sellerId);
    if (!product) return null;

    product.isFeatured = !product.isFeatured;
    product.updatedAt = new Date().toISOString();

    this.saveDatabase();
    await cloudSqlRepo.upsertProduct(product).catch((e) => console.error('Cloud SQL upsert product feature err:', e));
    return {
      ...product,
      seller: this.data.sellers.find((s) => s.id === product.sellerId),
      category: this.data.categories.find((c) => c.id === product.categoryId),
    };
  }
}

export const db = new MarketplaceDatabase();
