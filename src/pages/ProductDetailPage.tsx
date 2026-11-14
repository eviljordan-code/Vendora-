import React, { useEffect, useState, useMemo } from 'react';
import {
  ArrowLeft,
  ShoppingBag,
  Check,
  ShieldCheck,
  Store,
  MessageSquare,
  ExternalLink,
  Plus,
  Minus,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  X,
  Heart,
  Images,
  Truck,
  RotateCcw,
  Star,
  Scale,
  Share2,
  Flag,
  CheckCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { Product } from '../types';
import { formatCurrency, buildWhatsappUrl } from '../utils/whatsapp';
import { useCart } from '../context/CartContext';
import { useNavigation } from '../context/NavigationContext';
import { useLocation } from '../context/LocationContext';
import { preferencesStorage } from '../utils/preferences';
import { ProductCard } from '../components/products/ProductCard';
import { ReportModal } from '../components/common/ReportModal';

export const ProductDetailPage: React.FC<{ slugOrId: string }> = ({ slugOrId }) => {
  const { addItem } = useCart();
  const { navigate } = useNavigation();
  const { location: userLoc } = useLocation();

  const [product, setProduct] = useState<Product | null>(null);
  const [otherProducts, setOtherProducts] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'merchant' | 'guarantee'>('details');

  // Load product & track recent view + analytics
  useEffect(() => {
    async function loadProduct() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.getProduct(slugOrId);
        setProduct(res.product);
        setOtherProducts(res.otherProducts);
        setQuantity(1);
        setIsWishlisted(preferencesStorage.isWishlisted(res.product.id));
        setIsComparing(preferencesStorage.isComparing(res.product.id));

        // Track Recently Viewed for buyer
        preferencesStorage.addRecentlyViewed(res.product.id);

        // Track Product View analytics event
        api.trackAnalyticsEvent({
          eventType: 'product_view',
          sellerId: res.product.sellerId,
          productId: res.product.id,
          productName: res.product.name,
          visitorId: preferencesStorage.getVisitorId(),
        }).catch(() => null);
      } catch (err: any) {
        setError(err.message || 'Product not found');
      } finally {
        setIsLoading(false);
      }
    }
    loadProduct();
  }, [slugOrId]);

  // Listen for permanent deletion event
  useEffect(() => {
    const handleDeleted = (e: any) => {
      const deletedId = e.detail?.id;
      if (deletedId && product?.id === deletedId) {
        setProduct(null);
        setError('This product has been permanently deleted.');
      } else if (deletedId) {
        setOtherProducts((prev) => prev.filter((p) => p.id !== deletedId));
      }
    };
    window.addEventListener('vendora-product-deleted', handleDeleted);
    return () => window.removeEventListener('vendora-product-deleted', handleDeleted);
  }, [product?.id]);

  // Normalize images unconditionally
  const productImages = useMemo(() => {
    if (!product) return [];
    if (Array.isArray(product.images) && product.images.length > 0) {
      const valid = product.images.filter((img) => typeof img === 'string' && img.trim().length > 0);
      if (valid.length > 0) return valid;
    }
    if (product.imageUrl && product.imageUrl.trim().length > 0) {
      return [product.imageUrl];
    }
    return [];
  }, [product]);

  // Reset index when product changes
  useEffect(() => {
    setSelectedImageIndex(0);
    setFailedImages({});
  }, [product?.id]);

  // Lightbox keyboard listener
  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLightboxOpen(false);
      if (e.key === 'ArrowLeft') {
        setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : productImages.length - 1));
      }
      if (e.key === 'ArrowRight') {
        setSelectedImageIndex((prev) => (prev < productImages.length - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLightboxOpen, productImages.length]);

  const handlePrevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : productImages.length - 1));
  };

  const handleNextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedImageIndex((prev) => (prev < productImages.length - 1 ? prev + 1 : 0));
  };

  const handleToggleWishlist = () => {
    if (!product) return;
    const nextState = preferencesStorage.toggleWishlist(product.id);
    setIsWishlisted(nextState);
  };

  const handleToggleCompare = () => {
    if (!product) return;
    const nextState = preferencesStorage.toggleComparison(product.id);
    setIsComparing(nextState.isComparing);
  };

  const handleShare = async () => {
    if (!product) return;
    const shareUrl = window.location.href;
    const shareData = {
      title: product.name,
      text: `Check out ${product.name} on Vendora for ${formatCurrency(product.price)}!`,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // Fallback to clipboard if user cancels or share fails
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareToast('Product link copied to clipboard!');
      setTimeout(() => setShareToast(null), 3000);
    } catch {
      setShareToast('Unable to copy link.');
      setTimeout(() => setShareToast(null), 3000);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="animate-pulse space-y-8">
          <div className="h-6 w-32 bg-stone-200 rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="aspect-square bg-stone-200 rounded-3xl" />
            <div className="space-y-4">
              <div className="h-8 bg-stone-200 rounded-xl w-3/4" />
              <div className="h-6 bg-stone-200 rounded-xl w-1/4" />
              <div className="h-32 bg-stone-200 rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-stone-900">Product Not Found</h2>
        <p className="text-xs text-stone-500 mt-2">
          This product may have been removed, sold out, or belongs to an unapproved seller.
        </p>
        <button
          onClick={() => navigate('/products')}
          className="mt-6 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Return to Marketplace Catalog
        </button>
      </div>
    );
  }

  const isOutOfStock = product.availabilityStatus === 'out_of_stock' || product.stockQuantity <= 0;
  const seller = product.seller;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem(product.id, quantity);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1400);
  };

  const directInquiryMessage = `Hello ${seller?.shopName || 'Seller'}! I am inquiring about "${product.name}" listed at ${formatCurrency(product.price)} on Vendora.\n\nProduct Link: ${window.location.origin}/products/${product.slug || product.id}\n\nIs this available in stock?`;
  const directWhatsapp = seller?.whatsappNumber
    ? buildWhatsappUrl(seller.whatsappNumber, directInquiryMessage)
    : null;

  const locationDisplay = [
    product.city || seller?.city,
    product.state || seller?.state,
    'Nigeria',
  ]
    .filter(Boolean)
    .join(', ');

  const discountPct =
    product.previousPrice && product.previousPrice > product.price
      ? Math.round(((product.previousPrice - product.price) / product.previousPrice) * 100)
      : 0;

  const handleWhatsappClick = () => {
    api.trackAnalyticsEvent({
      eventType: 'whatsapp_click',
      sellerId: product.sellerId,
      productId: product.id,
      productName: product.name,
      visitorId: preferencesStorage.getVisitorId(),
    }).catch(() => null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-10">
      {/* Toast Notification */}
      {shareToast && (
        <div className="fixed top-20 right-4 z-50 bg-stone-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-stone-800 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{shareToast}</span>
        </div>
      )}

      {/* Top Header: Back navigation & Buyer Action Tools */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1 as any || '/products')}
          className="flex items-center gap-2 text-xs font-bold text-stone-700 hover:text-stone-950 transition-colors cursor-pointer p-2 rounded-xl hover:bg-stone-100"
          title="Back to previous page"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          {/* Compare Button */}
          <button
            type="button"
            onClick={handleToggleCompare}
            title={isComparing ? 'Remove from product comparison' : 'Add to product comparison'}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${
              isComparing
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 hover:text-stone-950 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span className="hidden sm:inline">{isComparing ? 'Comparing' : 'Compare'}</span>
          </button>

          {/* Share Button */}
          <button
            type="button"
            onClick={handleShare}
            title="Share product link"
            className="px-3 py-2 rounded-xl text-xs font-bold bg-white text-stone-700 hover:text-stone-950 border border-stone-200 hover:bg-stone-50 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Report Button */}
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            title="Report this product listing"
            className="p-2 rounded-xl text-xs font-bold bg-white text-stone-500 hover:text-rose-600 border border-stone-200 hover:bg-rose-50 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Flag className="w-4 h-4" />
            <span className="sr-only">Report</span>
          </button>

          {/* Wishlist Button */}
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? 'Remove from favorites' : 'Add to favorites'}
            className="w-10 h-10 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
          >
            <Heart
              className={`w-5 h-5 transition-colors ${
                isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-700'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Main Two-Column PDP Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-start">
        {/* Left Column: Rounded Image Container + Thumbnails */}
        <div className="space-y-4">
          <div className="bg-stone-50 rounded-3xl border border-stone-200/90 overflow-hidden shadow-xs relative select-none">
            <div className="relative aspect-square sm:aspect-4/3 flex items-center justify-center overflow-hidden">
              {productImages.length > 0 && !failedImages[selectedImageIndex] ? (
                <img
                  src={productImages[selectedImageIndex]}
                  alt={`${product.name} - View ${selectedImageIndex + 1}`}
                  onError={() => setFailedImages((prev) => ({ ...prev, [selectedImageIndex]: true }))}
                  onClick={() => setIsLightboxOpen(true)}
                  className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 hover:scale-102"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-stone-400 bg-stone-100">
                  <ShoppingBag className="w-16 h-16 stroke-1 mb-2 text-stone-300" />
                  <span className="text-xs font-medium text-stone-500">No Image Available</span>
                </div>
              )}

              {/* Prev / Next controls */}
              {productImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-stone-900/70 hover:bg-stone-900 text-white flex items-center justify-center shadow-md backdrop-blur-xs transition-opacity cursor-pointer opacity-80 hover:opacity-100 z-10"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-stone-900/70 hover:bg-stone-900 text-white flex items-center justify-center shadow-md backdrop-blur-xs transition-opacity cursor-pointer opacity-80 hover:opacity-100 z-10"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>

                  <div className="absolute bottom-3 left-3 pointer-events-none z-10">
                    <span className="bg-stone-900/80 backdrop-blur-xs text-white text-[11px] font-medium px-2.5 py-1 rounded-full shadow-xs flex items-center gap-1.5">
                      <Images className="w-3.5 h-3.5" />
                      <span>
                        {selectedImageIndex + 1} / {productImages.length}
                      </span>
                    </span>
                  </div>
                </>
              )}

              {/* Zoom button */}
              {productImages.length > 0 && !failedImages[selectedImageIndex] && (
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(true)}
                  aria-label="Zoom full resolution"
                  className="absolute top-3 right-3 p-2 rounded-xl bg-white/90 hover:bg-white text-stone-800 backdrop-blur-xs shadow-xs transition-colors cursor-pointer z-10"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Thumbnails row */}
          {productImages.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
              {productImages.map((imgUrl, idx) => {
                const isActive = idx === selectedImageIndex;
                const hasFailed = failedImages[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-18 h-18 shrink-0 rounded-2xl overflow-hidden border-2 transition-all cursor-pointer bg-stone-100 ${
                      isActive
                        ? 'border-stone-900 ring-2 ring-stone-900/20 shadow-xs scale-102'
                        : 'border-stone-200 opacity-60 hover:opacity-100'
                    }`}
                  >
                    {!hasFailed ? (
                      <img
                        src={imgUrl}
                        alt={`Thumbnail ${idx + 1}`}
                        onError={() => setFailedImages((prev) => ({ ...prev, [idx]: true }))}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-400 bg-stone-50">
                        <ShoppingBag className="w-5 h-5 stroke-1" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Title, Price, Options, Tabs & Checkout */}
        <div className="space-y-6">
          {/* Title and Price Header */}
          <div>
            <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5">
              {product.category?.name && <span>{product.category.name}</span>}
              {seller && (
                <>
                  <span>·</span>
                  <button
                    onClick={() => navigate(`/shops/${seller.slug}`)}
                    className="font-medium text-stone-800 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Store className="w-3.5 h-3.5 text-stone-500" />
                    <span>{seller.shopName}</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
                {product.name}
              </h1>

              <div className="text-right sm:shrink-0">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-stone-900 tabular-nums">
                    {formatCurrency(product.price)}
                  </span>
                  {discountPct > 0 && (
                    <span className="text-xs font-extrabold text-white bg-rose-600 px-2 py-0.5 rounded-full shadow-2xs">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>
                {product.previousPrice && product.previousPrice > product.price && (
                  <span className="block text-xs text-stone-400 line-through tabular-nums mt-0.5">
                    Orig. {formatCurrency(product.previousPrice)}
                  </span>
                )}
              </div>
            </div>

            {/* In stock / limited stock / availability badge */}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              {isOutOfStock ? (
                <span className="text-rose-700 font-bold bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  Out of Stock
                </span>
              ) : product.availabilityStatus === 'limited_stock' ? (
                <span className="text-amber-800 font-bold bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  Limited Stock ({product.stockQuantity} remaining)
                </span>
              ) : (
                <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  In Stock ({product.stockQuantity} units available)
                </span>
              )}

              {locationDisplay && (
                <span className="text-stone-500 flex items-center gap-1 text-[11px]">
                  <MapPin className="w-3 h-3 text-emerald-700" />
                  <span>{locationDisplay}</span>
                </span>
              )}
            </div>
          </div>

          {/* Seller Preview Card with Visit Merchant Store / More from this Seller */}
          {seller && (
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-stone-900 text-white flex items-center justify-center font-bold text-base shrink-0 overflow-hidden border border-stone-200">
                  {seller.logoUrl ? (
                    <img
                      src={seller.logoUrl}
                      alt={seller.shopName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-900">{seller.shopName}</span>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-100">
                      <ShieldCheck className="w-3 h-3" />
                      Verified Merchant
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-500">
                    {seller.averageRating && seller.totalReviews && seller.totalReviews > 0 ? (
                      <>
                        <span className="flex items-center gap-1 text-amber-500 font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{seller.averageRating.toFixed(1)}</span>
                        </span>
                        <span>·</span>
                        <span>{seller.totalReviews} {seller.totalReviews === 1 ? 'review' : 'reviews'}</span>
                        {seller.city && <span>·</span>}
                      </>
                    ) : null}
                    {seller.city && (
                      <span className="text-stone-600">{seller.city}, {seller.state || 'Nigeria'}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => navigate(`/shops/${seller.slug}`)}
                  className="px-3.5 py-2 text-xs font-bold text-stone-900 bg-white hover:bg-stone-100 border border-stone-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  <Store className="w-3.5 h-3.5 text-stone-700" />
                  <span>Visit Merchant Store</span>
                  <ExternalLink className="w-3 h-3 text-stone-400" />
                </button>
              </div>
            </div>
          )}

          {/* Interactive Tabbed Section (Details | Seller & Reviews | Authenticity) */}
          <div className="border-t border-b border-stone-200 py-4">
            <div className="flex items-center gap-6 border-b border-stone-100 pb-2 text-xs sm:text-sm font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`relative pb-2 cursor-pointer transition-colors ${
                  activeTab === 'details' ? 'text-stone-900' : 'text-stone-400 hover:text-stone-700'
                }`}
              >
                <span>Details</span>
                {activeTab === 'details' && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-stone-900 rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('merchant')}
                className={`relative pb-2 cursor-pointer transition-colors ${
                  activeTab === 'merchant' ? 'text-stone-900' : 'text-stone-400 hover:text-stone-700'
                }`}
              >
                <span>Seller &amp; Pickup</span>
                {activeTab === 'merchant' && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-stone-900 rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('guarantee')}
                className={`relative pb-2 cursor-pointer transition-colors ${
                  activeTab === 'guarantee' ? 'text-stone-900' : 'text-stone-400 hover:text-stone-700'
                }`}
              >
                <span>Authenticity</span>
                {activeTab === 'guarantee' && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-stone-900 rounded-full" />
                )}
              </button>
            </div>

            <div className="pt-3 text-xs sm:text-sm text-stone-600 leading-relaxed">
              {activeTab === 'details' && (
                <div className="space-y-2">
                  <p className="whitespace-pre-line">{product.description}</p>
                </div>
              )}

              {activeTab === 'merchant' && (
                <div className="space-y-3">
                  {seller ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-stone-900 text-sm">{seller.shopName}</span>
                          {seller.averageRating && seller.totalReviews && seller.totalReviews > 0 ? (
                            <div className="flex items-center gap-1.5 text-xs text-amber-500 font-bold mt-0.5">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              <span>{seller.averageRating.toFixed(1)} / 5.0</span>
                              <span className="text-stone-400 font-normal">({seller.totalReviews} customer reviews)</span>
                            </div>
                          ) : (
                            <div className="text-xs text-stone-400 mt-0.5">No customer ratings yet</div>
                          )}
                        </div>
                        <button
                          onClick={() => navigate(`/shops/${seller.slug}`)}
                          className="px-3 py-1.5 text-xs font-bold text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>Visit Store</span>
                          <ExternalLink className="w-3 h-3 text-stone-500" />
                        </button>
                      </div>
                      <p className="text-xs text-stone-500">{seller.description}</p>
                      <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verified Merchant WhatsApp: +{seller.whatsappNumber}</span>
                      </div>
                      <div className="pt-1">
                        <button
                          onClick={() => navigate(`/shops/${seller.slug}#reviews`)}
                          className="text-xs font-semibold text-stone-800 underline hover:text-stone-950 flex items-center gap-1 cursor-pointer"
                        >
                          <span>Read all merchant customer reviews &rarr;</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p>Direct independent merchant listing.</p>
                  )}
                </div>
              )}

              {activeTab === 'guarantee' && (
                <div className="space-y-2">
                  <p>
                    Artisans on Vendora are verified on WhatsApp. Inspect specifications, arrange delivery, and pay directly as agreed.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/faq')}
                    className="text-xs font-semibold text-stone-900 underline hover:text-stone-700 cursor-pointer block pt-1"
                  >
                    Read Buyer &amp; Payment FAQ &rarr;
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Quantity selector */}
          <div className="flex items-center gap-4">
            <span className="text-xs font-bold text-stone-700">Quantity:</span>
            <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden bg-stone-50">
              <button
                type="button"
                disabled={quantity <= 1 || isOutOfStock}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 hover:bg-stone-200 text-stone-600 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-12 text-center text-xs font-extrabold text-stone-900 tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                disabled={quantity >= product.stockQuantity || isOutOfStock}
                onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
                className="p-2.5 hover:bg-stone-200 text-stone-600 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Primary Action Button (Add to cart matching full-width CTA in reference) */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className={`w-full py-4 px-6 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
                isOutOfStock
                  ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  : isAdded
                  ? 'bg-emerald-700 text-white'
                  : 'bg-stone-900 text-white hover:bg-stone-800 active:bg-black'
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Added to Shopping Cart!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to cart</span>
                </>
              )}
            </button>

            {/* Direct WhatsApp chat button */}
            {directWhatsapp?.isValid && (
              <a
                href={directWhatsapp.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsappClick}
                className="w-full py-3.5 px-5 rounded-2xl text-xs font-bold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>Ask Seller on WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Related Products from Merchant or Category */}
      {otherProducts.length > 0 && (
        <div className="pt-12 border-t border-stone-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                More from this Seller {seller?.shopName ? `(${seller.shopName})` : ''}
              </h2>
              <p className="text-xs text-stone-500">Discover all active products handcrafted by this merchant</p>
            </div>
            {seller && (
              <button
                onClick={() => navigate(`/shops/${seller.slug}`)}
                className="px-3.5 py-1.5 text-xs font-bold text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Store className="w-3.5 h-3.5 text-stone-700" />
                <span>Visit Merchant Store</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {otherProducts.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Lightbox Viewer */}
      {isLightboxOpen && productImages.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6"
          onClick={() => setIsLightboxOpen(false)}
        >
          <div className="flex items-center justify-between text-white w-full max-w-6xl mx-auto pb-3 border-b border-stone-800">
            <span className="text-sm font-semibold text-stone-200 line-clamp-1">{product.name}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsLightboxOpen(false);
              }}
              className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {productImages.length > 1 && (
              <button
                type="button"
                onClick={handlePrevImage}
                className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-stone-800/80 hover:bg-stone-700 text-white flex items-center justify-center shadow-lg cursor-pointer z-10"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={productImages[selectedImageIndex]}
              alt=""
              className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl"
              referrerPolicy="no-referrer"
            />

            {productImages.length > 1 && (
              <button
                type="button"
                onClick={handleNextImage}
                className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-stone-800/80 hover:bg-stone-700 text-white flex items-center justify-center shadow-lg cursor-pointer z-10"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Report Modal */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportType="product"
        targetId={product.id}
        targetName={product.name}
      />
    </div>
  );
};
