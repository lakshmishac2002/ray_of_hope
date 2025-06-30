/*
  # Fix help request functions and add priority column
  
  1. New Columns
    - Add `priority` column to user_profiles table
  
  2. Functions
    - Drop and recreate all help request related functions with proper signatures
    - Fix function return types and parameters
    - Ensure proper permissions for all functions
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

-- Drop existing functions with their full signatures to avoid ambiguity
DROP FUNCTION IF EXISTS create_help_request_with_notification(uuid, uuid, text, text);
DROP FUNCTION IF EXISTS update_help_request_with_history(uuid, text, uuid, jsonb, jsonb, text);
DROP FUNCTION IF EXISTS complete_help_request(uuid, uuid, text);
DROP FUNCTION IF EXISTS cancel_help_request(uuid, uuid, text);
DROP FUNCTION IF EXISTS send_emergency_alert(text, text, text);

-- Create the help request creation function
CREATE FUNCTION create_help_request_with_notification(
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

-- Create the help request update function
CREATE FUNCTION update_help_request_with_history(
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

-- Create the complete help request function
CREATE FUNCTION complete_help_request(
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

-- Create the cancel help request function
CREATE FUNCTION cancel_help_request(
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

-- Create the emergency alert function with a unique name to avoid conflicts
CREATE FUNCTION send_emergency_alert_v2(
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
GRANT EXECUTE ON FUNCTION create_help_request_with_notification(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION update_help_request_with_history(uuid, text, uuid, jsonb, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION complete_help_request(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION cancel_help_request(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION send_emergency_alert_v2(text, text, text) TO service_role;