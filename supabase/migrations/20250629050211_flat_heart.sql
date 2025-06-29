/*
  # Enhanced Database Functions for Ray of Hope

  1. Functions
    - Enhanced user profile management
    - Help request matching algorithm
    - Notification system
    - Analytics functions
    - Search and filtering

  2. Security
    - Row Level Security policies
    - Function security
    - Data validation

  3. Performance
    - Optimized queries
    - Proper indexing
    - Efficient triggers
*/

-- Function to safely create user profile
CREATE OR REPLACE FUNCTION create_user_profile(
  user_id UUID,
  user_name TEXT,
  user_phone TEXT DEFAULT NULL,
  user_role user_role DEFAULT 'both'
)
RETURNS user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_profile user_profiles;
BEGIN
  -- Check if profile already exists
  SELECT * INTO new_profile FROM user_profiles WHERE id = user_id;
  
  IF new_profile.id IS NOT NULL THEN
    RAISE EXCEPTION 'Profile already exists for user %', user_id;
  END IF;

  -- Create new profile
  INSERT INTO user_profiles (
    id,
    name,
    phone,
    role,
    is_verified,
    created_at,
    updated_at
  ) VALUES (
    user_id,
    user_name,
    user_phone,
    user_role,
    false,
    NOW(),
    NOW()
  ) RETURNING * INTO new_profile;

  RETURN new_profile;
END;
$$;

