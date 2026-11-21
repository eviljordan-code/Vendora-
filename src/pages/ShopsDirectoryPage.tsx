import React, { useEffect, useMemo, useState } from 'react';
import { ShieldCheck, ArrowRight, MapPin, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../services/api';
import { Seller } from '../types';
import { useNavigation } from '../context/NavigationContext';
import { useLocation } from '../context/LocationContext';
import { NIGERIAN_STATES } from '../utils/nigeria-locations';
import { formatDistance } from '../utils/distance';
import { StoreAvatar } from '@/src/components/StoreAvatar';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Skeleton } from '@/src/components/ui/skeleton';

export const ShopsDirectoryPage: React.FC = () => {
  const { navigate } = useNavigation();
  const { location: userLoc, openLocationModal } = useLocation();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<string>(userLoc?.state || '');
  const [sortBy, setSortBy] = useState<'default' | 'products' | 'rating'>('default');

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
  }, [selectedState, userLoc]);

  const sortedSellers = useMemo(() => {
    const copy = [...sellers];
    if (sortBy === 'products') {
      copy.sort((a, b) => (b.productCount || 0) - (a.productCount || 0));
    } else if (sortBy === 'rating') {
      copy.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
    }
    return copy;
  }, [sellers, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E4DF]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
            Verified Merchant Directory
          </h1>
          <p className="text-xs sm:text-sm text-[#575B66] mt-1 max-w-2xl">
            Browse verified independent storefronts across Nigeria or filter merchants near your location.
          </p>
        </div>

        <Button
          type="button"
          variant={userLoc ? 'secondary' : 'outline'}
          size="sm"
          onClick={openLocationModal}
          className={userLoc ? 'bg-[#EBF7F2] text-[#095741] border border-[#BFE3D5]' : ''}
        >
          <MapPin className="w-3.5 h-3.5 text-[#0B6B50]" />
          <span>
            {userLoc
              ? `${userLoc.city ? `${userLoc.city}, ` : ''}${userLoc.state} · Change`
              : 'Filter by Location'}
          </span>
        </Button>
      </div>

      <Card className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#575B66]">State:</span>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="h-9 px-3 bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl text-[#141519] text-xs font-medium focus:outline-none focus:border-[#0B6B50]"
            >
              <option value="">All Nigerian States</option>
              {NIGERIAN_STATES.map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#575B66]">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="h-9 px-3 bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl text-[#141519] text-xs font-medium focus:outline-none focus:border-[#0B6B50]"
            >
              <option value="default">Featured Order</option>
              <option value="products">Most Products</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        <span className="text-[#575B66] font-medium tabular-nums">
          Showing <strong className="text-[#141519]">{sortedSellers.length}</strong>{' '}
          {sortedSellers.length === 1 ? 'store' : 'stores'}
        </span>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : sortedSellers.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <h3 className="font-display text-base font-bold text-[#141519]">
            No merchant shops match this filter
          </h3>
          <p className="text-xs sm:text-sm text-[#575B66]">
            Try selecting &ldquo;All Nigerian States&rdquo; to view all verified stores.
          </p>
          <Button type="button" onClick={() => setSelectedState('')}>
            Clear State Filter
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {sortedSellers.map((seller) => (
            <motion.div
              key={seller.id}
              whileHover={{ y: -2 }}
              transition={{ duration: 0.15 }}
              onClick={() => navigate(`/shops/${seller.slug}`)}
            >
              <Card className="p-6 h-full hover:border-[#0B6B50] hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group">
                <div>
                  <div className="flex items-center gap-3.5 mb-3">
                    <StoreAvatar
                      src={seller.logoUrl}
                      alt={seller.shopName}
                      className="w-12 h-12 rounded-xl bg-[#F2F1ED] border border-[#E5E4DF] flex items-center justify-center shrink-0 overflow-hidden"
                      iconClassName="w-5 h-5 text-[#575B66]"
                    />
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-[#141519] group-hover:text-[#0B6B50] transition-colors truncate">
                        {seller.shopName}
                      </h3>
                      <div className="text-xs text-[#0B6B50] font-medium flex items-center gap-1 mt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Verified Merchant</span>
                      </div>
                    </div>
                  </div>

                  <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[#575B66]">
                    {(seller.city || seller.state || seller.location) && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#0B6B50]" />
                        <span>
                          {seller.city
                            ? `${seller.city}, ${seller.state}`
                            : seller.state || seller.location}
                        </span>
                      </span>
                    )}
                    {seller.distanceKm !== undefined && seller.distanceKm !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#0B6B50] font-semibold tabular-nums">
                          ~{formatDistance(seller.distanceKm)}
                        </span>
                      </>
                    )}
                    {seller.averageRating && seller.totalReviews && seller.totalReviews > 0 ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#141519] font-semibold tabular-nums">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {seller.averageRating.toFixed(1)} ({seller.totalReviews})
                        </span>
                      </>
                    ) : null}
                  </div>

                  <p className="text-xs sm:text-sm text-[#575B66] line-clamp-3 leading-relaxed mb-4">
                    {seller.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#F0EFEA] flex items-center justify-between text-xs">
                  <span className="text-[#575B66] tabular-nums">
                    <strong className="text-[#141519]">{seller.productCount || 0}</strong> products
                  </span>
                  <span className="font-semibold text-[#0B6B50] flex items-center gap-1">
                    <span>Visit Shop</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
