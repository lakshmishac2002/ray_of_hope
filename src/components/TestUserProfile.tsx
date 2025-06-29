import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Database, 
  CheckCircle, 
  XCircle, 
  RefreshCw, 
  Eye, 
  AlertTriangle,
  Clock,
  Shield
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, getUserProfile } from '../lib/supabase';

interface TestResult {
  step: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  data?: any;
  timestamp: string;
}

const TestUserProfile: React.FC = () => {
  const { user, profile, signUp, signIn, signOut } = useAuth();
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [testUser, setTestUser] = useState({
    email: `test.user.${Date.now()}@rayofhope.test`,
    password: 'TestPassword123!',
    name: 'Test User Profile',
    phone: '+91 98765 43210',
    role: 'both' as const
  });

  const addTestResult = (step: string, status: 'pending' | 'success' | 'error', message: string, data?: any) => {
    const result: TestResult = {
      step,
      status,
      message,
      data,
      timestamp: new Date().toISOString()
    };
    
    setTestResults(prev => {
      const existing = prev.findIndex(r => r.step === step);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = result;
        return updated;
      }
      return [...prev, result];
    });
    
    console.log(`[TEST] ${step}: ${status.toUpperCase()} - ${message}`, data);
  };

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const runComprehensiveTest = async () => {
    setIsRunning(true);
    setTestResults([]);
    
    try {
      // Step 1: Check initial state
      addTestResult('Initial State', 'pending', 'Checking initial authentication state...');
      await delay(500);
      
      if (user) {
        addTestResult('Initial State', 'success', `Already logged in as: ${user.email}`, { userId: user.id });
        
        // Sign out first to start fresh
        addTestResult('Cleanup', 'pending', 'Signing out current user...');
        await signOut();
        await delay(1000);
        addTestResult('Cleanup', 'success', 'Successfully signed out');
      } else {
        addTestResult('Initial State', 'success', 'No user currently logged in');
      }

      // Step 2: Test Database Connection
      addTestResult('Database Connection', 'pending', 'Testing Supabase connection...');
      try {
        const { data, error } = await supabase.from('user_profiles').select('id').limit(1);
        if (error) throw error;
        addTestResult('Database Connection', 'success', 'Database connection successful', { recordCount: data?.length || 0 });
      } catch (error: any) {
        addTestResult('Database Connection', 'error', `Database connection failed: ${error.message}`);
        return;
      }

      // Step 3: Create New User Account
      addTestResult('User Registration', 'pending', `Creating new user account: ${testUser.email}`);
      try {
        await signUp(testUser.email, testUser.password, {
          name: testUser.name,
          phone: testUser.phone,
          role: testUser.role
        });
        
        await delay(2000); // Wait for profile creation
        addTestResult('User Registration', 'success', 'User account created successfully');
      } catch (error: any) {
        if (error.message.includes('User already registered')) {
          addTestResult('User Registration', 'error', 'User already exists, trying to sign in instead...');
          
          // Try to sign in with existing user
          try {
            await signIn(testUser.email, testUser.password);
            addTestResult('User Registration', 'success', 'Signed in with existing user');
          } catch (signInError: any) {
            addTestResult('User Registration', 'error', `Failed to sign in: ${signInError.message}`);
            return;
          }
        } else {
          addTestResult('User Registration', 'error', `Registration failed: ${error.message}`);
          return;
        }
      }

      // Step 4: Verify User Authentication
      addTestResult('Authentication Check', 'pending', 'Verifying user authentication...');
      await delay(1000);
      
      const { data: { user: currentUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !currentUser) {
        addTestResult('Authentication Check', 'error', 'User not authenticated after registration');
        return;
      }
      
      addTestResult('Authentication Check', 'success', 'User successfully authenticated', {
        userId: currentUser.id,
        email: currentUser.email,
        createdAt: currentUser.created_at
      });

      // Step 5: Check Profile Creation in Database
      addTestResult('Profile Database Check', 'pending', 'Checking if user profile was created in database...');
      try {
        const profileData = await getUserProfile(currentUser.id);
        
        if (profileData) {
          addTestResult('Profile Database Check', 'success', 'User profile found in database', {
            profileId: profileData.id,
            name: profileData.name,
            phone: profileData.phone,
            role: profileData.role,
            isVerified: profileData.is_verified,
            createdAt: profileData.created_at
          });
        } else {
          addTestResult('Profile Database Check', 'error', 'User profile not found in database');
          
          // Try to create profile manually
          addTestResult('Manual Profile Creation', 'pending', 'Attempting to create profile manually...');
          try {
            const { data: manualProfile, error: createError } = await supabase
              .from('user_profiles')
              .insert({
                id: currentUser.id,
                name: testUser.name,
                phone: testUser.phone,
                role: testUser.role,
                is_verified: false
              })
              .select()
              .single();
            
            if (createError) throw createError;
            addTestResult('Manual Profile Creation', 'success', 'Profile created manually', manualProfile);
          } catch (createError: any) {
            addTestResult('Manual Profile Creation', 'error', `Failed to create profile: ${createError.message}`);
          }
        }
      } catch (error: any) {
        addTestResult('Profile Database Check', 'error', `Error checking profile: ${error.message}`);
      }

      // Step 6: Test Profile Update
      addTestResult('Profile Update Test', 'pending', 'Testing profile update functionality...');
      try {
        const updatedData = {
          bio: 'This is a test bio updated at ' + new Date().toLocaleString(),
          location: 'Test City, Test State',
          emergency_contact: '+91 87654 32109'
        };

        const { data: updatedProfile, error: updateError } = await supabase
          .from('user_profiles')
          .update(updatedData)
          .eq('id', currentUser.id)
          .select()
          .single();

        if (updateError) throw updateError;
        
        addTestResult('Profile Update Test', 'success', 'Profile updated successfully', {
          updatedFields: updatedData,
          updatedProfile: updatedProfile
        });
      } catch (error: any) {
        addTestResult('Profile Update Test', 'error', `Profile update failed: ${error.message}`);
      }

      // Step 7: Test Context State
      addTestResult('Context State Check', 'pending', 'Checking authentication context state...');
      await delay(1000);
      
      if (user && profile) {
        addTestResult('Context State Check', 'success', 'Authentication context properly updated', {
          contextUser: {
            id: user.id,
            email: user.email
          },
          contextProfile: {
            id: profile.id,
            name: profile.name,
            phone: profile.phone,
            role: profile.role
          }
        });
      } else {
        addTestResult('Context State Check', 'error', 'Authentication context not properly updated', {
          hasUser: !!user,
          hasProfile: !!profile
        });
      }

      // Step 8: Test Database Policies
      addTestResult('Database Policies Test', 'pending', 'Testing Row Level Security policies...');
      try {
        // Test reading own profile
        const { data: ownProfile, error: ownError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', currentUser.id)
          .single();

        if (ownError) throw ownError;
        
        // Test reading other profiles (should work for authenticated users)
        const { data: otherProfiles, error: otherError } = await supabase
          .from('user_profiles')
          .select('id, name, role')
          .neq('id', currentUser.id)
          .limit(1);

        if (otherError) throw otherError;
        
        addTestResult('Database Policies Test', 'success', 'RLS policies working correctly', {
          canReadOwnProfile: !!ownProfile,
          canReadOtherProfiles: !!otherProfiles
        });
      } catch (error: any) {
        addTestResult('Database Policies Test', 'error', `RLS policy test failed: ${error.message}`);
      }

      // Step 9: Final Verification
      addTestResult('Final Verification', 'pending', 'Running final verification checks...');
      
      const finalChecks = {
        userAuthenticated: !!user,
        profileExists: !!profile,
        profileInDatabase: false,
        dataConsistency: false
      };

      try {
        const dbProfile = await getUserProfile(currentUser.id);
        finalChecks.profileInDatabase = !!dbProfile;
        finalChecks.dataConsistency = !!(dbProfile && profile && dbProfile.id === profile.id);
        
        const allPassed = Object.values(finalChecks).every(check => check === true);
        
        addTestResult('Final Verification', allPassed ? 'success' : 'error', 
          allPassed ? 'All tests passed successfully!' : 'Some tests failed', 
          finalChecks
        );
      } catch (error: any) {
        addTestResult('Final Verification', 'error', `Final verification failed: ${error.message}`);
      }

    } catch (error: any) {
      addTestResult('Test Error', 'error', `Unexpected error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'error': return <XCircle className="h-5 w-5 text-red-600" />;
      case 'pending': return <Clock className="h-5 w-5 text-yellow-600 animate-pulse" />;
      default: return <AlertTriangle className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'border-l-green-500 bg-green-50';
      case 'error': return 'border-l-red-500 bg-red-50';
      case 'pending': return 'border-l-yellow-500 bg-yellow-50';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-2xl shadow-lg p-8">
        {/* Header */}
        <div className="flex items-center space-x-3 mb-6">
          <Database className="h-8 w-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">User Profile Database Test</h1>
            <p className="text-gray-600">Test user registration, authentication, and database integration</p>
          </div>
        </div>

        {/* Current State */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <User className="h-5 w-5 text-gray-600" />
              <span className="font-medium text-gray-900">Authentication</span>
            </div>
            <p className="text-sm text-gray-600">
              {user ? `Logged in as: ${user.email}` : 'Not logged in'}
            </p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Shield className="h-5 w-5 text-gray-600" />
              <span className="font-medium text-gray-900">Profile</span>
            </div>
            <p className="text-sm text-gray-600">
              {profile ? `Profile: ${profile.name}` : 'No profile loaded'}
            </p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Database className="h-5 w-5 text-gray-600" />
              <span className="font-medium text-gray-900">Database</span>
            </div>
            <p className="text-sm text-gray-600">
              {profile?.id ? `DB ID: ${profile.id.slice(0, 8)}...` : 'No DB connection'}
            </p>
          </div>
        </div>

        {/* Test Configuration */}
        <div className="bg-blue-50 p-4 rounded-lg mb-6">
          <h3 className="font-semibold text-blue-900 mb-2">Test User Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-blue-800">Email:</span>
              <span className="ml-2 text-blue-700">{testUser.email}</span>
            </div>
            <div>
              <span className="font-medium text-blue-800">Name:</span>
              <span className="ml-2 text-blue-700">{testUser.name}</span>
            </div>
            <div>
              <span className="font-medium text-blue-800">Phone:</span>
              <span className="ml-2 text-blue-700">{testUser.phone}</span>
            </div>
            <div>
              <span className="font-medium text-blue-800">Role:</span>
              <span className="ml-2 text-blue-700">{testUser.role}</span>
            </div>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex space-x-4 mb-6">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={runComprehensiveTest}
            disabled={isRunning}
            className="bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:cursor-not-allowed"
          >
            {isRunning ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin" />
                <span>Running Tests...</span>
              </>
            ) : (
              <>
                <Database className="h-5 w-5" />
                <span>Run Comprehensive Test</span>
              </>
            )}
          </motion.button>

          <button
            onClick={clearResults}
            disabled={isRunning}
            className="bg-gray-500 hover:bg-gray-600 disabled:bg-gray-300 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:cursor-not-allowed"
          >
            Clear Results
          </button>
        </div>

        {/* Test Results */}
        {testResults.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Test Results</h3>
            
            <div className="space-y-3">
              {testResults.map((result, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`border-l-4 p-4 rounded-lg ${getStatusColor(result.status)}`}
                >
                  <div className="flex items-start space-x-3">
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-medium text-gray-900">{result.step}</h4>
                        <span className="text-xs text-gray-500">
                          {new Date(result.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mb-2">{result.message}</p>
                      
                      {result.data && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs text-gray-600 hover:text-gray-800 flex items-center space-x-1">
                            <Eye className="h-3 w-3" />
                            <span>View Data</span>
                          </summary>
                          <pre className="mt-2 text-xs bg-gray-100 p-3 rounded overflow-auto max-h-32">
                            {JSON.stringify(result.data, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Summary */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-2">Test Summary</h4>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {testResults.filter(r => r.status === 'success').length}
                  </div>
                  <div className="text-gray-600">Passed</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {testResults.filter(r => r.status === 'error').length}
                  </div>
                  <div className="text-gray-600">Failed</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {testResults.filter(r => r.status === 'pending').length}
                  </div>
                  <div className="text-gray-600">Pending</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestUserProfile;