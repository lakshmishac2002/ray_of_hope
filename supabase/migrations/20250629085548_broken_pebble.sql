/*
  # Fix Location Coordinate Rounding Functions

  1. New Functions
    - `safe_round_coordinates` - Safely rounds location coordinates by casting double precision to numeric
    - `get_or_create_location_cache` - Helper function for location caching with proper coordinate handling

  2. Updates
    - Recreate `log_help_request_change` function with proper type handling
    - Add proper permissions for new functions

  3. Security
    - All functions use SECURITY DEFINER for proper access control
    - Grant execute permissions to authenticated users
*/

-- Create a helper function for safe location coordinate rounding
CREATE OR REPLACE FUNCTION safe_round_coordinates(coord double precision, precision_digits integer DEFAULT 7)
RETURNS numeric AS $$
BEGIN
  IF coord IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN round(coord::numeric, precision_digits);
END;
$$ LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER;

-- Add a comment explaining the function
COMMENT ON FUNCTION safe_round_coordinates IS 'Safely rounds location coordinates by casting double precision to numeric before rounding';

-- Drop existing log_help_request_change function if it exists
DROP FUNCTION IF EXISTS log_help_request_change() CASCADE;

-- Recreate the log_help_request_change function with proper type handling
CREATE OR REPLACE FUNCTION log_help_request_change()
RETURNS TRIGGER AS $$
DECLARE
  action_type text;
  old_data jsonb;
  new_data jsonb;
BEGIN
  -- Determine action type
  IF TG_OP = 'INSERT' THEN
    action_type := 'created';
    old_data := NULL;
    new_data := row_to_json(NEW)::jsonb;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != NEW.status THEN
      action_type := 'status_changed';
    ELSE
      action_type := 'updated';
    END IF;
    old_data := row_to_json(OLD)::jsonb;
    new_data := row_to_json(NEW)::jsonb;
  ELSIF TG_OP = 'DELETE' THEN
    action_type := 'deleted';
    old_data := row_to_json(OLD)::jsonb;
    new_data := NULL;
  END IF;

  -- Insert history record
  INSERT INTO help_request_history (
    request_id,
    user_id,
    action,
    old_data,
    new_data,
    created_at
  ) VALUES (
    COALESCE(NEW.id, OLD.id),
    COALESCE(NEW.user_id, OLD.user_id),
    action_type,
    old_data,
    new_data,
    now()
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
DROP TRIGGER IF EXISTS help_request_history_trigger ON help_requests;
CREATE TRIGGER help_request_history_trigger
  AFTER INSERT OR UPDATE OR DELETE ON help_requests
  FOR EACH ROW EXECUTE FUNCTION log_help_request_change();

-- Create a function to safely get or create location cache entries
CREATE OR REPLACE FUNCTION get_or_create_location_cache(
  lat double precision,
  lng double precision,
  address text DEFAULT NULL
)
RETURNS jsonb AS $$
DECLARE
  location_key text;
  location_data jsonb;
BEGIN
  -- Create location key with proper numeric casting
  location_key := safe_round_coordinates(lat, 3)::text || ',' || safe_round_coordinates(lng, 3)::text;
  
  -- Try to get from cache
  SELECT jsonb_build_object(
    'id', id,
    'location_key', location_key,
    'address', COALESCE(address, 'Unknown location'),
    'city', city,
    'state', state,
    'country', country,
    'postal_code', postal_code,
    'geocoded_at', geocoded_at
  ) INTO location_data
  FROM location_cache
  WHERE location_cache.location_key = get_or_create_location_cache.location_key
  ORDER BY geocoded_at DESC
  LIMIT 1;
  
  -- If not in cache, create a new entry
  IF location_data IS NULL THEN
    INSERT INTO location_cache (
      location_key,
      address,
      geocoded_at,
      created_at
    ) VALUES (
      get_or_create_location_cache.location_key,
      COALESCE(get_or_create_location_cache.address, 'Location pending geocoding'),
      now(),
      now()
    )
    RETURNING jsonb_build_object(
      'id', id,
      'location_key', get_or_create_location_cache.location_key,
      'address', COALESCE(get_or_create_location_cache.address, 'Location pending geocoding'),
      'geocoded_at', geocoded_at
    ) INTO location_data;
  END IF;
  
  RETURN location_data;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION safe_round_coordinates TO authenticated;
GRANT EXECUTE ON FUNCTION get_or_create_location_cache TO authenticated;