import React, { useState, useEffect } from 'react';
import { useLocation } from '../../context/LocationContext';
import { useNavigation } from '../../context/NavigationContext';
import { NIGERIAN_STATES } from '../../utils/nigeria-locations';
import { MapPin, Check, RotateCcw, Search, Building2, Globe } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/src/components/ui/dialog';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';

export const LocationSelectorModal: React.FC = () => {
  const {
    location,
    isLocationModalOpen,
    closeLocationModal,
    setManualLocation,
    clearLocation,
  } = useLocation();

  const { navigate } = useNavigation();

  const [country, setCountry] = useState('Nigeria');
  const [selectedState, setSelectedState] = useState(location?.state || '');
  const [selectedCity, setSelectedCity] = useState(location?.city || '');
  const [selectedLga, setSelectedLga] = useState(location?.lga || '');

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
  }, [location, isLocationModalOpen]);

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

  const handleSearchProducts = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedState) return;

    setManualLocation({
      country,
      state: selectedState,
      city: selectedCity || undefined,
      lga: selectedLga || undefined,
    });

    closeLocationModal();
    navigate('/products');
  };

  const handleClearLocation = () => {
    clearLocation();
    setSelectedState('');
    setSelectedCity('');
    setSelectedLga('');
  };

  return (
    <Dialog open={isLocationModalOpen} onOpenChange={(open) => !open && closeLocationModal()}>
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-[#E5E4DF] bg-[#F8F8F6] pr-12">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EBF7F2] text-[#0B6B50] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle>Select Your Location</DialogTitle>
              <DialogDescription>
                Discover products and merchant stores across Nigeria
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-5">
          {location && (
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#EBF7F2] border border-[#BFE3D5] text-xs sm:text-sm">
              <div className="flex items-center gap-2 text-[#095741] min-w-0">
                <Check className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Active filter:{' '}
                  <strong>
                    {location.formattedLocation ||
                      `${location.city ? `${location.city}, ` : ''}${location.state}`}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearLocation}
                className="text-xs font-semibold text-[#0B6B50] hover:underline flex items-center gap-1 ml-2 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSearchProducts} className="space-y-4">
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-[#575B66]">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Country</span>
                </Label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#141519] focus:bg-white focus:border-[#0B6B50] focus:outline-none"
                >
                  <option value="Nigeria">Nigeria</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-[#575B66]">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>
                    State / Territory <span className="text-rose-600">*</span>
                  </span>
                </Label>
                <select
                  value={selectedState}
                  onChange={handleStateChange}
                  required
                  className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#141519] focus:bg-white focus:border-[#0B6B50] focus:outline-none"
                >
                  <option value="">Select State or FCT (e.g. Lagos, Abuja, Rivers)...</option>
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st.name} value={st.name}>
                      {st.name} {st.name === 'FCT - Abuja' ? '(Federal Capital Territory)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[#575B66]">
                  City or Town {selectedState && <span className="font-normal text-[#8E929E]">(Optional)</span>}
                </Label>
                {availableCities.length > 0 ? (
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    disabled={!selectedState}
                    className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm text-[#141519] focus:bg-white focus:border-[#0B6B50] focus:outline-none disabled:opacity-50"
                  >
                    <option value="">All cities in {selectedState || 'selected state'}</option>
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
                    placeholder={
                      selectedState ? `Enter city or town in ${selectedState}` : 'Choose a state first'
                    }
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-[#575B66]">
                  Local Government Area (LGA){' '}
                  {selectedState && <span className="font-normal text-[#8E929E]">(Optional)</span>}
                </Label>
                {availableLgas.length > 0 ? (
                  <select
                    value={selectedLga}
                    onChange={(e) => setSelectedLga(e.target.value)}
                    disabled={!selectedState}
                    className="flex h-10 w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2 text-xs sm:text-sm text-[#141519] focus:bg-white focus:border-[#0B6B50] focus:outline-none disabled:opacity-50"
                  >
                    <option value="">All LGAs in {selectedState || 'selected state'}</option>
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
                    placeholder={
                      selectedState ? `Enter LGA in ${selectedState}` : 'Choose a state first'
                    }
                  />
                )}
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#E5E4DF]">
              <Button type="button" variant="ghost" onClick={closeLocationModal}>
                Cancel
              </Button>
              <Button type="submit" variant="emerald" disabled={!selectedState}>
                <Search className="w-4 h-4" />
                <span>Search Products</span>
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};
