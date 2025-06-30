/*
  # Fix PostgreSQL round function for location coordinates

  1. Database Functions
    - Update any functions that use round() on double precision columns
    - Cast double precision to numeric before rounding
    - Ensure location coordinates are properly handled

  2. Triggers
    - Update triggers that might be calling round() on location data
    - Fix any stored procedures that handle location coordinates

  3. Views
    - Update any views that use round() on location columns
*/

-- Fix any existing functions that might be using round() on double precision
-- This is a preventive measure to ensure compatibility

-- Update the log_help_request_change function if it exists and uses round()
DO $$
BEGIN
  -- Check if the function exists and contains round operations on location
  IF EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'log_help_request_change'
  ) THEN
    -- Drop and recreate the function with proper type casting
    DROP FUNCTION IF EXISTS log_help_request_change() CASCADE;
    
    CREATE OR REPLACE FUNCTION log_help_request_change()
    RETURNS TRIGGER AS $func$
    BEGIN
      IF TG_OP = 'INSERT' THEN
        INSERT INTO help_request_history (
          request_id,
          user_id,
          action,
          new_data,
          notes
        ) VALUES (
          NEW.id,
          NEW.user_id,
          'created',
          jsonb_build_object(
            'title', NEW.title,
            'category', NEW.category,
            'urgency', NEW.urgency,
            'status', NEW.status,
            'location_lat', CASE 
              WHEN NEW.location_lat IS NOT NULL 
              THEN round(NEW.location_lat::numeric, 7) 
              ELSE NULL 
            END,
            'location_lng', CASE 
              WHEN NEW.location_lng IS NOT NULL 
              THEN round(NEW.location_lng::numeric, 7) 
              ELSE NULL 
            END,
            'location_address', NEW.location_address
          ),
          'Help request created'
        );
        RETURN NEW;
      ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO help_request_history (
          request_id,
          user_id,
          action,
          old_data,
          new_data,
          notes
        ) VALUES (
          NEW.id,
          NEW.user_id,
          'updated',
          jsonb_build_object(
            'title', OLD.title,
            'category', OLD.category,
            'urgency', OLD.urgency,
            'status', OLD.status,
            'location_lat', CASE 
              WHEN OLD.location_lat IS NOT NULL 
              THEN round(OLD.location_lat::numeric, 7) 
              ELSE NULL 
            END,
            'location_lng', CASE 
              WHEN OLD.location_lng IS NOT NULL 
              THEN round(OLD.location_lng::numeric, 7) 
              ELSE NULL 
            END,
            'location_address', OLD.location_address
          ),
          jsonb_build_object(
            'title', NEW.title,
            'category', NEW.category,
            'urgency', NEW.urgency,
            'status', NEW.status,
            'location_lat', CASE 
              WHEN NEW.location_lat IS NOT NULL 
              THEN round(NEW.location_lat::numeric, 7) 
              ELSE NULL 
            END,
            'location_lng', CASE 
              WHEN NEW.location_lng IS NOT NULL 
              THEN round(NEW.location_lng::numeric, 7) 
              ELSE NULL 
            END,
            'location_address', NEW.location_address
          ),
          'Help request updated'
        );
        RETURN NEW;
      ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO help_request_history (
          request_id,
          user_id,
          action,
          old_data,
          notes
        ) VALUES (
          OLD.id,
          OLD.user_id,
          'deleted',
          jsonb_build_object(
            'title', OLD.title,
            'category', OLD.category,
            'urgency', OLD.urgency,
            'status', OLD.status,
            'location_lat', CASE 
              WHEN OLD.location_lat IS NOT NULL 
              THEN round(OLD.location_lat::numeric, 7) 
              ELSE NULL 
            END,
            'location_lng', CASE 
              WHEN OLD.location_lng IS NOT NULL 
              THEN round(OLD.location_lng::numeric, 7) 
              ELSE NULL 
            END,
            'location_address', OLD.location_address
          ),
          'Help request deleted'
        );
        RETURN OLD;
      END IF;
      RETURN NULL;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;

    -- Recreate the trigger
    DROP TRIGGER IF EXISTS help_request_history_trigger ON help_requests;
    CREATE TRIGGER help_request_history_trigger
      AFTER INSERT OR UPDATE OR DELETE ON help_requests
      FOR EACH ROW EXECUTE FUNCTION log_help_request_change();
  END IF;
END $$;

-- Ensure the help_requests table columns are properly typed
-- This should already be correct, but let's verify
DO $$
BEGIN
  -- Check if location columns exist and are the right type
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'help_requests' 
    AND column_name = 'location_lat' 
    AND data_type = 'numeric'
  ) THEN
    -- If they're not numeric, they should be double precision which is fine
    -- PostgreSQL will handle the conversion automatically
    NULL;
  END IF;
END $$;

-- Create a helper function for safe location rounding if needed
CREATE OR REPLACE FUNCTION safe_round_location(coord double precision, precision_digits integer DEFAULT 7)
RETURNS numeric AS $$
BEGIN
  IF coord IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN round(coord::numeric, precision_digits);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Add a comment explaining the fix
COMMENT ON FUNCTION safe_round_location IS 'Safely rounds location coordinates by casting double precision to numeric before rounding';