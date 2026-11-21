export type UserRole = 'customer' | 'seller' | 'admin';

export type SellerApprovalStatus = 'pending' | 'approved' | 'rejected' | 'corrections_requested' | 'suspended' | 'banned';
export type ProductAvailability = 'in_stock' | 'limited_stock' | 'out_of_stock' | 'preorder';
export type ModerationStatus = 'approved' | 'pending' | 'rejected' | 'archived';

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  isOwner?: boolean;
  avatarUrl?: string;
  googleId?: string;
  authProvider?: 'google' | 'unverified_email' | 'legacy_unverified';
  onboardingComplete?: boolean;
  emailVerified?: boolean;
  emailVerifiedAt?: string;
  isBanned?: boolean;
  bannedAt?: string;
  banReason?: string;
  bannedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BannedIdentity {
  id: string;
  email: string;
  googleId?: string;
  originalUserId?: string;
  originalShopName?: string;
  reason: string;
  bannedBy: string;
  bannedAt: string;
}

export interface Seller {
  id: string;
  ownerUserId: string;
  shopName: string;
  slug: string;
  description: string;
  logoUrl?: string;
  contactPhone?: string;
  whatsappNumber: string; // Normalized international digits, e.g. 2348031234567
  location?: string; // e.g. Ikeja, Lagos; Abuja; Port Harcourt
  country?: string; // e.g. Nigeria
  state?: string; // e.g. Lagos, Rivers, FCT
  city?: string; // e.g. Ikeja, Port Harcourt, Abuja
  lga?: string; // Local Government Area
  pickupAddress?: string; // Street/Store address
  latitude?: number | null;
  longitude?: number | null;
  contactEmail: string;
  approvalStatus: SellerApprovalStatus;
  statusNotes?: string; // Reason or feedback from Owner Admin or auto-verification notice
  emailVerified?: boolean;
  emailVerifiedAt?: string;
  verificationStartedAt?: string;
  autoVerificationScheduledFor?: string;
  verifiedAt?: string;
  verificationMethod?: 'automatic' | 'manual_owner';
  productCount?: number;
  averageRating?: number;
  totalReviews?: number;
  distanceKm?: number | null;
  announcement?: string;
  isFeaturedStore?: boolean;
  viewsCount?: number;
  whatsappClicksCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface MerchantReview {
  id: string;
  sellerId: string;
  orderCode?: string;
  customerName: string;
  customerEmail: string;
  rating: number; // 1 to 5
  communicationRating?: number; // 1 to 5
  serviceRating?: number; // 1 to 5
  accuracyRating?: number; // 1 to 5
  comment: string;
  isVerifiedPurchase: boolean;
  verificationStatus: 'verified' | 'unverified' | 'pending_merchant_confirmation';
  sellerReply?: string;
  sellerRepliedAt?: string;
  sellerResponse?: string;
  sellerResponseAt?: string;
  isReported?: boolean;
  reportReason?: string;
  reportedAt?: string;
  isHidden?: boolean;
  moderationStatus: 'published' | 'reported' | 'removed' | 'hidden';
  createdAt: string;
  updatedAt: string;
}

export interface MerchantOrder {
  id: string;
  orderCode: string;
  sellerId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
  }>;
  totalAmount: number;
  status: 'pending' | 'completed' | 'cancelled' | 'pending_delivery' | 'completed_delivered';
  confirmedAt?: string;
  createdAt: string;
}

export interface MerchantRatingStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution?: Record<number, number>;
  ratingBreakdown?: Record<number, number>;
  aspectAverages?: {
    communication?: number;
    service?: number;
    accuracy?: number;
  };
  averageCommunication?: number;
  averageService?: number;
  averageAccuracy?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  displayOrder: number;
  imageUrl?: string;
  icon?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  sellerId: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  price: number; // In NGN
  previousPrice?: number | null;
  stockQuantity: number;
  availabilityStatus: ProductAvailability;
  moderationStatus: ModerationStatus;
  isFeatured: boolean;
  imageUrl: string;
  images?: string[];
  country?: string;
  state?: string;
  city?: string;
  lga?: string;
  pickupLocation?: string;
  latitude?: number | null;
  longitude?: number | null;
  viewsCount?: number;
  whatsappClicksCount?: number;
  seller?: Seller;
  category?: Category;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CartProductDetail extends CartItem {
  product: Product;
  lineTotal: number;
  hasPriceChanged?: boolean;
  hasStockIssue?: boolean;
  error?: string;
}

export interface SellerGroupedCart {
  seller: Seller;
  items: CartProductDetail[];
  subtotal: number;
  itemCount: number;
  whatsappUrl: string;
  whatsappMessage: string;
  isValidWhatsapp: boolean;
}

export interface ValidateCartResponse {
  isValid: boolean;
  sellerGroups: SellerGroupedCart[];
  totalAmount: number;
  totalItems: number;
  warnings: string[];
}

export interface SellerApplication {
  id: string;
  ownerUserId: string;
  requestedShopName: string;
  requestedWhatsapp: string;
  requestedContactPhone?: string;
  requestedLocation?: string;
  requestedDescription: string;
  contactEmail: string;
  applicationStatus: SellerApprovalStatus;
  reviewNotes?: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  performedBy: string;
  targetId?: string;
  targetName?: string;
  details: string;
  timestamp: string;
}

export interface SmtpConfig {
  host?: string;
  port?: number;
  user?: string;
  pass?: string;
  secure?: boolean;
  fromEmail?: string;
}

