import React, { useState, useMemo } from 'react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  ShoppingBag,
  Store,
  ShieldCheck,
  MessageSquare,
  CreditCard,
  SlidersHorizontal,
  FileText,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';

interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string | React.ReactNode;
}

export const FAQPage: React.FC = () => {
  const { navigate } = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'gen-1': true, // Keep first question expanded by default
  });

  const categories = [
    'All',
    'General Questions',
    'Buyer Questions',
    'Merchant Questions',
    'Account & Google Login',
    'Products & Listings',
    'WhatsApp & Ordering',
    'Payments & Transactions',
    'Store Management',
    'Security & Verification',
    'Reports & Complaints',
  ];

  const faqData: FAQItem[] = useMemo(
    () => [
      // 1. General Questions
      {
        id: 'gen-1',
        category: 'General Questions',
        question: 'What is Vendora Nigeria?',
        answer:
          'Vendora is a curated multi-vendor marketplace connecting verified independent Nigerian artisans, craftsmen, and brand studios directly with buyers. Customers discover unique handmade luxury and lifestyle goods in a unified catalog and complete orders directly via WhatsApp.',
      },
      {
        id: 'gen-2',
        category: 'General Questions',
        question: 'How is Vendora different from standard e-commerce websites?',
        answer:
          'Unlike traditional marketplaces that charge high commissions, hold merchant payments, or require lengthy customer registration forms, Vendora enables direct buyer-to-seller communication on WhatsApp. Buyers can customize orders and negotiate delivery directly, while sellers keep 100% of their earnings.',
      },
      {
        id: 'gen-3',
        category: 'General Questions',
        question: 'Does Vendora operate nationwide in Nigeria?',
        answer:
          'Yes. Vendora features vetted merchants and delivery across all 36 Nigerian states and the Federal Capital Territory (Abuja). You can filter products by state, city, or LGA to discover artisans in your immediate area.',
      },

      // 2. Buyer Questions
      {
        id: 'buy-1',
        category: 'Buyer Questions',
        question: 'Do I need an account to browse and buy on Vendora?',
        answer:
          'No. Vendora has zero buyer registration friction. You do not need to create an account, memorize passwords, or provide personal details to browse, save favorites, compare items, or place orders.',
      },
      {
        id: 'buy-2',
        category: 'Buyer Questions',
        question: 'Can I add products from different sellers into one cart?',
        answer:
          'Yes! You can add products from multiple merchants into one basket. At checkout, Vendora automatically groups your items by seller, calculates subtotals, and generates separate WhatsApp orders for each merchant with one click.',
      },
      {
        id: 'buy-3',
        category: 'Buyer Questions',
        question: 'How do Wishlists and Recently Viewed items work for guests?',
        answer:
          'Vendora assigns a secure, private visitor identity to your browser. Your wishlist and recently viewed products are saved privately on your device and will remain available whenever you return using the same browser.',
      },
      {
        id: 'buy-4',
        category: 'Buyer Questions',
        question: 'Can other users or administrators see my favorites?',
        answer:
          'No. Every visitor has their own completely isolated favorites and wishlist storage. Neither other visitors nor logged-in merchants or administrators can view or access your private saved items.',
      },

      // 3. Merchant Questions
      {
        id: 'merch-1',
        category: 'Merchant Questions',
        question: 'Who can become a merchant on Vendora?',
        answer:
          'Any legitimate Nigerian craftsman, fashion designer, artisan, manufacturer, or retail studio offering authentic, quality products is eligible to apply for a merchant storefront on Vendora.',
      },
      {
        id: 'merch-2',
        category: 'Merchant Questions',
        question: 'Does Vendora charge commission on my sales?',
        answer:
          'No. Vendora does not deduct commission clawbacks from your sales. Transactions and delivery are arranged directly between you and your customers on your WhatsApp business line.',
      },
      {
        id: 'merch-3',
        category: 'Merchant Questions',
        question: 'How do I start selling?',
        answer:
          'Click "Sign In" on the navigation bar, authenticate with your Google account, and complete your basic store details (shop name, description, WhatsApp number, and store city). Once reviewed, you can start listing products.',
      },

      // 4. Account & Google Login
      {
        id: 'acc-1',
        category: 'Account & Google Login',
        question: 'Why does Vendora use Google-only authentication for merchants?',
        answer:
          'Google authentication provides high security without requiring password management. It prevents compromised credentials, verifies email identity automatically, and protects both sellers and platform administrators.',
      },
      {
        id: 'acc-2',
        category: 'Account & Google Login',
        question: 'Can any Google account be used to sign in or register?',
        answer:
          'Yes. Anyone with a valid Google account on their device can click "Continue with Google". Returning merchants access their existing store and catalog, while new users are guided through quick store onboarding.',
      },
      {
        id: 'acc-3',
        category: 'Account & Google Login',
        question: 'Will I lose my store if I log out and log in again?',
        answer:
          'Never. Your merchant profile, store settings, product listings, images, and reviews are permanently linked to your Google identity in our database. Logging back in with the same Google account restores your exact store immediately.',
      },

      // 5. Products & Listings
      {
        id: 'prod-1',
        category: 'Products & Listings',
        question: 'How are product images optimized when uploaded by sellers?',
        answer:
          'Vendora automatically compresses, resizes, and converts uploaded product images to high-efficiency WebP format before storage. This ensures ultra-fast page loading on mobile devices while maintaining sharp, professional clarity.',
      },
      {
        id: 'prod-2',
        category: 'Products & Listings',
        question: 'How many images can a seller upload per product?',
        answer:
          'Sellers can upload multiple high-resolution gallery images for every product. The first image serves as the primary catalog cover, and customers can tap any thumbnail or open a fullscreen lightbox to inspect details.',
      },
      {
        id: 'prod-3',
        category: 'Products & Listings',
        question: 'What happens when an item goes out of stock?',
        answer:
          'Sellers can manage inventory quantities from their seller dashboard. When stock reaches zero or is marked out of stock, the product detail page clearly indicates "Out of Stock" to prevent duplicate customer orders.',
      },

      // 6. WhatsApp & Ordering
      {
        id: 'wa-1',
        category: 'WhatsApp & Ordering',
        question: 'How does WhatsApp checkout work?',
        answer:
          'When you click "Order on WhatsApp" from your cart or product page, Vendora generates a pre-formatted message listing item names, quantities, unit prices, subtotal, and an official order reference code. Clicking the link opens WhatsApp with the message ready to send.',
      },
      {
        id: 'wa-2',
        category: 'WhatsApp & Ordering',
        question: 'What is the Official Order Reference Code?',
        answer:
          'Vendora automatically assigns a unique order code (e.g., ORD-2026-XXXX) to every order. This code helps the seller identify your cart items in their records and allows you to leave a verified review after delivery.',
      },
      {
        id: 'wa-3',
        category: 'WhatsApp & Ordering',
        question: 'Can I customize my order on WhatsApp?',
        answer:
          'Yes! That is one of the main advantages of Vendora. You can send custom sizing, color preferences, fabric specifications, or delivery deadlines directly in your WhatsApp conversation with the artisan.',
      },

      // 7. Payments & Transactions
      {
        id: 'pay-1',
        category: 'Payments & Transactions',
        question: 'How are payments handled on Vendora?',
        answer:
          'Payments are settled directly between buyers and merchants via direct bank transfer, POS, or cash-on-delivery as agreed during your WhatsApp discussion. Vendora never holds your money or charges transaction fees.',
      },
      {
        id: 'pay-2',
        category: 'Payments & Transactions',
        question: 'How can I ensure safe transactions?',
        answer:
          'Always look for the "Verified Merchant" badge on store profiles. For high-value custom items, agree on clear milestones, confirm bank account details matching the business name, and inspect items upon delivery before finalizing payment.',
      },
      {
        id: 'pay-3',
        category: 'Payments & Transactions',
        question: 'Who sets delivery and shipping costs?',
        answer:
          'Shipping fees depend on your location and the merchant studio location. Because orders are completed on WhatsApp, merchants provide exact courier rates (such as GIG Logistics, DHL, or local dispatch) directly to you.',
      },

      // 8. Store Management
      {
        id: 'store-1',
        category: 'Store Management',
        question: 'Can merchants update their store profile and WhatsApp number?',
        answer:
          'Yes. From the Seller Dashboard, merchants can update their shop name, store bio, logo, primary telephone, WhatsApp number, and physical studio or pickup location at any time.',
      },
      {
        id: 'store-2',
        category: 'Store Management',
        question: 'Can merchants track store views and WhatsApp clicks?',
        answer:
          'Yes. The Seller Dashboard includes a live analytics overview showing product views, customer visits, and WhatsApp order inquiries generated through your Vendora storefront.',
      },

      // 9. Security & Account Verification
      {
        id: 'sec-1',
        category: 'Security & Verification',
        question: 'What does the "Verified Merchant" badge mean?',
        answer:
          'The Verified Merchant badge confirms that the business has undergone administrative phone verification, valid Nigerian location validation, and product authenticity screening by the platform administrator.',
      },
      {
        id: 'sec-2',
        category: 'Security & Verification',
        question: 'How is the platform protected against fraudulent sellers?',
        answer:
          'Vendora operates a zero-tolerance policy against counterfeit items and deceptive practices. The administrator has complete authority to suspend or permanently ban rogue accounts and remove their storefronts from the platform.',
      },
      {
        id: 'sec-3',
        category: 'Security & Verification',
        question: 'Can banned merchants create new accounts?',
        answer:
          'No. Vendora maintains permanent server-side ban records tied to verified identities and contact numbers. Permanently banned users cannot log in or register new merchant profiles.',
      },

      // 10. Reports & Complaints
      {
        id: 'rep-1',
        category: 'Reports & Complaints',
        question: 'How do I report a suspicious product or merchant?',
        answer:
          'Every product detail page and merchant storefront has a "Report this Product" or "Report Store" button. You can select the reason (counterfeit, inaccurate pricing, unresponsive seller, prohibited item) and submit it directly to administrators.',
      },
      {
        id: 'rep-2',
        category: 'Reports & Complaints',
        question: 'How quickly are customer complaints addressed?',
        answer:
          'Our administrative moderation team reviews all reported listings within 24 hours. Listings found to violate platform standards are immediately suspended or deleted.',
      },
    ],
    []
  );

  // Filter questions based on search query and category
  const filteredFAQs = useMemo(() => {
    return faqData.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        (typeof item.answer === 'string' && item.answer.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });
  }, [faqData, selectedCategory, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const allExpanded: Record<string, boolean> = {};
    filteredFAQs.forEach((item) => {
      allExpanded[item.id] = true;
    });
    setExpandedIds(allExpanded);
  };

  const collapseAll = () => {
    setExpandedIds({});
  };

  // Group filtered questions by category
  const groupedFAQs = useMemo(() => {
    const groups: Record<string, FAQItem[]> = {};
    for (const item of filteredFAQs) {
      if (!groups[item.category]) {
        groups[item.category] = [];
      }
      groups[item.category].push(item);
    }
    return groups;
  }, [filteredFAQs]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Page Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 text-stone-700 text-xs font-semibold">
          <HelpCircle className="w-3.5 h-3.5 text-stone-500" />
          <span>Help &amp; Knowledge Base</span>
        </div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-stone-900 tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
          Quick, clear answers to common questions about buying, selling, WhatsApp ordering, and accounts on Vendora.
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-xl mx-auto">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search questions (e.g. WhatsApp, payment, account, delivery)..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-stone-200 rounded-2xl text-xs sm:text-sm text-stone-900 placeholder-stone-400 shadow-2xs focus:outline-hidden focus:border-stone-900 focus:ring-1 focus:ring-stone-900"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400 hover:text-stone-700 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const count =
              cat === 'All'
                ? faqData.length
                : faqData.filter((i) => i.category === cat).length;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isSelected ? 'bg-stone-700 text-white' : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Action Bar (Results count + Expand/Collapse) */}
        <div className="flex items-center justify-between text-xs text-stone-500 pt-2 border-t border-stone-200">
          <span>
            Showing <strong>{filteredFAQs.length}</strong> {filteredFAQs.length === 1 ? 'question' : 'questions'}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={expandAll}
              className="hover:text-stone-900 font-semibold cursor-pointer"
            >
              Expand All
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={collapseAll}
              className="hover:text-stone-900 font-semibold cursor-pointer"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* FAQ Accordion List */}
      <div className="space-y-6">
        {filteredFAQs.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-stone-200 p-8 space-y-3">
            <HelpCircle className="w-10 h-10 text-stone-300 mx-auto" />
            <h3 className="text-base font-bold text-stone-900">No matching questions found</h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              Try searching with different terms or select a different category above.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          Object.entries(groupedFAQs).map(([categoryName, items]) => (
            <div key={categoryName} className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500 px-1">
                {categoryName}
              </h2>

              <div className="space-y-2.5">
                {items.map((item) => {
                  const isExpanded = !!expandedIds[item.id];
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-2xs transition-all"
                    >
                      <button
                        type="button"
                        onClick={() => toggleExpand(item.id)}
                        className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-stone-50/50 cursor-pointer transition-colors"
                        aria-expanded={isExpanded}
                      >
                        <span className="text-xs sm:text-sm font-bold text-stone-900 leading-snug">
                          {item.question}
                        </span>
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-transform ${
                            isExpanded ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100 bg-stone-50/30">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Support CTA Box */}
      <div className="bg-stone-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-bold">Have a question not listed here?</h3>
          <p className="text-xs text-stone-400 max-w-md">
            Our support desk and merchant coordinators are ready to assist with orders, store setup, or inquiries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="px-5 py-2.5 bg-white text-stone-900 hover:bg-stone-100 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
        >
          <span>Contact Support</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
