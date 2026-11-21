import { pgTable, text, integer, boolean, timestamp, doublePrecision, json } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table (keyed directly by Firebase uid string or generated id)
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('customer'),
  isOwner: boolean('is_owner').notNull().default(false),
  avatarUrl: text('avatar_url'),
  googleId: text('google_id'),
  authProvider: text('auth_provider').notNull().default('google'),
  onboardingComplete: boolean('onboarding_complete').notNull().default(false),
  emailVerified: boolean('email_verified').notNull().default(true),
  isBanned: boolean('is_banned').notNull().default(false),
  bannedAt: timestamp('banned_at'),
  banReason: text('ban_reason'),
  bannedBy: text('banned_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Sellers table
export const sellers = pgTable('sellers', {
  id: text('id').primaryKey(),
  ownerUserId: text('owner_user_id').notNull().references(() => users.id),
  shopName: text('shop_name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  logoUrl: text('logo_url'),
  contactPhone: text('contact_phone'),
  whatsappNumber: text('whatsapp_number').notNull(),
  location: text('location'),
  country: text('country').default('Nigeria'),
  state: text('state'),
  city: text('city'),
  lga: text('lga'),
  pickupAddress: text('pickup_address'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  contactEmail: text('contact_email').notNull(),
  approvalStatus: text('approval_status').notNull().default('pending'),
  statusNotes: text('status_notes'),
  emailVerified: boolean('email_verified').notNull().default(true),
  autoVerificationScheduledFor: timestamp('auto_verification_scheduled_for'),
  verifiedAt: timestamp('verified_at'),
  verificationMethod: text('verification_method'),
  averageRating: doublePrecision('average_rating').default(0),
  totalReviews: integer('total_reviews').default(0),
  announcement: text('announcement').default(''),
  isFeaturedStore: boolean('is_featured_store').notNull().default(false),
  viewsCount: integer('views_count').notNull().default(0),
  whatsappClicksCount: integer('whatsapp_clicks_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Categories table
export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  isActive: boolean('is_active').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Products table
export const products = pgTable('products', {
  id: text('id').primaryKey(),
  sellerId: text('seller_id').notNull().references(() => sellers.id),
  categoryId: text('category_id').notNull().references(() => categories.id),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  description: text('description').notNull().default(''),
  price: integer('price').notNull(),
  previousPrice: integer('previous_price'),
  stockQuantity: integer('stock_quantity').notNull().default(0),
  availabilityStatus: text('availability_status').notNull().default('in_stock'),
  moderationStatus: text('moderation_status').notNull().default('approved'),
  isFeatured: boolean('is_featured').notNull().default(false),
  imageUrl: text('image_url').notNull(),
  images: json('images').$type<string[]>().default([]),
  country: text('country').default('Nigeria'),
  state: text('state'),
  city: text('city'),
  lga: text('lga'),
  pickupLocation: text('pickup_location'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  viewsCount: integer('views_count').notNull().default(0),
  whatsappClicksCount: integer('whatsapp_clicks_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Seller Applications table
export const sellerApplications = pgTable('seller_applications', {
  id: text('id').primaryKey(),
  ownerUserId: text('owner_user_id').notNull().references(() => users.id),
  requestedShopName: text('requested_shop_name').notNull(),
  requestedWhatsapp: text('requested_whatsapp').notNull(),
  requestedContactPhone: text('requested_contact_phone'),
  requestedLocation: text('requested_location'),
  requestedDescription: text('requested_description').notNull().default(''),
  contactEmail: text('contact_email').notNull(),
  applicationStatus: text('application_status').notNull().default('pending'),
  reviewNotes: text('review_notes'),
  reviewedBy: text('reviewed_by'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Admin Audit Logs table
export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  action: text('action').notNull(),
  performedBy: text('performed_by').notNull(),
  targetId: text('target_id'),
  targetName: text('target_name'),
  details: text('details').notNull().default(''),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

// Marketplace Settings table
export const marketplaceSettings = pgTable('marketplace_settings', {
  id: text('id').primaryKey().default('default'),
  marketplaceName: text('marketplace_name').notNull().default('AfriMarket Multi-Vendor'),
  currencyCode: text('currency_code').notNull().default('NGN'),
  currencySymbol: text('currency_symbol').notNull().default('₦'),
  supportWhatsapp: text('support_whatsapp').notNull().default('2348000000000'),
  contactEmail: text('contact_email').notNull().default('support@afrimarket.com'),
  autoApproveSellers: boolean('auto_approve_sellers').notNull().default(false),
  autoVerificationDelayMinutes: integer('auto_verification_delay_minutes').notNull().default(5),
  enableProductModeration: boolean('enable_product_moderation').notNull().default(false),
  announcementText: text('announcement_text').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Merchant Customer Orders table (Recorded on WhatsApp checkout)
export const merchantOrders = pgTable('merchant_orders', {
  id: text('id').primaryKey(),
  orderCode: text('order_code').notNull().unique(),
  sellerId: text('seller_id').notNull().references(() => sellers.id),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  customerEmail: text('customer_email'),
  items: json('items').$type<Array<{ productId: string; name: string; price: number; quantity: number }>>().notNull(),
  totalAmount: integer('total_amount').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'completed' | 'cancelled'
  confirmedAt: timestamp('confirmed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Merchant Reviews table
export const merchantReviews = pgTable('merchant_reviews', {
  id: text('id').primaryKey(),
  sellerId: text('seller_id').notNull().references(() => sellers.id),
  orderCode: text('order_code'),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  rating: integer('rating').notNull(), // 1 to 5
  communicationRating: integer('communication_rating').default(5),
  serviceRating: integer('service_rating').default(5),
  accuracyRating: integer('accuracy_rating').default(5),
  comment: text('comment').notNull(),
  isVerifiedPurchase: boolean('is_verified_purchase').notNull().default(false),
  verificationStatus: text('verification_status').notNull().default('unverified'), // 'verified' | 'unverified' | 'pending_merchant_confirmation'
  sellerReply: text('seller_reply'),
  sellerRepliedAt: timestamp('seller_replied_at'),
  isReported: boolean('is_reported').notNull().default(false),
  reportReason: text('report_reason'),
  reportedAt: timestamp('reported_at'),
  moderationStatus: text('moderation_status').notNull().default('published'), // 'published' | 'reported' | 'removed' | 'hidden'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Uploaded Product Images (permanent shared database storage)
export const productUploadedImages = pgTable('product_uploaded_images', {
  id: text('id').primaryKey(), // stores the filename, e.g. "prod_1793790662502_666831_91848cdc.jpg"
  sellerId: text('seller_id').notNull(),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull().default('image/jpeg'),
  size: integer('size').notNull().default(0),
  data: text('data').notNull(), // base64 encoded image data
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Marketplace Reports table
export const marketplaceReports = pgTable('marketplace_reports', {
  id: text('id').primaryKey(),
  reportType: text('report_type').notNull(), // 'product' | 'merchant'
  targetId: text('target_id').notNull(),
  targetName: text('target_name').notNull(),
  sellerId: text('seller_id'),
  reporterName: text('reporter_name').notNull(),
  reporterEmail: text('reporter_email').notNull(),
  reason: text('reason').notNull(),
  details: text('details').notNull().default(''),
  status: text('status').notNull().default('pending'), // 'pending' | 'resolved' | 'dismissed'
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Analytics Events table
export const analyticsEvents = pgTable('analytics_events', {
  id: text('id').primaryKey(),
  eventType: text('event_type').notNull(), // 'product_view' | 'store_visit' | 'whatsapp_click'
  sellerId: text('seller_id').notNull(),
  productId: text('product_id'),
  productName: text('product_name'),
  visitorId: text('visitor_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Permanent Banned Identities table (Enforces permanent ban across Google sign-in and registrations)
export const bannedIdentities = pgTable('banned_identities', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  googleId: text('google_id'),
  originalUserId: text('original_user_id'),
  originalShopName: text('original_shop_name'),
  reason: text('reason').notNull().default('Violation of marketplace policies'),
  bannedBy: text('banned_by').notNull().default('Marketplace Administrator'),
  bannedAt: timestamp('banned_at').defaultNow().notNull(),
});

// Deleted Account Blocks table (Prevents permanently deleted accounts from signing back in)
export const deletedAccountBlocks = pgTable('deleted_account_blocks', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  googleId: text('google_id'),
  deletedBy: text('deleted_by').notNull().default('Marketplace Administrator'),
  deletedAt: timestamp('deleted_at').defaultNow().notNull(),
});

// Website Visitor Tracking table (Tracks unique visitors and page visits across marketplace)
export const siteVisits = pgTable('site_visits', {
  id: text('id').primaryKey(),
  visitorId: text('visitor_id').notNull(),
  sessionId: text('session_id').notNull(),
  path: text('path').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Marketplace Advertisements table
export const advertisements = pgTable('advertisements', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  advertiserName: text('advertiser_name').notNull(),
  imageUrl: text('image_url').notNull(),
  destinationUrl: text('destination_url').notNull(),
  placement: text('placement').notNull().default('homepage_banner'),
  status: text('status').notNull().default('published'), // 'published' | 'paused'
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  createdBy: text('created_by').notNull().default('antonioelyudo@gmail.com'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// AI Customer Support Conversations table (scoped by hashed guest session token or vendor user ID)
export const supportConversations = pgTable('support_conversations', {
  id: text('id').primaryKey(),
  ownerKey: text('owner_key').notNull(), // 'vendor:<userId>' or 'guest:<sha256>'
  userType: text('user_type').notNull().default('guest_customer'), // 'guest_customer' | 'authenticated_vendor'
  vendorUserId: text('vendor_user_id'),
  messages: json('messages').$type<
    Array<{
      id: string;
      role: 'user' | 'assistant';
      content: string;
      timestamp: string;
      intent?: string;
    }>
  >().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// AI Customer Support Complaints table (accessible only by reference token / owning vendor / admin)
export const supportComplaints = pgTable('support_complaints', {
  id: text('id').primaryKey(),
  referenceNumber: text('reference_number').notNull().unique(),
  userType: text('user_type').notNull(), // 'guest_customer' | 'authenticated_vendor'
  vendorUserId: text('vendor_user_id'),
  vendorShopName: text('vendor_shop_name'),
  reporterName: text('reporter_name'),
  contactEmail: text('contact_email'),
  category: text('category').notNull(),
  description: text('description').notNull(),
  productReference: text('product_reference'),
  vendorReference: text('vendor_reference'),
  attachmentUrls: json('attachment_urls').$type<
    Array<{ url: string; name: string; mimeType: string; size: number }>
  >().notNull().default([]),
  conversationId: text('conversation_id'),
  conversationSummary: text('conversation_summary'),
  status: text('status').notNull().default('received'),
  emailDeliveryStatus: text('email_delivery_status').notNull().default('pending'), // 'pending' | 'delivered' | 'failed'
  emailError: text('email_error'),
  emailRetryCount: integer('email_retry_count').notNull().default(0),
  lastEmailAttemptAt: timestamp('last_email_attempt_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relationships
export const usersRelations = relations(users, ({ many, one }) => ({
  seller: one(sellers, {
    fields: [users.id],
    references: [sellers.ownerUserId],
  }),
  applications: many(sellerApplications),
}));

export const sellersRelations = relations(sellers, ({ one, many }) => ({
  owner: one(users, {
    fields: [sellers.ownerUserId],
    references: [users.id],
  }),
  products: many(products),
  reviews: many(merchantReviews),
  orders: many(merchantOrders),
}));

export const productsRelations = relations(products, ({ one }) => ({
  seller: one(sellers, {
    fields: [products.sellerId],
    references: [sellers.id],
  }),
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const merchantReviewsRelations = relations(merchantReviews, ({ one }) => ({
  seller: one(sellers, {
    fields: [merchantReviews.sellerId],
    references: [sellers.id],
  }),
}));

export const merchantOrdersRelations = relations(merchantOrders, ({ one }) => ({
  seller: one(sellers, {
    fields: [merchantOrders.sellerId],
    references: [sellers.id],
  }),
}));
