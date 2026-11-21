import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Product, Category, Seller } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { ProductFilter } from '../components/products/ProductFilter';
import { ProductSortDropdown, SORT_OPTIONS } from '../components/products/ProductSortDropdown';
import { useLocation } from '../context/LocationContext';
import { X, MapPin, Store } from 'lucide-react';
import { SponsoredAdBanner } from '../components/common/SponsoredAdBanner';
import { preferencesStorage } from '../utils/preferences';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Skeleton } from '@/src/components/ui/skeleton';

export const ProductsPage: React.FC<{ initialCategory?: string }> = ({ initialCategory = '' }) => {
  const { location, clearLocation } = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);

  const getUrlSearch = () => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('search') || '';
  };

  const userPrefs = preferencesStorage.getShoppingPreferences();

  const [selectedCategory, setSelectedCategory] = useState(
    initialCategory || userPrefs.preferredCategorySlug || ''
  );
  const [selectedSeller, setSelectedSeller] = useState('');
  const [searchQuery, setSearchQuery] = useState(getUrlSearch());
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedState, setSelectedState] = useState(location?.state || '');
  const [selectedCity, setSelectedCity] = useState(location?.city || '');
  const [selectedLga, setSelectedLga] = useState(location?.lga || '');
  const [sortBy, setSortBy] = useState<string>((userPrefs.defaultSort as string) || '');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handlePopState = () => {
      setSearchQuery(getUrlSearch());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (location) {
      setSelectedState(location.state || '');
      setSelectedCity(location.city || '');
      setSelectedLga(location.lga || '');
    }
  }, [location]);

  useEffect(() => {
    async function fetchMetadata() {
      try {
        const [cats, sels] = await Promise.all([api.getCategories(), api.getSellers()]);
        setCategories(cats);
        setSellers(sels);
      } catch (err) {
        console.error('Error fetching categories or sellers:', err);
      }
    }
    fetchMetadata();
  }, []);

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      const res = await api.getProducts({
        category: selectedCategory || undefined,
        seller: selectedSeller || undefined,
        search: searchQuery || undefined,
        min_price: minPrice ? parseFloat(minPrice) : undefined,
        max_price: maxPrice ? parseFloat(maxPrice) : undefined,
        state: selectedState || undefined,
        city: selectedCity || undefined,
        lga: selectedLga || undefined,
        sort: (sortBy as any) || undefined,
        limit: 100,
      });
      setProducts(res.products);
    } catch (err) {
      console.error('Error loading products:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 200);
    return () => clearTimeout(timer);
  }, [
    selectedCategory,
    selectedSeller,
    searchQuery,
    minPrice,
    maxPrice,
    selectedState,
    selectedCity,
    selectedLga,
    sortBy,
  ]);

  useEffect(() => {
    const handleProductDeleted = (e: any) => {
      const deletedId = e.detail?.id;
      if (deletedId) {
        setProducts((prev) => prev.filter((p) => p.id !== deletedId));
      }
    };
    window.addEventListener('vendora-product-deleted', handleProductDeleted);
    return () => window.removeEventListener('vendora-product-deleted', handleProductDeleted);
  }, []);

  const handleReset = () => {
    setSelectedCategory('');
    setSelectedSeller('');
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    setSelectedState('');
    setSelectedCity('');
    setSelectedLga('');
    setSortBy('');
    clearLocation();
  };

  const selectedCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const selectedSellerObj = sellers.find((s) => s.id === selectedSeller);
  const currentSortObj = SORT_OPTIONS.find((s) => s.value === sortBy) || SORT_OPTIONS[0];
  const hasActiveFilters = !!(
    selectedCategory ||
    selectedSeller ||
    searchQuery ||
    minPrice ||
    maxPrice ||
    selectedState ||
    selectedCity ||
    selectedLga ||
    sortBy
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
            All Marketplace Products
          </h1>
          <p className="text-xs sm:text-sm text-[#575B66] mt-1">
            Browse verified items from independent Nigerian merchants with WhatsApp checkout.
            {selectedState && (
              <span className="text-[#0B6B50] font-semibold ml-1.5">
                Showing items in {selectedCity ? `${selectedCity}, ` : ''}
                {selectedState}.
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ProductSortDropdown value={sortBy} onChange={setSortBy} />
        </div>
      </div>

      <SponsoredAdBanner placement="products_catalog" className="mb-6" />

      <ProductFilter
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        sellers={sellers}
        selectedSellerId={selectedSeller}
        onSelectSeller={setSelectedSeller}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        minPrice={minPrice}
        maxPrice={maxPrice}
        onPriceChange={(min, max) => {
          setMinPrice(min);
          setMaxPrice(max);
        }}
        selectedState={selectedState}
        onSelectState={setSelectedState}
        selectedCity={selectedCity}
        onSelectCity={setSelectedCity}
        selectedLga={selectedLga}
        onSelectLga={setSelectedLga}
        sortBy={sortBy}
        onSortChange={setSortBy}
        onReset={handleReset}
        totalResults={products.length}
      />

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 mb-6 text-xs">
          <span className="text-[#575B66] font-medium">Active filters:</span>

          {selectedState && (
            <button
              type="button"
              onClick={() => {
                setSelectedState('');
                setSelectedCity('');
                setSelectedLga('');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#EBF7F2] text-[#095741] border border-[#BFE3D5] rounded-lg font-medium hover:bg-[#DCF1E8] transition-colors"
            >
              <MapPin className="w-3 h-3" />
              <span>State: {selectedState}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {selectedCity && (
            <button
              type="button"
              onClick={() => setSelectedCity('')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#EBF7F2] text-[#095741] border border-[#BFE3D5] rounded-lg font-medium"
            >
              <span>City: {selectedCity}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {selectedLga && (
            <button
              type="button"
              onClick={() => setSelectedLga('')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#EBF7F2] text-[#095741] border border-[#BFE3D5] rounded-lg font-medium"
            >
              <span>LGA: {selectedLga}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {selectedSeller && (
            <button
              type="button"
              onClick={() => setSelectedSeller('')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E5E4DF] text-[#141519] rounded-lg font-medium"
            >
              <Store className="w-3 h-3 text-[#575B66]" />
              <span>Merchant: {selectedSellerObj?.shopName || selectedSeller}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {selectedCategory && (
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E5E4DF] text-[#141519] rounded-lg font-medium"
            >
              <span>Category: {selectedCategoryObj?.name || selectedCategory}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E5E4DF] text-[#141519] rounded-lg font-medium"
            >
              <span>Search: &ldquo;{searchQuery}&rdquo;</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {(minPrice || maxPrice) && (
            <button
              type="button"
              onClick={() => {
                setMinPrice('');
                setMaxPrice('');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E5E4DF] text-[#141519] rounded-lg font-medium tabular-nums"
            >
              <span>
                Price: ₦{minPrice || '0'} – {maxPrice ? `₦${maxPrice}` : 'Any'}
              </span>
              <X className="w-3 h-3" />
            </button>
          )}

          {sortBy && (
            <button
              type="button"
              onClick={() => setSortBy('')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#141519] text-white rounded-lg font-medium"
            >
              <span>Sorted: {currentSortObj.shortLabel}</span>
              <X className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-semibold text-[#0B6B50] hover:underline ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="h-76 rounded-2xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <h3 className="font-display text-base sm:text-lg font-bold text-[#141519]">
            No matching products found
          </h3>
          <p className="text-xs sm:text-sm text-[#575B66] max-w-md mx-auto">
            {selectedState
              ? `We couldn't find any products listed in ${
                  selectedCity ? `${selectedCity}, ` : ''
                }${selectedState}. Try selecting another location or clearing filters.`
              : `No items match your active filters. Try clearing filters or searching a different keyword.`}
          </p>
          <Button type="button" onClick={handleReset}>
            Reset All Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
