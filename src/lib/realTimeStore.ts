import { create } from 'zustand';
import { supabase } from './supabase';
import { HelpRequest, HelpResponse, SupabaseNotification } from './supabase';

interface RealTimeState {
  helpRequests: HelpRequest[];
  helpResponses: HelpResponse[];
  notifications: SupabaseNotification[];
  isConnected: boolean;
  lastUpdate: Date | null;
  isLoading: boolean;
  error: string | null;
}

interface RealTimeActions {
  initialize: () => Promise<void>;
  refreshData: () => Promise<void>;
  addHelpRequest: (request: HelpRequest) => void;
  updateHelpRequest: (id: string, updates: Partial<HelpRequest>) => void;
  removeHelpRequest: (id: string) => void;
  addHelpResponse: (response: HelpResponse) => void;
  updateHelpResponse: (id: string, updates: Partial<HelpResponse>) => void;
  removeHelpResponse: (id: string) => void;
  addNotification: (notification: SupabaseNotification) => void;
  markNotificationAsRead: (id: string) => void;
  clearNotifications: () => void;
}

export const useRealTimeStore = create<RealTimeState & RealTimeActions>((set, get) => ({
  helpRequests: [],
  helpResponses: [],
  notifications: [],
  isConnected: false,
  lastUpdate: null,
  isLoading: false,
  error: null,

  initialize: async () => {
    set({ isLoading: true, error: null });
    
    try {
      console.log('Initializing real-time store...');
      
      // Initial data load
      await get().refreshData();
      
      // Set up real-time subscriptions
      setupRealTimeSubscriptions(set, get);
      
      set({ isConnected: true });
      console.log('Real-time store initialized successfully');
    } catch (error: any) {
      console.error('Failed to initialize real-time store:', error);
      set({ error: error.message || 'Failed to initialize real-time connections' });
    } finally {
      set({ isLoading: false });
    }
  },

  refreshData: async () => {
    set({ isLoading: true, error: null });
    
    try {
      console.log('Refreshing real-time data...');
      
      // Fetch help requests
      const { data: helpRequests, error: requestsError } = await supabase
        .from('help_requests')
        .select(`
          *,
          user_profiles!help_requests_user_id_fkey (
            name,
            is_verified,
            location
          ),
          help_responses (
            id,
            helper_id,
            status,
            message,
            created_at,
            updated_at,
            user_profiles!help_responses_helper_id_fkey (
              name,
              is_verified
            )
          )
        `)
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (requestsError) throw requestsError;
      
      // Fetch help responses
      const { data: helpResponses, error: responsesError } = await supabase
        .from('help_responses')
        .select(`
          *,
          help_requests!help_responses_request_id_fkey (
            title,
            category,
            user_id
          ),
          user_profiles!help_responses_helper_id_fkey (
            name,
            is_verified
          )
        `)
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (responsesError) throw responsesError;
      
      // Fetch notifications for current user
      const { data: { user } } = await supabase.auth.getUser();
      
      let notifications: SupabaseNotification[] = [];
      if (user) {
        const { data: notificationsData, error: notificationsError } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50);
        
        if (notificationsError) throw notificationsError;
        notifications = notificationsData || [];
      }
      
      set({ 
        helpRequests: helpRequests || [], 
        helpResponses: helpResponses || [],
        notifications,
        lastUpdate: new Date(),
        error: null
      });
      
      console.log('Data refresh complete', {
        requestsCount: helpRequests?.length || 0,
        responsesCount: helpResponses?.length || 0,
        notificationsCount: notifications.length
      });
    } catch (error: any) {
      console.error('Failed to refresh data:', error);
      set({ error: error.message || 'Failed to refresh data' });
    } finally {
      set({ isLoading: false });
    }
  },

  addHelpRequest: (request: HelpRequest) => {
    set(state => ({
      helpRequests: [request, ...state.helpRequests],
      lastUpdate: new Date()
    }));
  },

  updateHelpRequest: (id: string, updates: Partial<HelpRequest>) => {
    set(state => ({
      helpRequests: state.helpRequests.map(request => 
        request.id === id ? { ...request, ...updates } : request
      ),
      lastUpdate: new Date()
    }));
  },

  removeHelpRequest: (id: string) => {
    set(state => ({
      helpRequests: state.helpRequests.filter(request => request.id !== id),
      lastUpdate: new Date()
    }));
  },

  addHelpResponse: (response: HelpResponse) => {
    set(state => ({
      helpResponses: [response, ...state.helpResponses],
      // Also update the help request to include this response
      helpRequests: state.helpRequests.map(request => {
        if (request.id === response.request_id) {
          const updatedResponses = [...(request.help_responses || []), response];
          return { ...request, help_responses: updatedResponses };
        }
        return request;
      }),
      lastUpdate: new Date()
    }));
  },

  updateHelpResponse: (id: string, updates: Partial<HelpResponse>) => {
    set(state => ({
      helpResponses: state.helpResponses.map(response => 
        response.id === id ? { ...response, ...updates } : response
      ),
      // Also update the help request that contains this response
      helpRequests: state.helpRequests.map(request => {
        if (request.help_responses?.some(r => r.id === id)) {
          const updatedResponses = request.help_responses.map(r => 
            r.id === id ? { ...r, ...updates } : r
          );
          return { ...request, help_responses: updatedResponses };
        }
        return request;
      }),
      lastUpdate: new Date()
    }));
  },

  removeHelpResponse: (id: string) => {
    set(state => {
      // Find the response to get its request_id before removing
      const response = state.helpResponses.find(r => r.id === id);
      const requestId = response?.request_id;
      
      return {
        helpResponses: state.helpResponses.filter(response => response.id !== id),
        // Also update the help request to remove this response
        helpRequests: state.helpRequests.map(request => {
          if (request.id === requestId) {
            const updatedResponses = request.help_responses?.filter(r => r.id !== id) || [];
            return { ...request, help_responses: updatedResponses };
          }
          return request;
        }),
        lastUpdate: new Date()
      };
    });
  },

  addNotification: (notification: SupabaseNotification) => {
    set(state => ({
      notifications: [notification, ...state.notifications],
      lastUpdate: new Date()
    }));
  },

  markNotificationAsRead: (id: string) => {
    set(state => ({
      notifications: state.notifications.map(notification => 
        notification.id === id ? { ...notification, is_read: true } : notification
      ),
      lastUpdate: new Date()
    }));
  },

  clearNotifications: () => {
    set({ notifications: [], lastUpdate: new Date() });
  }
}));

