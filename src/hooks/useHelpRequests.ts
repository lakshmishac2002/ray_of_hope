import { useState, useEffect } from 'react';
import { supabase, HelpRequest, getHelpRequests, subscribeToHelpRequests } from '../lib/supabase';

interface UseHelpRequestsOptions {
  category?: string;
  urgency?: string;
  status?: string;
  limit?: number;
  realtime?: boolean;
  userId?: string;
}

export const useHelpRequests = (options: UseHelpRequestsOptions = {}) => {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('Loading help requests with options:', options);
      
      const data = await getHelpRequests({
        category: options.category,
        urgency: options.urgency,
        status: options.status,
        limit: options.limit,
        userId: options.userId
      });
      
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
    loadRequests();
  }, [options.category, options.urgency, options.status, options.limit, options.userId]);

  useEffect(() => {
    if (!options.realtime) return;

    console.log('Setting up real-time subscription for help requests');

    const subscription = subscribeToHelpRequests((payload) => {
      console.log('Real-time help request update:', payload);
      
      if (payload.eventType === 'INSERT') {
        setRequests(prev => {
          // Check if request already exists to avoid duplicates
          const exists = prev.some(req => req.id === payload.new.id);
          if (exists) return prev;
          return [payload.new, ...prev];
        });
      } else if (payload.eventType === 'UPDATE') {
        setRequests(prev => 
          prev.map(req => 
            req.id === payload.new.id ? { ...req, ...payload.new } : req
          )
        );
      } else if (payload.eventType === 'DELETE') {
        setRequests(prev => 
          prev.filter(req => req.id !== payload.old.id)
        );
      }
    });

    return () => {
      console.log('Cleaning up help requests subscription');
      subscription.unsubscribe();
    };
  }, [options.realtime]);

  const refresh = () => {
    loadRequests();
  };

  const createRequest = async (requestData: any) => {
    try {
      const { createHelpRequest } = await import('../lib/supabase');
      const newRequest = await createHelpRequest(requestData);
      
      // Add to local state immediately for optimistic updates
      setRequests(prev => [newRequest, ...prev]);
      
      return newRequest;
    } catch (error) {
      console.error('Error creating help request:', error);
      throw error;
    }
  };

  const updateRequest = async (requestId: string, updates: Partial<HelpRequest>) => {
    try {
      const { updateHelpRequestStatus } = await import('../lib/supabase');
      
      if (updates.status) {
        const updatedRequest = await updateHelpRequestStatus(requestId, updates.status);
        
        // Update local state
        setRequests(prev => 
          prev.map(req => 
            req.id === requestId ? { ...req, ...updatedRequest } : req
          )
        );
        
        return updatedRequest;
      }
    } catch (error) {
      console.error('Error updating help request:', error);
      throw error;
    }
  };

  return {
    requests,
    isLoading,
    error,
    refresh,
    createRequest,
    updateRequest
  };
};