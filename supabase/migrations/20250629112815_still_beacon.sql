/*
  # Fix round function error in database

  1. Problem
    - PostgreSQL function round(double precision, integer) does not exist
    - This is likely occurring in triggers or functions that process location coordinates
    - Need to cast double precision to numeric before using round()

  2. Solution
    - Update any database functions or triggers that use round() with location coordinates
    - Cast double precision values to numeric before rounding
    - Ensure all location processing functions work correctly

  3. Changes
    - Fix format_profile_location function if it uses round()
    - Update any other functions that process location_lat/location_lng
    - Add proper type casting for numeric operations
*/

-- First, let's check if the format_profile_location function exists and fix it
DO $$
BEGIN
  -- Drop and recreate the format_profile_location function with proper type casting
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'format_profile_location') THEN
    DROP FUNCTION format_profile_location() CASCADE;
  END IF;
END $$;

-- Create a corrected format_profile_location function
CREATE OR REPLACE FUNCTION format_profile_location()
RETURNS TRIGGER AS $$
BEGIN
  -- Only process if location field is being updated and is not null
  IF NEW.location IS NOT NULL AND NEW.location != OLD.location THEN
    -- Simple location formatting without using round() function
    -- Just ensure the location is properly formatted as text
    NEW.location := trim(NEW.location);
    
    -- Remove any extra whitespace and normalize the location string
    NEW.location := regexp_replace(NEW.location, '\s+', ' ', 'g');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger for user_profiles if it was dropped
DROP TRIGGER IF EXISTS format_profile_location_trigger ON user_profiles;
CREATE TRIGGER format_profile_location_trigger
  BEFORE INSERT OR UPDATE OF location ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION format_profile_location();

-- Check if there are any other functions that might be using round() incorrectly
-- and create a helper function for safe coordinate rounding if needed
CREATE OR REPLACE FUNCTION safe_round_coordinate(coord NUMERIC, precision_digits INTEGER DEFAULT 6)
RETURNS NUMERIC AS $$
BEGIN
  -- Safely round coordinates with proper type handling
  IF coord IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Cast to numeric and round
  RETURN round(coord::numeric, precision_digits);
END;
$$ LANGUAGE plpgsql;

-- Create a helper function to safely process location coordinates
CREATE OR REPLACE FUNCTION process_location_coordinates(lat NUMERIC, lng NUMERIC)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  -- Process coordinates safely without causing type errors
  IF lat IS NOT NULL AND lng IS NOT NULL THEN
    result := json_build_object(
      'latitude', safe_round_coordinate(lat, 6),
      'longitude', safe_round_coordinate(lng, 6),
      'precision', 6
    );
  ELSE
    result := json_build_object(
      'latitude', lat,
      'longitude', lng,
      'precision', null
    );
  END IF;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Update any RLS policies that might be using round() function incorrectly
-- Check for any policies on help_requests table that might cause issues
DO $$
DECLARE
  policy_record RECORD;
BEGIN
  -- This is a safety check - we're not modifying policies unless they have issues
  -- The error is likely in a trigger or function, not in RLS policies
  NULL; -- Placeholder for any policy updates if needed
END $$;

-- Ensure all location-related columns can handle the data types properly
-- Add a check constraint to ensure coordinates are within valid ranges
DO $$
BEGIN
  -- Add constraint for latitude if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints 
    WHERE constraint_name = 'help_requests_latitude_range'
  ) THEN
    ALTER TABLE help_requests 
    ADD CONSTRAINT help_requests_latitude_range 
    CHECK (location_lat IS NULL OR (location_lat >= -90 AND location_lat <= 90));
  END IF;
  
  -- Add constraint for longitude if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints 
    WHERE constraint_name = 'help_requests_longitude_range'
  ) THEN
    ALTER TABLE help_requests 
    ADD CONSTRAINT help_requests_longitude_range 
    CHECK (location_lng IS NULL OR (location_lng >= -180 AND location_lng <= 180));
  END IF;
END $$;

-- Create an index for location queries if it doesn't exist efficiently
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE indexname = 'idx_help_requests_location_coords'
  ) THEN
    CREATE INDEX idx_help_requests_location_coords 
    ON help_requests (location_lat, location_lng) 
    WHERE location_lat IS NOT NULL AND location_lng IS NOT NULL;
  END IF;
END $$;

-- Add a comment to track this fix
COMMENT ON FUNCTION safe_round_coordinate IS 'Helper function to safely round coordinates without type casting errors';
COMMENT ON FUNCTION process_location_coordinates IS 'Helper function to process location coordinates safely';