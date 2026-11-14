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

export const ProductsPage: React.FC<{ initialCategory?: string }> = ({ initialCategory = '' }) => {
  const { location, clearLocation } = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  
  // Read search param from URL if present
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

  // Sync search param when URL changes
  useEffect(() => {
    const handlePopState = () => {
      setSearchQuery(getUrlSearch());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync initial category if changed via route
  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  // Sync state, city, and LGA when active location preference changes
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
        const [cats, sels] = await Promise.all([
          api.getCategories(),
          api.getSellers(),
        ]);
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
  }, [selectedCategory, selectedSeller, searchQuery, minPrice, maxPrice, selectedState, selectedCity, selectedLga, sortBy]);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header with Direct Filter/Sort Dropdown Component */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
            All Products &amp; Artisanal Goods
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Browse verified items from independent Nigerian merchants with WhatsApp checkout.
            {selectedState && (
              <span className="text-emerald-700 font-semibold ml-1">
                Showing items in {selectedCity ? `${selectedCity}, ` : ''}{selectedState}.
              </span>
            )}
          </p>
        </div>

        {/* Filter/Sort Dropdown Component */}
        <div className="flex items-center gap-3 shrink-0">
          <ProductSortDropdown value={sortBy} onChange={setSortBy} />
        </div>
      </div>

      {/* Filter Component */}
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

      {/* Active Filter Chips / Status Summary */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 mb-6 text-xs">
          <span className="text-stone-400 font-medium">Active filters:</span>

          {selectedState && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200/60 rounded-lg font-medium">
              <MapPin className="w-3 h-3 text-emerald-700" />
              State: {selectedState}
              <button
                type="button"
                onClick={() => {
                  setSelectedState('');
                  setSelectedCity('');
                  setSelectedLga('');
                }}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                title="Remove state filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {selectedCity && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200/60 rounded-lg font-medium">
              City: {selectedCity}
              <button
                type="button"
                onClick={() => setSelectedCity('')}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                title="Remove city filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {selectedLga && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200/60 rounded-lg font-medium">
              LGA: {selectedLga}
              <button
                type="button"
                onClick={() => setSelectedLga('')}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                title="Remove LGA filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {selectedSeller && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 text-stone-800 rounded-lg font-medium">
              <Store className="w-3 h-3 text-stone-600" />
              Merchant: {selectedSellerObj?.shopName || selectedSeller}
              <button
                type="button"
                onClick={() => setSelectedSeller('')}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
                title="Remove merchant filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {selectedCategory && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 text-stone-800 rounded-lg font-medium">
              Category: {selectedCategoryObj?.name || selectedCategory}
              <button
                type="button"
                onClick={() => setSelectedCategory('')}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
                title="Remove category filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {searchQuery && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 text-stone-800 rounded-lg font-medium">
              Search: &ldquo;{searchQuery}&rdquo;
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
                title="Remove search query"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {(minPrice || maxPrice) && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 text-stone-800 rounded-lg font-medium tabular-nums">
              Price: ₦{minPrice || '0'} - {maxPrice ? `₦${maxPrice}` : 'Any'}
              <button
                type="button"
                onClick={() => {
                  setMinPrice('');
                  setMaxPrice('');
                }}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
                title="Remove price filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {sortBy && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-900 text-white rounded-lg font-medium">
              Sorted: {currentSortObj.shortLabel}
              <button
                type="button"
                onClick={() => setSortBy('')}
                className="text-stone-300 hover:text-white cursor-pointer"
                title="Reset sort order"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline ml-1 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="aspect-square bg-stone-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-stone-200 p-8">
          <h3 className="text-base font-bold text-stone-900">No products found</h3>
          <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
            {selectedState
              ? `We couldn't find any products listed in ${selectedCity ? `${selectedCity}, ` : ''}${selectedState}. Try selecting a different location or clearing filters.`
              : `We couldn't find any items matching your current filters. Try selecting a different state or category.`}
          </p>
          <button
            onClick={handleReset}
            className="mt-4 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
