import React, { createContext, useContext, useState, useEffect } from 'react';
import { CustomerLocation } from '../types';
import { CITY_COORDINATES, NIGERIAN_STATES } from '../utils/nigeria-locations';

interface LocationContextType {
  location: CustomerLocation | null;
  isLocationModalOpen: boolean;
  openLocationModal: () => void;
  closeLocationModal: () => void;
  setManualLocation: (data: {
    country: string;
    state?: string;
    city?: string;
    lga?: string;
  }) => void;
  clearLocation: () => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

const STORAGE_KEY = 'markethub_customer_location';

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<CustomerLocation | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Fallback
    }
    return null;
  });

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Sync manual state to localStorage
  useEffect(() => {
    try {
      if (location) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [location]);

  const openLocationModal = () => setIsLocationModalOpen(true);
  const closeLocationModal = () => setIsLocationModalOpen(false);

  /**
   * Set customer browsing location manually from Country, State, City, and LGA selectors
   */
  const setManualLocation = (data: {
    country: string;
    state?: string;
    city?: string;
    lga?: string;
  }) => {
    let lat: number | null = null;
    let lng: number | null = null;

    // Resolve coordinates from known Nigerian cities or state centers for map/distance fallback if needed
    if (data.city) {
      const cityKey = data.city.toLowerCase().trim();
      if (CITY_COORDINATES[cityKey]) {
        lat = CITY_COORDINATES[cityKey].lat;
        lng = CITY_COORDINATES[cityKey].lng;
      }
    }

    if (lat === null && data.state) {
      const st = NIGERIAN_STATES.find(
        (s) => s.name.toLowerCase() === data.state!.toLowerCase().trim()
      );
      if (st) {
        lat = st.latitude;
        lng = st.longitude;
      }
    }

    const parts = [data.lga ? `${data.lga} LGA` : null, data.city, data.state, data.country].filter(Boolean);
    const formattedLocation = parts.join(', ');

    const customerLoc: CustomerLocation = {
      country: data.country || 'Nigeria',
      state: data.state,
      city: data.city,
      lga: data.lga,
      latitude: lat,
      longitude: lng,
      formattedLocation: formattedLocation || 'Nigeria',
      method: 'manual',
      updatedAt: new Date().toISOString(),
    };

    setLocation(customerLoc);
    setIsLocationModalOpen(false);
  };

  /**
   * Clear browsing location preference
   */
  const clearLocation = () => {
    setLocation(null);
  };

  return (
    <LocationContext.Provider
      value={{
        location,
        isLocationModalOpen,
        openLocationModal,
        closeLocationModal,
        setManualLocation,
        clearLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = (): LocationContextType => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};
