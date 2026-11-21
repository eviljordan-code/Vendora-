import React, { useEffect, useState } from 'react';
import {
  Search,
  X,
  Star,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../services/api';
import { Product, Category, Seller } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { useNavigation } from '../context/NavigationContext';
import { useLocation } from '../context/LocationContext';
import { SponsoredAdBanner } from '../components/common/SponsoredAdBanner';
import { StoreAvatar } from '@/src/components/StoreAvatar';
import { Card } from '@/src/components/ui/card';
import { Skeleton } from '@/src/components/ui/skeleton';
import { getCategoryProductPhoto } from '../utils/categoryImages';

export const HomePage: React.FC = () => {
  const { navigate } = useNavigation();
  const { location } = useLocation();

  const [searchInput, setSearchInput] = useState('');
  const [quickDealProducts, setQuickDealProducts] = useState<Product[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([]);
  const [recentlyAddedProducts, setRecentlyAddedProducts] = useState<Product[]>([]);
  const [featuredSellers, setFeaturedSellers] = useState<Seller[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handlePrefUpdate = () => {};
    window.addEventListener('markethub_preferences_updated', handlePrefUpdate);
    return () => window.removeEventListener('markethub_preferences_updated', handlePrefUpdate);
  }, []);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [featRes, catRes, trendRes, recentRes, sellersRes] = await Promise.all([
          api.getProducts({
            featured: true,
            limit: 8,
            state: location?.state || undefined,
            city: location?.city || undefined,
          }),
          api.getCategories(),
          api.getTrendingProducts(6).catch(() => ({ products: [] })),
          api.getRecentlyAddedProducts(6).catch(() => ({ products: [] })),
          api.getFeaturedSellers().catch(() => ({ sellers: [] })),
        ]);

        setQuickDealProducts(featRes.products || []);
        setCategories(catRes || []);
        setTrendingProducts(trendRes.products || []);
        setRecentlyAddedProducts(recentRes.products || []);
        setFeaturedSellers(sellersRes.sellers || []);
      } catch (err) {
        console.error('Failed to load home data:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();

    const handleProductDeleted = (e: any) => {
      const deletedId = e.detail?.id;
      if (deletedId) {
        setQuickDealProducts((prev) => prev.filter((p) => p.id !== deletedId));
        setTrendingProducts((prev) => prev.filter((p) => p.id !== deletedId));
        setRecentlyAddedProducts((prev) => prev.filter((p) => p.id !== deletedId));
      }
    };
    window.addEventListener('vendora-product-deleted', handleProductDeleted);
    return () => {
      window.removeEventListener('vendora-product-deleted', handleProductDeleted);
    };
  }, [location]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchInput.trim())}`);
      window.history.pushState({}, '', `/products?search=${encodeURIComponent(searchInput.trim())}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8 sm:pt-6 sm:pb-10 space-y-8 sm:space-y-10">
      {/* TOP SEARCH BAR */}
      <section aria-label="Marketplace Search">
        <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#8E929E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products, brands, or stores..."
              className="w-full h-12 pl-11 pr-28 text-sm bg-white border border-[#E5E4DF] focus:border-[#0B6B50] rounded-2xl text-[#141519] placeholder-[#8E929E] shadow-[0_1px_3px_rgba(20,21,25,0.04)] focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15 transition-all"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-[4.75rem] top-1/2 -translate-y-1/2 text-[#8E929E] hover:text-[#141519] p-1"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Search marketplace"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 px-3.5 rounded-xl bg-[#0B6B50] hover:bg-[#095741] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Search
            </button>
          </div>
        </form>
      </section>

      {/* SPONSORED TOP BANNER */}
      <SponsoredAdBanner placement="homepage_banner" />

      {/* DEPARTMENTS / CATEGORIES GRID */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#141519] tracking-tight">
              Shop by Department
            </h2>
            <p className="text-xs sm:text-sm text-[#575B66] mt-0.5">
              Browse curated categories across independent merchant storefronts
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-xs sm:text-sm font-semibold text-[#0B6B50] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <span>See All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="aspect-square rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4">
            {categories.map((cat) => (
              <motion.button
                key={cat.id}
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.15 }}
                onClick={() => navigate(`/categories/${cat.slug}`)}
                className="flex flex-col items-center gap-2.5 group text-center"
              >
                <div className="w-full aspect-square bg-white rounded-2xl p-2 border border-[#E5E4DF] group-hover:border-[#0B6B50] transition-colors overflow-hidden shadow-2xs">
                  <img
                    src={getCategoryProductPhoto(cat)}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center rounded-xl transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <span className="text-xs font-semibold text-[#141519] group-hover:text-[#0B6B50] transition-colors line-clamp-1 w-full">
                  {cat.name}
                </span>
              </motion.button>
            ))}
          </div>
        )}
      </section>

      {/* FEATURED COLLECTION */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#141519] tracking-tight">
              Featured Highlights
            </h2>
            <p className="text-xs sm:text-sm text-[#575B66] mt-0.5">
              Hand-selected pieces ready for direct WhatsApp ordering
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products?deals=true')}
            className="text-xs sm:text-sm font-semibold text-[#0B6B50] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-72 rounded-2xl" />
            ))}
          </div>
        ) : quickDealProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
            {quickDealProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} variant="quick-deal" />
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center">
            <p className="text-xs sm:text-sm text-[#575B66]">
              No featured items found in this location. Tap your location filter to explore nationwide listings.
            </p>
          </Card>
        )}
      </section>

      {/* SPONSORED FEED PLACEMENT */}
      <SponsoredAdBanner placement="homepage_feed" />

      {/* TRENDING PRODUCTS */}
      {trendingProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#141519] tracking-tight">
                Trending Across Stores
              </h2>
              <p className="text-xs sm:text-sm text-[#575B66] mt-0.5">
                Popular items shoppers are exploring this week
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs sm:text-sm font-semibold text-[#0B6B50] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
            {trendingProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* RECENTLY ADDED */}
      {recentlyAddedProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#141519] tracking-tight">
                Recently Listed
              </h2>
              <p className="text-xs sm:text-sm text-[#575B66] mt-0.5">
                Fresh arrivals uploaded by independent merchants
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs sm:text-sm font-semibold text-[#0B6B50] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
            {recentlyAddedProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* FEATURED MERCHANTS */}
      {featuredSellers.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#141519] tracking-tight">
                Featured Merchant Storefronts
              </h2>
              <p className="text-xs sm:text-sm text-[#575B66] mt-0.5">
                Approved sellers across Nigeria with verified WhatsApp fulfillment
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shops')}
              className="text-xs sm:text-sm font-semibold text-[#0B6B50] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {featuredSellers.slice(0, 3).map((s) => (
              <motion.div
                key={s.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.15 }}
                onClick={() => navigate(`/shops/${s.slug}`)}
              >
                <Card className="p-5 hover:border-[#0B6B50] hover:shadow-md transition-all cursor-pointer group flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <StoreAvatar
                      src={s.logoUrl}
                      alt={s.shopName}
                      className="w-12 h-12 rounded-xl bg-[#F2F1ED] flex items-center justify-center shrink-0 overflow-hidden border border-[#E5E4DF]"
                      iconClassName="w-5 h-5 text-[#575B66]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-display text-sm font-bold text-[#141519] truncate group-hover:text-[#0B6B50]">
                          {s.shopName}
                        </h3>
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0B6B50] shrink-0" />
                      </div>
                      {s.averageRating && s.totalReviews && s.totalReviews > 0 ? (
                        <div className="flex items-center gap-1.5 text-xs text-[#575B66] mt-0.5">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                          <span className="font-bold text-[#141519] tabular-nums">
                            {s.averageRating.toFixed(1)}
                          </span>
                          <span>
                            ({s.totalReviews}) · {s.city || 'Nigeria'}
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs text-[#575B66] mt-0.5 truncate">
                          {s.city ? `${s.city}, ${s.state || 'Nigeria'}` : 'Verified Merchant'}
                        </p>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#8E929E] group-hover:text-[#0B6B50] group-hover:translate-x-0.5 transition-all shrink-0" />
                </Card>
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
