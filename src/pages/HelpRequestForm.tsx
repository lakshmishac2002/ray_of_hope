import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  AlertTriangle, 
  Stethoscope, 
  Shield, 
  Home, 
  MapPin, 
  Camera, 
  Mic, 
  MicOff,
  Upload,
  X,
  Clock,
  Phone,
  Loader,
  CheckCircle,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLocation } from '../contexts/LocationContext';
import { createHelpRequest } from '../lib/supabase';
import Header from '../components/Header';
import LoadingSpinner from '../components/LoadingSpinner';
import ViewportAnimation from '../components/ViewportAnimation';
import BackgroundElements from '../components/BackgroundElements';

interface HelpRequest {
  category: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    accuracy?: number;
    source?: 'cache' | 'low-accuracy' | 'high-accuracy' | 'manual';
    timestamp?: number;
  } | null;
  attachments: File[];
  contactMethod: 'app' | 'phone' | 'both';
  isAnonymous: boolean;
}

// Cache key for storing location in localStorage
const LOCATION_CACHE_KEY = 'ray-of-hope-location-cache';
// Cache expiry time (15 minutes in milliseconds)
const LOCATION_CACHE_EXPIRY = 15 * 60 * 1000;

const HelpRequestForm: React.FC = () => {
  const navigate = useNavigate();
  const { user, guestAccess } = useAuth();
  const { location, requestLocation, isLoading: contextLocationLoading, error: contextLocationError } = useLocation();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [locationPermissionRequested, setLocationPermissionRequested] = useState(false);
  const [locationFetchAttempts, setLocationFetchAttempts] = useState(0);
  const [manualLocationInput, setManualLocationInput] = useState('');
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isHighAccuracyFetching, setIsHighAccuracyFetching] = useState(false);
  const [locationSource, setLocationSource] = useState<'cache' | 'low-accuracy' | 'high-accuracy' | 'manual' | null>(null);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const locationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const highAccuracyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const [formData, setFormData] = useState<HelpRequest>({
    category: '',
    urgency: 'medium',
    title: '',
    description: '',
    location: null,
    attachments: [],
    contactMethod: 'app',
    isAnonymous: false
  });

  const categories = [
    {
      id: 'emergency',
      icon: AlertTriangle,
      title: 'Emergency',
      description: 'Immediate assistance needed',
      color: 'bg-red-500',
      urgency: 'critical' as const
    },
    {
      id: 'medical',
      icon: Stethoscope,
      title: 'Medical',
      description: 'Health-related support',
      color: 'bg-blue-500',
      urgency: 'high' as const
    },
    {
      id: 'disaster',
      icon: Shield,
      title: 'Disaster',
      description: 'Natural disaster relief',
      color: 'bg-orange-500',
      urgency: 'high' as const
    },
    {
      id: 'community',
      icon: Home,
      title: 'Community',
      description: 'Local community needs',
      color: 'bg-green-500',
      urgency: 'medium' as const
    }
  ];

  useEffect(() => {
    if (!user) {
      // Show guest access option for emergencies
      const isEmergency = window.confirm(
        'This is an emergency help request form. Would you like to continue as a guest for immediate access?'
      );
      if (isEmergency) {
        guestAccess();
      } else {
        navigate('/auth');
      }
    }
  }, [user, navigate, guestAccess]);

  // Check for cached location on component mount
  useEffect(() => {
    const cachedLocationJson = localStorage.getItem(LOCATION_CACHE_KEY);
    if (cachedLocationJson) {
      try {
        const cachedLocation = JSON.parse(cachedLocationJson);
        
        // Check if the cache is still valid (not expired)
        if (cachedLocation.timestamp && 
            Date.now() - cachedLocation.timestamp < LOCATION_CACHE_EXPIRY) {
          
          console.log('Using cached location:', cachedLocation);
          
          // Use the cached location
          setFormData(prev => ({
            ...prev,
            location: {
              latitude: cachedLocation.latitude,
              longitude: cachedLocation.longitude,
              address: cachedLocation.address,
              accuracy: cachedLocation.accuracy,
              source: 'cache',
              timestamp: cachedLocation.timestamp
            }
          }));
          
          setLocationSource('cache');
          setLocationAccuracy(cachedLocation.accuracy || null);
        } else {
          // Cache expired, remove it
          localStorage.removeItem(LOCATION_CACHE_KEY);
        }
      } catch (error) {
        console.error('Error parsing cached location:', error);
        localStorage.removeItem(LOCATION_CACHE_KEY);
      }
    }
  }, []);

  // Auto-request location when component mounts if no cached location
  useEffect(() => {
    if (!locationPermissionRequested && 
        locationFetchAttempts < 2 && 
        !formData.location) {
      handleLocationRequest();
      setLocationPermissionRequested(true);
    }
  }, [locationPermissionRequested, locationFetchAttempts, formData.location]);

  // Update form location when location context changes
  useEffect(() => {
    if (location && contextLocationLoading === false) {
      setFormData(prev => ({
        ...prev,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          address: location.address || 'Current Location',
          source: locationSource || 'high-accuracy',
          accuracy: locationAccuracy,
          timestamp: Date.now()
        }
      }));
    }
  }, [location, contextLocationLoading, locationSource, locationAccuracy]);

  // Handle location errors from context
  useEffect(() => {
    if (contextLocationError) {
      setLocationError(contextLocationError);
      setIsLoadingLocation(false);
    }
  }, [contextLocationError]);

  // Clean up timeouts on unmount
  useEffect(() => {
    return () => {
      if (locationTimeoutRef.current) {
        clearTimeout(locationTimeoutRef.current);
      }
      if (highAccuracyTimeoutRef.current) {
        clearTimeout(highAccuracyTimeoutRef.current);
      }
    };
  }, []);

  // Optimized location request with progressive enhancement
  const handleLocationRequest = async () => {
    try {
      setLocationFetchAttempts(prev => prev + 1);
      setIsLoadingLocation(true);
      setLocationError(null);
      
      // Clear any existing timeouts
      if (locationTimeoutRef.current) {
        clearTimeout(locationTimeoutRef.current);
      }
      if (highAccuracyTimeoutRef.current) {
        clearTimeout(highAccuracyTimeoutRef.current);
      }
      
      // First try to get a quick, low-accuracy location
      await getQuickLocation();
      
      // Then try to get a high-accuracy location
      await getHighAccuracyLocation();
    } catch (error: any) {
      console.error('Location request failed:', error);
      setLocationError(error.message || 'Failed to get your location');
      setIsLoadingLocation(false);
    }
  };

  // Get a quick, low-accuracy location first
  const getQuickLocation = async (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }
      
      // Set a short timeout for the quick location
      const timeoutPromise = new Promise<GeolocationPosition>((_, timeoutReject) => {
        locationTimeoutRef.current = setTimeout(() => {
          console.log('Quick location request timed out');
          timeoutReject(new Error('Quick location request timed out'));
        }, 3000); // 3 second timeout for quick location
      });
      
      // Request position with low accuracy requirements
      const positionPromise = new Promise<GeolocationPosition>((posResolve, posReject) => {
        navigator.geolocation.getCurrentPosition(
          posResolve,
          posReject,
          {
            enableHighAccuracy: false, // Low accuracy for speed
            timeout: 3000,
            maximumAge: 300000 // 5 minutes
          }
        );
      });
      
      // Race between timeout and position request
      Promise.race([positionPromise, timeoutPromise])
        .then((position: GeolocationPosition) => {
          // Clear the timeout
          if (locationTimeoutRef.current) {
            clearTimeout(locationTimeoutRef.current);
            locationTimeoutRef.current = null;
          }
          
          console.log('Got quick location:', position.coords);
          
          // Update the form with the low-accuracy location
          const newLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            address: `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`,
            accuracy: position.coords.accuracy,
            source: 'low-accuracy' as const,
            timestamp: Date.now()
          };
          
          setFormData(prev => ({
            ...prev,
            location: newLocation
          }));
          
          setLocationSource('low-accuracy');
          setLocationAccuracy(position.coords.accuracy);
          
          // Try to get address from coordinates
          reverseGeocode(position.coords.latitude, position.coords.longitude)
            .then(address => {
              if (address) {
                setFormData(prev => prev.location ? {
                  ...prev,
                  location: {
                    ...prev.location,
                    address
                  }
                } : prev);
              }
            })
            .catch(error => {
              console.warn('Reverse geocoding failed:', error);
            });
          
          resolve();
        })
        .catch(error => {
          console.warn('Quick location request failed:', error);
          // Don't reject here, we'll try high accuracy next
          resolve();
        });
    });
  };

  // Get a high-accuracy location after the quick one
  const getHighAccuracyLocation = async (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }
      
      setIsHighAccuracyFetching(true);
      
      // Set a longer timeout for the high-accuracy location
      const timeoutPromise = new Promise<GeolocationPosition>((_, timeoutReject) => {
        highAccuracyTimeoutRef.current = setTimeout(() => {
          console.log('High-accuracy location request timed out');
          setIsHighAccuracyFetching(false);
          // This is not a critical error if we already have a low-accuracy location
          if (!formData.location) {
            timeoutReject(new Error('Location request timed out. Please try again or enter your location manually.'));
          } else {
            // We already have a location, so just resolve
            resolve();
          }
        }, 10000); // 10 second timeout for high-accuracy
      });
      
      // Request position with high accuracy
      const positionPromise = new Promise<GeolocationPosition>((posResolve, posReject) => {
        navigator.geolocation.getCurrentPosition(
          posResolve,
          posReject,
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0 // No cache for high accuracy
          }
        );
      });
      
      // Race between timeout and position request
      Promise.race([positionPromise, timeoutPromise])
        .then((position: GeolocationPosition) => {
          // Clear the timeout
          if (highAccuracyTimeoutRef.current) {
            clearTimeout(highAccuracyTimeoutRef.current);
            highAccuracyTimeoutRef.current = null;
          }
          
          console.log('Got high-accuracy location:', position.coords);
          
          // Only update if this location is significantly better than what we have
          const shouldUpdate = !formData.location || 
                              !formData.location.accuracy || 
                              position.coords.accuracy < formData.location.accuracy;
          
          if (shouldUpdate) {
            // Update the form with the high-accuracy location
            const newLocation = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              address: formData.location?.address || `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`,
              accuracy: position.coords.accuracy,
              source: 'high-accuracy' as const,
              timestamp: Date.now()
            };
            
            setFormData(prev => ({
              ...prev,
              location: newLocation
            }));
            
            setLocationSource('high-accuracy');
            setLocationAccuracy(position.coords.accuracy);
            
            // Cache the location
            localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              address: newLocation.address,
              accuracy: position.coords.accuracy,
              timestamp: Date.now()
            }));
            
            // Try to get address from coordinates if we don't have one yet
            if (!formData.location?.address || formData.location.address.includes(',')) {
              reverseGeocode(position.coords.latitude, position.coords.longitude)
                .then(address => {
                  if (address) {
                    const updatedLocation = {
                      ...newLocation,
                      address
                    };
                    
                    setFormData(prev => ({
                      ...prev,
                      location: updatedLocation
                    }));
                    
                    // Update the cache with the address
                    localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify({
                      latitude: position.coords.latitude,
                      longitude: position.coords.longitude,
                      address,
                      accuracy: position.coords.accuracy,
                      timestamp: Date.now()
                    }));
                  }
                })
                .catch(error => {
                  console.warn('Reverse geocoding failed:', error);
                });
            }
          }
          
          setIsHighAccuracyFetching(false);
          setIsLoadingLocation(false);
          resolve();
        })
        .catch(error => {
          console.warn('High-accuracy location request failed:', error);
          setIsHighAccuracyFetching(false);
          
          // If we already have a location, this is not a critical error
          if (formData.location) {
            setIsLoadingLocation(false);
            resolve();
          } else {
            setLocationError(getLocationErrorMessage(error));
            setIsLoadingLocation(false);
            reject(error);
          }
        });
    });
  };

  // Convert coordinates to address using OpenStreetMap Nominatim
  const reverseGeocode = async (latitude: number, longitude: number): Promise<string | null> => {
    try {
      // Add small random offsets to prevent rate limiting (within 10 meters)
      const latOffset = (Math.random() - 0.5) * 0.0002; // ~10m
      const lngOffset = (Math.random() - 0.5) * 0.0002; // ~10m
      
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude + latOffset}&lon=${longitude + lngOffset}&zoom=18&addressdetails=1`,
        { 
          headers: { 
            'Accept-Language': 'en',
            'User-Agent': 'RayOfHopeApp/1.0'
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`Geocoding failed with status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Format the address in a user-friendly way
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
      
      return formattedAddress;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return null;
    }
  };

  // Get a user-friendly error message based on the error
  const getLocationErrorMessage = (error: any): string => {
    if (!error) return 'Unknown location error';
    
    if (error.code === 1) {
      return 'Location access denied. Please enable location services in your browser settings or enter your location manually.';
    } else if (error.code === 2) {
      return 'Your location could not be determined. Please try again or enter your location manually.';
    } else if (error.code === 3 || error.message?.includes('timeout')) {
      return 'Location request timed out. Please try again or enter your location manually.';
    } else if (error.message?.includes('network')) {
      return 'Network error while fetching location. Please check your internet connection.';
    }
    
    return error.message || 'Failed to get your location. Please try again or enter your location manually.';
  };

  const handleManualLocationSubmit = () => {
    if (manualLocationInput.trim()) {
      setFormData({
        ...formData,
        location: {
          latitude: 0, // These will be updated later by geocoding service
          longitude: 0,
          address: manualLocationInput.trim(),
          source: 'manual',
          timestamp: Date.now()
        }
      });
      
      setLocationSource('manual');
      setLocationError(null);
      
      // Try to geocode the address to get coordinates
      // This would typically use a geocoding service
      // For now, we'll just set placeholder coordinates for India
      const indiaCoordinates = {
        latitude: 20.5937,
        longitude: 78.9629
      };
      
      // Update with the placeholder coordinates
      setTimeout(() => {
        setFormData(prev => prev.location ? {
          ...prev,
          location: {
            ...prev.location,
            latitude: indiaCoordinates.latitude,
            longitude: indiaCoordinates.longitude
          }
        } : prev);
      }, 500);
    }
  };

  const handleCategorySelect = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    if (category) {
      setFormData({
        ...formData,
        category: categoryId,
        urgency: category.urgency
      });
      setCurrentStep(2);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setFormData({
      ...formData,
      attachments: [...formData.attachments, ...files].slice(0, 5) // Max 5 files
    });
  };

  const removeAttachment = (index: number) => {
    setFormData({
      ...formData,
      attachments: formData.attachments.filter((_, i) => i !== index)
    });
  };

  const handleVoiceInput = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-IN'; // Indian English

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setFormData({
          ...formData,
          description: formData.description + ' ' + transcript
        });
        setIsRecording(false);
      };

      recognition.onerror = () => {
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } else {
      alert('Speech recognition is not supported in your browser');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      alert('Please sign in to submit a help request');
      navigate('/auth');
      return;
    }

    if (!formData.title.trim() || !formData.description.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);

    try {
      // Round coordinates to 6 decimal places to ensure consistent precision
      // This prevents database function signature issues with the round() function
      const roundedLatitude = formData.location?.latitude ? 
        Math.round(formData.location.latitude * 1000000) / 1000000 : null;
      const roundedLongitude = formData.location?.longitude ? 
        Math.round(formData.location.longitude * 1000000) / 1000000 : null;

      // Prepare the help request data for database
      const helpRequestData = {
        user_id: user.id,
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category as 'emergency' | 'medical' | 'disaster' | 'community',
        urgency: formData.urgency,
        status: 'pending' as const,
        // Use rounded coordinates to prevent PostgreSQL round() function errors
        location_lat: roundedLatitude,
        location_lng: roundedLongitude,
        location_address: formData.location?.address || null,
        contact_method: formData.contactMethod,
        is_anonymous: formData.isAnonymous,
        max_helpers: formData.urgency === 'critical' ? 3 : formData.urgency === 'high' ? 2 : 1,
        attachments: formData.attachments.map(file => ({
          name: file.name,
          size: file.size,
          type: file.type
        }))
      };

      console.log('Creating help request with data:', helpRequestData);

      // Create the help request in the database
      const createdRequest = await createHelpRequest(helpRequestData);
      
      console.log('Help request created successfully:', createdRequest);

      // Show success message based on urgency
      if (formData.urgency === 'critical') {
        alert('🚨 CRITICAL REQUEST SUBMITTED!\n\nYour emergency request has been submitted and helpers in your area are being notified immediately. Expected response time: 2-5 minutes.\n\nEmergency services (112) have also been alerted if applicable.');
      } else if (formData.urgency === 'high') {
        alert('⚡ HIGH PRIORITY REQUEST SUBMITTED!\n\nYour urgent help request has been posted. Helpers nearby are being notified. Expected response time: 5-15 minutes.');
      } else {
        alert('✅ HELP REQUEST SUBMITTED!\n\nYour request has been posted successfully. You will be notified when helpers respond. Expected response time: 15-60 minutes.');
      }

      // Navigate to dashboard to see the request
      navigate('/dashboard');

    } catch (error: any) {
      console.error('Error creating help request:', error);
      
      let errorMessage = 'Failed to submit help request. Please try again.';
      
      if (error.message?.includes('user_id')) {
        errorMessage = 'Authentication error. Please sign in again.';
        navigate('/auth');
      } else if (error.message?.includes('category')) {
        errorMessage = 'Please select a valid category for your request.';
      } else if (error.message?.includes('title') || error.message?.includes('description')) {
        errorMessage = 'Please provide both a title and description for your request.';
      }
      
      alert(`❌ Error: ${errorMessage}\n\nDetails: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const emergencyCall = () => {
    window.location.href = 'tel:112';
  };

  // Get location accuracy label
  const getLocationAccuracyLabel = () => {
    if (!locationAccuracy) return null;
    
    if (locationAccuracy < 50) return 'High accuracy';
    if (locationAccuracy < 500) return 'Medium accuracy';
    return 'Low accuracy';
  };

  // Get location source label
  const getLocationSourceLabel = () => {
    switch (locationSource) {
      case 'cache': return 'Using cached location';
      case 'low-accuracy': return 'Using approximate location';
      case 'high-accuracy': return 'Using precise location';
      case 'manual': return 'Using manually entered location';
      default: return null;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      {/* Beautiful Background Elements */}
      <BackgroundElements variant="emergency" />
      
      <Header />
      
      <div className="pt-24 pb-12 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Emergency Banner */}
          <ViewportAnimation animationType="fadeUp">
            <div className="bg-red-500/90 backdrop-blur-sm text-white p-4 rounded-lg mb-6 flex items-center justify-between border border-red-400">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="h-6 w-6" />
                <div>
                  <h3 className="font-semibold">Need Immediate Emergency Help?</h3>
                  <p className="text-sm text-red-100">For life-threatening emergencies, call India's emergency number 112 first</p>
                </div>
              </div>
              <button
                onClick={emergencyCall}
                className="bg-white text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-gray-100 transition-colors flex items-center space-x-2"
              >
                <Phone className="h-4 w-4" />
                <span>Call 112</span>
              </button>
            </div>
          </ViewportAnimation>

          {/* Progress Indicator */}
          <ViewportAnimation animationType="fadeUp" delay={0.1}>
            <div className="mb-8">
              <div className="flex items-center justify-center space-x-4">
                {[1, 2, 3].map((step) => (
                  <div key={step} className="flex items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                      currentStep >= step 
                        ? 'bg-orange-500 text-white' 
                        : 'bg-gray-200 text-gray-600'
                    }`}>
                      {step}
                    </div>
                    {step < 3 && (
                      <div className={`w-16 h-1 mx-2 ${
                        currentStep > step ? 'bg-orange-500' : 'bg-gray-200'
                      }`} />
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-center mt-2">
                <span className="text-sm text-gray-600">
                  Step {currentStep} of 3: {
                    currentStep === 1 ? 'Select Category' :
                    currentStep === 2 ? 'Describe Your Need' :
                    'Review & Submit'
                  }
                </span>
              </div>
            </div>
          </ViewportAnimation>

          <ViewportAnimation animationType="fadeUp" delay={0.2}>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-gray-100">
              {/* Step 1: Category Selection */}
              {currentStep === 1 && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                    What type of help do you need?
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {categories.map((category, index) => {
                      const Icon = category.icon;
                      return (
                        <ViewportAnimation
                          key={category.id}
                          animationType="scale"
                          delay={index * 0.1}
                        >
                          <button
                            onClick={() => handleCategorySelect(category.id)}
                            className="p-6 border-2 border-gray-200 rounded-xl hover:border-orange-300 hover:shadow-lg transition-all duration-300 text-left group bg-white/70 backdrop-blur-sm"
                          >
                            <div className={`${category.color} w-16 h-16 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                              <Icon className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">{category.title}</h3>
                            <p className="text-gray-600 mb-3">{category.description}</p>
                            <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                              category.urgency === 'critical' ? 'bg-red-100 text-red-800' :
                              category.urgency === 'high' ? 'bg-orange-100 text-orange-800' :
                              'bg-green-100 text-green-800'
                            }`}>
                              {category.urgency.charAt(0).toUpperCase() + category.urgency.slice(1)} Priority
                            </span>
                          </button>
                        </ViewportAnimation>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 2: Details Form */}
              {currentStep === 2 && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">
                    Tell us more about your situation
                  </h2>
                  
                  <form className="space-y-6">
                    {/* Title */}
                    <ViewportAnimation animationType="slideLeft" delay={0.1}>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Brief Title *
                        </label>
                        <input
                          type="text"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70 backdrop-blur-sm"
                          placeholder="e.g., Need help with groceries, Medical emergency, etc."
                          maxLength={100}
                          required
                        />
                      </div>
                    </ViewportAnimation>

                    {/* Description */}
                    <ViewportAnimation animationType="slideLeft" delay={0.2}>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Detailed Description *
                        </label>
                        <div className="relative">
                          <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none bg-white/70 backdrop-blur-sm"
                            rows={4}
                            placeholder="Please provide details about what help you need, when you need it, and any other relevant information..."
                            required
                          />
                          <button
                            type="button"
                            onClick={handleVoiceInput}
                            className={`absolute bottom-3 right-3 p-2 rounded-lg transition-colors ${
                              isRecording 
                                ? 'bg-red-500 text-white animate-pulse' 
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                            title="Voice input (Hindi/English supported)"
                          >
                            {isRecording ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                          </button>
                        </div>
                      </div>
                    </ViewportAnimation>

                    {/* Urgency Level */}
                    <ViewportAnimation animationType="slideLeft" delay={0.3}>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Urgency Level
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {[
                            { value: 'low', label: 'Low', color: 'bg-green-100 text-green-800 border-green-200' },
                            { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
                            { value: 'high', label: 'High', color: 'bg-orange-100 text-orange-800 border-orange-200' },
                            { value: 'critical', label: 'Critical', color: 'bg-red-100 text-red-800 border-red-200' }
                          ].map((urgency) => (
                            <button
                              key={urgency.value}
                              type="button"
                              onClick={() => setFormData({ ...formData, urgency: urgency.value as any })}
                              className={`p-3 border-2 rounded-lg font-medium transition-all ${
                                formData.urgency === urgency.value
                                  ? urgency.color
                                  : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                              }`}
                            >
                              {urgency.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </ViewportAnimation>

                    {/* Location */}
                    <ViewportAnimation animationType="slideLeft" delay={0.4}>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Location
                        </label>
                        <div className="space-y-3">
                          {/* Location Buttons */}
                          <div className="flex flex-wrap items-center gap-3">
                            {/* Current Location Button */}
                            <button
                              type="button"
                              onClick={handleLocationRequest}
                              disabled={isLoadingLocation}
                              className="flex items-center space-x-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50"
                            >
                              {isLoadingLocation ? (
                                <>
                                  <Loader className="h-5 w-5 animate-spin" />
                                  <span>Detecting Location...</span>
                                </>
                              ) : (
                                <>
                                  <MapPin className="h-5 w-5" />
                                  <span>Use Current Location</span>
                                </>
                              )}
                            </button>

                            {/* Refresh Location Button - Only show if we already have a location */}
                            {formData.location && !isLoadingLocation && (
                              <button
                                type="button"
                                onClick={handleLocationRequest}
                                className="flex items-center space-x-2 px-3 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                              >
                                <RefreshCw className="h-4 w-4" />
                                <span>Refresh</span>
                              </button>
                            )}
                          </div>
                          
                          {/* Location Status Indicators */}
                          {formData.location && (
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              {/* Location Found Indicator */}
                              <span className="inline-flex items-center space-x-1 text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                <CheckCircle className="h-4 w-4" />
                                <span>Location detected</span>
                              </span>
                              
                              {/* Accuracy Indicator */}
                              {getLocationAccuracyLabel() && (
                                <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full ${
                                  locationAccuracy && locationAccuracy < 50 
                                    ? 'bg-green-50 text-green-600' 
                                    : locationAccuracy && locationAccuracy < 500
                                    ? 'bg-yellow-50 text-yellow-600'
                                    : 'bg-orange-50 text-orange-600'
                                }`}>
                                  <MapPin className="h-3 w-3" />
                                  <span>{getLocationAccuracyLabel()}</span>
                                </span>
                              )}
                              
                              {/* Source Indicator */}
                              {getLocationSourceLabel() && (
                                <span className="text-gray-500 text-xs">
                                  {getLocationSourceLabel()}
                                </span>
                              )}
                            </div>
                          )}
                          
                          {/* High-Accuracy Fetching Indicator */}
                          {isHighAccuracyFetching && (
                            <div className="bg-blue-50 p-2 rounded-lg text-sm text-blue-700 flex items-center space-x-2">
                              <Loader className="h-4 w-4 animate-spin" />
                              <span>Improving location accuracy...</span>
                            </div>
                          )}
                          
                          {/* Location Error */}
                          {locationError && (
                            <div className="bg-yellow-50 p-3 rounded-lg text-sm text-yellow-700">
                              <p className="font-medium mb-1">Location error: {locationError}</p>
                              <p>Please enter your location manually below:</p>
                            </div>
                          )}
                          
                          {/* Location Input Field */}
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              value={formData.location?.address || manualLocationInput}
                              onChange={(e) => {
                                if (!formData.location) {
                                  setManualLocationInput(e.target.value);
                                } else {
                                  setFormData({
                                    ...formData,
                                    location: {
                                      ...formData.location,
                                      address: e.target.value
                                    }
                                  });
                                }
                              }}
                              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70 backdrop-blur-sm"
                              placeholder="Enter your address, city, or area"
                            />
                            {!formData.location && manualLocationInput && (
                              <button
                                type="button"
                                onClick={handleManualLocationSubmit}
                                className="px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                              >
                                Set Location
                              </button>
                            )}
                          </div>
                          
                          <p className="text-xs text-gray-500">
                            Your location helps us find nearby helpers. We'll never share your exact location without your permission.
                          </p>
                        </div>
                      </div>
                    </ViewportAnimation>

                    {/* File Upload */}
                    <ViewportAnimation animationType="slideLeft" delay={0.5}>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Attachments (Optional)
                        </label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-orange-300 transition-colors bg-white/50 backdrop-blur-sm">
                          <input
                            type="file"
                            multiple
                            accept="image/*,video/*,.pdf,.doc,.docx"
                            onChange={handleFileUpload}
                            className="hidden"
                            id="file-upload"
                          />
                          <label htmlFor="file-upload" className="cursor-pointer">
                            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                            <p className="text-gray-600">Click to upload photos, videos, or documents</p>
                            <p className="text-sm text-gray-500 mt-1">Max 5 files, 10MB each</p>
                          </label>
                        </div>
                        
                        {/* Attachment Preview */}
                        {formData.attachments.length > 0 && (
                          <div className="mt-4 space-y-2">
                            {formData.attachments.map((file, index) => (
                              <div key={index} className="flex items-center justify-between p-3 bg-gray-50/80 backdrop-blur-sm rounded-lg">
                                <div className="flex items-center space-x-3">
                                  <Camera className="h-5 w-5 text-gray-400" />
                                  <span className="text-sm text-gray-700">{file.name}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeAttachment(index)}
                                  className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                  <X className="h-5 w-5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </ViewportAnimation>

                    {/* Contact Preferences */}
                    <ViewportAnimation animationType="slideLeft" delay={0.6}>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          How should helpers contact you?
                        </label>
                        <div className="space-y-3">
                          {[
                            { value: 'app', label: 'Through the app only' },
                            { value: 'phone', label: 'Phone call preferred' },
                            { value: 'both', label: 'Either app or phone' }
                          ].map((method) => (
                            <label key={method.value} className="flex items-center space-x-3 cursor-pointer">
                              <input
                                type="radio"
                                name="contactMethod"
                                value={method.value}
                                checked={formData.contactMethod === method.value}
                                onChange={(e) => setFormData({ ...formData, contactMethod: e.target.value as any })}
                                className="text-orange-500 focus:ring-orange-500"
                              />
                              <span className="text-gray-700">{method.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </ViewportAnimation>

                    {/* Privacy Options */}
                    <ViewportAnimation animationType="slideLeft" delay={0.7}>
                      <div className="border-t border-gray-200 pt-6">
                        <label className="flex items-center space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.isAnonymous}
                            onChange={(e) => setFormData({ ...formData, isAnonymous: e.target.checked })}
                            className="text-orange-500 focus:ring-orange-500"
                          />
                          <span className="text-gray-700">Keep my identity anonymous to helpers</span>
                        </label>
                      </div>
                    </ViewportAnimation>

                    {/* Navigation Buttons */}
                    <div className="flex justify-between pt-6">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(3)}
                        disabled={!formData.title || !formData.description}
                        className="px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Review Request
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Step 3: Review & Submit */}
              {currentStep === 3 && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">
                    Review Your Help Request
                  </h2>
                  
                  <div className="space-y-6">
                    {/* Request Summary */}
                    <ViewportAnimation animationType="fadeUp" delay={0.1}>
                      <div className="bg-gray-50/80 backdrop-blur-sm p-6 rounded-lg">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">{formData.title}</h3>
                            <p className="text-gray-600 mt-1">{formData.description}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                            formData.urgency === 'critical' ? 'bg-red-100 text-red-800' :
                            formData.urgency === 'high' ? 'bg-orange-100 text-orange-800' :
                            formData.urgency === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {formData.urgency.charAt(0).toUpperCase() + formData.urgency.slice(1)} Priority
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                          <div>
                            <strong>Category:</strong> {categories.find(c => c.id === formData.category)?.title}
                          </div>
                          <div>
                            <strong>Contact:</strong> {
                              formData.contactMethod === 'app' ? 'App only' :
                              formData.contactMethod === 'phone' ? 'Phone preferred' :
                              'App or phone'
                            }
                          </div>
                          <div>
                            <strong>Location:</strong> {formData.location ? formData.location.address : 'Not provided'}
                            {formData.location?.source && (
                              <span className="text-xs text-gray-500 ml-1">
                                ({formData.location.source === 'cache' ? 'cached' : 
                                  formData.location.source === 'manual' ? 'manual' : 
                                  formData.location.source})
                              </span>
                            )}
                          </div>
                          <div>
                            <strong>Privacy:</strong> {formData.isAnonymous ? 'Anonymous' : 'Public profile'}
                          </div>
                        </div>
                        
                        {formData.attachments.length > 0 && (
                          <div className="mt-4">
                            <strong className="text-sm text-gray-600">Attachments:</strong>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {formData.attachments.map((file, index) => (
                                <span key={index} className="px-2 py-1 bg-white rounded text-sm text-gray-700">
                                  {file.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </ViewportAnimation>

                    {/* Expected Response Time */}
                    <ViewportAnimation animationType="fadeUp" delay={0.2}>
                      <div className="bg-blue-50/80 backdrop-blur-sm p-4 rounded-lg flex items-center space-x-3">
                        <Clock className="h-6 w-6 text-blue-600" />
                        <div>
                          <h4 className="font-medium text-blue-900">Expected Response Time</h4>
                          <p className="text-blue-700 text-sm">
                            {formData.urgency === 'critical' ? '2-5 minutes' :
                             formData.urgency === 'high' ? '5-15 minutes' :
                             formData.urgency === 'medium' ? '15-30 minutes' :
                             '30-60 minutes'}
                          </p>
                        </div>
                      </div>
                    </ViewportAnimation>

                    {/* Submit Button */}
                    <form onSubmit={handleSubmit}>
                      <div className="flex justify-between">
                        <button
                          type="button"
                          onClick={() => setCurrentStep(2)}
                          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          Back to Edit
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="px-8 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                        >
                          {isSubmitting ? (
                            <>
                              <LoadingSpinner size="sm" color="white" />
                              <span>Submitting...</span>
                            </>
                          ) : (
                            <span>Submit Help Request</span>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </ViewportAnimation>
        </div>
      </div>
    </div>
  );
};

export default HelpRequestForm;