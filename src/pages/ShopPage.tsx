import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'motion/react';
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
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  MessageCircle,
  Megaphone,
  Flag,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api';
import { Seller, Product, MerchantReview, MerchantRatingStats } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { StoreAvatar } from '@/src/components/StoreAvatar';
import { useNavigation } from '../context/NavigationContext';
import { buildWhatsappUrl } from '../utils/whatsapp';
import { useLocation } from '../context/LocationContext';
import { calculateDistanceKm, formatDistance } from '../utils/distance';
import { preferencesStorage } from '../utils/preferences';
import { ReportModal } from '../components/common/ReportModal';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { Label } from '@/src/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/src/components/ui/tabs';
import { Skeleton } from '@/src/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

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

  const [activeTab, setActiveTab] = useState<'products' | 'reviews'>('products');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [productSort, setProductSort] = useState<'featured' | 'price-asc' | 'price-desc' | 'name'>('featured');

  const [reviewSort, setReviewSort] = useState<string>('newest');

  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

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

  const [recentOrderCodes, setRecentOrderCodes] = useState<string[]>([]);

  const loadShopData = async (activeSort = reviewSort) => {
    try {
      const res = await api.getSellerShop(slug);
      setSeller(res.seller);
      setProducts(res.products);

      if (res.ratingStats) {
        setRatingStats(res.ratingStats);
      }

      if (res.seller?.id) {
        api
          .trackAnalyticsEvent({
            eventType: 'store_visit',
            sellerId: res.seller.id,
            visitorId: preferencesStorage.getVisitorId(),
          })
          .catch(() => null);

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

    try {
      const savedOrders = localStorage.getItem('markethub_created_orders');
      if (savedOrders) {
        const parsed = JSON.parse(savedOrders);
        const codes = Object.values(parsed)
          .map((o: any) => o.orderCode)
          .filter(Boolean);
        setRecentOrderCodes(codes);
      }
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener('vendora-product-deleted', handleProductDeleted);
    };
  }, [slug]);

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

      const msg = res.message || 'Review submitted successfully!';
      setReviewSuccess(msg);
      toast.success(msg);
      await loadShopData();
      setTimeout(() => {
        setIsReviewModalOpen(false);
        setActiveTab('reviews');
      }, 1200);
    } catch (err: any) {
      setReviewError(err.message || 'Failed to submit review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach((p) => {
      if (p.category?.name) cats.add(p.category.name);
    });
    return Array.from(cats);
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category?.name.toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category?.name === selectedCategory);
    }

    if (productSort === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (productSort === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (productSort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [products, searchQuery, selectedCategory, productSort]);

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <Skeleton className="h-48 w-full rounded-3xl" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <Card className="p-10 space-y-4">
          <div className="w-16 h-16 bg-[#F2F1ED] rounded-2xl flex items-center justify-center mx-auto text-[#8E929E]">
            <Store className="w-8 h-8" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#141519]">Merchant shop not available</h2>
          <p className="text-xs sm:text-sm text-[#575B66]">
            This seller profile may be inactive, under verification, or does not exist.
          </p>
          <Button onClick={() => navigate('/products')} variant="emerald" size="lg">
            Explore Marketplace Products
          </Button>
        </Card>
      </div>
    );
  }

  const directChat = buildWhatsappUrl(
    seller.whatsappNumber,
    `Hello ${seller.shopName}! I found your official storefront on Vendora Nigeria and would like to inquire about your products.`
  );

  const locationDisplay =
    [seller.pickupAddress, seller.city, seller.state, 'Nigeria'].filter(Boolean).join(', ') ||
    seller.location ||
    'Nigeria';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Top Breadcrumb */}
      <div>
        <button
          onClick={() => navigate('/products')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#575B66] hover:text-[#141519] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Marketplace</span>
        </button>
      </div>

      {/* Storefront Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card className="rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              {/* Store Avatar */}
              <StoreAvatar
                src={seller.logoUrl}
                alt={seller.shopName}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#141519] text-white flex items-center justify-center font-bold text-3xl shadow-sm shrink-0 overflow-hidden border border-[#E5E4DF]"
                iconClassName="w-10 h-10 text-white/80"
              />

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="emerald">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified Merchant</span>
                  </Badge>
                  <span className="text-[#E5E4DF]">·</span>
                  <span className="text-xs font-medium text-[#575B66] flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#8E929E]" />
                    {joinDateFormatted}
                  </span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
                  {seller.shopName}
                </h1>

                <p className="text-xs sm:text-sm text-[#575B66] max-w-2xl leading-relaxed">
                  {seller.description}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-2.5 text-xs">
                  {ratingStats.totalReviews > 0 && ratingStats.averageRating > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('reviews');
                        const el = document.getElementById('reviews-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100/80 border border-amber-200 px-2.5 py-1 rounded-lg text-amber-950 font-bold transition-colors cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="tabular-nums">{ratingStats.averageRating.toFixed(1)}</span>
                      <span className="text-amber-800 font-medium">
                        ({ratingStats.totalReviews} {ratingStats.totalReviews === 1 ? 'review' : 'reviews'})
                      </span>
                    </button>
                  )}

                  <span className="inline-flex items-center gap-1.5 text-[#575B66] bg-[#F2F1ED] border border-[#E5E4DF] px-2.5 py-1 rounded-lg font-medium">
                    <MapPin className="w-3.5 h-3.5 text-[#0B6B50]" />
                    <span>{locationDisplay}</span>
                  </span>

                  {userLoc?.latitude &&
                    userLoc?.longitude &&
                    seller.latitude &&
                    seller.longitude && (
                      <Badge variant="emerald">
                        ~
                        {formatDistance(
                          calculateDistanceKm(
                            userLoc.latitude,
                            userLoc.longitude,
                            seller.latitude,
                            seller.longitude
                          )
                        )}{' '}
                        away
                      </Badge>
                    )}
                </div>
              </div>
            </div>

            {/* Action CTAs */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
              {directChat.isValid && (
                <Button asChild variant="emerald" size="lg" className="whitespace-nowrap">
                  <a
                    href={directChat.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      api
                        .trackAnalyticsEvent({
                          eventType: 'whatsapp_click',
                          sellerId: seller.id,
                          visitorId: preferencesStorage.getVisitorId(),
                        })
                        .catch(() => null);
                    }}
                  >
                    <MessageSquare className="w-4 h-4 fill-white" />
                    <span>Chat Store on WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleOpenReviewModal}
                className="whitespace-nowrap"
              >
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                <span>Write a Verified Review</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsReportModalOpen(true)}
                className="text-[#575B66] hover:text-rose-600 hover:bg-rose-50"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report Merchant</span>
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Store Announcement Banner */}
      {seller.announcement && (
        <Card className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50/70 border-amber-200/80 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <h4 className="text-[11px] font-bold text-amber-950 uppercase tracking-wider">
                Store Announcement
              </h4>
              <p className="text-xs sm:text-sm text-[#141519] font-medium mt-0.5 leading-relaxed">
                {seller.announcement}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Navigation Tabs between Store Catalog and Reviews */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'products' | 'reviews')}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="products" className="gap-2">
            <span>Products</span>
            <Badge variant={activeTab === 'products' ? 'default' : 'secondary'} className="px-1.5 py-0">
              {products.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="reviews" className="gap-2">
            <span>Rating &amp; Reviews</span>
            <Badge variant={activeTab === 'reviews' ? 'default' : 'secondary'} className="px-1.5 py-0">
              {ratingStats.totalReviews}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Store Products Catalog */}
        <TabsContent value="products" className="space-y-6 mt-6">
          <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8E929E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                placeholder={`Search within ${seller.shopName}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E929E] hover:text-[#141519] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {uniqueCategories.length > 0 && (
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories ({products.length})</SelectItem>
                    {uniqueCategories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Select value={productSort} onValueChange={(v) => setProductSort(v as any)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="featured">Featured First</SelectItem>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">Price: High to Low</SelectItem>
                  <SelectItem value="name">Product Name (A-Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          {filteredProducts.length === 0 ? (
            <Card className="p-12 text-center space-y-3">
              <Store className="w-10 h-10 text-[#D4D2CB] mx-auto" />
              <h3 className="font-display text-base font-bold text-[#141519]">No matching products found</h3>
              <p className="text-xs sm:text-sm text-[#575B66] max-w-sm mx-auto">
                Try clearing your search query or choosing another category filter.
              </p>
              {(searchQuery || selectedCategory !== 'all') && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                >
                  Reset Filters
                </Button>
              )}
            </Card>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: Merchant Rating and Review System */}
        <TabsContent value="reviews" className="mt-6">
          <div id="reviews-section" className="space-y-8">
            {ratingStats.totalReviews > 0 ? (
              <Card className="rounded-3xl p-6 sm:p-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                  {/* Overall Score */}
                  <div className="text-center lg:text-left space-y-2 border-b lg:border-b-0 lg:border-r border-[#E5E4DF] pb-6 lg:pb-0 lg:pr-8">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E929E]">
                      Overall Merchant Rating
                    </span>
                    <div className="flex items-baseline justify-center lg:justify-start gap-2.5">
                      <span className="font-display text-5xl font-bold text-[#141519] tracking-tight tabular-nums">
                        {ratingStats.averageRating.toFixed(1)}
                      </span>
                      <span className="text-sm text-[#8E929E] font-bold">/ 5.0</span>
                    </div>

                    <div className="flex items-center justify-center lg:justify-start gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-5 h-5 ${
                            star <= Math.round(ratingStats.averageRating)
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-[#EFEEE9] text-[#EFEEE9]'
                          }`}
                        />
                      ))}
                    </div>

                    <p className="text-xs text-[#575B66]">
                      Based on {ratingStats.totalReviews} verified customer{' '}
                      {ratingStats.totalReviews === 1 ? 'review' : 'reviews'}
                    </p>

                    <div className="pt-2">
                      <Button type="button" onClick={handleOpenReviewModal} size="sm">
                        Write a Verified Review
                      </Button>
                    </div>
                  </div>

                  {/* Star Distribution Bars */}
                  <div className="space-y-2 border-b lg:border-b-0 lg:border-r border-[#E5E4DF] pb-6 lg:pb-0 lg:pr-8">
                    <span className="text-xs font-bold text-[#141519] block mb-2">
                      Rating Distribution
                    </span>
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = ratingStats.ratingBreakdown?.[stars] || 0;
                      const pct = (count / ratingStats.totalReviews) * 100;
                      return (
                        <div key={stars} className="flex items-center gap-2 text-xs">
                          <span className="w-12 font-medium text-[#575B66] flex items-center gap-1 shrink-0 tabular-nums">
                            <span>{stars}</span>
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          </span>
                          <div className="flex-1 h-2 bg-[#EFEEE9] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-amber-400 rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-8 text-right font-mono text-[11px] text-[#8E929E] tabular-nums">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Aspect Averages */}
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-[#141519] block mb-1">
                      Customer Experience Breakdown
                    </span>

                    <div className="space-y-2.5 text-xs">
                      {[
                        {
                          label: 'Seller Communication',
                          val: ratingStats.aspectAverages?.communication || ratingStats.averageRating,
                        },
                        {
                          label: 'Customer Service & Help',
                          val: ratingStats.aspectAverages?.service || ratingStats.averageRating,
                        },
                        {
                          label: 'Product Accuracy as Described',
                          val: ratingStats.aspectAverages?.accuracy || ratingStats.averageRating,
                        },
                      ].map((row) => (
                        <div key={row.label}>
                          <div className="flex justify-between text-[#575B66] mb-1">
                            <span>{row.label}</span>
                            <span className="font-bold text-[#141519] tabular-nums">
                              {row.val.toFixed(1)} / 5.0
                            </span>
                          </div>
                          <div className="h-1.5 bg-[#EFEEE9] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0B6B50] rounded-full"
                              style={{ width: `${(row.val / 5) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 text-[11px] text-[#575B66] flex items-center gap-2 bg-[#F8F8F6] p-3 rounded-xl border border-[#E5E4DF]">
                      <ShieldCheck className="w-4 h-4 text-[#0B6B50] shrink-0" />
                      <span>
                        Ratings are verified against real completed WhatsApp orders to prevent manipulation.
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="rounded-3xl p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                  <Star className="w-6 h-6" />
                </div>
                <h3 className="font-display text-base font-bold text-[#141519]">No customer ratings yet</h3>
                <p className="text-xs sm:text-sm text-[#575B66] max-w-sm mx-auto">
                  This store has not received verified customer reviews yet. Ratings appear only after genuine buyers submit feedback.
                </p>
                <div className="pt-2">
                  <Button type="button" onClick={handleOpenReviewModal} size="sm">
                    Write the First Verified Review
                  </Button>
                </div>
              </Card>
            )}

            {/* Reviews List Header & Sorting */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#141519]">
                  Customer Reviews ({reviews.length})
                </h2>
                <p className="text-xs text-[#575B66]">
                  Feedback from buyers who placed orders with {seller.shopName}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#575B66]">Sort by:</span>
                <Select value={reviewSort} onValueChange={handleReviewSortChange}>
                  <SelectTrigger className="w-[195px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="highest">Highest Rated</SelectItem>
                    <SelectItem value="lowest">Lowest Rated</SelectItem>
                    <SelectItem value="verified">Verified Purchases Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {reviews.length === 0 ? (
              <Card className="p-12 text-center space-y-3">
                <MessageCircle className="w-10 h-10 text-[#D4D2CB] mx-auto" />
                <h3 className="font-display text-sm font-bold text-[#141519]">
                  No reviews yet for this merchant
                </h3>
                <p className="text-xs sm:text-sm text-[#575B66] max-w-sm mx-auto">
                  Have you completed a purchase with {seller.shopName}? Enter your Order Reference Code to be the first to leave a verified review.
                </p>
                <Button onClick={handleOpenReviewModal} size="sm" className="mt-2">
                  Write First Review
                </Button>
              </Card>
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
                    <Card key={rev.id} className="p-5 sm:p-6 space-y-4 hover:border-[#D4D2CB] transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-[#F2F1ED] border border-[#E5E4DF] text-[#141519] font-bold text-xs flex items-center justify-center shrink-0 uppercase">
                            {rev.customerName.slice(0, 2)}
                          </div>

                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#141519]">{rev.customerName}</span>
                              {rev.isVerifiedPurchase ? (
                                <Badge variant="emerald" className="text-[10px]">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Verified Purchase</span>
                                </Badge>
                              ) : (
                                <Badge variant="amber" className="text-[10px]">
                                  <Clock className="w-3 h-3" />
                                  <span>Pending Delivery Confirmation</span>
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-[11px] text-[#8E929E] mt-0.5">
                              <span>{dateStr}</span>
                              {rev.orderCode && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono text-[#575B66]">Ref: {rev.orderCode}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-amber-400">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-4 h-4 ${
                                s <= rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'fill-[#EFEEE9] text-[#EFEEE9]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {(rev.communicationRating || rev.serviceRating || rev.accuracyRating) && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {rev.communicationRating && (
                            <Badge variant="secondary" className="font-normal">
                              Communication: <strong className="text-[#141519] ml-0.5">{rev.communicationRating}/5</strong>
                            </Badge>
                          )}
                          {rev.serviceRating && (
                            <Badge variant="secondary" className="font-normal">
                              Customer Service: <strong className="text-[#141519] ml-0.5">{rev.serviceRating}/5</strong>
                            </Badge>
                          )}
                          {rev.accuracyRating && (
                            <Badge variant="secondary" className="font-normal">
                              Accuracy: <strong className="text-[#141519] ml-0.5">{rev.accuracyRating}/5</strong>
                            </Badge>
                          )}
                        </div>
                      )}

                      <p className="text-xs sm:text-sm text-[#141519] leading-relaxed whitespace-pre-line">
                        {rev.comment}
                      </p>

                      {rev.sellerResponse && (
                        <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] space-y-1.5 mt-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#141519]">
                              <Store className="w-3.5 h-3.5 text-[#0B6B50]" />
                              <span>Response from {seller.shopName} (Merchant)</span>
                            </div>
                            {rev.sellerResponseAt && (
                              <span className="text-[10px] text-[#8E929E]">
                                {new Date(rev.sellerResponseAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#575B66] leading-relaxed italic">
                            &ldquo;{rev.sellerResponse}&rdquo;
                          </p>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog: Write a Verified Review */}
      <Dialog open={isReviewModalOpen} onOpenChange={setIsReviewModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="mb-1">
              <Badge variant="emerald">Verified Purchase Review</Badge>
            </div>
            <DialogTitle>Review {seller.shopName}</DialogTitle>
            <DialogDescription>
              Share your real shopping experience with this merchant to guide other buyers.
            </DialogDescription>
          </DialogHeader>

          {reviewError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{reviewError}</span>
            </div>
          )}

          {reviewSuccess && (
            <div className="p-3 bg-[#EBF7F2] border border-[#BFE3D5] rounded-xl text-xs text-[#095741] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0B6B50] shrink-0" />
              <span>{reviewSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSubmitReview} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <Label>
                Order Reference Code <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="text"
                placeholder="e.g. ORD-123456"
                value={reviewForm.orderCode}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, orderCode: e.target.value.toUpperCase() })
                }
                className="font-mono uppercase font-bold"
                required
              />
              <p className="text-[11px] text-[#575B66]">
                Issued during checkout. Confirms your genuine completed purchase with {seller.shopName}.
              </p>

              {recentOrderCodes.length > 0 && !reviewForm.orderCode && (
                <div className="pt-1 flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] text-[#8E929E]">Recent session orders:</span>
                  {recentOrderCodes.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setReviewForm({ ...reviewForm, orderCode: c })}
                      className="font-mono text-[11px] bg-[#F2F1ED] hover:bg-[#E5E4DF] text-[#141519] px-2 py-0.5 rounded-md cursor-pointer font-bold border border-[#E5E4DF]"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>
                  Your Name <span className="text-rose-500">*</span>
                </Label>
                <Input
                  type="text"
                  placeholder="e.g. Amina Mohammed"
                  value={reviewForm.customerName}
                  onChange={(e) => setReviewForm({ ...reviewForm, customerName: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>
                  Your Email <span className="text-rose-500">*</span>
                </Label>
                <Input
                  type="email"
                  placeholder="e.g. amina@example.com"
                  value={reviewForm.customerEmail}
                  onChange={(e) => setReviewForm({ ...reviewForm, customerEmail: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Overall Star Rating Picker */}
            <div className="p-3.5 bg-[#F8F8F6] rounded-2xl border border-[#E5E4DF] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#141519]">
                  Overall Merchant Rating <span className="text-rose-500">*</span>
                </span>
                <span className="font-semibold text-amber-600 tabular-nums">
                  {reviewForm.rating} of 5 Stars
                </span>
              </div>

              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                    className="p-1 hover:scale-110 transition-transform cursor-pointer"
                    title={`${star} star`}
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= reviewForm.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-[#E5E4DF] text-[#D4D2CB]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Detailed Aspect Ratings */}
            <div className="space-y-2.5 pt-1">
              <span className="font-bold text-[#141519] block">
                Rate Specific Experiences (1–5 Stars)
              </span>

              {[
                { key: 'communicationRating' as const, label: 'Seller Communication' },
                { key: 'serviceRating' as const, label: 'Customer Service' },
                { key: 'accuracyRating' as const, label: 'Product Accuracy' },
              ].map((aspect) => (
                <div
                  key={aspect.key}
                  className="flex items-center justify-between bg-[#F8F8F6] p-2.5 rounded-xl border border-[#E5E4DF]"
                >
                  <span className="text-[#575B66] font-medium">{aspect.label}</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, [aspect.key]: s })}
                        className="cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            s <= reviewForm[aspect.key]
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-[#E5E4DF] text-[#D4D2CB]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label>
                Written Feedback <span className="text-rose-500">*</span>
              </Label>
              <Textarea
                rows={4}
                placeholder="Describe your purchase: order handling, delivery packaging, seller responsiveness, and product quality..."
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsReviewModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="emerald" disabled={isSubmittingReview}>
                {isSubmittingReview ? 'Validating & Submitting...' : 'Publish Verified Review'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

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
