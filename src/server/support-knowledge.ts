/**
 * Structured Knowledge Base for Vendora Nigeria AI Customer Support.
 * Derived strictly from verified, existing marketplace functionality.
 * Easily maintainable as platform features evolve.
 */

export interface KnowledgeArticle {
  id: string;
  topic: string;
  audience: 'all' | 'customers' | 'vendors';
  keywords: string[];
  summary: string;
  details: string[];
}

export const VENDORA_KNOWLEDGE_BASE: KnowledgeArticle[] = [
  {
    id: 'platform-overview',
    topic: 'About Vendora & User Account Structure',
    audience: 'all',
    keywords: ['vendora', 'what is', 'about', 'account', 'login', 'register', 'customer', 'vendor', 'sign in'],
    summary:
      'Vendora Nigeria is a curated multi-vendor marketplace connecting independent vetted Nigerian artisans, designers, and studios directly with shoppers across all 36 states and FCT Abuja (currency: NGN ₦).',
    details: [
      'Customers DO NOT create accounts, register, or sign in. Shoppers browse products, save items to their browser Wishlist, compare products, build a shopping cart, and check out directly via WhatsApp without registration.',
      'Vendors (Merchants) are the ONLY users who create accounts on Vendora (besides the private platform administrator).',
      'Vendor registration and sign-in use Google authentication ONLY ("Continue with Google"). Email/password login, password resets, and OTP sign-in do not exist on Vendora.',
      'Vendora does not offer live human chat, voice calls, or internal customer-to-vendor messaging inside the website; buyer-to-seller order communication takes place on WhatsApp.',
    ],
  },
  {
    id: 'browsing-and-location',
    topic: 'Browsing Products, Categories & Location Filtering',
    audience: 'customers',
    keywords: ['browse', 'search', 'filter', 'location', 'state', 'city', 'lga', 'category', 'wishlist', 'compare', 'recently viewed'],
    summary:
      'Shoppers can discover products by keyword search, category pages (/categories), merchant directory (/shops), or manual Nigerian location filtering.',
    details: [
      'Location filtering is 100% manual (State, City/Town, and LGA) via the location selector or Customer Settings (/settings). Vendora never forces intrusive browser GPS prompts.',
      'Customers can save products to their Wishlist (/wishlist), inspect Recently Viewed items (/recently-viewed), and compare items side-by-side (/compare). Preferences stay stored privately in the shopper’s own browser.',
      'Products show price in Nigerian Naira (₦), stock availability status (In Stock, Limited Stock, Out of Stock, Preorder), merchant details, and multi-photo galleries.',
    ],
  },
  {
    id: 'whatsapp-checkout',
    topic: 'Shopping Cart & Seller-Grouped WhatsApp Checkout',
    audience: 'customers',
    keywords: ['cart', 'checkout', 'whatsapp', 'order', 'payment', 'pay', 'transfer', 'gateway', 'card', 'delivery', 'shipping', 'refund'],
    summary:
      'Vendora aggregates cart items from multiple merchants and groups them automatically by seller for direct WhatsApp click-to-chat checkout.',
    details: [
      'Add products from one or multiple vendors to your Cart (/cart). On Checkout (/checkout), items are grouped separately per vendor.',
      'Clicking "Order on WhatsApp" generates a pre-formatted WhatsApp message containing item names, quantities, unit prices, subtotal, delivery info you typed, and a unique Official Order Reference Code (e.g., ORD-...).',
      'Vendora does NOT have an integrated online card/payment gateway, wallet, or escrow system. Payment (such as bank transfer or agreed cash-on-delivery) and courier delivery fees are arranged directly between buyer and vendor on WhatsApp.',
      'Vendora never charges buyers checkout fees or deducts commissions from vendor sales.',
      'To review a merchant safely, always look for the Verified Merchant status and request/use your Order Reference Code (ORD-...) when submitting a review on the merchant’s shop page.',
    ],
  },
  {
    id: 'vendor-onboarding-and-dashboard',
    topic: 'Vendor Registration, Onboarding & Store Dashboard',
    audience: 'vendors',
    keywords: ['sell', 'seller', 'vendor', 'onboarding', 'dashboard', 'verify', 'verification', 'pending', 'approved', 'store', 'shop'],
    summary:
      'Vendors sign in with Google, complete Store Onboarding, and manage products, store profile, reviews, and analytics in the Vendor Dashboard.',
    details: [
      'To become a vendor: go to Sign In (/login), click "Continue with Google", then complete Store Onboarding (/seller/onboarding) with Shop Name, Description, Contact Phone, WhatsApp Number, and Nigerian State/City/LGA.',
      'New vendor stores start in pending verification and either get verified automatically after the scheduled verification delay or reviewed by administration before appearing publicly.',
      'Inside the Vendor Dashboard (/seller/dashboard), approved vendors can: upload new products (up to 8 optimized JPG/JPEG/PNG/WEBP images up to 5MB each), edit prices/stock/availability, toggle featured products, permanently delete products, update store profile/WhatsApp/announcement, inspect store analytics (product views, store visits, WhatsApp clicks), reply to customer reviews, and confirm WhatsApp orders.',
      'Product deletion in the Vendor Dashboard permanently removes the product record and unreferenced uploaded images from the database.',
      'Vendora enforces a strict ban & deleted-account policy: banned or permanently deleted vendor accounts cannot re-register or sign back in with Google.',
    ],
  },
  {
    id: 'pwa-installation',
    topic: 'Installing the Vendora App (PWA)',
    audience: 'all',
    keywords: ['install', 'app', 'pwa', 'android', 'iphone', 'ipad', 'ios', 'home screen', 'offline', 'download'],
    summary:
      'Vendora works as an installable Progressive Web App (PWA) so you can launch it from your home screen like a native app.',
    details: [
      'You can tap "Install App" inside the navigation drawer menu or Settings page.',
      'On Android (Chrome/Edge): triggers the browser install prompt when supported.',
      'On iPhone/iPad (Safari): opens a step-by-step guide showing how to tap Share -> "Add to Home Screen".',
      'On Desktop browsers: opens native install when supported or step-by-step browser instructions.',
    ],
  },
  {
    id: 'policies-and-complaints',
    topic: 'Privacy, Sponsored Ads, Policies & Submitting Complaints',
    audience: 'all',
    keywords: ['privacy', 'terms', 'policy', 'complaint', 'report', 'problem', 'issue', 'bug', 'scam', 'fraud', 'dispute', 'support', 'ad', 'ads', 'advertisement', 'advertisements', 'sponsored', 'faq'],
    summary:
      'Users can ask Vendora AI questions or report problems including suspicious vendors, misleading products, unresponsive sellers, upload/technical bugs, or inappropriate sponsored advertisements.',
    details: [
      'Vendora displays platform-approved Sponsored Advertisements on storefront placements (homepage banner and feed). If a sponsored advertisement is misleading or inappropriate, anyone can report it through Customer Support (/support).',
      'Both unauthenticated guest customers and signed-in vendors can submit complaints via Customer Support (/support) without creating any customer account.',
      'Every product page and shop page also provides a direct Report button for flagging counterfeit or inaccurate listings.',
      'Submitted complaints receive a unique Complaint Reference Number (e.g., CMP-...) and are securely logged and forwarded to Vendora’s private support review administrator.',
      'For general self-service answers, shoppers and merchants can also visit the FAQ page (/faq), Terms of Service (/terms), Privacy Policy (/privacy), and Customer Settings (/settings).',
    ],
  },
];

export function buildKnowledgeBasePromptText(categories: Array<{ name: string; description: string }>): string {
  const articleBlocks = VENDORA_KNOWLEDGE_BASE.map(
    (a) =>
      `### ${a.topic}\n${a.summary}\n${a.details.map((d) => `- ${d}`).join('\n')}`
  ).join('\n\n');

  const categoryList =
    categories.length > 0
      ? categories.map((c) => `- ${c.name}: ${c.description}`).join('\n')
      : '- Footwear & Shoes\n- Bags & Luggage\n- Watches & Jewelry\n- Tech Accessories\n- Fashion & Apparel\n- Home & Living';

  return `VENDORA OFFICIAL KNOWLEDGE BASE (STRICT GROUND TRUTH)

${articleBlocks}

### Live Marketplace Product Categories
${categoryList}`;
}
