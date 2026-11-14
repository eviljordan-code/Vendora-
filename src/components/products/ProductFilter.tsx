import React from 'react';
import { Search, X, SlidersHorizontal, MapPin, RotateCcw, Store } from 'lucide-react';
import { Category, Seller } from '../../types';
import { ProductSortDropdown } from './ProductSortDropdown';
import { NIGERIAN_STATES } from '../../utils/nigeria-locations';
import { useLocation } from '../../context/LocationContext';

interface ProductFilterProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  sellers?: Seller[];
  selectedSellerId?: string;
  onSelectSeller?: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  minPrice: string;
  maxPrice: string;
  onPriceChange: (min: string, max: string) => void;
  selectedState: string;
  onSelectState: (state: string) => void;
  selectedCity?: string;
  onSelectCity?: (city: string) => void;
  selectedLga?: string;
  onSelectLga?: (lga: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  onReset: () => void;
  totalResults: number;
}

export const ProductFilter: React.FC<ProductFilterProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  sellers = [],
  selectedSellerId = '',
  onSelectSeller,
  searchQuery,
  onSearchChange,
  minPrice,
  maxPrice,
  onPriceChange,
  selectedState,
  onSelectState,
  selectedCity = '',
  onSelectCity,
  selectedLga = '',
  onSelectLga,
  sortBy,
  onSortChange,
  onReset,
  totalResults,
}) => {
  const { location, openLocationModal, clearLocation } = useLocation();

  const currentStateObj = NIGERIAN_STATES.find(
    (s) => s.name.toLowerCase() === selectedState.toLowerCase()
  );

  const availableCities = currentStateObj ? currentStateObj.cities : [];
  const availableLgas = currentStateObj ? currentStateObj.lgas : [];

  const hasActiveFilters = !!(
    selectedCategory ||
    selectedSellerId ||
    searchQuery ||
    minPrice ||
    maxPrice ||
    selectedState ||
    selectedCity ||
    selectedLga ||
    sortBy
  );

  const handleStateChange = (stateName: string) => {
    onSelectState(stateName);
    if (onSelectCity) onSelectCity('');
    if (onSelectLga) onSelectLga('');
  };

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4 mb-8 space-y-4 shadow-2xs">
      {/* Top Search & Sort Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Field */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products by name, city, state, or seller..."
            className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter/Sort Dropdown & Reset */}
        <div className="flex items-center gap-2 shrink-0">
          <ProductSortDropdown value={sortBy} onChange={onSortChange} />

          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="px-2.5 py-2 text-xs font-semibold text-stone-600 hover:text-stone-950 transition-colors whitespace-nowrap cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Manual Location Selection & Merchant Bar */}
      <div className="pt-2 border-t border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* State Selector */}
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="font-semibold text-stone-700">State:</span>
            <select
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
              className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-700 cursor-pointer"
            >
              <option value="">All Nigeria</option>
              {NIGERIAN_STATES.map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          {/* Merchant Filter (if merchants available) */}
          {sellers.length > 0 && onSelectSeller && (
            <div className="flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-stone-600 shrink-0" />
              <span className="font-semibold text-stone-700">Merchant:</span>
              <select
                value={selectedSellerId}
                onChange={(e) => onSelectSeller(e.target.value)}
                className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium text-stone-800 focus:outline-none focus:ring-1 focus:ring-stone-900 cursor-pointer max-w-[160px] truncate"
              >
                <option value="">All Merchants</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shopName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* City Selector (shown when state is selected) */}
          {selectedState && availableCities.length > 0 && onSelectCity && (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-stone-700">City:</span>
              <select
                value={selectedCity}
                onChange={(e) => onSelectCity(e.target.value)}
                className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-700 cursor-pointer"
              >
                <option value="">All Cities in {selectedState}</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* LGA Selector (shown when state is selected) */}
          {selectedState && availableLgas.length > 0 && onSelectLga && (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-stone-700">LGA:</span>
              <select
                value={selectedLga}
                onChange={(e) => onSelectLga(e.target.value)}
                className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-700 cursor-pointer"
              >
                <option value="">All LGAs</option>
                {availableLgas.map((lga) => (
                  <option key={lga} value={lga}>
                    {lga}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Current Active Location Preference Pill */}
        <div className="flex items-center gap-2">
          {location ? (
            <div className="flex items-center gap-1.5 text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/60 font-medium">
              <span className="truncate max-w-[200px]">
                📍 {location.formattedLocation || `${location.city ? `${location.city}, ` : ''}${location.state}`}
              </span>
              <button
                type="button"
                onClick={openLocationModal}
                className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline ml-1 cursor-pointer"
              >
                Change
              </button>
              <button
                type="button"
                onClick={clearLocation}
                className="text-[11px] text-stone-500 hover:text-stone-800 ml-1 cursor-pointer"
                title="Clear location filter"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={openLocationModal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
              <span>Choose Location</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Segmented Buttons */}
      <div className="pt-2 border-t border-stone-100 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => onSelectCategory('')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            !selectedCategory
              ? 'bg-stone-900 text-white shadow-xs'
              : 'bg-stone-100 text-stone-600 hover:text-stone-900'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.slug)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:text-stone-900'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Price Range Filter & Results Counter */}
      <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-stone-400" />
          <span className="font-medium text-stone-600">Price (₦):</span>
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => onPriceChange(e.target.value, maxPrice)}
            className="w-20 px-2 py-1 bg-stone-50 border border-stone-200 rounded text-stone-800 text-xs focus:outline-none focus:border-stone-900 tabular-nums"
          />
          <span className="text-stone-400">-</span>
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => onPriceChange(minPrice, e.target.value)}
            className="w-20 px-2 py-1 bg-stone-50 border border-stone-200 rounded text-stone-800 text-xs focus:outline-none focus:border-stone-900 tabular-nums"
          />
        </div>

        <div className="text-stone-500 font-medium tabular-nums">
          Showing {totalResults} available {totalResults === 1 ? 'product' : 'products'}
        </div>
      </div>
    </div>
  );
};
