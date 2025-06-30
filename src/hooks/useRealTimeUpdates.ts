import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, HelpRequest, SupabaseNotification } from '../lib/supabase';

interface RealTimeState {
  helpRequests: HelpRequest[];
  notifications: SupabaseNotification[];
  isConnected: boolean;
  lastUpdate: Date | null;
}

export const useRealTimeUpdates = () => {
  const { user } = useAuth();
  const [state, setState] = useState<RealTimeState>({
    helpRequests: [],
    notifications: [],
    isConnected: false,
    lastUpdate: null
  });

  useEffect(() => {
    if (!user) return;

    let helpRequestsChannel: any;
    let notificationsChannel: any;

    const setupRealTimeSubscriptions = () => {
      // Subscribe to help requests changes
      helpRequestsChannel = supabase
        .channel('help_requests_realtime')
        .on('postgres_changes', 
          { 
            event: '*', 
            schema: 'public', 
            table: 'help_requests' 
          }, 
          (payload) => {
            console.log('Help request update:', payload);
            setState(prev => ({
              ...prev,
              lastUpdate: new Date()
            }));

            // Handle different event types
            if (payload.eventType === 'INSERT') {
              setState(prev => ({
                ...prev,
                helpRequests: [payload.new as HelpRequest, ...prev.helpRequests]
              }));
            } else if (payload.eventType === 'UPDATE') {
              setState(prev => ({
                ...prev,
                helpRequests: prev.helpRequests.map(req => 
                  req.id === payload.new.id ? payload.new as HelpRequest : req
                )
              }));
            } else if (payload.eventType === 'DELETE') {
              setState(prev => ({
                ...prev,
                helpRequests: prev.helpRequests.filter(req => req.id !== payload.old.id)
              }));
            }
          }
        )
        .subscribe((status) => {
          console.log('Help requests subscription status:', status);
          setState(prev => ({
            ...prev,
            isConnected: status === 'SUBSCRIBED'
          }));
        });

      // Subscribe to user's notifications
      notificationsChannel = supabase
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
              setState(prev => ({
                ...prev,
                notifications: [payload.new as SupabaseNotification, ...prev.notifications],
                lastUpdate: new Date()
              }));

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
              setState(prev => ({
                ...prev,
                notifications: prev.notifications.map(notif => 
                  notif.id === payload.new.id ? payload.new as SupabaseNotification : notif
                ),
                lastUpdate: new Date()
              }));
            }
          }
        )
        .subscribe((status) => {
          console.log('Notifications subscription status:', status);
        });
    };

    setupRealTimeSubscriptions();

    // Cleanup subscriptions
    return () => {
      if (helpRequestsChannel) {
        supabase.removeChannel(helpRequestsChannel);
      }
      if (notificationsChannel) {
        supabase.removeChannel(notificationsChannel);
      }
    };
  }, [user]);

  const refreshData = async () => {
    if (!user) return;

    try {
      // Refresh help requests
      const { data: helpRequests } = await supabase
        .from('help_requests')
        .select(`
          *,
          user_profiles!help_requests_user_id_fkey (
            name,
            is_verified
          )
        `)
        .in('status', ['pending', 'in_progress'])
        .order('created_at', { ascending: false })
        .limit(50);

      // Refresh notifications
      const { data: notifications } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      setState(prev => ({
        ...prev,
        helpRequests: helpRequests || [],
        notifications: notifications || [],
        lastUpdate: new Date()
      }));
    } catch (error) {
      console.error('Error refreshing real-time data:', error);
    }
  };

  return {
    ...state,
    refreshData
  };
};