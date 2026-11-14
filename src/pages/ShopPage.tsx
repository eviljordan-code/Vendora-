import React, { useEffect, useState, useMemo } from 'react';
import {
  Store,
  ShieldCheck,
  MessageSquare,
  ArrowLeft,
  ExternalLink,
  MapPin,
  Calendar,
  Star,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ThumbsUp,
  AlertCircle,
  X,
  MessageCircle,
  HelpCircle,
  SlidersHorizontal,
  ChevronDown,
  Megaphone,
  Flag,
} from 'lucide-react';
import { api } from '../services/api';
import { Seller, Product, MerchantReview, MerchantRatingStats } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { useNavigation } from '../context/NavigationContext';
import { buildWhatsappUrl } from '../utils/whatsapp';
import { useLocation } from '../context/LocationContext';
import { calculateDistanceKm, formatDistance } from '../utils/distance';
import { preferencesStorage } from '../utils/preferences';
import { ReportModal } from '../components/common/ReportModal';

interface ShopPageProps {
  slug: string;
}

export const ShopPage: React.FC<ShopPageProps> = ({ slug }) => {
  const { navigate } = useNavigation();
  const { location: userLoc } = useLocation();

  const [seller, setSeller] = useState<Seller | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<MerchantReview[]>([]);
  const [ratingStats, setRatingStats] = useState<MerchantRatingStats>({
    averageRating: 0,
    totalReviews: 0,
    aspectAverages: { communication: 0, service: 0, accuracy: 0 },
    ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active section tab: 'products' | 'reviews'
  const [activeTab, setActiveTab] = useState<'products' | 'reviews'>('products');

  // Product filtering & search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [productSort, setProductSort] = useState<'featured' | 'price-asc' | 'price-desc' | 'name'>('featured');

  // Review sort
  const [reviewSort, setReviewSort] = useState<string>('newest');

  // Review submission modal state
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  // Review form
  const [reviewForm, setReviewForm] = useState({
    orderCode: '',
    customerName: '',
    customerEmail: '',
    rating: 5,
    communicationRating: 5,
    serviceRating: 5,
    accuracyRating: 5,
    comment: '',
  });

  // Recent order codes in this session
  const [recentOrderCodes, setRecentOrderCodes] = useState<string[]>([]);

  // Load shop details and reviews
  const loadShopData = async (activeSort = reviewSort) => {
    try {
      const res = await api.getSellerShop(slug);
      setSeller(res.seller);
      setProducts(res.products);

      if (res.ratingStats) {
        setRatingStats(res.ratingStats);
      }

      // Track store visit analytics
      if (res.seller?.id) {
        api.trackAnalyticsEvent({
          eventType: 'store_visit',
          sellerId: res.seller.id,
          visitorId: preferencesStorage.getVisitorId(),
        }).catch(() => null);

        const reviewData = await api.getMerchantReviews(res.seller.id, activeSort);
        setReviews(reviewData.reviews || []);
        if (reviewData.stats) {
          setRatingStats(reviewData.stats);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Shop could not be loaded');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    loadShopData();

    // Check if URL hash is #reviews
    if (window.location.hash === '#reviews') {
      setActiveTab('reviews');
    }

    const handleProductDeleted = (e: any) => {
      const deletedId = e.detail?.id;
      if (deletedId) {
        setProducts((prev) => prev.filter((p) => p.id !== deletedId));
      }
    };
    window.addEventListener('vendora-product-deleted', handleProductDeleted);

    // Load recent customer order codes from localStorage
    try {
      const savedOrders = localStorage.getItem('markethub_created_orders');
      if (savedOrders) {
        const parsed = JSON.parse(savedOrders);
        const codes = Object.values(parsed).map((o: any) => o.orderCode).filter(Boolean);
        setRecentOrderCodes(codes);
      }
    } catch {
      // ignore
    }
  }, [slug]);

  // Handle review sort change
  const handleReviewSortChange = async (sortValue: string) => {
    setReviewSort(sortValue);
    if (!seller) return;
    try {
      const reviewData = await api.getMerchantReviews(seller.id, sortValue);
      setReviews(reviewData.reviews || []);
      if (reviewData.stats) {
        setRatingStats(reviewData.stats);
      }
    } catch (err) {
      console.error('Failed to sort reviews:', err);
    }
  };

  // Open review modal with prefilled order code if available
  const handleOpenReviewModal = () => {
    if (seller && recentOrderCodes.length > 0 && !reviewForm.orderCode) {
      setReviewForm((prev) => ({
        ...prev,
        orderCode: recentOrderCodes[0],
      }));
    }
    setReviewError(null);
    setReviewSuccess(null);
    setIsReviewModalOpen(true);
  };

  // Handle Review Submission
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seller) return;

    if (!reviewForm.orderCode.trim()) {
      setReviewError('Please enter a valid Order Reference Code (e.g. ORD-123456).');
      return;
    }
    if (!reviewForm.customerName.trim()) {
      setReviewError('Please enter your name.');
      return;
    }
    if (!reviewForm.customerEmail.trim() || !reviewForm.customerEmail.includes('@')) {
      setReviewError('Please enter a valid email address.');
      return;
    }
    if (!reviewForm.comment.trim() || reviewForm.comment.trim().length < 5) {
      setReviewError('Please provide a descriptive comment of at least 5 characters.');
      return;
    }

    setIsSubmittingReview(true);
    setReviewError(null);
    try {
      const res = await api.submitMerchantReview(seller.id, {
        orderCode: reviewForm.orderCode.trim().toUpperCase(),
        customerName: reviewForm.customerName.trim(),
        customerEmail: reviewForm.customerEmail.trim(),
        rating: reviewForm.rating,
        communicationRating: reviewForm.communicationRating,
        serviceRating: reviewForm.serviceRating,
        accuracyRating: reviewForm.accuracyRating,
        comment: reviewForm.comment.trim(),
      });

      setReviewSuccess(res.message || 'Review submitted successfully!');
      // Reload reviews and stats
      await loadShopData();
      setTimeout(() => {
        setIsReviewModalOpen(false);
        setActiveTab('reviews');
      }, 1500);
    } catch (err: any) {
      setReviewError(err.message || 'Failed to submit review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Filter and sort products
  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach((p) => {
      if (p.category?.name) cats.add(p.category.name);
    });
    return Array.from(cats);
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category?.name.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category?.name === selectedCategory);
    }

    // Sort
    if (productSort === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (productSort === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (productSort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [products, searchQuery, selectedCategory, productSort]);

  // Format Join Date
  const joinDateFormatted = useMemo(() => {
    if (!seller?.createdAt) return 'Merchant since 2024';
    try {
      const d = new Date(seller.createdAt);
      return `Merchant since ${d.toLocaleString('en-US', { month: 'long', year: 'numeric' })}`;
    } catch {
      return 'Merchant since 2024';
    }
  }, [seller?.createdAt]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="animate-pulse space-y-6">
          <div className="h-44 bg-stone-200 rounded-3xl" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="h-64 bg-stone-200 rounded-2xl" />
            <div className="h-64 bg-stone-200 rounded-2xl" />
            <div className="h-64 bg-stone-200 rounded-2xl" />
            <div className="h-64 bg-stone-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-400">
          <Store className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">Merchant shop not available</h2>
        <p className="text-xs text-stone-500 mt-2">
          This seller profile may be inactive, under verification, or does not exist.
        </p>
        <button
          onClick={() => navigate('/products')}
          className="mt-6 px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Explore Marketplace Products
        </button>
      </div>
    );
  }

  const directChat = buildWhatsappUrl(
    seller.whatsappNumber,
    `Hello ${seller.shopName}! I found your official storefront on Vendora Nigeria and would like to inquire about your products.`
  );

  const locationDisplay = [
    seller.pickupAddress,
    seller.city,
    seller.state,
    'Nigeria',
  ]
    .filter(Boolean)
    .join(', ') || seller.location || 'Nigeria';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Top Breadcrumb */}
      <div>
        <button
          onClick={() => navigate('/products')}
          className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-950 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Marketplace</span>
        </button>
      </div>

      {/* Seller Header Storefront Card */}
      <div className="bg-white rounded-3xl border border-stone-200/90 p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Store Avatar */}
            <div className="w-20 h-20 rounded-2xl bg-stone-900 text-white flex items-center justify-center font-black text-3xl shadow-sm shrink-0 overflow-hidden border border-stone-200">
              {seller.logoUrl ? (
                <img
                  src={seller.logoUrl}
                  alt={seller.shopName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Store className="w-10 h-10 text-stone-100" />
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Merchant
                </span>
                <span className="text-stone-300">·</span>
                <span className="text-xs font-medium text-stone-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-stone-400" />
                  {joinDateFormatted}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
                {seller.shopName}
              </h1>

              <p className="text-xs sm:text-sm text-stone-600 max-w-2xl leading-relaxed">
                {seller.description}
              </p>

              {/* Rating & Location Meta Bar */}
              <div className="pt-1 flex flex-wrap items-center gap-4 text-xs">
                {/* Customer Rating Badge - ONLY displayed when genuine reviews exist */}
                {ratingStats.totalReviews > 0 && ratingStats.averageRating > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('reviews');
                      const el = document.getElementById('reviews-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100/70 border border-amber-200/80 px-2.5 py-1 rounded-full text-amber-900 font-bold transition-colors cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{ratingStats.averageRating.toFixed(1)}</span>
                    <span className="text-amber-800 font-medium">
                      ({ratingStats.totalReviews} {ratingStats.totalReviews === 1 ? 'review' : 'reviews'})
                    </span>
                  </button>
                )}

                {/* Location */}
                <span className="flex items-center gap-1 text-stone-600 bg-stone-100 px-2.5 py-1 rounded-full font-medium">
                  <MapPin className="w-3.5 h-3.5 text-stone-500" />
                  <span>{locationDisplay}</span>
                </span>

                {/* Distance if customer location is active */}
                {userLoc?.latitude && userLoc?.longitude && seller.latitude && seller.longitude && (
                  <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full font-semibold">
                    ~{formatDistance(calculateDistanceKm(userLoc.latitude, userLoc.longitude, seller.latitude, seller.longitude))} away
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action CTAs: Direct WhatsApp Chat + Leave Review + Report */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            {directChat.isValid && (
              <a
                href={directChat.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  api.trackAnalyticsEvent({
                    eventType: 'whatsapp_click',
                    sellerId: seller.id,
                    visitorId: preferencesStorage.getVisitorId(),
                  }).catch(() => null);
                }}
                className="px-5 py-3 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 fill-white" />
                <span>Chat Store on WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            )}

            <button
              type="button"
              onClick={handleOpenReviewModal}
              className="px-5 py-3 rounded-xl text-xs font-bold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-200 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              <span>Write a Verified Review</span>
            </button>

            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-stone-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-transparent hover:border-rose-100"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report Merchant</span>
            </button>
          </div>
        </div>
      </div>

      {/* Store Announcement Banner */}
      {seller.announcement && (
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3 shadow-2xs">
          <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <h4 className="text-[11px] font-extrabold text-amber-950 uppercase tracking-wider">Store Announcement</h4>
            <p className="text-xs sm:text-sm text-stone-800 font-medium mt-0.5 leading-relaxed">{seller.announcement}</p>
          </div>
        </div>
      )}

      {/* Navigation Tabs between Store Catalog and Reviews */}
      <div className="border-b border-stone-200">
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'products'
                ? 'border-stone-900 text-stone-900'
                : 'border-transparent text-stone-400 hover:text-stone-700'
            }`}
          >
            <span>Products</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              activeTab === 'products' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600'
            }`}>
              {products.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'reviews'
                ? 'border-stone-900 text-stone-900'
                : 'border-transparent text-stone-400 hover:text-stone-700'
            }`}
          >
            <span>Rating &amp; Reviews</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              activeTab === 'reviews' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600'
            }`}>
              {ratingStats.totalReviews}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: Store Products Catalog */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {/* Search, Category Filter, and Sort Controls */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search within store */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={`Search within ${seller.shopName}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter by Category */}
            <div className="flex flex-wrap items-center gap-3">
              {uniqueCategories.length > 0 && (
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium text-stone-800 focus:outline-none focus:border-stone-900 cursor-pointer"
                >
                  <option value="all">All Categories ({products.length})</option>
                  {uniqueCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}

              {/* Sort Dropdown */}
              <select
                value={productSort}
                onChange={(e) => setProductSort(e.target.value as any)}
                className="px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium text-stone-800 focus:outline-none focus:border-stone-900 cursor-pointer"
              >
                <option value="featured">Featured First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name">Product Name (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Product Listing */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-3">
              <Store className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="text-sm font-bold text-stone-800">No matching products found</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Try clearing your search query or choosing another category filter.
              </p>
              {(searchQuery || selectedCategory !== 'all') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="px-4 py-2 bg-stone-100 text-stone-800 rounded-lg text-xs font-semibold hover:bg-stone-200 transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Merchant Rating and Review System */}
      {activeTab === 'reviews' && (
        <div id="reviews-section" className="space-y-8">
          {/* Summary Ratings Overview Box - Only shown when authentic customer reviews exist */}
          {ratingStats.totalReviews > 0 ? (
            <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                {/* Overall Score */}
                <div className="text-center lg:text-left space-y-2 border-b lg:border-b-0 lg:border-r border-stone-200 pb-6 lg:pb-0 lg:pr-8">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-400">Overall Merchant Rating</span>
                  <div className="flex items-baseline justify-center lg:justify-start gap-3">
                    <span className="text-5xl font-black text-stone-900 tracking-tight">
                      {ratingStats.averageRating.toFixed(1)}
                    </span>
                    <span className="text-sm text-stone-400 font-bold">/ 5.0</span>
                  </div>

                  <div className="flex items-center justify-center lg:justify-start gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-5 h-5 ${
                          star <= Math.round(ratingStats.averageRating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-stone-200 text-stone-200'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-xs text-stone-500">
                    Based on {ratingStats.totalReviews} verified customer {ratingStats.totalReviews === 1 ? 'review' : 'reviews'}
                  </p>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleOpenReviewModal}
                      className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                    >
                      Write a Verified Review
                    </button>
                  </div>
                </div>

                {/* Star Distribution Bars */}
                <div className="space-y-2 border-b lg:border-b-0 lg:border-r border-stone-200 pb-6 lg:pb-0 lg:pr-8">
                  <span className="text-xs font-bold text-stone-700 block mb-2">Rating Distribution</span>
                  {[5, 4, 3, 2, 1].map((stars) => {
                    const count = ratingStats.ratingBreakdown?.[stars] || 0;
                    const pct = (count / ratingStats.totalReviews) * 100;
                    return (
                      <div key={stars} className="flex items-center gap-2 text-xs">
                        <span className="w-12 font-medium text-stone-600 flex items-center gap-1 shrink-0">
                          <span>{stars}</span>
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        </span>
                        <div className="flex-1 h-2 bg-stone-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-mono text-[11px] text-stone-400">{count}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Aspect Averages: Communication, Customer Service, Product Accuracy */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-stone-700 block mb-1">Customer Experience Breakdown</span>
                  
                  <div className="space-y-2 text-xs">
                    <div>
                      <div className="flex justify-between text-stone-600 mb-1">
                        <span>Seller Communication</span>
                        <span className="font-bold text-stone-900">
                          {ratingStats.aspectAverages?.communication ? ratingStats.aspectAverages.communication.toFixed(1) : ratingStats.averageRating.toFixed(1)} / 5.0
                        </span>
                      </div>
                      <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{
                            width: `${(((ratingStats.aspectAverages?.communication || ratingStats.averageRating) / 5)) * 100}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-stone-600 mb-1">
                        <span>Customer Service &amp; Help</span>
                        <span className="font-bold text-stone-900">
                          {ratingStats.aspectAverages?.service ? ratingStats.aspectAverages.service.toFixed(1) : ratingStats.averageRating.toFixed(1)} / 5.0
                        </span>
                      </div>
                      <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{
                            width: `${(((ratingStats.aspectAverages?.service || ratingStats.averageRating) / 5)) * 100}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-stone-600 mb-1">
                        <span>Product Accuracy as Described</span>
                        <span className="font-bold text-stone-900">
                          {ratingStats.aspectAverages?.accuracy ? ratingStats.aspectAverages.accuracy.toFixed(1) : ratingStats.averageRating.toFixed(1)} / 5.0
                        </span>
                      </div>
                      <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{
                            width: `${(((ratingStats.aspectAverages?.accuracy || ratingStats.averageRating) / 5)) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 text-[11px] text-stone-500 flex items-center gap-1.5 bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Ratings are verified against real completed WhatsApp orders to prevent manipulation.</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-stone-200 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <Star className="w-6 h-6 stroke-1" />
              </div>
              <h3 className="text-base font-bold text-stone-900">No customer ratings yet</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                This store has not received verified customer reviews yet. Ratings appear only after genuine buyers submit feedback.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleOpenReviewModal}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                >
                  Write the First Verified Review
                </button>
              </div>
            </div>
          )}

          {/* Reviews List Header & Sorting */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Customer Reviews ({reviews.length})
              </h2>
              <p className="text-xs text-stone-500">
                Feedback from buyers who placed orders with {seller.shopName}
              </p>
            </div>

            {/* Sort Options */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-stone-500">Sort by:</span>
              <select
                value={reviewSort}
                onChange={(e) => handleReviewSortChange(e.target.value)}
                className="px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs font-semibold text-stone-800 focus:outline-none focus:border-stone-900 cursor-pointer shadow-2xs"
              >
                <option value="newest">Newest First</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
                <option value="verified">Verified Purchases Only</option>
              </select>
            </div>
          </div>

          {/* Individual Reviews */}
          {reviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-3">
              <MessageCircle className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="text-sm font-bold text-stone-800">No reviews yet for this merchant</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Have you completed a purchase with {seller.shopName}? Enter your Order Reference Code to be the first to leave a verified review.
              </p>
              <button
                onClick={handleOpenReviewModal}
                className="mt-2 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Write First Review
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => {
                const dateStr = rev.createdAt
                  ? new Date(rev.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Recent';

                return (
                  <div
                    key={rev.id}
                    className="bg-white rounded-2xl border border-stone-200/90 p-5 sm:p-6 space-y-4 shadow-2xs hover:border-stone-300 transition-colors"
                  >
                    {/* Top Row: User name, Verification badge, Stars, Date */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-stone-100 border border-stone-200 text-stone-700 font-bold text-xs flex items-center justify-center shrink-0 uppercase">
                          {rev.customerName.slice(0, 2)}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-stone-900">{rev.customerName}</span>

                            {rev.isVerifiedPurchase ? (
                              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Verified Purchase
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-600" />
                                Pending Delivery Confirmation
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-stone-400 mt-0.5">
                            <span>{dateStr}</span>
                            {rev.orderCode && (
                              <>
                                <span>·</span>
                                <span className="font-mono text-stone-500">Ref: {rev.orderCode}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Star Rating */}
                      <div className="flex items-center gap-1 text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-stone-200 text-stone-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Aspect Rating Pills */}
                    {(rev.communicationRating || rev.serviceRating || rev.accuracyRating) && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {rev.communicationRating && (
                          <span className="bg-stone-50 text-stone-700 px-2.5 py-0.5 rounded-md border border-stone-200">
                            Communication: <strong className="text-stone-900">{rev.communicationRating}/5</strong>
                          </span>
                        )}
                        {rev.serviceRating && (
                          <span className="bg-stone-50 text-stone-700 px-2.5 py-0.5 rounded-md border border-stone-200">
                            Customer Service: <strong className="text-stone-900">{rev.serviceRating}/5</strong>
                          </span>
                        )}
                        {rev.accuracyRating && (
                          <span className="bg-stone-50 text-stone-700 px-2.5 py-0.5 rounded-md border border-stone-200">
                            Accuracy: <strong className="text-stone-900">{rev.accuracyRating}/5</strong>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Customer Review Text */}
                    <p className="text-xs sm:text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                      {rev.comment}
                    </p>

                    {/* Merchant Official Reply (if any) */}
                    {rev.sellerResponse && (
                      <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5 mt-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
                            <Store className="w-3.5 h-3.5 text-stone-700" />
                            <span>Response from {seller.shopName} (Merchant)</span>
                          </div>
                          {rev.sellerResponseAt && (
                            <span className="text-[10px] text-stone-400">
                              {new Date(rev.sellerResponseAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-600 leading-relaxed italic">
                          &ldquo;{rev.sellerResponse}&rdquo;
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Write a Verified Review */}
      {isReviewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsReviewModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl relative border border-stone-200 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                  Verified Purchase Review
                </span>
                <h3 className="text-lg font-bold text-stone-900 mt-1">Review {seller.shopName}</h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Share your real shopping experience with this merchant to guide other buyers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error / Success Feedback */}
            {reviewError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{reviewError}</span>
              </div>
            )}

            {reviewSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{reviewSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmitReview} className="space-y-4 text-xs">
              {/* Order Reference Code */}
              <div>
                <label className="block font-bold text-stone-800 mb-1">
                  Order Reference Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. ORD-123456"
                  value={reviewForm.orderCode}
                  onChange={(e) => setReviewForm({ ...reviewForm, orderCode: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-mono text-stone-900 uppercase font-bold focus:outline-none focus:border-stone-900"
                  required
                />
                <p className="text-[11px] text-stone-500 mt-1">
                  Issued during checkout. Confirms your genuine completed purchase with {seller.shopName}.
                </p>

                {recentOrderCodes.length > 0 && !reviewForm.orderCode && (
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] text-stone-400">Recent session orders:</span>
                    {recentOrderCodes.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, orderCode: c })}
                        className="font-mono text-[11px] bg-stone-100 hover:bg-stone-200 text-stone-800 px-2 py-0.5 rounded cursor-pointer font-bold border border-stone-200"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Customer Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    Your Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Amina Mohammed"
                    value={reviewForm.customerName}
                    onChange={(e) => setReviewForm({ ...reviewForm, customerName: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-stone-900"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    Your Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. amina@example.com"
                    value={reviewForm.customerEmail}
                    onChange={(e) => setReviewForm({ ...reviewForm, customerEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-stone-900"
                    required
                  />
                </div>
              </div>

              {/* Overall Star Rating Picker */}
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-stone-900">
                    Overall Merchant Rating <span className="text-rose-500">*</span>
                  </label>
                  <span className="font-extrabold text-amber-600">{reviewForm.rating} of 5 Stars</span>
                </div>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                      className="p-1 hover:scale-115 transition-transform cursor-pointer"
                      title={`${star} star`}
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewForm.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-stone-200 text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Detailed Aspect Ratings */}
              <div className="space-y-3 pt-1">
                <span className="font-bold text-stone-800 block">Rate Specific Experiences (1–5 Stars)</span>

                {/* Seller Communication */}
                <div className="flex items-center justify-between bg-stone-50/70 p-2.5 rounded-xl border border-stone-100">
                  <span className="text-stone-700">Seller Communication</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, communicationRating: s })}
                        className="cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            s <= reviewForm.communicationRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-stone-200 text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Customer Service & Help */}
                <div className="flex items-center justify-between bg-stone-50/70 p-2.5 rounded-xl border border-stone-100">
                  <span className="text-stone-700">Customer Service</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, serviceRating: s })}
                        className="cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            s <= reviewForm.serviceRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-stone-200 text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Product Accuracy */}
                <div className="flex items-center justify-between bg-stone-50/70 p-2.5 rounded-xl border border-stone-100">
                  <span className="text-stone-700">Product Accuracy</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, accuracyRating: s })}
                        className="cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            s <= reviewForm.accuracyRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-stone-200 text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Written Review */}
              <div>
                <label className="block font-bold text-stone-800 mb-1">
                  Written Feedback <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  placeholder="Describe your purchase: order handling, delivery packaging, seller responsiveness, and product quality..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-stone-900"
                  required
                />
              </div>

              {/* Submission actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="px-4 py-2.5 text-stone-600 hover:text-stone-900 font-semibold cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-bold cursor-pointer transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmittingReview ? <span>Validating &amp; Submitting...</span> : <span>Publish Verified Review</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {seller && (
        <ReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          reportType="merchant"
          targetId={seller.id}
          targetName={seller.shopName}
        />
      )}
    </div>
  );
};
