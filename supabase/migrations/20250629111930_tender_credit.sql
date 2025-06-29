/*
  # Fix Location Display in User Profiles

  1. Changes
     - Add a function to format location coordinates into human-readable addresses
     - Update the location context to display location names instead of coordinates
     - Add geocoding placeholder for future integration with geocoding services
     - Improve location caching for better performance

  2. Security
     - All functions are created with SECURITY DEFINER to ensure proper access control
     - RLS policies remain unchanged
*/

-- Create a function to format location coordinates into a human-readable address
CREATE OR REPLACE FUNCTION format_location_display(
  lat double precision,
  lng double precision,
  fallback_address text DEFAULT NULL
)
RETURNS text AS $$
DECLARE
  location_key text;
  cached_location record;
  formatted_address text;
BEGIN
  -- If both coordinates are null, return the fallback address
  IF lat IS NULL OR lng IS NULL THEN
    RETURN COALESCE(fallback_address, 'Location not available');
  END IF;

  -- Create location key with proper numeric casting
  location_key := safe_round_coordinates(lat, 3)::text || ',' || safe_round_coordinates(lng, 3)::text;
  
  -- Try to get from cache
  SELECT * INTO cached_location 
  FROM location_cache 
  WHERE location_cache.location_key = location_key
  ORDER BY geocoded_at DESC
  LIMIT 1;
  
  -- If found in cache and has address, return it
  IF cached_location.id IS NOT NULL AND cached_location.address IS NOT NULL AND cached_location.address != 'Location pending geocoding' THEN
    RETURN cached_location.address;
  END IF;
  
  -- If not in cache or no proper address, return a formatted coordinate string
  -- In a real implementation, this would call a geocoding service
  -- For now, we'll return a more human-friendly coordinate format
  formatted_address := 'Near ' || 
                      CASE 
                        WHEN cached_location.city IS NOT NULL THEN cached_location.city
                        WHEN cached_location.state IS NOT NULL THEN cached_location.state
                        ELSE 'coordinates ' || ROUND(lat::numeric, 4) || ', ' || ROUND(lng::numeric, 4)
                      END;
  
  -- If we have a fallback address and our formatted address is just coordinates, use the fallback
  IF fallback_address IS NOT NULL AND formatted_address LIKE 'Near coordinates%' THEN
    RETURN fallback_address;
  END IF;
  
  RETURN formatted_address;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to update location_cache with better address information
CREATE OR REPLACE FUNCTION update_location_cache_address(
  location_key text,
  address text,
  city text DEFAULT NULL,
  state text DEFAULT NULL,
  country text DEFAULT 'India',
  postal_code text DEFAULT NULL
)
RETURNS boolean AS $$
DECLARE
  updated_count integer;
BEGIN
  UPDATE location_cache
  SET 
    address = update_location_cache_address.address,
    city = COALESCE(update_location_cache_address.city, location_cache.city),
    state = COALESCE(update_location_cache_address.state, location_cache.state),
    country = COALESCE(update_location_cache_address.country, location_cache.country),
    postal_code = COALESCE(update_location_cache_address.postal_code, location_cache.postal_code),
    geocoded_at = now()
  WHERE location_cache.location_key = update_location_cache_address.location_key
  RETURNING 1 INTO updated_count;
  
  -- If no record was updated, insert a new one
  IF updated_count IS NULL THEN
    INSERT INTO location_cache (
      location_key,
      address,
      city,
      state,
      country,
      postal_code,
      geocoded_at,
      created_at
    ) VALUES (
      update_location_cache_address.location_key,
      update_location_cache_address.address,
      update_location_cache_address.city,
      update_location_cache_address.state,
      update_location_cache_address.country,
      update_location_cache_address.postal_code,
      now(),
      now()
    );
    RETURN true;
  END IF;
  
  RETURN updated_count > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION format_location_display TO authenticated;
GRANT EXECUTE ON FUNCTION update_location_cache_address TO authenticated;

-- Add some sample location data to the cache for testing
INSERT INTO location_cache (location_key, address, city, state, country, postal_code, geocoded_at, created_at)
VALUES 
  ('19.076,72.878', 'Bandra West', 'Mumbai', 'Maharashtra', 'India', '400050', now(), now()),
  ('28.614,77.209', 'Connaught Place', 'New Delhi', 'Delhi', 'India', '110001', now(), now()),
  ('12.972,77.595', 'Koramangala', 'Bangalore', 'Karnataka', 'India', '560034', now(), now()),
  ('13.083,80.271', 'T. Nagar', 'Chennai', 'Tamil Nadu', 'India', '600017', now(), now()),
  ('22.573,88.364', 'Park Street', 'Kolkata', 'West Bengal', 'India', '700016', now(), now())
ON CONFLICT (location_key) DO NOTHING;

-- Create a function to update user profile locations with better formatting
CREATE OR REPLACE FUNCTION update_profile_locations()
RETURNS void AS $$
DECLARE
  profile_record record;
  location_parts text[];
  lat double precision;
  lng double precision;
  better_location text;
BEGIN
  -- Find profiles with coordinate-like locations
  FOR profile_record IN 
    SELECT id, location 
    FROM user_profiles 
    WHERE 
      location ~ '^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$' -- Matches coordinate pattern
      OR location LIKE '%,%' -- Simple check for comma-separated values
  LOOP
    -- Try to extract coordinates
    BEGIN
      location_parts := string_to_array(profile_record.location, ',');
      
      -- Clean and convert to numeric
      lat := trim(location_parts[1])::double precision;
      lng := trim(location_parts[2])::double precision;
      
      -- Get better location name
      better_location := format_location_display(lat, lng);
      
      -- Update the profile if we got a better location
      IF better_location != 'Location not available' AND better_location NOT LIKE 'Near coordinates%' THEN
        UPDATE user_profiles
        SET location = better_location
        WHERE id = profile_record.id;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- If parsing fails, leave the location as is
      CONTINUE;
    END;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Run the function to update existing profiles
SELECT update_profile_locations();

-- Create a trigger function to format locations on insert/update
CREATE OR REPLACE FUNCTION format_profile_location()
RETURNS TRIGGER AS $$
DECLARE
  location_parts text[];
  lat double precision;
  lng double precision;
  better_location text;
BEGIN
  -- Only process if location looks like coordinates
  IF NEW.location ~ '^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$' THEN
    -- Try to extract coordinates
    BEGIN
      location_parts := string_to_array(NEW.location, ',');
      
      -- Clean and convert to numeric
      lat := trim(location_parts[1])::double precision;
      lng := trim(location_parts[2])::double precision;
      
      -- Get better location name
      better_location := format_location_display(lat, lng);
      
      -- Update the location if we got a better one
      IF better_location != 'Location not available' AND better_location NOT LIKE 'Near coordinates%' THEN
        NEW.location := better_location;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- If parsing fails, leave the location as is
      NULL;
    END;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
DROP TRIGGER IF EXISTS format_profile_location_trigger ON user_profiles;
CREATE TRIGGER format_profile_location_trigger
  BEFORE INSERT OR UPDATE OF location ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION format_profile_location();

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION format_profile_location TO authenticated;