import { supabase } from '../lib/supabase';

export interface SystemHealth {
  users: {
    total: number;
    new_24h: number;
    active_1h: number;
  };
  requests: {
    total: number;
    new_24h: number;
    pending: number;
    critical_pending: number;
  };
  responses: {
    total: number;
    new_24h: number;
  };
  system: {
    errors_1h: number;
    critical_errors_24h: number;
    status: 'healthy' | 'warning' | 'critical';
  };
  timestamp: string;
}

export interface UserStatistics {
  requests_created: number;
  requests_completed: number;
  help_offered: number;
  help_accepted: number;
  avg_rating: number;
  total_ratings: number;
  last_request_date: string | null;
  last_help_date: string | null;
  completion_rate: number;
  help_success_rate: number;
}

export interface UserSession {
  id: string;
  user_id: string;
  session_token: string;
  ip_address?: string;
  user_agent?: string;
  location_data?: any;
  is_active: boolean;
  last_activity: string;
  created_at: string;
  expires_at: string;
}

export interface SystemLog {
  id: string;
  level: 'info' | 'warning' | 'error' | 'critical';
  category: string;
  message: string;
  user_id?: string;
  metadata: any;
  created_at: string;
}

export interface UserRating {
  id: string;
  rater_id: string;
  rated_user_id: string;
  help_request_id?: string;
  rating: number;
  feedback?: string;
  is_anonymous: boolean;
  created_at: string;
}

export interface EmergencyContact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  relationship?: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

class BackendService {
  // System Health Monitoring
  async getSystemHealth(): Promise<SystemHealth> {
    try {
      const { data, error } = await supabase.rpc('get_system_health');
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error getting system health:', error);
      throw error;
    }
  }

  // User Statistics
  async getUserStatistics(userId: string): Promise<UserStatistics> {
    try {
      const { data, error } = await supabase.rpc('get_user_statistics', {
        target_user_id: userId
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error getting user statistics:', error);
      throw error;
    }
  }

  // Session Management
  async createUserSession(userId: string, sessionToken: string, metadata?: any): Promise<UserSession> {
    try {
      const { data, error } = await supabase
        .from('user_sessions')
        .insert({
          user_id: userId,
          session_token: sessionToken,
          location_data: metadata,
          is_active: true,
          last_activity: new Date().toISOString(),
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating user session:', error);
      throw error;
    }
  }

  async updateUserSession(sessionToken: string, ipAddress?: string, userAgent?: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('update_user_session', {
        session_token: sessionToken,
        user_ip: ipAddress,
        user_agent_string: userAgent
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating user session:', error);
      return false;
    }
  }

  async getUserSessions(userId: string): Promise<UserSession[]> {
    try {
      const { data, error } = await supabase
        .from('user_sessions')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('last_activity', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting user sessions:', error);
      throw error;
    }
  }

  async deactivateSession(sessionId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('user_sessions')
        .update({ is_active: false })
        .eq('id', sessionId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deactivating session:', error);
      return false;
    }
  }

  // System Logging
  async logSystemEvent(
    level: 'info' | 'warning' | 'error' | 'critical',
    category: string,
    message: string,
    userId?: string,
    metadata?: any
  ): Promise<string> {
    try {
      const { data, error } = await supabase.rpc('log_system_event', {
        event_level: level,
        event_category: category,
        event_message: message,
        event_user_id: userId,
        event_metadata: metadata || {}
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error logging system event:', error);
      throw error;
    }
  }

  async getSystemLogs(
    level?: string,
    category?: string,
    limit: number = 100
  ): Promise<SystemLog[]> {
    try {
      let query = supabase
        .from('system_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (level) {
        query = query.eq('level', level);
      }

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting system logs:', error);
      throw error;
    }
  }

  // User Ratings
  async createUserRating(
    ratedUserId: string,
    rating: number,
    helpRequestId?: string,
    feedback?: string,
    isAnonymous: boolean = false
  ): Promise<UserRating> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('user_ratings')
        .insert({
          rater_id: user.id,
          rated_user_id: ratedUserId,
          help_request_id: helpRequestId,
          rating,
          feedback,
          is_anonymous: isAnonymous
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating user rating:', error);
      throw error;
    }
  }

  async getUserRatings(userId: string): Promise<UserRating[]> {
    try {
      const { data, error } = await supabase
        .from('user_ratings')
        .select('*')
        .eq('rated_user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting user ratings:', error);
      throw error;
    }
  }

  // Emergency Contacts
  async createEmergencyContact(
    name: string,
    phone: string,
    relationship?: string,
    isPrimary: boolean = false
  ): Promise<EmergencyContact> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // If setting as primary, unset other primary contacts
      if (isPrimary) {
        await supabase
          .from('emergency_contacts')
          .update({ is_primary: false })
          .eq('user_id', user.id);
      }

      const { data, error } = await supabase
        .from('emergency_contacts')
        .insert({
          user_id: user.id,
          name,
          phone,
          relationship,
          is_primary: isPrimary
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating emergency contact:', error);
      throw error;
    }
  }

  async getEmergencyContacts(userId: string): Promise<EmergencyContact[]> {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('user_id', userId)
        .order('is_primary', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting emergency contacts:', error);
      throw error;
    }
  }

  async updateEmergencyContact(
    contactId: string,
    updates: Partial<EmergencyContact>
  ): Promise<EmergencyContact> {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', contactId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating emergency contact:', error);
      throw error;
    }
  }

  async deleteEmergencyContact(contactId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('emergency_contacts')
        .delete()
        .eq('id', contactId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting emergency contact:', error);
      return false;
    }
  }

  // Help Request History
  async getHelpRequestHistory(requestId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('help_request_history')
        .select(`
          *,
          user_profiles!help_request_history_user_id_fkey (
            name,
            is_verified
          )
        `)
        .eq('request_id', requestId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting help request history:', error);
      throw error;
    }
  }

  // Location Services
  async getCachedLocation(lat: number, lng: number): Promise<any> {
    try {
      const { data, error } = await supabase.rpc('get_or_cache_location', {
        lat,
        lng
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error getting cached location:', error);
      throw error;
    }
  }

  // Performance Monitoring
  async getPerformanceMetrics(): Promise<any> {
    try {
      const [healthData, recentLogs] = await Promise.all([
        this.getSystemHealth(),
        this.getSystemLogs('error', undefined, 10)
      ]);

      return {
        health: healthData,
        recent_errors: recentLogs,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error getting performance metrics:', error);
      throw error;
    }
  }

  // Cleanup Operations
  async cleanupExpiredSessions(): Promise<number> {
    try {
      const { data, error } = await supabase.rpc('cleanup_expired_sessions');
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error cleaning up expired sessions:', error);
      throw error;
    }
  }

  // Analytics
  async getAnalyticsSummary(days: number = 30): Promise<any> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const [userStats, systemHealth] = await Promise.all([
        user ? this.getUserStatistics(user.id) : null,
        this.getSystemHealth()
      ]);

      return {
        user_stats: userStats,
        system_health: systemHealth,
        period_days: days,
        generated_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error getting analytics summary:', error);
      throw error;
    }
  }
}

export const backendService = new BackendService();