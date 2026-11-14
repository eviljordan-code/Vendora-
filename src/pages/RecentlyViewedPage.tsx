import React, { useState, useEffect } from 'react';
import { History, ShoppingBag, ArrowLeft, Trash2, ArrowRight } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { preferencesStorage } from '../utils/preferences';
import { api } from '../services/api';
import { Product } from '../types';
import { ProductCard } from '../components/products/ProductCard';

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
      // Preserve the order of recent viewing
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
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                Recently Viewed
              </h1>
              <p className="text-xs text-stone-500">
                Products you have browsed recently
              </p>
            </div>
          </div>
        </div>

        {products.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-2 border-stone-300 border-t-stone-900 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-stone-500">Loading browsing history...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="py-24 text-center max-w-sm mx-auto space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-stone-100 text-stone-300 flex items-center justify-center mx-auto">
            <History className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-stone-900">No recently viewed items</h3>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              As you browse products across the marketplace, your recently visited items will appear here for fast return.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Explore Products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
