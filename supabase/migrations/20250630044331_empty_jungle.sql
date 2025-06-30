/*
  # Real-time backend functions and triggers

  1. Database Functions
     - Functions for transactional operations on help requests
     - Functions for notifications and history tracking
     - Functions for emergency alerts and helper matching

  2. Triggers
     - Automatic notification triggers
     - History tracking triggers
     - Data integrity triggers
*/

-- Function to update help request with history tracking
CREATE OR REPLACE FUNCTION update_help_request_with_history(
  request_id UUID,
  new_status TEXT,
  user_id UUID,
  old_data JSONB,
  new_data JSONB,
  action_notes TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_request JSONB;
  history_id UUID;
BEGIN
  -- Update the help request status
  UPDATE help_requests
  SET 
    status = new_status,
    updated_at = NOW()
  WHERE id = request_id
  RETURNING to_jsonb(help_requests.*) INTO updated_request;
  
  -- Create history record
  INSERT INTO help_request_history(
    request_id,
    user_id,
    action,
    old_data,
    new_data,
    notes
  ) VALUES (
    request_id,
    user_id,
    'status_update',
    old_data,
    new_data,
    action_notes
  ) RETURNING id INTO history_id;
  
  -- Create notification for the request owner
  INSERT INTO notifications(
    user_id,
    type,
    title,
    message,
    data,
    is_read
  )
  SELECT 
    user_id,
    'help_request',
    'Request Status Updated',
    'Your help request "' || title || '" has been updated to ' || new_status,
    jsonb_build_object(
      'request_id', request_id,
      'new_status', new_status,
      'updated_by', user_id,
      'history_id', history_id
    ),
    false
  FROM help_requests
  WHERE id = request_id;
  
  RETURN jsonb_build_object(
    'request', updated_request,
    'history_id', history_id
  );
END;
$$;

-- Function to create help response with notification
CREATE OR REPLACE FUNCTION create_help_response_with_notification(
  request_id UUID,
  helper_id UUID,
  message TEXT,
  response_status TEXT DEFAULT 'pending'
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  response_id UUID;
  requester_id UUID;
  request_title TEXT;
  helper_name TEXT;
BEGIN
  -- Get request information
  SELECT 
    hr.user_id, 
    hr.title
  INTO 
    requester_id, 
    request_title
  FROM help_requests hr
  WHERE hr.id = request_id;
  
  -- Get helper name
  SELECT name INTO helper_name
  FROM user_profiles
  WHERE id = helper_id;
  
  -- Create the help response
  INSERT INTO help_responses(
    request_id,
    helper_id,
    message,
    status
  ) VALUES (
    request_id,
    helper_id,
    message,
    response_status
  ) RETURNING id INTO response_id;
  
  -- Create notification for the requester
  INSERT INTO notifications(
    user_id,
    type,
    title,
    message,
    data,
    is_read
  ) VALUES (
    requester_id,
    'help_response',
    'Someone offered to help!',
    helper_name || ' has offered to help with your request: "' || request_title || '"',
    jsonb_build_object(
      'request_id', request_id,
      'response_id', response_id,
      'helper_id', helper_id
    ),
    false
  );
  
  -- Update help request history
  INSERT INTO help_request_history(
    request_id,
    user_id,
    action,
    old_data,
    new_data,
    notes
  ) VALUES (
    request_id,
    helper_id,
    'response_added',
    NULL,
    jsonb_build_object(
      'response_id', response_id,
      'helper_id', helper_id,
      'message', message
    ),
    'Help response added by ' || helper_name
  );
  
  RETURN jsonb_build_object(
    'response_id', response_id,
    'notification_sent', true
  );
END;
$$;

-- Function to complete a help request with notifications
CREATE OR REPLACE FUNCTION complete_help_request(
  request_id UUID,
  user_id UUID,
  feedback_text TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  old_request JSONB;
  updated_request JSONB;
  history_id UUID;
  helper_ids UUID[];
BEGIN
  -- Get the current request data for history
  SELECT to_jsonb(help_requests.*) INTO old_request
  FROM help_requests
  WHERE id = request_id;
  
  -- Update the help request status
  UPDATE help_requests
  SET 
    status = 'completed',
    updated_at = NOW()
  WHERE id = request_id
  RETURNING to_jsonb(help_requests.*) INTO updated_request;
  
  -- Create history record
  INSERT INTO help_request_history(
    request_id,
    user_id,
    action,
    old_data,
    new_data,
    notes
  ) VALUES (
    request_id,
    user_id,
    'request_completed',
    old_request,
    updated_request,
    COALESCE(feedback_text, 'Request marked as completed')
  ) RETURNING id INTO history_id;
  
  -- Get all helpers who responded to this request
  SELECT array_agg(DISTINCT helper_id) INTO helper_ids
  FROM help_responses
  WHERE request_id = request_id;
  
  -- Notify all helpers who responded
  IF helper_ids IS NOT NULL THEN
    INSERT INTO notifications(
      user_id,
      type,
      title,
      message,
      data,
      is_read
    )
    SELECT 
      helper_id,
      'help_request',
      'Help Request Completed',
      'A help request you responded to has been marked as completed',
      jsonb_build_object(
        'request_id', request_id,
        'completed_by', user_id,
        'history_id', history_id
      ),
      false
    FROM unnest(helper_ids) AS helper_id;
  END IF;
  
  RETURN jsonb_build_object(
    'request', updated_request,
    'history_id', history_id,
    'helpers_notified', array_length(helper_ids, 1)
  );
END;
$$;

-- Function to cancel a help request with notifications
CREATE OR REPLACE FUNCTION cancel_help_request(
  request_id UUID,
  user_id UUID,
  cancel_reason TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  old_request JSONB;
  updated_request JSONB;
  history_id UUID;
  helper_ids UUID[];
BEGIN
  -- Get the current request data for history
  SELECT to_jsonb(help_requests.*) INTO old_request
  FROM help_requests
  WHERE id = request_id;
  
  -- Update the help request status
  UPDATE help_requests
  SET 
    status = 'cancelled',
    updated_at = NOW()
  WHERE id = request_id
  RETURNING to_jsonb(help_requests.*) INTO updated_request;
  
  -- Create history record
  INSERT INTO help_request_history(
    request_id,
    user_id,
    action,
    old_data,
    new_data,
    notes
  ) VALUES (
    request_id,
    user_id,
    'request_cancelled',
    old_request,
    updated_request,
    COALESCE(cancel_reason, 'Request cancelled')
  ) RETURNING id INTO history_id;
  
  -- Get all helpers who responded to this request
  SELECT array_agg(DISTINCT helper_id) INTO helper_ids
  FROM help_responses
  WHERE request_id = request_id;
  
  -- Notify all helpers who responded
  IF helper_ids IS NOT NULL THEN
    INSERT INTO notifications(
      user_id,
      type,
      title,
      message,
      data,
      is_read
    )
    SELECT 
      helper_id,
      'help_request',
      'Help Request Cancelled',
      'A help request you responded to has been cancelled',
      jsonb_build_object(
        'request_id', request_id,
        'cancelled_by', user_id,
        'reason', COALESCE(cancel_reason, 'No reason provided'),
        'history_id', history_id
      ),
      false
    FROM unnest(helper_ids) AS helper_id;
  END IF;
  
  RETURN jsonb_build_object(
    'request', updated_request,
    'history_id', history_id,
    'helpers_notified', array_length(helper_ids, 1)
  );
END;
$$;

-- Function to send emergency alerts to users in a specific area
CREATE OR REPLACE FUNCTION send_emergency_alert(
  alert_area TEXT,
  alert_message TEXT,
  alert_category TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  affected_users UUID[];
  notification_count INT;
BEGIN
  -- Find users in the specified area
  SELECT array_agg(id) INTO affected_users
  FROM user_profiles
  WHERE location ILIKE '%' || alert_area || '%';
  
  -- If no users found, return early
  IF affected_users IS NULL OR array_length(affected_users, 1) = 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'No users found in the specified area',
      'users_notified', 0
    );
  END IF;
  
  -- Create notifications for all affected users
  INSERT INTO notifications(
    user_id,
    type,
    title,
    message,
    data,
    is_read
  )
  SELECT 
    user_id,
    'emergency_alert',
    alert_category || ' Alert in ' || alert_area,
    alert_message,
    jsonb_build_object(
      'area', alert_area,
      'category', alert_category,
      'timestamp', NOW()
    ),
    false
  FROM unnest(affected_users) AS user_id;
  
  GET DIAGNOSTICS notification_count = ROW_COUNT;
  
  -- Log the emergency alert
  INSERT INTO system_logs(
    level,
    category,
    message,
    metadata
  ) VALUES (
    'info',
    'emergency_alert',
    'Emergency alert sent to ' || notification_count || ' users in ' || alert_area,
    jsonb_build_object(
      'area', alert_area,
      'category', alert_category,
      'users_notified', notification_count
    )
  );
  
  RETURN jsonb_build_object(
    'success', true,
    'users_notified', notification_count,
    'area', alert_area
  );
END;
$$;

-- Drop the existing function before redefining it
DROP FUNCTION IF EXISTS auto_match_help_request(UUID);

-- Function to auto-match help requests with nearby helpers
CREATE OR REPLACE FUNCTION auto_match_help_request(
  request_id UUID
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  request_record RECORD;
  potential_helpers UUID[];
  notification_count INT;
BEGIN
  -- Get the help request details
  SELECT * INTO request_record
  FROM help_requests
  WHERE id = request_id;
  
  -- If request not found or doesn't have location data, return early
  IF request_record IS NULL OR request_record.location_lat IS NULL OR request_record.location_lng IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Request not found or missing location data',
      'helpers_notified', 0
    );
  END IF;
  
  -- Find potential helpers based on role and location
  -- In a real implementation, this would use PostGIS for proper geospatial queries
  -- For now, we'll use a simplified approach
  WITH helper_profiles AS (
    SELECT 
      up.id,
      up.location,
      -- Calculate rough distance (this is simplified)
      CASE 
        WHEN up.location ILIKE '%' || COALESCE(request_record.location_address, '') || '%' THEN 1
        ELSE 5
      END AS priority
    FROM user_profiles up
    WHERE (up.role = 'helper' OR up.role = 'both')
      AND up.is_verified = true
      AND up.id != request_record.user_id
  )
  SELECT array_agg(id) INTO potential_helpers
  FROM helper_profiles
  ORDER BY priority
  LIMIT 10;
  
  -- If no helpers found, return early
  IF potential_helpers IS NULL OR array_length(potential_helpers, 1) = 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'No suitable helpers found',
      'helpers_notified', 0
    );
  END IF;
  
  -- Create notifications for potential helpers
  INSERT INTO notifications(
    user_id,
    type,
    title,
    message,
    data,
    is_read
  )
  SELECT 
    helper_id,
    'help_request',
    CASE 
      WHEN request_record.urgency = 'critical' THEN 'CRITICAL: Help Needed Nearby'
      WHEN request_record.urgency = 'high' THEN 'URGENT: Help Request in Your Area'
      ELSE 'New Help Request Near You'
    END,
    'Someone needs ' || request_record.category || ' help' || 
    CASE 
      WHEN request_record.location_address IS NOT NULL THEN ' near ' || request_record.location_address
      ELSE ' in your area'
    END,
    jsonb_build_object(
      'request_id', request_id,
      'category', request_record.category,
      'urgency', request_record.urgency,
      'location_lat', request_record.location_lat,
      'location_lng', request_record.location_lng
    ),
    false
  FROM unnest(potential_helpers) AS helper_id;
  
  GET DIAGNOSTICS notification_count = ROW_COUNT;
  
  RETURN jsonb_build_object(
    'success', true,
    'helpers_notified', notification_count,
    'request_id', request_id
  );
END;
$$;

-- Trigger function to automatically notify helpers when a new help request is created
CREATE OR REPLACE FUNCTION notify_on_help_request()
RETURNS TRIGGER AS $$
BEGIN
  -- Call the auto-match function to find and notify nearby helpers
  PERFORM auto_match_help_request(NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function to notify the requester when a help response is created
CREATE OR REPLACE FUNCTION notify_on_help_response()
RETURNS TRIGGER AS $$
DECLARE
  requester_id UUID;
  request_title TEXT;
  helper_name TEXT;
BEGIN
  -- Get request information
  SELECT 
    hr.user_id, 
    hr.title
  INTO 
    requester_id, 
    request_title
  FROM help_requests hr
  WHERE hr.id = NEW.request_id;
  
  -- Get helper name
  SELECT name INTO helper_name
  FROM user_profiles
  WHERE id = NEW.helper_id;
  
  -- Create notification for the requester
  INSERT INTO notifications(
    user_id,
    type,
    title,
    message,
    data,
    is_read
  ) VALUES (
    requester_id,
    'help_response',
    'Someone offered to help!',
    helper_name || ' has offered to help with your request: "' || request_title || '"',
    jsonb_build_object(
      'request_id', NEW.request_id,
      'response_id', NEW.id,
      'helper_id', NEW.helper_id
    ),
    false
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function to log help request changes
CREATE OR REPLACE FUNCTION log_help_request_change()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO help_request_history(
      request_id,
      user_id,
      action,
      old_data,
      new_data,
      notes
    ) VALUES (
      NEW.id,
      NEW.user_id,
      'created',
      NULL,
      to_jsonb(NEW),
      'Help request created'
    );
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO help_request_history(
      request_id,
      user_id,
      action,
      old_data,
      new_data,
      notes
    ) VALUES (
      NEW.id,
      NEW.user_id,
      CASE 
        WHEN NEW.status != OLD.status THEN 'status_change'
        ELSE 'updated'
      END,
      to_jsonb(OLD),
      to_jsonb(NEW),
      CASE 
        WHEN NEW.status != OLD.status THEN 'Status changed from ' || OLD.status || ' to ' || NEW.status
        ELSE 'Help request updated'
      END
    );
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO help_request_history(
      request_id,
      user_id,
      action,
      old_data,
      new_data,
      notes
    ) VALUES (
      OLD.id,
      OLD.user_id,
      'deleted',
      to_jsonb(OLD),
      NULL,
      'Help request deleted'
    );
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Function to update the updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to format profile location
CREATE OR REPLACE FUNCTION format_profile_location()
RETURNS TRIGGER AS $$
BEGIN
  -- Simple formatting for location strings
  IF NEW.location IS NOT NULL THEN
    -- Remove extra spaces
    NEW.location = regexp_replace(NEW.location, '\s+', ' ', 'g');
    -- Trim whitespace
    NEW.location = trim(NEW.location);
    -- Ensure proper capitalization for major Indian cities
    NEW.location = regexp_replace(
      NEW.location, 
      '(^|\s)(mumbai|delhi|bangalore|chennai|kolkata|hyderabad|pune|ahmedabad|jaipur)(\s|$)', 
      '\1\2\3', 
      'gi'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Make sure all triggers are properly set up
DROP TRIGGER IF EXISTS update_help_requests_updated_at ON help_requests;
CREATE TRIGGER update_help_requests_updated_at
BEFORE UPDATE ON help_requests
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS help_request_history_trigger ON help_requests;
CREATE TRIGGER help_request_history_trigger
AFTER INSERT OR UPDATE OR DELETE ON help_requests
FOR EACH ROW
EXECUTE FUNCTION log_help_request_change();

DROP TRIGGER IF EXISTS on_help_request_created ON help_requests;
CREATE TRIGGER on_help_request_created
AFTER INSERT ON help_requests
FOR EACH ROW
EXECUTE FUNCTION notify_on_help_request();

DROP TRIGGER IF EXISTS on_help_response_created ON help_responses;
CREATE TRIGGER on_help_response_created
AFTER INSERT ON help_responses
FOR EACH ROW
EXECUTE FUNCTION notify_on_help_response();

DROP TRIGGER IF EXISTS update_help_responses_updated_at ON help_responses;
CREATE TRIGGER update_help_responses_updated_at
BEFORE UPDATE ON help_responses
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS format_profile_location_trigger ON user_profiles;
CREATE TRIGGER format_profile_location_trigger
BEFORE INSERT OR UPDATE OF location ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION format_profile_location();

DROP TRIGGER IF EXISTS update_emergency_contacts_updated_at ON emergency_contacts;
CREATE TRIGGER update_emergency_contacts_updated_at
BEFORE UPDATE ON emergency_contacts
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();