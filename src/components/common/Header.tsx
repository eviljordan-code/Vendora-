import React, { useState, useEffect } from 'react';
import {
  Menu,
  ShoppingBag,
  Home,
  Store,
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
  MessageSquare,
} from 'lucide-react';
import { VendoraLogo } from './VendoraLogo';
import { useNavigation } from '../../context/NavigationContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { usePWA } from '../../context/PWAContext';
import { preferencesStorage } from '../../utils/preferences';
import { Button } from '@/src/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/src/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/src/components/ui/dropdown-menu';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/src/components/ui/tooltip';

export const Header: React.FC = () => {
  const { currentPath, navigate } = useNavigation();
  const { itemCount } = useCart();
  const { user, seller, isOwnerAdmin, onboardingComplete, logout } = useAuth();
  const { location, openLocationModal } = useLocation();
  const { isInstallable, isInstalled, isIOS, isPrompting, triggerInstall } = usePWA();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [compareCount, setCompareCount] = useState(0);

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

  useEffect(() => {
    setDrawerOpen(false);
  }, [currentPath]);

  const handleNav = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
  };

  const handleSignOut = async () => {
    await logout();
    setDrawerOpen(false);
    navigate('/');
  };

  const displayLocation = location
    ? location.city
      ? `${location.city}, ${location.state}`
      : location.state || location.country
    : 'All Nigeria';

  const isHomeActive = currentPath === '/' || currentPath === '';
  const isProductsActive = currentPath.startsWith('/products');
  const isMerchantsActive = currentPath.startsWith('/shops');
  const isCategoriesActive = currentPath.startsWith('/categories');
  const isSettingsActive = currentPath === '/settings';
  const isWishlistActive = currentPath === '/wishlist';
  const isCompareActive = currentPath === '/compare';
  const isRecentlyViewedActive = currentPath === '/recently-viewed';
  const isFAQActive = currentPath === '/faq';
  const isSupportActive = currentPath === '/support' || currentPath === '/customer-support';

  const navItems = [
    { label: 'Products', path: '/products', active: isProductsActive },
    { label: 'Categories', path: '/categories', active: isCategoriesActive },
    { label: 'Merchants', path: '/shops', active: isMerchantsActive },
    { label: 'Support', path: '/support', active: isSupportActive },
    { label: 'FAQ', path: '/faq', active: isFAQActive },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-md border-b border-[#E5E4DF]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 sm:gap-8 h-16">
            {/* ZONE 1: Navigation Menu Trigger + Brand Wordmark */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="w-10 h-10 rounded-xl bg-[#F2F1ED] hover:bg-[#E5E4DF] text-[#141519] flex items-center justify-center transition-colors shrink-0"
                aria-label="Open Navigation Menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => handleNav('/')}
                className="flex items-center shrink-0 text-left py-1 pr-1"
                aria-label="Vendora Home"
              >
                <VendoraLogo size="sm" showSubtitle={false} />
              </button>
            </div>

            {/* ZONE 2: Clean Desktop Navigation Links */}
            <nav
              aria-label="Primary Marketplace Navigation"
              className="hidden lg:flex items-center gap-7 font-display text-xs sm:text-[13px] font-medium text-[#575B66]"
            >
              {navItems.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    item.active ? 'font-semibold text-[#141519]' : 'hover:text-[#141519]'
                  }`}
                >
                  {item.label}
                  {item.active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#0B6B50]" />
                  )}
                </button>
              ))}
            </nav>

            {/* ZONE 3: Location, Saved Tools, Cart & Account */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Location Selector (Desktop) */}
              <button
                type="button"
                onClick={openLocationModal}
                className="hidden md:inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] hover:bg-[#F2F1ED] text-xs font-medium text-[#141519] transition-colors whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5 text-[#0B6B50] shrink-0" />
                <span className="max-w-[115px] truncate">{displayLocation}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#575B66] shrink-0" />
              </button>

              {/* Wishlist Icon (Desktop) */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => handleNav('/wishlist')}
                    className="hidden sm:inline-flex relative items-center justify-center w-10 h-10 rounded-xl bg-[#F2F1ED] hover:bg-[#E5E4DF] text-[#141519] transition-colors shrink-0"
                    aria-label="Saved Wishlist"
                  >
                    <Heart className="w-4 h-4" />
                    {wishlistCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center tabular-nums leading-none">
                        {wishlistCount}
                      </span>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>Saved Wishlist</TooltipContent>
              </Tooltip>

              {/* Shopping Cart */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => handleNav('/cart')}
                    className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-[#F2F1ED] hover:bg-[#E5E4DF] text-[#141519] transition-colors shrink-0"
                    aria-label="Shopping Cart"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {itemCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-[#0B6B50] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center tabular-nums leading-none">
                        {itemCount}
                      </span>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>Shopping Bag</TooltipContent>
              </Tooltip>

              {/* Account Dropdown or Sign In Button */}
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-2 h-10 pl-1.5 pr-2.5 rounded-xl bg-[#F8F8F6] hover:bg-[#F2F1ED] border border-[#E5E4DF] transition-colors shrink-0"
                      aria-label="Account Menu"
                    >
                      <img
                        src={user.avatarUrl || 'https://lh3.googleusercontent.com/a/default-user=s96-c'}
                        alt={user.displayName}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-lg object-cover border border-[#E5E4DF]"
                      />
                      <ChevronDown className="w-3.5 h-3.5 text-[#575B66] hidden sm:block" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64">
                    <div className="px-3 py-2.5 border-b border-[#E5E4DF]">
                      <p className="font-display text-xs font-bold text-[#141519] truncate">
                        {user.displayName}
                      </p>
                      <p className="text-[11px] text-[#575B66] font-mono truncate">{user.email}</p>
                      <p className="text-[11px] font-semibold text-[#0B6B50] mt-1">
                        {isOwnerAdmin
                          ? 'Marketplace Owner'
                          : seller?.approvalStatus
                          ? `Merchant · ${seller.approvalStatus}`
                          : 'Merchant Account'}
                      </p>
                    </div>

                    <div className="py-1">
                      {isOwnerAdmin ? (
                        <DropdownMenuItem onClick={() => handleNav('/admin')}>
                          <ShieldCheck className="w-4 h-4 text-amber-600" />
                          <span>Owner Admin Portal</span>
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onClick={() =>
                            handleNav(onboardingComplete ? '/seller/dashboard' : '/seller/onboarding')
                          }
                        >
                          <Store className="w-4 h-4 text-[#0B6B50]" />
                          <span>
                            {onboardingComplete ? 'Seller Dashboard' : 'Complete Store Onboarding'}
                          </span>
                        </DropdownMenuItem>
                      )}

                      <DropdownMenuItem onClick={() => handleNav('/settings')}>
                        <Settings className="w-4 h-4 text-[#575B66]" />
                        <span>Marketplace Settings</span>
                      </DropdownMenuItem>
                    </div>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      onClick={handleSignOut}
                      className="text-rose-600 focus:bg-rose-50 focus:text-rose-700"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleNav('/login')}
                  className="hidden sm:inline-flex h-10 px-3.5 rounded-xl text-xs font-bold border-[#E5E4DF]"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                  <span>Seller Sign In</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* SHADCN SHEET SLIDING DRAWER NAVIGATION */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="p-0 justify-between">
          <SheetHeader className="p-5 border-b border-[#E5E4DF] shrink-0">
            <SheetTitle className="sr-only">Vendora Navigation Menu</SheetTitle>
            <SheetDescription className="sr-only">
              Browse marketplace products, categories, merchants, settings, and customer support.
            </SheetDescription>
            <button
              type="button"
              onClick={() => handleNav('/')}
              className="flex items-center text-left w-fit pr-8"
            >
              <VendoraLogo size="sm" showSubtitle={true} />
            </button>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
            <div className="space-y-1">
              {[
                { label: 'Home', path: '/', icon: Home, active: isHomeActive },
                { label: 'All Products', path: '/products', icon: ShoppingBag, active: isProductsActive },
                { label: 'Merchants', path: '/shops', icon: Store, active: isMerchantsActive },
                { label: 'Categories', path: '/categories', icon: Layers, active: isCategoriesActive },
                {
                  label: 'Saved Wishlist',
                  path: '/wishlist',
                  icon: Heart,
                  active: isWishlistActive,
                  count: wishlistCount,
                },
                {
                  label: 'Compare Products',
                  path: '/compare',
                  icon: Scale,
                  active: isCompareActive,
                  count: compareCount,
                },
                { label: 'Recently Viewed', path: '/recently-viewed', icon: Clock, active: isRecentlyViewedActive },
                { label: 'Settings', path: '/settings', icon: Settings, active: isSettingsActive },
                { label: 'FAQ & Help', path: '/faq', icon: HelpCircle, active: isFAQActive },
                { label: 'Customer Support', path: '/support', icon: MessageSquare, active: isSupportActive },
              ].map((nav) => {
                const IconComp = nav.icon;
                return (
                  <button
                    key={nav.path}
                    type="button"
                    onClick={() => handleNav(nav.path)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                      nav.active
                        ? 'bg-[#141519] text-white font-semibold'
                        : 'text-[#141519] hover:bg-[#F2F1ED] font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <IconComp
                        className={`w-4 h-4 shrink-0 ${
                          nav.active ? 'text-[#34D399]' : 'text-[#575B66]'
                        }`}
                      />
                      <span className="text-xs sm:text-sm truncate">{nav.label}</span>
                    </div>
                    {typeof nav.count === 'number' && nav.count > 0 ? (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                          nav.active
                            ? 'bg-white/15 text-white'
                            : 'bg-[#EFEEE9] text-[#141519]'
                        }`}
                      >
                        {nav.count}
                      </span>
                    ) : (
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 ${
                          nav.active ? 'text-white/70' : 'text-[#8E929E]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}

              {!isInstalled && (
                <button
                  type="button"
                  disabled={isPrompting}
                  onClick={async () => {
                    setDrawerOpen(false);
                    await triggerInstall();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition-colors bg-[#0B6B50] hover:bg-[#095741] text-white font-semibold mt-3 disabled:opacity-60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Download className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-xs sm:text-sm block">
                        {isPrompting ? 'Opening Install...' : 'Install App'}
                      </span>
                      <span className="text-[11px] font-normal text-emerald-100 block truncate">
                        {isInstallable
                          ? 'Add Vendora to your device'
                          : isIOS
                          ? 'Add to iPhone / iPad Home Screen'
                          : 'Install Vendora on your device'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-100 shrink-0" />
                </button>
              )}
            </div>

            {/* Merchant / Account Card */}
            <div className="p-3.5 bg-[#F8F8F6] border border-[#E5E4DF] rounded-2xl space-y-3">
              <p className="text-xs font-bold text-[#141519]">Merchant &amp; Account</p>

              {user ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={user.avatarUrl || 'https://lh3.googleusercontent.com/a/default-user=s96-c'}
                      alt={user.displayName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-lg border border-[#E5E4DF] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#141519] truncate">{user.displayName}</p>
                      <p className="text-[11px] text-[#575B66] font-mono truncate">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {isOwnerAdmin ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleNav('/admin')}
                        className="w-full justify-between text-xs h-9"
                      >
                        <span>Owner Admin Portal</span>
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          handleNav(onboardingComplete ? '/seller/dashboard' : '/seller/onboarding')
                        }
                        className="w-full justify-between text-xs h-9"
                      >
                        <span>
                          {onboardingComplete ? 'Seller Dashboard' : 'Complete Store Setup'}
                        </span>
                        <Store className="w-3.5 h-3.5 text-[#0B6B50]" />
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleSignOut}
                      className="w-full justify-start text-xs h-9 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleNav('/login')}
                    className="w-full h-10 text-xs font-bold"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                  </Button>

                  <p className="text-[11px] text-[#575B66] leading-relaxed">
                    Customers shop and order via WhatsApp without registering or signing in.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 border-t border-[#E5E4DF] bg-[#F8F8F6] space-y-2.5 shrink-0">
            {isInstalled && (
              <div className="flex items-center justify-between px-3 py-2 bg-[#EBF7F2] border border-[#BFE3D5] rounded-xl text-xs text-[#095741] font-semibold">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Vendora App Installed</span>
                </span>
                <span className="text-[10px] font-bold">App Mode</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                openLocationModal();
              }}
              className="w-full flex items-center justify-between p-3 bg-white hover:bg-[#F2F1ED] rounded-xl border border-[#E5E4DF] transition-colors text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-[#0B6B50] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] text-[#575B66] block">Saved Shopping Location</span>
                  <span className="text-xs font-bold text-[#141519] truncate block">
                    {location
                      ? location.formattedLocation ||
                        `${location.city ? `${location.city}, ` : ''}${location.state}`
                      : 'All Nigeria (Not Set)'}
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#0B6B50] shrink-0 ml-2">Change</span>
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
