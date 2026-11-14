import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import {
  Store,
  MessageCircle,
  MapPin,
  Phone,
  Image as ImageIcon,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { normalizeWhatsappNumber, isValidWhatsappNumber } from '../utils/whatsapp';
import { NIGERIAN_STATES } from '../utils/nigeria-locations';

export const SellerOnboardingPage: React.FC = () => {
  const { user, seller, completeOnboarding } = useAuth();
  const { navigate } = useNavigation();

  const [shopName, setShopName] = useState(seller?.shopName || '');
  const [description, setDescription] = useState(
    seller?.description || ''
  );
  const [contactPhone, setContactPhone] = useState(
    seller?.contactPhone || ''
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    seller?.whatsappNumber ? `+${seller.whatsappNumber}` : '+234'
  );
  const [country, setCountry] = useState(seller?.country || 'Nigeria');
  const [selectedState, setSelectedState] = useState(seller?.state || 'Lagos');
  const [selectedCity, setSelectedCity] = useState(seller?.city || 'Ikeja');
  const [selectedLga, setSelectedLga] = useState(seller?.lga || '');
  const [pickupAddress, setPickupAddress] = useState(seller?.pickupAddress || '');
  const [latitude, setLatitude] = useState<number | null>(seller?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(seller?.longitude ?? null);
  const [location, setLocation] = useState(seller?.location || 'Ikeja, Lagos');
  const [logoUrl, setLogoUrl] = useState(
    seller?.logoUrl || user?.avatarUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=200'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If not authenticated, redirect to login
  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-2xl border border-stone-200 text-center shadow-xs">
        <div className="w-12 h-12 mx-auto rounded-full bg-stone-100 flex items-center justify-center text-stone-700 mb-4">
          <Store className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">Google Sign-In Required</h2>
        <p className="text-xs text-stone-500 mt-2">
          Please sign in with your Google account first to start your store onboarding.
        </p>
        <button
          onClick={() => navigate('/login')}
          className="mt-6 px-6 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  // If owner administrator
  if (user.isOwner) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-2xl border border-stone-200 text-center shadow-xs">
        <ShieldCheck className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-stone-900">Administrator Account</h2>
        <p className="text-xs text-stone-500 mt-2">
          You are signed in as a platform administrator. Administrative accounts do not need seller onboarding.
        </p>
        <button
          onClick={() => navigate('/admin')}
          className="mt-6 px-6 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Go to Owner Admin Dashboard
        </button>
      </div>
    );
  }

  const generatedSlug = shopName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'your-shop-name';

  const normalizedWhatsapp = normalizeWhatsappNumber(whatsappNumber);
  const isPhoneValid = isValidWhatsappNumber(normalizedWhatsapp);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!shopName.trim()) {
      setError('Store name is required');
      return;
    }
    if (!description.trim()) {
      setError('Store description is required');
      return;
    }
    if (!contactPhone.trim()) {
      setError('Contact phone number is required');
      return;
    }
    if (!isPhoneValid) {
      setError('Please provide a valid WhatsApp phone number (e.g. +234 803 123 4567 or 08031234567)');
      return;
    }
    if (!selectedState) {
      setError('Please select the Nigerian state where your store operates');
      return;
    }

    const finalLocation = location.trim() || `${selectedCity || 'Center'}, ${selectedState}`;

    setIsSubmitting(true);
    try {
      await completeOnboarding({
        shopName: shopName.trim(),
        description: description.trim(),
        contactPhone: contactPhone.trim(),
        whatsappNumber: normalizedWhatsapp,
        location: finalLocation,
        country: country || 'Nigeria',
        state: selectedState,
        city: selectedCity,
        lga: selectedLga,
        pickupAddress: pickupAddress.trim(),
        latitude: latitude !== null ? latitude : undefined,
        longitude: longitude !== null ? longitude : undefined,
        logoUrl: logoUrl.trim(),
      });
      navigate('/seller/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to complete store onboarding');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {/* Top Banner */}
      <div className="bg-stone-900 text-white rounded-3xl p-8 mb-8 relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold mb-4 border border-emerald-500/30">
            <Sparkles className="w-3.5 h-3.5" /> Step 2: Store Onboarding
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Complete your merchant store setup
          </h1>
          <p className="text-stone-300 text-sm mt-2 leading-relaxed">
            Authenticated via Google as <strong className="text-white">{user.email}</strong>.
            Configure your storefront details, WhatsApp checkout number, and pickup city.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-200 p-8 shadow-xs space-y-6">
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-xs text-red-700">
                <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Google Profile Association */}
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={user.avatarUrl || 'https://lh3.googleusercontent.com/a/default-user=s96-c'}
                  alt={user.displayName}
                  className="w-10 h-10 rounded-full border border-stone-300 object-cover"
                />
                <div>
                  <span className="text-xs font-bold text-stone-900 block">{user.displayName}</span>
                  <span className="text-[11px] text-stone-500 font-mono">{user.email}</span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3 h-3" /> Google Verified
              </span>
            </div>

            {/* Store Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                <Store className="w-4 h-4 text-stone-600" /> 1. Store Identity
              </h3>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Store / Brand Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lagos Craft Guild, Zari Leatherworks"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                />
                <p className="text-[11px] text-stone-400 mt-1">
                  This will be displayed on your store profile and product catalog cards.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Store Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Tell buyers what makes your products unique, your workshop location, and craftsmanship background..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Store Logo / Avatar Image URL (Optional)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <ImageIcon className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
                    <input
                      type="url"
                      placeholder="https://images.unsplash.com/..."
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                  {logoUrl && (
                    <img
                      src={logoUrl}
                      alt="Logo preview"
                      className="w-10 h-10 rounded-xl object-cover border border-stone-300"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* WhatsApp & Contact Details */}
            <div className="space-y-4 pt-4 border-t border-stone-100">
              <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-600" /> 2. WhatsApp Checkout Integration
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    WhatsApp Phone Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MessageCircle className="w-4 h-4 absolute left-3 top-3 text-emerald-600" />
                    <input
                      type="text"
                      required
                      placeholder="+234 803 123 4567"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2.5 text-xs bg-white border rounded-xl focus:outline-hidden focus:ring-2 ${
                        isPhoneValid ? 'border-emerald-400 focus:ring-emerald-500' : 'border-stone-300 focus:ring-stone-900'
                      }`}
                    />
                  </div>
                  <p className="text-[10px] text-stone-500 mt-1">
                    Nigerian international format: +234 followed by 10 digits.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Voice / Contact Phone <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
                    <input
                      type="text"
                      required
                      placeholder="0803 123 4567"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                  <p className="text-[10px] text-stone-500 mt-1">
                    Direct phone number for administrative support.
                  </p>
                </div>
              </div>

            </div>

            {/* Store Geographical Location Settings */}
            <div className="space-y-4 pt-4 border-t border-stone-100">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-700" /> 3. Store Location &amp; Dispatch Region
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* State */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    State / Territory <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedState}
                    onChange={(e) => {
                      setSelectedState(e.target.value);
                      setSelectedCity('');
                      setSelectedLga('');
                      setLocation(`${e.target.value}, Nigeria`);
                    }}
                    required
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                  >
                    <option value="">Select State...</option>
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st.name} value={st.name}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* City */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    City / Town <span className="text-red-500">*</span>
                  </label>
                  {(() => {
                    const stObj = NIGERIAN_STATES.find(
                      (s) => s.name.toLowerCase() === selectedState.toLowerCase()
                    );
                    if (stObj && stObj.cities.length > 0) {
                      return (
                        <select
                          value={selectedCity}
                          onChange={(e) => {
                            setSelectedCity(e.target.value);
                            setLocation(`${e.target.value}, ${selectedState}`);
                          }}
                          className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                        >
                          <option value="">Choose City in {selectedState}...</option>
                          {stObj.cities.map((city) => (
                            <option key={city} value={city}>
                              {city}
                            </option>
                          ))}
                        </select>
                      );
                    }
                    return (
                      <input
                        type="text"
                        placeholder="e.g. Ikeja, Wuse, Lekki"
                        value={selectedCity}
                        onChange={(e) => {
                          setSelectedCity(e.target.value);
                          setLocation(`${e.target.value}, ${selectedState}`);
                        }}
                        className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                      />
                    );
                  })()}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* LGA */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Local Government Area (LGA)
                  </label>
                  {(() => {
                    const stObj = NIGERIAN_STATES.find(
                      (s) => s.name.toLowerCase() === selectedState.toLowerCase()
                    );
                    if (stObj && stObj.lgas.length > 0) {
                      return (
                        <select
                          value={selectedLga}
                          onChange={(e) => setSelectedLga(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                        >
                          <option value="">Select LGA...</option>
                          {stObj.lgas.map((lga) => (
                            <option key={lga} value={lga}>
                              {lga}
                            </option>
                          ))}
                        </select>
                      );
                    }
                    return (
                      <input
                        type="text"
                        placeholder="e.g. Eti-Osa, AMAC"
                        value={selectedLga}
                        onChange={(e) => setSelectedLga(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                      />
                    );
                  })()}
                </div>

                {/* Business Address */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Store / Workshop Address or Pickup Description
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Suite 12, Victoria Island or Allen Avenue"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-stone-900"
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4 border-t border-stone-100">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold tracking-wide transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    Complete Onboarding & Submit for Verification
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Info & Live Preview Column */}
        <div className="space-y-6">
          {/* Live Store URL Preview */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs">
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider mb-3">
              Generated Storefront URL
            </h4>
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 font-mono text-xs text-stone-800 break-all">
              https://vendora.ng/shops/{generatedSlug}
            </div>
            <p className="text-[11px] text-stone-500 mt-2">
              Your public storefront URL will be created immediately with this slug.
            </p>
          </div>

          {/* Live WhatsApp Checkout Preview */}
          <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-6">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs uppercase tracking-wider mb-2">
              <MessageCircle className="w-4 h-4 text-emerald-700" />
              WhatsApp Direct Order Link
            </div>
            <div className="font-mono text-xs text-emerald-800 font-semibold break-all bg-white p-3 rounded-xl border border-emerald-200">
              {isPhoneValid ? `https://wa.me/${normalizedWhatsapp}` : 'Enter valid phone above'}
            </div>
            <p className="text-[11px] text-emerald-700 mt-2 leading-relaxed">
              When customers click "Order via WhatsApp" in the cart, pre-filled order messages will be sent directly to this number.
            </p>
          </div>

          {/* Automated Verification Explainer */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-stone-900 font-bold text-xs uppercase tracking-wider">
              <Clock className="w-4 h-4 text-amber-500" />
              Automated Verification Notice
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Upon profile submission, your store account will enter <strong>Pending Verification</strong>.
            </p>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" /> 5-Minute Automated Timer
              </div>
              <p>
                Our background scheduler automatically checks your store credentials and promotes your account to <strong>Verified</strong> after 5 minutes without requiring manual paperwork.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
