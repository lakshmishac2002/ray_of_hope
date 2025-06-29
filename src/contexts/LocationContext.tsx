import React, { createContext, useContext, useState, useEffect } from 'react';

interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

interface LocationContextType {
  location: Location | null;
  isLoading: boolean;
  error: string | null;
  requestLocation: () => Promise<void>;
  setManualLocation: (location: Location) => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<Location | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: true,
            timeout: 300000, // Increased to 300 seconds (5 minutes)
            maximumAge: 300000 // 5 minutes
          }
        );
      });

      const newLocation: Location = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      
      setLocation(newLocation);
      setError(null);
    } catch (error: any) {
      console.error('Location error:', error);
      let errorMessage = 'Unable to retrieve your location';
      
      if (error.code === error.PERMISSION_DENIED) {
        errorMessage = 'Location access denied by user';
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        errorMessage = 'Location information unavailable';
      } else if (error.code === error.TIMEOUT) {
        errorMessage = 'Location request timed out. Please try again or enter your location manually.';
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const setManualLocation = (newLocation: Location) => {
    try {
      setLocation(newLocation);
      setError(null);
    } catch (error) {
      console.error('Manual location error:', error);
      setError('Failed to set location');
    }
  };

  return (
    <LocationContext.Provider value={{
      location,
      isLoading,
      error,
      requestLocation,
      setManualLocation
    }}>
      {children}
    </LocationContext.Provider>
  );
};