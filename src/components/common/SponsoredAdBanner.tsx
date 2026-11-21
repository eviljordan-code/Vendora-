import React, { useEffect, useState } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../../services/api';
import { Advertisement, AdvertisementPlacement } from '../../types';
import { useNavigation } from '../../context/NavigationContext';
import { Card } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';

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
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="group overflow-hidden border-amber-200/90 bg-gradient-to-r from-amber-50/60 via-white to-[#F8F8F6] p-4 transition-all hover:border-amber-400 hover:shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-full sm:w-36 h-36 sm:h-24 rounded-xl bg-[#F2F1ED] border border-[#E5E4DF] overflow-hidden shrink-0">
                  <img
                    src={ad.imageUrl}
                    alt={ad.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="amber" className="text-[10px]">
                      <Megaphone className="w-3 h-3" />
                      <span>Sponsored</span>
                    </Badge>
                    <span className="text-xs text-[#575B66] truncate">
                      By {ad.advertiserName}
                    </span>
                  </div>

                  <h3 className="font-display text-sm sm:text-base font-bold text-[#141519] group-hover:text-[#0B6B50] transition-colors line-clamp-1">
                    {ad.title}
                  </h3>

                  {ad.description && (
                    <p className="text-xs text-[#575B66] line-clamp-2 leading-relaxed">
                      {ad.description}
                    </p>
                  )}
                </div>

                <div className="shrink-0 flex items-center justify-end">
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#141519] group-hover:bg-[#0B6B50] text-white text-xs font-semibold transition-colors whitespace-nowrap">
                    <span>View Offer</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Card>
          </motion.div>
        );

        if (link.isInternal) {
          return (
            <button
              key={ad.id}
              type="button"
              onClick={() => navigate(link.href)}
              className="block w-full text-left"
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
