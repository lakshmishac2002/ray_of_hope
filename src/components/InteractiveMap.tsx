import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import { Icon, LatLngExpression } from 'leaflet';
import { motion } from 'framer-motion';
import 'leaflet/dist/leaflet.css';
import { supabase } from '../lib/supabase';
import { AlertTriangle, MapPin, Search, Clock, User, Heart, Shield, Home, RefreshCw } from 'lucide-react';

// Fix for default markers in React Leaflet
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (Icon.Default.prototype as any)._getIconUrl;
Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface MapLocation {
  id: string;
  position: LatLngExpression;
  type: 'helper' | 'request';
  urgency?: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  distance: number;
  category?: string;
  address?: string;
  createdAt?: string;
}

interface HelpRequest {
  id: string;
  title: string;
  description: string;
  category: 'emergency' | 'medical' | 'disaster' | 'community';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  location_lat: number | null;
  location_lng: number | null;
  location_address: string | null;
  user_id: string;
  created_at: string;
  user_profiles?: {
    name: string;
    is_verified: boolean;
  };
  help_responses?: Array<{
    id: string;
    helper_id: string;
    user_profiles?: {
      name: string;
      is_verified: boolean;
      location?: string;
    };
  }>;
}

interface InteractiveMapProps {
  height?: string;
  center?: LatLngExpression;
  zoom?: number;
  showSearch?: boolean;
}

const InteractiveMap: React.FC<InteractiveMapProps> = ({
  height = '400px',
  center = [20.5937, 78.9629], // Center of India
  zoom = 5,
  showSearch = true
}) => {
  const [locations, setLocations] = useState<MapLocation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isMapHovered, setIsMapHovered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchHelpRequests = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch help requests with valid location data
        const { data: requestsData, error: requestError } = await supabase
          .from('help_requests')
          .select(`
            id,
            title,
            description,
            category,
            urgency,
            status,
            location_lat,
            location_lng,
            location_address,
            user_id,
            created_at,
            user_profiles!help_requests_user_id_fkey (
              name,
              is_verified
            ),
            help_responses (
              id,
              helper_id,
              user_profiles!help_responses_helper_id_fkey (
                name,
                is_verified,
                location
              )
            )
          `)
          .in('status', ['pending', 'in_progress'])
          .not('location_lat', 'is', null)
          .not('location_lng', 'is', null)
          .order('created_at', { ascending: false });

        if (requestError) {
          throw requestError;
        }

        if (!requestsData || requestsData.length === 0) {
          console.log('No help requests found with valid coordinates');
          setLocations([]);
          setIsLoading(false);
          return;
        }

        console.log('Fetched help requests:', requestsData);

        // Process help requests into map locations
        const mapLocations: MapLocation[] = [];
        
        // Add request locations
        requestsData.forEach(request => {
          if (request.location_lat && request.location_lng) {
            // Calculate a rough distance (would be replaced with actual distance calculation)
            const distance = calculateDistance(request.location_lat, request.location_lng);
            
            mapLocations.push({
              id: `request-${request.id}`,
              position: [request.location_lat, request.location_lng] as LatLngExpression,
              type: 'request',
              urgency: request.urgency,
              title: request.title,
              description: request.description,
              distance,
              category: request.category,
              address: request.location_address || undefined,
              createdAt: request.created_at
            });
          }
        });
        
        // Add helper locations (from help responses)
        const helpersAdded = new Set<string>();
        
        requestsData.forEach(request => {
          if (request.help_responses) {
            request.help_responses.forEach(response => {
              if (response.user_profiles && !helpersAdded.has(response.helper_id)) {
                // Only add each helper once
                helpersAdded.add(response.helper_id);
                
                // Try to get helper location from their profile
                if (response.user_profiles.location) {
                  // For a real app, you'd use geocoding to get coordinates from the location string
                  // Here we'll generate a position near the request for demo purposes
                  const helperPosition = generateNearbyPosition(request.location_lat!, request.location_lng!);
                  const distance = calculateDistance(helperPosition[0], helperPosition[1]);
                  
                  mapLocations.push({
                    id: `helper-${response.helper_id}`,
                    position: helperPosition,
                    type: 'helper',
                    title: `Helper: ${response.user_profiles.name}`,
                    description: `${response.user_profiles.is_verified ? 'Verified' : 'Unverified'} helper available to assist`,
                    distance,
                    address: response.user_profiles.location
                  });
                }
              }
            });
          }
        });

        setLocations(mapLocations);
      } catch (err: any) {
        console.error('Error fetching map data:', err);
        setError(err.message || 'Failed to load map data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHelpRequests();
    
    // Set up refresh interval
    const interval = setInterval(() => {
      fetchHelpRequests();
    }, 60000); // Refresh every minute
    
    return () => clearInterval(interval);
  }, []);

  // Generate a position near a given point (for helper locations)
  const generateNearbyPosition = (lat: number, lng: number): LatLngExpression => {
    // Add a small random offset (roughly within 1-3km)
    const latOffset = (Math.random() - 0.5) * 0.03;
    const lngOffset = (Math.random() - 0.5) * 0.03;
    
    return [lat + latOffset, lng + lngOffset];
  };

  // Calculate a distance based on coordinates
  const calculateDistance = (lat: number, lng: number): number => {
    // For demo purposes, calculate a realistic distance
    // In a real app, you'd calculate distance from user's current location
    const userLat = 19.0760; // Mumbai coordinates as example
    const userLng = 72.8777;
    
    // Haversine formula for calculating distance
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat - userLat) * Math.PI / 180;
    const dLng = (lng - userLng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(userLat * Math.PI / 180) * Math.cos(lat * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    // Round to 1 decimal place
    return Math.round(distance * 10) / 10;
  };

  // Format time ago
  const formatTimeAgo = (dateString: string): string => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} min ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
  };

  // Disable page scrolling when map is hovered
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (isMapHovered) {
        e.preventDefault();
      }
    };

    if (isMapHovered) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('wheel', handleWheel, { passive: false });
    } else {
      document.body.style.overflow = 'unset';
      document.removeEventListener('wheel', handleWheel);
    }

    return () => {
      document.body.style.overflow = 'unset';
      document.removeEventListener('wheel', handleWheel);
    };
  }, [isMapHovered]);

  const getMarkerIcon = (location: MapLocation) => {
    const color = location.type === 'helper' ? '#22c55e' : 
                  location.urgency === 'critical' ? '#ef4444' :
                  location.urgency === 'high' ? '#f97316' :
                  location.urgency === 'medium' ? '#eab308' : '#6b7280';

    return new Icon({
      iconUrl: `data:image/svg+xml;base64,${btoa(`
        <svg width="30" height="45" viewBox="0 0 30 45" xmlns="http://www.w3.org/2000/svg">
          <path d="M15 0C6.7 0 0 6.7 0 15C0 26.25 15 45 15 45S30 26.25 30 15C30 6.7 23.3 0 15 0Z" fill="${color}" stroke="white" stroke-width="2"/>
          <circle cx="15" cy="15" r="8" fill="white"/>
          <circle cx="15" cy="15" r="5" fill="${color}"/>
        </svg>
      `)}`,
      iconSize: [30, 45],
      iconAnchor: [15, 45],
      popupAnchor: [0, -45],
    });
  };

  const getCircleColor = (urgency?: string) => {
    switch (urgency) {
      case 'critical': return '#ef4444';
      case 'high': return '#f97316';
      case 'medium': return '#eab308';
      case 'low': return '#6b7280';
      default: return '#22c55e';
    }
  };

  const getCategoryBadge = (category?: string) => {
    switch (category) {
      case 'emergency': return 'bg-red-100 text-red-800';
      case 'medical': return 'bg-blue-100 text-blue-800';
      case 'disaster': return 'bg-orange-100 text-orange-800';
      case 'community': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case 'emergency': return <AlertTriangle className="h-4 w-4" />;
      case 'medical': return <Heart className="h-4 w-4" />;
      case 'disaster': return <Shield className="h-4 w-4" />;
      case 'community': return <Home className="h-4 w-4" />;
      default: return <MapPin className="h-4 w-4" />;
    }
  };

  const filteredLocations = locations.filter(location =>
    location.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleRefresh = () => {
    setIsLoading(true);
    setError(null);
    
    // Fetch data again
    const fetchHelpRequests = async () => {
      try {
        // Fetch help requests with valid location data
        const { data: requestsData, error: requestError } = await supabase
          .from('help_requests')
          .select(`
            id,
            title,
            description,
            category,
            urgency,
            status,
            location_lat,
            location_lng,
            location_address,
            user_id,
            created_at,
            user_profiles!help_requests_user_id_fkey (
              name,
              is_verified
            ),
            help_responses (
              id,
              helper_id,
              user_profiles!help_responses_helper_id_fkey (
                name,
                is_verified,
                location
              )
            )
          `)
          .in('status', ['pending', 'in_progress'])
          .not('location_lat', 'is', null)
          .not('location_lng', 'is', null)
          .order('created_at', { ascending: false });

        if (requestError) {
          throw requestError;
        }

        if (!requestsData || requestsData.length === 0) {
          console.log('No help requests found with valid coordinates');
          setLocations([]);
          setIsLoading(false);
          return;
        }

        console.log('Fetched help requests:', requestsData);

        // Process help requests into map locations
        const mapLocations: MapLocation[] = [];
        
        // Add request locations
        requestsData.forEach(request => {
          if (request.location_lat && request.location_lng) {
            // Calculate a rough distance (would be replaced with actual distance calculation)
            const distance = calculateDistance(request.location_lat, request.location_lng);
            
            mapLocations.push({
              id: `request-${request.id}`,
              position: [request.location_lat, request.location_lng] as LatLngExpression,
              type: 'request',
              urgency: request.urgency,
              title: request.title,
              description: request.description,
              distance,
              category: request.category,
              address: request.location_address || undefined,
              createdAt: request.created_at
            });
          }
        });
        
        // Add helper locations (from help responses)
        const helpersAdded = new Set<string>();
        
        requestsData.forEach(request => {
          if (request.help_responses) {
            request.help_responses.forEach(response => {
              if (response.user_profiles && !helpersAdded.has(response.helper_id)) {
                // Only add each helper once
                helpersAdded.add(response.helper_id);
                
                // Try to get helper location from their profile
                if (response.user_profiles.location) {
                  // For a real app, you'd use geocoding to get coordinates from the location string
                  // Here we'll generate a position near the request for demo purposes
                  const helperPosition = generateNearbyPosition(request.location_lat!, request.location_lng!);
                  const distance = calculateDistance(helperPosition[0], helperPosition[1]);
                  
                  mapLocations.push({
                    id: `helper-${response.helper_id}`,
                    position: helperPosition,
                    type: 'helper',
                    title: `Helper: ${response.user_profiles.name}`,
                    description: `${response.user_profiles.is_verified ? 'Verified' : 'Unverified'} helper available to assist`,
                    distance,
                    address: response.user_profiles.location
                  });
                }
              }
            });
          }
        });

        setLocations(mapLocations);
      } catch (err: any) {
        console.error('Error fetching map data:', err);
        setError(err.message || 'Failed to load map data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHelpRequests();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="relative bg-white rounded-2xl shadow-lg overflow-hidden"
      ref={mapContainerRef}
      onMouseEnter={() => setIsMapHovered(true)}
      onMouseLeave={() => setIsMapHovered(false)}
    >
      {/* Search Bar */}
      {showSearch && (
        <div className="absolute top-4 left-4 right-4 z-[1000]">
          <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search locations, categories, or descriptions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-[1000] flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full"
          />
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-w-md text-center">
            <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <h3 className="text-lg font-semibold text-red-700 mb-2">Error Loading Data</h3>
            <p className="text-red-600 mb-4">{error}</p>
            <button 
              onClick={handleRefresh} 
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              Refresh Data
            </button>
          </div>
        </div>
      )}

      {/* No Data Message */}
      {!isLoading && !error && filteredLocations.length === 0 && (
        <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-md text-center">
            <MapPin className="h-12 w-12 text-blue-400 mx-auto mb-3" />
            <h3 className="text-xl font-semibold text-blue-800 mb-2">No Data Available</h3>
            <p className="text-blue-600 mb-4">
              {searchQuery 
                ? 'No results match your search. Try different keywords.'
                : 'There are currently no help requests with location data.'}
            </p>
            <button 
              onClick={() => {
                setSearchQuery('');
                handleRefresh();
              }} 
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              {searchQuery ? 'Clear Search' : 'Refresh Data'}
            </button>
          </div>
        </div>
      )}

      {/* Map Container with Scroll Lock */}
      <div 
        style={{ height, width: '100%' }}
        className={`${isMapHovered ? 'cursor-grab' : ''}`}
      >
        <MapContainer
          center={center}
          zoom={zoom}
          style={{ height: '100%', width: '100%' }}
          zoomControl={true}
          scrollWheelZoom={isMapHovered}
          dragging={true}
          touchZoom={true}
          doubleClickZoom={true}
          boxZoom={true}
          keyboard={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {filteredLocations.map((location) => (
            <React.Fragment key={location.id}>
              {/* Enhanced Marker */}
              <Marker
                position={location.position}
                icon={getMarkerIcon(location)}
              >
                <Popup>
                  <div className="p-3 min-w-[250px]">
                    <h3 className="font-semibold text-gray-900 mb-2 text-lg">
                      {location.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-3">
                      {location.description}
                    </p>
                    <div className="space-y-2 text-sm">
                      {location.address && (
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4 text-gray-500" />
                          <span className="text-gray-700">{location.address}</span>
                        </div>
                      )}
                      {location.createdAt && (
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-gray-500" />
                          <span className="text-gray-700">{formatTimeAgo(location.createdAt)}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        location.type === 'helper' 
                          ? 'bg-green-100 text-green-800'
                          : location.category
                          ? getCategoryBadge(location.category)
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {location.type === 'helper' 
                          ? 'Helper Available' 
                          : location.category 
                            ? location.category.charAt(0).toUpperCase() + location.category.slice(1) 
                            : 'Unknown'}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        location.type === 'helper' 
                          ? 'bg-green-100 text-green-800'
                          : location.urgency === 'critical'
                          ? 'bg-red-100 text-red-800'
                          : location.urgency === 'high'
                          ? 'bg-orange-100 text-orange-800'
                          : location.urgency === 'medium'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {location.type === 'helper' ? 'Available' : location.urgency}
                      </span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <div className="flex justify-between items-center">
                        <span className="text-orange-600 font-medium">
                          {location.distance} km away
                        </span>
                        <button className="bg-orange-500 hover:bg-orange-600 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors">
                          {location.type === 'helper' ? 'Contact Helper' : 'Offer Help'}
                        </button>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>

              {/* Coverage Circle for urgent requests */}
              {location.type === 'request' && (location.urgency === 'critical' || location.urgency === 'high') && (
                <Circle
                  center={location.position}
                  radius={location.urgency === 'critical' ? 2000 : 1000}
                  pathOptions={{
                    color: getCircleColor(location.urgency),
                    fillColor: getCircleColor(location.urgency),
                    fillOpacity: 0.1,
                    weight: 2,
                  }}
                />
              )}
            </React.Fragment>
          ))}
        </MapContainer>
      </div>

      {/* Enhanced Map Legend */}
      <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-4 z-[1000] max-w-xs">
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Live Activity Map</h4>
        <div className="space-y-2 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>Available Helpers ({filteredLocations.filter(l => l.type === 'helper').length})</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span>Critical Requests ({filteredLocations.filter(l => l.urgency === 'critical').length})</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
            <span>High Priority ({filteredLocations.filter(l => l.urgency === 'high').length})</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span>Medium Priority ({filteredLocations.filter(l => l.urgency === 'medium').length})</span>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-200 text-xs text-gray-600">
          <p>🇮🇳 Covering all major Indian cities</p>
          <p className="mt-1">Last updated: {new Date().toLocaleTimeString()}</p>
        </div>
      </div>

      {/* Refresh Button */}
      <div className="absolute top-4 right-4 z-[1000]">
        <button
          onClick={handleRefresh}
          className="bg-white p-2 rounded-full shadow-md hover:bg-gray-100 transition-colors"
          title="Refresh map data"
        >
          <RefreshCw className={`h-5 w-5 text-gray-600 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Scroll Lock Indicator */}
      {isMapHovered && (
        <div className="absolute top-14 right-4 bg-orange-500 text-white px-3 py-1 rounded-lg text-sm font-medium z-[1000]">
          Map Active - Scroll Locked
        </div>
      )}
    </motion.div>
  );
};

export default InteractiveMap;