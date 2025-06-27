import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON } from 'react-leaflet';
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

interface IndiaMapProps {
  category: string;
  height?: string;
}

const IndiaMap: React.FC<IndiaMapProps> = ({ category, height = '600px' }) => {
  const [serviceData, setServiceData] = useState<ServiceData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<string | null>(null);

  // Mock data for different categories across Indian states
  const mockData: Record<string, ServiceData[]> = {
    emergency: [
      {
        id: '1',
        state: 'Maharashtra',
        city: 'Mumbai',
        position: [19.0760, 72.8777],
        category: 'emergency',
        count: 1247,
        lastUpdated: '2 hours ago',
        trend: 'up'
      },
      {
        id: '2',
        state: 'Delhi',
        city: 'New Delhi',
        position: [28.6139, 77.2090],
        category: 'emergency',
        count: 892,
        lastUpdated: '1 hour ago',
        trend: 'stable'
      },
      {
        id: '3',
        state: 'Karnataka',
        city: 'Bangalore',
        position: [12.9716, 77.5946],
        category: 'emergency',
        count: 634,
        lastUpdated: '3 hours ago',
        trend: 'down'
      },
      {
        id: '4',
        state: 'Tamil Nadu',
        city: 'Chennai',
        position: [13.0827, 80.2707],
        category: 'emergency',
        count: 567,
        lastUpdated: '1 hour ago',
        trend: 'up'
      },
      {
        id: '5',
        state: 'West Bengal',
        city: 'Kolkata',
        position: [22.5726, 88.3639],
        category: 'emergency',
        count: 423,
        lastUpdated: '4 hours ago',
        trend: 'stable'
      }
    ],
    medical: [
      {
        id: '6',
        state: 'Maharashtra',
        city: 'Pune',
        position: [18.5204, 73.8567],
        category: 'medical',
        count: 789,
        lastUpdated: '30 minutes ago',
        trend: 'up'
      },
      {
        id: '7',
        state: 'Gujarat',
        city: 'Ahmedabad',
        position: [23.0225, 72.5714],
        category: 'medical',
        count: 456,
        lastUpdated: '2 hours ago',
        trend: 'stable'
      },
      {
        id: '8',
        state: 'Rajasthan',
        city: 'Jaipur',
        position: [26.9124, 75.7873],
        category: 'medical',
        count: 334,
        lastUpdated: '1 hour ago',
        trend: 'up'
      },
      {
        id: '9',
        state: 'Uttar Pradesh',
        city: 'Lucknow',
        position: [26.8467, 80.9462],
        category: 'medical',
        count: 612,
        lastUpdated: '45 minutes ago',
        trend: 'down'
      }
    ],
    disaster: [
      {
        id: '10',
        state: 'Kerala',
        city: 'Kochi',
        position: [9.9312, 76.2673],
        category: 'disaster',
        count: 234,
        lastUpdated: '6 hours ago',
        trend: 'stable'
      },
      {
        id: '11',
        state: 'Odisha',
        city: 'Bhubaneswar',
        position: [20.2961, 85.8245],
        category: 'disaster',
        count: 178,
        lastUpdated: '3 hours ago',
        trend: 'up'
      },
      {
        id: '12',
        state: 'Assam',
        city: 'Guwahati',
        position: [26.1445, 91.7362],
        category: 'disaster',
        count: 145,
        lastUpdated: '5 hours ago',
        trend: 'down'
      }
    ],
    community: [
      {
        id: '13',
        state: 'Punjab',
        city: 'Chandigarh',
        position: [30.7333, 76.7794],
        category: 'community',
        count: 567,
        lastUpdated: '2 hours ago',
        trend: 'up'
      },
      {
        id: '14',
        state: 'Haryana',
        city: 'Gurugram',
        position: [28.4595, 77.0266],
        category: 'community',
        count: 445,
        lastUpdated: '1 hour ago',
        trend: 'stable'
      },
      {
        id: '15',
        state: 'Madhya Pradesh',
        city: 'Bhopal',
        position: [23.2599, 77.4126],
        category: 'community',
        count: 323,
        lastUpdated: '3 hours ago',
        trend: 'up'
      }
    ]
  };

  useEffect(() => {
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setServiceData(mockData[category] || []);
      setIsLoading(false);
    }, 1000);
  }, [category]);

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
      case 'up': return 'text-green-600';
      case 'down': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="relative bg-white rounded-2xl shadow-lg overflow-hidden"
    >
      {/* Map Header */}
      <div className="bg-gradient-to-r from-orange-500 to-yellow-500 text-white p-4">
        <h2 className="text-xl font-bold capitalize">{category} Services Across India</h2>
        <p className="text-orange-100">Real-time data and service distribution</p>
      </div>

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
                  <h3 className="font-bold text-gray-900 mb-2 text-lg">
                    {data.city}, {data.state}
                  </h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Total Services:</span>
                      <span className="font-bold text-xl text-orange-600">{data.count}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Category:</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                        data.category === 'emergency' ? 'bg-red-100 text-red-800' :
                        data.category === 'medical' ? 'bg-blue-100 text-blue-800' :
                        data.category === 'disaster' ? 'bg-orange-100 text-orange-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {data.category}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Trend:</span>
                      <span className={`flex items-center space-x-1 ${getTrendColor(data.trend)}`}>
                        <span>{getTrendIcon(data.trend)}</span>
                        <span className="capitalize font-medium">{data.trend}</span>
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 pt-2 border-t">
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
      <div className="bg-gray-50 p-4 border-t">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">
              {serviceData.reduce((sum, data) => sum + data.count, 0).toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Total Services</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {serviceData.filter(data => data.trend === 'up').length}
            </div>
            <div className="text-sm text-gray-600">Growing Regions</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {serviceData.length}
            </div>
            <div className="text-sm text-gray-600">Active Locations</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">24/7</div>
            <div className="text-sm text-gray-600">Availability</div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-20 right-4 bg-white/90 backdrop-blur-sm rounded-lg shadow-lg p-3 z-[1000]">
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Service Intensity</h4>
        <div className="space-y-1 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-red-500 rounded-full"></div>
            <span>High Volume (500+)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
            <span>Medium Volume (200-499)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>Low Volume (&lt;200)</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default IndiaMap;