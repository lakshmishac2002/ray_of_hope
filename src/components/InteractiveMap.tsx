import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import { Icon, LatLngExpression } from 'leaflet';
import { motion } from 'framer-motion';
import 'leaflet/dist/leaflet.css';
import { supabase } from '../lib/supabase';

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
        const { data, error: requestError } = await supabase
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
              helper_id
            )
          `)
          .in('status', ['pending', 'in_progress'])
          .not('location_lat', 'is', null)
          .not('location_lng', 'is', null)
          .order('created_at', { ascending: false });

        if (requestError) {
          throw requestError;
        }

        // Fetch helper profiles (users who have offered help)
        const { data: helperData, error: helperError } = await supabase
          .from('help_responses')
          .select(`
            id,
            helper_id,
            status,
            user_profiles!help_responses_helper_id_fkey (
              id,
              name,
              location,
              is_verified
            )
          `)
          .eq('status', 'pending')
          .limit(20);

        if (helperError) {
          console.warn('Error fetching helpers:', helperError);
          // Continue with request data even if helper data fails
        }

        // Process help requests into map locations
        const requestLocations: MapLocation[] = (data || [])
          .filter(req => req.location_lat && req.location_lng)
          .map(req => {
            // Calculate a rough distance (would be replaced with actual distance calculation)
            const distance = calculateRandomDistance();
            
            return {
              id: req.id,
              position: [req.location_lat!, req.location_lng!] as LatLngExpression,
              type: 'request',
              urgency: req.urgency,
              title: req.title,
              description: req.description,
              distance
            };
          });

        // Process helpers into map locations
        const helperLocations: MapLocation[] = [];
        if (helperData) {
          // Group helpers by user to avoid duplicates
          const uniqueHelpers = new Map();
          
          helperData.forEach(response => {
            if (response.user_profiles && !uniqueHelpers.has(response.helper_id)) {
              uniqueHelpers.set(response.helper_id, response);
            }
          });
          
          // Convert to locations
          uniqueHelpers.forEach(helper => {
            // Skip helpers without location info
            if (!helper.user_profiles.location) return;
            
            // For demo purposes, generate random coordinates near major cities
            // In a real app, you'd use geocoding to get coordinates from the location string
            const position = generateRandomPosition();
            const distance = calculateRandomDistance();
            
            helperLocations.push({
              id: `helper-${helper.helper_id}`,
              position,
              type: 'helper',
              title: `Available Helper: ${helper.user_profiles.name}`,
              description: `${helper.user_profiles.is_verified ? 'Verified' : 'Unverified'} helper available to assist`,
              distance
            });
          });
        }

        // Combine both types of locations
        setLocations([...requestLocations, ...helperLocations]);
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

  // Generate a random position near a major Indian city
  const generateRandomPosition = (): LatLngExpression => {
    const majorCities = [
      [19.0760, 72.8777], // Mumbai
      [28.6139, 77.2090], // Delhi
      [12.9716, 77.5946], // Bangalore
      [13.0827, 80.2707], // Chennai
      [22.5726, 88.3639], // Kolkata
      [17.3850, 78.4867], // Hyderabad
      [23.0225, 72.5714], // Ahmedabad
      [26.9124, 75.7873]  // Jaipur
    ];
    
    const randomCity = majorCities[Math.floor(Math.random() * majorCities.length)];
    // Add small random offset to avoid exact overlaps
    const lat = randomCity[0] + (Math.random() - 0.5) * 0.1;
    const lng = randomCity[1] + (Math.random() - 0.5) * 0.1;
    
    return [lat, lng];
  };

  // Calculate a random distance for demo purposes
  const calculateRandomDistance = (): number => {
    return Math.round((Math.random() * 5 + 0.1) * 10) / 10; // 0.1 to 5.0 km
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

  const filteredLocations = locations.filter(location =>
    location.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            <input
              type="text"
              placeholder="Search locations across India..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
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
              onClick={() => window.location.reload()} 
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              Refresh Page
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
                window.location.reload();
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
        style={{ height }}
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
                    <div className="flex items-center justify-between text-sm">
                      <span className={`px-3 py-1 rounded-full font-medium ${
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
                        {location.type === 'helper' ? 'Helper Available' : location.urgency}
                      </span>
                      <span className="text-gray-500 font-medium">
                        {location.distance} km away
                      </span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <button className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 px-4 rounded-lg font-medium transition-colors">
                        {location.type === 'helper' ? 'Contact Helper' : 'Offer Help'}
                      </button>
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

      {/* Scroll Lock Indicator */}
      {isMapHovered && (
        <div className="absolute top-4 right-4 bg-orange-500 text-white px-3 py-1 rounded-lg text-sm font-medium z-[1000]">
          Map Active - Scroll Locked
        </div>
      )}
    </motion.div>
  );
};

export default InteractiveMap;