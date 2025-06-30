import { TestSuite, TestCase, TestResult } from '../TestRunner';
import { supabase, createHelpRequest } from '../../lib/supabase';

export const helpRequestTestSuite: TestSuite = {
  name: 'Help Requests',
  description: 'Tests for help request creation, retrieval, and management',
  tests: [
    {
      id: 'help-create-request',
      name: 'Create Help Request',
      category: 'Help Requests',
      description: 'Test creating a new help request',
      execute: async (): Promise<TestResult> => {
        try {
          // Get current user
          const { data: { user } } = await supabase.auth.getUser();
          
          if (!user) {
            return {
              testId: 'help-create-request',
              status: 'skipped',
              message: 'No authenticated user',
              duration: 0,
              timestamp: new Date()
            };
          }

          const requestData = {
            user_id: user.id,
            title: 'Test Help Request - Automated Testing',
            description: 'This is a test help request created during automated testing.',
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

          return {
            testId: 'help-create-request',
            status: 'passed',
            message: 'Help request created successfully',
            duration: 0,
            details: { 
              requestId: request.id,
              title: request.title,
              category: request.category,
              urgency: request.urgency
            },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'help-create-request',
            status: 'failed',
            message: `Failed to create help request: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 10000
    },
    {
      id: 'help-retrieve-requests',
      name: 'Retrieve Help Requests',
      category: 'Help Requests',
      description: 'Test retrieving help requests from database',
      dependencies: ['help-create-request'],
      execute: async (): Promise<TestResult> => {
        try {
          const { data: requests, error } = await supabase
            .from('help_requests')
            .select(`
              *,
              user_profiles!help_requests_user_id_fkey (
                name,
                is_verified
              )
            `)
            .order('created_at', { ascending: false })
            .limit(10);

          if (error) throw error;

          return {
            testId: 'help-retrieve-requests',
            status: 'passed',
            message: `Retrieved ${requests?.length || 0} help requests`,
            duration: 0,
            details: { 
              count: requests?.length || 0,
              sampleRequests: requests?.slice(0, 3).map(r => ({ 
                id: r.id, 
                title: r.title,
                category: r.category,
                status: r.status
              }))
            },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'help-retrieve-requests',
            status: 'failed',
            message: `Failed to retrieve help requests: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 5000
    },
    {
      id: 'help-filter-requests',
      name: 'Filter Help Requests',
      category: 'Help Requests',
      description: 'Test filtering help requests by category and status',
      dependencies: ['help-retrieve-requests'],
      execute: async (): Promise<TestResult> => {
        try {
          // Test filtering by category
          const { data: communityRequests, error: categoryError } = await supabase
            .from('help_requests')
            .select('id, category')
            .eq('category', 'community')
            .limit(5);

          if (categoryError) throw categoryError;

          // Test filtering by status
          const { data: pendingRequests, error: statusError } = await supabase
            .from('help_requests')
            .select('id, status')
            .eq('status', 'pending')
            .limit(5);

          if (statusError) throw statusError;

          // Test filtering by urgency
          const { data: urgentRequests, error: urgencyError } = await supabase
            .from('help_requests')
            .select('id, urgency')
            .eq('urgency', 'high')
            .limit(5);

          if (urgencyError) throw urgencyError;

          return {
            testId: 'help-filter-requests',
            status: 'passed',
            message: 'Request filtering working correctly',
            duration: 0,
            details: { 
              communityRequests: communityRequests?.length || 0,
              pendingRequests: pendingRequests?.length || 0,
              urgentRequests: urgentRequests?.length || 0
            },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'help-filter-requests',
            status: 'failed',
            message: `Failed to filter help requests: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 5000
    },
    {
      id: 'help-update-status',
      name: 'Update Request Status',
      category: 'Help Requests',
      description: 'Test updating help request status',
      dependencies: ['help-create-request'],
      execute: async (): Promise<TestResult> => {
        try {
          // Get current user
          const { data: { user } } = await supabase.auth.getUser();
          
          if (!user) {
            return {
              testId: 'help-update-status',
              status: 'skipped',
              message: 'No authenticated user',
              duration: 0,
              timestamp: new Date()
            };
          }

          // Get a request created by the current user
          const { data: userRequests } = await supabase
            .from('help_requests')
            .select('id, status')
            .eq('user_id', user.id)
            .eq('status', 'pending')
            .limit(1);

          if (!userRequests || userRequests.length === 0) {
            return {
              testId: 'help-update-status',
              status: 'skipped',
              message: 'No pending requests to update',
              duration: 0,
              timestamp: new Date()
            };
          }

          const requestId = userRequests[0].id;

          // Update the status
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

          return {
            testId: 'help-update-status',
            status: 'passed',
            message: 'Request status updated successfully',
            duration: 0,
            details: { 
              requestId,
              oldStatus: 'pending',
              newStatus: data.status
            },
            timestamp: new Date()
          };
        } catch (error) {
          return {
            testId: 'help-update-status',
            status: 'failed',
            message: `Failed to update request status: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 5000
    },
    {
      id: 'help-request-validation',
      name: 'Request Data Validation',
      category: 'Help Requests',
      description: 'Test that help request data validation works correctly',
      execute: async (): Promise<TestResult> => {
        try {
          // Get current user
          const { data: { user } } = await supabase.auth.getUser();
          
          if (!user) {
            return {
              testId: 'help-request-validation',
              status: 'skipped',
              message: 'No authenticated user',
              duration: 0,
              timestamp: new Date()
            };
          }

          // Try to create a request with invalid data
          try {
            await supabase
              .from('help_requests')
              .insert({
                user_id: user.id,
                title: '', // Empty title should fail
                description: 'Test description',
                category: 'invalid_category' as any, // Invalid category
                urgency: 'medium',
                status: 'pending',
                contact_method: 'app',
                is_anonymous: false,
                max_helpers: 1
              });

            return {
              testId: 'help-request-validation',
              status: 'failed',
              message: 'Invalid data should have been rejected',
              duration: 0,
              timestamp: new Date()
            };
          } catch (validationError) {
            // This is expected - validation should fail
            return {
              testId: 'help-request-validation',
              status: 'passed',
              message: 'Data validation working correctly',
              duration: 0,
              details: { 
                validationError: (validationError as Error).message
              },
              timestamp: new Date()
            };
          }
        } catch (error) {
          return {
            testId: 'help-request-validation',
            status: 'failed',
            message: `Validation test failed: ${(error as Error).message}`,
            duration: 0,
            timestamp: new Date()
          };
        }
      },
      timeout: 5000
    }
  ]
};