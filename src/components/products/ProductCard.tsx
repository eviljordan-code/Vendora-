import React, { useState, useEffect } from 'react';
import { ShoppingBag, Check, MapPin, Heart, Images, Scale, CheckCircle2, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Product } from '../../types';
import { formatCurrency } from '../../utils/whatsapp';
import { useCart } from '../../context/CartContext';
import { useNavigation } from '../../context/NavigationContext';
import { preferencesStorage } from '../../utils/preferences';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/src/components/ui/tooltip';

interface ProductCardProps {
  product: Product;
  variant?: 'quick-deal' | 'default';
  onOrderNow?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  variant = 'default',
  onOrderNow,
}) => {
  const { addItem } = useCart();
  const { navigate } = useNavigation();
  const [isAdded, setIsAdded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isComparing, setIsComparing] = useState(false);

  useEffect(() => {
    setIsWishlisted(preferencesStorage.isWishlisted(product.id));
    setIsComparing(preferencesStorage.isComparing(product.id));

    const handleWishlistUpdate = () => {
      setIsWishlisted(preferencesStorage.isWishlisted(product.id));
    };
    const handleComparisonUpdate = () => {
      setIsComparing(preferencesStorage.isComparing(product.id));
    };

    window.addEventListener('markethub_wishlist_updated', handleWishlistUpdate);
    window.addEventListener('markethub_comparison_updated', handleComparisonUpdate);
    return () => {
      window.removeEventListener('markethub_wishlist_updated', handleWishlistUpdate);
      window.removeEventListener('markethub_comparison_updated', handleComparisonUpdate);
    };
  }, [product.id]);

  const isOutOfStock =
    product.availabilityStatus === 'out_of_stock' || product.stockQuantity <= 0;
  const isLimitedStock =
    product.availabilityStatus === 'limited_stock' ||
    (!isOutOfStock && product.stockQuantity > 0 && product.stockQuantity <= 3);

  const hasDiscount = Boolean(product.previousPrice && product.previousPrice > product.price);
  const discountPercent = hasDiscount
    ? Math.round(((product.previousPrice! - product.price) / product.previousPrice!) * 100)
    : 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    addItem(product.id, 1);
    setIsAdded(true);
    toast.success(`Added ${product.name} to bag`);
    setTimeout(() => setIsAdded(false), 1400);
  };

  const handleCardClick = () => {
    navigate(`/products/${product.slug || product.id}`);
  };

  const handleSellerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.seller?.slug) {
      navigate(`/shops/${product.seller.slug}`);
    }
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = preferencesStorage.toggleWishlist(product.id);
    setIsWishlisted(updated);
    toast.success(updated ? 'Saved to wishlist' : 'Removed from wishlist');
  };

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const { isComparing: nextState } = preferencesStorage.toggleComparison(product.id);
    setIsComparing(nextState);
    toast.success(nextState ? 'Added to comparison' : 'Removed from comparison');
  };

  const locationDisplay =
    product.city ||
    product.state ||
    product.seller?.city ||
    product.seller?.state ||
    product.seller?.location;

  const primaryImage =
    product.images && product.images.length > 0 ? product.images[0] : product.imageUrl;
  const totalImages = product.images?.length || (product.imageUrl ? 1 : 0);

  if (variant === 'quick-deal') {
    const hasGenuineRating = Boolean(
      product.seller?.averageRating &&
        product.seller.averageRating > 0 &&
        product.seller?.totalReviews &&
        product.seller.totalReviews > 0
    );
    const ratingScore = hasGenuineRating ? product.seller!.averageRating!.toFixed(1) : null;

    const handleOrderNowClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isOutOfStock) return;
      if (onOrderNow) {
        onOrderNow(product);
      } else {
        addItem(product.id, 1);
        navigate(`/products/${product.slug || product.id}`);
      }
    };

    return (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        onClick={handleCardClick}
        className="h-full"
      >
        <Card className="group h-full flex flex-col justify-between p-3 sm:p-4 hover:border-[#D4D2CB] hover:shadow-md transition-all cursor-pointer text-left">
          <div>
            <div className="relative aspect-[4/3] bg-[#F3F2EE] rounded-xl overflow-hidden flex items-center justify-center">
              {!imageError && primaryImage ? (
                <img
                  src={primaryImage}
                  alt={product.name}
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-[#8E929E]">
                  <ShoppingBag className="w-8 h-8 mb-1 stroke-1" />
                  <span className="text-[11px] text-center line-clamp-1">{product.name}</span>
                </div>
              )}

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/92 hover:bg-white text-[#141519] shadow-xs flex items-center justify-center transition-colors z-10"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-[#575B66]'
                      }`}
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{isWishlisted ? 'Saved' : 'Save item'}</TooltipContent>
              </Tooltip>

              {hasDiscount && (
                <span className="absolute top-2.5 left-2.5 bg-[#0B6B50] text-white text-[11px] font-bold px-2 py-0.5 rounded-md shadow-xs z-10 tabular-nums">
                  -{discountPercent}%
                </span>
              )}
            </div>

            <div className="mt-3 space-y-1">
              {product.category?.name && (
                <p className="text-[11px] font-medium text-[#575B66] line-clamp-1">
                  {product.category.name}
                </p>
              )}

              <h3 className="font-display text-sm font-semibold text-[#141519] line-clamp-1 group-hover:text-[#0B6B50] transition-colors">
                {product.name}
              </h3>

              <div className="flex items-baseline gap-2 pt-0.5">
                <span className="font-sans text-base font-semibold text-[#141519] tabular-nums">
                  {formatCurrency(product.price)}
                </span>
                {hasDiscount && (
                  <span className="text-xs text-[#8E929E] line-through tabular-nums">
                    {formatCurrency(product.previousPrice!)}
                  </span>
                )}
              </div>

              {hasGenuineRating && ratingScore && (
                <div className="flex items-center gap-1 pt-0.5 text-xs text-[#575B66]">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  <span className="font-semibold text-[#141519] tabular-nums">{ratingScore}</span>
                  <span>({product.seller!.totalReviews})</span>
                </div>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="emerald"
            disabled={isOutOfStock}
            onClick={handleOrderNowClick}
            className="w-full mt-3.5 h-9.5 text-xs font-semibold"
          >
            {isOutOfStock ? 'Out of Stock' : 'View & Order'}
          </Button>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      onClick={handleCardClick}
      className="h-full"
    >
      <Card className="group h-full flex flex-col justify-between overflow-hidden hover:border-[#D4D2CB] hover:shadow-md transition-all cursor-pointer text-left">
        <div>
          <div className="relative aspect-[4/3] bg-[#F3F2EE] overflow-hidden m-2.5 rounded-xl">
            {!imageError && primaryImage ? (
              <img
                src={primaryImage}
                alt={product.name}
                onError={() => setImageError(true)}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-[#8E929E] bg-[#F3F2EE]">
                <ShoppingBag className="w-8 h-8 mb-1 stroke-1" />
                <span className="text-[11px] font-medium text-center line-clamp-1">
                  {product.name}
                </span>
              </div>
            )}

            {/* Top-right action icons */}
            <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleToggleCompare}
                    aria-label={isComparing ? 'Remove from compare' : 'Compare product'}
                    className={`w-8 h-8 rounded-full shadow-xs backdrop-blur-xs flex items-center justify-center transition-colors ${
                      isComparing
                        ? 'bg-[#141519] text-white'
                        : 'bg-white/92 hover:bg-white text-[#575B66] hover:text-[#141519]'
                    }`}
                  >
                    <Scale className="w-3.5 h-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {isComparing ? 'In comparison' : 'Compare'}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                    className="w-8 h-8 rounded-full bg-white/92 hover:bg-white text-[#575B66] hover:text-[#141519] shadow-xs backdrop-blur-xs flex items-center justify-center transition-colors"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-[#575B66]'
                      }`}
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{isWishlisted ? 'Saved' : 'Save item'}</TooltipContent>
              </Tooltip>
            </div>

            {/* Maximum 1 subtle status indicator */}
            <div className="absolute top-2 left-2 pointer-events-none z-10">
              {hasDiscount ? (
                <span className="bg-[#0B6B50] text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs tabular-nums">
                  -{discountPercent}%
                </span>
              ) : isOutOfStock ? (
                <span className="bg-rose-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                  Out of Stock
                </span>
              ) : isLimitedStock ? (
                <span className="bg-amber-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                  Limited Stock
                </span>
              ) : product.isFeatured ? (
                <span className="bg-[#141519]/88 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md">
                  Featured
                </span>
              ) : null}
            </div>

            {totalImages > 1 && (
              <div className="absolute bottom-2 right-2 pointer-events-none z-10">
                <span className="bg-[#141519]/75 backdrop-blur-xs text-white text-[10px] font-medium px-1.5 py-0.5 rounded-md flex items-center gap-1">
                  <Images className="w-3 h-3" />
                  <span className="tabular-nums">{totalImages}</span>
                </span>
              </div>
            )}
          </div>

          <div className="px-3.5 pt-1 space-y-1">
            {product.category?.name && (
              <p className="text-[11px] font-medium text-[#575B66] line-clamp-1">
                {product.category.name}
              </p>
            )}

            <h3 className="font-display text-sm font-semibold text-[#141519] group-hover:text-[#0B6B50] transition-colors line-clamp-1 leading-snug">
              {product.name}
            </h3>

            {/* Unboxed Merchant & Location Metadata */}
            <div className="flex items-center gap-1.5 text-[11px] text-[#575B66] truncate pt-0.5">
              {product.seller?.shopName && (
                <span className="inline-flex items-center gap-1 min-w-0">
                  <button
                    type="button"
                    onClick={handleSellerClick}
                    className="font-medium text-[#141519] hover:text-[#0B6B50] hover:underline truncate max-w-[115px]"
                  >
                    {product.seller.shopName}
                  </button>
                  {product.seller?.approvalStatus === 'approved' && (
                    <CheckCircle2
                      className="w-3 h-3 text-[#0B6B50] shrink-0"
                      aria-label="Verified Merchant"
                    />
                  )}
                </span>
              )}
              {locationDisplay && (
                <>
                  <span aria-hidden="true" className="text-[#D4D2CB]">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-0.5 truncate max-w-[110px]">
                    <MapPin className="w-2.5 h-2.5 text-[#0B6B50] shrink-0" />
                    <span className="truncate">{locationDisplay}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="px-3.5 pb-3.5 pt-3 mt-3 border-t border-[#F0EFEA] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-sans text-sm sm:text-base font-semibold text-[#141519] tabular-nums block truncate">
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-[11px] text-[#8E929E] line-through tabular-nums block">
                {formatCurrency(product.previousPrice!)}
              </span>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            variant={isOutOfStock ? 'secondary' : isAdded ? 'emerald' : 'default'}
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className="h-9 px-3 shrink-0"
            title={isOutOfStock ? 'Item is out of stock' : 'Add to Bag'}
          >
            {isAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add</span>
              </>
            )}
          </Button>
        </div>
      </Card>
    </motion.div>
  );
};
