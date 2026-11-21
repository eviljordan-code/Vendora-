import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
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
  Sparkles,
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
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import { Separator } from '@/src/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';

const selectFieldClass =
  'flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#141519] transition-colors focus:border-[#0B6B50] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer';

type SettingsTab = 'location' | 'preferences' | 'notifications' | 'privacy' | 'support';

export const SettingsPage: React.FC = () => {
  const { location, setManualLocation, clearLocation } = useLocation();
  const { navigate } = useNavigation();
  const { isInstalled, isPrompting, triggerInstall } = usePWA();

  const [country, setCountry] = useState('Nigeria');
  const [selectedState, setSelectedState] = useState(location?.state || '');
  const [selectedCity, setSelectedCity] = useState(location?.city || '');
  const [selectedLga, setSelectedLga] = useState(location?.lga || '');
  const [locationSavedToast, setLocationSavedToast] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [marketplaceSettings, setMarketplaceSettings] = useState<MarketplaceSettings | null>(null);

  const [shoppingPrefs, setShoppingPrefs] = useState<ShoppingPreferences>(
    preferencesStorage.getShoppingPreferences()
  );
  const [prefsSavedToast, setPrefsSavedToast] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(
    preferencesStorage.getNotificationPreferences()
  );
  const [notifSavedToast, setNotifSavedToast] = useState(false);

  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportIssueText, setReportIssueText] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);
  const [privacyToast, setPrivacyToast] = useState<string | null>(null);

  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(0);
  const [activeTab, setActiveTab] = useState<SettingsTab>('location');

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
    toast.success(`Location set to ${selectedCity ? `${selectedCity}, ` : ''}${selectedState}`);
    setTimeout(() => setLocationSavedToast(false), 2500);
  };

  const handleClearLocation = () => {
    clearLocation();
    setSelectedState('');
    setSelectedCity('');
    setSelectedLga('');
    setLocationSavedToast(true);
    toast.success('Saved location cleared — showing nationwide listings.');
    setTimeout(() => setLocationSavedToast(false), 2500);
  };

  const handleSaveShoppingPrefs = (e: React.FormEvent) => {
    e.preventDefault();
    preferencesStorage.saveShoppingPreferences(shoppingPrefs);
    setPrefsSavedToast(true);
    toast.success('Shopping preferences saved.');
    setTimeout(() => setPrefsSavedToast(false), 2500);
  };

  const handleToggleNotif = (key: keyof NotificationPreferences) => {
    const updated = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(updated);
    preferencesStorage.saveNotificationPreferences(updated);
    setNotifSavedToast(true);
    toast.success('Notification settings updated.');
    setTimeout(() => setNotifSavedToast(false), 2000);
  };

  const handleClearShoppingPreferences = () => {
    preferencesStorage.clearShoppingPreferences();
    setShoppingPrefs(preferencesStorage.getShoppingPreferences());
    const msg = 'Shopping preferences have been reset to default.';
    setPrivacyToast(msg);
    toast.success(msg);
    setTimeout(() => setPrivacyToast(null), 3000);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportIssueText.trim()) return;
    setReportSuccess(true);
    toast.success('Report submitted. Thank you for helping keep Vendora reliable.');
    setTimeout(() => {
      setReportSuccess(false);
      setShowReportModal(false);
      setReportIssueText('');
    }, 1800);
  };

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
    <div className="bg-[#F8F8F6] min-h-[calc(100vh-4.5rem)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Header Bar */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#E5E4DF]"
        >
          <div className="space-y-1.5">
            <nav className="flex items-center gap-1.5 text-xs text-[#575B66]">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="hover:text-[#141519] transition-colors cursor-pointer"
              >
                Home
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-[#9B9F9E]" />
              <span className="text-[#141519] font-semibold">Settings</span>
            </nav>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141519]">
              Marketplace Settings
            </h1>
            <p className="text-xs sm:text-sm text-[#575B66] max-w-xl">
              Personalize your Nigerian shopping location, catalog sorting, notification preferences, and app installation.
            </p>
          </div>

          {/* Right Status + Permanent PWA Install Action */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isInstalled ? (
              <Badge variant="emerald" className="py-1.5 px-3 gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Vendora App Installed</span>
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={isPrompting}
                onClick={triggerInstall}
              >
                <Download className="w-3.5 h-3.5 text-[#34D399]" />
                <span>{isPrompting ? 'Opening...' : 'Install App'}</span>
              </Button>
            )}

            {location ? (
              <Badge variant="outline" className="py-1.5 px-3 gap-1.5 bg-white">
                <MapPin className="w-3.5 h-3.5 text-[#0B6B50] shrink-0" />
                <span>
                  Active:{' '}
                  <strong className="text-[#141519]">
                    {location.formattedLocation || location.state}
                  </strong>
                </span>
              </Badge>
            ) : (
              <Badge variant="secondary" className="py-1.5 px-3 gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#8A8F99] shrink-0" />
                <span>Nationwide (No Region Set)</span>
              </Badge>
            )}
          </div>
        </motion.div>

        {/* Tabs Navigation & Content */}
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as SettingsTab)}
          className="space-y-6"
        >
          <div className="overflow-x-auto pb-1">
            <TabsList className="bg-[#EFEEE9] p-1 rounded-xl border border-[#E5E4DF]">
              <TabsTrigger value="location" className="gap-2 cursor-pointer">
                <MapPin className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span>Location</span>
              </TabsTrigger>
              <TabsTrigger value="preferences" className="gap-2 cursor-pointer">
                <Sliders className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span>Shopping Preferences</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="gap-2 cursor-pointer">
                <Bell className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span>Notifications</span>
              </TabsTrigger>
              <TabsTrigger value="privacy" className="gap-2 cursor-pointer">
                <Shield className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span>Privacy &amp; Data</span>
              </TabsTrigger>
              <TabsTrigger value="support" className="gap-2 cursor-pointer">
                <HelpCircle className="w-3.5 h-3.5 text-[#0B6B50]" />
                <span>Help &amp; Support</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* TAB: LOCATION */}
          <TabsContent key="location" value="location" className="mt-0 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#EBF7F2] border border-[#CBEAD9] text-[#0B6B50] flex items-center justify-center shrink-0">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <CardTitle>Preferred Shopping Location</CardTitle>
                        <CardDescription className="mt-1">
                          Manually select your region in Nigeria to prioritize nearby listings and local merchant storefronts.
                        </CardDescription>
                      </div>
                    </div>

                    {location && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleClearLocation}
                        className="text-rose-700 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Clear Location</span>
                      </Button>
                    )}
                  </CardHeader>

                  <CardContent className="space-y-6">
                    <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E5E4DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold text-[#8A8F99] uppercase tracking-wider block">
                          Currently Saved Location
                        </span>
                        <p className="text-sm font-bold text-[#141519] mt-0.5">
                          {location
                            ? location.formattedLocation ||
                              `${location.city ? `${location.city}, ` : ''}${location.state}`
                            : 'No location set (Showing products nationwide)'}
                        </p>
                      </div>

                      {location && (
                        <Badge variant="emerald" className="gap-1.5 self-start sm:self-center">
                          <Check className="w-3.5 h-3.5" />
                          <span>Synchronized with Catalog</span>
                        </Badge>
                      )}
                    </div>

                    <form onSubmit={handleSaveLocation} className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-bold uppercase tracking-wider text-[#575B66]">
                            Country
                          </Label>
                          <select
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            className={selectFieldClass}
                          >
                            <option value="Nigeria">Nigeria</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-bold uppercase tracking-wider text-[#575B66]">
                            State / Territory <span className="text-rose-600">*</span>
                          </Label>
                          <select
                            value={selectedState}
                            onChange={handleStateChange}
                            required
                            className={selectFieldClass}
                          >
                            <option value="">Select State or FCT...</option>
                            {NIGERIAN_STATES.map((st) => (
                              <option key={st.name} value={st.name}>
                                {st.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-bold uppercase tracking-wider text-[#575B66]">
                            City or Town
                          </Label>
                          {availableCities.length > 0 ? (
                            <select
                              value={selectedCity}
                              onChange={(e) => setSelectedCity(e.target.value)}
                              disabled={!selectedState}
                              className={selectFieldClass}
                            >
                              <option value="">All cities in {selectedState || 'state'}</option>
                              {availableCities.map((city) => (
                                <option key={city} value={city}>
                                  {city}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <Input
                              type="text"
                              value={selectedCity}
                              onChange={(e) => setSelectedCity(e.target.value)}
                              disabled={!selectedState}
                              placeholder={selectedState ? `City in ${selectedState}` : 'Choose state first'}
                            />
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-bold uppercase tracking-wider text-[#575B66]">
                            Local Govt Area (LGA)
                          </Label>
                          {availableLgas.length > 0 ? (
                            <select
                              value={selectedLga}
                              onChange={(e) => setSelectedLga(e.target.value)}
                              disabled={!selectedState}
                              className={selectFieldClass}
                            >
                              <option value="">All LGAs</option>
                              {availableLgas.map((lga) => (
                                <option key={lga} value={lga}>
                                  {lga}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <Input
                              type="text"
                              value={selectedLga}
                              onChange={(e) => setSelectedLga(e.target.value)}
                              disabled={!selectedState}
                              placeholder={selectedState ? `LGA in ${selectedState}` : 'Choose state first'}
                            />
                          )}
                        </div>
                      </div>

                      <Separator />

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs text-[#575B66]">
                          100% manual selection. Your browser location and device GPS are never accessed.
                        </p>

                        <div className="flex items-center gap-3 self-end sm:self-auto">
                          {locationSavedToast && (
                            <span className="text-xs font-semibold text-[#0B6B50] flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              <span>Location Saved!</span>
                            </span>
                          )}
                          <Button type="submit" variant="emerald" disabled={!selectedState}>
                            <Save className="w-4 h-4" />
                            <span>Save Location</span>
                          </Button>
                        </div>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            {/* TAB: SHOPPING PREFERENCES */}
            <TabsContent key="preferences" value="preferences" className="mt-0 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                        <Sliders className="w-5 h-5" />
                      </div>
                      <div>
                        <CardTitle>Catalog &amp; Shopping Preferences</CardTitle>
                        <CardDescription className="mt-1">
                          Control default product sorting, favorite category highlighting, and stock availability filters.
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent>
                    <form onSubmit={handleSaveShoppingPrefs} className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-bold uppercase tracking-wider text-[#575B66]">
                            Default Product Sorting
                          </Label>
                          <select
                            value={shoppingPrefs.defaultSort}
                            onChange={(e) =>
                              setShoppingPrefs({
                                ...shoppingPrefs,
                                defaultSort: e.target.value as any,
                              })
                            }
                            className={selectFieldClass}
                          >
                            <option value="newest">Newest Arrivals First</option>
                            <option value="price_asc">Lowest Price First (₦ Low to High)</option>
                            <option value="price_desc">Highest Price First (₦ High to Low)</option>
                          </select>
                          <p className="text-[11px] text-[#8A8F99]">
                            Catalog grids and discovery rows will default to this ordering.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-bold uppercase tracking-wider text-[#575B66]">
                            Preferred Product Category (Optional)
                          </Label>
                          <select
                            value={shoppingPrefs.preferredCategorySlug}
                            onChange={(e) =>
                              setShoppingPrefs({
                                ...shoppingPrefs,
                                preferredCategorySlug: e.target.value,
                              })
                            }
                            className={selectFieldClass}
                          >
                            <option value="">No Preference (Show all categories)</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.slug}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <p className="text-[11px] text-[#8A8F99]">
                            Highlights this category when browsing products and category rows.
                          </p>
                        </div>
                      </div>

                      <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] flex items-center justify-between gap-4">
                        <div>
                          <span className="text-xs sm:text-sm font-bold text-[#141519] block">
                            Show Only In-Stock Products
                          </span>
                          <span className="text-xs text-[#575B66] block mt-0.5">
                            Hide out-of-stock items automatically from public catalog grids.
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={shoppingPrefs.inStockOnly}
                          onClick={() =>
                            setShoppingPrefs({
                              ...shoppingPrefs,
                              inStockOnly: !shoppingPrefs.inStockOnly,
                            })
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                            shoppingPrefs.inStockOnly ? 'bg-[#0B6B50]' : 'bg-[#D4D2CB]'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                              shoppingPrefs.inStockOnly ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-2">
                        {prefsSavedToast && (
                          <span className="text-xs font-semibold text-[#0B6B50] flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Preferences Saved!</span>
                          </span>
                        )}
                        <Button type="submit" variant="default">
                          <Save className="w-4 h-4" />
                          <span>Save Preferences</span>
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            {/* TAB: NOTIFICATIONS */}
            <TabsContent key="notifications" value="notifications" className="mt-0 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#0066FF] flex items-center justify-center shrink-0">
                        <Bell className="w-5 h-5" />
                      </div>
                      <div>
                        <CardTitle>Notification Preferences</CardTitle>
                        <CardDescription className="mt-1">
                          Choose the updates and alerts you wish to see while browsing Vendora.
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    {[
                      {
                        key: 'marketplaceAnnouncements' as const,
                        title: 'Marketplace Announcements',
                        desc: 'Receive banners and updates regarding seasonal campaigns and merchant promotions.',
                      },
                      {
                        key: 'newProductAlerts' as const,
                        title: 'New Arrivals & Crafts Alerts',
                        desc: 'Highlight when independent Nigerian makers publish new items in your preferred category.',
                      },
                      {
                        key: 'orderStatusUpdates' as const,
                        title: 'WhatsApp Inquiry & Cart Reminders',
                        desc: 'Show quiet badge indicators when items in your basket have stock updates.',
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] flex items-center justify-between gap-4"
                      >
                        <div>
                          <span className="text-xs sm:text-sm font-bold text-[#141519] block">
                            {item.title}
                          </span>
                          <span className="text-xs text-[#575B66] block mt-0.5">{item.desc}</span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={notifPrefs[item.key]}
                          onClick={() => handleToggleNotif(item.key)}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                            notifPrefs[item.key] ? 'bg-[#0B6B50]' : 'bg-[#D4D2CB]'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                              notifPrefs[item.key] ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    ))}

                    {notifSavedToast && (
                      <p className="text-xs font-semibold text-[#0B6B50] flex items-center gap-1 pt-2">
                        <Check className="w-3.5 h-3.5" />
                        <span>Notification settings saved!</span>
                      </p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            {/* TAB: PRIVACY & DATA */}
            <TabsContent key="privacy" value="privacy" className="mt-0 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] border border-[#E5E4DF] text-[#141519] flex items-center justify-center shrink-0">
                        <Shield className="w-5 h-5 text-[#0B6B50]" />
                      </div>
                      <div>
                        <CardTitle>Privacy &amp; Data Controls</CardTitle>
                        <CardDescription className="mt-1">
                          Manage locally saved browsing preferences on this device and review customer privacy guarantees.
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5">
                    {privacyToast && (
                      <div className="p-3.5 bg-[#EBF7F2] border border-[#CBEAD9] rounded-xl text-xs font-semibold text-[#0B6B50] flex items-center gap-2">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>{privacyToast}</span>
                      </div>
                    )}

                    <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2.5 leading-relaxed">
                      <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Customer Privacy Guarantee:</strong> We do not track your GPS device location or require customer account sign-ups to buy goods. Clearing your browsing preferences resets your local device settings only and will never delete merchant stores, products, or marketplace records.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] flex flex-col justify-between gap-3">
                        <div>
                          <span className="text-xs sm:text-sm font-bold text-[#141519] block">
                            Clear Saved Location
                          </span>
                          <p className="text-xs text-[#575B66] leading-relaxed mt-1">
                            Remove your currently selected state and city browsing preference from this device.
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleClearLocation}
                          className="self-start text-rose-700 border-rose-200 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear Saved Location</span>
                        </Button>
                      </div>

                      <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] flex flex-col justify-between gap-3">
                        <div>
                          <span className="text-xs sm:text-sm font-bold text-[#141519] block">
                            Clear Shopping Preferences
                          </span>
                          <p className="text-xs text-[#575B66] leading-relaxed mt-1">
                            Reset your default sorting, favorite category filter, and notification preferences.
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={handleClearShoppingPreferences}
                          className="self-start"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset All Preferences</span>
                        </Button>
                      </div>
                    </div>

                    <Separator />

                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#141519]">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowPrivacyModal(true)}
                      >
                        <FileText className="w-3.5 h-3.5 text-[#575B66]" />
                        <span>Read Privacy Policy</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowTermsModal(true)}
                      >
                        <FileText className="w-3.5 h-3.5 text-[#575B66]" />
                        <span>Terms &amp; Conditions</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            {/* TAB: HELP & SUPPORT */}
            <TabsContent key="support" value="support" className="mt-0 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#EBF7F2] border border-[#CBEAD9] text-[#0B6B50] flex items-center justify-center shrink-0">
                        <HelpCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <CardTitle>Help &amp; Customer Support</CardTitle>
                        <CardDescription className="mt-1">
                          Instant Vendora AI guidance, direct WhatsApp support, frequently asked questions, and quick feedback.
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <a
                        href={supportWhatsapp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-4 rounded-xl bg-[#EBF7F2] hover:bg-[#DFF2E9] border border-[#CBEAD9] flex flex-col justify-between transition-colors group"
                      >
                        <div className="flex items-center justify-between">
                          <MessageCircle className="w-5 h-5 text-[#0B6B50]" />
                          <ExternalLink className="w-4 h-4 text-[#0B6B50] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <div className="mt-4">
                          <span className="text-xs sm:text-sm font-bold text-[#141519] block">
                            Contact on WhatsApp
                          </span>
                          <span className="text-[11px] text-[#0B6B50] block mt-0.5">
                            Direct chat with Vendora customer team
                          </span>
                        </div>
                      </a>

                      <button
                        type="button"
                        onClick={() => navigate('/support')}
                        className="p-4 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE]/70 border border-[#BFDBFE] flex flex-col justify-between text-left transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-5 h-5 text-[#0066FF]" />
                        <div className="mt-4">
                          <span className="text-xs sm:text-sm font-bold text-[#141519] block">
                            Vendora AI Support
                          </span>
                          <span className="text-[11px] text-[#1E3A8A] block mt-0.5">
                            Ask Vendora AI or submit a formal complaint
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowReportModal(true)}
                        className="p-4 rounded-xl bg-[#F8F8F6] hover:bg-[#F2F1ED] border border-[#E5E4DF] flex flex-col justify-between text-left transition-colors cursor-pointer"
                      >
                        <AlertCircle className="w-5 h-5 text-[#575B66]" />
                        <div className="mt-4">
                          <span className="text-xs sm:text-sm font-bold text-[#141519] block">
                            Quick Issue Feedback
                          </span>
                          <span className="text-[11px] text-[#575B66] block mt-0.5">
                            Flag a broken link or listing detail
                          </span>
                        </div>
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-[#141519] uppercase tracking-wider">
                          Frequently Asked Questions
                        </h3>
                        <Button
                          type="button"
                          variant="link"
                          size="sm"
                          onClick={() => navigate('/faq')}
                          className="h-auto p-0 text-xs"
                        >
                          View all FAQs
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {faqs.map((faq, index) => {
                          const isOpen = expandedFaqIndex === index;
                          return (
                            <div
                              key={index}
                              className="border border-[#E5E4DF] rounded-xl overflow-hidden bg-[#F8F8F6]"
                            >
                              <button
                                type="button"
                                onClick={() => setExpandedFaqIndex(isOpen ? null : index)}
                                className="w-full px-4 py-3 text-left text-xs sm:text-sm font-bold text-[#141519] flex items-center justify-between gap-3 hover:bg-[#F2F1ED] transition-colors cursor-pointer"
                              >
                                <span>{faq.q}</span>
                                <ChevronDown
                                  className={`w-4 h-4 text-[#575B66] shrink-0 transition-transform duration-200 ${
                                    isOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                              <AnimatePresence initial={false}>
                                {isOpen && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.18 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="px-4 pb-3.5 pt-2 text-xs text-[#575B66] border-t border-[#E5E4DF] leading-relaxed bg-white">
                                      {faq.a}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>
        </Tabs>

        {/* DIALOG: REPORT AN ISSUE */}
        <Dialog open={showReportModal} onOpenChange={setShowReportModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Report an Issue</DialogTitle>
              <DialogDescription>
                Describe what went wrong and our team will look into it promptly. For formal complaints requiring reference tracking, use the{' '}
                <button
                  type="button"
                  onClick={() => {
                    setShowReportModal(false);
                    navigate('/support');
                  }}
                  className="text-[#0B6B50] font-semibold underline cursor-pointer"
                >
                  Customer Support Desk
                </button>
                .
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleReportSubmit} className="space-y-4">
              <Textarea
                required
                rows={4}
                value={reportIssueText}
                onChange={(e) => setReportIssueText(e.target.value)}
                placeholder="e.g. A store listing had outdated contact information or a product link failed..."
              />

              {reportSuccess && (
                <p className="text-xs text-[#0B6B50] font-semibold flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>Report submitted successfully! Thank you.</span>
                </p>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowReportModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="default">
                  Submit Report
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* DIALOG: PRIVACY POLICY */}
        <Dialog open={showPrivacyModal} onOpenChange={setShowPrivacyModal}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Privacy Policy</DialogTitle>
              <DialogDescription>
                How Vendora safeguards guest shoppers and verified Nigerian merchants.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 text-xs sm:text-sm text-[#575B66] leading-relaxed">
              <p>
                <strong className="text-[#141519]">1. Customer Privacy First:</strong> Vendora is designed with consumer privacy at its core. Customers are never required to register, create passwords, or surrender personal accounts to explore products or place WhatsApp orders.
              </p>
              <p>
                <strong className="text-[#141519]">2. Zero GPS Tracking:</strong> We never request browser geolocation permissions or access your device GPS in the background. Location filtering is 100% manual.
              </p>
              <p>
                <strong className="text-[#141519]">3. WhatsApp Direct Communications:</strong> When you initiate WhatsApp checkout, order inquiries are passed directly to the merchant via WhatsApp.
              </p>
            </div>
            <DialogFooter>
              <Button type="button" onClick={() => setShowPrivacyModal(false)} className="w-full sm:w-auto">
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: TERMS & CONDITIONS */}
        <Dialog open={showTermsModal} onOpenChange={setShowTermsModal}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Terms &amp; Conditions</DialogTitle>
              <DialogDescription>
                Marketplace operating principles for independent storefronts and shoppers.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 text-xs sm:text-sm text-[#575B66] leading-relaxed">
              <p>
                <strong className="text-[#141519]">1. Independent Sellers:</strong> Each storefront on Vendora operates independently. Sellers are responsible for listing accuracy, delivery terms, and product quality.
              </p>
              <p>
                <strong className="text-[#141519]">2. Verified Merchant Standards:</strong> All approved merchants must comply with platform integrity rules and maintain active WhatsApp contact channels.
              </p>
              <p>
                <strong className="text-[#141519]">3. Transactions &amp; Inquiries:</strong> Vendora facilitates discovery, basket aggregation, and direct negotiation without taking arbitrary cuts from artisan makers.
              </p>
            </div>
            <DialogFooter>
              <Button type="button" onClick={() => setShowTermsModal(false)} className="w-full sm:w-auto">
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};
