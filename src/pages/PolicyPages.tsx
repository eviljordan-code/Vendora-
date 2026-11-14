import React, { useState } from 'react';
import { MessageSquare, Shield, HelpCircle, Mail, CheckCircle2 } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';

export const AboutPage: React.FC = () => {
  const { navigate } = useNavigation();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
          About Vendora Nigeria
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          Vendora Nigeria is a multi-vendor commerce platform built to solve the modern retail challenge in Africa: combining a unified catalog discovery experience with direct, personal WhatsApp communication between buyers and merchants.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-6 bg-white rounded-xl border border-stone-200 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-stone-100 flex items-center justify-center text-stone-900">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-stone-900">Zero Customer Registration</h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Customers browse and add products to their basket freely. We never force users to create accounts, remember passwords, or surrender unnecessary personal data just to view or buy products.
          </p>
        </div>

        <div className="p-6 bg-white rounded-xl border border-stone-200 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-stone-100 flex items-center justify-center text-stone-900">
            <MessageSquare className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-stone-900">Seller-Grouped WhatsApp Checkout</h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            When a customer adds products from different merchants, Vendora automatically groups the items by seller ID and builds tailored WhatsApp click-to-chat links with verified line items and subtotals.
          </p>
        </div>
      </div>

      <div className="bg-stone-900 text-white rounded-xl p-8 space-y-4">
        <h3 className="text-lg font-bold">Are you an artisanal maker or merchant?</h3>
        <p className="text-xs text-stone-300 leading-relaxed max-w-xl">
          Apply to sell on Vendora. Reach thousands of customers and receive pre-formatted, detailed orders directly to your business WhatsApp without marketplace commission clawbacks.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => navigate('/login')}
            className="px-4 py-2.5 bg-white text-stone-900 rounded-lg text-xs font-bold hover:bg-stone-100 transition-colors cursor-pointer"
          >
            Sign in with Google to Sell
          </button>
          <button
            onClick={() => navigate('/faq')}
            className="px-4 py-2.5 bg-stone-800 hover:bg-stone-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            Read Our FAQ
          </button>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Contact Support</h1>
        <p className="text-xs text-stone-500 mt-1">
          Have questions about an order or applying as a seller? Reach out to our team.
        </p>
      </div>

      {submitted ? (
        <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
          <h3 className="text-sm font-bold text-emerald-900">Message Received</h3>
          <p className="text-xs text-emerald-700">
            Thank you for contacting Vendora. Our support desk will respond to your email within 24 hours.
          </p>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="bg-white p-6 rounded-xl border border-stone-200 space-y-4 text-xs"
        >
          <div>
            <label className="block font-medium text-stone-700 mb-1">Your Name</label>
            <input
              required
              type="text"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              placeholder="e.g. Amaka Obi"
            />
          </div>

          <div>
            <label className="block font-medium text-stone-700 mb-1">Email Address</label>
            <input
              required
              type="email"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              placeholder="you@domain.com"
            />
          </div>

          <div>
            <label className="block font-medium text-stone-700 mb-1">Subject</label>
            <input
              required
              type="text"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              placeholder="Inquiry about seller registration or orders"
            />
          </div>

          <div>
            <label className="block font-medium text-stone-700 mb-1">Message</label>
            <textarea
              required
              rows={4}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              placeholder="How can we assist you?"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-stone-900 text-white font-semibold rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Send Inquiry
          </button>
        </form>
      )}
    </div>
  );
};

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-stone-700 text-xs sm:text-sm leading-relaxed">
      <h1 className="text-2xl font-bold tracking-tight text-stone-900">Terms of Service</h1>
      <p className="text-xs text-stone-500">Last updated: October 2026</p>

      <div className="space-y-4 bg-white p-6 rounded-xl border border-stone-200">
        <h2 className="text-base font-bold text-stone-900">1. Platform Scope &amp; WhatsApp Architecture</h2>
        <p>
          Vendora Nigeria serves as a multi-vendor directory and communication conduit. Orders initiated through the platform generate pre-formatted WhatsApp messages linking customers directly to independent merchant telephone numbers. Vendora does not act as a payment escrow or centralized fulfillment depot for this version.
        </p>

        <h2 className="text-base font-bold text-stone-900">2. Merchant Obligations &amp; Verification</h2>
        <p>
          All sellers must submit valid shop information and active WhatsApp contact numbers. Sellers agree that product prices, availability, and descriptions published on their storefront are accurate. Vendora reserves the right to suspend or remove any seller found engaging in fraudulent activity.
        </p>

        <h2 className="text-base font-bold text-stone-900">3. Customer Privacy</h2>
        <p>
          Guest customers can shop and check out without account creation. Delivery addresses or contact names provided at checkout are only included in the customer&apos;s personal WhatsApp message draft and are not monetized or sold to third parties.
        </p>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-stone-700 text-xs sm:text-sm leading-relaxed">
      <h1 className="text-2xl font-bold tracking-tight text-stone-900">Privacy Policy</h1>
      <p className="text-xs text-stone-500">Last updated: October 2026</p>

      <div className="space-y-4 bg-white p-6 rounded-xl border border-stone-200">
        <h2 className="text-base font-bold text-stone-900">Guest Data Protection</h2>
        <p>
          We do not require customers to create accounts to purchase items. Your shopping basket is persisted locally in your web browser. When you initiate a WhatsApp order, the generated message is executed directly in your WhatsApp client.
        </p>

        <h2 className="text-base font-bold text-stone-900">Seller Data Collection</h2>
        <p>
          Sellers provide email addresses, business descriptions, and WhatsApp contact numbers to facilitate communications. This information is displayed on public seller shop pages to ensure buyer trust.
        </p>
      </div>
    </div>
  );
};
