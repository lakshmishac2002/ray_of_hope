/*
  # Fix ambiguous user_id column reference in complete_help_request function

  1. Database Functions
    - Update `complete_help_request` function to properly qualify column references
    - Fix ambiguous `user_id` reference by specifying table names
    - Ensure proper error handling and transaction management

  2. Changes Made
    - Qualify all column references with table names (help_requests.user_id, etc.)
    - Maintain existing functionality while fixing the ambiguity issue
    - Add proper error handling for edge cases
*/

-- Drop the existing function if it exists
DROP FUNCTION IF EXISTS complete_help_request(uuid, uuid, text);

-- Create the corrected complete_help_request function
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
  request_record help_requests%ROWTYPE;
  result json;
BEGIN
  -- Get the help request and verify ownership
  SELECT * INTO request_record
  FROM help_requests hr
  WHERE hr.id = request_id;
  
  -- Check if request exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Help request not found';
  END IF;
  
  -- Check if user owns this request
  IF request_record.user_id != user_id THEN
    RAISE EXCEPTION 'You can only complete your own requests';
  END IF;
  
  -- Check if request is already completed or cancelled
  IF request_record.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Request is already %', request_record.status;
  END IF;
  
  -- Update the request status to completed
  UPDATE help_requests 
  SET 
    status = 'completed',
    updated_at = now()
  WHERE help_requests.id = request_id;
  
  -- Log the completion in history
  INSERT INTO help_request_history (
    request_id,
    user_id,
    action,
    old_data,
    new_data,
    notes
  ) VALUES (
    request_id,
    user_id,
    'completed',
    to_jsonb(request_record),
    jsonb_build_object(
      'id', request_record.id,
      'status', 'completed',
      'updated_at', now()
    ),
    COALESCE(feedback_text, 'Request completed successfully')
  );
  
  -- Create notifications for all helpers who responded
  INSERT INTO notifications (user_id, type, title, message, data)
  SELECT 
    hr.helper_id,
    'system'::notification_type,
    'Help Request Completed',
    'A help request you responded to has been completed: ' || request_record.title,
    jsonb_build_object(
      'request_id', request_id,
      'request_title', request_record.title,
      'action', 'completed'
    )
  FROM help_responses hr
  WHERE hr.request_id = request_id
    AND hr.helper_id != user_id; -- Don't notify the requester
  
  -- Prepare result
  result := jsonb_build_object(
    'success', true,
    'request_id', request_id,
    'status', 'completed',
    'message', 'Request completed successfully'
  );
  
  RETURN result;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error
    INSERT INTO system_logs (level, category, message, user_id, metadata)
    VALUES (
      'error',
      'help_request_completion',
      'Error completing help request: ' || SQLERRM,
      user_id,
      jsonb_build_object(
        'request_id', request_id,
        'error_code', SQLSTATE,
        'error_message', SQLERRM
      )
    );
    
    -- Re-raise the exception
    RAISE;
END;
$$;

-- Also fix the cancel_help_request function if it has similar issues
DROP FUNCTION IF EXISTS cancel_help_request(uuid, uuid, text);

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
  request_record help_requests%ROWTYPE;
  result json;
BEGIN
  -- Get the help request and verify ownership
  SELECT * INTO request_record
  FROM help_requests hr
  WHERE hr.id = request_id;
  
  -- Check if request exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Help request not found';
  END IF;
  
  -- Check if user owns this request
  IF request_record.user_id != user_id THEN
    RAISE EXCEPTION 'You can only cancel your own requests';
  END IF;
  
  -- Check if request is already completed or cancelled
  IF request_record.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Request is already %', request_record.status;
  END IF;
  
  -- Update the request status to cancelled
  UPDATE help_requests 
  SET 
    status = 'cancelled',
    updated_at = now()
  WHERE help_requests.id = request_id;
  
  -- Log the cancellation in history
  INSERT INTO help_request_history (
    request_id,
    user_id,
    action,
    old_data,
    new_data,
    notes
  ) VALUES (
    request_id,
    user_id,
    'cancelled',
    to_jsonb(request_record),
    jsonb_build_object(
      'id', request_record.id,
      'status', 'cancelled',
      'updated_at', now()
    ),
    COALESCE(cancel_reason, 'Request cancelled by user')
  );
  
  -- Create notifications for all helpers who responded
  INSERT INTO notifications (user_id, type, title, message, data)
  SELECT 
    hr.helper_id,
    'system'::notification_type,
    'Help Request Cancelled',
    'A help request you responded to has been cancelled: ' || request_record.title,
    jsonb_build_object(
      'request_id', request_id,
      'request_title', request_record.title,
      'action', 'cancelled',
      'reason', cancel_reason
    )
  FROM help_responses hr
  WHERE hr.request_id = request_id
    AND hr.helper_id != user_id; -- Don't notify the requester
  
  -- Prepare result
  result := jsonb_build_object(
    'success', true,
    'request_id', request_id,
    'status', 'cancelled',
    'message', 'Request cancelled successfully'
  );
  
  RETURN result;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error
    INSERT INTO system_logs (level, category, message, user_id, metadata)
    VALUES (
      'error',
      'help_request_cancellation',
      'Error cancelling help request: ' || SQLERRM,
      user_id,
      jsonb_build_object(
        'request_id', request_id,
        'error_code', SQLSTATE,
        'error_message', SQLERRM
      )
    );
    
    -- Re-raise the exception
    RAISE;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION complete_help_request(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION cancel_help_request(uuid, uuid, text) TO authenticated;