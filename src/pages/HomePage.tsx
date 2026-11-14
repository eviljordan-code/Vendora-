import React, { useEffect, useState } from 'react';
import {
  MapPin,
  ChevronDown,
  Search,
  X,
  RotateCcw,
  Star,
  Store,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Footprints,
  Briefcase,
  Watch,
  Smartphone,
  Shirt,
  Home,
  Layers,
} from 'lucide-react';
import { api } from '../services/api';
import { Product, Category, Seller } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { useNavigation } from '../context/NavigationContext';
import { useLocation } from '../context/LocationContext';
import { preferencesStorage } from '../utils/preferences';
import { SponsoredAdBanner } from '../components/common/SponsoredAdBanner';

// Real product photographs representing each actual category
import photoFootwear from '../assets/images/product_sneakers_leather_1793290988558.jpg';
import photoBags from '../assets/images/product_backpack_canvas_1793290989072.jpg';
import photoWatches from '../assets/images/product_wristwatch_gold_1793290989305.jpg';
import photoTech from '../assets/images/category_phones_thumb_1794385879307.jpg';
import photoFashion from '../assets/images/prod_tshirt_1793870601616.jpg';
import photoHome from '../assets/images/category_homedecor_thumb_1794387965868.jpg';

// Helper to resolve realistic product photographs for database categories
const getCategoryProductPhoto = (category: Category): string => {
  if (category.imageUrl) return category.imageUrl;
  const s = (category.slug + ' ' + category.name).toLowerCase();
  if (s.includes('shoe') || s.includes('footwear')) return photoFootwear;
  if (s.includes('bag') || s.includes('luggage') || s.includes('backpack') || s.includes('tote')) return photoBags;
  if (s.includes('watch') || s.includes('jewelry') || s.includes('jewel') || s.includes('timepiece')) return photoWatches;
  if (s.includes('tech') || s.includes('phone') || s.includes('mobile') || s.includes('gadget') || s.includes('electronic')) return photoTech;
  if (s.includes('fashion') || s.includes('apparel') || s.includes('cloth') || s.includes('wear')) return photoFashion;
  if (s.includes('home') || s.includes('living') || s.includes('decor') || s.includes('ceramic') || s.includes('furniture')) return photoHome;
  return photoFashion;
};

