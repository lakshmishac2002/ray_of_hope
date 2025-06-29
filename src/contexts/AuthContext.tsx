import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, UserProfile, getUserProfile } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  needsProfileCompletion: boolean;
  signUp: (email: string, password: string, userData: { name: string; phone?: string; role?: string }) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  guestAccess: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [needsProfileCompletion, setNeedsProfileCompletion] = useState(false);

  useEffect(() => {
    // Get initial session with timeout
    const getInitialSession = async () => {
      try {
        console.log('Getting initial session...');
        
        // Add timeout to prevent hanging
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Session timeout')), 5000)
        );
        
        const { data: { session }, error } = await Promise.race([sessionPromise, timeoutPromise]) as any;
        
        if (error) {
          console.error('Error getting initial session:', error);
        } else {
          console.log('Initial session:', session?.user?.id ? 'Found' : 'None');
          setSession(session);
          setUser(session?.user ?? null);
          
          // Load profile in background without blocking
          if (session?.user) {
            loadUserProfile(session.user.id).catch(console.error);
          }
        }
      } catch (error) {
        console.error('Error getting initial session:', error);
      } finally {
        setIsLoading(false);
      }
    };

    getInitialSession();

    // Listen for auth changes with optimized handling
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id);
        
        // Update state immediately for faster UX
        setSession(session);
        setUser(session?.user ?? null);
        
        // Load profile in background
        if (session?.user) {
          loadUserProfile(session.user.id).catch(console.error);
        } else {
          setProfile(null);
          setNeedsProfileCompletion(false);
        }
        
        setIsLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const checkProfileCompletion = (profileData: UserProfile | null) => {
    if (!profileData) {
      setNeedsProfileCompletion(true);
      return;
    }

    // Check if essential profile fields are complete
    const isIncomplete = !profileData.name || 
                       !profileData.location || 
                       !profileData.phone ||
                       !profileData.emergency_contact;
    
    console.log('Profile completion check:', {
      name: !!profileData.name,
      location: !!profileData.location,
      phone: !!profileData.phone,
      emergency_contact: !!profileData.emergency_contact,
      isIncomplete
    });
    
    setNeedsProfileCompletion(isIncomplete);
  };

  const loadUserProfile = async (userId: string) => {
    try {
      console.log('Loading user profile for:', userId);
      
      // Add timeout for profile loading - increased from 3000 to 5000ms
      const profilePromise = getUserProfile(userId);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Profile load timeout')), 5000)
      );
      
      const profileData = await Promise.race([profilePromise, timeoutPromise]) as UserProfile;
      console.log('Profile loaded:', profileData?.name);
      setProfile(profileData);
      
      // Check if profile needs completion
      checkProfileCompletion(profileData);
    } catch (error) {
      console.error('Error loading user profile:', error);
      // Create a minimal profile if loading fails
      const fallbackProfile = {
        id: userId,
        name: 'User',
        role: 'both' as const,
        is_verified: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      setProfile(fallbackProfile);
      setNeedsProfileCompletion(true);
    }
  };

  const signUp = async (email: string, password: string, userData: { name: string; phone?: string; role?: string }) => {
    try {
      setIsLoading(true);
      console.log('Starting signup process for:', email);
      
      // First, create the auth user without additional metadata to avoid trigger issues
      const signupPromise = supabase.auth.signUp({
        email,
        password
      });
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Signup timeout')), 10000)
      );
      
      const { data, error } = await Promise.race([signupPromise, timeoutPromise]) as any;

      if (error) {
        throw error;
      }

      console.log('Auth signup successful:', data.user?.id);

      // If user was created successfully, explicitly create the user profile
      if (data.user) {
        try {
          console.log('Creating user profile for:', data.user.id);
          
          const profileData = {
            id: data.user.id,
            name: userData.name,
            phone: userData.phone || null,
            role: (userData.role as 'helper' | 'requester' | 'both') || 'both',
            is_verified: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };

          const { data: profileResult, error: profileError } = await supabase
            .from('user_profiles')
            .insert(profileData)
            .select()
            .single();

          if (profileError) {
            console.error('Error creating user profile:', profileError);
            // If profile creation fails, we should clean up the auth user
            // But for now, we'll continue and let the user try to complete their profile later
            console.warn('Profile creation failed, user may need to complete profile setup');
          } else {
            console.log('User profile created successfully:', profileResult);
            setProfile(profileResult);
            // New users always need to complete their profile
            setNeedsProfileCompletion(true);
          }
        } catch (profileError) {
          console.error('Error in profile creation process:', profileError);
          // Continue with signup even if profile creation fails
          setNeedsProfileCompletion(true);
        }

        // Update state with the new user and session
        if (data.session) {
          setUser(data.user);
          setSession(data.session);
        }
      }
    } catch (error: any) {
      // Check if this is a user already exists error and log appropriately
      if (error.message?.includes('user_already_exists') || error.message?.includes('User already registered')) {
        console.warn('Signup attempt with existing email:', email);
      } else {
        console.error('Signup error:', error);
      }
      throw new Error(error.message || 'Failed to create account');
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      console.log('Starting signin process for:', email);
      
      // Add timeout to signin for faster failure detection
      const signinPromise = supabase.auth.signInWithPassword({
        email,
        password
      });
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Sign in timeout - please check your connection')), 8000)
      );
      
      const { data, error } = await Promise.race([signinPromise, timeoutPromise]) as any;

      if (error) {
        console.error('Signin error details:', {
          message: error.message,
          status: error.status,
          code: error.code,
          email: email
        });
        
        // Enhanced error handling with more specific messages
        let errorMessage = 'Failed to sign in';
        
        if (error.message?.includes('Invalid login credentials') || 
            error.message?.includes('invalid_credentials') ||
            error.code === 'invalid_credentials') {
          errorMessage = `No account found with email "${email}" or the password is incorrect. Please check your credentials or create a new account.`;
        } else if (error.message?.includes('Email not confirmed')) {
          errorMessage = 'Please check your email and click the confirmation link before signing in.';
        } else if (error.message?.includes('Too many requests')) {
          errorMessage = 'Too many login attempts. Please wait a moment and try again.';
        } else if (error.message?.includes('timeout')) {
          errorMessage = 'Sign in is taking too long. Please check your internet connection and try again.';
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        throw new Error(errorMessage);
      }

      console.log('Signin successful:', data.user?.id);

      // Update state immediately for faster UX
      if (data.user && data.session) {
        setUser(data.user);
        setSession(data.session);
        
        // Load profile in background without blocking navigation
        loadUserProfile(data.user.id).catch(console.error);
      }
    } catch (error: any) {
      console.error('Signin error:', error);
      throw error; // Re-throw the error with the enhanced message
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      console.log('Starting signout process...');
      
      // Clear local state immediately for instant UX
      setUser(null);
      setProfile(null);
      setSession(null);
      setNeedsProfileCompletion(false);
      
      // Make API call in background with timeout
      const signOutPromise = supabase.auth.signOut();
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Logout timeout')), 2000)
      );
      
      try {
        await Promise.race([signOutPromise, timeoutPromise]);
        console.log('Logout successful');
      } catch (error) {
        console.warn('Logout API call failed or timed out, but local state cleared:', error);
        // Don't throw error since we already cleared local state
      }
      
    } catch (error: any) {
      console.error('Signout error:', error);
      // Even if there's an error, ensure local state is cleared
      setUser(null);
      setProfile(null);
      setSession(null);
      setNeedsProfileCompletion(false);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    try {
      if (!user) throw new Error('No user logged in');

      console.log('Updating profile for user:', user.id, 'with updates:', updates);

      // Add timeout to profile update
      const updatePromise = supabase
        .from('user_profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id)
        .select()
        .single();
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Profile update timeout')), 5000)
      );
      
      const { data, error } = await Promise.race([updatePromise, timeoutPromise]) as any;

      if (error) {
        console.error('Profile update error:', error);
        throw error;
      }
      
      console.log('Profile updated successfully:', data);
      setProfile(data);
      
      // Check if profile is now complete
      checkProfileCompletion(data);
      
      return data;
    } catch (error: any) {
      console.error('Profile update error:', error);
      throw new Error(error.message || 'Failed to update profile');
    }
  };

  const guestAccess = () => {
    console.log('Creating guest access...');
    
    // For emergency access, we'll create a temporary guest state
    const guestUser = {
      id: 'guest-' + Date.now(),
      email: 'guest@rayofhope.com',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      aud: 'authenticated',
      role: 'authenticated'
    } as User;

    const guestProfile = {
      id: guestUser.id,
      name: 'Guest User',
      role: 'requester' as const,
      is_verified: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setUser(guestUser);
    setProfile(guestProfile);
    setNeedsProfileCompletion(false); // Guests don't need to complete profile
    setIsLoading(false);
    console.log('Guest access created');
  };

  const value = {
    user,
    profile,
    session,
    isLoading,
    needsProfileCompletion,
    signUp,
    signIn,
    signOut,
    updateProfile,
    guestAccess
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};