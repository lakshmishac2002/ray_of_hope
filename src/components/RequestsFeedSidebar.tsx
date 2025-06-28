import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  Clock, 
  MapPin, 
  AlertTriangle, 
  Stethoscope, 
  Shield, 
  Home,
  ChevronRight,
  RefreshCw,
  Filter,
  X
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface HelpRequest {
  id: string;
  title: string;
  category: 'emergency' | 'medical' | 'disaster' | 'community';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  location: string;
  timeAgo: string;
  distance: number;
  helpersNeeded: number;
  helpersResponded: number;
}

interface RequestsFeedSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const RequestsFeedSidebar: React.FC<RequestsFeedSidebarProps> = ({ isOpen, onClose }) => {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [error, setError] = useState<string | null>(null);

  // Mock real-time requests data
  const mockRequests: HelpRequest[] = [
    {
      id: '1',
      title: 'Medical emergency - chest pain',
      category: 'medical',
      urgency: 'critical',
      location: 'Bandra West, Mumbai',
      timeAgo: '2 min ago',
      distance: 0.8,
      helpersNeeded: 1,
      helpersResponded: 0
    },
    {
      id: '2',
      title: 'Need help with groceries for elderly',
      category: 'community',
      urgency: 'medium',
      location: 'Andheri East, Mumbai',
      timeAgo: '5 min ago',
      distance: 1.2,
      helpersNeeded: 1,
      helpersResponded: 2
    },
    {
      id: '3',
      title: 'Car breakdown on highway',
      category: 'emergency',
      urgency: 'high',
      location: 'Western Express Highway',
      timeAgo: '8 min ago',
      distance: 3.5,
      helpersNeeded: 1,
      helpersResponded: 0
    },
    {
      id: '4',
      title: 'Flood cleanup assistance needed',
      category: 'disaster',
      urgency: 'high',
      location: 'Worli, Mumbai',
      timeAgo: '12 min ago',
      distance: 2.1,
      helpersNeeded: 4,
      helpersResponded: 2
    },
    {
      id: '5',
      title: 'Help moving furniture',
      category: 'community',
      urgency: 'low',
      location: 'Powai, Mumbai',
      timeAgo: '15 min ago',
      distance: 4.2,
      helpersNeeded: 3,
      helpersResponded: 1
    },
    {
      id: '6',
      title: 'Senior citizen needs medication pickup',
      category: 'medical',
      urgency: 'medium',
      location: 'Juhu, Mumbai',
      timeAgo: '18 min ago',
      distance: 2.8,
      helpersNeeded: 1,
      helpersResponded: 0
    }
  ];

