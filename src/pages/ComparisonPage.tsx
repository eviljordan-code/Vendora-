import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Trash2,
  Scale,
  ShoppingBag,
  MapPin,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useNavigation } from '../context/NavigationContext';
import { preferencesStorage } from '../utils/preferences';
import { api } from '../services/api';
import { Product } from '../types';
import { formatCurrency, buildWhatsappUrl } from '../utils/whatsapp';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Skeleton } from '@/src/components/ui/skeleton';

export const ComparisonPage: React.FC = () => {
  const { navigate } = useNavigation();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadComparison = async () => {
    const ids = preferencesStorage.getComparison();
    if (ids.length === 0) {
      setProducts([]);
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.getBatchProducts(ids);
      setProducts(res.products || []);
    } catch (err) {
      console.error('Error fetching comparison products:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadComparison();

    const handleUpdate = () => {
      loadComparison();
    };

    window.addEventListener('markethub_comparison_updated', handleUpdate);
    return () => window.removeEventListener('markethub_comparison_updated', handleUpdate);
  }, []);

  const handleRemove = (productId: string) => {
    preferencesStorage.toggleComparison(productId);
    toast.success('Removed from comparison');
  };

  const handleClear = () => {
    preferencesStorage.clearComparison();
    setProducts([]);
    toast.success('Comparison cleared');
  };

  const handleWhatsAppContact = (product: Product) => {
    if (!product.seller?.whatsappNumber) return;

    api
      .trackAnalyticsEvent({
        eventType: 'whatsapp_click',
        sellerId: product.sellerId,
        productId: product.id,
        productName: product.name,
        visitorId: preferencesStorage.getVisitorId(),
      })
      .catch(() => null);

    const productUrl = `${window.location.origin}/products/${product.slug || product.id}`;
    const text = `Hello ${product.seller.shopName}, I am contacting you from Vendora regarding "${product.name}" (${formatCurrency(product.price)}). Link: ${productUrl}. Is this still available?`;
    const res = buildWhatsappUrl(product.seller.whatsappNumber, text);
    if (res.url) {
      window.open(res.url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E4DF]">
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/products')}
            className="-ml-2 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFEEE9] border border-[#E5E4DF] text-[#141519] flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#141519] tracking-tight">
                Product Comparison
              </h1>
              <p className="text-xs text-[#575B66]">
                Contrast specifications, prices, and merchant locations side-by-side (up to 4 items)
              </p>
            </div>
          </div>
        </div>

        {products.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={handleClear}>
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Comparison</span>
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : products.length === 0 ? (
        <Card className="p-12 text-center max-w-md mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#F2F1ED] text-[#8E929E] flex items-center justify-center mx-auto">
            <Scale className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[#141519]">
              No items selected for comparison
            </h3>
            <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
              Tap the Compare button on any product card to contrast specs, prices, and merchant stores side-by-side.
            </p>
          </div>
          <Button type="button" variant="emerald" onClick={() => navigate('/products')}>
            <ShoppingBag className="w-4 h-4" />
            <span>Browse Products</span>
          </Button>
        </Card>
      ) : (
        <div className="overflow-x-auto pb-4">
          <Card className="min-w-[660px] overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E4DF] bg-[#F8F8F6]">
                  <th className="p-4 w-44 font-semibold text-[#575B66]">Attribute</th>
                  {products.map((p) => (
                    <th key={p.id} className="p-4 font-bold text-[#141519] text-center relative min-w-[200px]">
                      <button
                        type="button"
                        onClick={() => handleRemove(p.id)}
                        className="absolute top-3 right-3 p-1.5 text-[#8E929E] hover:text-rose-600 rounded-lg hover:bg-white transition-colors"
                        title="Remove from comparison"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-xl bg-[#F3F2EE] overflow-hidden mb-3 border border-[#E5E4DF]">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/products/${p.slug || p.id}`)}
                        className="font-display font-bold text-[#141519] hover:text-[#0B6B50] hover:underline line-clamp-2 text-xs sm:text-sm"
                      >
                        {p.name}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEA]">
                <tr>
                  <td className="p-4 font-semibold text-[#575B66] bg-[#F8F8F6]/60">Price</td>
                  {products.map((p) => {
                    const hasDiscount = p.previousPrice && p.previousPrice > p.price;
                    const discountPercent = hasDiscount
                      ? Math.round(((p.previousPrice! - p.price) / p.previousPrice!) * 100)
                      : 0;
                    return (
                      <td key={p.id} className="p-4 text-center">
                        <div className="font-sans font-semibold text-[#141519] text-sm tabular-nums">
                          {formatCurrency(p.price)}
                        </div>
                        {hasDiscount && (
                          <div className="flex items-center justify-center gap-1.5 mt-1">
                            <span className="text-[11px] text-[#8E929E] line-through tabular-nums">
                              {formatCurrency(p.previousPrice!)}
                            </span>
                            <Badge variant="emerald">-{discountPercent}%</Badge>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>

                <tr>
                  <td className="p-4 font-semibold text-[#575B66] bg-[#F8F8F6]/60">Availability</td>
                  {products.map((p) => {
                    const isOut = p.availabilityStatus === 'out_of_stock' || p.stockQuantity <= 0;
                    const isLimited =
                      p.availabilityStatus === 'limited_stock' ||
                      (p.stockQuantity > 0 && p.stockQuantity <= 3);
                    return (
                      <td key={p.id} className="p-4 text-center">
                        <Badge
                          variant={isOut ? 'destructive' : isLimited ? 'amber' : 'emerald'}
                        >
                          {isOut ? 'Out of Stock' : isLimited ? 'Limited Stock' : 'In Stock'}
                        </Badge>
                      </td>
                    );
                  })}
                </tr>

                <tr>
                  <td className="p-4 font-semibold text-[#575B66] bg-[#F8F8F6]/60">Category</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-4 text-center text-[#575B66]">
                      {p.category?.name || 'General'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-semibold text-[#575B66] bg-[#F8F8F6]/60">Seller &amp; Location</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => p.seller?.slug && navigate(`/shops/${p.seller.slug}`)}
                          className="font-semibold text-[#141519] hover:text-[#0B6B50] hover:underline"
                        >
                          {p.seller?.shopName || 'Marketplace Seller'}
                        </button>
                        {p.seller?.approvalStatus === 'approved' && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0B6B50] shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center justify-center gap-1 text-[11px] text-[#575B66] mt-1">
                        <MapPin className="w-3 h-3 text-[#0B6B50]" />
                        <span>
                          {p.city || p.state || p.seller?.city || p.seller?.state || 'Nigeria'}
                        </span>
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-semibold text-[#575B66] bg-[#F8F8F6]/60">Description</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-4 text-[#575B66] text-xs leading-relaxed text-left">
                      <p className="line-clamp-4">{p.description || 'No description provided.'}</p>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-semibold text-[#575B66] bg-[#F8F8F6]/60">Order Action</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-4 text-center">
                      <Button
                        type="button"
                        variant="emerald"
                        size="sm"
                        onClick={() => handleWhatsAppContact(p)}
                        className="w-full"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Buy on WhatsApp</span>
                      </Button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </div>
  );
};
