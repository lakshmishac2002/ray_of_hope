import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON } from 'react-leaflet';
import { Icon, LatLngExpression } from 'leaflet';
import { motion } from 'framer-motion';
import 'leaflet/dist/leaflet.css';
import { supabase } from '../lib/supabase';
import { AlertTriangle, Stethoscope, Shield, Home, MapPin } from 'lucide-react';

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

interface ServiceData {
  id: string;
  state: string;
  city: string;
  position: LatLngExpression;
  category: string;
  count: number;
  lastUpdated: string;
  trend: 'up' | 'down' | 'stable';
}

interface HelpRequest {
  id: string;
  title: string;
  category: 'emergency' | 'medical' | 'disaster' | 'community';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  location_lat: number | null;
  location_lng: number | null;
  location_address: string | null;
  created_at: string;
  user_profiles?: {
    name: string;
    is_verified: boolean;
  };
  help_responses?: Array<{
    id: string;
  }>;
}

interface IndiaMapProps {
  category: string;
  height?: string;
}

const IndiaMap: React.FC<IndiaMapProps> = ({ category, height = '600px' }) => {
  const [serviceData, setServiceData] = useState<ServiceData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Configuration for different categories
  const categoryConfig = {
    emergency: {
      icon: AlertTriangle,
      title: 'Emergency Services',
      description: 'Immediate assistance and crisis response across India',
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-50',
      textColor: 'text-red-800'
    },
    medical: {
      icon: Stethoscope,
      title: 'Medical Services',
      description: 'Healthcare support and medical emergency response',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-800'
    },
    disaster: {
      icon: Shield,
      title: 'Disaster Response',
      description: 'Natural disaster relief and emergency management',
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-800'
    },
    community: {
      icon: Home,
      title: 'Community Services',
      description: 'Local community support and neighborhood assistance',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      textColor: 'text-green-800'
    }
  };

  // Function to process help requests into map data
  const processHelpRequests = (requests: HelpRequest[]): ServiceData[] => {
    // Group requests by location (city/state)
    const locationGroups: Record<string, HelpRequest[]> = {};
    
    requests.forEach(request => {
      if (!request.location_lat || !request.location_lng) return;
      
      // Extract city and state from location_address
      let city = 'Unknown';
      let state = 'Unknown';
      
      if (request.location_address) {
        const parts = request.location_address.split(',');
        if (parts.length >= 2) {
          city = parts[0].trim();
          state = parts[parts.length - 1].trim();
        } else {
          city = request.location_address.trim();
        }
      }
      
      const locationKey = `${city}, ${state}`;
      if (!locationGroups[locationKey]) {
        locationGroups[locationKey] = [];
      }
      
      locationGroups[locationKey].push(request);
    });
    
    // Convert grouped data to ServiceData format
    return Object.entries(locationGroups).map(([location, requests]) => {
      const [city, state] = location.split(',').map(part => part.trim());
      const firstRequest = requests[0];
      
      // Calculate trend based on recent activity
      const recentRequests = requests.filter(r => 
        new Date(r.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)
      );
      
      let trend: 'up' | 'down' | 'stable' = 'stable';
      if (recentRequests.length > 5) {
        trend = 'up';
      } else if (recentRequests.length < 2) {
        trend = 'down';
      }
      
      // Find the most recent request to show last updated time
      const sortedRequests = [...requests].sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      
      const lastUpdated = sortedRequests[0]?.created_at 
        ? formatTimeAgo(sortedRequests[0].created_at)
        : 'unknown';
      
      return {
        id: city.toLowerCase().replace(/\s+/g, '-'),
        state,
        city,
        position: [firstRequest.location_lat!, firstRequest.location_lng!] as LatLngExpression,
        category: firstRequest.category,
        count: requests.length,
        lastUpdated,
        trend
      };
    });
  };

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes} min ago`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    }
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
  };

  useEffect(() => {
    const fetchHelpRequests = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        let query = supabase
          .from('help_requests')
          .select(`
            id,
            title,
            category,
            urgency,
            status,
            location_lat,
            location_lng,
            location_address,
            created_at,
            user_profiles!help_requests_user_id_fkey (
              name,
              is_verified
            ),
            help_responses (
              id
            )
          `)
          .in('status', ['pending', 'in_progress'])
          .not('location_lat', 'is', null)
          .not('location_lng', 'is', null);
        
        // Apply category filter if not 'all'
        if (category && category !== 'all') {
          query = query.eq('category', category);
        }
        
        const { data, error: queryError } = await query;
        
        if (queryError) {
          console.error('Error fetching help requests:', queryError);
          setError(queryError.message);
          return;
        }
        
        if (!data || data.length === 0) {
          console.log('No help requests found with valid coordinates');
          setServiceData([]);
          return;
        }
        
        console.log('Fetched help requests:', data);
        
        // Process the data into the format needed for the map
        const processedData = processHelpRequests(data as HelpRequest[]);
        setServiceData(processedData);
      } catch (err: any) {
        console.error('Error in fetchHelpRequests:', err);
        setError(err.message || 'An error occurred while fetching data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHelpRequests();
    
    // Set up real-time subscription
    const channel = supabase
      .channel('india_map_changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'help_requests' 
        }, 
        (payload) => {
          console.log('Real-time update received:', payload);
          // Trigger a refresh when data changes
          setRefreshTrigger(prev => prev + 1);
        }
      )
      .subscribe();
    
    // Set up a refresh interval
    const interval = setInterval(() => {
      fetchHelpRequests();
    }, 60000); // Refresh every minute
    
    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [category, refreshTrigger]);

  const getMarkerIcon = (data: ServiceData) => {
    const colors = {
      emergency: '#ef4444',
      medical: '#3b82f6',
      disaster: '#f97316',
      community: '#22c55e'
    };

    const color = colors[data.category as keyof typeof colors] || '#6b7280';
    const size = Math.min(Math.max(data.count / 50, 20), 40);

    return new Icon({
      iconUrl: `data:image/svg+xml;base64,${btoa(`
        <svg width="${size}" height="${size + 10}" viewBox="0 0 ${size} ${size + 10}" xmlns="http://www.w3.org/2000/svg">
          <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 2}" fill="${color}" stroke="white" stroke-width="2"/>
          <text x="${size/2}" y="${size/2 + 4}" text-anchor="middle" fill="white" font-size="${size/3}" font-weight="bold">${data.count > 999 ? '999+' : data.count}</text>
        </svg>
      `)}`,
      iconSize: [size, size + 10],
      iconAnchor: [size/2, size/2 + 5],
      popupAnchor: [0, -(size/2 + 5)],
    });
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '↗️';
      case 'down': return '↘️';
      default: return '➡️';
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up': return 'text-green-600 dark:text-dark-status-success';
      case 'down': return 'text-red-600 dark:text-dark-status-error';
      default: return 'text-gray-600 dark:text-dark-text-secondary';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="relative bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-lg overflow-hidden"
    >
      {/* Map Header */}
      <div className="bg-gradient-to-r from-orange-500 to-yellow-500 text-white p-4">
        <h2 className="text-xl font-bold capitalize">{category} Services Across India</h2>
        <p className="text-orange-100">Real-time data and service distribution</p>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-white/80 dark:bg-dark-bg-primary/80 backdrop-blur-sm z-[1000] flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full"
          />
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="absolute inset-0 bg-white/90 dark:bg-dark-bg-primary/90 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
          <div className="bg-red-50 dark:bg-dark-bg-tertiary border border-red-200 dark:border-dark-status-error/30 rounded-lg p-4 max-w-md text-center">
            <AlertTriangle className="h-8 w-8 text-red-500 dark:text-dark-status-error mx-auto mb-2" />
            <h3 className="text-lg font-semibold text-red-700 dark:text-dark-status-error mb-2">Error Loading Data</h3>
            <p className="text-red-600 dark:text-dark-status-error/80 mb-4">{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-red-600 dark:bg-dark-status-error text-white px-4 py-2 rounded-lg hover:bg-red-700 dark:hover:bg-dark-status-error/80 transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      )}

      {/* No Data Message */}
      {!isLoading && !error && serviceData.length === 0 && (
        <div className="absolute inset-0 bg-white/90 dark:bg-dark-bg-primary/90 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
          <div className="bg-blue-50 dark:bg-dark-bg-tertiary border border-blue-200 dark:border-dark-status-info/30 rounded-lg p-6 max-w-md text-center">
            <MapPin className="h-12 w-12 text-blue-400 dark:text-dark-status-info mx-auto mb-3" />
            <h3 className="text-xl font-semibold text-blue-800 dark:text-dark-status-info mb-2">No Data Available</h3>
            <p className="text-blue-600 dark:text-dark-status-info/80 mb-4">
              There are currently no help requests with location data for the selected category.
            </p>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-blue-500 dark:bg-dark-status-info text-white px-4 py-2 rounded-lg hover:bg-blue-600 dark:hover:bg-dark-status-info/80 transition-colors"
            >
              Refresh Data
            </button>
          </div>
        </div>
      )}

      {/* Map Container */}
      <div style={{ height }}>
        <MapContainer
          center={[20.5937, 78.9629]} // Center of India
          zoom={5}
          style={{ height: '100%', width: '100%' }}
          zoomControl={true}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {serviceData.map((data) => (
            <Marker
              key={data.id}
              position={data.position}
              icon={getMarkerIcon(data)}
              eventHandlers={{
                click: () => setSelectedState(data.state)
              }}
            >
              <Popup>
                <div className="p-3 min-w-[200px]">
                  <h3 className="font-bold text-gray-900 dark:text-dark-text-primary mb-2 text-lg">
                    {data.city}, {data.state}
                  </h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 dark:text-dark-text-secondary">Total Services:</span>
                      <span className="font-bold text-xl text-orange-600 dark:text-dark-interactive-primary">{data.count}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 dark:text-dark-text-secondary">Category:</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                        data.category === 'emergency' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-dark-status-error' :
                        data.category === 'medical' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-dark-status-info' :
                        data.category === 'disaster' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-dark-status-warning' :
                        'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-dark-status-success'
                      }`}>
                        {data.category}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 dark:text-dark-text-secondary">Trend:</span>
                      <span className={`flex items-center space-x-1 ${getTrendColor(data.trend)}`}>
                        <span>{getTrendIcon(data.trend)}</span>
                        <span className="capitalize font-medium">{data.trend}</span>
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-dark-text-muted pt-2 border-t dark:border-dark-border-subtle">
                      Last updated: {data.lastUpdated}
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Statistics Panel */}
      <div className="bg-gray-50 dark:bg-dark-bg-tertiary p-4 border-t dark:border-dark-border-subtle">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600 dark:text-dark-interactive-primary">
              {serviceData.reduce((sum, data) => sum + data.count, 0).toLocaleString()}
            </div>
            <div className="text-sm text-gray-600 dark:text-dark-text-secondary">Total Services</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 dark:text-dark-status-success">
              {serviceData.filter(data => data.trend === 'up').length}
            </div>
            <div className="text-sm text-gray-600 dark:text-dark-text-secondary">Growing Regions</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600 dark:text-dark-status-info">
              {serviceData.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-dark-text-secondary">Active Locations</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600 dark:text-dark-interactive-secondary">24/7</div>
            <div className="text-sm text-gray-600 dark:text-dark-text-secondary">Availability</div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-20 right-4 bg-white/90 dark:bg-dark-bg-secondary/90 backdrop-blur-sm rounded-lg shadow-lg p-3 z-[1000]">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-dark-text-primary mb-2">Service Intensity</h4>
        <div className="space-y-1 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-red-500 rounded-full"></div>
            <span className="dark:text-dark-text-secondary">High Volume (500+)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
            <span className="dark:text-dark-text-secondary">Medium Volume (200-499)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="dark:text-dark-text-secondary">Low Volume (&lt;200)</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default IndiaMap;