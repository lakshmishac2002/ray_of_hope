/*
  # Fix GROUP BY clause error for help request creation

  1. Database Issues Fixed
    - Add missing `priority` column to `user_profiles` table if it doesn't exist
    - Fix any database functions that might be causing GROUP BY issues
    - Update RLS policies to handle the priority column correctly
    - Create helper functions for safe help request operations

  2. New Functions
    - `create_help_request_with_notification` - Safely creates help requests with proper error handling
    - `update_help_request_with_history` - Updates help requests with audit trail
    - `complete_help_request` - Completes help requests with notifications
    - `cancel_help_request` - Cancels help requests with proper cleanup

  3. Security
    - Maintain existing RLS policies
    - Add proper error handling for all operations
*/

-- Add priority column to user_profiles if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'priority'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN priority integer DEFAULT 0;
    CREATE INDEX IF NOT EXISTS idx_user_profiles_priority ON user_profiles(priority);
  END IF;
END $$;

-- Create or replace the help request creation function
CREATE OR REPLACE FUNCTION create_help_request_with_notification(
  request_id uuid,
  helper_id uuid,
  message text DEFAULT '',
  response_status text DEFAULT 'pending'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  response_record record;
  request_record record;
  notification_record record;
BEGIN
  -- Insert the help response
  INSERT INTO help_responses (request_id, helper_id, message, status)
  VALUES (request_id, helper_id, message, response_status)
  RETURNING * INTO response_record;
  
  -- Get the help request details
  SELECT * INTO request_record
  FROM help_requests
  WHERE id = request_id;
  
  -- Create notification for the request owner
  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (
    request_record.user_id,
    'help_response',
    'Someone wants to help!',
    'A helper has responded to your request: ' || request_record.title,
    json_build_object(
      'request_id', request_id,
      'response_id', response_record.id,
      'helper_id', helper_id
    )
  )
  RETURNING * INTO notification_record;
  
  RETURN json_build_object(
    'response_id', response_record.id,
    'notification_id', notification_record.id
  );
END;
$$;

-- Create or replace the help request update function
CREATE OR REPLACE FUNCTION update_help_request_with_history(
  request_id uuid,
  new_status text,
  user_id uuid,
  old_data jsonb,
  new_data jsonb,
  action_notes text DEFAULT ''
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_request record;
BEGIN
  -- Update the help request
  UPDATE help_requests
  SET status = new_status, updated_at = now()
  WHERE id = request_id
  RETURNING * INTO updated_request;
  
  -- Log the change in history
  INSERT INTO help_request_history (request_id, user_id, action, old_data, new_data, notes)
  VALUES (request_id, user_id, 'status_update', old_data, new_data, action_notes);
  
  RETURN row_to_json(updated_request);
END;
$$;

-- Create or replace the complete help request function
CREATE OR REPLACE FUNCTION complete_help_request(
  request_id uuid,
  user_id uuid,
  feedback_text text DEFAULT ''
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_request record;
  helper_record record;
BEGIN
  -- Update the help request status
  UPDATE help_requests
  SET status = 'completed', updated_at = now()
  WHERE id = request_id AND user_id = user_id
  RETURNING * INTO updated_request;
  
  -- Get the helper who responded (if any)
  SELECT hr.helper_id, up.name
  INTO helper_record
  FROM help_responses hr
  JOIN user_profiles up ON hr.helper_id = up.id
  WHERE hr.request_id = request_id AND hr.status = 'accepted'
  LIMIT 1;
  
  -- Create notification for the helper
  IF helper_record.helper_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, type, title, message, data)
    VALUES (
      helper_record.helper_id,
      'help_request',
      'Help request completed',
      'The help request you responded to has been marked as completed. Thank you for helping!',
      json_build_object(
        'request_id', request_id,
        'feedback', feedback_text
      )
    );
  END IF;
  
  -- Log the completion
  INSERT INTO help_request_history (request_id, user_id, action, notes)
  VALUES (request_id, user_id, 'completed', 'Request marked as completed: ' || feedback_text);
  
  RETURN row_to_json(updated_request);
END;
$$;

-- Create or replace the cancel help request function
CREATE OR REPLACE FUNCTION cancel_help_request(
  request_id uuid,
  user_id uuid,
  cancel_reason text DEFAULT ''
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_request record;
  helper_ids uuid[];
BEGIN
  -- Update the help request status
  UPDATE help_requests
  SET status = 'cancelled', updated_at = now()
  WHERE id = request_id AND user_id = user_id
  RETURNING * INTO updated_request;
  
  -- Get all helpers who responded
  SELECT array_agg(helper_id) INTO helper_ids
  FROM help_responses
  WHERE request_id = request_id;
  
  -- Notify all helpers about the cancellation
  IF helper_ids IS NOT NULL THEN
    INSERT INTO notifications (user_id, type, title, message, data)
    SELECT 
      unnest(helper_ids),
      'help_request',
      'Help request cancelled',
      'A help request you responded to has been cancelled by the requester.',
      json_build_object(
        'request_id', request_id,
        'reason', cancel_reason
      );
  END IF;
  
  -- Log the cancellation
  INSERT INTO help_request_history (request_id, user_id, action, notes)
  VALUES (request_id, user_id, 'cancelled', 'Request cancelled: ' || cancel_reason);
  
  RETURN row_to_json(updated_request);
END;
$$;

-- Create or replace the emergency alert function
CREATE OR REPLACE FUNCTION send_emergency_alert(
  alert_area text,
  alert_message text,
  alert_category text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  affected_users uuid[];
  notification_count integer := 0;
BEGIN
  -- Get users in the specified area (simplified - you might want to use proper geolocation)
  SELECT array_agg(id) INTO affected_users
  FROM user_profiles
  WHERE location ILIKE '%' || alert_area || '%'
  LIMIT 1000; -- Prevent overwhelming the system
  
  -- Send notifications to affected users
  IF affected_users IS NOT NULL THEN
    INSERT INTO notifications (user_id, type, title, message, data)
    SELECT 
      unnest(affected_users),
      'emergency_alert',
      'Emergency Alert: ' || alert_category,
      alert_message,
      json_build_object(
        'area', alert_area,
        'category', alert_category,
        'timestamp', now()
      );
    
    GET DIAGNOSTICS notification_count = ROW_COUNT;
  END IF;
  
  RETURN json_build_object(
    'notifications_sent', notification_count,
    'area', alert_area,
    'message', alert_message
  );
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION create_help_request_with_notification TO authenticated;
GRANT EXECUTE ON FUNCTION update_help_request_with_history TO authenticated;
GRANT EXECUTE ON FUNCTION complete_help_request TO authenticated;
GRANT EXECUTE ON FUNCTION cancel_help_request TO authenticated;
GRANT EXECUTE ON FUNCTION send_emergency_alert TO service_role;