import React, { useState, useEffect } from 'react';
import { ArrowLeft, Trash2, Scale, ShoppingBag, MapPin, CheckCircle, ExternalLink, MessageCircle } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { preferencesStorage } from '../utils/preferences';
import { api } from '../services/api';
import { Product } from '../types';
import { formatCurrency, buildWhatsappUrl, generateSellerWhatsappMessage } from '../utils/whatsapp';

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
  };

  const handleClear = () => {
    preferencesStorage.clearComparison();
    setProducts([]);
  };

  const handleWhatsAppContact = (product: Product) => {
    if (!product.seller?.whatsappNumber) return;

    // Track analytics event
    api.trackAnalyticsEvent({
      eventType: 'whatsapp_click',
      sellerId: product.sellerId,
      productId: product.id,
      productName: product.name,
      visitorId: preferencesStorage.getVisitorId(),
    }).catch(() => null);

    const productUrl = `${window.location.origin}/products/${product.slug || product.id}`;
    const text = `Hello ${product.seller.shopName}, I am contacting you from Vendora regarding "${product.name}" (${formatCurrency(product.price)}). Link: ${productUrl}. Is this still available?`;
    const res = buildWhatsappUrl(product.seller.whatsappNumber, text);
    if (res.url) {
      window.open(res.url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                Product Comparison
              </h1>
              <p className="text-xs text-stone-500">
                Compare specs, pricing, and merchant details side-by-side (up to 4 items)
              </p>
            </div>
          </div>
        </div>

        {products.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Comparison</span>
          </button>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-2 border-stone-300 border-t-stone-900 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-stone-500">Loading compared items...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="py-24 text-center max-w-sm mx-auto space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-stone-100 text-stone-300 flex items-center justify-center mx-auto">
            <Scale className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-stone-900">No items selected for comparison</h3>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              When viewing products, tap the "Compare" button on any listing to contrast specifications, prices, and seller locations side-by-side.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Browse Products to Compare</span>
          </button>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto pb-4">
          <div className="min-w-[640px] border border-stone-200 rounded-3xl bg-white overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/70">
                  <th className="p-4 w-44 font-bold text-stone-500 uppercase tracking-wider text-[10px]">
                    Attribute
                  </th>
                  {products.map((p) => (
                    <th key={p.id} className="p-4 font-bold text-stone-900 text-center relative min-w-[200px]">
                      <button
                        type="button"
                        onClick={() => handleRemove(p.id)}
                        className="absolute top-2 right-2 p-1 text-stone-400 hover:text-rose-600 rounded-full hover:bg-stone-100 transition-colors cursor-pointer"
                        title="Remove from comparison"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="aspect-square w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-2xl bg-stone-100 overflow-hidden mb-2.5 border border-stone-200">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <h4
                        onClick={() => navigate(`/products/${p.slug || p.id}`)}
                        className="font-bold text-stone-900 hover:underline cursor-pointer line-clamp-2 text-xs"
                      >
                        {p.name}
                      </h4>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {/* Price */}
                <tr>
                  <td className="p-4 font-bold text-stone-700 bg-stone-50/40">Price</td>
                  {products.map((p) => {
                    const hasDiscount = p.previousPrice && p.previousPrice > p.price;
                    const discountPercent = hasDiscount
                      ? Math.round(((p.previousPrice! - p.price) / p.previousPrice!) * 100)
                      : 0;
                    return (
                      <td key={p.id} className="p-4 text-center">
                        <div className="font-extrabold text-stone-900 text-sm">
                          {formatCurrency(p.price)}
                        </div>
                        {hasDiscount && (
                          <div className="flex items-center justify-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-stone-400 line-through">
                              {formatCurrency(p.previousPrice!)}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                              -{discountPercent}%
                            </span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Stock Status */}
                <tr>
                  <td className="p-4 font-bold text-stone-700 bg-stone-50/40">Availability</td>
                  {products.map((p) => {
                    const isOut = p.availabilityStatus === 'out_of_stock' || p.stockQuantity <= 0;
                    const isLimited = p.availabilityStatus === 'limited_stock' || (p.stockQuantity > 0 && p.stockQuantity <= 3);
                    return (
                      <td key={p.id} className="p-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isOut
                              ? 'bg-rose-100 text-rose-700'
                              : isLimited
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isOut ? 'Out of Stock' : isLimited ? 'Limited Stock' : 'In Stock'}
                        </span>
                      </td>
                    );
                  })}
                </tr>

                {/* Category */}
                <tr>
                  <td className="p-4 font-bold text-stone-700 bg-stone-50/40">Category</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-4 text-center text-stone-600">
                      {p.category?.name || 'General'}
                    </td>
                  ))}
                </tr>

                {/* Seller & Location */}
                <tr>
                  <td className="p-4 font-bold text-stone-700 bg-stone-50/40">Seller &amp; Store</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <span
                          onClick={() => p.seller?.slug && navigate(`/shops/${p.seller.slug}`)}
                          className="font-bold text-stone-900 hover:underline cursor-pointer"
                        >
                          {p.seller?.shopName || 'Marketplace Seller'}
                        </span>
                        {p.seller?.approvalStatus === 'approved' && (
                          <span title="Verified Merchant" className="inline-flex">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100 shrink-0" />
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-center gap-1 text-[11px] text-stone-500 mt-1">
                        <MapPin className="w-3 h-3 text-stone-400" />
                        <span>{p.city || p.state || p.seller?.city || p.seller?.state || 'Nigeria'}</span>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Description */}
                <tr>
                  <td className="p-4 font-bold text-stone-700 bg-stone-50/40">Description</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-4 text-stone-600 text-xs leading-relaxed text-left">
                      <p className="line-clamp-4">{p.description || 'No detailed description provided.'}</p>
                    </td>
                  ))}
                </tr>

                {/* Action button */}
                <tr>
                  <td className="p-4 font-bold text-stone-700 bg-stone-50/40">Buy / Contact</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleWhatsAppContact(p)}
                        className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Buy on WhatsApp</span>
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
