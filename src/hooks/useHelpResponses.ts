import { useRealTimeHelpResponses } from './useRealTimeData';
import { RealTimeSync } from '../lib/realTimeSync';
import { HelpResponse } from '../lib/supabase';

interface UseHelpResponsesOptions {
  requestId?: string;
  helperId?: string;
}

export const useHelpResponses = (options: UseHelpResponsesOptions = {}) => {
  const { 
    responses, 
    isLoading, 
    error, 
    refresh 
  } = useRealTimeHelpResponses({
    requestId: options.requestId,
    helperId: options.helperId
  });

  const createResponse = async (responseData: {
    request_id: string;
    helper_id: string;
    message?: string;
    status?: string;
  }) => {
    try {
      const newResponse = await RealTimeSync.createHelpResponse(responseData);
      return newResponse;
    } catch (error) {
      console.error('Error creating help response:', error);
      throw error;
    }
  };

  const updateResponse = async (responseId: string, updates: Partial<HelpResponse>) => {
    try {
      // Get the current user ID
      const { supabase } = await import('../lib/supabase');
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('help_responses')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', responseId)
        .eq('helper_id', user.id) // Ensure user can only update their own responses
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