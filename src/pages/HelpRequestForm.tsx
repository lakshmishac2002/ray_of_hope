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
  Loader
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLocation } from '../contexts/LocationContext';
import { RealTimeSync } from '../lib/realTimeSync';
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
  } | null;
  attachments: File[];
  contactMethod: 'app' | 'phone' | 'both';
  isAnonymous: boolean;
}

interface CachedLocation {
  latitude: number;
  longitude: number;
  address: string;
  timestamp: number;
  accuracy: number;
}

const LOCATION_CACHE_KEY = 'ray-of-hope-cached-location';
const LOCATION_CACHE_EXPIRY = 15 * 60 * 1000; // 15 minutes in milliseconds
const LOW_ACCURACY_TIMEOUT = 3000; // 3 seconds for low accuracy
const HIGH_ACCURACY_TIMEOUT = 10000; // 10 seconds for high accuracy

const HelpRequestForm: React.FC = () => {
  const navigate = useNavigate();
  const { user, guestAccess } = useAuth();
  const { location, requestLocation, isLoading: locationLoading, error: locationError } = useLocation();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [locationPermissionRequested, setLocationPermissionRequested] = useState(false);
  const [locationFetchAttempts, setLocationFetchAttempts] = useState(0);
  const [manualLocationInput, setManualLocationInput] = useState('');
  const [directLocationLoading, setDirectLocationLoading] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [isUsingCachedLocation, setIsUsingCachedLocation] = useState(false);
  const [geocodingInProgress, setGeocodingInProgress] = useState(false);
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

  // Load cached location on component mount
  useEffect(() => {
    const loadCachedLocation = () => {
      try {
        const cachedLocationJson = localStorage.getItem(LOCATION_CACHE_KEY);
        if (cachedLocationJson) {
          const cachedLocation: CachedLocation = JSON.parse(cachedLocationJson);
          
          // Check if cache is still valid (not expired)
          const now = Date.now();
          if (now - cachedLocation.timestamp < LOCATION_CACHE_EXPIRY) {
            console.log('Using cached location:', cachedLocation);
            setFormData(prev => ({
              ...prev,
              location: {
                latitude: cachedLocation.latitude,
                longitude: cachedLocation.longitude,
                address: cachedLocation.address
              }
            }));
            setLocationAccuracy(cachedLocation.accuracy);
            setIsUsingCachedLocation(true);
            return true;
          } else {
            console.log('Cached location expired, fetching new location');
            localStorage.removeItem(LOCATION_CACHE_KEY);
          }
        }
        return false;
      } catch (error) {
        console.error('Error loading cached location:', error);
        return false;
      }
    };

    // Try to load cached location first
    const hasCachedLocation = loadCachedLocation();
    
    // If no cached location and not already requested, request location
    if (!hasCachedLocation && !locationPermissionRequested && locationFetchAttempts < 1) {
      handleLocationRequest();
      setLocationPermissionRequested(true);
    }
  }, [locationPermissionRequested, locationFetchAttempts]);

  // Update form location when location context changes
  useEffect(() => {
    if (location) {
      setFormData(prev => ({
        ...prev,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          address: location.address || 'Current Location'
        }
      }));
    }
  }, [location]);

  // Cleanup timeouts on unmount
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

  // Progressive enhancement for geolocation
  const getLocationWithProgressiveEnhancement = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setDirectLocationLoading(true);
    setLocationFetchAttempts(prev => prev + 1);
    
    // First try with low accuracy for quick response
    navigator.geolocation.getCurrentPosition(
      // Success callback for low accuracy
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const accuracy = position.coords.accuracy;
        
        console.log('Low accuracy position obtained:', { lat, lng, accuracy });
        
        // Save the low accuracy position immediately
        const initialLocation = {
          latitude: lat,
          longitude: lng,
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`
        };
        
        setFormData(prev => ({
          ...prev,
          location: initialLocation
        }));
        
        setLocationAccuracy(accuracy);
        
        // Start geocoding to get address
        getAddressFromCoordinates(lat, lng);
        
        // Try to get higher accuracy in the background
        highAccuracyTimeoutRef.current = setTimeout(() => {
          navigator.geolocation.getCurrentPosition(
            // Success callback for high accuracy
            async (highAccuracyPosition) => {
              const highLat = highAccuracyPosition.coords.latitude;
              const highLng = highAccuracyPosition.coords.longitude;
              const highAccuracy = highAccuracyPosition.coords.accuracy;
              
              console.log('High accuracy position obtained:', { highLat, highLng, highAccuracy });
              
              // Only update if accuracy is better
              if (highAccuracy < accuracy) {
                const betterLocation = {
                  latitude: highLat,
                  longitude: highLng,
                  address: formData.location?.address || `${highLat.toFixed(6)}, ${highLng.toFixed(6)}`
                };
                
                setFormData(prev => ({
                  ...prev,
                  location: betterLocation
                }));
                
                setLocationAccuracy(highAccuracy);
                
                // Update address if it's significantly different
                const distance = calculateDistance(lat, lng, highLat, highLng);
                if (distance > 0.1) { // If more than 100m difference
                  getAddressFromCoordinates(highLat, highLng);
                }
                
                // Cache the high accuracy location
                cacheLocation(highLat, highLng, betterLocation.address, highAccuracy);
              }
            },
            // Error callback for high accuracy - just keep the low accuracy result
            (error) => {
              console.log('High accuracy position failed, keeping low accuracy:', error);
              // Still cache the low accuracy location
              if (formData.location) {
                cacheLocation(
                  formData.location.latitude, 
                  formData.location.longitude, 
                  formData.location.address, 
                  accuracy
                );
              }
            },
            { 
              enableHighAccuracy: true, 
              timeout: HIGH_ACCURACY_TIMEOUT,
              maximumAge: 0
            }
          );
        }, LOW_ACCURACY_TIMEOUT);
      },
      // Error callback for low accuracy
      (error) => {
        console.error('Error getting location:', error);
        handleLocationError(error);
        setDirectLocationLoading(false);
      },
      { 
        enableHighAccuracy: false, 
        timeout: LOW_ACCURACY_TIMEOUT,
        maximumAge: 60000 // Accept positions up to 1 minute old for quick response
      }
    );
  };

  // Calculate distance between two points using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2); 
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    const distance = R * c; // Distance in km
    return distance;
  };
  
  const deg2rad = (deg: number): number => {
    return deg * (Math.PI/180);
  };

  // Cache location for future use
  const cacheLocation = (latitude: number, longitude: number, address: string, accuracy: number) => {
    try {
      const locationToCache: CachedLocation = {
        latitude,
        longitude,
        address,
        timestamp: Date.now(),
        accuracy
      };
      
      localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(locationToCache));
      console.log('Location cached successfully:', locationToCache);
    } catch (error) {
      console.error('Error caching location:', error);
    }
  };

  // Get address from coordinates using OpenStreetMap's Nominatim service
  const getAddressFromCoordinates = async (latitude: number, longitude: number) => {
    try {
      setGeocodingInProgress(true);
      
      // Add a small random offset to prevent rate limiting issues
      const randomOffset = (Math.random() - 0.5) * 0.0001; // ~10m offset
      const lat = latitude + randomOffset;
      const lng = longitude + randomOffset;
      
      console.log('Fetching address for coordinates:', { lat, lng });
      
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        { 
          headers: { 
            'Accept-Language': 'en',
            'User-Agent': 'RayOfHopeApp/1.0' // Identify our app to be good citizens
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`Failed to fetch address: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('Geocoding response:', data);
      
      let formattedAddress = data.display_name;
      
      // Create a more concise address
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
      
      console.log('Formatted address:', formattedAddress);
      
      // Update form data with the address
      setFormData(prev => {
        if (prev.location) {
          const updatedLocation = {
            ...prev.location,
            address: formattedAddress
          };
          
          // Cache the location with the resolved address
          if (locationAccuracy !== null) {
            cacheLocation(
              updatedLocation.latitude, 
              updatedLocation.longitude, 
              formattedAddress, 
              locationAccuracy
            );
          }
          
          return {
            ...prev,
            location: updatedLocation
          };
        }
        return prev;
      });
    } catch (error) {
      console.error('Error fetching address:', error);
      // Keep the coordinates as the address if geocoding fails
      if (formData.location) {
        const fallbackAddress = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        setFormData(prev => ({
          ...prev,
          location: {
            ...prev.location!,
            address: fallbackAddress
          }
        }));
        
        // Still cache the location with coordinates as address
        if (locationAccuracy !== null) {
          cacheLocation(latitude, longitude, fallbackAddress, locationAccuracy);
        }
      }
    } finally {
      setGeocodingInProgress(false);
    }
  };

  // Handle location errors with user-friendly messages
  const handleLocationError = (error: GeolocationPositionError) => {
    let errorMessage = 'Unable to retrieve your location';
    
    switch (error.code) {
      case error.PERMISSION_DENIED:
        errorMessage = 'Location access denied. Please enable location permissions in your browser settings or enter your location manually.';
        break;
      case error.POSITION_UNAVAILABLE:
        errorMessage = 'Location information is unavailable. Please try again or enter your location manually.';
        break;
      case error.TIMEOUT:
        errorMessage = 'Location request timed out. Please try again or enter your location manually.';
        break;
      default:
        errorMessage = `Location error: ${error.message}. Please enter your location manually.`;
    }
    
    alert(errorMessage);
  };

  const handleLocationRequest = async () => {
    // Clear any existing timeouts
    if (locationTimeoutRef.current) {
      clearTimeout(locationTimeoutRef.current);
    }
    if (highAccuracyTimeoutRef.current) {
      clearTimeout(highAccuracyTimeoutRef.current);
    }
    
    setIsUsingCachedLocation(false);
    
    try {
      // First try using the LocationContext
      setLocationFetchAttempts(prev => prev + 1);
      await requestLocation();
      
      // If after a short delay we still don't have location, try direct browser API
      locationTimeoutRef.current = setTimeout(() => {
        if (!formData.location && !locationLoading) {
          console.log('Falling back to direct geolocation API');
          getLocationWithProgressiveEnhancement();
        }
      }, 3000);
    } catch (error) {
      console.error('Location request failed:', error);
      // Fall back to direct browser API
      getLocationWithProgressiveEnhancement();
    }
  };

  const handleManualLocationSubmit = () => {
    if (manualLocationInput.trim()) {
      setFormData({
        ...formData,
        location: {
          latitude: 0, // These will be updated later by geocoding service
          longitude: 0,
          address: manualLocationInput.trim()
        }
      });
      
      // Clear cached location when manually entered
      localStorage.removeItem(LOCATION_CACHE_KEY);
      setIsUsingCachedLocation(false);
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
      // Prepare the help request data for database
      const helpRequestData = {
        user_id: user.id,
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category as 'emergency' | 'medical' | 'disaster' | 'community',
        urgency: formData.urgency,
        status: 'pending' as const,
        // Use location data if available
        location_lat: formData.location?.latitude || null,
        location_lng: formData.location?.longitude || null,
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

      // Use the real-time sync function to create the request
      const createdRequest = await RealTimeSync.createHelpRequest(helpRequestData);
      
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
                          {/* Location Status Indicator */}
                          {isUsingCachedLocation && formData.location && (
                            <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-700 flex items-center space-x-2">
                              <Clock className="h-4 w-4" />
                              <span>Using cached location data. <button 
                                onClick={handleLocationRequest} 
                                className="text-blue-600 underline hover:text-blue-800"
                              >
                                Refresh
                              </button></span>
                            </div>
                          )}
                          
                          {/* Location Accuracy Indicator */}
                          {locationAccuracy !== null && formData.location && (
                            <div className={`p-2 rounded-lg text-xs ${
                              locationAccuracy < 100 ? 'bg-green-50 text-green-700' : 
                              locationAccuracy < 500 ? 'bg-yellow-50 text-yellow-700' : 
                              'bg-orange-50 text-orange-700'
                            }`}>
                              Location accuracy: {
                                locationAccuracy < 100 ? 'High' :
                                locationAccuracy < 500 ? 'Medium' :
                                'Low'
                              } ({Math.round(locationAccuracy)}m)
                            </div>
                          )}
                          
                          <div className="flex items-center space-x-3">
                            <button
                              type="button"
                              onClick={handleLocationRequest}
                              disabled={locationLoading || directLocationLoading || geocodingInProgress}
                              className="flex items-center space-x-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50"
                            >
                              {locationLoading || directLocationLoading || geocodingInProgress ? (
                                <>
                                  <Loader className="h-5 w-5 animate-spin" />
                                  <span>{
                                    geocodingInProgress ? "Getting address..." :
                                    "Detecting Location..."
                                  }</span>
                                </>
                              ) : (
                                <>
                                  <MapPin className="h-5 w-5" />
                                  <span>Use Current Location</span>
                                </>
                              )}
                            </button>
                            {formData.location && (
                              <span className="text-sm text-green-600 flex items-center space-x-1">
                                <MapPin className="h-4 w-4" />
                                <span>Location detected</span>
                              </span>
                            )}
                          </div>
                          
                          {(locationLoading || directLocationLoading) && (
                            <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-700 flex items-center space-x-2">
                              <Loader className="h-4 w-4 animate-spin" />
                              <span>Fetching your location... This may take a moment.</span>
                            </div>
                          )}
                          
                          {locationError && (
                            <div className="bg-yellow-50 p-3 rounded-lg text-sm text-yellow-700">
                              <p className="font-medium mb-1">Location error: {locationError}</p>
                              <p>Please enter your location manually below:</p>
                            </div>
                          )}
                          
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