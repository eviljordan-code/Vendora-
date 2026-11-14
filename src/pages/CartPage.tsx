import React, { useEffect, useState } from 'react';
import { ShoppingBag, ArrowRight, Trash2, Plus, Minus, ArrowLeft, Store } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useNavigation } from '../context/NavigationContext';
import { formatCurrency } from '../utils/whatsapp';
import { Product } from '../types';
import { api } from '../services/api';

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

        // Automatically remove items that have been permanently deleted or deactivated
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
        <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-400">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">Your shopping cart is empty</h2>
        <p className="text-sm text-stone-500 mt-2 max-w-sm mx-auto">
          Explore products from our verified independent merchants and add them to your cart.
        </p>
        <button
          onClick={() => navigate('/products')}
          className="mt-6 px-5 py-2.5 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Discover Marketplace
        </button>
      </div>
    );
  }

  // Calculate cart line items and subtotal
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

  // Group line items by seller
  const sellerGroups: Record<string, { sellerName: string; items: typeof lineItems }> = {};
  for (const it of lineItems) {
    const sId = it.product?.sellerId || 'unknown';
    const sName = it.product?.seller?.shopName || 'Marketplace Seller';
    if (!sellerGroups[sId]) {
      sellerGroups[sId] = { sellerName: sName, items: [] };
    }
    sellerGroups[sId].items.push(it);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between pb-6 border-b border-stone-200 mb-8">
        <div>
          <button
            onClick={() => navigate('/products')}
            className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-950 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Shopping Cart</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Items are organized by merchant at checkout for direct WhatsApp ordering.
          </p>
        </div>

        <button
          onClick={clearCart}
          className="text-xs font-semibold text-stone-500 hover:text-rose-600 transition-colors cursor-pointer"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Item Groups */}
        <div className="lg:col-span-2 space-y-6">
          {Object.entries(sellerGroups).map(([sellerId, group]) => (
            <div key={sellerId} className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="px-5 py-3.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-stone-600" />
                  <span className="text-xs font-bold text-stone-900">{group.sellerName}</span>
                </div>
                <span className="text-xs text-stone-500">
                  {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="divide-y divide-stone-100 p-5">
                {group.items.map((it) => (
                  <div key={it.productId} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {it.product?.imageUrl ? (
                        <img
                          src={it.product.imageUrl}
                          alt={it.product.name}
                          className="w-16 h-16 object-cover rounded-lg bg-stone-100 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-stone-100 rounded-lg flex items-center justify-center text-stone-400 shrink-0">
                          <ShoppingBag className="w-6 h-6" />
                        </div>
                      )}

                      <div>
                        <h3 className="text-sm font-semibold text-stone-900">
                          {it.product?.name || 'Loading item details...'}
                        </h3>
                        <div className="text-xs text-stone-500 mt-0.5">
                          Unit Price: <span className="font-semibold text-stone-800">{formatCurrency(it.product?.price || 0)}</span>
                        </div>
                        {it.product && it.product.stockQuantity <= 5 && (
                          <div className="text-[11px] text-amber-700 font-medium mt-1">
                            Only {it.product.stockQuantity} left in stock
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6 pt-2 sm:pt-0">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-stone-200 rounded-lg overflow-hidden bg-stone-50">
                        <button
                          type="button"
                          onClick={() => updateQuantity(it.productId, it.quantity - 1)}
                          className="p-1.5 hover:bg-stone-200 text-stone-600 transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-10 text-center text-xs font-bold text-stone-900 tabular-nums">
                          {it.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(it.productId, it.quantity + 1)}
                          className="p-1.5 hover:bg-stone-200 text-stone-600 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-20">
                        <span className="text-sm font-bold text-stone-900 tabular-nums">
                          {formatCurrency(it.lineTotal)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(it.productId)}
                        className="text-stone-400 hover:text-rose-600 transition-colors p-1 cursor-pointer"
                        title="Remove product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary & Proceed Button */}
        <div>
          <div className="bg-white rounded-xl border border-stone-200 p-6 space-y-5 sticky top-24">
            <h2 className="text-base font-bold text-stone-900">Cart Summary</h2>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between text-stone-600">
                <span>Total Items</span>
                <span className="font-semibold text-stone-900 tabular-nums">
                  {items.reduce((s, it) => s + it.quantity, 0)}
                </span>
              </div>
              <div className="flex items-center justify-between text-stone-600">
                <span>Independent Sellers</span>
                <span className="font-semibold text-stone-900 tabular-nums">
                  {Object.keys(sellerGroups).length}
                </span>
              </div>
              <div className="flex items-center justify-between text-stone-600">
                <span>Account Requirement</span>
                <span className="text-emerald-700 font-semibold">None (Guest Checkout)</span>
              </div>

              <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-stone-900">Subtotal</span>
                  <p className="text-[11px] text-stone-400">Delivery calculated by seller</p>
                </div>
                <span className="text-xl font-bold text-stone-900 tabular-nums">
                  {formatCurrency(subtotal)}
                </span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="w-full py-3 bg-stone-900 text-white rounded-lg text-xs font-bold hover:bg-stone-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <span>Proceed to WhatsApp Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="p-3 bg-stone-50 rounded-lg text-[11px] text-stone-500 leading-relaxed border border-stone-100">
              Direct checkout automatically prepares personalized WhatsApp order messages grouped by seller. No registration required.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