export const HomePage: React.FC = () => {
  const { navigate } = useNavigation();
  const { location, openLocationModal, clearLocation } = useLocation();

  // Search input on the homepage
  const [searchInput, setSearchInput] = useState('');

  // Data states directly fetched from the backend database
  const [quickDealProducts, setQuickDealProducts] = useState<Product[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([]);
  const [recentlyAddedProducts, setRecentlyAddedProducts] = useState<Product[]>([]);
  const [featuredSellers, setFeaturedSellers] = useState<Seller[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Sync preference updates
  useEffect(() => {
    const handlePrefUpdate = () => {
      // preferences listener
    };
    window.addEventListener('markethub_preferences_updated', handlePrefUpdate);
    return () => window.removeEventListener('markethub_preferences_updated', handlePrefUpdate);
  }, []);

  // Fetch initial Homepage data from existing database APIs
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [
          featRes,
          catRes,
          trendRes,
          recentRes,
          sellersRes,
        ] = await Promise.all([
          api.getProducts({
            featured: true,
            limit: 8,
            state: location?.state || undefined,
            city: location?.city || undefined,
          }),
          // Single source of truth: fetch database categories
          api.getCategories(),
          api.getTrendingProducts(6).catch(() => ({ products: [] })),
          api.getRecentlyAddedProducts(6).catch(() => ({ products: [] })),
          api.getFeaturedSellers().catch(() => ({ sellers: [] })),
        ]);

        setQuickDealProducts(featRes.products || []);
        // Synchronized with main Categories page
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

    // Listen for permanent product deletion events across the app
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

  // Handle search submit from the search bar
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchInput.trim())}`);
      window.history.pushState({}, '', `/products?search=${encodeURIComponent(searchInput.trim())}`);
    } else {
      navigate('/products');
    }
  };

  const displayLocation = location
    ? (location.city ? `${location.city}, ${location.state}` : (location.state || location.country || 'Nigeria'))
    : 'Lagos, Nigeria';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 sm:py-5 space-y-6">
      {/* ============================================================== */}
      {/* 1. LOCATION SELECTOR                                           */}
      {/* ============================================================== */}
      <section className="flex items-center justify-between">
        <button
          type="button"
          onClick={openLocationModal}
          className="inline-flex items-center gap-1.5 text-stone-700 hover:text-stone-950 transition-colors cursor-pointer group"
          title="Change shopping location"
        >
          <MapPin className="w-4 h-4 text-stone-500 group-hover:text-amber-600 transition-colors shrink-0" />
          <span className="text-sm font-semibold text-stone-800 group-hover:text-stone-950">
            {displayLocation}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-700 transition-transform group-hover:translate-y-0.5" />
        </button>

        {location && (
          <button
            type="button"
            onClick={clearLocation}
            className="text-[11px] font-semibold text-stone-400 hover:text-stone-700 flex items-center gap-1 cursor-pointer"
            title="Reset location filter"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </section>

      {/* ============================================================== */}
      {/* 2. SEARCH BAR                                                  */}
      {/* ============================================================== */}
      <section>
        <form onSubmit={handleSearchSubmit} className="relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-stone-400 absolute left-4 pointer-events-none shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search here"
              className="w-full pl-11 pr-10 py-3 text-sm bg-stone-100 hover:bg-stone-100/90 focus:bg-white border border-transparent focus:border-stone-300 rounded-2xl transition-all text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3.5 text-stone-400 hover:text-stone-700 cursor-pointer p-1"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Sponsored Advertisement (Homepage Top Placement) */}
      <SponsoredAdBanner placement="homepage_banner" />

      {/* ============================================================== */}
      {/* 3. SYNCHRONIZED CATEGORY SECTION (Single Source of Truth)      */}
      {/* ============================================================== */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-stone-900 tracking-tight">
            Category
          </h2>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-xs sm:text-sm font-bold text-amber-500 hover:text-amber-600 hover:underline cursor-pointer transition-colors"
          >
            See All
          </button>
        </div>

        {/* Database-Driven Categories matching the main Categories page */}
        {isLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-square bg-stone-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-4">
            {categories.map((cat) => (
              <div
                key={cat.id}
                onClick={() => navigate(`/categories/${cat.slug}`)}
                className="flex flex-col items-center gap-2 group cursor-pointer text-center"
                title={`Browse ${cat.name}`}
              >
                <div className="w-full aspect-square bg-[#f5f5f7] rounded-2xl p-2 sm:p-2.5 flex items-center justify-center border border-stone-200/60 group-hover:border-amber-400 transition-all shadow-2xs group-hover:scale-104 overflow-hidden">
                  <img
                    src={getCategoryProductPhoto(cat)}
                    alt={cat.name}
                    className="w-full h-full object-cover rounded-xl transition-transform duration-300 group-hover:scale-108"
                    loading="lazy"
                  />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-stone-800 group-hover:text-amber-600 transition-colors line-clamp-1 w-full">
                  {cat.name}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ============================================================== */}
      {/* 4. QUICK DEAL SECTION (Strict 2-Col Mobile / 4-Col Desktop)     */}
      {/* ============================================================== */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-stone-900 tracking-tight">
            Quick Deal
          </h2>
          <button
            type="button"
            onClick={() => navigate('/products?deals=true')}
            className="text-xs sm:text-sm font-bold text-amber-500 hover:text-amber-600 hover:underline cursor-pointer transition-colors"
          >
            See All
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="aspect-square bg-stone-100 rounded-3xl animate-pulse"
              />
            ))}
          </div>
        ) : quickDealProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {quickDealProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="quick-deal"
              />
            ))}
          </div>
        ) : (
          <div className="p-8 text-center bg-stone-50 rounded-2xl border border-stone-200">
            <p className="text-xs text-stone-500">
              No deals found for this location. Tap location above to view nationwide items.
            </p>
          </div>
        )}
      </section>

      {/* ============================================================== */}
      {/* 5. TRENDING SECTION                                            */}
      {/* ============================================================== */}
      <SponsoredAdBanner placement="homepage_feed" />
      {trendingProducts.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-black text-stone-900 tracking-tight">
              Trending Products
            </h2>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs sm:text-sm font-bold text-amber-500 hover:text-amber-600 hover:underline cursor-pointer transition-colors"
            >
              See All
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {trendingProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="quick-deal"
              />
            ))}
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* 6. RECENTLY ADDED SECTION                                      */}
      {/* ============================================================== */}
      {recentlyAddedProducts.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-black text-stone-900 tracking-tight">
              Recently Added
            </h2>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs sm:text-sm font-bold text-amber-500 hover:text-amber-600 hover:underline cursor-pointer transition-colors"
            >
              See All
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {recentlyAddedProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="quick-deal"
              />
            ))}
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* 7. FEATURED MERCHANTS SECTION                                  */}
      {/* ============================================================== */}
      {featuredSellers.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-black text-stone-900 tracking-tight">
              Featured Merchants
            </h2>
            <button
              type="button"
              onClick={() => navigate('/shops')}
              className="text-xs sm:text-sm font-bold text-amber-500 hover:text-amber-600 hover:underline cursor-pointer transition-colors"
            >
              See All
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {featuredSellers.slice(0, 3).map((s) => (
              <div
                key={s.id}
                onClick={() => navigate(`/shops/${s.slug}`)}
                className="p-4 bg-white rounded-2xl border border-stone-200/90 hover:border-amber-400 hover:shadow-xs transition-all cursor-pointer group flex items-center justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-stone-100 flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden border border-stone-200">
                    {s.logoUrl ? (
                      <img
                        src={s.logoUrl}
                        alt={s.shopName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Store className="w-5 h-5 text-stone-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <h3 className="text-xs sm:text-sm font-bold text-stone-900 truncate group-hover:text-amber-600">
                        {s.shopName}
                      </h3>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    </div>
                    {s.averageRating && s.totalReviews && s.totalReviews > 0 ? (
                      <div className="flex items-center gap-1 text-[11px] text-amber-500 font-semibold mt-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{s.averageRating.toFixed(1)}</span>
                        <span className="text-stone-400 font-normal">
                          ({s.totalReviews}) · {s.city || 'Nigeria'}
                        </span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-stone-500 mt-0.5 truncate">
                        {s.city ? `${s.city}, ${s.state || 'Nigeria'}` : 'Verified Merchant'}
                      </div>
                    )}
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-stone-900 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* 8. CLEAN TRUST & FAQ FOOTER STRIP                             */}
      {/* ============================================================== */}
      <section className="pt-2 pb-6">
        <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/70 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-stone-600 font-medium">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Direct WhatsApp order · Zero customer registration</span>
          </div>

          <button
            type="button"
            onClick={() => navigate('/faq')}
            className="font-bold text-stone-900 hover:text-amber-600 flex items-center gap-1 cursor-pointer transition-colors shrink-0 ml-2"
          >
            <span>FAQ</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>
    </div>
  );
};
