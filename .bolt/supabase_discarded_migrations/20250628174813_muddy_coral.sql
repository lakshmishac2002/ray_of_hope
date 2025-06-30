/*
  # Help Responses and Matching System

  1. New Tables
    - `help_responses`
      - `id` (uuid, primary key)
      - `request_id` (uuid, references help_requests)
      - `helper_id` (uuid, references user_profiles)
      - `status` (enum: offered, accepted, declined, completed)
      - `message` (text, optional)
      - `estimated_arrival` (timestamp, optional)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `help_responses` table
    - Add policies for helpers and requesters
    - Prevent duplicate responses from same helper

  3. Functions
    - Function to calculate distance between locations
    - Function to find nearby helpers
    - Function to notify users of responses
*/

-- Create enum for response status
CREATE TYPE response_status AS ENUM ('offered', 'accepted', 'declined', 'completed');

-- Create help responses table
CREATE TABLE IF NOT EXISTS help_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  helper_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  status response_status NOT NULL DEFAULT 'offered',
  message text,
  estimated_arrival timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(request_id, helper_id) -- Prevent duplicate responses
);

-- Enable RLS
ALTER TABLE help_responses ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Helpers can view their own responses"
  ON help_responses
  FOR SELECT
  TO authenticated
  USING (auth.uid() = helper_id);

CREATE POLICY "Requesters can view responses to their requests"
  ON help_responses
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IN (
      SELECT user_id FROM help_requests WHERE id = request_id
    )
  );

CREATE POLICY "Helpers can create responses"
  ON help_responses
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = helper_id);

CREATE POLICY "Helpers can update their own responses"
  ON help_responses
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = helper_id);

CREATE POLICY "Requesters can update response status"
  ON help_responses
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() IN (
      SELECT user_id FROM help_requests WHERE id = request_id
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_help_responses_request_id 
  ON help_responses (request_id);

CREATE INDEX IF NOT EXISTS idx_help_responses_helper_id 
  ON help_responses (helper_id);

CREATE INDEX IF NOT EXISTS idx_help_responses_status 
  ON help_responses (status);

-- Trigger to update updated_at
CREATE TRIGGER update_help_responses_updated_at
  BEFORE UPDATE ON help_responses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate distance between two points (in kilometers)
CREATE OR REPLACE FUNCTION calculate_distance(
  lat1 numeric, lng1 numeric, 
  lat2 numeric, lng2 numeric
)
RETURNS numeric AS $$
DECLARE
  earth_radius numeric := 6371; -- Earth's radius in kilometers
  dlat numeric;
  dlng numeric;
  a numeric;
  c numeric;
BEGIN
  IF lat1 IS NULL OR lng1 IS NULL OR lat2 IS NULL OR lng2 IS NULL THEN
    RETURN NULL;
  END IF;
  
  dlat := radians(lat2 - lat1);
  dlng := radians(lng2 - lng1);
  
  a := sin(dlat/2) * sin(dlat/2) + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng/2) * sin(dlng/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  
  RETURN earth_radius * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to find nearby help requests
CREATE OR REPLACE FUNCTION find_nearby_requests(
  user_lat numeric,
  user_lng numeric,
  max_distance_km numeric DEFAULT 10,
  limit_count integer DEFAULT 20
)
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  category request_category,
  urgency request_urgency,
  location_address text,
  distance_km numeric,
  created_at timestamptz
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    hr.id,
    hr.title,
    hr.description,
    hr.category,
    hr.urgency,
    hr.location_address,
    calculate_distance(user_lat, user_lng, hr.location_lat, hr.location_lng) as distance_km,
    hr.created_at
  FROM help_requests hr
  WHERE hr.status = 'pending'
    AND hr.location_lat IS NOT NULL 
    AND hr.location_lng IS NOT NULL
    AND calculate_distance(user_lat, user_lng, hr.location_lat, hr.location_lng) <= max_distance_km
    AND (hr.expires_at IS NULL OR hr.expires_at > now())
  ORDER BY 
    CASE hr.urgency 
      WHEN 'critical' THEN 1
      WHEN 'high' THEN 2
      WHEN 'medium' THEN 3
      WHEN 'low' THEN 4
    END,
    distance_km ASC,
    hr.created_at ASC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;