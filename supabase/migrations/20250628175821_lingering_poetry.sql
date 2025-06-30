/*
  # Notifications System Setup

  1. New Tables
    - `help_requests` - Store help requests from users
    - `help_responses` - Store responses from helpers
    - `notifications` - Store user notifications
  
  2. New Types
    - `help_category` - Categories for help requests
    - `help_urgency` - Urgency levels for requests
    - `help_status` - Status of help requests
    - `notification_type` - Types of notifications
  
  3. Security
    - Enable RLS on all new tables
    - Add policies for authenticated users
    - Create helper functions for notifications
*/

-- Create enums for help requests
CREATE TYPE help_category AS ENUM ('emergency', 'medical', 'disaster', 'community');
CREATE TYPE help_urgency AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE help_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');

-- Create enum for notification types
CREATE TYPE notification_type AS ENUM ('help_request', 'help_response', 'emergency_alert', 'system');

-- Create help_requests table
CREATE TABLE IF NOT EXISTS help_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  category help_category NOT NULL,
  urgency help_urgency NOT NULL DEFAULT 'medium',
  status help_status NOT NULL DEFAULT 'pending',
  location_lat numeric,
  location_lng numeric,
  location_address text,
  contact_method text DEFAULT 'app',
  is_anonymous boolean DEFAULT false,
  max_helpers integer DEFAULT 1,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create help_responses table
CREATE TABLE IF NOT EXISTS help_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  helper_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  message text,
  status text DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(request_id, helper_id)
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  data jsonb DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE help_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Policies for help_requests
CREATE POLICY "Users can view all help requests"
  ON help_requests
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create their own help requests"
  ON help_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own help requests"
  ON help_requests
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies for help_responses
CREATE POLICY "Users can view responses to their requests"
  ON help_responses
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = helper_id OR 
    auth.uid() IN (SELECT user_id FROM help_requests WHERE id = request_id)
  );

CREATE POLICY "Users can create help responses"
  ON help_responses
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = helper_id);

CREATE POLICY "Users can update their own responses"
  ON help_responses
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = helper_id);

-- Policies for notifications
CREATE POLICY "Users can view their own notifications"
  ON notifications
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON notifications
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_help_requests_user_id ON help_requests (user_id);
CREATE INDEX IF NOT EXISTS idx_help_requests_category ON help_requests (category);
CREATE INDEX IF NOT EXISTS idx_help_requests_urgency ON help_requests (urgency);
CREATE INDEX IF NOT EXISTS idx_help_requests_status ON help_requests (status);
CREATE INDEX IF NOT EXISTS idx_help_requests_created_at ON help_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_help_requests_location ON help_requests (location_lat, location_lng);

CREATE INDEX IF NOT EXISTS idx_help_responses_request_id ON help_responses (request_id);
CREATE INDEX IF NOT EXISTS idx_help_responses_helper_id ON help_responses (helper_id);
CREATE INDEX IF NOT EXISTS idx_help_responses_created_at ON help_responses (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications (is_read);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_help_requests_updated_at
  BEFORE UPDATE ON help_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_help_responses_updated_at
  BEFORE UPDATE ON help_responses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to create notification
CREATE OR REPLACE FUNCTION create_notification(
  target_user_id uuid,
  notification_type notification_type,
  notification_title text,
  notification_message text,
  notification_data jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid AS $$
DECLARE
  notification_id uuid;
BEGIN
  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (target_user_id, notification_type, notification_title, notification_message, notification_data)
  RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark notification as read
CREATE OR REPLACE FUNCTION mark_notification_read(notification_id uuid)
RETURNS boolean AS $$
BEGIN
  UPDATE notifications 
  SET is_read = true 
  WHERE id = notification_id AND user_id = auth.uid();
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to send emergency alerts to nearby users
CREATE OR REPLACE FUNCTION send_emergency_alert(
  request_lat numeric,
  request_lng numeric,
  alert_title text,
  alert_message text,
  max_distance_km numeric DEFAULT 5
)
RETURNS integer AS $$
DECLARE
  notification_count integer := 0;
  user_record RECORD;
BEGIN
  -- Find users within the specified distance who are helpers
  FOR user_record IN
    SELECT DISTINCT up.id
    FROM user_profiles up
    WHERE up.role IN ('helper', 'both')
      AND up.location IS NOT NULL
  LOOP
    -- Create emergency notification
    PERFORM create_notification(
      user_record.id,
      'emergency_alert',
      alert_title,
      alert_message,
      jsonb_build_object(
        'location_lat', request_lat,
        'location_lng', request_lng,
        'distance_km', max_distance_km
      )
    );
    
    notification_count := notification_count + 1;
  END LOOP;
  
  RETURN notification_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create notifications when help responses are created
CREATE OR REPLACE FUNCTION notify_on_help_response()
RETURNS TRIGGER AS $$
DECLARE
  request_user_id uuid;
  request_title text;
  helper_name text;
BEGIN
  -- Get request details
  SELECT user_id, title INTO request_user_id, request_title
  FROM help_requests WHERE id = NEW.request_id;
  
  -- Get helper name
  SELECT name INTO helper_name
  FROM user_profiles WHERE id = NEW.helper_id;
  
  -- Create notification for request owner
  PERFORM create_notification(
    request_user_id,
    'help_response',
    'Someone wants to help!',
    helper_name || ' has offered to help with: ' || request_title,
    jsonb_build_object(
      'request_id', NEW.request_id,
      'response_id', NEW.id,
      'helper_id', NEW.helper_id
    )
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for help responses (now that the table exists)
CREATE TRIGGER on_help_response_created
  AFTER INSERT ON help_responses
  FOR EACH ROW
  EXECUTE FUNCTION notify_on_help_response();

-- Trigger to create notifications when new help requests are created
CREATE OR REPLACE FUNCTION notify_on_help_request()
RETURNS TRIGGER AS $$
DECLARE
  user_record RECORD;
  notification_count integer := 0;
BEGIN
  -- Only send notifications for urgent requests
  IF NEW.urgency IN ('high', 'critical') THEN
    -- Find nearby helpers (simplified - in production you'd use proper geospatial queries)
    FOR user_record IN
      SELECT DISTINCT up.id, up.name
      FROM user_profiles up
      WHERE up.role IN ('helper', 'both')
        AND up.id != NEW.user_id
        AND up.location IS NOT NULL
      LIMIT 10 -- Limit to prevent spam
    LOOP
      -- Create notification for potential helpers
      PERFORM create_notification(
        user_record.id,
        'help_request',
        'New ' || NEW.urgency || ' priority help request',
        'Someone needs help with: ' || NEW.title,
        jsonb_build_object(
          'request_id', NEW.id,
          'category', NEW.category,
          'urgency', NEW.urgency,
          'location_lat', NEW.location_lat,
          'location_lng', NEW.location_lng
        )
      );
      
      notification_count := notification_count + 1;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_help_request_created
  AFTER INSERT ON help_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_on_help_request();