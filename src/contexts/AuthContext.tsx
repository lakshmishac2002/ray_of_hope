import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  isVerified: boolean;
  role: 'helper' | 'requester' | 'both';
  verificationData?: any;
  aiVerificationScore?: number;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (userData: Partial<User> & { password: string }) => Promise<void>;
  logout: () => void;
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
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Safely check for existing session
    const checkAuth = async () => {
      try {
        const savedUser = localStorage.getItem('rayOfHopeUser');
        if (savedUser) {
          const parsedUser = JSON.parse(savedUser);
          // Validate user object structure
          if (parsedUser && parsedUser.id && parsedUser.name && parsedUser.email) {
            setUser(parsedUser);
          } else {
            // Clear invalid user data
            localStorage.removeItem('rayOfHopeUser');
          }
        }
      } catch (error) {
        console.error('Error checking auth:', error);
        localStorage.removeItem('rayOfHopeUser');
      } finally {
        setIsLoading(false);
      }
    };
    
    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      // Simulate API call with error handling
      await new Promise((resolve, reject) => {
        setTimeout(() => {
          if (Math.random() > 0.95) { // 5% chance of simulated error
            reject(new Error('Network error'));
          } else {
            resolve(true);
          }
        }, 1000);
      });
      
      const mockUser: User = {
        id: '1',
        name: 'John Doe',
        email,
        isVerified: true,
        role: 'both',
        aiVerificationScore: 0.95
      };
      
      setUser(mockUser);
      localStorage.setItem('rayOfHopeUser', JSON.stringify(mockUser));
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (userData: Partial<User> & { password: string }) => {
    try {
      setIsLoading(true);
      // Simulate API call with error handling
      await new Promise((resolve, reject) => {
        setTimeout(() => {
          if (Math.random() > 0.95) { // 5% chance of simulated error
            reject(new Error('Registration failed'));
          } else {
            resolve(true);
          }
        }, 1000);
      });
      
      const newUser: User = {
        id: Date.now().toString(),
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone,
        isVerified: userData.isVerified || false,
        role: userData.role || 'both',
        verificationData: userData.verificationData,
        aiVerificationScore: userData.verificationData?.confidence || 0
      };
      
      setUser(newUser);
      localStorage.setItem('rayOfHopeUser', JSON.stringify(newUser));
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    try {
      setUser(null);
      localStorage.removeItem('rayOfHopeUser');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const guestAccess = () => {
    try {
      const guestUser: User = {
        id: 'guest-' + Date.now(),
        name: 'Guest User',
        email: '',
        isVerified: false,
        role: 'requester'
      };
      setUser(guestUser);
    } catch (error) {
      console.error('Guest access error:', error);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      login,
      signup,
      logout,
      guestAccess
    }}>
      {children}
    </AuthContext.Provider>
  );
};