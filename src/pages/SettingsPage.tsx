import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Sliders,
  Bell,
  Shield,
  HelpCircle,
  Check,
  RotateCcw,
  Save,
  MessageCircle,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  FileText,
  Info,
  Trash2,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { useLocation } from '../context/LocationContext';
import { useNavigation } from '../context/NavigationContext';
import { usePWA } from '../context/PWAContext';
import { NIGERIAN_STATES } from '../utils/nigeria-locations';
import {
  preferencesStorage,
  ShoppingPreferences,
  NotificationPreferences,
} from '../utils/preferences';
import { api } from '../services/api';
import { Category, MarketplaceSettings } from '../types';
import { buildWhatsappUrl } from '../utils/whatsapp';

export const SettingsPage: React.FC = () => {
  const { location, setManualLocation, clearLocation } = useLocation();
  const { navigate } = useNavigation();
  const { isInstalled, isPrompting, triggerInstall } = usePWA();

  // Location Form State
  const [country, setCountry] = useState('Nigeria');
  const [selectedState, setSelectedState] = useState(location?.state || '');
  const [selectedCity, setSelectedCity] = useState(location?.city || '');
  const [selectedLga, setSelectedLga] = useState(location?.lga || '');
  const [locationSavedToast, setLocationSavedToast] = useState(false);

  // Categories & Settings
  const [categories, setCategories] = useState<Category[]>([]);
  const [marketplaceSettings, setMarketplaceSettings] = useState<MarketplaceSettings | null>(null);

  // Shopping Preferences State
  const [shoppingPrefs, setShoppingPrefs] = useState<ShoppingPreferences>(
    preferencesStorage.getShoppingPreferences()
  );
  const [prefsSavedToast, setPrefsSavedToast] = useState(false);

  // Notification Preferences State
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(
    preferencesStorage.getNotificationPreferences()
  );
  const [notifSavedToast, setNotifSavedToast] = useState(false);

  // Privacy & Modals
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportIssueText, setReportIssueText] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);
  const [privacyToast, setPrivacyToast] = useState<string | null>(null);

  // FAQ Expanded State
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(0);

  // Active section tab for mobile/desktop
  const [activeTab, setActiveTab] = useState<'location' | 'preferences' | 'notifications' | 'privacy' | 'support'>('location');

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => null);
    api.getSettings().then(setMarketplaceSettings).catch(() => null);
  }, []);

  useEffect(() => {
    if (location) {
      setSelectedState(location.state || '');
      setSelectedCity(location.city || '');
      setSelectedLga(location.lga || '');
    } else {
      setSelectedState('');
      setSelectedCity('');
      setSelectedLga('');
    }
  }, [location]);

  const currentStateObj = NIGERIAN_STATES.find(
    (s) => s.name.toLowerCase() === selectedState.toLowerCase()
  );

  const availableCities = currentStateObj ? currentStateObj.cities : [];
  const availableLgas = currentStateObj ? currentStateObj.lgas : [];

  const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newState = e.target.value;
    setSelectedState(newState);
    setSelectedCity('');
    setSelectedLga('');
  };

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedState) return;

    setManualLocation({
      country,
      state: selectedState,
      city: selectedCity || undefined,
      lga: selectedLga || undefined,
    });

    setLocationSavedToast(true);
    setTimeout(() => setLocationSavedToast(false), 2500);
  };

  const handleClearLocation = () => {
    clearLocation();
    setSelectedState('');
    setSelectedCity('');
    setSelectedLga('');
    setLocationSavedToast(true);
    setTimeout(() => setLocationSavedToast(false), 2500);
  };

  const handleSaveShoppingPrefs = (e: React.FormEvent) => {
    e.preventDefault();
    preferencesStorage.saveShoppingPreferences(shoppingPrefs);
    setPrefsSavedToast(true);
    setTimeout(() => setPrefsSavedToast(false), 2500);
  };

  const handleToggleNotif = (key: keyof NotificationPreferences) => {
    const updated = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(updated);
    preferencesStorage.saveNotificationPreferences(updated);
    setNotifSavedToast(true);
    setTimeout(() => setNotifSavedToast(false), 2000);
  };

  const handleClearShoppingPreferences = () => {
    preferencesStorage.clearShoppingPreferences();
    setShoppingPrefs(preferencesStorage.getShoppingPreferences());
    setPrivacyToast('Shopping preferences have been reset to default.');
    setTimeout(() => setPrivacyToast(null), 3000);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportIssueText.trim()) return;
    setReportSuccess(true);
    setTimeout(() => {
      setReportSuccess(false);
      setShowReportModal(false);
      setReportIssueText('');
    }, 2000);
  };

  // Direct WhatsApp support link
  const supportNumber = marketplaceSettings?.supportWhatsapp || '2348000000000';
  const supportWhatsapp = buildWhatsappUrl(
    supportNumber,
    'Hello Vendora Support! I need assistance with a product inquiry or marketplace feature.'
  );

  const faqs = [
    {
      q: 'How does multi-vendor cart & WhatsApp checkout work?',
      a: 'You can add handcrafted products from multiple independent Nigerian merchants into a single shopping basket. When you checkout, your basket is automatically grouped by seller with personalized WhatsApp order messages to finalize payment and direct dispatch details.',
    },
    {
      q: 'Do customers need to register or create an account?',
      a: 'No! Ordinary customers can browse public storefronts, search products, filter by location, build shopping carts, and contact merchants directly on WhatsApp with zero account requirements.',
    },
    {
      q: 'How does manual location filtering work?',
      a: 'Instead of intrusive browser GPS requests, you manually select your state, city, or LGA. The marketplace prioritizes matching listings and merchants in your selected Nigerian region and remembers your choice throughout your browsing session.',
    },
    {
      q: 'How are merchants verified?',
      a: 'Merchants authenticate securely with verified Google credentials and undergo rigorous platform validation to ensure their WhatsApp numbers, business addresses, and storefront details are legitimate.',
    },
    {
      q: 'Can I change my shopping preferences at any time?',
      a: 'Yes. You can update your default sorting, favorite category, notification preferences, or clear your saved location anytime directly from this Settings page.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Title & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-stone-500 mb-1">
            <button onClick={() => navigate('/')} className="hover:text-stone-900 cursor-pointer">
              Home
            </button>
            <span>/</span>
            <span className="text-stone-900 font-semibold">Customer Settings</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Marketplace Settings
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Customize your shopping preferences, manual location, and notifications.
          </p>
        </div>

        {/* Saved Location Quick Indicator */}
        <div className="flex flex-wrap items-center gap-2">
          {isInstalled ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Vendora App Installed</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={isPrompting}
              onClick={triggerInstall}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{isPrompting ? 'Opening...' : 'Install App'}</span>
            </button>
          )}

          {location ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">
              <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>
                Active Location: <strong>{location.formattedLocation || location.state}</strong>
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 border border-stone-200 text-stone-600 text-xs font-medium">
              <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <span>No Location Selected</span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs / Navigation row for fast access */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-stone-200 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('location')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'location'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'bg-stone-100 text-stone-600 hover:text-stone-900'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Location Settings</span>
        </button>

        <button
          onClick={() => setActiveTab('preferences')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'preferences'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'bg-stone-100 text-stone-600 hover:text-stone-900'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Shopping Preferences</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'notifications'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'bg-stone-100 text-stone-600 hover:text-stone-900'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Notifications</span>
        </button>

        <button
          onClick={() => setActiveTab('privacy')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'privacy'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'bg-stone-100 text-stone-600 hover:text-stone-900'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Privacy &amp; Data</span>
        </button>

        <button
          onClick={() => setActiveTab('support')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'support'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'bg-stone-100 text-stone-600 hover:text-stone-900'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>Help &amp; Support</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* SECTION A: LOCATION SETTINGS                                   */}
      {/* ============================================================== */}
      {(activeTab === 'location' || activeTab === 'preferences') && (
        <section className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-stone-900">Preferred Shopping Location</h2>
                  <p className="text-xs text-stone-500">
                    Manually select your region in Nigeria to find nearby listings and local merchant stores.
                  </p>
                </div>
              </div>
            </div>

            {location && (
              <button
                type="button"
                onClick={handleClearLocation}
                className="text-xs font-semibold text-rose-700 hover:text-rose-900 flex items-center gap-1.5 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Location</span>
              </button>
            )}
          </div>

          {/* Current Saved Location Pill */}
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                Currently Saved Location
              </span>
              <p className="text-sm font-bold text-stone-900 mt-0.5">
                {location
                  ? location.formattedLocation || `${location.city ? `${location.city}, ` : ''}${location.state}`
                  : 'No location set (Showing products nationwide)'}
              </p>
            </div>

            {location && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-emerald-800 bg-emerald-100">
                <Check className="w-3.5 h-3.5" />
                <span>Synchronized with Homepage</span>
              </span>
            )}
          </div>

          {/* Manual Location Selection Form */}
          <form onSubmit={handleSaveLocation} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Country */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  Country
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 font-medium cursor-pointer"
                >
                  <option value="Nigeria">Nigeria</option>
                </select>
              </div>

              {/* State (36 + FCT) */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  State / Territory <span className="text-rose-600">*</span>
                </label>
                <select
                  value={selectedState}
                  onChange={handleStateChange}
                  required
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 font-semibold cursor-pointer"
                >
                  <option value="">Select State or FCT...</option>
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st.name} value={st.name}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* City / Town */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  City or Town
                </label>
                {availableCities.length > 0 ? (
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    disabled={!selectedState}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 disabled:opacity-50 cursor-pointer"
                  >
                    <option value="">All cities in {selectedState || 'state'}</option>
                    {availableCities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    disabled={!selectedState}
                    placeholder={selectedState ? `City in ${selectedState}` : 'Choose state first'}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 disabled:opacity-50"
                  />
                )}
              </div>

              {/* LGA */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  Local Govt Area (LGA)
                </label>
                {availableLgas.length > 0 ? (
                  <select
                    value={selectedLga}
                    onChange={(e) => setSelectedLga(e.target.value)}
                    disabled={!selectedState}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 disabled:opacity-50 cursor-pointer"
                  >
                    <option value="">All LGAs</option>
                    {availableLgas.map((lga) => (
                      <option key={lga} value={lga}>
                        {lga}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={selectedLga}
                    onChange={(e) => setSelectedLga(e.target.value)}
                    disabled={!selectedState}
                    placeholder={selectedState ? `LGA in ${selectedState}` : 'Choose state first'}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 disabled:opacity-50"
                  />
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3">
              <p className="text-xs text-stone-500">
                100% manual selection. Your browser location and device GPS are never accessed.
              </p>

              <div className="flex items-center gap-3">
                {locationSavedToast && (
                  <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1 animate-fade-in">
                    <Check className="w-3.5 h-3.5" />
                    <span>Location Saved!</span>
                  </span>
                )}
                <button
                  type="submit"
                  disabled={!selectedState}
                  className="px-6 py-2.5 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 active:bg-black rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Location</span>
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* ============================================================== */}
      {/* SECTION B: SHOPPING PREFERENCES                                */}
      {/* ============================================================== */}
      {(activeTab === 'preferences' || activeTab === 'location') && (
        <section className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900">Catalog &amp; Shopping Preferences</h2>
              <p className="text-xs text-stone-500">
                Control default sorting, favorite category filter, and inventory display rules.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveShoppingPrefs} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Default Sorting */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  Default Product Sorting
                </label>
                <select
                  value={shoppingPrefs.defaultSort}
                  onChange={(e) =>
                    setShoppingPrefs({
                      ...shoppingPrefs,
                      defaultSort: e.target.value as any,
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 font-medium cursor-pointer"
                >
                  <option value="newest">Newest Arrivals First</option>
                  <option value="price_asc">Lowest Price First (₦ Low to High)</option>
                  <option value="price_desc">Highest Price First (₦ High to Low)</option>
                </select>
                <p className="text-[11px] text-stone-400 mt-1">
                  Products in the catalog and homepage will load using this order by default.
                </p>
              </div>

              {/* Preferred Category */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  Preferred Product Category (Optional)
                </label>
                <select
                  value={shoppingPrefs.preferredCategorySlug}
                  onChange={(e) =>
                    setShoppingPrefs({
                      ...shoppingPrefs,
                      preferredCategorySlug: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 font-medium cursor-pointer"
                >
                  <option value="">No Preference (Show all categories)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-stone-400 mt-1">
                  Highlights this category when browsing products and category rows.
                </p>
              </div>
            </div>

            {/* In-Stock Only Toggle */}
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-stone-900 block">
                  Show Only In-Stock Products
                </span>
                <span className="text-[11px] text-stone-500 block">
                  Hide out-of-stock items automatically from public catalog grids.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setShoppingPrefs({
                    ...shoppingPrefs,
                    inStockOnly: !shoppingPrefs.inStockOnly,
                  })
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  shoppingPrefs.inStockOnly ? 'bg-stone-900' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    shoppingPrefs.inStockOnly ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              {prefsSavedToast && (
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1 animate-fade-in">
                  <Check className="w-3.5 h-3.5" />
                  <span>Preferences Saved!</span>
                </span>
              )}
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Preferences</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ============================================================== */}
      {/* SECTION C: NOTIFICATIONS                                       */}
      {/* ============================================================== */}
      {(activeTab === 'notifications' || activeTab === 'preferences') && (
        <section className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900">Notification Preferences</h2>
              <p className="text-xs text-stone-500">
                Choose the updates and alerts you wish to receive while browsing the marketplace.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {/* Announcement alerts */}
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-stone-900 block">Marketplace Announcements</span>
                <span className="text-[11px] text-stone-500 block">
                  Receive banners and updates regarding new seasonal campaigns and discounts.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggleNotif('marketplaceAnnouncements')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  notifPrefs.marketplaceAnnouncements ? 'bg-stone-900' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    notifPrefs.marketplaceAnnouncements ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* New Product alerts */}
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-stone-900 block">New Arrivals &amp; Crafts Alerts</span>
                <span className="text-[11px] text-stone-500 block">
                  Notify when independent makers publish new products in your preferred category.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggleNotif('newProductAlerts')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  notifPrefs.newProductAlerts ? 'bg-stone-900' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    notifPrefs.newProductAlerts ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Order status reminders */}
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-stone-900 block">WhatsApp Inquiry &amp; Cart Reminders</span>
                <span className="text-[11px] text-stone-500 block">
                  Show quiet badge indicators when items in your cart have stock updates or changes.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggleNotif('orderStatusUpdates')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  notifPrefs.orderStatusUpdates ? 'bg-stone-900' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    notifPrefs.orderStatusUpdates ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {notifSavedToast && (
            <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1 animate-fade-in">
              <Check className="w-3.5 h-3.5" />
              <span>Notification settings saved!</span>
            </p>
          )}
        </section>
      )}

      {/* ============================================================== */}
      {/* SECTION D: PRIVACY & DATA                                      */}
      {/* ============================================================== */}
      {(activeTab === 'privacy' || activeTab === 'preferences') && (
        <section className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900">Privacy &amp; Data Controls</h2>
              <p className="text-xs text-stone-500">
                Manage your locally saved device data and review consumer privacy terms.
              </p>
            </div>
          </div>

          {privacyToast && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-900 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-700" />
              <span>{privacyToast}</span>
            </div>
          )}

          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2.5 leading-relaxed">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Customer Privacy Guarantee:</strong> We do not track your GPS device location or require customer account sign-ups to buy goods. Clearing your browsing preferences resets your local device preferences only and will never delete merchant stores, products, or marketplace records.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
              <span className="text-xs font-bold text-stone-900 block">Clear Saved Location</span>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Remove your currently selected state and city browsing preference from this device.
              </p>
              <button
                type="button"
                onClick={handleClearLocation}
                className="mt-2 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Saved Location</span>
              </button>
            </div>

            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
              <span className="text-xs font-bold text-stone-900 block">Clear Shopping Preferences</span>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Reset your default sorting, favorite category filter, and notification preferences.
              </p>
              <button
                type="button"
                onClick={handleClearShoppingPreferences}
                className="mt-2 px-3 py-1.5 text-xs font-semibold text-stone-700 bg-stone-200 hover:bg-stone-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Preferences</span>
              </button>
            </div>
          </div>

          {/* Legal Links */}
          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-700">
            <button
              onClick={() => setShowPrivacyModal(true)}
              className="flex items-center gap-1.5 hover:text-stone-950 underline cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-stone-500" />
              <span>Read Privacy Policy</span>
            </button>
            <span>·</span>
            <button
              onClick={() => setShowTermsModal(true)}
              className="flex items-center gap-1.5 hover:text-stone-950 underline cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-stone-500" />
              <span>Terms &amp; Conditions</span>
            </button>
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* SECTION E: HELP & SUPPORT                                      */}
      {/* ============================================================== */}
      {(activeTab === 'support' || activeTab === 'location') && (
        <section className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900">Help &amp; Customer Support</h2>
              <p className="text-xs text-stone-500">
                Frequently asked questions, direct WhatsApp assistance, and issue reporting.
              </p>
            </div>
          </div>

          {/* Quick Action Support Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <a
              href={supportWhatsapp.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 flex flex-col justify-between transition-colors group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <MessageCircle className="w-5 h-5 text-emerald-700" />
                <ExternalLink className="w-4 h-4 text-emerald-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
              <div className="mt-4">
                <span className="text-xs font-bold text-emerald-950 block">Contact on WhatsApp</span>
                <span className="text-[11px] text-emerald-700 block mt-0.5">
                  Direct chat with Vendora customer team
                </span>
              </div>
            </a>

            <button
              onClick={() => setShowReportModal(true)}
              className="p-4 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 flex flex-col justify-between text-left transition-colors cursor-pointer"
            >
              <AlertCircle className="w-5 h-5 text-stone-700" />
              <div className="mt-4">
                <span className="text-xs font-bold text-stone-900 block">Report a Problem</span>
                <span className="text-[11px] text-stone-500 block mt-0.5">
                  Send details of a bug or merchant concern
                </span>
              </div>
            </button>

            <button
              onClick={() => navigate('/about')}
              className="p-4 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 flex flex-col justify-between text-left transition-colors cursor-pointer"
            >
              <Info className="w-5 h-5 text-stone-700" />
              <div className="mt-4">
                <span className="text-xs font-bold text-stone-900 block">About Vendora</span>
                <span className="text-[11px] text-stone-500 block mt-0.5">
                  Learn about our artisan collective
                </span>
              </div>
            </button>
          </div>

          {/* Interactive FAQ Accordion */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wider">
              Frequently Asked Questions (FAQ)
            </h3>
            <div className="space-y-2">
              {faqs.map((faq, index) => {
                const isOpen = expandedFaqIndex === index;
                return (
                  <div
                    key={index}
                    className="border border-stone-200 rounded-xl overflow-hidden bg-stone-50"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedFaqIndex(isOpen ? null : index)}
                      className="w-full px-4 py-3 text-left text-xs sm:text-sm font-bold text-stone-900 flex items-center justify-between gap-3 hover:bg-stone-100/80 transition-colors cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-stone-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3.5 pt-1 text-xs text-stone-600 border-t border-stone-100 leading-relaxed bg-white">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* MODAL: REPORT A PROBLEM                                        */}
      {/* ============================================================== */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900">Report an Issue</h3>
              <button
                onClick={() => setShowReportModal(false)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-stone-500">
              Describe what went wrong and our administration team will look into it immediately.
            </p>

            <form onSubmit={handleReportSubmit} className="space-y-3">
              <textarea
                required
                rows={4}
                value={reportIssueText}
                onChange={(e) => setReportIssueText(e.target.value)}
                placeholder="e.g. A store listing had outdated contact information or a product link failed..."
                className="w-full p-3 text-xs bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 text-stone-900"
              />

              {reportSuccess && (
                <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Report submitted successfully! Thank you.</span>
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-stone-900 hover:bg-black rounded-lg cursor-pointer shadow-xs"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: PRIVACY POLICY                                          */}
      {/* ============================================================== */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h3 className="text-base font-bold text-stone-900">Privacy Policy</h3>
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer font-bold text-sm"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs text-stone-600 leading-relaxed">
              <p>
                <strong>1. Customer Privacy First:</strong> Vendora is designed with consumer privacy at its core. Customers are never required to register, create passwords, or surrender personal accounts to explore products or place WhatsApp orders.
              </p>
              <p>
                <strong>2. Zero GPS Tracking:</strong> We never request browser geolocation permissions or access your device GPS in the background. Location filtering is 100% manual.
              </p>
              <p>
                <strong>3. WhatsApp Direct Communications:</strong> When you initiate WhatsApp checkout, order inquiries are passed directly to the merchant via WhatsApp.
              </p>
            </div>
            <button
              onClick={() => setShowPrivacyModal(false)}
              className="w-full mt-4 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: TERMS & CONDITIONS                                      */}
      {/* ============================================================== */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h3 className="text-base font-bold text-stone-900">Terms &amp; Conditions</h3>
              <button
                onClick={() => setShowTermsModal(false)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer font-bold text-sm"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs text-stone-600 leading-relaxed">
              <p>
                <strong>1. Independent Sellers:</strong> Each storefront on Vendora operates independently. Sellers are responsible for listing accuracy, delivery terms, and product quality.
              </p>
              <p>
                <strong>2. Verified Merchant Standards:</strong> All approved merchants must comply with platform integrity rules and maintain active WhatsApp contact channels.
              </p>
              <p>
                <strong>3. Transactions &amp; Inquiries:</strong> Vendora facilitates discovery, basket aggregation, and direct negotiation without taking arbitrary cuts from artisan makers.
              </p>
            </div>
            <button
              onClick={() => setShowTermsModal(false)}
              className="w-full mt-4 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
