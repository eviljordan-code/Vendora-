import React, { useState, useEffect } from 'react';
import { History, ShoppingBag, ArrowLeft, Trash2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigation } from '../context/NavigationContext';
import { preferencesStorage } from '../utils/preferences';
import { api } from '../services/api';
import { Product } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Skeleton } from '@/src/components/ui/skeleton';

export const RecentlyViewedPage: React.FC = () => {
  const { navigate } = useNavigation();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadRecentlyViewed = async () => {
    const ids = preferencesStorage.getRecentlyViewed();
    if (ids.length === 0) {
      setProducts([]);
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.getBatchProducts(ids);
      const map = new Map(res.products.map((p) => [p.id, p]));
      const ordered = ids.map((id) => map.get(id)).filter((p): p is Product => !!p);
      setProducts(ordered);
    } catch (err) {
      console.error('Error fetching recently viewed products:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRecentlyViewed();

    const handleUpdate = () => {
      loadRecentlyViewed();
    };

    window.addEventListener('markethub_recently_viewed_updated', handleUpdate);
    return () => window.removeEventListener('markethub_recently_viewed_updated', handleUpdate);
  }, []);

  const handleClear = () => {
    try {
      localStorage.removeItem('markethub_recently_viewed');
      window.dispatchEvent(new CustomEvent('markethub_recently_viewed_updated', { detail: [] }));
      setProducts([]);
      toast.success('Browsing history cleared');
    } catch (e) {
      console.error(e);
    }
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
            <div className="w-10 h-10 rounded-xl bg-[#EBF7F2] border border-[#BFE3D5] text-[#0B6B50] flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#141519] tracking-tight">
                Recently Viewed
              </h1>
              <p className="text-xs text-[#575B66]">
                Products you have inspected across Vendora stores
              </p>
            </div>
          </div>
        </div>

        {products.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={handleClear}>
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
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
            <History className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[#141519]">
              No recently viewed items
            </h3>
            <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
              As you inspect products across Vendora, your recently visited items will appear here for easy return.
            </p>
          </div>
          <Button type="button" variant="emerald" onClick={() => navigate('/products')}>
            <ShoppingBag className="w-4 h-4" />
            <span>Explore Products</span>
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
