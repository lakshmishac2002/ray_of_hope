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
  const [locationTimeout, setLocationTimeout] = useState<NodeJS.Timeout | null>(null);

  const requestLocation = async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    setIsLoading(true);
    setError(null);

    // Clear any existing timeout
    if (locationTimeout) {
      clearTimeout(locationTimeout);
    }

    try {
      // Set a timeout to handle cases where geolocation takes too long
      const timeoutPromise = new Promise<GeolocationPosition>((_, reject) => {
        const timeout = setTimeout(() => {
          setIsLoading(false);
          reject(new Error('Location request timed out. Please try again or enter your location manually.'));
        }, 60000); // Increased to 60 seconds timeout
        setLocationTimeout(timeout);
      });

      // Request the actual position
      const positionPromise = new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: true,
            timeout: 60000, // Increased to 60 seconds - matching our manual timeout
            maximumAge: 300000 // 5 minutes
          }
        );
      });

      // Race between the timeout and the actual position request
      const position = await Promise.race([positionPromise, timeoutPromise]);

      // Clear the timeout if position was obtained
      if (locationTimeout) {
        clearTimeout(locationTimeout);
        setLocationTimeout(null);
      }

      const newLocation: Location = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      
      // Try to get address from coordinates (reverse geocoding)
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}&zoom=18&addressdetails=1`,
          { headers: { 'Accept-Language': 'en' } }
        );
        
        if (!response.ok) throw new Error('Failed to fetch address');
        
        const data = await response.json();
        let formattedAddress = data.display_name;
        
        // Sometimes we can create a more concise address
        if (data.address) {
          const parts = [];
          if (data.address.road) parts.push(data.address.road);
          if (data.address.suburb) parts.push(data.address.suburb);
          if (data.address.city || data.address.town) parts.push(data.address.city || data.address.town);
          if (data.address.state) parts.push(data.address.state);
          
          if (parts.length > 0) {
            formattedAddress = parts.join(', ');
          }
        }
        
        newLocation.address = formattedAddress;
      } catch (geocodeError) {
        console.warn('Could not get address from coordinates:', geocodeError);
        newLocation.address = `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`;
      }
      
      setLocation(newLocation);
      setError(null);
    } catch (error: any) {
      console.error('Location error:', error);
      let errorMessage = 'Unable to retrieve your location';
      
      if (error.code === 1) {
        errorMessage = 'Location access denied by user';
      } else if (error.code === 2) {
        errorMessage = 'Location information unavailable';
      } else if (error.code === 3 || error.message.includes('timeout')) {
        errorMessage = 'Location request timed out. Please try again or enter your location manually.';
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
      if (locationTimeout) {
        clearTimeout(locationTimeout);
        setLocationTimeout(null);
      }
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

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (locationTimeout) {
        clearTimeout(locationTimeout);
      }
    };
  }, [locationTimeout]);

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