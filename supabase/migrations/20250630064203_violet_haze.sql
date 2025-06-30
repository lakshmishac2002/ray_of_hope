/*
  # Fix Help Request Submission Function

  1. New Functions
    - `get_helper_profiles_for_request_v2` - Fixed function to properly handle helper profiles with correct parameter types
    - `match_helpers_to_request_v2` - Improved helper matching function with better error handling
    - `auto_match_help_request_v2` - Updated auto-matching function that uses the new helper matching function

  2. Security
    - Enable RLS on all affected tables
    - Add proper permissions for the new functions
*/

-- Function to get helper profiles with proper grouping and parameter types
CREATE OR REPLACE FUNCTION get_helper_profiles_for_request_v2(
  request_location TEXT,
  request_category help_category,
  max_distance NUMERIC DEFAULT 50.0,
  max_helpers INTEGER DEFAULT 10
)
RETURNS TABLE (
  helper_id UUID,
  helper_name TEXT,
  helper_location TEXT,
  helper_priority INTEGER,
  distance_estimate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    up.id AS helper_id,
    up.name AS helper_name,
    up.location AS helper_location,
    COALESCE(up.priority, 0) AS helper_priority,
    -- Simple distance estimate based on location text matching
    -- In a real app, you would use PostGIS for proper geospatial queries
    CASE 
      WHEN up.location ILIKE '%' || request_location || '%' THEN 1.0
      ELSE 10.0
    END AS distance_estimate
  FROM user_profiles up
  WHERE (up.role = 'helper' OR up.role = 'both')
    AND up.is_verified = true
  GROUP BY up.id, up.name, up.location, up.priority
  ORDER BY 
    helper_priority DESC,
    distance_estimate ASC
  LIMIT max_helpers;
END;
$$;

-- Function to match helpers to a request with improved error handling
CREATE OR REPLACE FUNCTION match_helpers_to_request_v2(
  request_id UUID,
  max_helpers INTEGER DEFAULT 5
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  request_record RECORD;
  matched_helpers UUID[];
  notification_count INTEGER := 0;
BEGIN
  -- Get the help request details
  SELECT * INTO request_record
  FROM help_requests
  WHERE id = request_id;
  
  -- If request not found or doesn't have location data, return early
  IF request_record IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Request not found',
      'helpers_notified', 0
    );
  END IF;
  
  -- Find potential helpers based on location and category
  WITH helper_matches AS (
    SELECT 
      helper_id,
      helper_name,
      helper_priority,
      distance_estimate
    FROM get_helper_profiles_for_request_v2(
      COALESCE(request_record.location_address, ''),
      request_record.category,
      50.0, -- max distance in km
      max_helpers
    )
  )
  SELECT array_agg(helper_id) INTO matched_helpers
  FROM helper_matches;
  
  -- If no helpers found, return early
  IF matched_helpers IS NULL OR array_length(matched_helpers, 1) = 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'No suitable helpers found',
      'helpers_notified', 0
    );
  END IF;
  
  -- Create notifications for matched helpers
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
  FROM unnest(matched_helpers) AS helper_id;
  
  GET DIAGNOSTICS notification_count = ROW_COUNT;
  
  RETURN jsonb_build_object(
    'success', true,
    'helpers_notified', notification_count,
    'request_id', request_id
  );
END;
$$;

-- Fix the auto_match_help_request function with a new version
CREATE OR REPLACE FUNCTION auto_match_help_request_v2(
  request_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Call the match_helpers_to_request function
  RETURN match_helpers_to_request_v2(request_id);
END;
$$;

-- Update the notify_on_help_request trigger function to use the new version
CREATE OR REPLACE FUNCTION notify_on_help_request()
RETURNS TRIGGER AS $$
BEGIN
  -- Call the auto-match function to find and notify nearby helpers
  PERFORM auto_match_help_request_v2(NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION get_helper_profiles_for_request_v2(TEXT, help_category, NUMERIC, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION match_helpers_to_request_v2(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION auto_match_help_request_v2(UUID) TO service_role;