  useEffect(() => {
    // Simulate real-time updates with error handling
    const loadRequests = () => {
      setIsLoading(true);
      setError(null);
      
      try {
        setTimeout(() => {
          // Simulate occasional network errors
          if (Math.random() > 0.95) {
            throw new Error('Network error');
          }
          setRequests(mockRequests);
          setIsLoading(false);
        }, 500);
      } catch (error: any) {
        console.error('Error loading requests:', error);
        setError(error.message || 'Failed to load requests');
        setIsLoading(false);
      }
    };

    if (isOpen) {
      loadRequests();

      // Simulate real-time updates every 30 seconds
      const interval = setInterval(() => {
        if (Math.random() > 0.7) {
          loadRequests();
        }
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const getCategoryIcon = (category: string) => {
    const icons = {
      emergency: AlertTriangle,
      medical: Stethoscope,
      disaster: Shield,
      community: Home
    };
    return icons[category as keyof typeof icons] || Heart;
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      emergency: 'text-red-600 bg-red-100',
      medical: 'text-blue-600 bg-blue-100',
      disaster: 'text-orange-600 bg-orange-100',
      community: 'text-green-600 bg-green-100'
    };
    return colors[category as keyof typeof colors] || 'text-gray-600 bg-gray-100';
  };

  const getUrgencyColor = (urgency: string) => {
    const colors = {
      critical: 'bg-red-500',
      high: 'bg-orange-500',
      medium: 'bg-yellow-500',
      low: 'bg-green-500'
    };
    return colors[urgency as keyof typeof colors] || 'bg-gray-500';
  };

  const filteredRequests = filter === 'all' 
    ? requests 
    : requests.filter(req => req.category === filter);

  const refreshFeed = () => {
    setIsLoading(true);
    setError(null);
    
    try {
      setTimeout(() => {
        // Simulate new requests
        const newRequests = [...mockRequests].sort(() => Math.random() - 0.5);
        setRequests(newRequests);
        setIsLoading(false);
      }, 1000);
    } catch (error: any) {
      console.error('Error refreshing feed:', error);
      setError('Failed to refresh feed');
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          />

          {/* Sidebar */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-80 bg-white shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-orange-500 to-yellow-500 text-white p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold">Live Requests</h2>
                <button
                  onClick={onClose}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-orange-100 text-sm">
                  {filteredRequests.length} active requests
                </span>
                <button
                  onClick={refreshFeed}
                  disabled={isLoading}
                  className="text-white/80 hover:text-white transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="border-b border-gray-200 bg-gray-50">
              <div className="flex overflow-x-auto">
                {[
                  { id: 'all', label: 'All', icon: Heart },
                  { id: 'emergency', label: 'Emergency', icon: AlertTriangle },
                  { id: 'medical', label: 'Medical', icon: Stethoscope },
                  { id: 'disaster', label: 'Disaster', icon: Shield },
                  { id: 'community', label: 'Community', icon: Home }
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setFilter(tab.id)}
                      className={`flex items-center space-x-1 px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
                        filter === tab.id
                          ? 'border-orange-500 text-orange-600 bg-white'
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Requests List */}
            <div className="flex-1 overflow-y-auto">
              {error ? (
                <div className="text-center py-8 px-4">
                  <AlertTriangle className="h-12 w-12 text-red-300 mx-auto mb-3" />
                  <p className="text-red-600 text-sm mb-3">{error}</p>
                  <button
                    onClick={refreshFeed}
                    className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-orange-600 transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              ) : isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div>
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <Heart className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No active requests</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredRequests.map((request, index) => {
                    const CategoryIcon = getCategoryIcon(request.category);
                    return (
                      <motion.div
                        key={request.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-100 group"
                      >
                        <Link to="/dashboard" onClick={onClose}>
                          <div className="flex items-start space-x-3">
                            {/* Category Icon */}
                            <div className={`p-2 rounded-lg ${getCategoryColor(request.category)} flex-shrink-0`}>
                              <CategoryIcon className="h-4 w-4" />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between mb-1">
                                <h3 className="text-sm font-medium text-gray-900 line-clamp-2 group-hover:text-orange-600 transition-colors">
                                  {request.title}
                                </h3>
                                <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-orange-500 transition-colors flex-shrink-0 ml-1" />
                              </div>

                              {/* Location and Time */}
                              <div className="flex items-center space-x-2 text-xs text-gray-500 mb-2">
                                <MapPin className="h-3 w-3" />
                                <span className="truncate">{request.location}</span>
                                <span>•</span>
                                <Clock className="h-3 w-3" />
                                <span>{request.timeAgo}</span>
                              </div>

                              {/* Urgency and Progress */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  <div className={`w-2 h-2 rounded-full ${getUrgencyColor(request.urgency)}`} />
                                  <span className="text-xs text-gray-600 capitalize">{request.urgency}</span>
                                </div>
                                <div className="text-xs text-gray-500">
                                  {request.helpersResponded}/{request.helpersNeeded} helpers
                                </div>
                              </div>

                              {/* Distance */}
                              <div className="mt-1">
                                <span className="text-xs text-orange-600 font-medium">
                                  {request.distance} km away
                                </span>
                              </div>
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 p-4 bg-gray-50">
              <Link
                to="/dashboard"
                onClick={onClose}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 px-4 rounded-lg font-medium transition-colors text-center block"
              >
                View All Requests
              </Link>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default RequestsFeedSidebar;