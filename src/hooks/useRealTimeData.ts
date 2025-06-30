import { useEffect, useState } from 'react';
import { useRealTimeStore } from '../lib/realTimeStore';
import { HelpRequest, HelpResponse, SupabaseNotification } from '../lib/supabase';

/**
 * Hook to access real-time help requests with filtering capabilities
 */
export const useRealTimeHelpRequests = (options: {
  category?: string;
  urgency?: string;
  status?: string;
  userId?: string;
  searchTerm?: string;
} = {}) => {
  const { 
    helpRequests, 
    isLoading, 
    error, 
    initialize, 
    refreshData,
    lastUpdate
  } = useRealTimeStore();
  
  const [filteredRequests, setFilteredRequests] = useState<HelpRequest[]>([]);
  
  // Initialize real-time store if not already done
  useEffect(() => {
    initialize();
  }, [initialize]);
  
  // Filter requests based on options
  useEffect(() => {
    let filtered = [...helpRequests];
    
    if (options.category && options.category !== 'all') {
      filtered = filtered.filter(req => req.category === options.category);
    }
    
    if (options.urgency && options.urgency !== 'all') {
      filtered = filtered.filter(req => req.urgency === options.urgency);
    }
    
    if (options.status) {
      if (options.status === 'active') {
        filtered = filtered.filter(req => ['pending', 'in_progress'].includes(req.status));
      } else {
        filtered = filtered.filter(req => req.status === options.status);
      }
    } else {
      // Default to active requests
      filtered = filtered.filter(req => ['pending', 'in_progress'].includes(req.status));
    }
    
    if (options.userId) {
      filtered = filtered.filter(req => req.user_id === options.userId);
    }
    
    if (options.searchTerm) {
      const term = options.searchTerm.toLowerCase();
      filtered = filtered.filter(req => 
        req.title.toLowerCase().includes(term) ||
        req.description.toLowerCase().includes(term) ||
        req.location_address?.toLowerCase().includes(term)
      );
    }
    
    // Sort by urgency and time
    filtered.sort((a, b) => {
      const urgencyOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      const aUrgency = urgencyOrder[a.urgency as keyof typeof urgencyOrder] || 0;
      const bUrgency = urgencyOrder[b.urgency as keyof typeof urgencyOrder] || 0;
      
      if (aUrgency !== bUrgency) {
        return bUrgency - aUrgency;
      }
      
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    
    setFilteredRequests(filtered);
  }, [helpRequests, options.category, options.urgency, options.status, options.userId, options.searchTerm]);
  
  return {
    requests: filteredRequests,
    allRequests: helpRequests,
    isLoading,
    error,
    refresh: refreshData,
    lastUpdate
  };
};

/**
 * Hook to access real-time help responses with filtering capabilities
 */
export const useRealTimeHelpResponses = (options: {
  requestId?: string;
  helperId?: string;
} = {}) => {
  const { 
    helpResponses, 
    isLoading, 
    error, 
    initialize, 
    refreshData,
    lastUpdate
  } = useRealTimeStore();
  
  const [filteredResponses, setFilteredResponses] = useState<HelpResponse[]>([]);
  
  // Initialize real-time store if not already done
  useEffect(() => {
    initialize();
  }, [initialize]);
  
  // Filter responses based on options
  useEffect(() => {
    let filtered = [...helpResponses];
    
    if (options.requestId) {
      filtered = filtered.filter(resp => resp.request_id === options.requestId);
    }
    
    if (options.helperId) {
      filtered = filtered.filter(resp => resp.helper_id === options.helperId);
    }
    
    // Sort by creation time (newest first)
    filtered.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    
    setFilteredResponses(filtered);
  }, [helpResponses, options.requestId, options.helperId]);
  
  return {
    responses: filteredResponses,
    allResponses: helpResponses,
    isLoading,
    error,
    refresh: refreshData,
    lastUpdate
  };
};

/**
 * Hook to access real-time notifications
 */
export const useRealTimeNotifications = () => {
  const { 
    notifications, 
    isLoading, 
    error, 
    initialize, 
    refreshData,
    markNotificationAsRead,
    lastUpdate
  } = useRealTimeStore();
  
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Initialize real-time store if not already done
  useEffect(() => {
    initialize();
  }, [initialize]);
  
  // Calculate unread count
  useEffect(() => {
    setUnreadCount(notifications.filter(n => !n.is_read).length);
  }, [notifications]);
  
  // Function to mark all as read
  const markAllAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter(n => !n.is_read);
      
      // Update each notification
      await Promise.all(
        unreadNotifications.map(async (notification) => {
          await markNotificationAsRead(notification.id);
        })
      );
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };
  
  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    markAsRead: markNotificationAsRead,
    markAllAsRead,
    refresh: refreshData,
    lastUpdate
  };
};

/**
 * Hook to access real-time map data
 */
export const useRealTimeMapData = (options: {
  category?: string;
  urgency?: string;
  searchTerm?: string;
} = {}) => {
  const { 
    helpRequests, 
    isLoading, 
    error, 
    initialize, 
    refreshData,
    lastUpdate
  } = useRealTimeStore();
  
  const [mapLocations, setMapLocations] = useState<any[]>([]);
  
  // Initialize real-time store if not already done
  useEffect(() => {
    initialize();
  }, [initialize]);
  
  // Process help requests into map locations
  useEffect(() => {
    // Filter requests based on options
    let filtered = [...helpRequests].filter(req => 
      // Only include active requests with valid coordinates
      ['pending', 'in_progress'].includes(req.status) &&
      req.location_lat !== null &&
      req.location_lng !== null
    );
    
    if (options.category && options.category !== 'all') {
      filtered = filtered.filter(req => req.category === options.category);
    }
    
    if (options.urgency && options.urgency !== 'all') {
      filtered = filtered.filter(req => req.urgency === options.urgency);
    }
    
    if (options.searchTerm) {
      const term = options.searchTerm.toLowerCase();
      filtered = filtered.filter(req => 
        req.title.toLowerCase().includes(term) ||
        req.description.toLowerCase().includes(term) ||
        req.location_address?.toLowerCase().includes(term)
      );
    }
    
    // Convert to map locations format
    const locations = filtered.map(request => {
      // Calculate a rough distance (would be replaced with actual distance calculation)
      const distance = calculateDistance(
        request.location_lat!, 
        request.location_lng!,
        19.0760, // Mumbai coordinates as example
        72.8777
      );
      
      return {
        id: `request-${request.id}`,
        requestId: request.id,
        position: [request.location_lat, request.location_lng],
        type: 'request',
        urgency: request.urgency,
        title: request.title,
        description: request.description,
        distance,
        category: request.category,
        address: request.location_address || undefined,
        createdAt: request.created_at,
        helpersCount: request.help_responses?.length || 0,
        maxHelpers: request.max_helpers
      };
    });
    
    setMapLocations(locations);
  }, [helpRequests, options.category, options.urgency, options.searchTerm]);
  
  // Calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    // Round to 1 decimal place
    return Math.round(distance * 10) / 10;
  };
  
  return {
    locations: mapLocations,
    isLoading,
    error,
    refresh: refreshData,
    lastUpdate
  };
};