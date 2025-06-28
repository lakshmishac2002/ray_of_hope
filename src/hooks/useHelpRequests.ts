import { useState, useEffect } from 'react';
import { supabase, HelpRequest, getHelpRequests, subscribeToHelpRequests } from '../lib/supabase';

interface UseHelpRequestsOptions {
  category?: string;
  urgency?: string;
  status?: string;
  limit?: number;
  realtime?: boolean;
}

export const useHelpRequests = (options: UseHelpRequestsOptions = {}) => {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const data = await getHelpRequests({
        category: options.category,
        urgency: options.urgency,
        status: options.status,
        limit: options.limit
      });
      
      setRequests(data);
    } catch (err: any) {
      console.error('Error loading help requests:', err);
      setError(err.message || 'Failed to load help requests');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [options.category, options.urgency, options.status, options.limit]);

  useEffect(() => {
    if (!options.realtime) return;

    const subscription = subscribeToHelpRequests((payload) => {
      console.log('Real-time update:', payload);
      
      if (payload.eventType === 'INSERT') {
        setRequests(prev => [payload.new, ...prev]);
      } else if (payload.eventType === 'UPDATE') {
        setRequests(prev => 
          prev.map(req => 
            req.id === payload.new.id ? payload.new : req
          )
        );
      } else if (payload.eventType === 'DELETE') {
        setRequests(prev => 
          prev.filter(req => req.id !== payload.old.id)
        );
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [options.realtime]);

  const refresh = () => {
    loadRequests();
  };

  return {
    requests,
    isLoading,
    error,
    refresh
  };
};