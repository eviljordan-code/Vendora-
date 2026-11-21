import React from 'react';
import { MessageSquare, ShieldCheck, HelpCircle, ArrowRight } from 'lucide-react';
import { useNavigation } from '../../context/NavigationContext';
import { VendoraLogo } from './VendoraLogo';

export const Footer: React.FC = () => {
  const { navigate } = useNavigation();

  return (
    <footer className="bg-[#141519] text-stone-300 border-t border-white/10 mt-20">
      <div className="border-b border-white/10 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-stone-400">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#34D399] shrink-0" />
                <span className="font-semibold text-stone-100">Vetted Nigerian Merchants</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-semibold text-stone-100">Direct WhatsApp Checkout</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/faq')}
              className="text-stone-200 hover:text-white font-semibold flex items-center gap-1.5 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-[#34D399]" />
              <span>Browse Frequently Asked Questions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="md:col-span-2 space-y-3.5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-left"
            >
              <VendoraLogo size="sm" theme="light" />
            </button>
            <p className="text-xs sm:text-sm text-stone-400 max-w-sm leading-relaxed">
              Curated Nigerian marketplace connecting verified independent artisans, studios, and merchants with shoppers nationwide.
            </p>
            <p className="text-xs text-stone-500">
              Nigerian Naira (NGN ₦) · Customer accounts not required
            </p>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-white mb-3.5">Marketplace</h4>
            <ul className="space-y-2.5 text-xs text-stone-400">
              <li>
                <button onClick={() => navigate('/products')} className="hover:text-white transition-colors">
                  All Products
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/categories')} className="hover:text-white transition-colors">
                  Categories
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/shops')} className="hover:text-white transition-colors">
                  Featured Stores
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/cart')} className="hover:text-white transition-colors">
                  Shopping Bag
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-white mb-3.5">For Sellers</h4>
            <ul className="space-y-2.5 text-xs text-stone-400">
              <li>
                <button onClick={() => navigate('/login')} className="hover:text-white transition-colors">
                  Sell on Vendora
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/login')} className="hover:text-white transition-colors">
                  Merchant Portal
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/settings')} className="hover:text-white transition-colors">
                  Preferences &amp; Install
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-white mb-3.5">Support &amp; Legal</h4>
            <ul className="space-y-2.5 text-xs text-stone-400">
              <li>
                <button onClick={() => navigate('/support')} className="text-[#34D399] hover:text-emerald-300 font-semibold transition-colors">
                  Customer Support
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/faq')} className="hover:text-white transition-colors">
                  FAQ
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/terms')} className="hover:text-white transition-colors">
                  Terms of Service
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/privacy')} className="hover:text-white transition-colors">
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-2">
          <p>© {new Date().getFullYear()} Vendora Nigeria. Direct multi-vendor WhatsApp commerce.</p>
          <p>Zero Customer Registration · Direct Merchant Order Routing</p>
        </div>
      </div>
    </footer>
  );
};
