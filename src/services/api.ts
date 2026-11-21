import {
  AuthResponse,
  Category,
  MarketplaceSettings,
  MarketplaceStats,
  Product,
  Seller,
  SellerApplication,
  User,
  ValidateCartResponse,
  AdminAuditLog,
  MerchantReview,
  MerchantOrder,
  MerchantRatingStats,
  MarketplaceReport,
  StoreAnalyticsSummary,
  AdminAnalyticsSummary,
  AnalyticsDateRange,
  AdminAccountRecord,
  Advertisement,
  AdvertisementPlacement,
  BannedIdentity,
  SupportAttachment,
  SupportChatResponse,
  SupportComplaintCategory,
  SupportComplaintRecord,
} from '../types';

const TOKEN_KEY = 'markethub_auth_token';
const USER_KEY = 'markethub_auth_user';

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  removeToken: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
  getUser: (): User | null => {
    try {
      const u = localStorage.getItem(USER_KEY);
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },
  setUser: (user: User | null) => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  },
};

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = authStorage.getToken();
  const headers = new Headers(options.headers || {});
  
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(endpoint, {
      cache: options.cache || 'no-store',
      ...options,
      headers,
    });
  } catch {
    const offlineErr = new Error(
      typeof navigator !== 'undefined' && !navigator.onLine
        ? 'You are currently offline. An internet connection is required for live marketplace requests.'
        : 'Unable to reach Vendora servers. Please check your internet connection and try again.'
    );
    (offlineErr as Error & { isNetworkError?: boolean }).isNetworkError = true;
    throw offlineErr;
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const fallbackMessage =
      res.status === 403
        ? 'Access denied by server or gateway. Please sign in with an authorized Google account.'
        : `Request failed (HTTP ${res.status})`;
    const httpErr = new Error(data?.error || fallbackMessage);
    (httpErr as Error & { status?: number }).status = res.status;
    throw httpErr;
  }

  return data as T;
}

