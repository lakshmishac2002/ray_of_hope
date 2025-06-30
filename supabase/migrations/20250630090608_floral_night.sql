-- Fix the get_helper_profiles_for_request function to handle the correct parameter types
CREATE OR REPLACE FUNCTION get_helper_profiles_for_request(
  request_location TEXT,
  request_category help_category,
  request_lat NUMERIC,
  request_helpers INTEGER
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
  ORDER BY 
    helper_priority DESC,
    distance_estimate ASC
  LIMIT request_helpers;
END;
$$;

-- Update the auto_match_help_request function to use the correct parameter types
CREATE OR REPLACE FUNCTION auto_match_help_request(
  request_id UUID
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
  
  -- If request not found, return early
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
    FROM get_helper_profiles_for_request(
      COALESCE(request_record.location_address, ''),
      request_record.category,
      COALESCE(request_record.location_lat, 0),
      COALESCE(request_record.max_helpers, 5)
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

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION get_helper_profiles_for_request(TEXT, help_category, NUMERIC, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION auto_match_help_request(UUID) TO service_role;