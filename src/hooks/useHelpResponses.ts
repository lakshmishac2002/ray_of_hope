import { useState, useEffect } from 'react';
import { supabase, HelpResponse, createHelpResponse, subscribeToHelpResponses } from '../lib/supabase';

interface UseHelpResponsesOptions {
  requestId?: string;
  helperId?: string;
  limit?: number;
  realtime?: boolean;
}

export const useHelpResponses = (options: UseHelpResponsesOptions = {}) => {
  const [responses, setResponses] = useState<HelpResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadResponses = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('Loading help responses with options:', options);
      
      let query = supabase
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
        .order('created_at', { ascending: false });

      if (options.requestId) {
        query = query.eq('request_id', options.requestId);
      }

      if (options.helperId) {
        query = query.eq('helper_id', options.helperId);
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      const { data, error: queryError } = await query;
      
      if (queryError) throw queryError;
      
      console.log('Loaded help responses:', data);
      setResponses(data || []);
    } catch (err: any) {
      console.error('Error loading help responses:', err);
      setError(err.message || 'Failed to load help responses');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadResponses();
  }, [options.requestId, options.helperId, options.limit]);

  useEffect(() => {
    if (!options.realtime || !options.requestId) return;

    console.log('Setting up real-time subscription for help responses');

    const subscription = subscribeToHelpResponses(options.requestId, (payload) => {
      console.log('Real-time help response update:', payload);
      
      if (payload.eventType === 'INSERT') {
        setResponses(prev => {
          // Check if response already exists to avoid duplicates
          const exists = prev.some(resp => resp.id === payload.new.id);
          if (exists) return prev;
          return [payload.new, ...prev];
        });
      } else if (payload.eventType === 'UPDATE') {
        setResponses(prev => 
          prev.map(resp => 
            resp.id === payload.new.id ? { ...resp, ...payload.new } : resp
          )
        );
      } else if (payload.eventType === 'DELETE') {
        setResponses(prev => 
          prev.filter(resp => resp.id !== payload.old.id)
        );
      }
    });

    return () => {
      console.log('Cleaning up help responses subscription');
      subscription.unsubscribe();
    };
  }, [options.realtime, options.requestId]);

  const refresh = () => {
    loadResponses();
  };

  const createResponse = async (responseData: {
    request_id: string;
    helper_id: string;
    message?: string;
    status?: string;
  }) => {
    try {
      console.log('Creating help response:', responseData);
      
      const newResponse = await createHelpResponse(responseData);
      
      console.log('Help response created:', newResponse);
      
      // Add to local state immediately for optimistic updates
      setResponses(prev => [newResponse, ...prev]);
      
      return newResponse;
    } catch (error) {
      console.error('Error creating help response:', error);
      throw error;
    }
  };

  const updateResponse = async (responseId: string, updates: Partial<HelpResponse>) => {
    try {
      const { data, error } = await supabase
        .from('help_responses')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', responseId)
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
        .single();

      if (error) throw error;
      
      // Update local state
      setResponses(prev => 
        prev.map(resp => 
          resp.id === responseId ? { ...resp, ...data } : resp
        )
      );
      
      return data;
    } catch (error) {
      console.error('Error updating help response:', error);
      throw error;
    }
  };

  return {
    responses,
    isLoading,
    error,
    refresh,
    createResponse,
    updateResponse
  };
};