export const api = {
  // Public
  getSettings: () => request<MarketplaceSettings>('/api/settings'),
  getCategories: () => request<Category[]>('/api/categories'),
  getProducts: (params?: {
    category?: string;
    seller?: string;
    search?: string;
    min_price?: number;
    max_price?: number;
    state?: string;
    city?: string;
    lga?: string;
    lat?: number;
    lng?: number;
    radius_km?: number;
    sort?: string;
    featured?: boolean;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.seller) query.set('seller', params.seller);
    if (params?.search) query.set('search', params.search);
    if (params?.min_price !== undefined) query.set('min_price', params.min_price.toString());
    if (params?.max_price !== undefined) query.set('max_price', params.max_price.toString());
    if (params?.state) query.set('state', params.state);
    if (params?.city) query.set('city', params.city);
    if (params?.lga) query.set('lga', params.lga);
    if (params?.lat !== undefined) query.set('lat', params.lat.toString());
    if (params?.lng !== undefined) query.set('lng', params.lng.toString());
    if (params?.radius_km !== undefined) query.set('radius_km', params.radius_km.toString());
    if (params?.sort) query.set('sort', params.sort);
    if (params?.featured) query.set('featured', 'true');
    if (params?.limit) query.set('limit', params.limit.toString());
    const qs = query.toString();
    return request<{ products: Product[]; total: number }>(`/api/products${qs ? `?${qs}` : ''}`);
  },
  getProduct: (slugOrId: string) =>
    request<{ product: Product; otherProducts: Product[] }>(`/api/products/${slugOrId}`),
  getSellers: (params?: {
    state?: string;
    city?: string;
    lga?: string;
    lat?: number;
    lng?: number;
    radius_km?: number;
    sort?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.state) query.set('state', params.state);
    if (params?.city) query.set('city', params.city);
    if (params?.lga) query.set('lga', params.lga);
    if (params?.lat !== undefined) query.set('lat', params.lat.toString());
    if (params?.lng !== undefined) query.set('lng', params.lng.toString());
    if (params?.radius_km !== undefined) query.set('radius_km', params.radius_km.toString());
    if (params?.sort) query.set('sort', params.sort);
    const qs = query.toString();
    return request<Seller[]>(`/api/sellers${qs ? `?${qs}` : ''}`);
  },
  getSellerShop: (slug: string) =>
    request<{ seller: Seller; products: Product[]; ratingStats?: MerchantRatingStats }>(`/api/sellers/${slug}`),

  // Public Merchant Reviews & Orders
  getMerchantReviews: (sellerId: string, sort?: string) =>
    request<{ reviews: MerchantReview[]; stats: MerchantRatingStats }>(
      `/api/sellers/${sellerId}/reviews${sort ? `?sort=${sort}` : ''}`
    ),
  submitMerchantReview: (
    sellerId: string,
    data: {
      orderCode: string;
      customerName: string;
      customerEmail: string;
      rating: number;
      communicationRating?: number;
      serviceRating?: number;
      accuracyRating?: number;
      comment: string;
    }
  ) =>
    request<{ review: MerchantReview; message: string }>(`/api/sellers/${sellerId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  editMerchantReview: (
    reviewId: string,
    data: {
      customerEmail: string;
      rating?: number;
      communicationRating?: number;
      serviceRating?: number;
      accuracyRating?: number;
      comment?: string;
    }
  ) =>
    request<{ review: MerchantReview; message: string }>(`/api/reviews/${reviewId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  createOrder: (data: {
    sellerId: string;
    customerName: string;
    customerPhone?: string;
    customerEmail?: string;
    items: Array<{ productId: string; name: string; price: number; quantity: number }>;
    totalAmount: number;
  }) =>
    request<{ order: MerchantOrder; orderCode: string }>('/api/orders/create', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Cart & Checkout
  validateCart: (
    items: Array<{ productId: string; quantity: number }>,
    customerInfo?: { name?: string; phone?: string; address?: string; city?: string; note?: string }
  ) =>
    request<ValidateCartResponse>('/api/cart/validate', {
      method: 'POST',
      body: JSON.stringify({ items, customerInfo }),
    }),

  // Google-Only Auth & Account
  getGoogleAuthUrl: () =>
    request<{ url: string; clientId: string; redirectUri: string; configured: boolean }>('/api/auth/google/url'),

  authenticateWithGoogle: (body: { credential?: string; accessToken?: string; supabaseAccessToken?: string }) =>
    request<AuthResponse>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  submitSellerOnboarding: (body: {
    shopName: string;
    description: string;
    contactPhone: string;
    whatsappNumber: string;
    location: string;
    country?: string;
    state?: string;
    city?: string;
    lga?: string;
    pickupAddress?: string;
    latitude?: number;
    longitude?: number;
    logoUrl?: string;
  }) =>
    request<{ seller: Seller; user: User; message: string }>('/api/seller/onboarding', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMe: () => request<{ user: User; seller?: Seller | null }>('/api/auth/me'),

  logout: () =>
    request<{ success: boolean }>('/api/auth/logout', { method: 'POST' }).finally(() => {
      authStorage.removeToken();
    }),

  // Seller Dashboard
  getSellerProfile: () => request<Seller>('/api/seller/profile'),
  updateSellerProfile: (updates: Partial<Seller>) =>
    request<Seller>('/api/seller/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  uploadStorePicture: async (file: File, previousUrl?: string) => {
    const formData = new FormData();
    formData.append('image', file);
    if (previousUrl) {
      formData.append('previousUrl', previousUrl);
    }

    const token = authStorage.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/seller/store-picture', {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(err.error || 'Failed to upload store profile picture');
    }

    return response.json() as Promise<{
      success: boolean;
      logoUrl: string;
      storageProvider: 'supabase' | 'cloudsql';
      seller: Seller | null;
      message: string;
    }>;
  },
  removeStorePicture: (url?: string) =>
    request<{ success: boolean; seller: Seller | null; message: string }>('/api/seller/store-picture', {
      method: 'DELETE',
      body: JSON.stringify({ url }),
    }),
  getSellerProducts: () => request<{ products: Product[]; total: number }>('/api/seller/products'),
  createProduct: (data: Partial<Product>) =>
    request<Product>('/api/seller/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateProduct: (id: string, data: Partial<Product>) =>
    request<Product>(`/api/seller/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteProduct: (id: string) =>
    request<{ success: boolean; message?: string }>(`/api/seller/products/${id}`, {
      method: 'DELETE',
    }),
  uploadProductImages: async (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });

    const token = authStorage.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/seller/upload', {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(err.error || 'Failed to upload images');
    }

    return response.json() as Promise<{
      success: boolean;
      images: Array<{ url: string; name: string; size: number; mimetype: string }>;
      message: string;
    }>;
  },
  getSellerReviews: () =>
    request<{ reviews: MerchantReview[]; stats: MerchantRatingStats }>('/api/seller/reviews'),
  replyToReview: (reviewId: string, replyText: string) =>
    request<{ review: MerchantReview; message: string }>(`/api/seller/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ replyText }),
    }),
  reportReview: (reviewId: string, reason: string) =>
    request<{ review: MerchantReview; message: string }>(`/api/seller/reviews/${reviewId}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  getSellerOrders: () => request<{ orders: MerchantOrder[] }>('/api/seller/orders'),
  completeSellerOrder: (orderId: string) =>
    request<{ order: MerchantOrder; message: string }>(`/api/seller/orders/${orderId}/complete`, {
      method: 'POST',
    }),

  // Exclusive Owner Admin Dashboard
  getOwnerInfo: () => request<{ isOwnerLoggedIn: boolean }>('/api/admin/owner-info'),
  getAdminStats: () => request<MarketplaceStats>('/api/admin/stats'),
  getAdminAuditLogs: () => request<AdminAuditLog[]>('/api/admin/audit-logs'),
  getAdminUsers: () => request<AdminAccountRecord[]>('/api/admin/users'),
  adminDeleteUser: (userId: string) =>
    request<{ success: boolean; message: string }>(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    }),
  adminSuspendAccount: (userId: string, reason?: string) =>
    request<{ success: boolean; message: string; user: User; seller?: Seller | null }>('/api/admin/accounts/suspend', {
      method: 'POST',
      body: JSON.stringify({ userId, reason }),
    }),
  adminRestoreAccount: (userId: string) =>
    request<{ success: boolean; message: string; user: User; seller?: Seller | null }>('/api/admin/accounts/restore', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),
  adminPermanentlyBanAccount: (userId: string, reason: string) =>
    request<{ success: boolean; message: string; bannedIdentity: BannedIdentity; user: User }>('/api/admin/accounts/ban', {
      method: 'POST',
      body: JSON.stringify({ userId, reason }),
    }),
  adminRemoveStore: (sellerId: string, reason?: string) =>
    request<{ success: boolean; message: string; seller: Seller }>(`/api/admin/stores/${sellerId}/remove`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  adminGetBannedIdentities: () =>
    request<BannedIdentity[]>('/api/admin/banned-identities'),
  adminUnbanIdentity: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/admin/banned-identities/${id}/unban`, {
      method: 'POST',
    }),
  adminPurgeTestAccounts: () =>
    request<{ success: boolean; purgedCount: number }>('/api/admin/purge-test-accounts', {
      method: 'POST',
    }),
  getAdminSellers: () => request<Seller[]>('/api/admin/sellers'),
  getAdminApplications: () => request<SellerApplication[]>('/api/admin/applications'),
  updateSellerStatus: (sellerId: string, status: string, notes?: string) =>
    request<Seller>(`/api/admin/sellers/${sellerId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes }),
    }),
  updateOwnerPassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean; message: string }>('/api/admin/account/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  updateOwnerProfile: (displayName: string) =>
    request<User>('/api/admin/account/profile', {
      method: 'PUT',
      body: JSON.stringify({ displayName }),
    }),
  getAdminProducts: () => request<{ products: Product[]; total: number }>('/api/admin/products'),
  adminUpdateProduct: (id: string, data: Partial<Product>) =>
    request<Product>(`/api/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  adminDeleteProduct: (id: string) =>
    request<{ success: boolean }>(`/api/admin/products/${id}`, {
      method: 'DELETE',
    }),
  adminCreateCategory: (data: { name: string; description: string; displayOrder?: number }) =>
    request<Category>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  adminUpdateCategory: (id: string, data: Partial<Category>) =>
    request<Category>(`/api/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  adminDeleteCategory: (id: string) =>
    request<{ success: boolean }>(`/api/admin/categories/${id}`, {
      method: 'DELETE',
    }),
  adminUpdateSettings: (settings: Partial<MarketplaceSettings>) =>
    request<MarketplaceSettings>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  getAdminReviews: (params?: { status?: string; reportedOnly?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.reportedOnly) query.set('reportedOnly', 'true');
    const qs = query.toString();
    return request<{ reviews: Array<MerchantReview & { shopName?: string }> }>(
      `/api/admin/reviews${qs ? `?${qs}` : ''}`
    );
  },
  adminModerateReview: (reviewId: string, action: 'approve' | 'hide' | 'remove', notes?: string) =>
    request<{ review: MerchantReview; message: string }>(`/api/admin/reviews/${reviewId}/moderate`, {
      method: 'POST',
      body: JSON.stringify({ action, notes }),
    }),

  // Buyer Discovery & Sections
  getTrendingProducts: (limit = 8) =>
    request<{ products: Product[] }>(`/api/products/trending?limit=${limit}`),
  getRecommendedProducts: (limit = 8, category?: string) =>
    request<{ products: Product[] }>(`/api/products/recommended?limit=${limit}${category ? `&category=${category}` : ''}`),
  getRecentlyAddedProducts: (limit = 8) =>
    request<{ products: Product[] }>(`/api/products/recently-added?limit=${limit}`),
  getBatchProducts: (ids: string[]) => {
    if (!ids || ids.length === 0) return Promise.resolve({ products: [] });
    return request<{ products: Product[] }>(`/api/products/batch?ids=${ids.join(',')}`);
  },
  getFeaturedSellers: () =>
    request<{ sellers: Seller[] }>('/api/sellers/featured'),

  // Analytics & Tracking
  trackAnalyticsEvent: (event: {
    eventType: 'product_view' | 'store_visit' | 'whatsapp_click';
    sellerId: string;
    productId?: string;
    productName?: string;
    visitorId?: string;
  }) =>
    request<{ success: boolean }>('/api/analytics/track', {
      method: 'POST',
      body: JSON.stringify(event),
    }),

  // Reports
  submitReport: (data: {
    reportType: 'product' | 'merchant';
    targetId: string;
    targetName: string;
    sellerId?: string;
    reporterName: string;
    reporterEmail: string;
    reason: string;
    details?: string;
  }) =>
    request<{ success: boolean; report: MarketplaceReport }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Seller Dashboard Extensions
  getStoreAnalytics: () =>
    request<StoreAnalyticsSummary>('/api/seller/analytics'),
  getStoreAnnouncement: () =>
    request<{ announcement: string }>('/api/seller/announcement'),
  updateStoreAnnouncement: (announcement: string) =>
    request<{ success: boolean; announcement: string; message: string }>('/api/seller/announcement', {
      method: 'PUT',
      body: JSON.stringify({ announcement }),
    }),
  toggleProductFeature: (productId: string) =>
    request<{ success: boolean; product: Product; message: string }>(`/api/seller/products/${productId}/feature`, {
      method: 'PUT',
    }),

  // Website Visitor Tracking & Public Advertisements
  trackSiteVisit: (data: { visitorId: string; sessionId: string; path: string }) =>
    request<{ success: boolean; recorded?: boolean }>('/api/analytics/visit', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getPublicAdvertisements: (placement?: AdvertisementPlacement) =>
    request<{ advertisements: Advertisement[] }>(
      `/api/advertisements${placement ? `?placement=${encodeURIComponent(placement)}` : ''}`
    ),

  // Admin Dashboard Extensions
  getAdminAnalytics: (range: AnalyticsDateRange = 'all') =>
    request<AdminAnalyticsSummary>(`/api/admin/analytics?range=${encodeURIComponent(range)}`),
  getAdminAdvertisements: () =>
    request<{ advertisements: Advertisement[] }>('/api/admin/advertisements'),
  uploadAdvertisementImage: async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);

    const token = authStorage.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/admin/advertisements/upload', {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(err.error || 'Failed to upload advertisement image');
    }

    return response.json() as Promise<{
      success: boolean;
      url: string;
      name: string;
      size: number;
      mimetype: string;
    }>;
  },
  adminCreateAdvertisement: (data: {
    title: string;
    description: string;
    advertiserName: string;
    imageUrl: string;
    destinationUrl: string;
    placement: AdvertisementPlacement;
    status: 'published' | 'paused';
    startDate: string;
    endDate: string;
  }) =>
    request<{ advertisement: Advertisement }>('/api/admin/advertisements', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  adminUpdateAdvertisement: (
    id: string,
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
  ) =>
    request<{ advertisement: Advertisement }>(`/api/admin/advertisements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  adminDeleteAdvertisement: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/admin/advertisements/${id}`, {
      method: 'DELETE',
    }),
  getAdminReports: (status?: string) =>
    request<{ reports: MarketplaceReport[] }>(`/api/admin/reports${status ? `?status=${status}` : ''}`),
  adminUpdateReport: (
    reportId: string,
    data: { status?: string; adminNotes?: string; action?: 'hide_product' | 'suspend_seller' | 'dismiss' }
  ) =>
    request<{ success: boolean; report: MarketplaceReport }>(`/api/admin/reports/${reportId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  adminToggleFeaturedStore: (sellerId: string, isFeatured?: boolean) =>
    request<{ success: boolean; seller: Seller; message: string }>(`/api/admin/sellers/${sellerId}/featured`, {
      method: 'PUT',
      body: JSON.stringify({ isFeatured }),
    }),

  // AI Customer Support & Complaint Escalation
  supportChat: (data: {
    message: string;
    conversationId?: string;
    guestSessionToken?: string;
  }) =>
    request<SupportChatResponse>('/api/support/chat', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  uploadSupportAttachment: async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);

    const token = authStorage.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/support/upload', {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(err.error || 'Failed to upload screenshot');
    }

    return response.json() as Promise<{
      success: boolean;
      attachment: SupportAttachment;
    }>;
  },

  submitSupportComplaint: (data: {
    reporterName?: string;
    contactEmail?: string;
    category: SupportComplaintCategory;
    description: string;
    productReference?: string;
    vendorReference?: string;
    attachmentUrls?: SupportAttachment[];
    conversationId?: string;
    guestSessionToken?: string;
    website?: string;
  }) =>
    request<{
      success: boolean;
      message: string;
      complaint: {
        id: string;
        referenceNumber: string;
        userType: 'guest_customer' | 'authenticated_vendor';
        vendorShopName?: string | null;
        category: SupportComplaintCategory;
        status: string;
        emailDeliveryStatus: 'pending' | 'delivered' | 'failed';
        createdAt: string;
      };
    }>('/api/support/complaints', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  retrySupportComplaintEmail: (referenceNumber: string, conversationId?: string) =>
    request<{
      success: boolean;
      emailDeliveryStatus: 'pending' | 'delivered' | 'failed';
      message: string;
    }>(`/api/support/complaints/${encodeURIComponent(referenceNumber)}/retry-email`, {
      method: 'POST',
      body: JSON.stringify({ conversationId }),
    }),

  getMySupportComplaints: () =>
    request<{ complaints: SupportComplaintRecord[] }>('/api/support/my-complaints'),
};
