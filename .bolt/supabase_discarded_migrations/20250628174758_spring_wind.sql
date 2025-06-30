/*
  # Help Requests System

  1. New Tables
    - `help_requests`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references user_profiles)
      - `title` (text)
      - `description` (text)
      - `category` (enum: emergency, medical, disaster, community)
      - `urgency` (enum: low, medium, high, critical)
      - `status` (enum: pending, in_progress, completed, cancelled)
      - `location_lat` (numeric, optional)
      - `location_lng` (numeric, optional)
      - `location_address` (text, optional)
      - `contact_method` (enum: app, phone, both)
      - `is_anonymous` (boolean)
      - `max_helpers` (integer)
      - `attachments` (jsonb, optional)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `expires_at` (timestamp, optional)

  2. Security
    - Enable RLS on `help_requests` table
    - Add policies for CRUD operations
    - Public read access for active requests
    - Users can manage their own requests

  3. Indexes
    - Index on location for geographic queries
    - Index on status and urgency for filtering
    - Index on created_at for sorting
*/

-- Create enums
CREATE TYPE request_category AS ENUM ('emergency', 'medical', 'disaster', 'community');
CREATE TYPE request_urgency AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE request_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
CREATE TYPE contact_method AS ENUM ('app', 'phone', 'both');

-- Create help requests table
CREATE TABLE IF NOT EXISTS help_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  category request_category NOT NULL,
  urgency request_urgency NOT NULL DEFAULT 'medium',
  status request_status NOT NULL DEFAULT 'pending',
  location_lat numeric(10, 8),
  location_lng numeric(11, 8),
  location_address text,
  contact_method contact_method NOT NULL DEFAULT 'app',
  is_anonymous boolean NOT NULL DEFAULT false,
  max_helpers integer NOT NULL DEFAULT 1 CHECK (max_helpers > 0),
  attachments jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);

-- Enable RLS
ALTER TABLE help_requests ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view active help requests"
  ON help_requests
  FOR SELECT
  TO authenticated
  USING (status IN ('pending', 'in_progress') AND (expires_at IS NULL OR expires_at > now()));

CREATE POLICY "Users can create help requests"
  ON help_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own help requests"
  ON help_requests
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own help requests"
  ON help_requests
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_help_requests_location 
  ON help_requests USING GIST (
    ll_to_earth(location_lat, location_lng)
  ) WHERE location_lat IS NOT NULL AND location_lng IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_help_requests_status_urgency 
  ON help_requests (status, urgency);

CREATE INDEX IF NOT EXISTS idx_help_requests_created_at 
  ON help_requests (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_help_requests_category 
  ON help_requests (category);

CREATE INDEX IF NOT EXISTS idx_help_requests_user_id 
  ON help_requests (user_id);

-- Trigger to update updated_at
CREATE TRIGGER update_help_requests_updated_at
  BEFORE UPDATE ON help_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to auto-expire old requests
CREATE OR REPLACE FUNCTION expire_old_requests()
RETURNS void AS $$
BEGIN
  UPDATE help_requests 
  SET status = 'cancelled', updated_at = now()
  WHERE status = 'pending' 
    AND created_at < now() - INTERVAL '24 hours'
    AND category != 'emergency'; -- Don't auto-expire emergency requests
END;
$$ LANGUAGE plpgsql;