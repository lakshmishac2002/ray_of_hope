import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if we have valid Supabase credentials
const hasValidCredentials = supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'https://your-project-ref.supabase.co' &&
  supabaseAnonKey !== 'your-anon-key-here';

if (!hasValidCredentials) {
  console.warn('⚠️ Supabase credentials not configured. Please click "Connect to Supabase" to set up your project.');
}

// Validate URL format only if we have what appears to be a real URL
if (hasValidCredentials && supabaseUrl) {
  try {
    new URL(supabaseUrl);
  } catch (error) {
    throw new Error(`Invalid Supabase URL format: ${supabaseUrl}`);
  }
}

// Create a mock client for development when credentials are not available
const createMockClient = () => {
  const mockQueryBuilder = {
    eq: () => mockQueryBuilder,
    in: () => mockQueryBuilder,
    not: () => mockQueryBuilder,
    order: () => mockQueryBuilder,
    limit: () => mockQueryBuilder,
    maybeSingle: async () => ({ data: null, error: new Error('Supabase not configured') }),
    single: async () => ({ data: null, error: new Error('Supabase not configured') }),
    then: async () => ({ data: [], error: new Error('Supabase not configured') }),
  };

  const mockInsertBuilder = {
    select: () => ({
      single: async () => ({ data: null, error: new Error('Supabase not configured') }),
      then: async () => ({ data: [], error: new Error('Supabase not configured') }),
    }),
  };

  const mockUpdateBuilder = {
    eq: () => ({
      select: () => ({
        single: async () => ({ data: null, error: new Error('Supabase not configured') }),
      }),
    }),
  };

  return {
    auth: {
      getUser: async () => ({ data: { user: null }, error: new Error('Supabase not configured') }),
      getSession: async () => ({ data: { session: null }, error: new Error('Supabase not configured') }),
      signUp: async () => ({ data: { user: null }, error: new Error('Supabase not configured') }),
      signInWithPassword: async () => ({ data: { user: null }, error: new Error('Supabase not configured') }),
      signOut: async () => ({ error: new Error('Supabase not configured') }),
      onAuthStateChange: (callback: any) => {
        // Return a mock subscription object
        return {
          data: {
            subscription: {
              unsubscribe: () => {},
            },
          },
        };
      },
    },
    from: () => ({
      select: () => mockQueryBuilder,
      insert: () => mockInsertBuilder,
      update: () => mockUpdateBuilder,
    }),
    channel: () => ({
      on: () => ({
        subscribe: () => {},
      }),
    }),
    removeChannel: () => {},
    storage: {
      from: () => ({
        upload: async () => ({ error: new Error('Supabase not configured') }),
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
      }),
    },
  };
};

export const supabase = hasValidCredentials 
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: 'pkce'
      },
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      },
      global: {
        headers: {
          'x-client-info': 'ray-of-hope@1.0.0'
        },
        fetch: (url, options = {}) => {
          // Add timeout and better error handling
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
          
          return fetch(url, {
            ...options,
            signal: controller.signal,
          }).finally(() => {
            clearTimeout(timeoutId);
          }).catch((error) => {
            if (error.name === 'AbortError') {
              throw new Error('Request timeout - please check your internet connection');
            }
            throw error;
          });
        }
      }
    })
  : createMockClient() as any;

// Export a flag to check if Supabase is properly configured
export const isSupabaseConfigured = hasValidCredentials;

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
      help_category: 'emergency' | 'medical' | 'disaster' | 'community';
      help_urgency: 'low' | 'medium' | 'high' | 'critical';
      help_status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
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
  category: Database['public']['Enums']['help_category'];
  urgency: Database['public']['Enums']['help_urgency'];
  status: Database['public']['Enums']['help_status'];
  location_lat?: number;
  location_lng?: number;
  location_address?: string;
  contact_method: string;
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
  status: string;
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

// Enhanced helper functions with better error handling and performance
export const getCurrentUser = async () => {
  if (!isSupabaseConfigured) {
    return null;
  }
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
  } catch (error) {
    console.error('Error getting current user:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to connect to authentication service. Please check your internet connection.');
    }
    throw error;
  }
};

export const getUserProfile = async (userId: string) => {
  if (!isSupabaseConfigured) {
    return null;
  }
  
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select(`
        id,
        name,
        phone,
        bio,
        location,
        emergency_contact,
        role,
        is_verified,
        verification_data,
        ai_verification_score,
        profile_picture_url,
        created_at,
        updated_at
      `)
      .eq('id', userId)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting user profile:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to load user profile. Please check your internet connection.');
    }
    throw error;
  }
};

export const createUserProfile = async (profileData: Database['public']['Tables']['user_profiles']['Insert']) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured. Please connect to Supabase first.');
  }
  
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .insert(profileData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating user profile:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to create user profile. Please check your internet connection.');
    }
    throw error;
  }
};

export const updateUserProfile = async (userId: string, updates: Partial<UserProfile>) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured. Please connect to Supabase first.');
  }
  
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating user profile:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to update user profile. Please check your internet connection.');
    }
    throw error;
  }
};

export const createHelpRequest = async (request: Database['public']['Tables']['help_requests']['Insert']) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured. Please connect to Supabase first.');
  }
  
  try {
    const { data, error } = await supabase
      .from('help_requests')
      .insert(request)
      .select(`
        *,
        user_profiles!help_requests_user_id_fkey (
          name,
          is_verified
        )
      `)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating help request:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to create help request. Please check your internet connection.');
    }
    throw error;
  }
};

export const getHelpRequests = async (filters?: {
  category?: string;
  urgency?: string;
  status?: string;
  limit?: number;
  userId?: string;
}) => {
  if (!isSupabaseConfigured) {
    return [];
  }
  
  try {
    let query = supabase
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
          user_profiles!help_responses_helper_id_fkey (
            name,
            is_verified
          )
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

    if (filters?.userId) {
      query = query.eq('user_id', filters.userId);
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error getting help requests:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to load help requests. Please check your internet connection.');
    }
    throw error;
  }
};

export const createHelpResponse = async (response: Database['public']['Tables']['help_responses']['Insert']) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured. Please connect to Supabase first.');
  }
  
  try {
    const { data, error } = await supabase
      .from('help_responses')
      .insert(response)
      .select(`
        *,
        help_requests!help_responses_request_id_fkey (
          title,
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
    console.error('Error creating help response:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to create help response. Please check your internet connection.');
    }
    throw error;
  }
};

export const getNotifications = async (userId: string, limit = 50) => {
  if (!isSupabaseConfigured) {
    return [];
  }
  
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error getting notifications:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to load notifications. Please check your internet connection.');
    }
    throw error;
  }
};

export const createNotification = async (notification: Database['public']['Tables']['notifications']['Insert']) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured. Please connect to Supabase first.');
  }
  
  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert(notification)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating notification:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to create notification. Please check your internet connection.');
    }
    throw error;
  }
};

export const markNotificationAsRead = async (notificationId: string) => {
  if (!isSupabaseConfigured) {
    return;
  }
  
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
    
    if (error) throw error;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to update notification. Please check your internet connection.');
    }
    throw error;
  }
};

export const updateHelpRequestStatus = async (requestId: string, status: Database['public']['Enums']['help_status']) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured. Please connect to Supabase first.');
  }
  
  try {
    const { data, error } = await supabase
      .from('help_requests')
      .update({ 
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', requestId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating help request status:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to update help request status. Please check your internet connection.');
    }
    throw error;
  }
};

// Real-time subscriptions with better error handling
export const subscribeToHelpRequests = (callback: (payload: any) => void) => {
  if (!isSupabaseConfigured) {
    return { unsubscribe: () => {} };
  }
  
  return supabase
    .channel('help_requests_changes')
    .on('postgres_changes', 
      { 
        event: '*', 
        schema: 'public', 
        table: 'help_requests' 
      }, 
      (payload) => {
        try {
          callback(payload);
        } catch (error) {
          console.error('Error in help requests subscription callback:', error);
        }
      }
    )
    .subscribe((status) => {
      console.log('Help requests subscription status:', status);
      if (status === 'SUBSCRIPTION_ERROR') {
        console.error('Failed to subscribe to help requests changes');
      }
    });
};

export const subscribeToNotifications = (userId: string, callback: (payload: any) => void) => {
  if (!isSupabaseConfigured) {
    return { unsubscribe: () => {} };
  }
  
  return supabase
    .channel(`notifications_${userId}`)
    .on('postgres_changes', 
      { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      }, 
      (payload) => {
        try {
          callback(payload);
        } catch (error) {
          console.error('Error in notifications subscription callback:', error);
        }
      }
    )
    .subscribe((status) => {
      console.log('Notifications subscription status:', status);
      if (status === 'SUBSCRIPTION_ERROR') {
        console.error('Failed to subscribe to notifications');
      }
    });
};

export const subscribeToHelpResponses = (requestId: string, callback: (payload: any) => void) => {
  if (!isSupabaseConfigured) {
    return { unsubscribe: () => {} };
  }
  
  return supabase
    .channel(`help_responses_${requestId}`)
    .on('postgres_changes', 
      { 
        event: '*', 
        schema: 'public', 
        table: 'help_responses',
        filter: `request_id=eq.${requestId}`
      }, 
      (payload) => {
        try {
          callback(payload);
        } catch (error) {
          console.error('Error in help responses subscription callback:', error);
        }
      }
    )
    .subscribe((status) => {
      console.log('Help responses subscription status:', status);
      if (status === 'SUBSCRIPTION_ERROR') {
        console.error('Failed to subscribe to help responses');
      }
    });
};

// Analytics and reporting functions
export const getHelpRequestAnalytics = async (userId?: string) => {
  if (!isSupabaseConfigured) {
    return {
      totalRequests: 0,
      byCategory: {},
      byUrgency: {},
      byStatus: {},
      recentActivity: []
    };
  }
  
  try {
    let query = supabase
      .from('help_requests')
      .select('category, urgency, status, created_at');

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) throw error;

    const requestData = data || [];

    // Process analytics data
    const analytics = {
      totalRequests: requestData.length,
      byCategory: requestData.reduce((acc: any, req) => {
        acc[req.category] = (acc[req.category] || 0) + 1;
        return acc;
      }, {}),
      byUrgency: requestData.reduce((acc: any, req) => {
        acc[req.urgency] = (acc[req.urgency] || 0) + 1;
        return acc;
      }, {}),
      byStatus: requestData.reduce((acc: any, req) => {
        acc[req.status] = (acc[req.status] || 0) + 1;
        return acc;
      }, {}),
      recentActivity: requestData.slice(0, 10)
    };

    return analytics;
  } catch (error) {
    console.error('Error getting help request analytics:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to load analytics. Please check your internet connection.');
    }
    throw error;
  }
};

// Connection health check
export const checkConnection = async () => {
  if (!isSupabaseConfigured) {
    return false;
  }
  
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('id')
      .limit(1);
    
    return !error;
  } catch (error) {
    console.error('Connection check failed:', error);
    return false;
  }
};

// Batch operations for better performance
export const batchCreateNotifications = async (notifications: Database['public']['Tables']['notifications']['Insert'][]) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured. Please connect to Supabase first.');
  }
  
  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert(notifications)
      .select();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error batch creating notifications:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to create notifications. Please check your internet connection.');
    }
    throw error;
  }
};

// Search functionality
export const searchHelpRequests = async (searchTerm: string, filters?: {
  category?: string;
  urgency?: string;
  location?: string;
}) => {
  if (!isSupabaseConfigured) {
    return [];
  }
  
  try {
    let query = supabase
      .from('help_requests')
      .select(`
        *,
        user_profiles!help_requests_user_id_fkey (
          name,
          is_verified,
          location
        )
      `)
      .or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,location_address.ilike.%${searchTerm}%`)
      .in('status', ['pending', 'in_progress'])
      .order('created_at', { ascending: false });

    if (filters?.category) {
      query = query.eq('category', filters.category);
    }
    
    if (filters?.urgency) {
      query = query.eq('urgency', filters.urgency);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error searching help requests:', error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error('Unable to search help requests. Please check your internet connection.');
    }
    throw error;
  }
};

// Simplified profile picture upload function - assumes 'user-uploads' bucket already exists
export const uploadProfilePicture = async (userId: string, file: File) => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured. Please connect to Supabase first.');
  }
  
  try {
    // Validate file
    if (!file.type.startsWith('image/')) {
      throw new Error('Please select a valid image file');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image size should be less than 5MB');
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    const filePath = `profile-pictures/${fileName}`;
    
    // Upload the file to Supabase Storage (assumes 'user-uploads' bucket exists)
    const { error: uploadError } = await supabase.storage
      .from('user-uploads')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });
      
    if (uploadError) {
      console.error('Upload error:', uploadError);
      
      // Provide helpful error messages based on the error type
      if (uploadError.message.includes('Bucket not found')) {
        throw new Error('Storage bucket is not configured. Please contact support.');
      }
      
      if (uploadError.message.includes('already exists')) {
        throw new Error('A file with this name already exists. Please try again.');
      }
      
      if (uploadError.message.includes('fetch')) {
        throw new Error('Unable to upload image. Please check your internet connection.');
      }
      
      throw new Error(`Failed to upload image: ${uploadError.message}`);
    }
    
    // Get the public URL
    const { data: { publicUrl } } = supabase.storage
      .from('user-uploads')
      .getPublicUrl(filePath);
      
    // Update the user profile with the new picture URL
    const { data, error: updateError } = await supabase
      .from('user_profiles')
      .update({ 
        profile_picture_url: publicUrl,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();
      
    if (updateError) {
      console.error('Profile update error:', updateError);
      if (updateError.message.includes('fetch')) {
        throw new Error('Unable to update profile picture. Please check your internet connection.');
      }
      throw new Error(`Failed to update profile: ${updateError.message}`);
    }
    
    return { publicUrl, profile: data };
  } catch (error) {
    console.error('Error uploading profile picture:', error);
    throw error;
  }
};