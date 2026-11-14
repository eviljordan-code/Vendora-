import React, { useEffect, useState } from 'react';
import {
  MessageSquare,
  ArrowLeft,
  Store,
  CheckCircle2,
  AlertTriangle,
  Info,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Trash2,
  ShoppingBag,
  Copy,
  Check,
  Star,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useNavigation } from '../context/NavigationContext';
import { formatCurrency, CustomerOrderInfo, buildWhatsappUrl } from '../utils/whatsapp';
import { SellerGroupedCart, ValidateCartResponse } from '../types';
import { api } from '../services/api';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const CheckoutPage: React.FC = () => {
  const { items, clearSellerItems, clearCart, validateCartWithServer } = useCart();
  const { navigate } = useNavigation();
  const { isOnline } = useOnlineStatus();

  const [customerInfo, setCustomerInfo] = useState<CustomerOrderInfo>(() => {
    try {
      const saved = localStorage.getItem('markethub_customer_info');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return { name: '', phone: '', address: '', city: '', note: '' };
  });

  const [validationResult, setValidationResult] = useState<ValidateCartResponse | null>(null);
  const [isValidating, setIsValidating] = useState(true);
  const [expandedPreview, setExpandedPreview] = useState<Record<string, boolean>>({});
  const [contactedSellers, setContactedSellers] = useState<Record<string, boolean>>({});
  const [createdOrders, setCreatedOrders] = useState<Record<string, { orderCode: string; orderId: string }>>(() => {
    try {
      const saved = localStorage.getItem('markethub_created_orders');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });
  const [isCreatingOrder, setIsCreatingOrder] = useState<Record<string, boolean>>({});
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Sync customer info to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('markethub_customer_info', JSON.stringify(customerInfo));
    } catch {
      // ignore
    }
  }, [customerInfo]);

  // Validate on mount and whenever items or customerInfo change
  const runValidation = async () => {
    setIsValidating(true);
    try {
      const res = await validateCartWithServer(customerInfo);
      setValidationResult(res);
    } catch (err) {
      console.error('Validation error:', err);
    } finally {
      setIsValidating(false);
    }
  };

  useEffect(() => {
    if (items.length > 0) {
      runValidation();
    } else {
      setIsValidating(false);
    }
  }, [items.length]);

  const togglePreview = (sellerId: string) => {
    setExpandedPreview((prev) => ({ ...prev, [sellerId]: !prev[sellerId] }));
  };

  const handleOpenWhatsapp = async (group: SellerGroupedCart) => {
    if (!isOnline) return;
    if (!group.isValidWhatsapp || !group.whatsappUrl) return;

    let orderCode = createdOrders[group.seller.id]?.orderCode;

    if (!orderCode) {
      setIsCreatingOrder((prev) => ({ ...prev, [group.seller.id]: true }));
      try {
        const orderRes = await api.createOrder({
          sellerId: group.seller.id,
          customerName: customerInfo.name?.trim() || 'Valued Customer',
          customerPhone: customerInfo.phone?.trim() || undefined,
          customerEmail: undefined,
          items: group.items.map((it) => ({
            productId: it.productId,
            name: it.product.name,
            price: it.product.price,
            quantity: it.quantity,
          })),
          totalAmount: group.subtotal,
        });

        orderCode = orderRes.orderCode;
        const updatedOrders = {
          ...createdOrders,
          [group.seller.id]: { orderCode: orderRes.orderCode, orderId: orderRes.order.id },
        };
        setCreatedOrders(updatedOrders);
        try {
          localStorage.setItem('markethub_created_orders', JSON.stringify(updatedOrders));
        } catch {}
      } catch (err) {
        console.error('Error creating order reference in database:', err);
      } finally {
        setIsCreatingOrder((prev) => ({ ...prev, [group.seller.id]: false }));
      }
    }

    // Append order reference to WhatsApp text if available
    let targetUrl = group.whatsappUrl;
    if (orderCode && group.seller.whatsappNumber) {
      const enhancedMessage = `${group.whatsappMessage}\n\n*Official Order Reference:* ${orderCode}\n_(Keep this code to verify your purchase and review this merchant on Vendora)_`;
      targetUrl = buildWhatsappUrl(group.seller.whatsappNumber, enhancedMessage).url || group.whatsappUrl;
    }

    // Direct user action to open WhatsApp
    window.open(targetUrl, '_blank', 'noopener,noreferrer');

    // Track genuine WhatsApp contact click in PostgreSQL analytics
    const visitorId = localStorage.getItem('vendora_visitor_id') || undefined;
    const primaryItem = group.items[0];
    api.trackAnalyticsEvent({
      eventType: 'whatsapp_click',
      sellerId: group.seller.id,
      productId: primaryItem?.productId,
      productName: primaryItem?.product?.name,
      visitorId,
    }).catch(() => {});

    // Mark this seller as contacted in UI state (cart is NOT deleted)
    setContactedSellers((prev) => ({ ...prev, [group.seller.id]: true }));
  };

  const handleRemoveSellerItems = (group: SellerGroupedCart) => {
    const productIds = group.items.map((it) => it.productId);
    clearSellerItems(group.seller.id, productIds);
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-400">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">Your shopping cart is empty</h2>
        <p className="text-sm text-stone-500 mt-2 max-w-md mx-auto">
          Add products from our verified independent sellers before initiating WhatsApp checkout.
        </p>
        <button
          onClick={() => navigate('/products')}
          className="mt-6 px-5 py-2.5 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Explore Marketplace Products
        </button>
      </div>
    );
  }

  const sellerGroups = validationResult?.sellerGroups || [];
  const grandTotal = validationResult?.totalAmount || 0;
  const sellerCount = sellerGroups.length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-6 border-b border-stone-200 mb-8">
        <div>
          <button
            onClick={() => navigate('/cart')}
            className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-950 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Cart</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            WhatsApp Direct Checkout
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Prices and stock verified live from database. Products are grouped by individual merchant.
          </p>
        </div>

        <button
          onClick={runValidation}
          disabled={isValidating}
          className="text-xs font-medium text-stone-600 hover:text-stone-950 underline cursor-pointer"
        >
          {isValidating ? 'Validating...' : 'Refresh verification'}
        </button>
      </div>

      {/* Warnings / Notices if database refreshed prices or stock */}
      {validationResult?.warnings && validationResult.warnings.length > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-semibold">Live Database Updates:</h4>
              <ul className="text-xs text-amber-800 mt-1 space-y-1 list-disc list-inside">
                {validationResult.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Explanation Banner */}
      <div className="p-4 rounded-xl bg-stone-100 border border-stone-200 mb-8">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-stone-600 shrink-0 mt-0.5" />
          <div className="text-xs text-stone-600 leading-relaxed space-y-1">
            <p className="font-semibold text-stone-900">
              How Multi-Seller WhatsApp Checkout works:
            </p>
            <p>
              Your cart contains items from <strong>{sellerCount} {sellerCount === 1 ? 'independent seller' : 'different independent sellers'}</strong>. Because each merchant ships and manages inventory independently, you will review and open a pre-filled WhatsApp conversation for each seller.
            </p>
            <p className="text-stone-500 text-[11px]">
              • Opening a seller&apos;s WhatsApp will NOT clear your cart or place an order automatically. You review and tap &ldquo;Send&rdquo; in WhatsApp.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Seller Groups List */}
        <div className="lg:col-span-2 space-y-6">
          {isValidating && sellerGroups.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-xl border border-stone-200">
              <div className="w-8 h-8 border-2 border-stone-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-medium text-stone-600">
                Verifying live prices and merchant status with database...
              </p>
            </div>
          ) : (
            sellerGroups.map((group, groupIdx) => {
              const seller = group.seller;
              const isContacted = contactedSellers[seller.id];
              const isPreviewOpen = expandedPreview[seller.id];

              return (
                <div
                  key={seller.id}
                  className={`bg-white rounded-xl border transition-all ${
                    isContacted ? 'border-emerald-300 shadow-xs' : 'border-stone-200'
                  }`}
                >
                  {/* Seller Header */}
                  <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center shrink-0">
                        <Store className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-medium text-stone-400">
                            Seller {groupIdx + 1} of {sellerCount}
                          </span>
                          {isContacted && (
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              WhatsApp Link Opened
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-stone-900">{seller.shopName}</h3>
                        <p className="text-xs text-stone-500">
                          Verified WhatsApp: <span className="font-mono">+{seller.whatsappNumber}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right sm:text-right">
                      <div className="text-xs text-stone-500">Seller Subtotal</div>
                      <div className="text-base font-bold text-stone-900 tabular-nums">
                        {formatCurrency(group.subtotal)}
                      </div>
                    </div>
                  </div>

                  {/* Items in this seller group */}
                  <div className="p-4 sm:p-5 divide-y divide-stone-100">
                    {group.items.map((item) => (
                      <div key={item.productId} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {item.product.imageUrl && (
                            <img
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              className="w-12 h-12 object-cover rounded-md shrink-0 bg-stone-100"
                              referrerPolicy="no-referrer"
                            />
                          )}
                          <div className="min-w-0">
                            <h4 className="text-xs sm:text-sm font-semibold text-stone-900 truncate">
                              {item.product.name}
                            </h4>
                            <div className="text-xs text-stone-500">
                              Qty: <span className="font-semibold text-stone-800">{item.quantity}</span> × {formatCurrency(item.product.price)}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs sm:text-sm font-semibold text-stone-900 tabular-nums">
                            {formatCurrency(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Order Reference Receipt Card */}
                  {createdOrders[seller.id] && (
                    <div className="p-4 bg-emerald-50/90 border-t border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Order Reference Created
                          </span>
                          <span className="font-mono text-xs font-black text-stone-900 bg-white border border-emerald-200 px-2 py-0.5 rounded select-all shadow-2xs">
                            {createdOrders[seller.id].orderCode}
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-900 leading-snug">
                          Save this code! Once delivered, use it to submit a <strong>Verified Purchase Review</strong> for {seller.shopName}.
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(createdOrders[seller.id].orderCode);
                            setCopiedCode(createdOrders[seller.id].orderCode);
                            setTimeout(() => setCopiedCode(null), 2000);
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-white hover:bg-emerald-100/60 border border-emerald-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {copiedCode === createdOrders[seller.id].orderCode ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Code</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => navigate(`/shops/${seller.slug}`)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-stone-900 bg-emerald-200/80 hover:bg-emerald-200 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          <span>Store Reviews</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action Bar for this seller */}
                  <div className="p-4 sm:p-5 bg-stone-50/80 rounded-b-xl border-t border-stone-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => togglePreview(seller.id)}
                      className="text-xs font-medium text-stone-600 hover:text-stone-900 flex items-center gap-1 cursor-pointer"
                    >
                      {isPreviewOpen ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          <span>Hide message preview</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          <span>Preview generated WhatsApp message</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      {isContacted && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSellerItems(group)}
                          className="px-3 py-2 text-xs font-semibold text-stone-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                          title="Remove this seller's products from cart since you've messaged them"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear this shop&apos;s items</span>
                        </button>
                      )}

                      {!isOnline ? (
                        <div className="inline-flex items-center gap-1.5 text-xs text-amber-800 font-semibold px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
                          <WifiOff className="w-3.5 h-3.5 shrink-0" />
                          <span>Internet connection required for checkout</span>
                        </div>
                      ) : group.isValidWhatsapp ? (
                        <button
                          type="button"
                          onClick={() => handleOpenWhatsapp(group)}
                          className="px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs whitespace-nowrap"
                        >
                          <MessageSquare className="w-4 h-4 fill-white text-white" />
                          <span>Order from {seller.shopName} on WhatsApp</span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                        </button>
                      ) : (
                        <div className="text-xs text-rose-600 font-medium px-3 py-2 bg-rose-50 rounded-lg">
                          Merchant WhatsApp number invalid or missing
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Message Preview Box */}
                  {isPreviewOpen && (
                    <div className="p-4 bg-stone-900 text-stone-200 text-xs font-mono rounded-b-xl border-t border-stone-800 whitespace-pre-wrap leading-relaxed select-all">
                      {group.whatsappMessage}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right 1 Column: Optional Customer Delivery Information & Summary */}
        <div className="space-y-6">
          {/* Customer Delivery Details */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Your Delivery Details</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Included in your pre-filled WhatsApp message so merchants can compute exact shipping.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Your Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Chinedu Eze"
                  value={customerInfo.name}
                  onChange={(e) => {
                    const next = { ...customerInfo, name: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">WhatsApp / Phone Number</label>
                <input
                  type="tel"
                  placeholder="e.g. 0803 123 4567"
                  value={customerInfo.phone}
                  onChange={(e) => {
                    const next = { ...customerInfo, phone: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Street Address</label>
                <input
                  type="text"
                  placeholder="e.g. 14 Admiralty Way, Lekki Phase 1"
                  value={customerInfo.address}
                  onChange={(e) => {
                    const next = { ...customerInfo, address: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">City / State</label>
                <input
                  type="text"
                  placeholder="e.g. Lagos, Nigeria"
                  value={customerInfo.city}
                  onChange={(e) => {
                    const next = { ...customerInfo, city: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700 mb-1">Special Order Note</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Size 43, preferred delivery before Friday"
                  value={customerInfo.note}
                  onChange={(e) => {
                    const next = { ...customerInfo, note: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>
            </div>
          </div>

          {/* Cart Grand Total Summary */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-stone-900">Cart Breakdown</h3>

            <div className="space-y-2 text-xs divide-y divide-stone-100">
              {sellerGroups.map((group) => (
                <div key={group.seller.id} className="pt-2 first:pt-0 flex items-center justify-between">
                  <span className="text-stone-600 truncate max-w-40">{group.seller.shopName}</span>
                  <span className="font-semibold text-stone-900 tabular-nums">
                    {formatCurrency(group.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-stone-900">Total Cart Value</span>
                <p className="text-[11px] text-stone-400">Excludes shipping confirmed on WhatsApp</p>
              </div>
              <span className="text-lg font-bold text-stone-900 tabular-nums">
                {formatCurrency(grandTotal)}
              </span>
            </div>

            <button
              type="button"
              onClick={clearCart}
              className="w-full py-2 text-xs font-medium text-stone-500 hover:text-rose-600 transition-colors text-center cursor-pointer"
            >
              Clear Entire Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
