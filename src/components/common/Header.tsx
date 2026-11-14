import React, { useState, useEffect } from 'react';
import {
  Menu,
  X,
  Search,
  ShoppingBag,
  Home,
  Store,
  User as UserIcon,
  Layers,
  Settings,
  MapPin,
  ChevronRight,
  LogOut,
  ShieldCheck,
  ChevronDown,
  Heart,
  Scale,
  Clock,
  HelpCircle,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { VendoraLogo, VendoraIcon } from './VendoraLogo';
import { useNavigation } from '../../context/NavigationContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { usePWA } from '../../context/PWAContext';
import { preferencesStorage } from '../../utils/preferences';

export const Header: React.FC = () => {
  const { currentPath, navigate } = useNavigation();
  const { itemCount } = useCart();
  const { user, seller, isOwnerAdmin, onboardingComplete, logout } = useAuth();
  const { location, openLocationModal } = useLocation();
  const { isInstallable, isInstalled, isIOS, isPrompting, triggerInstall } = usePWA();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [wishlistCount, setWishlistCount] = useState(0);
  const [compareCount, setCompareCount] = useState(0);

  // Sync counts on mount and updates
  useEffect(() => {
    const updateCounts = () => {
      setWishlistCount(preferencesStorage.getWishlist().length);
      setCompareCount(preferencesStorage.getComparison().length);
    };
    updateCounts();
    window.addEventListener('markethub_wishlist_updated', updateCounts);
    window.addEventListener('markethub_comparison_updated', updateCounts);
    window.addEventListener('storage', updateCounts);
    return () => {
      window.removeEventListener('markethub_wishlist_updated', updateCounts);
      window.removeEventListener('markethub_comparison_updated', updateCounts);
      window.removeEventListener('storage', updateCounts);
    };
  }, []);

  // Close drawer on path change
  useEffect(() => {
    setDrawerOpen(false);
    setUserDropdownOpen(false);
  }, [currentPath]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchInput.trim())}`);
      // Push URL with search query param for bookmarking/history
      window.history.pushState({}, '', `/products?search=${encodeURIComponent(searchInput.trim())}`);
    } else {
      navigate('/products');
    }
  };

  const handleNav = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
    setUserDropdownOpen(false);
  };

  const handleSignOut = async () => {
    await logout();
    setUserDropdownOpen(false);
    setDrawerOpen(false);
    navigate('/');
  };

  const displayLocation = location
    ? (location.city ? `${location.city}, ${location.state}` : (location.state || location.country))
    : 'Select Location';

  const isHomeActive = currentPath === '/' || currentPath === '';
  const isMerchantsActive = currentPath.startsWith('/shops');
  const isCategoriesActive = currentPath.startsWith('/categories');
  const isSettingsActive = currentPath === '/settings';
  const isWishlistActive = currentPath === '/wishlist';
  const isCompareActive = currentPath === '/compare';
  const isRecentlyViewedActive = currentPath === '/recently-viewed';
  const isFAQActive = currentPath === '/faq';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-4 h-16 sm:h-18">
            {/* LEFT ZONE: Hamburger Button + Vendora Brand Logo */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Hamburger Menu Button (Three-line top-left navigation strictly preserved) */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="w-10 h-10 rounded-2xl bg-stone-100 hover:bg-stone-200 active:bg-stone-300 text-stone-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Open Navigation Menu"
                title="Navigation Menu"
              >
                <Menu className="w-5 h-5 text-stone-900" />
              </button>

              {/* Vendora Brand Logo & Name (visible on mobile and desktop without any overlap) */}
              <button
                type="button"
                onClick={() => handleNav('/')}
                className="flex items-center shrink-0 cursor-pointer text-left py-1 pr-1"
                aria-label="Vendora Home"
              >
                <VendoraLogo size="sm" showSubtitle={false} />
              </button>
            </div>

            {/* SPACER: Ensures Vendora brand name has full breathing space */}
            <div className="flex-1 min-w-2" />

            {/* RIGHT ZONE: Desktop Actions + Cart + Amber Notification Bell + Auth */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Location Pill (Desktop) */}
              <button
                type="button"
                onClick={openLocationModal}
                className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200/80 border border-stone-200/80 rounded-full transition-all cursor-pointer group"
                title="Filter by your location"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-700 group-hover:scale-110 transition-transform shrink-0" />
                <span className="max-w-[120px] truncate text-stone-900 font-medium">
                  {displayLocation}
                </span>
                <ChevronDown className="w-3 h-3 text-stone-400 group-hover:text-stone-700 transition-colors shrink-0" />
              </button>

              {/* Wishlist Button (Desktop only; on mobile it is in the hamburger drawer) */}
              <button
                type="button"
                onClick={() => handleNav('/wishlist')}
                className="hidden md:flex relative items-center justify-center w-10 h-10 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-900 transition-colors cursor-pointer"
                title="View Saved Wishlist"
                aria-label="View Saved Wishlist"
              >
                <Heart className="w-4 h-4 text-stone-800" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center tabular-nums leading-none">
                    {wishlistCount}
                  </span>
                )}
              </button>

              {/* Product Comparison Button (Desktop only; on mobile it is in the hamburger drawer) */}
              <button
                type="button"
                onClick={() => handleNav('/compare')}
                className="hidden lg:flex relative items-center justify-center w-10 h-10 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-900 transition-colors cursor-pointer"
                title="Compare Products"
                aria-label="Compare Products"
              >
                <Scale className="w-4 h-4 text-stone-800" />
                {compareCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-stone-900 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center tabular-nums leading-none">
                    {compareCount}
                  </span>
                )}
              </button>

              {/* Single Shopping Bag Button */}
              <button
                type="button"
                onClick={() => handleNav('/cart')}
                className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-900 transition-colors cursor-pointer shrink-0"
                title="View Shopping Cart"
                aria-label="View Shopping Cart"
              >
                <ShoppingBag className="w-4 h-4 text-stone-900" />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-stone-900 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center tabular-nums leading-none">
                    {itemCount}
                  </span>
                )}
              </button>

              {/* Single Amber / Yellow Notification Bell */}
              <button
                type="button"
                onClick={() => handleNav('/faq')}
                className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-stone-950 transition-colors cursor-pointer shadow-xs shrink-0"
                title="Marketplace Notifications & Help"
                aria-label="Marketplace Notifications & Help"
              >
                <span className="relative">
                  <svg className="w-4 h-4 fill-stone-950 text-stone-950" viewBox="0 0 24 24">
                    <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z" />
                  </svg>
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-600 ring-2 ring-amber-400 animate-pulse" />
                </span>
              </button>

              {/* Account / User Section */}
              {user ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 p-1 rounded-full bg-stone-50 hover:bg-stone-100 border border-stone-200 transition-colors cursor-pointer"
                    aria-label="User Account Menu"
                  >
                    <img
                      src={user.avatarUrl || 'https://lh3.googleusercontent.com/a/default-user=s96-c'}
                      alt={user.displayName}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-stone-300"
                    />
                  </button>

                  {/* Dropdown Menu */}
                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-stone-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-4 py-3 border-b border-stone-100">
                        <p className="text-xs font-bold text-stone-900 truncate">{user.displayName}</p>
                        <p className="text-[11px] text-stone-500 font-mono truncate">{user.email}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-stone-100 text-stone-700">
                          {isOwnerAdmin
                            ? 'Marketplace Owner'
                            : seller?.approvalStatus
                            ? `Seller (${seller.approvalStatus})`
                            : 'New Seller'}
                        </span>
                      </div>

                      <div className="py-1">
                        {isOwnerAdmin ? (
                          <button
                            type="button"
                            onClick={() => handleNav('/admin')}
                            className="w-full px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 flex items-center gap-2 text-left cursor-pointer"
                          >
                            <ShieldCheck className="w-4 h-4 text-amber-500" />
                            Owner Admin Dashboard
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleNav(onboardingComplete ? '/seller/dashboard' : '/seller/onboarding')
                            }
                            className="w-full px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 flex items-center gap-2 text-left cursor-pointer"
                          >
                            <Store className="w-4 h-4 text-emerald-600" />
                            {onboardingComplete ? 'Seller Dashboard' : 'Complete Store Onboarding'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleNav('/settings')}
                          className="w-full px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 flex items-center gap-2 text-left cursor-pointer"
                        >
                          <Settings className="w-4 h-4 text-stone-500" />
                          Marketplace Settings
                        </button>
                      </div>

                      <div className="pt-1 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="w-full px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 text-left cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav('/login')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-stone-900 bg-white hover:bg-stone-50 border border-stone-300 rounded-full transition-all shadow-2xs cursor-pointer whitespace-nowrap"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================== */}
      {/* HAMBURGER SLIDING NAVIGATION DRAWER (PART 3)                    */}
      {/* ============================================================== */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-300"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />

          {/* Sliding Panel */}
          <div className="relative w-full max-w-xs sm:max-w-sm bg-white h-full shadow-2xl flex flex-col justify-between z-10 animate-in slide-in-from-left duration-250 ease-out">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-5 border-b border-stone-200 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('/')}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <VendoraLogo size="sm" showSubtitle={true} />
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="flex-1 overflow-y-auto">
              {/* Primary Navigation Options */}
              <div className="p-4 space-y-1">
                {/* 1. Home */}
                <button
                  type="button"
                  onClick={() => handleNav('/')}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer ${
                    isHomeActive
                      ? 'bg-stone-900 text-white font-bold shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Home className={`w-4 h-4 ${isHomeActive ? 'text-white' : 'text-stone-500'}`} />
                    <span className="text-xs sm:text-sm">Home</span>
                  </div>
                  {isHomeActive && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  )}
                </button>

                {/* 2. Merchants */}
                <button
                  type="button"
                  onClick={() => handleNav('/shops')}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer ${
                    isMerchantsActive
                      ? 'bg-stone-900 text-white font-bold shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Store
                      className={`w-4 h-4 ${isMerchantsActive ? 'text-white' : 'text-stone-500'}`}
                    />
                    <div>
                      <span className="text-xs sm:text-sm block">Merchants</span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 ${isMerchantsActive ? 'text-white' : 'text-stone-400'}`}
                  />
                </button>

                {/* 3. Categories */}
                <button
                  type="button"
                  onClick={() => handleNav('/categories')}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer ${
                    isCategoriesActive
                      ? 'bg-stone-900 text-white font-bold shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Layers
                      className={`w-4 h-4 ${isCategoriesActive ? 'text-white' : 'text-stone-500'}`}
                    />
                    <span className="text-xs sm:text-sm">Categories</span>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 ${isCategoriesActive ? 'text-white' : 'text-stone-400'}`}
                  />
                </button>

                {/* 4. Wishlist */}
                <button
                  type="button"
                  onClick={() => handleNav('/wishlist')}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer ${
                    isWishlistActive
                      ? 'bg-stone-900 text-white font-bold shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Heart
                      className={`w-4 h-4 ${isWishlistActive ? 'text-white' : 'text-stone-500'}`}
                    />
                    <span className="text-xs sm:text-sm">Saved Wishlist</span>
                  </div>
                  {wishlistCount > 0 ? (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isWishlistActive ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {wishlistCount}
                    </span>
                  ) : (
                    <ChevronRight
                      className={`w-4 h-4 ${isWishlistActive ? 'text-white' : 'text-stone-400'}`}
                    />
                  )}
                </button>

                {/* 5. Product Comparison */}
                <button
                  type="button"
                  onClick={() => handleNav('/compare')}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer ${
                    isCompareActive
                      ? 'bg-stone-900 text-white font-bold shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Scale
                      className={`w-4 h-4 ${isCompareActive ? 'text-white' : 'text-stone-500'}`}
                    />
                    <span className="text-xs sm:text-sm">Compare Products</span>
                  </div>
                  {compareCount > 0 ? (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isCompareActive ? 'bg-stone-800 text-white' : 'bg-stone-200 text-stone-800'
                    }`}>
                      {compareCount}
                    </span>
                  ) : (
                    <ChevronRight
                      className={`w-4 h-4 ${isCompareActive ? 'text-white' : 'text-stone-400'}`}
                    />
                  )}
                </button>

                {/* 6. Recently Viewed */}
                <button
                  type="button"
                  onClick={() => handleNav('/recently-viewed')}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer ${
                    isRecentlyViewedActive
                      ? 'bg-stone-900 text-white font-bold shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Clock
                      className={`w-4 h-4 ${isRecentlyViewedActive ? 'text-white' : 'text-stone-500'}`}
                    />
                    <span className="text-xs sm:text-sm">Recently Viewed</span>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 ${isRecentlyViewedActive ? 'text-white' : 'text-stone-400'}`}
                  />
                </button>

                {/* 4. Settings (New Section) */}
                <button
                  type="button"
                  onClick={() => handleNav('/settings')}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer ${
                    isSettingsActive
                      ? 'bg-stone-900 text-white font-bold shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Settings
                      className={`w-4 h-4 ${isSettingsActive ? 'text-white' : 'text-stone-500'}`}
                    />
                    <div>
                      <span className="text-xs sm:text-sm block">Settings</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full uppercase tracking-wider">
                    New
                  </span>
                </button>

                {/* 5. FAQ (Frequently Asked Questions) */}
                <button
                  type="button"
                  onClick={() => handleNav('/faq')}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer ${
                    isFAQActive
                      ? 'bg-stone-900 text-white font-bold shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <HelpCircle
                      className={`w-4 h-4 ${isFAQActive ? 'text-white' : 'text-stone-500'}`}
                    />
                    <div>
                      <span className="text-xs sm:text-sm block">FAQ &amp; Help</span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 ${isFAQActive ? 'text-white' : 'text-stone-400'}`}
                  />
                </button>

                {/* 9. Install App (Permanent option for visitors, customers, and vendors) */}
                {!isInstalled && (
                  <button
                    type="button"
                    disabled={isPrompting}
                    onClick={async () => {
                      setDrawerOpen(false);
                      await triggerInstall();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer bg-stone-900 hover:bg-stone-800 text-white font-bold shadow-xs mt-2 disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Download className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs sm:text-sm block">
                          {isPrompting ? 'Opening Install...' : 'Install App'}
                        </span>
                        <span className="text-[10px] font-medium text-stone-300 block truncate">
                          {isInstallable
                            ? 'Add Vendora to your device'
                            : isIOS
                            ? 'Add to iPhone / iPad Home Screen'
                            : 'Install Vendora on your device'}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                  </button>
                )}
              </div>

              {/* 5. Account Section */}
              <div className="mx-4 mt-2 p-3.5 bg-stone-50 border border-stone-200 rounded-2xl space-y-3">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-stone-700 shrink-0" />
                  <span className="text-xs font-bold text-stone-900">Account &amp; Selling</span>
                </div>

                {user ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={user.avatarUrl || 'https://lh3.googleusercontent.com/a/default-user=s96-c'}
                        alt={user.displayName}
                        className="w-8 h-8 rounded-full border border-stone-300 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-stone-900 truncate">{user.displayName}</p>
                        <p className="text-[10px] text-stone-500 font-mono truncate">{user.email}</p>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col gap-1.5">
                      {isOwnerAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleNav('/admin')}
                          className="w-full text-left px-3 py-2 text-xs font-bold text-stone-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl flex items-center justify-between cursor-pointer"
                        >
                          <span>Owner Admin Dashboard</span>
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleNav(onboardingComplete ? '/seller/dashboard' : '/seller/onboarding')
                          }
                          className="w-full text-left px-3 py-2 text-xs font-bold text-stone-900 bg-white hover:bg-stone-100 border border-stone-200 rounded-xl flex items-center justify-between cursor-pointer"
                        >
                          <span>{onboardingComplete ? 'Seller Dashboard' : 'Complete Store Setup'}</span>
                          <Store className="w-3.5 h-3.5 text-emerald-600" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full text-left px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => handleNav('/login')}
                      className="w-full py-2.5 px-3 bg-white hover:bg-stone-100 border border-stone-300 rounded-xl text-xs font-bold text-stone-900 flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleNav('/seller/register')}
                      className="w-full text-center text-[11px] font-semibold text-stone-600 hover:text-stone-900 hover:underline cursor-pointer"
                    >
                      Are you a seller? Register your store
                    </button>

                    <div className="pt-2 border-t border-stone-200">
                      <p className="text-[11px] text-stone-500 leading-snug">
                        💡 <strong>Note:</strong> Customers can browse and buy freely without an account.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Footer: App Mode Status + Location & Trust */}
            <div className="p-4 border-t border-stone-200 bg-stone-50 space-y-3 shrink-0">
              {isInstalled && (
                <div className="w-full flex items-center justify-between px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs">
                  <div className="flex items-center gap-2 text-emerald-900 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Vendora App Installed</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    App Mode
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  openLocationModal();
                }}
                className="w-full flex items-center justify-between p-3 bg-white hover:bg-stone-100 rounded-xl border border-stone-200 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 text-emerald-700 shrink-0 group-hover:scale-110 transition-transform" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-stone-400 font-semibold uppercase tracking-wider block">
                      Saved Shopping Location
                    </span>
                    <span className="text-xs font-bold text-stone-900 truncate block">
                      {location
                        ? location.formattedLocation || `${location.city ? `${location.city}, ` : ''}${location.state}`
                        : 'All Nigeria (Not Set)'}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-800 shrink-0 ml-2">Change</span>
              </button>

              <div className="text-[10px] text-stone-400 text-center">
                100% manual selection • Direct WhatsApp checkout
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
