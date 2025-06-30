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
import { supabase } from '../lib/supabase';
import { formatDistanceToNow } from 'date-fns';

interface HelpRequest {
  id: string;
  title: string;
  category: 'emergency' | 'medical' | 'disaster' | 'community';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  location_address: string | null;
  created_at: string;
  user_profiles?: {
    name: string;
    is_verified: boolean;
  };
  help_responses?: Array<{
    id: string;
    helper_id: string;
    status: string;
    user_profiles: {
      name: string;
      is_verified: boolean;
    };
  }>;
  max_helpers: number;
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
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const categories = [
    { id: 'all', label: 'All Categories', icon: Heart },
    { id: 'emergency', label: 'Emergency', icon: AlertTriangle },
    { id: 'medical', label: 'Medical', icon: Stethoscope },
    { id: 'disaster', label: 'Disaster', icon: Shield },
    { id: 'community', label: 'Community', icon: Home }
  ];

  const loadRequests = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('Loading help requests from Supabase...');
      
      let query = supabase
        .from('help_requests')
        .select(`
          id,
          title,
          category,
          urgency,
          location_address,
          created_at,
          max_helpers,
          user_profiles!help_requests_user_id_fkey (
            name,
            is_verified
          ),
          help_responses (
            id,
            helper_id,
            status,
            user_profiles!help_responses_helper_id_fkey (
              name,
              is_verified
            )
          )
        `)
        .in('status', ['pending', 'in_progress'])
        .order('created_at', { ascending: false })
        .limit(50);

      // Apply category filter if not 'all'
      if (filter !== 'all') {
        query = query.eq('category', filter);
      }

      const { data, error: queryError } = await query;
      
      if (queryError) {
        console.error('Supabase query error:', queryError);
        throw queryError;
      }
      
      console.log('Loaded help requests:', data);
      setRequests(data || []);
    } catch (err: any) {
      console.error('Error loading help requests:', err);
      setError(err.message || 'Failed to load help requests');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadRequests();

      // Set up real-time subscription
      const channel = supabase
        .channel('feed_sidebar_changes')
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

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [isOpen]);

  // Refresh when filter changes or real-time update is triggered
  useEffect(() => {
    if (isOpen) {
      loadRequests();
    }
  }, [filter, refreshTrigger, isOpen]);

  const getCategoryIcon = (category: string) => {
    const categoryMap = {
      emergency: AlertTriangle,
      medical: Stethoscope,
      disaster: Shield,
      community: Home
    };
    return categoryMap[category as keyof typeof categoryMap] || Heart;
  };

  const getCategoryColor = (category: string) => {
    const colorMap = {
      emergency: 'text-red-600 bg-red-100',
      medical: 'text-blue-600 bg-blue-100',
      disaster: 'text-orange-600 bg-orange-100',
      community: 'text-green-600 bg-green-100'
    };
    return colorMap[category as keyof typeof colorMap] || 'text-gray-600 bg-gray-100';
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

  const getTimeAgo = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Unknown time';
    }
  };

  const refreshFeed = async () => {
    await loadRequests();
  };

  const filteredRequests = requests;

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
                {categories.map((tab) => {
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
                    const helpersCount = request.help_responses?.length || 0;
                    
                    return (
                      <motion.div
                        key={request.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-100 group"
                      >
                        <Link to={`/dashboard?request=${request.id}`} onClick={onClose}>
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
                                <span className="truncate">
                                  {request.location_address || 'Location not specified'}
                                </span>
                                <span>•</span>
                                <Clock className="h-3 w-3" />
                                <span>{getTimeAgo(request.created_at)}</span>
                              </div>

                              {/* Urgency and Progress */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  <div className={`w-2 h-2 rounded-full ${getUrgencyColor(request.urgency)}`} />
                                  <span className="text-xs text-gray-600 capitalize">{request.urgency}</span>
                                </div>
                                <div className="text-xs text-gray-500">
                                  {helpersCount}/{request.max_helpers} helpers
                                </div>
                              </div>

                              {/* Requester info (if not anonymous) */}
                              {request.user_profiles && (
                                <div className="mt-1 flex items-center space-x-1 text-xs text-gray-500">
                                  <span>by {request.user_profiles.name}</span>
                                  {request.user_profiles.is_verified && (
                                    <span className="text-green-600">✓</span>
                                  )}
                                </div>
                              )}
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