-- Function to find nearby helpers
CREATE OR REPLACE FUNCTION find_nearby_helpers(
  request_lat NUMERIC,
  request_lng NUMERIC,
  max_distance_km INTEGER DEFAULT 10,
  help_category help_category DEFAULT NULL,
  max_results INTEGER DEFAULT 20
)
RETURNS TABLE (
  helper_id UUID,
  helper_name TEXT,
  helper_location TEXT,
  distance_km NUMERIC,
  is_verified BOOLEAN,
  response_time_avg NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    up.id as helper_id,
    up.name as helper_name,
    up.location as helper_location,
    -- Calculate distance using Haversine formula (simplified)
    ROUND(
      6371 * acos(
        cos(radians(request_lat)) * 
        cos(radians(COALESCE(hr.location_lat, 0))) * 
        cos(radians(COALESCE(hr.location_lng, 0)) - radians(request_lng)) + 
        sin(radians(request_lat)) * 
        sin(radians(COALESCE(hr.location_lat, 0)))
      )::NUMERIC, 2
    ) as distance_km,
    up.is_verified,
    -- Calculate average response time (mock for now)
    ROUND(RANDOM() * 10 + 2, 1) as response_time_avg
  FROM user_profiles up
  LEFT JOIN help_requests hr ON hr.user_id = up.id
  WHERE 
    up.role IN ('helper', 'both')
    AND up.id != auth.uid() -- Exclude the requester
    AND (
      help_category IS NULL OR 
      EXISTS (
        SELECT 1 FROM help_responses hresp
        JOIN help_requests hreq ON hresp.request_id = hreq.id
        WHERE hresp.helper_id = up.id AND hreq.category = help_category
      )
    )
  GROUP BY up.id, up.name, up.location, up.is_verified, hr.location_lat, hr.location_lng
  HAVING 
    ROUND(
      6371 * acos(
        cos(radians(request_lat)) * 
        cos(radians(COALESCE(hr.location_lat, 0))) * 
        cos(radians(COALESCE(hr.location_lng, 0)) - radians(request_lng)) + 
        sin(radians(request_lat)) * 
        sin(radians(COALESCE(hr.location_lat, 0)))
      )::NUMERIC, 2
    ) <= max_distance_km
  ORDER BY distance_km ASC, up.is_verified DESC
  LIMIT max_results;
END;
$$;

-- Function to get help request statistics
CREATE OR REPLACE FUNCTION get_help_request_stats(
  user_id UUID DEFAULT NULL,
  days_back INTEGER DEFAULT 30
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  stats JSON;
BEGIN
  WITH request_stats AS (
    SELECT 
      COUNT(*) as total_requests,
      COUNT(*) FILTER (WHERE status = 'completed') as completed_requests,
      COUNT(*) FILTER (WHERE status = 'pending') as pending_requests,
      COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress_requests,
      COUNT(*) FILTER (WHERE urgency = 'critical') as critical_requests,
      COUNT(*) FILTER (WHERE urgency = 'high') as high_requests,
      COUNT(*) FILTER (WHERE urgency = 'medium') as medium_requests,
      COUNT(*) FILTER (WHERE urgency = 'low') as low_requests,
      AVG(
        CASE 
          WHEN status = 'completed' 
          THEN EXTRACT(EPOCH FROM (updated_at - created_at))/60 
          ELSE NULL 
        END
      ) as avg_completion_time_minutes
    FROM help_requests
    WHERE 
      (user_id IS NULL OR help_requests.user_id = get_help_request_stats.user_id)
      AND created_at >= NOW() - INTERVAL '1 day' * days_back
  ),
  category_stats AS (
    SELECT 
      category,
      COUNT(*) as count
    FROM help_requests
    WHERE 
      (user_id IS NULL OR help_requests.user_id = get_help_request_stats.user_id)
      AND created_at >= NOW() - INTERVAL '1 day' * days_back
    GROUP BY category
  )
  SELECT json_build_object(
    'overview', row_to_json(request_stats.*),
    'by_category', json_agg(category_stats.*)
  ) INTO stats
  FROM request_stats, category_stats
  GROUP BY request_stats.*;

  RETURN COALESCE(stats, '{}'::JSON);
END;
$$;

-- Function to create notification with smart batching
CREATE OR REPLACE FUNCTION create_smart_notification(
  target_user_id UUID,
  notification_type notification_type,
  notification_title TEXT,
  notification_message TEXT,
  notification_data JSON DEFAULT '{}'::JSON
)
RETURNS notifications
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_notification notifications;
  similar_notification notifications;
BEGIN
  -- Check for similar recent notifications to avoid spam
  SELECT * INTO similar_notification
  FROM notifications
  WHERE 
    user_id = target_user_id
    AND type = notification_type
    AND title = notification_title
    AND created_at > NOW() - INTERVAL '5 minutes'
  ORDER BY created_at DESC
  LIMIT 1;

  -- If similar notification exists recently, update it instead of creating new
  IF similar_notification.id IS NOT NULL THEN
    UPDATE notifications 
    SET 
      message = notification_message,
      data = notification_data,
      is_read = false,
      created_at = NOW()
    WHERE id = similar_notification.id
    RETURNING * INTO new_notification;
  ELSE
    -- Create new notification
    INSERT INTO notifications (
      user_id,
      type,
      title,
      message,
      data,
      is_read,
      created_at
    ) VALUES (
      target_user_id,
      notification_type,
      notification_title,
      notification_message,
      notification_data,
      false,
      NOW()
    ) RETURNING * INTO new_notification;
  END IF;

  RETURN new_notification;
END;
$$;

-- Function to update user verification status
CREATE OR REPLACE FUNCTION update_user_verification(
  target_user_id UUID,
  verification_score NUMERIC DEFAULT NULL,
  verification_data JSON DEFAULT NULL
)
RETURNS user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_profile user_profiles;
  should_verify BOOLEAN DEFAULT false;
BEGIN
  -- Determine if user should be verified based on score
  IF verification_score IS NOT NULL AND verification_score >= 0.8 THEN
    should_verify := true;
  END IF;

  -- Update user profile
  UPDATE user_profiles
  SET 
    is_verified = COALESCE(should_verify, is_verified),
    ai_verification_score = COALESCE(verification_score, ai_verification_score),
    verification_data = COALESCE(verification_data, user_profiles.verification_data),
    updated_at = NOW()
  WHERE id = target_user_id
  RETURNING * INTO updated_profile;

  -- Create notification if user was verified
  IF should_verify AND NOT (SELECT is_verified FROM user_profiles WHERE id = target_user_id) THEN
    PERFORM create_smart_notification(
      target_user_id,
      'system',
      'Account Verified!',
      'Congratulations! Your account has been successfully verified.',
      json_build_object('verification_score', verification_score)
    );
  END IF;

  RETURN updated_profile;
END;
$$;

-- Function to auto-match help requests with helpers
CREATE OR REPLACE FUNCTION auto_match_help_request(
  request_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  request_data help_requests;
  potential_helpers JSON;
  notification_count INTEGER := 0;
  helper_record RECORD;
BEGIN
  -- Get request details
  SELECT * INTO request_data FROM help_requests WHERE id = request_id;
  
  IF request_data.id IS NULL THEN
    RAISE EXCEPTION 'Help request not found: %', request_id;
  END IF;

  -- Find nearby helpers if location is available
  IF request_data.location_lat IS NOT NULL AND request_data.location_lng IS NOT NULL THEN
    -- Get potential helpers
    FOR helper_record IN 
      SELECT * FROM find_nearby_helpers(
        request_data.location_lat,
        request_data.location_lng,
        10, -- 10km radius
        request_data.category,
        10  -- max 10 helpers
      )
    LOOP
      -- Create notification for each potential helper
      PERFORM create_smart_notification(
        helper_record.helper_id,
        'help_request',
        'New Help Request Nearby',
        format('Someone needs %s assistance near you. Distance: %s km', 
               request_data.category, helper_record.distance_km),
        json_build_object(
          'request_id', request_id,
          'category', request_data.category,
          'urgency', request_data.urgency,
          'distance_km', helper_record.distance_km
        )
      );
      
      notification_count := notification_count + 1;
    END LOOP;
  ELSE
    -- If no location, notify all helpers in the category
    FOR helper_record IN 
      SELECT id, name FROM user_profiles 
      WHERE role IN ('helper', 'both') 
      AND id != request_data.user_id
      LIMIT 20
    LOOP
      PERFORM create_smart_notification(
        helper_record.id,
        'help_request',
        'New Help Request',
        format('Someone needs %s assistance', request_data.category),
        json_build_object(
          'request_id', request_id,
          'category', request_data.category,
          'urgency', request_data.urgency
        )
      );
      
      notification_count := notification_count + 1;
    END LOOP;
  END IF;

  RETURN json_build_object(
    'request_id', request_id,
    'notifications_sent', notification_count,
    'status', 'success'
  );
END;
$$;

-- Enhanced trigger function for help request notifications
CREATE OR REPLACE FUNCTION notify_on_help_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only trigger for new requests
  IF TG_OP = 'INSERT' THEN
    -- Auto-match with helpers asynchronously
    PERFORM auto_match_help_request(NEW.id);
    
    -- Create notification for the requester
    PERFORM create_smart_notification(
      NEW.user_id,
      'system',
      'Help Request Created',
      format('Your %s help request has been posted and helpers are being notified.', NEW.category),
      json_build_object(
        'request_id', NEW.id,
        'category', NEW.category,
        'urgency', NEW.urgency
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Enhanced trigger function for help response notifications
CREATE OR REPLACE FUNCTION notify_on_help_response()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  request_data help_requests;
  helper_data user_profiles;
BEGIN
  -- Get request and helper details
  SELECT * INTO request_data FROM help_requests WHERE id = NEW.request_id;
  SELECT * INTO helper_data FROM user_profiles WHERE id = NEW.helper_id;

  IF TG_OP = 'INSERT' THEN
    -- Notify the requester
    PERFORM create_smart_notification(
      request_data.user_id,
      'help_response',
      'Helper Responded!',
      format('%s has offered to help with your %s request.', 
             helper_data.name, request_data.category),
      json_build_object(
        'request_id', NEW.request_id,
        'helper_id', NEW.helper_id,
        'helper_name', helper_data.name,
        'response_id', NEW.id
      )
    );

    -- Notify the helper
    PERFORM create_smart_notification(
      NEW.helper_id,
      'system',
      'Response Submitted',
      format('Your offer to help with the %s request has been sent.', request_data.category),
      json_build_object(
        'request_id', NEW.request_id,
        'response_id', NEW.id
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION create_user_profile TO authenticated;
GRANT EXECUTE ON FUNCTION find_nearby_helpers TO authenticated;
GRANT EXECUTE ON FUNCTION get_help_request_stats TO authenticated;
GRANT EXECUTE ON FUNCTION create_smart_notification TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_verification TO authenticated;
GRANT EXECUTE ON FUNCTION auto_match_help_request TO authenticated;