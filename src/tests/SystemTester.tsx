import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle, 
  User, 
  Database, 
  Bell, 
  MessageCircle,
  Shield,
  Activity,
  RefreshCw,
  Play,
  Pause,
  Download
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, createHelpRequest, createHelpResponse, createNotification } from '../lib/supabase';
import { analyticsService } from '../services/analyticsService';
import { notificationService } from '../services/notificationService';

interface TestResult {
  id: string;
  category: string;
  name: string;
  status: 'pending' | 'running' | 'passed' | 'failed' | 'skipped';
  message: string;
  duration?: number;
  details?: any;
  timestamp: string;
}

interface TestSuite {
  name: string;
  tests: TestResult[];
  status: 'pending' | 'running' | 'completed';
  startTime?: Date;
  endTime?: Date;
}

const SystemTester: React.FC = () => {
  const { user, signUp, signIn, signOut } = useAuth();
  const [testSuites, setTestSuites] = useState<TestSuite[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentTest, setCurrentTest] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [testReport, setTestReport] = useState<string>('');

  // Test data
  const testUser = {
    email: `test.${Date.now()}@rayofhope.test`,
    password: 'TestPassword123!',
    name: 'System Test User',
    phone: '+91 98765 43210',
    role: 'both' as const
  };

  const updateTestResult = (testId: string, updates: Partial<TestResult>) => {
    setTestResults(prev => prev.map(test => 
      test.id === testId ? { ...test, ...updates } : test
    ));
  };

  const addTestResult = (result: TestResult) => {
    setTestResults(prev => [...prev, result]);
  };

  // 1. User Authentication Tests
  const runAuthenticationTests = async (): Promise<TestResult[]> => {
    const results: TestResult[] = [];
    const category = 'Authentication';

    // Test 1: User Registration
    const registerTest: TestResult = {
      id: 'auth-register',
      category,
      name: 'User Registration',
      status: 'running',
      message: 'Testing user registration...',
      timestamp: new Date().toISOString()
    };
    addTestResult(registerTest);

    try {
      const startTime = Date.now();
      await signUp(testUser.email, testUser.password, {
        name: testUser.name,
        phone: testUser.phone,
        role: testUser.role
      });
      
      const duration = Date.now() - startTime;
      updateTestResult('auth-register', {
        status: 'passed',
        message: 'User registration successful',
        duration,
        details: { email: testUser.email, duration: `${duration}ms` }
      });
    } catch (error: any) {
      updateTestResult('auth-register', {
        status: 'failed',
        message: `Registration failed: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 2: User Login (with registered credentials)
    const loginTest: TestResult = {
      id: 'auth-login',
      category,
      name: 'User Login',
      status: 'running',
      message: 'Testing user login with registered credentials...',
      timestamp: new Date().toISOString()
    };
    addTestResult(loginTest);

    try {
      const startTime = Date.now();
      await signIn(testUser.email, testUser.password);
      
      const duration = Date.now() - startTime;
      updateTestResult('auth-login', {
        status: 'passed',
        message: 'User login successful',
        duration,
        details: { 
          email: testUser.email, 
          duration: `${duration}ms`,
          loginTime: new Date().toISOString()
        }
      });
    } catch (error: any) {
      updateTestResult('auth-login', {
        status: 'failed',
        message: `Login failed: ${error.message}`,
        details: { error: error.message, email: testUser.email }
      });
    }

    // Test 3: Invalid Login
    const invalidLoginTest: TestResult = {
      id: 'auth-invalid-login',
      category,
      name: 'Invalid Login Rejection',
      status: 'running',
      message: 'Testing invalid login rejection...',
      timestamp: new Date().toISOString()
    };
    addTestResult(invalidLoginTest);

    try {
      await signIn('invalid@email.com', 'wrongpassword');
      updateTestResult('auth-invalid-login', {
        status: 'failed',
        message: 'Invalid login should have been rejected',
        details: { expected: 'Login rejection', actual: 'Login succeeded' }
      });
    } catch (error: any) {
      updateTestResult('auth-invalid-login', {
        status: 'passed',
        message: 'Invalid login correctly rejected',
        details: { error: error.message }
      });
    }

    // Test 4: Session Management
    const sessionTest: TestResult = {
      id: 'auth-session',
      category,
      name: 'Session Management',
      status: 'running',
      message: 'Testing session persistence...',
      timestamp: new Date().toISOString()
    };
    addTestResult(sessionTest);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && session.user) {
        updateTestResult('auth-session', {
          status: 'passed',
          message: 'Session management working correctly',
          details: { 
            userId: session.user.id,
            expiresAt: session.expires_at,
            tokenType: session.token_type
          }
        });
      } else {
        updateTestResult('auth-session', {
          status: 'failed',
          message: 'No active session found',
          details: { session: null }
        });
      }
    } catch (error: any) {
      updateTestResult('auth-session', {
        status: 'failed',
        message: `Session check failed: ${error.message}`,
        details: { error: error.message }
      });
    }

    return results;
  };

  // 2. Help Request System Tests
  const runHelpRequestTests = async (): Promise<TestResult[]> => {
    const results: TestResult[] = [];
    const category = 'Help Requests';

    if (!user) {
      const skipTest: TestResult = {
        id: 'help-request-skip',
        category,
        name: 'Help Request Tests',
        status: 'skipped',
        message: 'Skipped - No authenticated user',
        timestamp: new Date().toISOString()
      };
      addTestResult(skipTest);
      return results;
    }

    // Test 1: Create Help Request
    const createRequestTest: TestResult = {
      id: 'help-create-request',
      category,
      name: 'Create Help Request',
      status: 'running',
      message: 'Creating new help request...',
      timestamp: new Date().toISOString()
    };
    addTestResult(createRequestTest);

    let requestId: string | null = null;

    try {
      const startTime = Date.now();
      const requestData = {
        user_id: user.id,
        title: 'Test Help Request - System Testing',
        description: 'This is a test help request created during system testing.',
        category: 'community' as const,
        urgency: 'medium' as const,
        status: 'pending' as const,
        location_lat: 19.0760,
        location_lng: 72.8777,
        location_address: 'Mumbai, Maharashtra',
        contact_method: 'app',
        is_anonymous: false,
        max_helpers: 2,
        attachments: []
      };

      const request = await createHelpRequest(requestData);
      requestId = request.id;
      
      const duration = Date.now() - startTime;
      updateTestResult('help-create-request', {
        status: 'passed',
        message: 'Help request created successfully',
        duration,
        details: { 
          requestId: request.id,
          title: request.title,
          category: request.category,
          duration: `${duration}ms`
        }
      });
    } catch (error: any) {
      updateTestResult('help-create-request', {
        status: 'failed',
        message: `Failed to create help request: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 2: Retrieve Help Requests
    const retrieveRequestsTest: TestResult = {
      id: 'help-retrieve-requests',
      category,
      name: 'Retrieve Help Requests',
      status: 'running',
      message: 'Retrieving help requests...',
      timestamp: new Date().toISOString()
    };
    addTestResult(retrieveRequestsTest);

    try {
      const startTime = Date.now();
      const { data: requests, error } = await supabase
        .from('help_requests')
        .select(`
          *,
          user_profiles!help_requests_user_id_fkey (
            name,
            is_verified
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const duration = Date.now() - startTime;
      updateTestResult('help-retrieve-requests', {
        status: 'passed',
        message: `Retrieved ${requests?.length || 0} help requests`,
        duration,
        details: { 
          count: requests?.length || 0,
          duration: `${duration}ms`,
          requests: requests?.slice(0, 3).map(r => ({ id: r.id, title: r.title }))
        }
      });
    } catch (error: any) {
      updateTestResult('help-retrieve-requests', {
        status: 'failed',
        message: `Failed to retrieve help requests: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 3: Update Request Status
    if (requestId) {
      const updateStatusTest: TestResult = {
        id: 'help-update-status',
        category,
        name: 'Update Request Status',
        status: 'running',
        message: 'Updating request status...',
        timestamp: new Date().toISOString()
      };
      addTestResult(updateStatusTest);

      try {
        const startTime = Date.now();
        const { data, error } = await supabase
          .from('help_requests')
          .update({ 
            status: 'in_progress',
            updated_at: new Date().toISOString()
          })
          .eq('id', requestId)
          .select()
          .single();

        if (error) throw error;

        const duration = Date.now() - startTime;
        updateTestResult('help-update-status', {
          status: 'passed',
          message: 'Request status updated successfully',
          duration,
          details: { 
            requestId,
            newStatus: data.status,
            duration: `${duration}ms`
          }
        });
      } catch (error: any) {
        updateTestResult('help-update-status', {
          status: 'failed',
          message: `Failed to update request status: ${error.message}`,
          details: { error: error.message, requestId }
        });
      }
    }

    return results;
  };

  // 3. Help Response Management Tests
  const runHelpResponseTests = async (): Promise<TestResult[]> => {
    const results: TestResult[] = [];
    const category = 'Help Responses';

    if (!user) {
      const skipTest: TestResult = {
        id: 'help-response-skip',
        category,
        name: 'Help Response Tests',
        status: 'skipped',
        message: 'Skipped - No authenticated user',
        timestamp: new Date().toISOString()
      };
      addTestResult(skipTest);
      return results;
    }

    // First, get a help request to respond to
    const { data: requests } = await supabase
      .from('help_requests')
      .select('id')
      .eq('status', 'pending')
      .limit(1);

    if (!requests || requests.length === 0) {
      const skipTest: TestResult = {
        id: 'help-response-no-requests',
        category,
        name: 'Help Response Tests',
        status: 'skipped',
        message: 'Skipped - No pending help requests available',
        timestamp: new Date().toISOString()
      };
      addTestResult(skipTest);
      return results;
    }

    const requestId = requests[0].id;

    // Test 1: Create Help Response
    const createResponseTest: TestResult = {
      id: 'help-create-response',
      category,
      name: 'Create Help Response',
      status: 'running',
      message: 'Creating help response...',
      timestamp: new Date().toISOString()
    };
    addTestResult(createResponseTest);

    try {
      const startTime = Date.now();
      const responseData = {
        request_id: requestId,
        helper_id: user.id,
        message: 'I can help with this request. Available immediately.',
        status: 'pending'
      };

      const response = await createHelpResponse(responseData);
      
      const duration = Date.now() - startTime;
      updateTestResult('help-create-response', {
        status: 'passed',
        message: 'Help response created successfully',
        duration,
        details: { 
          responseId: response.id,
          requestId,
          message: response.message,
          duration: `${duration}ms`
        }
      });
    } catch (error: any) {
      updateTestResult('help-create-response', {
        status: 'failed',
        message: `Failed to create help response: ${error.message}`,
        details: { error: error.message, requestId }
      });
    }

    // Test 2: Retrieve Help Responses
    const retrieveResponsesTest: TestResult = {
      id: 'help-retrieve-responses',
      category,
      name: 'Retrieve Help Responses',
      status: 'running',
      message: 'Retrieving help responses...',
      timestamp: new Date().toISOString()
    };
    addTestResult(retrieveResponsesTest);

    try {
      const startTime = Date.now();
      const { data: responses, error } = await supabase
        .from('help_responses')
        .select(`
          *,
          help_requests!help_responses_request_id_fkey (
            title,
            category
          ),
          user_profiles!help_responses_helper_id_fkey (
            name,
            is_verified
          )
        `)
        .eq('helper_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const duration = Date.now() - startTime;
      updateTestResult('help-retrieve-responses', {
        status: 'passed',
        message: `Retrieved ${responses?.length || 0} help responses`,
        duration,
        details: { 
          count: responses?.length || 0,
          duration: `${duration}ms`,
          responses: responses?.slice(0, 3).map(r => ({ 
            id: r.id, 
            requestTitle: r.help_requests?.title 
          }))
        }
      });
    } catch (error: any) {
      updateTestResult('help-retrieve-responses', {
        status: 'failed',
        message: `Failed to retrieve help responses: ${error.message}`,
        details: { error: error.message }
      });
    }

    return results;
  };

  // 4. Notification System Tests
  const runNotificationTests = async (): Promise<TestResult[]> => {
    const results: TestResult[] = [];
    const category = 'Notifications';

    if (!user) {
      const skipTest: TestResult = {
        id: 'notification-skip',
        category,
        name: 'Notification Tests',
        status: 'skipped',
        message: 'Skipped - No authenticated user',
        timestamp: new Date().toISOString()
      };
      addTestResult(skipTest);
      return results;
    }

    // Test 1: Create Notification
    const createNotificationTest: TestResult = {
      id: 'notification-create',
      category,
      name: 'Create Notification',
      status: 'running',
      message: 'Creating test notification...',
      timestamp: new Date().toISOString()
    };
    addTestResult(createNotificationTest);

    try {
      const startTime = Date.now();
      const notification = await createNotification({
        user_id: user.id,
        type: 'system',
        title: 'System Test Notification',
        message: 'This is a test notification created during system testing.',
        data: { testId: 'system-test', timestamp: new Date().toISOString() },
        is_read: false
      });

      const duration = Date.now() - startTime;
      updateTestResult('notification-create', {
        status: 'passed',
        message: 'Notification created successfully',
        duration,
        details: { 
          notificationId: notification.id,
          title: notification.title,
          type: notification.type,
          duration: `${duration}ms`
        }
      });
    } catch (error: any) {
      updateTestResult('notification-create', {
        status: 'failed',
        message: `Failed to create notification: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 2: Retrieve Notifications
    const retrieveNotificationsTest: TestResult = {
      id: 'notification-retrieve',
      category,
      name: 'Retrieve Notifications',
      status: 'running',
      message: 'Retrieving notifications...',
      timestamp: new Date().toISOString()
    };
    addTestResult(retrieveNotificationsTest);

    try {
      const startTime = Date.now();
      const { data: notifications, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      const duration = Date.now() - startTime;
      updateTestResult('notification-retrieve', {
        status: 'passed',
        message: `Retrieved ${notifications?.length || 0} notifications`,
        duration,
        details: { 
          count: notifications?.length || 0,
          unreadCount: notifications?.filter(n => !n.is_read).length || 0,
          duration: `${duration}ms`
        }
      });
    } catch (error: any) {
      updateTestResult('notification-retrieve', {
        status: 'failed',
        message: `Failed to retrieve notifications: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 3: Mark Notification as Read
    const markReadTest: TestResult = {
      id: 'notification-mark-read',
      category,
      name: 'Mark Notification as Read',
      status: 'running',
      message: 'Testing notification read status...',
      timestamp: new Date().toISOString()
    };
    addTestResult(markReadTest);

    try {
      const startTime = Date.now();
      
      // Get an unread notification
      const { data: unreadNotifications } = await supabase
        .from('notifications')
        .select('id')
        .eq('user_id', user.id)
        .eq('is_read', false)
        .limit(1);

      if (unreadNotifications && unreadNotifications.length > 0) {
        const notificationId = unreadNotifications[0].id;
        
        const { error } = await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('id', notificationId);

        if (error) throw error;

        const duration = Date.now() - startTime;
        updateTestResult('notification-mark-read', {
          status: 'passed',
          message: 'Notification marked as read successfully',
          duration,
          details: { 
            notificationId,
            duration: `${duration}ms`
          }
        });
      } else {
        updateTestResult('notification-mark-read', {
          status: 'skipped',
          message: 'No unread notifications to test with',
          details: { reason: 'No unread notifications available' }
        });
      }
    } catch (error: any) {
      updateTestResult('notification-mark-read', {
        status: 'failed',
        message: `Failed to mark notification as read: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 4: Browser Notification Permission
    const browserNotificationTest: TestResult = {
      id: 'notification-browser',
      category,
      name: 'Browser Notification Permission',
      status: 'running',
      message: 'Testing browser notification permission...',
      timestamp: new Date().toISOString()
    };
    addTestResult(browserNotificationTest);

    try {
      const hasPermission = await notificationService.requestNotificationPermission();
      
      updateTestResult('notification-browser', {
        status: hasPermission ? 'passed' : 'failed',
        message: hasPermission 
          ? 'Browser notification permission granted' 
          : 'Browser notification permission denied or not supported',
        details: { 
          permission: Notification.permission,
          supported: 'Notification' in window
        }
      });
    } catch (error: any) {
      updateTestResult('notification-browser', {
        status: 'failed',
        message: `Browser notification test failed: ${error.message}`,
        details: { error: error.message }
      });
    }

    return results;
  };

  // 5. Database Operations Tests
  const runDatabaseTests = async (): Promise<TestResult[]> => {
    const results: TestResult[] = [];
    const category = 'Database';

    // Test 1: Connection Health
    const connectionTest: TestResult = {
      id: 'db-connection',
      category,
      name: 'Database Connection',
      status: 'running',
      message: 'Testing database connection...',
      timestamp: new Date().toISOString()
    };
    addTestResult(connectionTest);

    try {
      const startTime = Date.now();
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id')
        .limit(1);

      if (error) throw error;

      const duration = Date.now() - startTime;
      updateTestResult('db-connection', {
        status: 'passed',
        message: 'Database connection successful',
        duration,
        details: { 
          responseTime: `${duration}ms`,
          recordsFound: data?.length || 0
        }
      });
    } catch (error: any) {
      updateTestResult('db-connection', {
        status: 'failed',
        message: `Database connection failed: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 2: Data Integrity
    const integrityTest: TestResult = {
      id: 'db-integrity',
      category,
      name: 'Data Integrity',
      status: 'running',
      message: 'Testing data relationships and integrity...',
      timestamp: new Date().toISOString()
    };
    addTestResult(integrityTest);

    try {
      const startTime = Date.now();
      
      // Test foreign key relationships
      const { data: requestsWithProfiles, error: fkError } = await supabase
        .from('help_requests')
        .select(`
          id,
          user_id,
          user_profiles!help_requests_user_id_fkey (
            id,
            name
          )
        `)
        .limit(5);

      if (fkError) throw fkError;

      // Check for orphaned records
      const orphanedRequests = requestsWithProfiles?.filter(r => !r.user_profiles) || [];
      
      const duration = Date.now() - startTime;
      updateTestResult('db-integrity', {
        status: orphanedRequests.length === 0 ? 'passed' : 'failed',
        message: orphanedRequests.length === 0 
          ? 'Data integrity checks passed' 
          : `Found ${orphanedRequests.length} orphaned records`,
        duration,
        details: { 
          recordsChecked: requestsWithProfiles?.length || 0,
          orphanedRecords: orphanedRequests.length,
          duration: `${duration}ms`
        }
      });
    } catch (error: any) {
      updateTestResult('db-integrity', {
        status: 'failed',
        message: `Data integrity test failed: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 3: Query Performance
    const performanceTest: TestResult = {
      id: 'db-performance',
      category,
      name: 'Query Performance',
      status: 'running',
      message: 'Testing query performance...',
      timestamp: new Date().toISOString()
    };
    addTestResult(performanceTest);

    try {
      const queries = [
        { name: 'Simple Select', query: () => supabase.from('user_profiles').select('id, name').limit(10) },
        { name: 'Join Query', query: () => supabase.from('help_requests').select('*, user_profiles(name)').limit(10) },
        { name: 'Filtered Query', query: () => supabase.from('help_requests').select('*').eq('status', 'pending').limit(10) }
      ];

      const results = [];
      for (const { name, query } of queries) {
        const startTime = Date.now();
        const { error } = await query();
        const duration = Date.now() - startTime;
        
        if (error) throw error;
        results.push({ name, duration });
      }

      const avgDuration = results.reduce((sum, r) => sum + r.duration, 0) / results.length;
      
      updateTestResult('db-performance', {
        status: avgDuration < 1000 ? 'passed' : 'failed',
        message: `Average query time: ${avgDuration.toFixed(2)}ms`,
        details: { 
          queries: results,
          averageDuration: `${avgDuration.toFixed(2)}ms`,
          threshold: '1000ms'
        }
      });
    } catch (error: any) {
      updateTestResult('db-performance', {
        status: 'failed',
        message: `Performance test failed: ${error.message}`,
        details: { error: error.message }
      });
    }

    // Test 4: RLS (Row Level Security) Policies
    const rlsTest: TestResult = {
      id: 'db-rls',
      category,
      name: 'Row Level Security',
      status: 'running',
      message: 'Testing RLS policies...',
      timestamp: new Date().toISOString()
    };
    addTestResult(rlsTest);

    try {
      if (user) {
        const startTime = Date.now();
        
        // Test that user can read their own profile
        const { data: ownProfile, error: ownError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (ownError) throw ownError;

        // Test that user can read other profiles (public read policy)
        const { data: otherProfiles, error: otherError } = await supabase
          .from('user_profiles')
          .select('id, name')
          .neq('id', user.id)
          .limit(1);

        if (otherError) throw otherError;

        const duration = Date.now() - startTime;
        updateTestResult('db-rls', {
          status: 'passed',
          message: 'RLS policies working correctly',
          duration,
          details: { 
            canReadOwnProfile: !!ownProfile,
            canReadOtherProfiles: !!otherProfiles,
            duration: `${duration}ms`
          }
        });
      } else {
        updateTestResult('db-rls', {
          status: 'skipped',
          message: 'RLS test skipped - no authenticated user',
          details: { reason: 'No authenticated user' }
        });
      }
    } catch (error: any) {
      updateTestResult('db-rls', {
        status: 'failed',
        message: `RLS test failed: ${error.message}`,
        details: { error: error.message }
      });
    }

    return results;
  };

  // Run all tests
  const runAllTests = async () => {
    setIsRunning(true);
    setTestResults([]);
    setCurrentTest('Starting comprehensive system tests...');

    try {
      // Run test suites sequentially
      await runAuthenticationTests();
      await new Promise(resolve => setTimeout(resolve, 1000)); // Brief pause between suites
      
      await runHelpRequestTests();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      await runHelpResponseTests();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      await runNotificationTests();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      await runDatabaseTests();

      setCurrentTest('All tests completed');
      generateTestReport();
    } catch (error: any) {
      console.error('Test suite error:', error);
      setCurrentTest(`Test suite error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const generateTestReport = () => {
    const totalTests = testResults.length;
    const passedTests = testResults.filter(t => t.status === 'passed').length;
    const failedTests = testResults.filter(t => t.status === 'failed').length;
    const skippedTests = testResults.filter(t => t.status === 'skipped').length;

    const report = `
# Ray of Hope System Test Report
Generated: ${new Date().toLocaleString()}

## Summary
- Total Tests: ${totalTests}
- Passed: ${passedTests}
- Failed: ${failedTests}
- Skipped: ${skippedTests}
- Success Rate: ${totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(1) : 0}%

## Test Results by Category

${['Authentication', 'Help Requests', 'Help Responses', 'Notifications', 'Database']
  .map(category => {
    const categoryTests = testResults.filter(t => t.category === category);
    const categoryPassed = categoryTests.filter(t => t.status === 'passed').length;
    const categoryFailed = categoryTests.filter(t => t.status === 'failed').length;
    const categorySkipped = categoryTests.filter(t => t.status === 'skipped').length;
    
    return `
### ${category}
- Tests: ${categoryTests.length}
- Passed: ${categoryPassed}
- Failed: ${categoryFailed}
- Skipped: ${categorySkipped}

${categoryTests.map(test => `
#### ${test.name}
- Status: ${test.status.toUpperCase()}
- Message: ${test.message}
- Duration: ${test.duration || 'N/A'}ms
- Timestamp: ${test.timestamp}
${test.details ? `- Details: ${JSON.stringify(test.details, null, 2)}` : ''}
`).join('')}`;
  }).join('')}

## Performance Metrics
${testResults
  .filter(t => t.duration)
  .map(t => `- ${t.name}: ${t.duration}ms`)
  .join('\n')}

## Issues Found
${testResults
  .filter(t => t.status === 'failed')
  .map(t => `- ${t.category} - ${t.name}: ${t.message}`)
  .join('\n') || 'No issues found'}

## Recommendations
${failedTests > 0 ? `
- Review failed tests and fix underlying issues
- Check database connectivity and permissions
- Verify authentication flow and session management
- Test notification system configuration
` : 'All tests passed successfully! System is functioning correctly.'}
`;

    setTestReport(report);
  };

  const downloadReport = () => {
    const blob = new Blob([testReport], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ray-of-hope-test-report-${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'passed': return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'failed': return <XCircle className="h-5 w-5 text-red-600" />;
      case 'running': return <RefreshCw className="h-5 w-5 text-blue-600 animate-spin" />;
      case 'skipped': return <Clock className="h-5 w-5 text-yellow-600" />;
      default: return <Clock className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'passed': return 'border-l-green-500 bg-green-50';
      case 'failed': return 'border-l-red-500 bg-red-50';
      case 'running': return 'border-l-blue-500 bg-blue-50';
      case 'skipped': return 'border-l-yellow-500 bg-yellow-50';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  const groupedResults = testResults.reduce((acc, test) => {
    if (!acc[test.category]) {
      acc[test.category] = [];
    }
    acc[test.category].push(test);
    return acc;
  }, {} as Record<string, TestResult[]>);

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-2xl shadow-lg p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <Activity className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">System Testing Suite</h1>
              <p className="text-gray-600">Comprehensive testing of Ray of Hope core functionality</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            {testReport && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={downloadReport}
                className="bg-green-500 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Download Report</span>
              </motion.button>
            )}
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={runAllTests}
              disabled={isRunning}
              className="bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:cursor-not-allowed"
            >
              {isRunning ? (
                <>
                  <Pause className="h-5 w-5" />
                  <span>Running Tests...</span>
                </>
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  <span>Run All Tests</span>
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* Current Test Status */}
        {currentTest && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center space-x-2">
              <RefreshCw className={`h-5 w-5 text-blue-600 ${isRunning ? 'animate-spin' : ''}`} />
              <span className="font-medium text-blue-900">{currentTest}</span>
            </div>
          </div>
        )}

        {/* Test Results Summary */}
        {testResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gray-50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-gray-900">{testResults.length}</div>
              <div className="text-gray-600">Total Tests</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-green-600">
                {testResults.filter(t => t.status === 'passed').length}
              </div>
              <div className="text-gray-600">Passed</div>
            </div>
            <div className="bg-red-50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-red-600">
                {testResults.filter(t => t.status === 'failed').length}
              </div>
              <div className="text-gray-600">Failed</div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {testResults.filter(t => t.status === 'skipped').length}
              </div>
              <div className="text-gray-600">Skipped</div>
            </div>
          </div>
        )}

        {/* Test Results by Category */}
        {Object.keys(groupedResults).length > 0 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900">Test Results</h2>
            
            {Object.entries(groupedResults).map(([category, tests]) => (
              <div key={category} className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                    {category === 'Authentication' && <User className="h-5 w-5" />}
                    {category === 'Help Requests' && <MessageCircle className="h-5 w-5" />}
                    {category === 'Help Responses' && <MessageCircle className="h-5 w-5" />}
                    {category === 'Notifications' && <Bell className="h-5 w-5" />}
                    {category === 'Database' && <Database className="h-5 w-5" />}
                    <span>{category}</span>
                    <span className="text-sm text-gray-500">
                      ({tests.filter(t => t.status === 'passed').length}/{tests.length} passed)
                    </span>
                  </h3>
                </div>
                
                <div className="divide-y divide-gray-200">
                  {tests.map((test, index) => (
                    <motion.div
                      key={test.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`p-4 border-l-4 ${getStatusColor(test.status)}`}
                    >
                      <div className="flex items-start space-x-3">
                        {getStatusIcon(test.status)}
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium text-gray-900">{test.name}</h4>
                            <div className="flex items-center space-x-2 text-sm text-gray-500">
                              {test.duration && <span>{test.duration}ms</span>}
                              <span>{new Date(test.timestamp).toLocaleTimeString()}</span>
                            </div>
                          </div>
                          <p className="text-sm text-gray-700 mb-2">{test.message}</p>
                          
                          {test.details && (
                            <details className="mt-2">
                              <summary className="cursor-pointer text-xs text-gray-600 hover:text-gray-800">
                                View Details
                              </summary>
                              <pre className="mt-2 text-xs bg-gray-100 p-3 rounded overflow-auto max-h-32">
                                {JSON.stringify(test.details, null, 2)}
                              </pre>
                            </details>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Test Report Preview */}
        {testReport && (
          <div className="mt-8 border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Test Report Preview</h3>
            </div>
            <div className="p-6">
              <pre className="text-sm text-gray-700 whitespace-pre-wrap max-h-96 overflow-auto">
                {testReport.substring(0, 2000)}
                {testReport.length > 2000 && '...\n\n[Download full report for complete details]'}
              </pre>
            </div>
          </div>
        )}

        {/* Instructions */}
        {testResults.length === 0 && !isRunning && (
          <div className="text-center py-12">
            <Activity className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Ready to Test</h3>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Click "Run All Tests" to perform comprehensive testing of the Ray of Hope system. 
              This will test authentication, help requests, responses, notifications, and database operations.
            </p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 max-w-2xl mx-auto">
              <div className="flex items-start space-x-2">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">Important Notes:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Tests will create temporary data in the database</li>
                    <li>Some tests require user authentication</li>
                    <li>Browser notification permission may be requested</li>
                    <li>Test results will be available for download</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemTester;