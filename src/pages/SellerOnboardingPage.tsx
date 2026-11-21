import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { api } from '../services/api';
import {
  Store,
  MessageCircle,
  MapPin,
  Phone,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Camera,
  UploadCloud,
  Loader2,
  X,
} from 'lucide-react';
import { normalizeWhatsappNumber, isValidWhatsappNumber } from '../utils/whatsapp';
import { NIGERIAN_STATES } from '../utils/nigeria-locations';
import { optimizeImage, formatFileSize } from '../utils/imageOptimizer';
import { StoreAvatar } from '@/src/components/StoreAvatar';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { Label } from '@/src/components/ui/label';
import { Separator } from '@/src/components/ui/separator';

export const SellerOnboardingPage: React.FC = () => {
  const { user, seller, completeOnboarding } = useAuth();
  const { navigate } = useNavigation();

  const [shopName, setShopName] = useState(seller?.shopName || '');
  const [description, setDescription] = useState(seller?.description || '');
  const [contactPhone, setContactPhone] = useState(seller?.contactPhone || '');
  const [whatsappNumber, setWhatsappNumber] = useState(
    seller?.whatsappNumber ? `+${seller.whatsappNumber}` : '+234'
  );
  const [country] = useState(seller?.country || 'Nigeria');
  const [selectedState, setSelectedState] = useState(seller?.state || 'Lagos');
  const [selectedCity, setSelectedCity] = useState(seller?.city || 'Ikeja');
  const [selectedLga, setSelectedLga] = useState(seller?.lga || '');
  const [pickupAddress, setPickupAddress] = useState(seller?.pickupAddress || '');
  const [latitude] = useState<number | null>(seller?.latitude ?? null);
  const [longitude] = useState<number | null>(seller?.longitude ?? null);
  const [location, setLocation] = useState(seller?.location || 'Ikeja, Lagos');
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [logoUrl, setLogoUrl] = useState(seller?.logoUrl || user?.avatarUrl || '');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isRemovingLogo, setIsRemovingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [logoUploadSuccess, setLogoUploadSuccess] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <Card className="p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F2F1ED] flex items-center justify-center text-[#0B6B50]">
            <Store className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#141519]">Google Sign-In Required</h2>
          <p className="text-xs sm:text-sm text-[#575B66]">
            Please sign in with your Google account first to start your store onboarding.
          </p>
          <Button onClick={() => navigate('/login')} variant="emerald" size="lg">
            Sign in with Google
          </Button>
        </Card>
      </div>
    );
  }

  if (user.isOwner) {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <Card className="p-8 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="font-display text-xl font-bold text-[#141519]">Administrator Account</h2>
          <p className="text-xs sm:text-sm text-[#575B66]">
            You are signed in as a platform administrator. Administrative accounts do not need seller onboarding.
          </p>
          <Button onClick={() => navigate('/admin')} size="lg">
            Go to Owner Admin Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  const generatedSlug =
    shopName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'your-shop-name';

  const normalizedWhatsapp = normalizeWhatsappNumber(whatsappNumber);
  const isPhoneValid = isValidWhatsappNumber(normalizedWhatsapp);

  const handleUploadStoreLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLogoUploadError(null);
    setLogoUploadSuccess(null);

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setLogoUploadError('Unsupported format. Please select a JPG, PNG, or WEBP image.');
      e.target.value = '';
      return;
    }

    setIsUploadingLogo(true);
    try {
      const optimized = await optimizeImage(file, {
        maxWidth: 600,
        maxHeight: 600,
        quality: 0.88,
        format: 'image/webp',
      });

      const res = await api.uploadStorePicture(optimized.file, logoUrl || undefined);
      setLogoUrl(res.logoUrl);
      const savings = Math.max(
        0,
        Math.round((1 - optimized.optimizedSize / (optimized.originalSize || 1)) * 100)
      );
      setLogoUploadSuccess(
        `Store picture uploaded permanently (${formatFileSize(optimized.originalSize)} → ${formatFileSize(
          optimized.optimizedSize
        )}, ${savings}% smaller)`
      );
      toast.success('Store profile picture uploaded.');
    } catch (err: any) {
      setLogoUploadError(err.message || 'Failed to upload store profile picture');
    } finally {
      setIsUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleRemoveStoreLogo = async () => {
    if (!logoUrl) return;
    setLogoUploadError(null);
    setLogoUploadSuccess(null);
    setIsRemovingLogo(true);
    try {
      await api.removeStorePicture(logoUrl);
      setLogoUrl('');
      setLogoUploadSuccess('Store profile picture removed.');
      toast.success('Store profile picture removed.');
    } catch (err: any) {
      setLogoUploadError(err.message || 'Failed to remove store profile picture');
    } finally {
      setIsRemovingLogo(false);
    }
  };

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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Top Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="bg-[#141519] text-white rounded-3xl p-7 sm:p-9 relative overflow-hidden shadow-lg"
      >
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-[#0B6B50]/25 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl space-y-3">
          <Badge variant="emerald" className="bg-[#0B6B50]/25 text-[#A7E6CE] border-[#0B6B50]/40">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Step 2: Store Onboarding</span>
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Complete your merchant store setup
          </h1>
          <p className="text-[#C7CAD3] text-xs sm:text-sm leading-relaxed">
            Authenticated via Google as <strong className="text-white">{user.email}</strong>. Configure your storefront details, WhatsApp checkout number, and pickup city.
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Form Column */}
        <div className="lg:col-span-2">
          <Card className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-xs text-rose-800">
                  <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Google Profile Association */}
              <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.displayName}
                      className="w-10 h-10 rounded-full border border-[#D4D2CB] object-cover shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#EBF7F2] text-[#0B6B50] font-bold text-xs flex items-center justify-center shrink-0">
                      {user.displayName?.slice(0, 2).toUpperCase() || 'VN'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#141519] block truncate">
                      {user.displayName}
                    </span>
                    <span className="text-[11px] text-[#575B66] font-mono block truncate">
                      {user.email}
                    </span>
                  </div>
                </div>
                <Badge variant="emerald">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Google Verified</span>
                </Badge>
              </div>

              {/* 1. Store Identity */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-[#141519] uppercase tracking-wider flex items-center gap-2">
                  <Store className="w-4 h-4 text-[#0B6B50]" /> 1. Store Identity
                </h3>

                <div className="space-y-1.5">
                  <Label>
                    Store / Brand Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    type="text"
                    required
                    placeholder="e.g. Lagos Craft Guild, Zari Leatherworks"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                  />
                  <p className="text-[11px] text-[#8E929E]">
                    This will be displayed on your store profile and product catalog cards.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label>
                    Store Description <span className="text-rose-500">*</span>
                  </Label>
                  <Textarea
                    rows={3}
                    required
                    placeholder="Tell buyers what makes your products unique, your workshop location, and craftsmanship background..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="p-4 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="flex items-center gap-1.5 text-xs font-bold text-[#141519]">
                      <Camera className="w-4 h-4 text-[#0B6B50]" />
                      Store Profile Picture (Optional)
                    </Label>
                    <Badge variant="emerald" className="text-[10px]">
                      Auto-Optimized (WebP)
                    </Badge>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <StoreAvatar
                      src={logoUrl}
                      alt={shopName || 'Store Logo Preview'}
                      className="w-16 h-16 rounded-xl bg-[#141519] text-white flex items-center justify-center shrink-0 overflow-hidden border border-[#E5E4DF]"
                      iconClassName="w-7 h-7 text-[#8A8F99]"
                    />

                    <div className="flex-1 space-y-1.5">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        onChange={handleUploadStoreLogo}
                        className="hidden"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isUploadingLogo || isRemovingLogo}
                          onClick={() => logoInputRef.current?.click()}
                        >
                          {isUploadingLogo ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <UploadCloud className="w-3.5 h-3.5" />
                              <span>{logoUrl ? 'Change Picture' : 'Upload Store Picture'}</span>
                            </>
                          )}
                        </Button>

                        {logoUrl && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isUploadingLogo || isRemovingLogo}
                            onClick={handleRemoveStoreLogo}
                            className="hover:text-rose-600 hover:border-rose-300"
                          >
                            {isRemovingLogo ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Removing...</span>
                              </>
                            ) : (
                              <span>Remove</span>
                            )}
                          </Button>
                        )}
                      </div>

                      <p className="text-[11px] text-[#575B66] leading-tight">
                        JPG, PNG or WEBP · Stored permanently and displayed across your public storefront.
                      </p>
                    </div>
                  </div>

                  {logoUploadError && (
                    <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center justify-between">
                      <span>{logoUploadError}</span>
                      <button type="button" onClick={() => setLogoUploadError(null)}>
                        <X className="w-3 h-3 text-rose-600" />
                      </button>
                    </div>
                  )}

                  {logoUploadSuccess && (
                    <div className="p-2 rounded-lg bg-[#EBF7F2] border border-[#CBEAD9] text-[#0B6B50] text-[11px] flex items-center justify-between">
                      <span>{logoUploadSuccess}</span>
                      <button type="button" onClick={() => setLogoUploadSuccess(null)}>
                        <X className="w-3 h-3 text-[#0B6B50]" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* 2. WhatsApp Checkout Integration */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-[#141519] uppercase tracking-wider flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#0B6B50]" /> 2. WhatsApp Checkout Integration
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>
                      WhatsApp Phone Number <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                      <MessageCircle className="w-4 h-4 absolute left-3 top-3 text-[#0B6B50]" />
                      <Input
                        type="text"
                        required
                        placeholder="+234 803 123 4567"
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        className={`pl-9 ${isPhoneValid ? 'border-[#0B6B50]' : ''}`}
                      />
                    </div>
                    <p className="text-[11px] text-[#575B66]">
                      Nigerian international format: +234 followed by 10 digits.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label>
                      Voice / Contact Phone <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3 top-3 text-[#8E929E]" />
                      <Input
                        type="text"
                        required
                        placeholder="0803 123 4567"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                    <p className="text-[11px] text-[#575B66]">
                      Direct phone number for administrative support.
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* 3. Store Geographical Location */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-[#141519] uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#0B6B50]" /> 3. Store Location &amp; Dispatch Region
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>
                      State / Territory <span className="text-rose-500">*</span>
                    </Label>
                    <select
                      value={selectedState}
                      onChange={(e) => {
                        setSelectedState(e.target.value);
                        setSelectedCity('');
                        setSelectedLga('');
                        setLocation(`${e.target.value}, Nigeria`);
                      }}
                      required
                      className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm text-[#141519] focus:bg-white focus:border-[#0B6B50] focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15 cursor-pointer"
                    >
                      <option value="">Select State...</option>
                      {NIGERIAN_STATES.map((st) => (
                        <option key={st.name} value={st.name}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>
                      City / Town <span className="text-rose-500">*</span>
                    </Label>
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
                            className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm text-[#141519] focus:bg-white focus:border-[#0B6B50] focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15 cursor-pointer"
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
                        <Input
                          type="text"
                          placeholder="e.g. Ikeja, Wuse, Lekki"
                          value={selectedCity}
                          onChange={(e) => {
                            setSelectedCity(e.target.value);
                            setLocation(`${e.target.value}, ${selectedState}`);
                          }}
                        />
                      );
                    })()}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Local Government Area (LGA)</Label>
                    {(() => {
                      const stObj = NIGERIAN_STATES.find(
                        (s) => s.name.toLowerCase() === selectedState.toLowerCase()
                      );
                      if (stObj && stObj.lgas.length > 0) {
                        return (
                          <select
                            value={selectedLga}
                            onChange={(e) => setSelectedLga(e.target.value)}
                            className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm text-[#141519] focus:bg-white focus:border-[#0B6B50] focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15 cursor-pointer"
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
                        <Input
                          type="text"
                          placeholder="e.g. Eti-Osa, AMAC"
                          value={selectedLga}
                          onChange={(e) => setSelectedLga(e.target.value)}
                        />
                      );
                    })()}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Store / Workshop Address or Pickup Description</Label>
                    <Input
                      type="text"
                      placeholder="e.g. Suite 12, Victoria Island or Allen Avenue"
                      value={pickupAddress}
                      onChange={(e) => setPickupAddress(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <Button
                type="submit"
                variant="emerald"
                size="xl"
                disabled={isSubmitting}
                className="w-full"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Complete Onboarding &amp; Submit for Verification</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </form>
          </Card>
        </div>

        {/* Right Info & Live Preview Column */}
        <div className="space-y-5">
          <Card className="p-6 space-y-3">
            <h4 className="text-[11px] font-bold text-[#141519] uppercase tracking-wider">
              Generated Storefront URL
            </h4>
            <div className="p-3 bg-[#F8F8F6] rounded-xl border border-[#E5E4DF] font-mono text-xs text-[#141519] break-all">
              https://vendora.ng/shops/{generatedSlug}
            </div>
            <p className="text-[11px] text-[#575B66]">
              Your public storefront URL will be created immediately with this slug.
            </p>
          </Card>

          <Card className="bg-[#EBF7F2] border-[#BFE3D5] p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#095741] font-bold text-[11px] uppercase tracking-wider">
              <MessageCircle className="w-4 h-4 text-[#0B6B50]" />
              <span>WhatsApp Direct Order Link</span>
            </div>
            <div className="font-mono text-xs text-[#095741] font-semibold break-all bg-white p-3 rounded-xl border border-[#BFE3D5]">
              {isPhoneValid ? `https://wa.me/${normalizedWhatsapp}` : 'Enter valid phone above'}
            </div>
            <p className="text-[11px] text-[#095741] leading-relaxed">
              When customers click &ldquo;Order via WhatsApp&rdquo; in the cart, pre-filled order messages will be sent directly to this number.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#141519] font-bold text-[11px] uppercase tracking-wider">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>Automated Verification Notice</span>
            </div>
            <p className="text-xs text-[#575B66] leading-relaxed">
              Upon profile submission, your store account will enter{' '}
              <strong className="text-[#141519]">Pending Verification</strong>.
            </p>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-950 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" /> 5-Minute Automated Timer
              </div>
              <p className="leading-relaxed">
                Our background scheduler automatically checks your store credentials and promotes your account to <strong>Verified</strong> after 5 minutes without requiring manual paperwork.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
