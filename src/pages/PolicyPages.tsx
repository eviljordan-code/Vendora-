import React from 'react';
import { MessageSquare, Shield, HelpCircle, Mail, ArrowRight } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';

export const AboutPage: React.FC = () => {
  const { navigate } = useNavigation();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-3">
        <Badge variant="emerald">Multi-Vendor Commerce</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141519] tracking-tight">
          About Vendora Nigeria
        </h1>
        <p className="text-sm sm:text-base text-[#575B66] leading-relaxed max-w-2xl">
          Vendora Nigeria is a multi-vendor commerce platform built to solve modern retail in Africa: combining a unified catalog discovery experience with direct, personal WhatsApp communication between buyers and merchants.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 sm:p-7 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F2] border border-[#BFE3D5] flex items-center justify-center text-[#0B6B50]">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-bold text-[#141519]">
            Zero Customer Registration
          </h3>
          <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
            Customers browse and add products to their basket freely. We never force users to create accounts, remember passwords, or surrender unnecessary personal data just to view or buy products.
          </p>
        </Card>

        <Card className="p-6 sm:p-7 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F2] border border-[#BFE3D5] flex items-center justify-center text-[#0B6B50]">
            <MessageSquare className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-bold text-[#141519]">
            Seller-Grouped WhatsApp Checkout
          </h3>
          <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
            When a customer adds products from different merchants, Vendora automatically groups the items by seller ID and builds tailored WhatsApp click-to-chat links with verified line items and subtotals.
          </p>
        </Card>
      </div>

      <div className="bg-[#141519] text-white rounded-3xl p-7 sm:p-9 space-y-4 shadow-md">
        <h3 className="font-display text-lg sm:text-xl font-bold">
          Are you an artisanal maker or merchant?
        </h3>
        <p className="text-xs sm:text-sm text-[#C7CAD3] leading-relaxed max-w-xl">
          Apply to sell on Vendora. Reach thousands of customers and receive pre-formatted, detailed orders directly to your business WhatsApp without marketplace commission clawbacks.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button onClick={() => navigate('/login')} variant="emerald" size="lg">
            <span>Sign in with Google to Sell</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button
            onClick={() => navigate('/faq')}
            variant="secondary"
            size="lg"
            className="bg-white/10 text-white hover:bg-white/20 border border-white/15"
          >
            Read Our FAQ
          </Button>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { navigate } = useNavigation();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="space-y-2">
        <Badge variant="emerald">Support Desk</Badge>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
          Customer Support
        </h1>
        <p className="text-xs sm:text-sm text-[#575B66] leading-relaxed">
          Need help navigating Vendora or want to submit a formal complaint to our team? Use our AI-powered Customer Support Center — available for both guest customers and registered vendors.
        </p>
      </div>

      <Card className="p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[#141519]">
              <MessageSquare className="w-4 h-4 text-[#0B6B50]" />
              <span>Vendora AI</span>
            </div>
            <p className="text-[#575B66] leading-relaxed">
              Ask Vendora AI for instant answers about browsing, WhatsApp checkout, Google vendor sign-in, and store setup.
            </p>
          </div>

          <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[#141519]">
              <Mail className="w-4 h-4 text-[#0B6B50]" />
              <span>Complaint Escalation</span>
            </div>
            <p className="text-[#575B66] leading-relaxed">
              Submit verified issue reports with optional screenshots and receive a support reference number.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" variant="emerald" size="lg" onClick={() => navigate('/support')}>
            Open Customer Support Center
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={() => navigate('/faq')}>
            <HelpCircle className="w-4 h-4" />
            <span>Browse FAQ</span>
          </Button>
        </div>
      </Card>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-[#575B66] text-xs sm:text-sm leading-relaxed">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
          Terms of Service
        </h1>
        <p className="text-xs text-[#8E929E] mt-1">Last updated: October 2026</p>
      </div>

      <Card className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[#141519]">
            1. Platform Scope &amp; WhatsApp Architecture
          </h2>
          <p>
            Vendora Nigeria serves as a multi-vendor directory and communication conduit. Orders initiated through the platform generate pre-formatted WhatsApp messages linking customers directly to independent merchant telephone numbers. Vendora does not act as a payment escrow or centralized fulfillment depot for this version.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[#141519]">
            2. Merchant Obligations &amp; Verification
          </h2>
          <p>
            All sellers must submit valid shop information and active WhatsApp contact numbers. Sellers agree that product prices, availability, and descriptions published on their storefront are accurate. Vendora reserves the right to suspend or remove any seller found engaging in fraudulent activity.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[#141519]">3. Customer Privacy</h2>
          <p>
            Guest customers can shop and check out without account creation. Delivery addresses or contact names provided at checkout are only included in the customer&apos;s personal WhatsApp message draft and are not monetized or sold to third parties.
          </p>
        </div>
      </Card>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-[#575B66] text-xs sm:text-sm leading-relaxed">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
          Privacy Policy
        </h1>
        <p className="text-xs text-[#8E929E] mt-1">Last updated: October 2026</p>
      </div>

      <Card className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[#141519]">Guest Data Protection</h2>
          <p>
            We do not require customers to create accounts to purchase items. Your shopping basket is persisted locally in your web browser. When you initiate a WhatsApp order, the generated message is executed directly in your WhatsApp client.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[#141519]">
            Seller Data Collection
          </h2>
          <p>
            Sellers provide email addresses, business descriptions, and WhatsApp contact numbers to facilitate communications. This information is displayed on public seller shop pages to ensure buyer trust.
          </p>
        </div>
      </Card>
    </div>
  );
};
