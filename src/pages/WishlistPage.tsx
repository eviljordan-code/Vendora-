import React, { useState, useEffect } from 'react';
import { Heart, ShoppingBag, ArrowLeft, Trash2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigation } from '../context/NavigationContext';
import { preferencesStorage } from '../utils/preferences';
import { api } from '../services/api';
import { Product } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Skeleton } from '@/src/components/ui/skeleton';

export const WishlistPage: React.FC = () => {
  const { navigate } = useNavigation();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadWishlist = async () => {
    const ids = preferencesStorage.getWishlist();
    if (ids.length === 0) {
      setProducts([]);
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.getBatchProducts(ids);
      const validProducts = res.products || [];
      if (validProducts.length < ids.length) {
        preferencesStorage.pruneWishlist(validProducts.map((p) => p.id));
      }
      setProducts(validProducts);
    } catch (err) {
      console.error('Error fetching wishlist products:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();

    const handleWishlistChange = () => {
      loadWishlist();
    };

    window.addEventListener('markethub_wishlist_updated', handleWishlistChange);
    return () => window.removeEventListener('markethub_wishlist_updated', handleWishlistChange);
  }, []);

  const handleClearAll = () => {
    preferencesStorage.clearWishlist();
    setProducts([]);
    toast.success('Wishlist cleared');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E4DF]">
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/products')}
            className="-ml-2 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#141519] tracking-tight">
                Saved Wishlist
              </h1>
              <p className="text-xs text-[#575B66] tabular-nums">
                {products.length} saved {products.length === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>
        </div>

        {products.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearAll}
            className="text-rose-600 border-rose-200 hover:bg-rose-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Wishlist</span>
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Card className="p-12 text-center max-w-md mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#F2F1ED] text-[#8E929E] flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[#141519]">
              Your wishlist is empty
            </h3>
            <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
              Tap the heart icon on any product while browsing to bookmark items here.
            </p>
          </div>
          <Button type="button" variant="emerald" onClick={() => navigate('/products')}>
            <ShoppingBag className="w-4 h-4" />
            <span>Discover Products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
