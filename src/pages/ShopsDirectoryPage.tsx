import React, { useEffect, useState } from 'react';
import { Store, ShieldCheck, ArrowRight, MessageSquare, MapPin, SlidersHorizontal } from 'lucide-react';
import { api } from '../services/api';
import { Seller } from '../types';
import { useNavigation } from '../context/NavigationContext';
import { useLocation } from '../context/LocationContext';
import { NIGERIAN_STATES } from '../utils/nigeria-locations';
import { formatDistance } from '../utils/distance';

export const ShopsDirectoryPage: React.FC = () => {
  const { navigate } = useNavigation();
  const { location: userLoc, openLocationModal } = useLocation();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<string>(userLoc?.state || '');
  const [sortBy, setSortBy] = useState<string>('default');

  useEffect(() => {
    if (userLoc?.state && !selectedState) {
      setSelectedState(userLoc.state);
    }
  }, [userLoc]);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const params: any = {};
        if (selectedState) params.state = selectedState;
        if (userLoc?.city) params.city = userLoc.city;
        if (userLoc?.lga) params.lga = userLoc.lga;
        const data = await api.getSellers(params);
        setSellers(data);
      } catch (err) {
        console.error('Error fetching sellers:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [selectedState, sortBy, userLoc]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Directory Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
            Verified Independent Merchant Shops
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-2xl">
            Browse verified craft sellers across Nigeria or discover shops located in your selected region.
          </p>
        </div>

        {/* Customer Location Pill */}
        <div className="flex items-center gap-2">
          {userLoc ? (
            <button
              onClick={openLocationModal}
              className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-1.5 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>Browsing in: <strong>{userLoc.city ? `${userLoc.city}, ` : ''}{userLoc.state}</strong></span>
              <span className="text-[10px] text-emerald-700 underline ml-1">Change</span>
            </button>
          ) : (
            <button
              onClick={openLocationModal}
              className="px-3 py-1.5 rounded-full bg-stone-100 border border-stone-200 text-stone-700 text-xs font-medium flex items-center gap-1.5 hover:bg-stone-200 transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-stone-500" />
              <span>Filter by Your Location</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Sort Bar */}
      <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* State Filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-stone-700">State:</span>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-stone-900 text-xs focus:outline-none focus:border-stone-900"
            >
              <option value="">All Nigerian States</option>
              {NIGERIAN_STATES.map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <span className="text-stone-500 font-medium">
          Showing <strong>{sellers.length}</strong> {sellers.length === 1 ? 'store' : 'stores'}
        </span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : sellers.length === 0 ? (
        <div className="bg-white rounded-xl border border-stone-200 p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-stone-900">No merchant shops found matching your filters</p>
          <p className="text-xs text-stone-500">
            Try selecting "All Nigerian States" or choose a different state or city.
          </p>
          <button
            onClick={() => setSelectedState('')}
            className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Clear State Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {sellers.map((seller) => (
            <div
              key={seller.id}
              onClick={() => navigate(`/shops/${seller.slug}`)}
              className="bg-white rounded-xl border border-stone-200 p-6 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-stone-900 text-white flex items-center justify-center font-bold text-lg shrink-0">
                    <Store className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-stone-900">{seller.shopName}</h3>
                    <div className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>Verified Merchant</span>
                    </div>
                  </div>
                </div>

                {/* Location & Distance Pill */}
                {(seller.city || seller.state || seller.location) && (
                  <div className="mb-3 flex items-center gap-2 flex-wrap text-[11px]">
                    <span className="text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                      <MapPin className="w-3 h-3 text-stone-500" />
                      {seller.city ? `${seller.city}, ${seller.state}` : seller.state || seller.location}
                    </span>
                    {seller.distanceKm !== undefined && seller.distanceKm !== null && (
                      <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                        ~{formatDistance(seller.distanceKm)}
                      </span>
                    )}
                  </div>
                )}

                <p className="text-xs text-stone-600 line-clamp-3 leading-relaxed mb-4">
                  {seller.description}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="text-stone-500">
                  <strong className="text-stone-900 tabular-nums">{seller.productCount || 0}</strong> products
                </span>
                <span className="font-semibold text-stone-900 flex items-center gap-1">
                  Visit Shop
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
