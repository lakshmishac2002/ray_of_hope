/*
  # Notifications System

  1. New Tables
    - `notifications`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references user_profiles)
      - `type` (enum: help_request, help_response, emergency_alert, system)
      - `title` (text)
      - `message` (text)
      - `data` (jsonb, optional)
      - `is_read` (boolean)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `notifications` table
    - Users can only see their own notifications

  3. Functions
    - Function to create notifications
    - Function to mark notifications as read
    - Function to send emergency alerts
*/

-- Create enum for notification types
CREATE TYPE notification_type AS ENUM ('help_request', 'help_response', 'emergency_alert', 'system');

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

-- Enable RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Create policies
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

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user_id 
  ON notifications (user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at 
  ON notifications (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_is_read 
  ON notifications (is_read);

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
      -- Add location-based filtering here if user profiles store lat/lng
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

CREATE TRIGGER on_help_response_created
  AFTER INSERT ON help_responses
  FOR EACH ROW
  EXECUTE FUNCTION notify_on_help_response();