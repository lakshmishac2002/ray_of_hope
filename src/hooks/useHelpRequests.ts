import { useRealTimeHelpRequests } from './useRealTimeData';
import { RealTimeSync } from '../lib/realTimeSync';
import { HelpRequest } from '../lib/supabase';

interface UseHelpRequestsOptions {
  category?: string;
  urgency?: string;
  status?: string;
  limit?: number;
  realtime?: boolean;
  userId?: string;
  searchTerm?: string;
}

export const useHelpRequests = (options: UseHelpRequestsOptions = {}) => {
  const { 
    requests, 
    isLoading, 
    error, 
    refresh 
  } = useRealTimeHelpRequests({
    category: options.category,
    urgency: options.urgency,
    status: options.status === 'active' ? undefined : options.status,
    userId: options.userId,
    searchTerm: options.searchTerm
  });

  const createRequest = async (requestData: any) => {
    try {
      const newRequest = await RealTimeSync.createHelpRequest(requestData);
      return newRequest;
    } catch (error) {
      console.error('Error creating help request:', error);
      throw error;
    }
  };

  const updateRequest = async (requestId: string, updates: Partial<HelpRequest>) => {
    try {
      if (updates.status) {
        // Get the current user ID
        const { supabase } = await import('../lib/supabase');
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) throw new Error('User not authenticated');
        
        if (updates.status === 'completed') {
          const updatedRequest = await RealTimeSync.completeHelpRequest(requestId, user.id);
          return updatedRequest;
        } else if (updates.status === 'cancelled') {
          const updatedRequest = await RealTimeSync.cancelHelpRequest(requestId, user.id);
          return updatedRequest;
        } else {
          const updatedRequest = await RealTimeSync.updateHelpRequestStatus(requestId, updates.status, user.id);
          return updatedRequest;
        }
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