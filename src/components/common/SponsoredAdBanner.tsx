import React, { useEffect, useState } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import { api } from '../../services/api';
import { Advertisement, AdvertisementPlacement } from '../../types';
import { useNavigation } from '../../context/NavigationContext';

interface SponsoredAdBannerProps {
  placement: AdvertisementPlacement;
  className?: string;
}

const normalizeLink = (rawUrl: string): { isInternal: boolean; href: string } => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return { isInternal: true, href: '/' };
  if (trimmed.startsWith('/')) {
    return { isInternal: true, href: trimmed };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { isInternal: false, href: trimmed };
  }
  return { isInternal: false, href: `https://${trimmed}` };
};

export const SponsoredAdBanner: React.FC<SponsoredAdBannerProps> = ({
  placement,
  className = '',
}) => {
  const { navigate } = useNavigation();
  const [ads, setAds] = useState<Advertisement[]>([]);

  useEffect(() => {
    let mounted = true;
    api
      .getPublicAdvertisements(placement)
      .then((res) => {
        if (mounted) {
          setAds(res.advertisements || []);
        }
      })
      .catch(() => {
        if (mounted) setAds([]);
      });
    return () => {
      mounted = false;
    };
  }, [placement]);

  if (ads.length === 0) {
    return null;
  }

  return (
    <section className={`space-y-3 ${className}`} aria-label="Sponsored Advertisements">
      {ads.map((ad) => {
        const link = normalizeLink(ad.destinationUrl);

        const cardInner = (
          <div className="group relative overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/70 via-white to-stone-50 p-3.5 sm:p-4 shadow-2xs transition-all hover:border-amber-400 hover:shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5">
              {/* Ad Image */}
              <div className="w-full sm:w-36 h-36 sm:h-24 rounded-xl bg-stone-100 border border-stone-200/70 overflow-hidden shrink-0">
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>

              {/* Ad Copy */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
                    <Megaphone className="w-2.5 h-2.5" />
                    Sponsored
                  </span>
                  <span className="text-[11px] font-medium text-stone-500 truncate">
                    By {ad.advertiserName}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-stone-900 group-hover:text-amber-700 transition-colors line-clamp-1">
                  {ad.title}
                </h3>

                {ad.description && (
                  <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                    {ad.description}
                  </p>
                )}
              </div>

              {/* Action CTA */}
              <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-1 sm:pt-0">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 group-hover:bg-amber-500 text-white group-hover:text-stone-950 text-xs font-bold transition-colors whitespace-nowrap">
                  <span>View Offer</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </div>
        );

        if (link.isInternal) {
          return (
            <button
              key={ad.id}
              type="button"
              onClick={() => navigate(link.href)}
              className="block w-full text-left cursor-pointer"
            >
              {cardInner}
            </button>
          );
        }

        return (
          <a
            key={ad.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-left"
          >
            {cardInner}
          </a>
        );
      })}
    </section>
  );
};