// Set up real-time subscriptions
function setupRealTimeSubscriptions(
  set: (state: Partial<RealTimeState & RealTimeActions>) => void,
  get: () => RealTimeState & RealTimeActions
) {
  console.log('Setting up real-time subscriptions...');
  
  // Help Requests subscription
  const helpRequestsChannel = supabase
    .channel('help_requests_realtime')
    .on('postgres_changes', 
      { 
        event: '*', 
        schema: 'public', 
        table: 'help_requests' 
      }, 
      (payload) => {
        console.log('Help request update:', payload);
        
        if (payload.eventType === 'INSERT') {
          // Fetch the complete record with relationships
          fetchCompleteHelpRequest(payload.new.id).then(request => {
            if (request) {
              get().addHelpRequest(request);
            }
          });
        } else if (payload.eventType === 'UPDATE') {
          // Fetch the complete updated record
          fetchCompleteHelpRequest(payload.new.id).then(request => {
            if (request) {
              get().updateHelpRequest(payload.new.id, request);
            }
          });
        } else if (payload.eventType === 'DELETE') {
          get().removeHelpRequest(payload.old.id);
        }
      }
    )
    .subscribe((status) => {
      console.log('Help requests subscription status:', status);
    });

  // Help Responses subscription
  const helpResponsesChannel = supabase
    .channel('help_responses_realtime')
    .on('postgres_changes', 
      { 
        event: '*', 
        schema: 'public', 
        table: 'help_responses' 
      }, 
      (payload) => {
        console.log('Help response update:', payload);
        
        if (payload.eventType === 'INSERT') {
          // Fetch the complete record with relationships
          fetchCompleteHelpResponse(payload.new.id).then(response => {
            if (response) {
              get().addHelpResponse(response);
            }
          });
        } else if (payload.eventType === 'UPDATE') {
          // Fetch the complete updated record
          fetchCompleteHelpResponse(payload.new.id).then(response => {
            if (response) {
              get().updateHelpResponse(payload.new.id, response);
            }
          });
        } else if (payload.eventType === 'DELETE') {
          get().removeHelpResponse(payload.old.id);
        }
      }
    )
    .subscribe((status) => {
      console.log('Help responses subscription status:', status);
    });

  // Notifications subscription - only for the current user
  const setupNotificationsSubscription = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      const notificationsChannel = supabase
        .channel(`notifications_${user.id}`)
        .on('postgres_changes', 
          { 
            event: '*', 
            schema: 'public', 
            table: 'notifications',
            filter: `user_id=eq.${user.id}`
          }, 
          (payload) => {
            console.log('Notification update:', payload);
            
            if (payload.eventType === 'INSERT') {
              get().addNotification(payload.new as SupabaseNotification);
              
              // Show browser notification if permission granted
              if (Notification.permission === 'granted') {
                const notification = payload.new as SupabaseNotification;
                new Notification(notification.title, {
                  body: notification.message,
                  icon: '/favicon.svg',
                  tag: notification.id
                });
              }
            } else if (payload.eventType === 'UPDATE') {
              get().markNotificationAsRead(payload.new.id);
            }
          }
        )
        .subscribe((status) => {
          console.log('Notifications subscription status:', status);
        });
    }
  };
  
  setupNotificationsSubscription();
  
  // Return cleanup function
  return () => {
    supabase.removeChannel(helpRequestsChannel);
    supabase.removeChannel(helpResponsesChannel);
  };
}

// Helper function to fetch a complete help request with all relationships
async function fetchCompleteHelpRequest(id: string): Promise<HelpRequest | null> {
  try {
    const { data, error } = await supabase
      .from('help_requests')
      .select(`
        *,
        user_profiles!help_requests_user_id_fkey (
          name,
          is_verified,
          location
        ),
        help_responses (
          id,
          helper_id,
          status,
          message,
          created_at,
          updated_at,
          user_profiles!help_responses_helper_id_fkey (
            name,
            is_verified
          )
        )
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching complete help request:', error);
    return null;
  }
}

// Helper function to fetch a complete help response with all relationships
async function fetchCompleteHelpResponse(id: string): Promise<HelpResponse | null> {
  try {
    const { data, error } = await supabase
      .from('help_responses')
      .select(`
        *,
        help_requests!help_responses_request_id_fkey (
          title,
          category,
          user_id
        ),
        user_profiles!help_responses_helper_id_fkey (
          name,
          is_verified
        )
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching complete help response:', error);
    return null;
  }
}