export interface MarketplaceSettings {
  marketplaceName: string;
  currencyCode: string;
  currencySymbol: string;
  supportWhatsapp: string;
  contactEmail: string;
  autoApproveSellers: boolean;
  autoVerificationDelayMinutes: number; // Configurable delay for automatic seller verification (5 - 10 mins)
  enableProductModeration: boolean;
  announcementText?: string;
  smtpConfig?: SmtpConfig;
}

export interface MarketplaceStats {
  totalSellers: number;
  pendingSellers: number;
  approvedSellers: number;
  suspendedSellers: number;
  totalUsers: number;
  verifiedEmailsCount: number;
  totalProducts: number;
  activeProducts: number;
  outOfStockProducts: number;
  totalCategories: number;
}

export interface AuthResponse {
  user: User;
  seller?: Seller | null;
  token: string;
  message?: string;
  isNewUser?: boolean;
  onboardingComplete?: boolean;
}

export interface CustomerLocation {
  country: string;
  state?: string;
  city?: string;
  lga?: string;
  latitude?: number | null;
  longitude?: number | null;
  formattedLocation?: string;
  method?: 'auto' | 'manual';
  updatedAt?: string;
}

export interface LocationFilterState {
  state?: string;
  city?: string;
  lga?: string;
  radiusKm?: number;
}

export type ReportType = 'product' | 'merchant';
export type ReportReason =
  | 'counterfeit'
  | 'misleading'
  | 'inappropriate'
  | 'fraud'
  | 'poor_service'
  | 'prohibited_item'
  | 'other';
export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export interface MarketplaceReport {
  id: string;
  reportType: ReportType;
  targetId: string;
  targetName: string;
  sellerId?: string;
  reporterName: string;
  reporterEmail: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoreAnalyticsSummary {
  productViews: number;
  storeVisits: number;
  whatsappClicks: number;
  topProducts: Array<{
    id: string;
    name: string;
    views: number;
    whatsappClicks: number;
    price: number;
    imageUrl: string;
  }>;
  recentEvents: Array<{
    id: string;
    eventType: 'product_view' | 'store_visit' | 'whatsapp_click';
    productName?: string;
    createdAt: string;
  }>;
}

export type AnalyticsDateRange = 'today' | '7d' | '30d' | 'all';

export interface AdminActivityPoint {
  label: string;
  dateKey: string;
  websiteVisits: number;
  productViews: number;
  storeVisits: number;
  whatsappClicks: number;
}

export interface EngagedVendorStat {
  sellerId: string;
  shopName: string;
  slug: string;
  location: string;
  approvalStatus: string;
  productsCount: number;
  storeVisits: number;
  productViews: number;
  whatsappClicks: number;
  totalEngagement: number;
}

export interface AdminAnalyticsSummary {
  range: AnalyticsDateRange;
  totalVendors: number;
  vendorsInRange: number;
  totalProducts: number;
  productsInRange: number;
  uniqueVisitors: number;
  totalVisits: number;
  totalProductViews: number;
  totalStoreVisits: number;
  totalWhatsappClicks: number;
  totalEngagement: number;
  activitySeries: AdminActivityPoint[];
  mostEngagedVendors: EngagedVendorStat[];
  trackingStartedAt: string | null;
  historicalDataAvailable: boolean;
  historicalNote: string;
}

export type AdvertisementPlacement =
  | 'homepage_banner'
  | 'homepage_feed'
  | 'products_catalog'
  | 'all_pages';

export type AdvertisementLifecycleStatus = 'active' | 'scheduled' | 'paused' | 'expired';

export interface Advertisement {
  id: string;
  title: string;
  description: string;
  advertiserName: string;
  imageUrl: string;
  destinationUrl: string;
  placement: AdvertisementPlacement;
  status: 'published' | 'paused';
  computedStatus?: AdvertisementLifecycleStatus;
  startDate: string;
  endDate: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAccountRecord extends User {
  accountType: 'customer' | 'vendor' | 'admin';
  shopName?: string | null;
  seller?: Partial<Seller> | null;
}

export type SupportUserType = 'guest_customer' | 'authenticated_vendor';

export type SupportComplaintCategory =
  | 'order_issue'
  | 'vendor_complaint'
  | 'customer_complaint'
  | 'payment_dispute'
  | 'account_store_issue'
  | 'technical_bug'
  | 'product_listing_issue'
  | 'other';

export type SupportEmailDeliveryStatus = 'pending' | 'delivered' | 'failed';

export interface SupportAttachment {
  url: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface SupportChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  intent?: 'question' | 'complaint' | 'escalation_request';
}

export interface SupportComplaintDraft {
  category: SupportComplaintCategory;
  description?: string;
  productReference?: string;
  vendorReference?: string;
  reporterName?: string;
  contactEmail?: string;
}

export interface SupportChatResponse {
  conversationId: string;
  guestSessionToken?: string;
  reply: string;
  intent: 'question' | 'complaint' | 'escalation_request';
  shouldOfferComplaintForm: boolean;
  readyToSubmitComplaint: boolean;
  suggestedDraft?: SupportComplaintDraft;
  missingComplaintDetails?: string[];
  aiPowered: boolean;
  aiNotice?: string;
  messages: SupportChatMessage[];
}

export interface SupportComplaintRecord {
  id: string;
  referenceNumber: string;
  userType: SupportUserType;
  vendorUserId?: string | null;
  vendorShopName?: string | null;
  reporterName?: string | null;
  contactEmail?: string | null;
  category: SupportComplaintCategory;
  description: string;
  productReference?: string | null;
  vendorReference?: string | null;
  attachmentUrls: SupportAttachment[];
  conversationId?: string | null;
  status: string;
  emailDeliveryStatus: SupportEmailDeliveryStatus;
  emailError?: string | null;
  createdAt: string;
  updatedAt: string;
}


