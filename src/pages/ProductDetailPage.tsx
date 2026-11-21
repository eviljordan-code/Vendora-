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
  Star,
  Scale,
  Share2,
  Flag,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api';
import { StoreAvatar } from '@/src/components/StoreAvatar';
import { Product } from '../types';
import { formatCurrency, buildWhatsappUrl } from '../utils/whatsapp';
import { useCart } from '../context/CartContext';
import { useNavigation } from '../context/NavigationContext';
import { preferencesStorage } from '../utils/preferences';
import { ProductCard } from '../components/products/ProductCard';
import { ReportModal } from '../components/common/ReportModal';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Skeleton } from '@/src/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/src/components/ui/tabs';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/src/components/ui/tooltip';

export const ProductDetailPage: React.FC<{ slugOrId: string }> = ({ slugOrId }) => {
  const { addItem } = useCart();
  const { navigate } = useNavigation();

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

        preferencesStorage.addRecentlyViewed(res.product.id);

        api
          .trackAnalyticsEvent({
            eventType: 'product_view',
            sellerId: res.product.sellerId,
            productId: res.product.id,
            productName: res.product.name,
            visitorId: preferencesStorage.getVisitorId(),
          })
          .catch(() => null);
      } catch (err: any) {
        setError(err.message || 'Product not found');
      } finally {
        setIsLoading(false);
      }
    }
    loadProduct();
  }, [slugOrId]);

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

  useEffect(() => {
    setSelectedImageIndex(0);
    setFailedImages({});
  }, [product?.id]);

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
    toast.success(nextState ? 'Saved to wishlist' : 'Removed from wishlist');
  };

  const handleToggleCompare = () => {
    if (!product) return;
    const nextState = preferencesStorage.toggleComparison(product.id);
    setIsComparing(nextState.isComparing);
    toast.success(nextState.isComparing ? 'Added to comparison' : 'Removed from comparison');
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
      } catch {
        // Fallback
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Product link copied to clipboard');
    } catch {
      toast.error('Unable to copy link in this browser');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Skeleton className="h-8 w-32" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <Skeleton className="lg:col-span-7 aspect-[4/3] rounded-3xl" />
          <div className="lg:col-span-5 space-y-4">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-7 w-1/3" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <Card className="p-8 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#141519]">Product Not Found</h2>
          <p className="text-xs sm:text-sm text-[#575B66]">
            This product may have been removed, sold out, or belongs to an inactive storefront.
          </p>
          <Button type="button" onClick={() => navigate('/products')}>
            Return to Marketplace Catalog
          </Button>
        </Card>
      </div>
    );
  }

  const isOutOfStock =
    product.availabilityStatus === 'out_of_stock' || product.stockQuantity <= 0;
  const seller = product.seller;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem(product.id, quantity);
    setIsAdded(true);
    toast.success(`Added ${quantity} × ${product.name} to bag`);
    setTimeout(() => setIsAdded(false), 1400);
  };

  const directInquiryMessage = `Hello ${seller?.shopName || 'Seller'}! I am inquiring about "${product.name}" listed at ${formatCurrency(product.price)} on Vendora.\n\nProduct Link: ${window.location.origin}/products/${product.slug || product.id}\n\nIs this available in stock?`;
  const directWhatsapp = seller?.whatsappNumber
    ? buildWhatsappUrl(seller.whatsappNumber, directInquiryMessage)
    : null;

  const locationDisplay = [product.city || seller?.city, product.state || seller?.state, 'Nigeria']
    .filter(Boolean)
    .join(', ');

  const discountPct =
    product.previousPrice && product.previousPrice > product.price
      ? Math.round(((product.previousPrice - product.price) / product.previousPrice) * 100)
      : 0;

  const handleWhatsappClick = () => {
    api
      .trackAnalyticsEvent({
        eventType: 'whatsapp_click',
        sellerId: product.sellerId,
        productId: product.id,
        productName: product.name,
        visitorId: preferencesStorage.getVisitorId(),
      })
      .catch(() => null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-12">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1 as any || '/products')}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={isComparing ? 'default' : 'outline'}
            size="sm"
            onClick={handleToggleCompare}
          >
            <Scale className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isComparing ? 'Comparing' : 'Compare'}</span>
          </Button>

          <Button type="button" variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share</span>
          </Button>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => setIsReportModalOpen(true)}
                aria-label="Report listing"
                className="text-[#575B66] hover:text-rose-600"
              >
                <Flag className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Report listing</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={handleToggleWishlist}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              >
                <Heart
                  className={`w-4 h-4 ${
                    isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-[#575B66]'
                  }`}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{isWishlisted ? 'Saved' : 'Save item'}</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Main Two-Column PDP Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Sticky Media Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <Card className="overflow-hidden relative select-none bg-[#F3F2EE]">
            <div className="relative aspect-square sm:aspect-[4/3] flex items-center justify-center overflow-hidden">
              {productImages.length > 0 && !failedImages[selectedImageIndex] ? (
                <img
                  src={productImages[selectedImageIndex]}
                  alt={`${product.name} - View ${selectedImageIndex + 1}`}
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [selectedImageIndex]: true }))
                  }
                  onClick={() => setIsLightboxOpen(true)}
                  className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 hover:scale-[1.02]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#8E929E]">
                  <ShoppingBag className="w-16 h-16 stroke-1 mb-2" />
                  <span className="text-xs font-medium">No Image Available</span>
                </div>
              )}

              {productImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#141519]/75 hover:bg-[#141519] text-white flex items-center justify-center shadow-md backdrop-blur-xs z-10"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#141519]/75 hover:bg-[#141519] text-white flex items-center justify-center shadow-md backdrop-blur-xs z-10"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>

                  <div className="absolute bottom-3 left-3 pointer-events-none z-10">
                    <span className="bg-[#141519]/80 backdrop-blur-xs text-white text-xs font-medium px-2.5 py-1 rounded-lg flex items-center gap-1.5 tabular-nums">
                      <Images className="w-3.5 h-3.5" />
                      <span>
                        {selectedImageIndex + 1} / {productImages.length}
                      </span>
                    </span>
                  </div>
                </>
              )}

              {productImages.length > 0 && !failedImages[selectedImageIndex] && (
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(true)}
                  aria-label="Zoom full resolution"
                  className="absolute top-3 right-3 p-2.5 rounded-xl bg-white/92 hover:bg-white text-[#141519] backdrop-blur-xs shadow-xs z-10"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              )}
            </div>
          </Card>

          {productImages.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
              {productImages.map((imgUrl, idx) => {
                const isActive = idx === selectedImageIndex;
                const hasFailed = failedImages[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-18 h-18 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-[#F3F2EE] ${
                      isActive
                        ? 'border-[#0B6B50] ring-2 ring-[#0B6B50]/20'
                        : 'border-[#E5E4DF] opacity-65 hover:opacity-100'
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
                      <div className="w-full h-full flex items-center justify-center text-[#8E929E]">
                        <ShoppingBag className="w-5 h-5 stroke-1" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Purchase & Storefront Module */}
        <div className="lg:col-span-5">
          <Card className="p-6 sm:p-7 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#575B66]">
                {product.category?.name && <span>{product.category.name}</span>}
                {seller && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => navigate(`/shops/${seller.slug}`)}
                      className="font-semibold text-[#141519] hover:text-[#0B6B50] hover:underline inline-flex items-center gap-1"
                    >
                      <Store className="w-3.5 h-3.5 text-[#0B6B50]" />
                      <span>{seller.shopName}</span>
                    </button>
                  </>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-sans text-2xl sm:text-3xl font-semibold text-[#141519] tabular-nums">
                  {formatCurrency(product.price)}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="text-sm text-[#8E929E] line-through tabular-nums">
                      {formatCurrency(product.previousPrice!)}
                    </span>
                    <Badge variant="emerald">Save {discountPct}%</Badge>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                {isOutOfStock ? (
                  <Badge variant="destructive">Out of Stock</Badge>
                ) : product.availabilityStatus === 'limited_stock' ? (
                  <Badge variant="amber">
                    Limited Stock ({product.stockQuantity} remaining)
                  </Badge>
                ) : (
                  <Badge variant="emerald">
                    In Stock ({product.stockQuantity} available)
                  </Badge>
                )}

                {locationDisplay && (
                  <span className="text-[#575B66] inline-flex items-center gap-1 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-[#0B6B50]" />
                    <span>{locationDisplay}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Seller Summary Strip */}
            {seller && (
              <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E5E4DF] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <StoreAvatar
                    src={seller.logoUrl}
                    alt={seller.shopName}
                    className="w-11 h-11 rounded-xl bg-white border border-[#E5E4DF] flex items-center justify-center shrink-0 overflow-hidden"
                    iconClassName="w-5 h-5 text-[#575B66]"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-xs sm:text-sm font-bold text-[#141519] truncate">
                        {seller.shopName}
                      </span>
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0B6B50] shrink-0" />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#575B66] mt-0.5">
                      {seller.averageRating && seller.totalReviews && seller.totalReviews > 0 ? (
                        <>
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span className="font-bold text-[#141519] tabular-nums">
                            {seller.averageRating.toFixed(1)}
                          </span>
                          <span>({seller.totalReviews})</span>
                          {seller.city && <span>·</span>}
                        </>
                      ) : null}
                      {seller.city && (
                        <span className="truncate">
                          {seller.city}, {seller.state || 'Nigeria'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/shops/${seller.slug}`)}
                  className="shrink-0"
                >
                  <span>Visit Store</span>
                  <ExternalLink className="w-3 h-3" />
                </Button>
              </div>
            )}

            {/* Quantity & Checkout CTAs */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#575B66]">Quantity</span>
                <div className="flex items-center border border-[#E5E4DF] rounded-xl overflow-hidden bg-[#F8F8F6]">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 hover:bg-[#E5E4DF] text-[#141519] disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-11 text-center text-xs font-bold text-[#141519] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= product.stockQuantity || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
                    className="p-2.5 hover:bg-[#E5E4DF] text-[#141519] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <Button
                type="button"
                variant={isOutOfStock ? 'secondary' : isAdded ? 'emerald' : 'default'}
                size="xl"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className="w-full"
              >
                {isAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Shopping Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isOutOfStock ? 'Out of Stock' : 'Add to Shopping Bag'}</span>
                  </>
                )}
              </Button>

              {directWhatsapp?.isValid && (
                <Button asChild variant="outline" size="lg" className="w-full">
                  <a
                    href={directWhatsapp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleWhatsappClick}
                  >
                    <MessageSquare className="w-4 h-4 text-[#0B6B50]" />
                    <span>Ask Seller on WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#8E929E]" />
                  </a>
                </Button>
              )}
            </div>

            {/* Product Details Tabs */}
            <Tabs defaultValue="details" className="pt-2 border-t border-[#E5E4DF]">
              <TabsList className="w-full grid grid-cols-3">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="merchant">Seller &amp; Pickup</TabsTrigger>
                <TabsTrigger value="guarantee">Authenticity</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
                <p className="whitespace-pre-line">{product.description}</p>
              </TabsContent>

              <TabsContent value="merchant" className="text-xs sm:text-sm text-[#575B66] space-y-3">
                {seller ? (
                  <>
                    <p>{seller.description}</p>
                    <div className="text-xs text-[#0B6B50] font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Verified WhatsApp: +{seller.whatsappNumber}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/shops/${seller.slug}#reviews`)}
                      className="text-xs font-semibold text-[#141519] hover:text-[#0B6B50] underline"
                    >
                      Read all verified merchant reviews →
                    </button>
                  </>
                ) : (
                  <p>Direct independent merchant listing.</p>
                )}
              </TabsContent>

              <TabsContent value="guarantee" className="text-xs sm:text-sm text-[#575B66] space-y-2.5 leading-relaxed">
                <p>
                  Merchants on Vendora are verified on WhatsApp. Inspect specifications directly with the seller, arrange pickup or nationwide delivery, and pay directly as agreed.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/faq')}
                  className="text-xs font-semibold text-[#0B6B50] underline"
                >
                  Read Buyer &amp; Fulfillment FAQ →
                </button>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </div>

      {/* More From Seller */}
      {otherProducts.length > 0 && (
        <section className="pt-10 border-t border-[#E5E4DF] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#141519]">
                More from {seller?.shopName || 'this Seller'}
              </h2>
              <p className="text-xs sm:text-sm text-[#575B66]">
                Other items crafted or stocked by this merchant
              </p>
            </div>
            {seller && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate(`/shops/${seller.slug}`)}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Visit Storefront</span>
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {otherProducts.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox */}
      {isLightboxOpen && productImages.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#141519]/95 flex flex-col justify-between p-4 sm:p-6"
          onClick={() => setIsLightboxOpen(false)}
        >
          <div className="flex items-center justify-between text-white w-full max-w-6xl mx-auto pb-3 border-b border-white/10">
            <span className="font-display text-sm font-semibold text-stone-200 line-clamp-1">
              {product.name}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsLightboxOpen(false);
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              aria-label="Close lightbox"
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
                className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center z-10"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={productImages[selectedImageIndex]}
              alt={product.name}
              className="max-h-[78vh] max-w-full object-contain rounded-2xl shadow-2xl"
              referrerPolicy="no-referrer"
            />

            {productImages.length > 1 && (
              <button
                type="button"
                onClick={handleNextImage}
                className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center z-10"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      )}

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
