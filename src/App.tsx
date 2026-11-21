import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ShieldAlert } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { NavigationProvider, useNavigation } from './context/NavigationContext';
import { LocationProvider } from './context/LocationContext';
import { LocationSelectorModal } from './components/location/LocationSelectorModal';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { PWAProvider } from './context/PWAContext';
import { OfflineBanner } from './components/pwa/OfflineBanner';
import { PWAInstallBanner, PWAInstallModal } from './components/pwa/PWAInstallUI';
import { TooltipProvider } from './components/ui/tooltip';
import { Toaster } from './components/ui/sonner';
import { Card } from './components/ui/card';
import { Button } from './components/ui/button';

// Pages
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { ShopsDirectoryPage } from './pages/ShopsDirectoryPage';
import { ShopPage } from './pages/ShopPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { GoogleLoginPage } from './pages/GoogleLoginPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { SellerOnboardingPage } from './pages/SellerOnboardingPage';
import { SellerDashboardPage } from './pages/SellerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutPage, ContactPage, TermsPage, PrivacyPage } from './pages/PolicyPages';
import { FAQPage } from './pages/FAQPage';
import { SettingsPage } from './pages/SettingsPage';
import { WishlistPage } from './pages/WishlistPage';
import { RecentlyViewedPage } from './pages/RecentlyViewedPage';
import { ComparisonPage } from './pages/ComparisonPage';
import { SupportPage } from './pages/SupportPage';
import { api } from './services/api';
import { MarketplaceSettings } from './types';

