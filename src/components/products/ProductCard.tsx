import React, { useState, useEffect } from 'react';
import { ShoppingBag, Check, MapPin, Heart, Images, Scale, CheckCircle, Star, ArrowRight } from 'lucide-react';
import { Product } from '../../types';
import { formatCurrency } from '../../utils/whatsapp';
import { useCart } from '../../context/CartContext';
import { useNavigation } from '../../context/NavigationContext';
import { preferencesStorage } from '../../utils/preferences';

interface ProductCardProps {
  product: Product;
  variant?: 'quick-deal' | 'default';
  onOrderNow?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, variant = 'default', onOrderNow }) => {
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

  const isOutOfStock = product.availabilityStatus === 'out_of_stock' || product.stockQuantity <= 0;
  const isLimitedStock =
    product.availabilityStatus === 'limited_stock' || (!isOutOfStock && product.stockQuantity > 0 && product.stockQuantity <= 3);

  const hasDiscount = product.previousPrice && product.previousPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.previousPrice! - product.price) / product.previousPrice!) * 100)
    : 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    addItem(product.id, 1);
    setIsAdded(true);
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
  };

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const { isComparing: nextState } = preferencesStorage.toggleComparison(product.id);
    setIsComparing(nextState);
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
      if (onOrderNow) {
        onOrderNow(product);
      } else {
        addItem(product.id, 1);
        navigate(`/products/${product.slug || product.id}`);
      }
    };

    return (
      <div
        onClick={handleCardClick}
        className="group flex flex-col bg-white rounded-3xl p-3 sm:p-3.5 border border-stone-200/80 shadow-2xs hover:shadow-md transition-all duration-200 cursor-pointer text-left justify-between"
      >
        <div>
          {/* Light rounded image box as in reference image */}
          <div className="relative aspect-square bg-[#f5f5f7] rounded-2xl p-3 flex items-center justify-center overflow-hidden">
            {!imageError && primaryImage ? (
              <img
                src={primaryImage}
                alt={product.name}
                onError={() => setImageError(true)}
                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-stone-400">
                <ShoppingBag className="w-8 h-8 text-stone-300 mb-1" />
                <span className="text-[10px] text-stone-400 text-center line-clamp-1">{product.name}</span>
              </div>
            )}

            {/* Top Right Wishlist Button */}
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={isWishlisted ? 'Remove from favorites' : 'Add to favorites'}
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-stone-700 shadow-xs flex items-center justify-center transition-all cursor-pointer z-10"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-600'
                }`}
              />
            </button>

            {/* Discount badge if present */}
            {hasDiscount && (
              <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-lg shadow-xs pointer-events-none z-10">
                -{discountPercent}%
              </span>
            )}
          </div>

          {/* Product Title */}
          <h3 className="text-xs sm:text-sm font-bold text-stone-900 line-clamp-1 mt-2.5 group-hover:text-amber-800 transition-colors">
            {product.name}
          </h3>

          {/* Price row: bold black price + strikethrough original */}
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm sm:text-base font-black text-stone-950 tabular-nums">
              {formatCurrency(product.price)}
            </span>
            {product.previousPrice && product.previousPrice > product.price ? (
              <span className="text-xs text-stone-400 line-through tabular-nums">
                {formatCurrency(product.previousPrice)}
              </span>
            ) : (
              <span className="text-xs text-stone-300 line-through tabular-nums">
                {formatCurrency(Math.round(product.price * 1.35))}
              </span>
            )}
          </div>

          {/* Star rating row: ONLY displayed if genuine customer ratings exist */}
          {hasGenuineRating && ratingScore && (
            <div className="flex items-center gap-1.5 mt-1.5">
              <div className="flex items-center text-amber-400">
                {[...Array(Math.min(5, Math.max(1, Math.round(product.seller!.averageRating!))))].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span className="text-xs font-black text-stone-800 ml-0.5">{ratingScore}</span>
              <span className="text-[10px] text-stone-400 font-normal">
                ({product.seller!.totalReviews})
              </span>
            </div>
          )}
        </div>

        {/* Glowing Amber "Order Now" button matching reference */}
        <button
          type="button"
          onClick={handleOrderNowClick}
          className="w-full mt-3 py-2.5 px-4 rounded-full font-black text-xs sm:text-sm text-white bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 shadow-[0_4px_14px_rgba(245,158,11,0.35)] hover:shadow-[0_6px_20px_rgba(245,158,11,0.45)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>Order Now</span>
        </button>
      </div>
    );
  }

  return (
    <div
      onClick={handleCardClick}
      className="group flex flex-col bg-white rounded-2xl border border-stone-200/90 overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer text-left"
    >
      {/* Product Image Slot with clean rounded container & Wishlist heart button */}
      <div className="relative aspect-square sm:aspect-4/3 bg-stone-100 overflow-hidden m-2 sm:m-2.5 rounded-xl">
        {!imageError && primaryImage ? (
          <img
            src={primaryImage}
            alt={product.name}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-stone-400 bg-stone-100">
            <ShoppingBag className="w-8 h-8 sm:w-10 sm:h-10 mb-1 stroke-1 text-stone-300" />
            <span className="text-[11px] font-medium text-stone-400 text-center line-clamp-1">
              {product.name}
            </span>
          </div>
        )}

        {/* Top-Right Action Buttons: Wishlist & Compare */}
        <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
          <button
            type="button"
            onClick={handleToggleCompare}
            aria-label={isComparing ? 'Remove from compare' : 'Compare product'}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full shadow-xs backdrop-blur-xs flex items-center justify-center transition-all cursor-pointer ${
              isComparing
                ? 'bg-purple-600 text-white'
                : 'bg-white/90 hover:bg-white text-stone-600 hover:text-stone-900'
            }`}
            title={isComparing ? 'Comparing (Tap to remove)' : 'Add to product comparison'}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? 'Remove from favorites' : 'Add to favorites'}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/90 hover:bg-white text-stone-700 hover:text-stone-900 shadow-xs backdrop-blur-xs flex items-center justify-center transition-all cursor-pointer"
            title={isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
          >
            <Heart
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-colors ${
                isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-600'
              }`}
            />
          </button>
        </div>

        {/* Status badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 pointer-events-none z-10">
          {hasDiscount && (
            <span className="bg-emerald-600 text-white text-[9px] sm:text-[10px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-md tracking-wide shadow-xs">
              -{discountPercent}%
            </span>
          )}
          {product.isFeatured && (
            <span className="bg-stone-900/90 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-md tracking-wide">
              Featured
            </span>
          )}
          {isOutOfStock ? (
            <span className="bg-rose-900/90 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-md">
              Out of Stock
            </span>
          ) : isLimitedStock ? (
            <span className="bg-amber-600/90 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-md">
              Limited
            </span>
          ) : null}
        </div>

        {/* Multi-image indicator */}
        {totalImages > 1 && (
          <div className="absolute bottom-2 right-2 pointer-events-none z-10">
            <span className="bg-stone-900/80 backdrop-blur-xs text-white text-[9px] font-medium px-1.5 py-0.5 rounded flex items-center gap-1 shadow-xs">
              <Images className="w-3 h-3" />
              <span>{totalImages}</span>
            </span>
          </div>
        )}
      </div>

      {/* Product Details Body */}
      <div className="px-3 sm:px-4 pb-3 sm:pb-4 pt-1 flex flex-col flex-1 justify-between">
        <div>
          {/* Product Name */}
          <h3 className="text-xs sm:text-sm font-bold text-stone-900 group-hover:text-stone-950 line-clamp-1 leading-snug">
            {product.name}
          </h3>

          {/* Subtle sub-label (Series / Category / Merchant) matching reference */}
          <div className="text-[11px] text-stone-500 mt-0.5 line-clamp-1 flex items-center gap-1">
            {product.category?.name ? (
              <span>{product.category.name}</span>
            ) : product.seller?.shopName ? (
              <span onClick={handleSellerClick} className="hover:underline cursor-pointer">
                {product.seller.shopName}
              </span>
            ) : (
              <span>Handcrafted Collection</span>
            )}
          </div>

          {/* Merchant & Location tag */}
          <div className="mt-2 flex items-center gap-1.5 text-[10px] sm:text-[11px] text-stone-500 truncate">
            {product.seller?.shopName && (
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={handleSellerClick}
                  className="font-medium text-stone-700 hover:text-stone-950 hover:underline cursor-pointer truncate max-w-[95px]"
                >
                  {product.seller.shopName}
                </button>
                {product.seller?.approvalStatus === 'approved' && (
                  <span title="Verified Merchant" className="inline-flex">
                    <CheckCircle className="w-3 h-3 text-emerald-600 fill-emerald-100 shrink-0" />
                  </span>
                )}
              </div>
            )}
            {locationDisplay && (
              <>
                <span aria-hidden="true" className="text-stone-300">·</span>
                <span className="inline-flex items-center gap-0.5 text-stone-500 truncate max-w-[110px]">
                  <MapPin className="w-2.5 h-2.5 text-emerald-700 shrink-0" />
                  <span className="truncate">{locationDisplay}</span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Price & Quick Add to Cart Button */}
        <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <span className="text-sm sm:text-base font-extrabold text-stone-900 tabular-nums truncate block">
              {formatCurrency(product.price)}
            </span>
            {product.previousPrice && product.previousPrice > product.price && (
              <span className="text-[10px] text-stone-400 line-through tabular-nums block">
                {formatCurrency(product.previousPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
              isOutOfStock
                ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                : isAdded
                ? 'bg-emerald-700 text-white'
                : 'bg-stone-900 text-white hover:bg-stone-800'
            }`}
            title={isOutOfStock ? 'Item is out of stock' : 'Add to Shopping Cart'}
          >
            {isAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
