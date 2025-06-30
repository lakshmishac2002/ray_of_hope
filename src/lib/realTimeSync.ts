import { supabase } from './supabase';
import { useRealTimeStore } from './realTimeStore';

/**
 * Handles database transactions with proper error handling and real-time updates
 */
export class RealTimeSync {
  /**
   * Creates a new help request with real-time updates
   */
  static async createHelpRequest(requestData: any) {
    try {
      console.log('Creating help request with real-time sync:', requestData);
      
      // Start a transaction
      const { data, error } = await supabase
        .from('help_requests')
        .insert(requestData)
        .select(`
          *,
          user_profiles!help_requests_user_id_fkey (
            name,
            is_verified,
            location
          )
        `)
        .single();
      
      if (error) throw error;
      
      console.log('Help request created successfully:', data);
      
      // Update local state immediately for optimistic UI updates
      if (data) {
        useRealTimeStore.getState().addHelpRequest(data);
      }
      
      return data;
    } catch (error) {
      console.error('Error creating help request:', error);
      throw error;
    }
  }
  
  /**
   * Updates a help request status with real-time updates and audit trail
   */
  static async updateHelpRequestStatus(requestId: string, status: string, userId: string) {
    try {
      console.log(`Updating help request ${requestId} status to ${status}`);
      
      // Get the current request data for audit trail
      const { data: currentRequest, error: fetchError } = await supabase
        .from('help_requests')
        .select('*')
        .eq('id', requestId)
        .single();
      
      if (fetchError) throw fetchError;
      
      // Start a transaction
      const { data, error } = await supabase.rpc('update_help_request_with_history', {
        request_id: requestId,
        new_status: status,
        user_id: userId,
        old_data: currentRequest,
        new_data: { ...currentRequest, status },
        action_notes: `Status changed to ${status}`
      });
      
      if (error) throw error;
      
      console.log('Help request status updated successfully:', data);
      
      // Update local state immediately
      useRealTimeStore.getState().updateHelpRequest(requestId, { status });
      
      return data;
    } catch (error) {
      console.error('Error updating help request status:', error);
      throw error;
    }
  }
  
  /**
   * Creates a help response with real-time updates and notifications
   */
  static async createHelpResponse(responseData: any) {
    try {
      console.log('Creating help response with real-time sync:', responseData);
      
      // Start a transaction
      const { data, error } = await supabase.rpc('create_help_response_with_notification', {
        request_id: responseData.request_id,
        helper_id: responseData.helper_id,
        message: responseData.message || '',
        response_status: responseData.status || 'pending'
      });
      
      if (error) throw error;
      
      console.log('Help response created successfully with notification:', data);
      
      // Fetch the complete response with relationships
      const { data: completeResponse, error: fetchError } = await supabase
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
        .eq('id', data.response_id)
        .single();
      
      if (fetchError) throw fetchError;
      
      // Update local state immediately
      if (completeResponse) {
        useRealTimeStore.getState().addHelpResponse(completeResponse);
      }
      
      return completeResponse;
    } catch (error) {
      console.error('Error creating help response:', error);
      throw error;
    }
  }
  
  /**
   * Completes a help request with proper status updates and notifications
   */
  static async completeHelpRequest(requestId: string, userId: string, feedback?: string) {
    try {
      console.log(`Completing help request ${requestId}`);
      
      // Start a transaction
      const { data, error } = await supabase.rpc('complete_help_request', {
        request_id: requestId,
        user_id: userId,
        feedback_text: feedback || ''
      });
      
      if (error) throw error;
      
      console.log('Help request completed successfully:', data);
      
      // Update local state immediately
      useRealTimeStore.getState().updateHelpRequest(requestId, { 
        status: 'completed',
        updated_at: new Date().toISOString()
      });
      
      return data;
    } catch (error) {
      console.error('Error completing help request:', error);
      throw error;
    }
  }
  
  /**
   * Cancels a help request with proper status updates and notifications
   */
  static async cancelHelpRequest(requestId: string, userId: string, reason?: string) {
    try {
      console.log(`Cancelling help request ${requestId}`);
      
      // Start a transaction
      const { data, error } = await supabase.rpc('cancel_help_request', {
        request_id: requestId,
        user_id: userId,
        cancel_reason: reason || ''
      });
      
      if (error) throw error;
      
      console.log('Help request cancelled successfully:', data);
      
      // Update local state immediately
      useRealTimeStore.getState().updateHelpRequest(requestId, { 
        status: 'cancelled',
        updated_at: new Date().toISOString()
      });
      
      return data;
    } catch (error) {
      console.error('Error cancelling help request:', error);
      throw error;
    }
  }
  
  /**
   * Marks a notification as read with real-time updates
   */
  static async markNotificationAsRead(notificationId: string) {
    try {
      console.log(`Marking notification ${notificationId} as read`);
      
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
      
      if (error) throw error;
      
      // Update local state immediately
      useRealTimeStore.getState().markNotificationAsRead(notificationId);
      
      return true;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }
  
  /**
   * Creates a system notification with real-time updates
   */
  static async createSystemNotification(userId: string, title: string, message: string, data?: any) {
    try {
      console.log(`Creating system notification for user ${userId}`);
      
      const { data: notification, error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          type: 'system',
          title,
          message,
          data: data || {},
          is_read: false
        })
        .select()
        .single();
      
      if (error) throw error;
      
      console.log('System notification created:', notification);
      
      // Update local state if this is for the current user
      const { data: { user } } = await supabase.auth.getUser();
      if (user && user.id === userId) {
        useRealTimeStore.getState().addNotification(notification);
      }
      
      return notification;
    } catch (error) {
      console.error('Error creating system notification:', error);
      throw error;
    }
  }
  
  /**
   * Sends emergency alerts to users in a specific area
   */
  static async sendEmergencyAlert(area: string, message: string, category: string) {
    try {
      console.log(`Sending emergency alert to users in ${area}`);
      
      // This would typically use a database function to efficiently notify many users
      const { data, error } = await supabase.rpc('send_emergency_alert_v2', {
        alert_area: area,
        alert_message: message,
        alert_category: category
      });
      
      if (error) throw error;
      
      console.log('Emergency alert sent successfully:', data);
      return data;
    } catch (error) {
      console.error('Error sending emergency alert:', error);
      throw error;
    }
  }
}