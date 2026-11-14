import { CartProductDetail, Seller } from '../types';

/**
 * Normalizes a phone number to standard international format without '+' or spaces.
 * Particularly handles Nigerian phone conventions:
 * 0803XXXXXXX -> 234803XXXXXXX
 * +234 803 XXXXXXX -> 234803XXXXXXX
 */
export function normalizeWhatsappNumber(rawPhone: string): string {
  if (!rawPhone) return '';
  
  // Strip all non-digit characters
  let cleaned = rawPhone.replace(/\D/g, '');

  // Nigerian standard handling: 11 digits starting with 0 (e.g. 080..., 070..., 090..., 081...)
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = '234' + cleaned.substring(1);
  }

  // If starts with 00, remove leading zeros
  if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  }

  return cleaned;
}

/**
 * Validates if the normalized number looks like a real phone number
 */
export function isValidWhatsappNumber(phone: string): boolean {
  const normalized = normalizeWhatsappNumber(phone);
  // International E.164 without plus: usually 10 to 15 digits
  return /^\d{10,15}$/.test(normalized);
}

/**
 * Format currency into Nigerian Naira (NGN)
 */
export function formatCurrency(amount: number, symbol: string = '₦'): string {
  const rounded = Math.round(amount);
  return `${symbol}${rounded.toLocaleString('en-NG')}`;
}

export interface CustomerOrderInfo {
  name?: string;
  phone?: string;
  address?: string;
  city?: string;
  note?: string;
}

/**
 * Generates the WhatsApp checkout message according to marketplace specifications
 */
export function generateSellerWhatsappMessage(
  seller: Seller,
  items: CartProductDetail[],
  customerInfo?: CustomerOrderInfo,
  baseUrl: string = window.location.origin
): string {
  const sellerSubtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  const productLines = items
    .map((item, index) => {
      const unitPriceFormatted = formatCurrency(item.product.price);
      const lineTotalFormatted = formatCurrency(item.lineTotal);
      return `${index + 1}. ${item.product.name}\n   Quantity: ${item.quantity}\n   Unit Price: ${unitPriceFormatted}\n   Line Total: ${lineTotalFormatted}`;
    })
    .join('\n');

  const productLinks = items
    .map(
      (item) =>
        `• ${item.product.name}: ${baseUrl}/products/${item.product.slug || item.product.id}`
    )
    .join('\n');

  let customerSection = '';
  if (customerInfo && (customerInfo.name || customerInfo.address || customerInfo.city || customerInfo.note)) {
    const details = [];
    if (customerInfo.name) details.push(`Name: ${customerInfo.name}`);
    if (customerInfo.phone) details.push(`Phone: ${customerInfo.phone}`);
    if (customerInfo.address || customerInfo.city) {
      const fullAddr = [customerInfo.address, customerInfo.city].filter(Boolean).join(', ');
      details.push(`Delivery Address: ${fullAddr}`);
    }
    if (customerInfo.note) details.push(`Customer Note: ${customerInfo.note}`);
    
    if (details.length > 0) {
      customerSection = `\nCustomer Details:\n${details.join('\n')}\n`;
    }
  }

  const message = `Hello! I would like to order the following products from your store.

Seller/Shop: ${seller.shopName}

Products:
${productLines}

Subtotal for this seller: ${formatCurrency(sellerSubtotal)}
${customerSection}
Product links:
${productLinks}

Please confirm product availability, delivery charges, and payment instructions.

Thank you.`;

  return message;
}

/**
 * Builds the click-to-chat URL: https://wa.me/{phone}?text={encodedMessage}
 */
export function buildWhatsappUrl(
  phone: string,
  message: string
): { url: string; isValid: boolean; normalizedPhone: string } {
  const normalizedPhone = normalizeWhatsappNumber(phone);
  const isValid = isValidWhatsappNumber(normalizedPhone);

  if (!isValid) {
    return {
      url: '',
      isValid: false,
      normalizedPhone,
    };
  }

  const encoded = encodeURIComponent(message);
  return {
    url: `https://wa.me/${normalizedPhone}?text=${encoded}`,
    isValid: true,
    normalizedPhone,
  };
}
