import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

// Database types
export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<UserProfile, 'id' | 'created_at'>>;
      };
      help_requests: {
        Row: HelpRequest;
        Insert: Omit<HelpRequest, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<HelpRequest, 'id' | 'created_at'>>;
      };
      help_responses: {
        Row: HelpResponse;
        Insert: Omit<HelpResponse, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<HelpResponse, 'id' | 'created_at'>>;
      };
      notifications: {
        Row: SupabaseNotification;
        Insert: Omit<SupabaseNotification, 'id' | 'created_at'>;
        Update: Partial<Omit<SupabaseNotification, 'id' | 'created_at'>>;
      };
    };
    Enums: {
      user_role: 'helper' | 'requester' | 'both';
      request_category: 'emergency' | 'medical' | 'disaster' | 'community';
      request_urgency: 'low' | 'medium' | 'high' | 'critical';
      request_status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
      contact_method: 'app' | 'phone' | 'both';
      response_status: 'offered' | 'accepted' | 'declined' | 'completed';
      notification_type: 'help_request' | 'help_response' | 'emergency_alert' | 'system';
    };
  };
}

export interface UserProfile {
  id: string;
  name: string;
  phone?: string;
  bio?: string;
  location?: string;
  emergency_contact?: string;
  role: Database['public']['Enums']['user_role'];
  is_verified: boolean;
  verification_data?: any;
  ai_verification_score?: number;
  profile_picture_url?: string;
  created_at: string;
  updated_at: string;
}

export interface HelpRequest {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: Database['public']['Enums']['request_category'];
  urgency: Database['public']['Enums']['request_urgency'];
  status: Database['public']['Enums']['request_status'];
  location_lat?: number;
  location_lng?: number;
  location_address?: string;
  contact_method: Database['public']['Enums']['contact_method'];
  is_anonymous: boolean;
  max_helpers: number;
  attachments?: any[];
  created_at: string;
  updated_at: string;
  expires_at?: string;
}

export interface HelpResponse {
  id: string;
  request_id: string;
  helper_id: string;
  status: Database['public']['Enums']['response_status'];
  message?: string;
  estimated_arrival?: string;
  created_at: string;
  updated_at: string;
}

export interface SupabaseNotification {
  id: string;
  user_id: string;
  type: Database['public']['Enums']['notification_type'];
  title: string;
  message: string;
  data?: any;
  is_read: boolean;
  created_at: string;
}

// Helper functions for common operations
export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
};

export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (error) throw error;
  return data;
};

export const updateUserProfile = async (userId: string, updates: Partial<UserProfile>) => {
  // Use the database function for better security and validation
  const { data, error } = await supabase.rpc('update_user_profile', {
    profile_id: userId,
    profile_name: updates.name,
    profile_phone: updates.phone,
    profile_bio: updates.bio,
    profile_location: updates.location,
    profile_emergency_contact: updates.emergency_contact
  });

  if (error) throw error;
  return data;
};

export const createHelpRequest = async (request: Database['public']['Tables']['help_requests']['Insert']) => {
  const { data, error } = await supabase
    .from('help_requests')
    .insert(request)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const getHelpRequests = async (filters?: {
  category?: string;
  urgency?: string;
  status?: string;
  limit?: number;
}) => {
  let query = supabase
    .from('help_requests')
    .select(`
      *,
      user_profiles!help_requests_user_id_fkey (
        name,
        is_verified
      )
    `)
    .order('created_at', { ascending: false });

  if (filters?.category) {
    query = query.eq('category', filters.category);
  }
  
  if (filters?.urgency) {
    query = query.eq('urgency', filters.urgency);
  }
  
  if (filters?.status) {
    query = query.eq('status', filters.status);
  } else {
    query = query.in('status', ['pending', 'in_progress']);
  }
  
  if (filters?.limit) {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

export const createHelpResponse = async (response: Database['public']['Tables']['help_responses']['Insert']) => {
  const { data, error } = await supabase
    .from('help_responses')
    .insert(response)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const getNotifications = async (userId: string, limit = 50) => {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  
  if (error) throw error;
  return data;
};

export const markNotificationAsRead = async (notificationId: string) => {
  const { error } = await supabase.rpc('mark_notification_read', {
    notification_id: notificationId
  });
  
  if (error) throw error;
};

// Real-time subscriptions
export const subscribeToHelpRequests = (callback: (payload: any) => void) => {
  return supabase
    .channel('help_requests_changes')
    .on('postgres_changes', 
      { 
        event: '*', 
        schema: 'public', 
        table: 'help_requests' 
      }, 
      callback
    )
    .subscribe();
};

export const subscribeToNotifications = (userId: string, callback: (payload: any) => void) => {
  return supabase
    .channel(`notifications_${userId}`)
    .on('postgres_changes', 
      { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      }, 
      callback
    )
    .subscribe();
};