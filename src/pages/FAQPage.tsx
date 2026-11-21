import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Input } from '@/src/components/ui/input';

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
    'gen-1': true,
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

  const filteredFAQs = useMemo(() => {
    return faqData.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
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
        <Badge variant="secondary" className="mx-auto">
          <HelpCircle className="w-3.5 h-3.5 text-[#0B6B50]" />
          <span>Help &amp; Knowledge Base</span>
        </Badge>
        <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#141519] tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
          Quick, clear answers to common questions about buying, selling, WhatsApp ordering, and accounts on Vendora.
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-xl mx-auto">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E929E] pointer-events-none" />
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search questions (e.g. WhatsApp, payment, account, delivery)..."
          className="h-12 pl-11 pr-16 rounded-2xl bg-white"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#575B66] hover:text-[#141519] cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Category Filter Strip */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const count =
              cat === 'All'
                ? faqData.length
                : faqData.filter((i) => i.category === cat).length;

            return (
              <Button
                key={cat}
                type="button"
                size="sm"
                variant={isSelected ? 'default' : 'secondary'}
                onClick={() => setSelectedCategory(cat)}
                className="rounded-xl whitespace-nowrap"
              >
                <span>{cat}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold tabular-nums ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-[#E5E4DF] text-[#575B66]'
                  }`}
                >
                  {count}
                </span>
              </Button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs text-[#575B66] pt-2 border-t border-[#E5E4DF]">
          <span>
            Showing <strong className="text-[#141519] tabular-nums">{filteredFAQs.length}</strong>{' '}
            {filteredFAQs.length === 1 ? 'question' : 'questions'}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={expandAll}
              className="hover:text-[#141519] font-semibold cursor-pointer"
            >
              Expand All
            </button>
            <span className="text-[#D4D2CB]">·</span>
            <button
              type="button"
              onClick={collapseAll}
              className="hover:text-[#141519] font-semibold cursor-pointer"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* FAQ Accordion List */}
      <div className="space-y-6">
        {filteredFAQs.length === 0 ? (
          <Card className="text-center py-16 px-8 space-y-3">
            <HelpCircle className="w-10 h-10 text-[#D4D2CB] mx-auto" />
            <h3 className="font-display text-base font-bold text-[#141519]">
              No matching questions found
            </h3>
            <p className="text-xs sm:text-sm text-[#575B66] max-w-sm mx-auto">
              Try searching with different terms or select a different category above.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
            >
              Reset Filters
            </Button>
          </Card>
        ) : (
          Object.entries(groupedFAQs).map(([categoryName, items]) => (
            <div key={categoryName} className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#575B66] px-1">
                {categoryName}
              </h2>

              <div className="space-y-2.5">
                {items.map((item) => {
                  const isExpanded = !!expandedIds[item.id];
                  return (
                    <Card key={item.id} className="overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleExpand(item.id)}
                        className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F8F8F6] cursor-pointer transition-colors"
                        aria-expanded={isExpanded}
                      >
                        <span className="font-display text-xs sm:text-sm font-bold text-[#141519] leading-snug">
                          {item.question}
                        </span>
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isExpanded
                              ? 'bg-[#141519] text-white'
                              : 'bg-[#F2F1ED] text-[#575B66]'
                          }`}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-3 text-xs sm:text-sm text-[#575B66] leading-relaxed border-t border-[#EFEEE9] bg-[#F8F8F6]/60">
                              {item.answer}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Support CTA Box */}
      <div className="bg-[#141519] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left shadow-md">
        <div className="space-y-1">
          <h3 className="font-display text-base sm:text-lg font-bold">
            Have a question not listed here?
          </h3>
          <p className="text-xs sm:text-sm text-[#C7CAD3] max-w-md">
            Vendora AI and our merchant coordinators are ready to assist with orders, store setup, or inquiries.
          </p>
        </div>

        <Button
          type="button"
          variant="emerald"
          size="lg"
          onClick={() => navigate('/support')}
          className="shrink-0"
        >
          <span>Open Customer Support</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
