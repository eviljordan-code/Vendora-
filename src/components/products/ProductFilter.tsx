import React from 'react';
import { Search, X, SlidersHorizontal, MapPin, Store } from 'lucide-react';
import { Category, Seller } from '../../types';
import { ProductSortDropdown } from './ProductSortDropdown';
import { NIGERIAN_STATES } from '../../utils/nigeria-locations';
import { useLocation } from '../../context/LocationContext';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Button } from '@/src/components/ui/button';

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
    <Card className="p-4 sm:p-5 mb-8 space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8E929E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products by name, city, state, or merchant..."
            className="pl-10 pr-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E929E] hover:text-[#141519]"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ProductSortDropdown value={sortBy} onChange={onSortChange} />
          {hasActiveFilters && (
            <Button type="button" variant="ghost" size="sm" onClick={onReset} className="h-10">
              Clear Filters
            </Button>
          )}
        </div>
      </div>

      {/* Location & Merchant Filter Bar */}
      <div className="pt-3 border-t border-[#F0EFEA] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#0B6B50] shrink-0" />
            <span className="font-semibold text-[#575B66]">State:</span>
            <select
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
              className="h-8.5 px-2.5 bg-[#F8F8F6] border border-[#E5E4DF] rounded-lg text-xs font-medium text-[#141519] focus:outline-none focus:border-[#0B6B50]"
            >
              <option value="">All Nigeria</option>
              {NIGERIAN_STATES.map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          {sellers.length > 0 && onSelectSeller && (
            <div className="flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-[#575B66] shrink-0" />
              <span className="font-semibold text-[#575B66]">Merchant:</span>
              <select
                value={selectedSellerId}
                onChange={(e) => onSelectSeller(e.target.value)}
                className="h-8.5 px-2.5 bg-[#F8F8F6] border border-[#E5E4DF] rounded-lg text-xs font-medium text-[#141519] focus:outline-none focus:border-[#0B6B50] max-w-[165px] truncate"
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

          {selectedState && availableCities.length > 0 && onSelectCity && (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[#575B66]">City:</span>
              <select
                value={selectedCity}
                onChange={(e) => onSelectCity(e.target.value)}
                className="h-8.5 px-2.5 bg-[#F8F8F6] border border-[#E5E4DF] rounded-lg text-xs font-medium text-[#141519] focus:outline-none focus:border-[#0B6B50]"
              >
                <option value="">All Cities</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedState && availableLgas.length > 0 && onSelectLga && (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[#575B66]">LGA:</span>
              <select
                value={selectedLga}
                onChange={(e) => onSelectLga(e.target.value)}
                className="h-8.5 px-2.5 bg-[#F8F8F6] border border-[#E5E4DF] rounded-lg text-xs font-medium text-[#141519] focus:outline-none focus:border-[#0B6B50]"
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

        <div className="flex items-center gap-2">
          {location ? (
            <div className="flex items-center gap-2 text-[#095741] bg-[#EBF7F2] px-3 py-1.5 rounded-lg border border-[#BFE3D5] font-medium">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-[190px]">
                {location.formattedLocation ||
                  `${location.city ? `${location.city}, ` : ''}${location.state}`}
              </span>
              <button
                type="button"
                onClick={openLocationModal}
                className="font-bold text-[#0B6B50] hover:underline"
              >
                Change
              </button>
              <button
                type="button"
                onClick={clearLocation}
                className="text-[#575B66] hover:text-[#141519]"
                aria-label="Clear saved location"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Button type="button" variant="secondary" size="sm" onClick={openLocationModal}>
              <MapPin className="w-3.5 h-3.5 text-[#0B6B50]" />
              <span>Choose Location</span>
            </Button>
          )}
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="pt-3 border-t border-[#F0EFEA] flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => onSelectCategory('')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
            !selectedCategory
              ? 'bg-[#141519] text-white'
              : 'bg-[#F2F1ED] text-[#575B66] hover:text-[#141519]'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.slug)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat.slug
                ? 'bg-[#141519] text-white'
                : 'bg-[#F2F1ED] text-[#575B66] hover:text-[#141519]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Price Range & Result Count */}
      <div className="pt-3 border-t border-[#F0EFEA] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#8E929E]" />
          <span className="font-semibold text-[#575B66]">Price Range (₦):</span>
          <Input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => onPriceChange(e.target.value, maxPrice)}
            className="w-24 h-8.5 px-2.5 text-xs tabular-nums"
          />
          <span className="text-[#8E929E]">–</span>
          <Input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => onPriceChange(minPrice, e.target.value)}
            className="w-24 h-8.5 px-2.5 text-xs tabular-nums"
          />
        </div>

        <div className="text-[#575B66] font-medium tabular-nums">
          Showing <strong className="text-[#141519]">{totalResults}</strong> available{' '}
          {totalResults === 1 ? 'product' : 'products'}
        </div>
      </div>
    </Card>
  );
};
