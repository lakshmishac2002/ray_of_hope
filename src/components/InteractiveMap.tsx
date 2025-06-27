import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import { Icon, LatLngExpression } from 'leaflet';
import { motion } from 'framer-motion';
import 'leaflet/dist/leaflet.css';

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
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // Enhanced mock data for India
  const mockLocations: MapLocation[] = [
    {
      id: '1',
      position: [19.0760, 72.8777], // Mumbai
      type: 'request',
      urgency: 'high',
      title: 'Medical Emergency in Mumbai',
      description: 'Need immediate medical assistance in Bandra area',
      distance: 0.5
    },
    {
      id: '2',
      position: [28.6139, 77.2090], // Delhi
      type: 'helper',
      title: 'Available Helper in Delhi',
      description: 'Medical professional available in CP area',
      distance: 0.8
    },
    {
      id: '3',
      position: [12.9716, 77.5946], // Bangalore
      type: 'request',
      urgency: 'medium',
      title: 'Community Help in Bangalore',
      description: 'Need help with groceries in Koramangala',
      distance: 1.2
    },
    {
      id: '4',
      position: [13.0827, 80.2707], // Chennai
      type: 'helper',
      title: 'Volunteer Helper in Chennai',
      description: 'Available for community assistance in T.Nagar',
      distance: 0.3
    },
    {
      id: '5',
      position: [22.5726, 88.3639], // Kolkata
      type: 'request',
      urgency: 'critical',
      title: 'Emergency Assistance in Kolkata',
      description: 'Urgent help needed in Park Street area',
      distance: 2.1
    },
    {
      id: '6',
      position: [18.5204, 73.8567], // Pune
      type: 'helper',
      title: 'Medical Helper in Pune',
      description: 'Doctor available for emergency calls',
      distance: 1.5
    },
    {
      id: '7',
      position: [23.0225, 72.5714], // Ahmedabad
      type: 'request',
      urgency: 'high',
      title: 'Disaster Relief in Ahmedabad',
      description: 'Need assistance after heavy rainfall',
      distance: 3.2
    },
    {
      id: '8',
      position: [26.9124, 75.7873], // Jaipur
      type: 'helper',
      title: 'Community Volunteer in Jaipur',
      description: 'Available for elderly care assistance',
      distance: 2.8
    }
  ];

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setLocations(mockLocations);
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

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