const RouterView: React.FC = () => {
  const { currentPath, navigate } = useNavigation();
  const { user, isOwnerAdmin, onboardingComplete, logout } = useAuth();
  const [settings, setSettings] = useState<MarketplaceSettings | null>(null);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => null);
  }, []);

  // Track real website visits on public/marketplace pages (never inside /admin)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (currentPath.startsWith('/admin') || currentPath.startsWith('/auth/callback')) return;

    try {
      let visitorId = localStorage.getItem('vendora_visitor_id');
      if (!visitorId) {
        visitorId = `vis_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem('vendora_visitor_id', visitorId);
      }

      let sessionId = sessionStorage.getItem('vendora_session_id');
      if (!sessionId) {
        sessionId = `ses_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('vendora_session_id', sessionId);
      }

      const normalizedPath = currentPath || '/';
      const lastTrackedRaw = sessionStorage.getItem('vendora_last_visit');
      if (lastTrackedRaw) {
        const lastTracked = JSON.parse(lastTrackedRaw);
        if (lastTracked.path === normalizedPath && Date.now() - lastTracked.ts < 60000) {
          return;
        }
      }

      sessionStorage.setItem(
        'vendora_last_visit',
        JSON.stringify({ path: normalizedPath, ts: Date.now() })
      );

      api.trackSiteVisit({ visitorId, sessionId, path: normalizedPath }).catch(() => null);
    } catch {
      // Ignore storage restrictions
    }
  }, [currentPath]);

  const renderRoute = () => {
    const path = currentPath;

    if (path === '/' || path === '') {
      return <HomePage />;
    }
    if (path === '/products') {
      return <ProductsPage />;
    }
    if (path.startsWith('/products/')) {
      const slug = path.replace('/products/', '');
      return <ProductDetailPage slugOrId={slug} />;
    }
    if (path === '/categories') {
      return <CategoriesPage />;
    }
    if (path.startsWith('/categories/')) {
      const slug = path.replace('/categories/', '');
      return <ProductsPage initialCategory={slug} />;
    }
    if (path === '/shops') {
      return <ShopsDirectoryPage />;
    }
    if (path.startsWith('/shops/')) {
      const slug = path.replace('/shops/', '');
      return <ShopPage slug={slug} />;
    }
    if (path === '/cart') {
      return <CartPage />;
    }
    if (path === '/checkout') {
      return <CheckoutPage />;
    }
    if (path === '/settings') {
      return <SettingsPage />;
    }
    if (path === '/wishlist') {
      return <WishlistPage />;
    }
    if (path === '/recently-viewed') {
      return <RecentlyViewedPage />;
    }
    if (path === '/compare') {
      return <ComparisonPage />;
    }
    if (path === '/auth/callback' || path.startsWith('/auth/callback')) {
      return <AuthCallbackPage />;
    }
    if (
      path === '/login' ||
      path === '/seller/login' ||
      path === '/seller/register' ||
      path === '/admin/login' ||
      path === '/forgot-password'
    ) {
      return <GoogleLoginPage />;
    }
    if (path === '/seller/onboarding') {
      return <SellerOnboardingPage />;
    }
    if (
      path.startsWith('/seller/dashboard') ||
      path.startsWith('/seller/products') ||
      path.startsWith('/seller/settings')
    ) {
      if (!user) {
        return <GoogleLoginPage />;
      }
      if (!isOwnerAdmin && !onboardingComplete) {
        return <SellerOnboardingPage />;
      }
      return <SellerDashboardPage />;
    }

    if (path.startsWith('/admin')) {
      if (!user) {
        return <GoogleLoginPage />;
      }
      if (!isOwnerAdmin) {
        return (
          <div className="max-w-md mx-auto px-4 py-16">
            <Card className="p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-[#141519]">Access Denied</h2>
                <p className="text-xs sm:text-sm text-[#575B66] mt-2 leading-relaxed">
                  This administrative portal is restricted strictly to the authorized Vendora administrator.
                </p>
              </div>
              <div className="p-3 bg-[#F8F8F6] rounded-xl text-xs font-mono text-[#575B66] border border-[#E5E4DF] break-all">
                Signed in as: {user.email}
              </div>
              <div className="pt-2 flex flex-col gap-2">
                <Button type="button" onClick={() => navigate('/')} className="w-full">
                  Return to Marketplace
                </Button>
                <Button type="button" variant="secondary" onClick={logout} className="w-full">
                  Sign Out
                </Button>
              </div>
            </Card>
          </div>
        );
      }
      return <AdminDashboardPage />;
    }

    if (path === '/support' || path === '/customer-support') {
      return <SupportPage />;
    }
    if (path === '/faq') {
      return <FAQPage />;
    }
    if (path === '/about') {
      return <AboutPage />;
    }
    if (path === '/contact') {
      return <ContactPage />;
    }
    if (path === '/terms') {
      return <TermsPage />;
    }
    if (path === '/privacy') {
      return <PrivacyPage />;
    }

    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <Card className="p-8 text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#141519]">404 — Page Not Found</h2>
          <p className="text-xs sm:text-sm text-[#575B66]">
            The requested page does not exist or may have moved.
          </p>
          <Button type="button" variant="emerald" onClick={() => navigate('/')}>
            Return to Storefront
          </Button>
        </Card>
      </div>
    );
  };

  if (currentPath.startsWith('/admin') && user && isOwnerAdmin) {
    return (
      <>
        <OfflineBanner />
        <AdminDashboardPage />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#141519] selection:bg-[#0B6B50] selection:text-white">
      <OfflineBanner />

      {settings?.announcementText && (
        <div className="bg-[#141519] text-stone-100 text-[11px] font-medium py-1.5 px-4 text-center">
          <span>{settings.announcementText}</span>
        </div>
      )}

      <Header />

      <main className="flex-1">
        <motion.div
          key={currentPath || '/'}
          initial={{ opacity: 0.92 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.14, ease: 'easeOut' }}
        >
          {renderRoute()}
        </motion.div>
      </main>

      <Footer />
      <LocationSelectorModal />
      <PWAInstallBanner />
      <PWAInstallModal />
    </div>
  );
};

export default function App() {
  return (
    <TooltipProvider delayDuration={200}>
      <NavigationProvider>
        <PWAProvider>
          <AuthProvider>
            <LocationProvider>
              <CartProvider>
                <RouterView />
                <Toaster position="top-right" />
              </CartProvider>
            </LocationProvider>
          </AuthProvider>
        </PWAProvider>
      </NavigationProvider>
    </TooltipProvider>
  );
}
