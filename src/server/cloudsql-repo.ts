import { db } from '../db/index.ts';
import * as schema from '../db/schema.ts';
import { eq, desc, asc, and, ne, gte, sql } from 'drizzle-orm';
import {
  User,
  Seller,
  Product,
  Category,
  MarketplaceSettings,
  AdminAuditLog,
  SellerApplication,
  MerchantReview,
  MerchantOrder,
  BannedIdentity,
  Advertisement,
  AdminActivityPoint,
  AnalyticsDateRange,
} from '../types/index.js';

export class CloudSqlRepository {
  /**
   * Sync a user to PostgreSQL using upsert
   */
  async upsertUser(user: User): Promise<void> {
    try {
      await db
        .insert(schema.users)
        .values({
          id: user.id,
          email: user.email.toLowerCase().trim(),
          displayName: user.displayName || '',
          role: user.role,
          isOwner: !!user.isOwner,
          avatarUrl: user.avatarUrl,
          googleId: user.googleId,
          authProvider: user.authProvider || 'google',
          onboardingComplete: !!user.onboardingComplete,
          emailVerified: user.emailVerified ?? true,
          isBanned: !!user.isBanned,
          bannedAt: user.bannedAt ? new Date(user.bannedAt) : null,
          banReason: user.banReason || null,
          bannedBy: user.bannedBy || null,
        })
        .onConflictDoUpdate({
          target: schema.users.id,
          set: {
            email: user.email.toLowerCase().trim(),
            displayName: user.displayName || '',
            role: user.role,
            isOwner: !!user.isOwner,
            avatarUrl: user.avatarUrl,
            googleId: user.googleId,
            authProvider: user.authProvider || 'google',
            onboardingComplete: !!user.onboardingComplete,
            emailVerified: user.emailVerified ?? true,
            isBanned: !!user.isBanned,
            bannedAt: user.bannedAt ? new Date(user.bannedAt) : null,
            banReason: user.banReason || null,
            bannedBy: user.bannedBy || null,
            updatedAt: new Date(),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting user:', err);
    }
  }

  /**
   * Sync a seller to PostgreSQL using upsert
   */
  async upsertSeller(seller: Seller): Promise<void> {
    try {
      await db
        .insert(schema.sellers)
        .values({
          id: seller.id,
          ownerUserId: seller.ownerUserId,
          shopName: seller.shopName,
          slug: seller.slug,
          description: seller.description || '',
          logoUrl: seller.logoUrl || null,
          contactPhone: seller.contactPhone,
          whatsappNumber: seller.whatsappNumber,
          location: seller.location,
          country: seller.country || 'Nigeria',
          state: seller.state || null,
          city: seller.city || null,
          lga: seller.lga || null,
          pickupAddress: seller.pickupAddress || null,
          latitude: seller.latitude !== undefined && seller.latitude !== null ? Number(seller.latitude) : null,
          longitude: seller.longitude !== undefined && seller.longitude !== null ? Number(seller.longitude) : null,
          contactEmail: seller.contactEmail,
          approvalStatus: seller.approvalStatus,
          statusNotes: seller.statusNotes,
          emailVerified: seller.emailVerified ?? true,
          autoVerificationScheduledFor: seller.autoVerificationScheduledFor
            ? new Date(seller.autoVerificationScheduledFor)
            : null,
          verifiedAt: seller.verifiedAt ? new Date(seller.verifiedAt) : null,
          verificationMethod: seller.verificationMethod,
          averageRating: seller.averageRating !== undefined ? Number(seller.averageRating) : 0,
          totalReviews: seller.totalReviews !== undefined ? Number(seller.totalReviews) : 0,
          announcement: seller.announcement || '',
          isFeaturedStore: !!seller.isFeaturedStore,
          viewsCount: seller.viewsCount ?? 0,
          whatsappClicksCount: seller.whatsappClicksCount ?? 0,
        })
        .onConflictDoUpdate({
          target: schema.sellers.id,
          set: {
            shopName: seller.shopName,
            slug: seller.slug,
            description: seller.description || '',
            logoUrl: seller.logoUrl || null,
            contactPhone: seller.contactPhone,
            whatsappNumber: seller.whatsappNumber,
            location: seller.location,
            country: seller.country || 'Nigeria',
            state: seller.state || null,
            city: seller.city || null,
            lga: seller.lga || null,
            pickupAddress: seller.pickupAddress || null,
            latitude: seller.latitude !== undefined && seller.latitude !== null ? Number(seller.latitude) : null,
            longitude: seller.longitude !== undefined && seller.longitude !== null ? Number(seller.longitude) : null,
            contactEmail: seller.contactEmail,
            approvalStatus: seller.approvalStatus,
            statusNotes: seller.statusNotes,
            emailVerified: seller.emailVerified ?? true,
            autoVerificationScheduledFor: seller.autoVerificationScheduledFor
              ? new Date(seller.autoVerificationScheduledFor)
              : null,
            verifiedAt: seller.verifiedAt ? new Date(seller.verifiedAt) : null,
            verificationMethod: seller.verificationMethod,
            averageRating: seller.averageRating !== undefined ? Number(seller.averageRating) : 0,
            totalReviews: seller.totalReviews !== undefined ? Number(seller.totalReviews) : 0,
            announcement: seller.announcement || '',
            isFeaturedStore: !!seller.isFeaturedStore,
            viewsCount: seller.viewsCount ?? 0,
            whatsappClicksCount: seller.whatsappClicksCount ?? 0,
            updatedAt: new Date(),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting seller:', err);
    }
  }

  /**
   * Sync a product to PostgreSQL using upsert
   */
  async upsertProduct(product: Product): Promise<void> {
    try {
      await db
        .insert(schema.products)
        .values({
          id: product.id,
          sellerId: product.sellerId,
          categoryId: product.categoryId,
          name: product.name,
          slug: product.slug,
          description: product.description || '',
          price: Math.round(product.price),
          previousPrice: product.previousPrice ? Math.round(product.previousPrice) : null,
          stockQuantity: product.stockQuantity ?? 0,
          availabilityStatus: product.availabilityStatus || 'in_stock',
          moderationStatus: product.moderationStatus || 'approved',
          isFeatured: !!product.isFeatured,
          imageUrl: product.imageUrl,
          images: product.images || (product.imageUrl ? [product.imageUrl] : []),
          country: product.country || 'Nigeria',
          state: product.state || null,
          city: product.city || null,
          lga: product.lga || null,
          pickupLocation: product.pickupLocation || null,
          latitude: product.latitude !== undefined && product.latitude !== null ? Number(product.latitude) : null,
          longitude: product.longitude !== undefined && product.longitude !== null ? Number(product.longitude) : null,
          viewsCount: product.viewsCount ?? 0,
          whatsappClicksCount: product.whatsappClicksCount ?? 0,
        })
        .onConflictDoUpdate({
          target: schema.products.id,
          set: {
            categoryId: product.categoryId,
            name: product.name,
            slug: product.slug,
            description: product.description || '',
            price: Math.round(product.price),
            previousPrice: product.previousPrice ? Math.round(product.previousPrice) : null,
            stockQuantity: product.stockQuantity ?? 0,
            availabilityStatus: product.availabilityStatus || 'in_stock',
            moderationStatus: product.moderationStatus || 'approved',
            isFeatured: !!product.isFeatured,
            imageUrl: product.imageUrl,
            images: product.images || (product.imageUrl ? [product.imageUrl] : []),
            country: product.country || 'Nigeria',
            state: product.state || null,
            city: product.city || null,
            lga: product.lga || null,
            pickupLocation: product.pickupLocation || null,
            latitude: product.latitude !== undefined && product.latitude !== null ? Number(product.latitude) : null,
            longitude: product.longitude !== undefined && product.longitude !== null ? Number(product.longitude) : null,
            viewsCount: product.viewsCount ?? 0,
            whatsappClicksCount: product.whatsappClicksCount ?? 0,
            updatedAt: new Date(),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting product:', err);
    }
  }

  /**
   * Fetch all products directly from PostgreSQL
   */
  async getAllProducts(): Promise<(typeof schema.products.$inferSelect)[]> {
    return await db.select().from(schema.products);
  }

  /**
   * Fetch single product by ID directly from PostgreSQL
   */
  async getProductById(productId: string): Promise<(typeof schema.products.$inferSelect) | null> {
    const rows = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, productId))
      .limit(1);
    return rows[0] || null;
  }

  /**
   * Check whether an image URL or filename is still used by another active product, seller logo, or advertisement
   */
  async isImageReferencedByOtherProduct(
    imageRef: string,
    excludeProductId?: string,
    excludeAdId?: string
  ): Promise<boolean> {
    if (!imageRef) return false;
    const prodQuery = excludeProductId
      ? db
          .select({
            id: schema.products.id,
            imageUrl: schema.products.imageUrl,
            images: schema.products.images,
          })
          .from(schema.products)
          .where(ne(schema.products.id, excludeProductId))
      : db
          .select({
            id: schema.products.id,
            imageUrl: schema.products.imageUrl,
            images: schema.products.images,
          })
          .from(schema.products);

    const rows = await prodQuery;
    for (const row of rows) {
      if (row.imageUrl && row.imageUrl.includes(imageRef)) {
        return true;
      }
      if (Array.isArray(row.images) && row.images.some((img) => typeof img === 'string' && img.includes(imageRef))) {
        return true;
      }
    }

    const sellerRows = await db
      .select({ logoUrl: schema.sellers.logoUrl })
      .from(schema.sellers);
    for (const s of sellerRows) {
      if (s.logoUrl && s.logoUrl.includes(imageRef)) {
        return true;
      }
    }

    const adRows = excludeAdId
      ? await db
          .select({ imageUrl: schema.advertisements.imageUrl })
          .from(schema.advertisements)
          .where(ne(schema.advertisements.id, excludeAdId))
      : await db
          .select({ imageUrl: schema.advertisements.imageUrl })
          .from(schema.advertisements);
    for (const ad of adRows) {
      if (ad.imageUrl && ad.imageUrl.includes(imageRef)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Delete a product permanently from PostgreSQL with strict ownership check
   */
  async deleteProduct(productId: string, sellerId?: string | null): Promise<{ deleted: boolean; existed: boolean }> {
    // 1. Check current product record & ownership in PostgreSQL
    const existing = await this.getProductById(productId);
    if (!existing) {
      return { deleted: false, existed: false };
    }

    if (sellerId !== null && sellerId !== undefined && existing.sellerId !== sellerId) {
      throw new Error('Unauthorized: You can only delete your own products');
    }

    // 2. Clean up analytics events referencing this product
    await db
      .delete(schema.analyticsEvents)
      .where(eq(schema.analyticsEvents.productId, productId));

    // 3. Permanently delete the product record
    const condition =
      sellerId !== null && sellerId !== undefined
        ? and(eq(schema.products.id, productId), eq(schema.products.sellerId, sellerId))
        : eq(schema.products.id, productId);

    const removed = await db
      .delete(schema.products)
      .where(condition)
      .returning({ id: schema.products.id });

    // 4. Confirm deletion from PostgreSQL
    const checkRemaining = await this.getProductById(productId);
    if (checkRemaining) {
      throw new Error(`Failed to permanently delete product "${productId}" from PostgreSQL`);
    }

    console.log(`Cloud SQL: Permanently deleted product record "${productId}" (rows removed: ${removed.length})`);
    return { deleted: true, existed: true };
  }

  /**
   * Sync a category to PostgreSQL
   */
  async upsertCategory(category: Category): Promise<void> {
    try {
      await db
        .insert(schema.categories)
        .values({
          id: category.id,
          name: category.name,
          slug: category.slug,
          description: category.description || '',
          isActive: category.isActive ?? true,
          displayOrder: category.displayOrder ?? 0,
        })
        .onConflictDoUpdate({
          target: schema.categories.id,
          set: {
            name: category.name,
            slug: category.slug,
            description: category.description || '',
            isActive: category.isActive ?? true,
            displayOrder: category.displayOrder ?? 0,
            updatedAt: new Date(),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting category:', err);
    }
  }

  /**
   * Delete a category from PostgreSQL
   */
  async deleteCategory(categoryId: string): Promise<void> {
    try {
      await db.delete(schema.categories).where(eq(schema.categories.id, categoryId));
    } catch (err) {
      console.error('Cloud SQL: Error deleting category:', err);
    }
  }

  /**
   * Sync marketplace settings to PostgreSQL
   */
  async saveSettings(settings: MarketplaceSettings): Promise<void> {
    try {
      await db
        .insert(schema.marketplaceSettings)
        .values({
          id: 'default',
          marketplaceName: settings.marketplaceName,
          currencyCode: settings.currencyCode,
          currencySymbol: settings.currencySymbol,
          supportWhatsapp: settings.supportWhatsapp,
          contactEmail: settings.contactEmail,
          autoApproveSellers: !!settings.autoApproveSellers,
          autoVerificationDelayMinutes: settings.autoVerificationDelayMinutes ?? 5,
          enableProductModeration: !!settings.enableProductModeration,
          announcementText: settings.announcementText || '',
        })
        .onConflictDoUpdate({
          target: schema.marketplaceSettings.id,
          set: {
            marketplaceName: settings.marketplaceName,
            currencyCode: settings.currencyCode,
            currencySymbol: settings.currencySymbol,
            supportWhatsapp: settings.supportWhatsapp,
            contactEmail: settings.contactEmail,
            autoApproveSellers: !!settings.autoApproveSellers,
            autoVerificationDelayMinutes: settings.autoVerificationDelayMinutes ?? 5,
            enableProductModeration: !!settings.enableProductModeration,
            announcementText: settings.announcementText || '',
            updatedAt: new Date(),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error saving settings:', err);
    }
  }

  /**
   * Insert audit log to PostgreSQL
   */
  async insertAuditLog(log: AdminAuditLog): Promise<void> {
    try {
      await db.insert(schema.auditLogs).values({
        id: log.id,
        action: log.action,
        performedBy: log.performedBy,
        targetId: log.targetId,
        targetName: log.targetName,
        details: log.details || '',
      });
    } catch (err) {
      console.error('Cloud SQL: Error inserting audit log:', err);
    }
  }

  /**
   * Upsert seller application
   */
  async upsertApplication(app: SellerApplication): Promise<void> {
    try {
      const parentUser = await db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.id, app.ownerUserId))
        .limit(1);

      if (parentUser.length === 0) {
        return;
      }

      await db
        .insert(schema.sellerApplications)
        .values({
          id: app.id,
          ownerUserId: app.ownerUserId,
          requestedShopName: app.requestedShopName,
          requestedWhatsapp: app.requestedWhatsapp,
          requestedContactPhone: app.requestedContactPhone || null,
          requestedLocation: app.requestedLocation || null,
          requestedDescription: app.requestedDescription || '',
          contactEmail: (app.contactEmail || '').toLowerCase().trim(),
          applicationStatus: app.applicationStatus,
          reviewNotes: app.reviewNotes || null,
          reviewedBy: app.reviewedBy || null,
          reviewedAt: app.reviewedAt ? new Date(app.reviewedAt) : null,
        })
        .onConflictDoUpdate({
          target: schema.sellerApplications.id,
          set: {
            requestedShopName: app.requestedShopName,
            requestedWhatsapp: app.requestedWhatsapp,
            requestedContactPhone: app.requestedContactPhone || null,
            requestedLocation: app.requestedLocation || null,
            requestedDescription: app.requestedDescription || '',
            applicationStatus: app.applicationStatus,
            reviewNotes: app.reviewNotes || null,
            reviewedBy: app.reviewedBy || null,
            reviewedAt: app.reviewedAt ? new Date(app.reviewedAt) : null,
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting application:', err);
    }
  }

  /**
   * Sync a merchant order to PostgreSQL
   */
  async upsertOrder(order: MerchantOrder): Promise<void> {
    try {
      await db
        .insert(schema.merchantOrders)
        .values({
          id: order.id,
          orderCode: order.orderCode,
          sellerId: order.sellerId,
          customerName: order.customerName,
          customerPhone: order.customerPhone || null,
          customerEmail: order.customerEmail || null,
          items: order.items,
          totalAmount: order.totalAmount,
          status: order.status,
          confirmedAt: order.confirmedAt ? new Date(order.confirmedAt) : null,
          createdAt: new Date(order.createdAt),
        })
        .onConflictDoUpdate({
          target: schema.merchantOrders.id,
          set: {
            status: order.status,
            confirmedAt: order.confirmedAt ? new Date(order.confirmedAt) : null,
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting order:', err);
    }
  }

  /**
   * Sync a merchant review to PostgreSQL
   */
  async upsertReview(review: MerchantReview): Promise<void> {
    try {
      await db
        .insert(schema.merchantReviews)
        .values({
          id: review.id,
          sellerId: review.sellerId,
          orderCode: review.orderCode || null,
          customerName: review.customerName,
          customerEmail: review.customerEmail,
          rating: review.rating,
          communicationRating: review.communicationRating ?? 5,
          serviceRating: review.serviceRating ?? 5,
          accuracyRating: review.accuracyRating ?? 5,
          comment: review.comment,
          isVerifiedPurchase: !!review.isVerifiedPurchase,
          verificationStatus: review.verificationStatus || 'unverified',
          sellerReply: review.sellerReply || null,
          sellerRepliedAt: review.sellerRepliedAt ? new Date(review.sellerRepliedAt) : null,
          isReported: !!review.isReported,
          reportReason: review.reportReason || null,
          reportedAt: review.reportedAt ? new Date(review.reportedAt) : null,
          moderationStatus: review.moderationStatus || 'published',
          createdAt: new Date(review.createdAt),
          updatedAt: new Date(review.updatedAt),
        })
        .onConflictDoUpdate({
          target: schema.merchantReviews.id,
          set: {
            rating: review.rating,
            communicationRating: review.communicationRating ?? 5,
            serviceRating: review.serviceRating ?? 5,
            accuracyRating: review.accuracyRating ?? 5,
            comment: review.comment,
            isVerifiedPurchase: !!review.isVerifiedPurchase,
            verificationStatus: review.verificationStatus || 'unverified',
            sellerReply: review.sellerReply || null,
            sellerRepliedAt: review.sellerRepliedAt ? new Date(review.sellerRepliedAt) : null,
            isReported: !!review.isReported,
            reportReason: review.reportReason || null,
            reportedAt: review.reportedAt ? new Date(review.reportedAt) : null,
            moderationStatus: review.moderationStatus || 'published',
            updatedAt: new Date(),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting review:', err);
    }
  }

  /**
   * Delete a review from PostgreSQL
   */
  async deleteReview(reviewId: string): Promise<void> {
    try {
      await db.delete(schema.merchantReviews).where(eq(schema.merchantReviews.id, reviewId));
    } catch (err) {
      console.error('Cloud SQL: Error deleting review:', err);
    }
  }

  /**
   * Delete a user and associated sellers/products/reviews/orders/analytics/applications from PostgreSQL
   */
  async deleteUser(userId: string): Promise<{ deletedImageRefs: string[] }> {
    const deletedImageRefs: string[] = [];
    try {
      const userSellers = await db
        .select()
        .from(schema.sellers)
        .where(eq(schema.sellers.ownerUserId, userId));

      for (const s of userSellers) {
        if (s.logoUrl) deletedImageRefs.push(s.logoUrl);
        const sellerProducts = await db
          .select()
          .from(schema.products)
          .where(eq(schema.products.sellerId, s.id));
        for (const p of sellerProducts) {
          if (p.imageUrl) deletedImageRefs.push(p.imageUrl);
          if (Array.isArray(p.images)) {
            for (const img of p.images) {
              if (typeof img === 'string') deletedImageRefs.push(img);
            }
          }
          await db.delete(schema.analyticsEvents).where(eq(schema.analyticsEvents.productId, p.id));
        }

        await db.delete(schema.analyticsEvents).where(eq(schema.analyticsEvents.sellerId, s.id));
        await db.delete(schema.products).where(eq(schema.products.sellerId, s.id));
        await db.delete(schema.merchantReviews).where(eq(schema.merchantReviews.sellerId, s.id));
        await db.delete(schema.merchantOrders).where(eq(schema.merchantOrders.sellerId, s.id));
      }

      await db.delete(schema.sellers).where(eq(schema.sellers.ownerUserId, userId));
      await db.delete(schema.sellerApplications).where(eq(schema.sellerApplications.ownerUserId, userId));
      await db.delete(schema.users).where(eq(schema.users.id, userId));

      return { deletedImageRefs };
    } catch (err) {
      console.error('Cloud SQL: Error deleting user:', err);
      throw err;
    }
  }

  /**
   * Load data from PostgreSQL to initialize or synchronize in-memory cache
   */
  async loadAll(): Promise<{
    connected: boolean;
    users: (typeof schema.users.$inferSelect)[];
    sellers: (typeof schema.sellers.$inferSelect)[];
    categories: (typeof schema.categories.$inferSelect)[];
    products: (typeof schema.products.$inferSelect)[];
    sellerApplications: (typeof schema.sellerApplications.$inferSelect)[];
    settings: typeof schema.marketplaceSettings.$inferSelect | undefined;
    auditLogs: (typeof schema.auditLogs.$inferSelect)[];
    reviews: (typeof schema.merchantReviews.$inferSelect)[];
    orders: (typeof schema.merchantOrders.$inferSelect)[];
    bannedIdentities: (typeof schema.bannedIdentities.$inferSelect)[];
    deletedAccountBlocks: (typeof schema.deletedAccountBlocks.$inferSelect)[];
    advertisements: (typeof schema.advertisements.$inferSelect)[];
  }> {
    try {
      const [uList, sList, cList, pList, appList, setList, aList, rList, oList, bList, delList, adList] =
        await Promise.all([
          db.select().from(schema.users),
          db.select().from(schema.sellers),
          db.select().from(schema.categories),
          db.select().from(schema.products),
          db.select().from(schema.sellerApplications),
          db.select().from(schema.marketplaceSettings).limit(1),
          db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.timestamp)).limit(100),
          db.select().from(schema.merchantReviews),
          db.select().from(schema.merchantOrders),
          db.select().from(schema.bannedIdentities),
          db.select().from(schema.deletedAccountBlocks),
          db.select().from(schema.advertisements).orderBy(desc(schema.advertisements.createdAt)),
        ]);

      return {
        connected: true,
        users: uList,
        sellers: sList,
        categories: cList,
        products: pList,
        sellerApplications: appList,
        settings: setList[0],
        auditLogs: aList,
        reviews: rList,
        orders: oList,
        bannedIdentities: bList,
        deletedAccountBlocks: delList,
        advertisements: adList,
      };
    } catch (err) {
      console.error('Cloud SQL: Error loading records from PostgreSQL:', err);
      return {
        connected: false,
        users: [],
        sellers: [],
        categories: [],
        products: [],
        sellerApplications: [],
        settings: undefined,
        auditLogs: [],
        reviews: [],
        orders: [],
        bannedIdentities: [],
        deletedAccountBlocks: [],
        advertisements: [],
      };
    }
  }

  /**
   * Save an uploaded product image permanently into PostgreSQL
   */
  async saveUploadedImage(image: {
    id: string;
    sellerId: string;
    filename: string;
    mimeType: string;
    size: number;
    data: string;
  }): Promise<void> {
    try {
      await db
        .insert(schema.productUploadedImages)
        .values({
          id: image.id,
          sellerId: image.sellerId,
          filename: image.filename,
          mimeType: image.mimeType,
          size: image.size,
          data: image.data,
        })
        .onConflictDoUpdate({
          target: schema.productUploadedImages.id,
          set: {
            mimeType: image.mimeType,
            size: image.size,
            data: image.data,
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error saving uploaded image:', err);
      throw err;
    }
  }

  /**
   * Retrieve an uploaded product image from PostgreSQL
   */
  async getUploadedImage(id: string): Promise<{
    id: string;
    sellerId: string;
    filename: string;
    mimeType: string;
    size: number;
    data: string;
    createdAt: Date;
  } | null> {
    try {
      const records = await db
        .select()
        .from(schema.productUploadedImages)
        .where(eq(schema.productUploadedImages.id, id))
        .limit(1);
      return records[0] || null;
    } catch (err) {
      console.error('Cloud SQL: Error fetching uploaded image:', err);
      return null;
    }
  }

  /**
   * Delete an uploaded image from PostgreSQL
   */
  async deleteUploadedImage(id: string, sellerId?: string): Promise<boolean> {
    try {
      const condition = sellerId
        ? and(eq(schema.productUploadedImages.id, id), eq(schema.productUploadedImages.sellerId, sellerId))
        : eq(schema.productUploadedImages.id, id);

      await db.delete(schema.productUploadedImages).where(condition);
      return true;
    } catch (err) {
      console.error('Cloud SQL: Error deleting uploaded image:', err);
      return false;
    }
  }

  /**
   * Record an analytics event in PostgreSQL
   */
  async recordAnalyticsEvent(event: {
    id: string;
    eventType: string;
    sellerId: string;
    productId?: string;
    productName?: string;
    visitorId?: string;
  }): Promise<void> {
    try {
      await db.insert(schema.analyticsEvents).values({
        id: event.id,
        eventType: event.eventType,
        sellerId: event.sellerId,
        productId: event.productId || null,
        productName: event.productName || null,
        visitorId: event.visitorId || null,
      });
    } catch (err) {
      console.error('Cloud SQL: Error recording analytics event:', err);
    }
  }

  /**
   * Save a marketplace report in PostgreSQL
   */
  async createReport(report: {
    id: string;
    reportType: string;
    targetId: string;
    targetName: string;
    sellerId?: string;
    reporterName: string;
    reporterEmail: string;
    reason: string;
    details: string;
    status: string;
    adminNotes?: string;
  }): Promise<void> {
    try {
      await db.insert(schema.marketplaceReports).values({
        id: report.id,
        reportType: report.reportType,
        targetId: report.targetId,
        targetName: report.targetName,
        sellerId: report.sellerId || null,
        reporterName: report.reporterName,
        reporterEmail: report.reporterEmail,
        reason: report.reason,
        details: report.details || '',
        status: report.status || 'pending',
        adminNotes: report.adminNotes || null,
      });
    } catch (err) {
      console.error('Cloud SQL: Error creating report:', err);
      throw err;
    }
  }

  /**
   * Fetch all marketplace reports from PostgreSQL
   */
  async getReports(status?: string): Promise<any[]> {
    try {
      if (status && status !== 'all') {
        return await db
          .select()
          .from(schema.marketplaceReports)
          .where(eq(schema.marketplaceReports.status, status))
          .orderBy(desc(schema.marketplaceReports.createdAt));
      }
      return await db
        .select()
        .from(schema.marketplaceReports)
        .orderBy(desc(schema.marketplaceReports.createdAt));
    } catch (err) {
      console.error('Cloud SQL: Error fetching reports:', err);
      return [];
    }
  }

  /**
   * Update report status in PostgreSQL
   */
  async updateReportStatus(id: string, status: string, adminNotes?: string): Promise<void> {
    try {
      await db
        .update(schema.marketplaceReports)
        .set({
          status,
          adminNotes: adminNotes || null,
          updatedAt: new Date(),
        })
        .where(eq(schema.marketplaceReports.id, id));
    } catch (err) {
      console.error('Cloud SQL: Error updating report status:', err);
      throw err;
    }
  }

  /**
   * Persist a permanently banned identity into Cloud SQL
   */
  async upsertBannedIdentity(banned: BannedIdentity): Promise<void> {
    try {
      await db
        .insert(schema.bannedIdentities)
        .values({
          id: banned.id,
          email: banned.email.toLowerCase().trim(),
          googleId: banned.googleId || null,
          originalUserId: banned.originalUserId || null,
          originalShopName: banned.originalShopName || null,
          reason: banned.reason || 'Violation of marketplace policies',
          bannedBy: banned.bannedBy || 'Marketplace Administrator',
          bannedAt: banned.bannedAt ? new Date(banned.bannedAt) : new Date(),
        })
        .onConflictDoUpdate({
          target: schema.bannedIdentities.email,
          set: {
            googleId: banned.googleId || null,
            originalUserId: banned.originalUserId || null,
            originalShopName: banned.originalShopName || null,
            reason: banned.reason || 'Violation of marketplace policies',
            bannedBy: banned.bannedBy || 'Marketplace Administrator',
            bannedAt: banned.bannedAt ? new Date(banned.bannedAt) : new Date(),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting banned identity:', err);
    }
  }

  /**
   * Remove a banned identity (e.g., if administrator unbans an account)
   */
  async deleteBannedIdentity(emailOrId: string): Promise<void> {
    try {
      await db
        .delete(schema.bannedIdentities)
        .where(eq(schema.bannedIdentities.email, emailOrId.toLowerCase().trim()));
      await db
        .delete(schema.bannedIdentities)
        .where(eq(schema.bannedIdentities.id, emailOrId));
    } catch (err) {
      console.error('Cloud SQL: Error deleting banned identity:', err);
    }
  }

  /**
   * Record permanently deleted account block so it cannot log back in
   */
  async upsertDeletedAccountBlock(block: {
    id: string;
    email: string;
    googleId?: string;
    deletedBy: string;
    deletedAt: string;
  }): Promise<void> {
    try {
      await db
        .insert(schema.deletedAccountBlocks)
        .values({
          id: block.id,
          email: block.email.toLowerCase().trim(),
          googleId: block.googleId || null,
          deletedBy: block.deletedBy,
          deletedAt: new Date(block.deletedAt),
        })
        .onConflictDoUpdate({
          target: schema.deletedAccountBlocks.email,
          set: {
            googleId: block.googleId || null,
            deletedBy: block.deletedBy,
            deletedAt: new Date(block.deletedAt),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting deleted account block:', err);
    }
  }

  /**
   * Record a website page visit (avoiding rapid duplicate burst within 60 seconds on same sessionId + path)
   */
  async recordSiteVisit(visit: {
    id: string;
    visitorId: string;
    sessionId: string;
    path: string;
  }): Promise<boolean> {
    try {
      const sixtySecondsAgo = new Date(Date.now() - 60 * 1000);
      const recent = await db
        .select({ id: schema.siteVisits.id })
        .from(schema.siteVisits)
        .where(
          and(
            eq(schema.siteVisits.sessionId, visit.sessionId),
            eq(schema.siteVisits.path, visit.path),
            gte(schema.siteVisits.createdAt, sixtySecondsAgo)
          )
        )
        .limit(1);

      if (recent.length > 0) {
        return false;
      }

      await db.insert(schema.siteVisits).values({
        id: visit.id,
        visitorId: visit.visitorId,
        sessionId: visit.sessionId,
        path: visit.path,
      });
      return true;
    } catch (err) {
      console.error('Cloud SQL: Error recording site visit:', err);
      return false;
    }
  }

  /**
   * Query website visitor metrics for a given start date (null = All time)
   */
  async getSiteVisitMetrics(since?: Date | null): Promise<{
    uniqueVisitors: number;
    totalVisits: number;
    trackingStartedAt: string | null;
  }> {
    try {
      const earliestRows = await db
        .select({ createdAt: schema.siteVisits.createdAt })
        .from(schema.siteVisits)
        .orderBy(asc(schema.siteVisits.createdAt))
        .limit(1);

      const trackingStartedAt = earliestRows[0]?.createdAt
        ? earliestRows[0].createdAt.toISOString()
        : null;

      const countRows = since
        ? await db
            .select({
              uniqueVisitors: sql<number>`count(distinct ${schema.siteVisits.visitorId})::int`,
              totalVisits: sql<number>`count(*)::int`,
            })
            .from(schema.siteVisits)
            .where(gte(schema.siteVisits.createdAt, since))
        : await db
            .select({
              uniqueVisitors: sql<number>`count(distinct ${schema.siteVisits.visitorId})::int`,
              totalVisits: sql<number>`count(*)::int`,
            })
            .from(schema.siteVisits);

      return {
        uniqueVisitors: countRows[0]?.uniqueVisitors ?? 0,
        totalVisits: countRows[0]?.totalVisits ?? 0,
        trackingStartedAt,
      };
    } catch (err) {
      console.error('Cloud SQL: Error fetching site visit metrics:', err);
      return {
        uniqueVisitors: 0,
        totalVisits: 0,
        trackingStartedAt: null,
      };
    }
  }

  /**
   * Query real marketplace engagement totals, time-series buckets, and per-vendor engagement from PostgreSQL
   */
  async getAdminActivityMetrics(
    since: Date | null,
    range: AnalyticsDateRange
  ): Promise<{
    totalProductViews: number;
    totalStoreVisits: number;
    totalWhatsappClicks: number;
    activitySeries: AdminActivityPoint[];
    sellerStats: Record<string, { storeVisits: number; productViews: number; whatsappClicks: number }>;
    trackingStartedAt: string | null;
  }> {
    try {
      const [visitsRows, eventRows] = await Promise.all([
        since
          ? db
              .select({ createdAt: schema.siteVisits.createdAt })
              .from(schema.siteVisits)
              .where(gte(schema.siteVisits.createdAt, since))
          : db.select({ createdAt: schema.siteVisits.createdAt }).from(schema.siteVisits),
        since
          ? db
              .select({
                eventType: schema.analyticsEvents.eventType,
                sellerId: schema.analyticsEvents.sellerId,
                createdAt: schema.analyticsEvents.createdAt,
              })
              .from(schema.analyticsEvents)
              .where(gte(schema.analyticsEvents.createdAt, since))
          : db
              .select({
                eventType: schema.analyticsEvents.eventType,
                sellerId: schema.analyticsEvents.sellerId,
                createdAt: schema.analyticsEvents.createdAt,
              })
              .from(schema.analyticsEvents),
      ]);

      // Earliest tracked timestamp across both site_visits and analytics_events
      const [earliestVisit, earliestEvent] = await Promise.all([
        db
          .select({ createdAt: schema.siteVisits.createdAt })
          .from(schema.siteVisits)
          .orderBy(asc(schema.siteVisits.createdAt))
          .limit(1),
        db
          .select({ createdAt: schema.analyticsEvents.createdAt })
          .from(schema.analyticsEvents)
          .orderBy(asc(schema.analyticsEvents.createdAt))
          .limit(1),
      ]);

      const candidateDates: number[] = [];
      if (earliestVisit[0]?.createdAt) candidateDates.push(earliestVisit[0].createdAt.getTime());
      if (earliestEvent[0]?.createdAt) candidateDates.push(earliestEvent[0].createdAt.getTime());
      const trackingStartedAt =
        candidateDates.length > 0 ? new Date(Math.min(...candidateDates)).toISOString() : null;

      let totalProductViews = 0;
      let totalStoreVisits = 0;
      let totalWhatsappClicks = 0;
      const sellerStats: Record<string, { storeVisits: number; productViews: number; whatsappClicks: number }> = {};

      for (const ev of eventRows) {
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

      if (visitsRows.length === 0 && eventRows.length === 0) {
        return {
          totalProductViews,
          totalStoreVisits,
          totalWhatsappClicks,
          activitySeries: [],
          sellerStats,
          trackingStartedAt,
        };
      }

      const toBucketKey = (dt: Date): { key: string; label: string } => {
        if (range === 'today') {
          const hr = dt.getHours();
          const pad = String(hr).padStart(2, '0');
          return { key: `${dt.toISOString().slice(0, 10)}T${pad}`, label: `${pad}:00` };
        }
        const key = dt.toISOString().slice(0, 10);
        const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return { key, label };
      };

      const bucketMap = new Map<string, AdminActivityPoint>();

      // Seed contiguous timeline buckets ONLY for explicit rolling ranges ('today', '7d', '30d') when data exists
      if (range === 'today') {
        const now = new Date();
        const currentHour = now.getHours();
        const dateStr = now.toISOString().slice(0, 10);
        for (let h = 0; h <= currentHour; h++) {
          const pad = String(h).padStart(2, '0');
          const key = `${dateStr}T${pad}`;
          bucketMap.set(key, {
            dateKey: key,
            label: `${pad}:00`,
            websiteVisits: 0,
            productViews: 0,
            storeVisits: 0,
            whatsappClicks: 0,
          });
        }
      } else if (range === '7d' || range === '30d') {
        const days = range === '7d' ? 7 : 30;
        const now = new Date();
        for (let i = days - 1; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          const { key, label } = toBucketKey(d);
          if (!bucketMap.has(key)) {
            bucketMap.set(key, {
              dateKey: key,
              label,
              websiteVisits: 0,
              productViews: 0,
              storeVisits: 0,
              whatsappClicks: 0,
            });
          }
        }
      }

      for (const v of visitsRows) {
        const { key, label } = toBucketKey(v.createdAt);
        let bucket = bucketMap.get(key);
        if (!bucket) {
          bucket = {
            dateKey: key,
            label,
            websiteVisits: 0,
            productViews: 0,
            storeVisits: 0,
            whatsappClicks: 0,
          };
          bucketMap.set(key, bucket);
        }
        bucket.websiteVisits++;
      }

      for (const ev of eventRows) {
        const { key, label } = toBucketKey(ev.createdAt);
        let bucket = bucketMap.get(key);
        if (!bucket) {
          bucket = {
            dateKey: key,
            label,
            websiteVisits: 0,
            productViews: 0,
            storeVisits: 0,
            whatsappClicks: 0,
          };
          bucketMap.set(key, bucket);
        }
        if (ev.eventType === 'product_view') bucket.productViews++;
        else if (ev.eventType === 'store_visit') bucket.storeVisits++;
        else if (ev.eventType === 'whatsapp_click') bucket.whatsappClicks++;
      }

      const activitySeries = Array.from(bucketMap.values()).sort((a, b) =>
        a.dateKey.localeCompare(b.dateKey)
      );

      return {
        totalProductViews,
        totalStoreVisits,
        totalWhatsappClicks,
        activitySeries,
        sellerStats,
        trackingStartedAt,
      };
    } catch (err) {
      console.error('Cloud SQL: Error fetching admin activity metrics:', err);
      return {
        totalProductViews: 0,
        totalStoreVisits: 0,
        totalWhatsappClicks: 0,
        activitySeries: [],
        sellerStats: {},
        trackingStartedAt: null,
      };
    }
  }

  /**
   * Fetch all advertisements directly from PostgreSQL
   */
  async getAllAdvertisements(): Promise<(typeof schema.advertisements.$inferSelect)[]> {
    try {
      return await db
        .select()
        .from(schema.advertisements)
        .orderBy(desc(schema.advertisements.createdAt));
    } catch (err) {
      console.error('Cloud SQL: Error fetching advertisements:', err);
      return [];
    }
  }

  /**
   * Upsert advertisement into PostgreSQL
   */
  async upsertAdvertisement(ad: Advertisement): Promise<void> {
    try {
      await db
        .insert(schema.advertisements)
        .values({
          id: ad.id,
          title: ad.title,
          description: ad.description || '',
          advertiserName: ad.advertiserName,
          imageUrl: ad.imageUrl,
          destinationUrl: ad.destinationUrl,
          placement: ad.placement,
          status: ad.status,
          startDate: new Date(ad.startDate),
          endDate: new Date(ad.endDate),
          createdBy: ad.createdBy || 'antonioelyudo@gmail.com',
          createdAt: new Date(ad.createdAt),
          updatedAt: new Date(ad.updatedAt),
        })
        .onConflictDoUpdate({
          target: schema.advertisements.id,
          set: {
            title: ad.title,
            description: ad.description || '',
            advertiserName: ad.advertiserName,
            imageUrl: ad.imageUrl,
            destinationUrl: ad.destinationUrl,
            placement: ad.placement,
            status: ad.status,
            startDate: new Date(ad.startDate),
            endDate: new Date(ad.endDate),
            updatedAt: new Date(ad.updatedAt),
          },
        });
    } catch (err) {
      console.error('Cloud SQL: Error upserting advertisement:', err);
      throw err;
    }
  }

  /**
   * Permanently delete an advertisement from PostgreSQL
   */
  async deleteAdvertisement(adId: string): Promise<boolean> {
    try {
      const removed = await db
        .delete(schema.advertisements)
        .where(eq(schema.advertisements.id, adId))
        .returning({ id: schema.advertisements.id });
      return removed.length > 0;
    } catch (err) {
      console.error('Cloud SQL: Error deleting advertisement:', err);
      throw err;
    }
  }
}

export const cloudSqlRepo = new CloudSqlRepository();
