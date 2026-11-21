import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, ArrowRight, Trash2, Plus, Minus, ArrowLeft, Store } from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '../context/CartContext';
import { useNavigation } from '../context/NavigationContext';
import { formatCurrency } from '../utils/whatsapp';
import { Product } from '../types';
import { api } from '../services/api';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Separator } from '@/src/components/ui/separator';
import { Skeleton } from '@/src/components/ui/skeleton';

export const CartPage: React.FC = () => {
  const { items, updateQuantity, removeItem, clearCart } = useCart();
  const { navigate } = useNavigation();
  const [productsMap, setProductsMap] = useState<Record<string, Product>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadProducts() {
      if (items.length === 0) {
        setProductsMap({});
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const ids = items.map((i) => i.productId);
        const { products } = await api.getBatchProducts(ids);
        const map: Record<string, Product> = {};
        for (const p of products) {
          map[p.id] = p;
        }
        setProductsMap(map);

        // Automatically prune deleted/inactive products
        for (const item of items) {
          if (!map[item.productId]) {
            removeItem(item.productId);
          }
        }
      } catch (err) {
        console.error('Error fetching cart products:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadProducts();
  }, [items.length]);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <Card className="p-10 sm:p-12 space-y-4">
          <div className="w-16 h-16 bg-[#F2F1ED] rounded-2xl flex items-center justify-center mx-auto text-[#8E929E]">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#141519]">Your shopping cart is empty</h2>
          <p className="text-xs sm:text-sm text-[#575B66] max-w-sm mx-auto leading-relaxed">
            Explore products from our verified independent merchants and add them to your cart.
          </p>
          <Button onClick={() => navigate('/products')} variant="emerald" size="lg">
            Discover Marketplace
          </Button>
        </Card>
      </div>
    );
  }

  const lineItems = items.map((item) => {
    const prod = productsMap[item.productId];
    const unitPrice = prod ? prod.price : 0;
    const lineTotal = unitPrice * item.quantity;
    return {
      ...item,
      product: prod,
      lineTotal,
    };
  });

  const subtotal = lineItems.reduce((acc, curr) => acc + curr.lineTotal, 0);

  const sellerGroups: Record<string, { sellerName: string; items: typeof lineItems }> = {};
  for (const it of lineItems) {
    const sId = it.product?.sellerId || 'unknown';
    const sName = it.product?.seller?.shopName || 'Marketplace Seller';
    if (!sellerGroups[sId]) {
      sellerGroups[sId] = { sellerName: sName, items: [] };
    }
    sellerGroups[sId].items.push(it);
  }

  const handleRemoveItem = (productId: string, name?: string) => {
    removeItem(productId);
    toast.success(name ? `Removed "${name}" from cart` : 'Item removed from cart');
  };

  const handleClearCart = () => {
    clearCart();
    toast.success('Shopping cart cleared');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E4DF]">
        <div>
          <button
            onClick={() => navigate('/products')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#575B66] hover:text-[#141519] transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
            Shopping Cart
          </h1>
          <p className="text-xs sm:text-sm text-[#575B66] mt-0.5">
            Items are organized by merchant at checkout for direct WhatsApp ordering.
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleClearCart}
          className="text-[#575B66] hover:text-rose-600 hover:bg-rose-50 self-start sm:self-auto"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Cart</span>
        </Button>
      </div>

      {isLoading && lineItems.some((l) => !l.product) ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Cart Item Groups */}
          <div className="lg:col-span-2 space-y-5">
            <AnimatePresence initial={false}>
              {Object.entries(sellerGroups).map(([sellerId, group]) => (
                <motion.div
                  key={sellerId}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className="overflow-hidden">
                    <div className="px-5 py-3.5 bg-[#F8F8F6] border-b border-[#E5E4DF] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Store className="w-4 h-4 text-[#0B6B50]" />
                        <span className="text-xs sm:text-sm font-bold text-[#141519]">
                          {group.sellerName}
                        </span>
                      </div>
                      <Badge variant="secondary">
                        {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                      </Badge>
                    </div>

                    <div className="divide-y divide-[#EFEEE9] p-5">
                      {group.items.map((it) => (
                        <div
                          key={it.productId}
                          className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            {it.product?.imageUrl ? (
                              <img
                                src={it.product.imageUrl}
                                alt={it.product.name}
                                className="w-16 h-16 object-cover rounded-xl bg-[#F2F1ED] border border-[#E5E4DF] shrink-0"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="w-16 h-16 bg-[#F2F1ED] rounded-xl flex items-center justify-center text-[#8E929E] shrink-0">
                                <ShoppingBag className="w-6 h-6" />
                              </div>
                            )}

                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-[#141519] truncate">
                                {it.product?.name || 'Loading item details...'}
                              </h3>
                              <div className="text-xs text-[#575B66] mt-0.5">
                                Unit Price:{' '}
                                <span className="font-semibold text-[#141519] tabular-nums">
                                  {formatCurrency(it.product?.price || 0)}
                                </span>
                              </div>
                              {it.product && it.product.stockQuantity <= 5 && (
                                <div className="text-[11px] text-amber-700 font-semibold mt-1">
                                  Only {it.product.stockQuantity} left in stock
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 sm:pt-0 shrink-0">
                            <div className="flex items-center border border-[#E5E4DF] rounded-xl overflow-hidden bg-[#F8F8F6]">
                              <button
                                type="button"
                                onClick={() => updateQuantity(it.productId, it.quantity - 1)}
                                className="p-2 hover:bg-[#EFEEE9] text-[#575B66] hover:text-[#141519] transition-colors cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-9 text-center text-xs font-bold text-[#141519] tabular-nums">
                                {it.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(it.productId, it.quantity + 1)}
                                className="p-2 hover:bg-[#EFEEE9] text-[#575B66] hover:text-[#141519] transition-colors cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="text-right min-w-20">
                              <span className="font-sans text-sm font-semibold text-[#141519] tabular-nums">
                                {formatCurrency(it.lineTotal)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveItem(it.productId, it.product?.name)}
                              className="text-[#8E929E] hover:text-rose-600 transition-colors p-1.5 rounded-lg hover:bg-rose-50 cursor-pointer"
                              title="Remove product"
                              aria-label="Remove product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Order Summary */}
          <div>
            <Card className="p-6 space-y-5 sticky top-24">
              <h2 className="font-display text-base font-bold text-[#141519]">Cart Summary</h2>

              <div className="space-y-3 text-xs sm:text-sm">
                <div className="flex items-center justify-between text-[#575B66]">
                  <span>Total Items</span>
                  <span className="font-semibold text-[#141519] tabular-nums">
                    {items.reduce((s, it) => s + it.quantity, 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#575B66]">
                  <span>Independent Sellers</span>
                  <span className="font-semibold text-[#141519] tabular-nums">
                    {Object.keys(sellerGroups).length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#575B66]">
                  <span>Account Requirement</span>
                  <Badge variant="emerald">Guest Checkout</Badge>
                </div>

                <Separator />

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-sm font-bold text-[#141519]">Subtotal</span>
                    <p className="text-[11px] text-[#8E929E]">Delivery calculated by seller</p>
                  </div>
                  <span className="font-sans text-xl font-semibold text-[#141519] tabular-nums">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
              </div>

              <Button
                onClick={() => navigate('/checkout')}
                variant="emerald"
                size="xl"
                className="w-full"
              >
                <span>Proceed to WhatsApp Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Button>

              <div className="p-3.5 bg-[#F8F8F6] rounded-xl text-[11px] text-[#575B66] leading-relaxed border border-[#E5E4DF]">
                Direct checkout automatically prepares personalized WhatsApp order messages grouped by seller. No registration required.
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
