import React, { useEffect, useState } from 'react';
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
import { api } from './services/api';
import { MarketplaceSettings } from './types';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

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

  // Route matcher
  const renderRoute = () => {
    const path = currentPath;

    // Homepage
    if (path === '/' || path === '') {
      return <HomePage />;
    }

    // Products list
    if (path === '/products') {
      return <ProductsPage />;
    }

    // Product detail: /products/:slug
    if (path.startsWith('/products/')) {
      const slug = path.replace('/products/', '');
      return <ProductDetailPage slugOrId={slug} />;
    }

    // Categories list
    if (path === '/categories') {
      return <CategoriesPage />;
    }

    // Category products: /categories/:slug
    if (path.startsWith('/categories/')) {
      const slug = path.replace('/categories/', '');
      return <ProductsPage initialCategory={slug} />;
    }

    // Shops directory
    if (path === '/shops') {
      return <ShopsDirectoryPage />;
    }

    // Shop detail: /shops/:slug
    if (path.startsWith('/shops/')) {
      const slug = path.replace('/shops/', '');
      return <ShopPage slug={slug} />;
    }

    // Cart
    if (path === '/cart') {
      return <CartPage />;
    }

    // Checkout
    if (path === '/checkout') {
      return <CheckoutPage />;
    }

    // Customer Settings
    if (path === '/settings') {
      return <SettingsPage />;
    }

    // Buyer Wishlist
    if (path === '/wishlist') {
      return <WishlistPage />;
    }

    // Recently Viewed
    if (path === '/recently-viewed') {
      return <RecentlyViewedPage />;
    }

    // Product Comparison
    if (path === '/compare') {
      return <ComparisonPage />;
    }

    // OAuth Callback handler for Supabase and Google OAuth redirects
    if (path === '/auth/callback' || path.startsWith('/auth/callback')) {
      return <AuthCallbackPage />;
    }

    // Unified Google Authentication route & legacy route aliases
    if (
      path === '/login' ||
      path === '/seller/login' ||
      path === '/seller/register' ||
      path === '/admin/login' ||
      path === '/forgot-password'
    ) {
      return <GoogleLoginPage />;
    }

    // Seller Onboarding
    if (path === '/seller/onboarding') {
      return <SellerOnboardingPage />;
    }

    // Seller Dashboard routes
    if (path.startsWith('/seller/dashboard') || path.startsWith('/seller/products') || path.startsWith('/seller/settings')) {
      if (!user) {
        return <GoogleLoginPage />;
      }
      if (!isOwnerAdmin && !onboardingComplete) {
        return <SellerOnboardingPage />;
      }
      return <SellerDashboardPage />;
    }

    // Admin routes - Strictly restricted to authorized owner
    if (path.startsWith('/admin')) {
      if (!user) {
        return <GoogleLoginPage />;
      }
      if (!isOwnerAdmin) {
        return (
          <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-stone-200 text-center shadow-lg">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-stone-900">Access Denied</h2>
            <p className="text-xs text-stone-600 mt-2 leading-relaxed">
              This administrative portal is restricted strictly to the authorized Vendora administrator.
            </p>
            <div className="mt-4 p-3 bg-stone-50 rounded-xl text-xs font-mono text-stone-600 border border-stone-200">
              Signed in as: {user.email}
            </div>
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={() => navigate('/')}
                className="w-full py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Return to Marketplace
              </button>
              <button
                onClick={logout}
                className="w-full py-2.5 bg-stone-100 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-200 transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        );
      }
      return <AdminDashboardPage />;
    }

    // Policy & Info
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

    // Fallback: 404
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-stone-900">404 - Page Not Found</h2>
        <p className="text-xs text-stone-500 mt-2">
          The requested page does not exist or has been moved.
        </p>
        <button
          onClick={() => navigate('/')}
          className="mt-6 inline-block px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Return to Storefront
        </button>
      </div>
    );
  };

  // Completely isolate the separate Admin Portal from normal Vendora marketplace chrome
  if (currentPath.startsWith('/admin') && user && isOwnerAdmin) {
    return (
      <>
        <OfflineBanner />
        <AdminDashboardPage />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf9] text-stone-900 selection:bg-stone-900 selection:text-white">
      <OfflineBanner />

      {/* Quiet top announcement strip */}
      {settings?.announcementText && (
        <div className="bg-stone-900 text-white text-[11px] font-medium py-1.5 px-4 text-center tracking-wide">
          <span>{settings.announcementText}</span>
        </div>
      )}

      {/* Main Top Header */}
      <Header />

      {/* Dynamic Page Content */}
      <main className="flex-1">
        {renderRoute()}
      </main>

      {/* Footer */}
      <Footer />

      {/* Global Location Selector Modal */}
      <LocationSelectorModal />

      {/* PWA Install Experience (Android/Chromium native prompt, iOS Safari guide & Desktop instructions) */}
      <PWAInstallBanner />
      <PWAInstallModal />
    </div>
  );
};

export default function App() {
  return (
    <NavigationProvider>
      <PWAProvider>
        <AuthProvider>
          <LocationProvider>
            <CartProvider>
              <RouterView />
            </CartProvider>
          </LocationProvider>
        </AuthProvider>
      </PWAProvider>
    </NavigationProvider>
  );
}
