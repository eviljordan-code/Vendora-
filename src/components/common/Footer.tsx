import React from 'react';
import { MessageSquare, Shield, HelpCircle, ArrowRight } from 'lucide-react';
import { useNavigation } from '../../context/NavigationContext';
import { VendoraLogo } from './VendoraLogo';

export const Footer: React.FC = () => {
  const { navigate } = useNavigation();

  return (
    <footer className="bg-stone-900 text-stone-300 border-t border-stone-800 mt-16">
      {/* Simplified Trust Strip */}
      <div className="border-b border-stone-800 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-stone-400">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-stone-200">100% Vetted Nigerian Merchants</span>
            </div>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-semibold text-stone-200">Direct WhatsApp Checkout</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/faq')}
              className="text-stone-300 hover:text-white font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-stone-400" />
              <span>Questions? Browse our FAQ</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="md:col-span-2 space-y-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-left cursor-pointer"
            >
              <VendoraLogo size="sm" theme="light" />
            </button>
            <p className="text-xs text-stone-400 max-w-sm leading-relaxed">
              Curated marketplace connecting verified Nigerian artisans, studios, and makers with shoppers nationwide.
            </p>
            <div className="text-[11px] text-stone-500 pt-1">
              Nigerian Naira (NGN ₦) · Lagos, Nigeria
            </div>
          </div>

          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Shop</h5>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <button onClick={() => navigate('/products')} className="hover:text-white transition-colors cursor-pointer">
                  All Products
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/categories')} className="hover:text-white transition-colors cursor-pointer">
                  Categories
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/shops')} className="hover:text-white transition-colors cursor-pointer">
                  Featured Stores
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/cart')} className="hover:text-white transition-colors cursor-pointer">
                  Cart
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Merchants</h5>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <button onClick={() => navigate('/login')} className="hover:text-white transition-colors cursor-pointer">
                  Sell on Vendora
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/login')} className="hover:text-white transition-colors cursor-pointer">
                  Merchant Portal
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/faq')} className="hover:text-white transition-colors cursor-pointer">
                  Merchant FAQ
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Help &amp; Legal</h5>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <button onClick={() => navigate('/faq')} className="text-amber-400 hover:text-amber-300 font-semibold transition-colors cursor-pointer flex items-center gap-1">
                  <span>FAQ</span>
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/terms')} className="hover:text-white transition-colors cursor-pointer">
                  Terms of Service
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/privacy')} className="hover:text-white transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/contact')} className="hover:text-white transition-colors cursor-pointer">
                  Contact Support
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-500 gap-2">
          <p>© {new Date().getFullYear()} Vendora Nigeria. Direct multi-vendor WhatsApp commerce.</p>
          <div className="flex items-center gap-3">
            <span>Verified SSL / TLS</span>
            <span>·</span>
            <span>Zero Customer Registration</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
