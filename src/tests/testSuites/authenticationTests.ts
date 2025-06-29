import { TestSuite, TestCase, TestResult } from '../TestRunner';
import { supabase } from '../../lib/supabase';

export const authenticationTestSuite: TestSuite = {
  name: 'Authentication',
  description: 'Tests for user authentication and session management',
  tests: [
    {
      id: 'auth-connection',
      name: 'Database Connection',
      category: 'Authentication',
      description: 'Verify Supabase connection is working',
      execute: async (): Promise<TestResult> => {
        try {
          const { data, error } = await supabase
            .from('user_profiles')
            .select('id')
            .limit(1);

          if (error) throw error;

          return {
            testId: 'auth-connection',
            status: 'passed',
            message: 'Database connection successful',
            duration: 0,
            details: { recordsFound: data?.length || 0 },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'auth-connection',
            status: 'failed',
            message: `Connection failed: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 5000
    },
    {
      id: 'auth-signup',
      name: 'User Registration',
      category: 'Authentication',
      description: 'Test user registration process',
      dependencies: ['auth-connection'],
      execute: async (): Promise<TestResult> => {
        const testEmail = `test.${Date.now()}@rayofhope.test`;
        const testPassword = 'TestPassword123!';

        try {
          const { data, error } = await supabase.auth.signUp({
            email: testEmail,
            password: testPassword
          });

          if (error) throw error;

          if (!data.user) {
            throw new Error('No user returned from signup');
          }

          return {
            testId: 'auth-signup',
            status: 'passed',
            message: 'User registration successful',
            duration: 0,
            details: { 
              userId: data.user.id,
              email: testEmail,
              hasSession: !!data.session
            },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'auth-signup',
            status: 'failed',
            message: `Registration failed: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 10000
    },
    {
      id: 'auth-signin',
      name: 'User Sign In',
      category: 'Authentication',
      description: 'Test user sign in process',
      dependencies: ['auth-signup'],
      execute: async (): Promise<TestResult> => {
        // Use a known test account or create one
        const testEmail = 'test.user@rayofhope.test';
        const testPassword = 'TestPassword123!';

        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: testEmail,
            password: testPassword
          });

          if (error) throw error;

          if (!data.user || !data.session) {
            throw new Error('No user or session returned from signin');
          }

          return {
            testId: 'auth-signin',
            status: 'passed',
            message: 'User sign in successful',
            duration: 0,
            details: { 
              userId: data.user.id,
              email: testEmail,
              sessionValid: !!data.session
            },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'auth-signin',
            status: 'failed',
            message: `Sign in failed: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 10000
    },
    {
      id: 'auth-invalid-credentials',
      name: 'Invalid Credentials Rejection',
      category: 'Authentication',
      description: 'Test that invalid credentials are properly rejected',
      execute: async (): Promise<TestResult> => {
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: 'invalid@email.com',
            password: 'wrongpassword'
          });

          if (!error) {
            return {
              testId: 'auth-invalid-credentials',
              status: 'failed',
              message: 'Invalid credentials should have been rejected',
              duration: 0,
              timestamp: new Date()
            };
          }

          return {
            testId: 'auth-invalid-credentials',
            status: 'passed',
            message: 'Invalid credentials correctly rejected',
            duration: 0,
            details: { errorCode: error.message },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'auth-invalid-credentials',
            status: 'passed',
            message: 'Invalid credentials correctly rejected',
            duration: 0,
            details: { error: (error as Error).message },
            timestamp: new Date()
          };
        }
      },
      timeout: 5000
    },
    {
      id: 'auth-session-persistence',
      name: 'Session Persistence',
      category: 'Authentication',
      description: 'Test that user sessions persist correctly',
      dependencies: ['auth-signin'],
      execute: async (): Promise<TestResult> => {
        try {
          const { data: { session }, error } = await supabase.auth.getSession();

          if (error) throw error;

          return {
            testId: 'auth-session-persistence',
            status: session ? 'passed' : 'failed',
            message: session ? 'Session persistence working' : 'No active session found',
            duration: 0,
            details: { 
              hasSession: !!session,
              userId: session?.user?.id,
              expiresAt: session?.expires_at
            },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'auth-session-persistence',
            status: 'failed',
            message: `Session check failed: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 5000
    }
  ]
};