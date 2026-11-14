import React, { useState, useEffect } from 'react';
import { useLocation } from '../../context/LocationContext';
import { useNavigation } from '../../context/NavigationContext';
import { NIGERIAN_STATES } from '../../utils/nigeria-locations';
import { MapPin, X, Check, RotateCcw, Search, Building2, Globe } from 'lucide-react';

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

  // Sync modal state with active location whenever modal opens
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

  if (!isLocationModalOpen) return null;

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
    // Navigate to products catalog to show matching results
    navigate('/products');
  };

  const handleClearLocation = () => {
    clearLocation();
    setSelectedState('');
    setSelectedCity('');
    setSelectedLga('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-lg w-full overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-xs">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 id="location-modal-title" className="text-base font-bold text-stone-900">
                Select Your Location
              </h2>
              <p className="text-xs text-stone-500">Discover products and merchant stores in your area</p>
            </div>
          </div>
          <button
            onClick={closeLocationModal}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-lg transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Active Location Indicator */}
          {location && (
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm">
              <div className="flex items-center gap-2 text-emerald-950">
                <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  Currently filtering by:{' '}
                  <strong className="font-bold text-emerald-950">
                    {location.formattedLocation || `${location.city ? `${location.city}, ` : ''}${location.state}`}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearLocation}
                className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 hover:underline ml-2 shrink-0 cursor-pointer"
                title="Reset location preference"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          )}

          {/* Location Selection Form */}
          <form onSubmit={handleSearchProducts} className="space-y-4">
            <div className="space-y-3.5">
              {/* Country Selection */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-stone-500" />
                  <span>Country</span>
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 focus:bg-white text-stone-900 font-medium cursor-pointer"
                >
                  <option value="Nigeria">Nigeria</option>
                </select>
              </div>

              {/* State Selection (36 States + Federal Capital Territory) */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-stone-500" />
                  <span>State / Territory <span className="text-rose-600">*</span></span>
                </label>
                <select
                  value={selectedState}
                  onChange={handleStateChange}
                  required
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 focus:bg-white text-stone-900 font-semibold cursor-pointer"
                >
                  <option value="">Select State or FCT (e.g. Lagos, Abuja, Rivers)...</option>
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st.name} value={st.name}>
                      {st.name} {st.name === 'FCT - Abuja' ? '(Federal Capital Territory)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* City / Town Selection */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  City or Town {selectedState && <span className="text-stone-400 font-normal">(Optional)</span>}
                </label>
                {availableCities.length > 0 ? (
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    disabled={!selectedState}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 focus:bg-white text-stone-900 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <option value="">All cities in {selectedState || 'selected state'}</option>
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
                    placeholder={selectedState ? `Enter city or town in ${selectedState}` : 'First choose a state above'}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 focus:bg-white text-stone-900 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                )}
              </div>

              {/* Local Government Area (LGA) */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  Local Government Area (LGA) {selectedState && <span className="text-stone-400 font-normal">(Optional)</span>}
                </label>
                {availableLgas.length > 0 ? (
                  <select
                    value={selectedLga}
                    onChange={(e) => setSelectedLga(e.target.value)}
                    disabled={!selectedState}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 focus:bg-white text-stone-900 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <option value="">All LGAs in {selectedState || 'selected state'}</option>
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
                    placeholder={selectedState ? `Enter LGA in ${selectedState}` : 'First choose a state above'}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 focus:bg-white text-stone-900 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone-100">
              <button
                type="button"
                onClick={closeLocationModal}
                className="px-4 py-2.5 text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedState}
                className="flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 active:bg-black rounded-xl shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Search Products</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
