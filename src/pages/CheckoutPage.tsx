import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '../context/CartContext';
import { useNavigation } from '../context/NavigationContext';
import { formatCurrency, CustomerOrderInfo, buildWhatsappUrl } from '../utils/whatsapp';
import { SellerGroupedCart, ValidateCartResponse } from '../types';
import { api } from '../services/api';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { Label } from '@/src/components/ui/label';
import { Separator } from '@/src/components/ui/separator';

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
    } catch {
      // ignore
    }
    return {};
  });
  const [isCreatingOrder, setIsCreatingOrder] = useState<Record<string, boolean>>({});
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('markethub_customer_info', JSON.stringify(customerInfo));
    } catch {
      // ignore
    }
  }, [customerInfo]);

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
    if (!isOnline) {
      toast.error('Internet connection required to verify and send order');
      return;
    }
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
        } catch {
          // ignore
        }
      } catch (err) {
        console.error('Error creating order reference in database:', err);
      } finally {
        setIsCreatingOrder((prev) => ({ ...prev, [group.seller.id]: false }));
      }
    }

    let targetUrl = group.whatsappUrl;
    if (orderCode && group.seller.whatsappNumber) {
      const enhancedMessage = `${group.whatsappMessage}\n\n*Official Order Reference:* ${orderCode}\n_(Keep this code to verify your purchase and review this merchant on Vendora)_`;
      targetUrl = buildWhatsappUrl(group.seller.whatsappNumber, enhancedMessage).url || group.whatsappUrl;
    }

    window.open(targetUrl, '_blank', 'noopener,noreferrer');

    const visitorId = localStorage.getItem('vendora_visitor_id') || undefined;
    const primaryItem = group.items[0];
    api
      .trackAnalyticsEvent({
        eventType: 'whatsapp_click',
        sellerId: group.seller.id,
        productId: primaryItem?.productId,
        productName: primaryItem?.product?.name,
        visitorId,
      })
      .catch(() => {});

    setContactedSellers((prev) => ({ ...prev, [group.seller.id]: true }));
  };

  const handleRemoveSellerItems = (group: SellerGroupedCart) => {
    const productIds = group.items.map((it) => it.productId);
    clearSellerItems(group.seller.id, productIds);
    toast.success(`Cleared ${group.seller.shopName} items from cart`);
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <Card className="p-10 sm:p-12 space-y-4">
          <div className="w-16 h-16 bg-[#F2F1ED] rounded-2xl flex items-center justify-center mx-auto text-[#8E929E]">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#141519]">Your shopping cart is empty</h2>
          <p className="text-xs sm:text-sm text-[#575B66] max-w-md mx-auto leading-relaxed">
            Add products from our verified independent sellers before initiating WhatsApp checkout.
          </p>
          <Button onClick={() => navigate('/products')} variant="emerald" size="lg">
            Explore Marketplace Products
          </Button>
        </Card>
      </div>
    );
  }

  const sellerGroups = validationResult?.sellerGroups || [];
  const grandTotal = validationResult?.totalAmount || 0;
  const sellerCount = sellerGroups.length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E4DF]">
        <div>
          <button
            onClick={() => navigate('/cart')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#575B66] hover:text-[#141519] transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Cart</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
            WhatsApp Direct Checkout
          </h1>
          <p className="text-xs sm:text-sm text-[#575B66] mt-0.5">
            Prices and stock verified live from database. Products are grouped by individual merchant.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={runValidation}
          disabled={isValidating}
          className="self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isValidating ? 'animate-spin' : ''}`} />
          <span>{isValidating ? 'Validating...' : 'Refresh verification'}</span>
        </Button>
      </div>

      {/* Warnings if database refreshed prices or stock */}
      {validationResult?.warnings && validationResult.warnings.length > 0 && (
        <Card className="p-4 bg-amber-50 border-amber-200 text-amber-950">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold">Live Database Updates:</h4>
              <ul className="text-xs text-amber-900 mt-1 space-y-1 list-disc list-inside">
                {validationResult.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* Explanation Banner */}
      <Card className="p-4 sm:p-5 bg-[#F2F1ED]">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-white border border-[#E5E4DF] flex items-center justify-center shrink-0">
            <Info className="w-4 h-4 text-[#0B6B50]" />
          </div>
          <div className="text-xs text-[#575B66] leading-relaxed space-y-1">
            <p className="font-bold text-[#141519]">How Multi-Seller WhatsApp Checkout works:</p>
            <p>
              Your cart contains items from{' '}
              <strong className="text-[#141519]">
                {sellerCount} {sellerCount === 1 ? 'independent seller' : 'different independent sellers'}
              </strong>
              . Because each merchant ships and manages inventory independently, you will review and open a pre-filled WhatsApp conversation for each seller.
            </p>
            <p className="text-[#8E929E] text-[11px]">
              Opening a seller&apos;s WhatsApp will not clear your cart or place an order automatically. You review and tap Send in WhatsApp.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left 2 Columns: Seller Groups List */}
        <div className="lg:col-span-2 space-y-5">
          {isValidating && sellerGroups.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="w-8 h-8 border-2 border-[#0B6B50] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-medium text-[#575B66]">
                Verifying live prices and merchant status with database...
              </p>
            </Card>
          ) : (
            sellerGroups.map((group, groupIdx) => {
              const seller = group.seller;
              const isContacted = contactedSellers[seller.id];
              const isPreviewOpen = expandedPreview[seller.id];
              const orderCreated = createdOrders[seller.id];

              return (
                <Card
                  key={seller.id}
                  className={`overflow-hidden transition-all ${
                    isContacted ? 'border-[#0B6B50] ring-1 ring-[#0B6B50]/20' : ''
                  }`}
                >
                  {/* Seller Header */}
                  <div className="p-4 sm:p-5 border-b border-[#EFEEE9] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8F8F6]/70">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E4DF] text-[#0B6B50] flex items-center justify-center shrink-0">
                        <Store className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-mono font-semibold text-[#8E929E]">
                            Seller {groupIdx + 1} of {sellerCount}
                          </span>
                          {isContacted && (
                            <Badge variant="emerald">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>WhatsApp Link Opened</span>
                            </Badge>
                          )}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#141519]">
                          {seller.shopName}
                        </h3>
                        <p className="text-xs text-[#575B66]">
                          Verified WhatsApp:{' '}
                          <span className="font-mono text-[#141519]">+{seller.whatsappNumber}</span>
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <div className="text-[11px] text-[#8E929E]">Seller Subtotal</div>
                      <div className="font-sans text-lg font-semibold text-[#141519] tabular-nums">
                        {formatCurrency(group.subtotal)}
                      </div>
                    </div>
                  </div>

                  {/* Items in this seller group */}
                  <div className="p-4 sm:p-5 divide-y divide-[#EFEEE9]">
                    {group.items.map((item) => (
                      <div
                        key={item.productId}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.product.imageUrl && (
                            <img
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              className="w-12 h-12 object-cover rounded-xl shrink-0 bg-[#F2F1ED] border border-[#E5E4DF]"
                              referrerPolicy="no-referrer"
                            />
                          )}
                          <div className="min-w-0">
                            <h4 className="text-xs sm:text-sm font-semibold text-[#141519] truncate">
                              {item.product.name}
                            </h4>
                            <div className="text-xs text-[#575B66] tabular-nums">
                              Qty: <span className="font-semibold text-[#141519]">{item.quantity}</span> ×{' '}
                              {formatCurrency(item.product.price)}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs sm:text-sm font-bold text-[#141519] tabular-nums">
                            {formatCurrency(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Order Reference Receipt Card */}
                  {orderCreated && (
                    <div className="p-4 bg-[#EBF7F2] border-t border-[#BFE3D5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="emerald">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Order Reference Created</span>
                          </Badge>
                          <span className="font-mono text-xs font-bold text-[#141519] bg-white border border-[#BFE3D5] px-2.5 py-0.5 rounded-lg select-all">
                            {orderCreated.orderCode}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#095741] leading-snug">
                          Save this code. Once delivered, use it to submit a{' '}
                          <strong>Verified Purchase Review</strong> for {seller.shopName}.
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(orderCreated.orderCode);
                            setCopiedCode(orderCreated.orderCode);
                            toast.success('Order reference code copied');
                            setTimeout(() => setCopiedCode(null), 2000);
                          }}
                          className="border-[#BFE3D5] text-[#095741]"
                        >
                          {copiedCode === orderCreated.orderCode ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#0B6B50]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Code</span>
                            </>
                          )}
                        </Button>

                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate(`/shops/${seller.slug}`)}
                        >
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>Store Reviews</span>
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="p-4 sm:p-5 bg-[#F8F8F6] border-t border-[#E5E4DF] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => togglePreview(seller.id)}
                      className="text-xs font-semibold text-[#575B66] hover:text-[#141519] flex items-center gap-1 cursor-pointer"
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

                    <div className="flex flex-wrap items-center gap-2">
                      {isContacted && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveSellerItems(group)}
                          className="text-[#575B66] hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear shop items</span>
                        </Button>
                      )}

                      {!isOnline ? (
                        <Badge variant="amber" className="py-2 px-3">
                          <WifiOff className="w-3.5 h-3.5" />
                          <span>Internet connection required</span>
                        </Badge>
                      ) : group.isValidWhatsapp ? (
                        <Button
                          type="button"
                          variant="emerald"
                          size="lg"
                          disabled={isCreatingOrder[seller.id]}
                          onClick={() => handleOpenWhatsapp(group)}
                        >
                          <MessageSquare className="w-4 h-4 fill-white" />
                          <span>
                            {isCreatingOrder[seller.id]
                              ? 'Preparing order...'
                              : `Order from ${seller.shopName} on WhatsApp`}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                        </Button>
                      ) : (
                        <Badge variant="destructive" className="py-2 px-3">
                          Merchant WhatsApp number invalid or missing
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Message Preview Box */}
                  <AnimatePresence initial={false}>
                    {isPreviewOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="p-4 bg-[#141519] text-[#F2F1ED] text-xs font-mono border-t border-[#23252C] whitespace-pre-wrap leading-relaxed select-all">
                          {group.whatsappMessage}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              );
            })
          )}
        </div>

        {/* Right 1 Column: Customer Delivery Details & Summary */}
        <div className="space-y-6">
          <Card className="p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="font-display text-sm font-bold text-[#141519]">Your Delivery Details</h3>
              <p className="text-xs text-[#575B66] mt-0.5 leading-relaxed">
                Included in your pre-filled WhatsApp message so merchants can compute exact shipping.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <Label>Your Full Name</Label>
                <Input
                  type="text"
                  placeholder="e.g. Chinedu Eze"
                  value={customerInfo.name}
                  onChange={(e) => {
                    const next = { ...customerInfo, name: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label>WhatsApp / Phone Number</Label>
                <Input
                  type="tel"
                  placeholder="e.g. 0803 123 4567"
                  value={customerInfo.phone}
                  onChange={(e) => {
                    const next = { ...customerInfo, phone: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Street Address</Label>
                <Input
                  type="text"
                  placeholder="e.g. 14 Admiralty Way, Lekki Phase 1"
                  value={customerInfo.address}
                  onChange={(e) => {
                    const next = { ...customerInfo, address: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label>City / State</Label>
                <Input
                  type="text"
                  placeholder="e.g. Lagos, Nigeria"
                  value={customerInfo.city}
                  onChange={(e) => {
                    const next = { ...customerInfo, city: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Special Order Note</Label>
                <Textarea
                  rows={2}
                  placeholder="e.g. Size 43, preferred delivery before Friday"
                  value={customerInfo.note}
                  onChange={(e) => {
                    const next = { ...customerInfo, note: e.target.value };
                    setCustomerInfo(next);
                    validateCartWithServer(next);
                  }}
                />
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-[#141519]">Cart Breakdown</h3>

            <div className="space-y-2 text-xs divide-y divide-[#EFEEE9]">
              {sellerGroups.map((group) => (
                <div key={group.seller.id} className="pt-2 first:pt-0 flex items-center justify-between">
                  <span className="text-[#575B66] truncate max-w-40">{group.seller.shopName}</span>
                  <span className="font-semibold text-[#141519] tabular-nums">
                    {formatCurrency(group.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-[#141519]">Total Cart Value</span>
                <p className="text-[11px] text-[#8E929E]">Excludes shipping confirmed on WhatsApp</p>
              </div>
              <span className="font-sans text-lg font-semibold text-[#141519] tabular-nums">
                {formatCurrency(grandTotal)}
              </span>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                clearCart();
                toast.success('Entire cart cleared');
              }}
              className="w-full text-[#575B66] hover:text-rose-600 hover:bg-rose-50"
            >
              Clear Entire Cart
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};
