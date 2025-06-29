/*
  # Backend Monitoring and Analytics System

  1. New Tables
    - `user_sessions` - Track user activity and sessions
    - `help_request_history` - Audit trail for help requests
    - `system_logs` - System-wide logging
    - `user_ratings` - User rating and feedback system
    - `emergency_contacts` - Emergency contact management
    - `location_cache` - Location geocoding cache

  2. Security
    - Enable RLS on all new tables
    - Add appropriate policies for data access
    - Create secure functions with SECURITY DEFINER

  3. Performance
    - Add indexes for optimal query performance
    - Create functions for common operations
    - Implement caching mechanisms

  4. Monitoring
    - System health monitoring functions
    - User statistics tracking
    - Performance metrics collection
*/

-- Create user sessions table for tracking activity
CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  session_token text NOT NULL,
  ip_address inet,
  user_agent text,
  location_data jsonb,
  is_active boolean NOT NULL DEFAULT true,
  last_activity timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + INTERVAL '30 days')
);

-- Create help request history for audit trail
CREATE TABLE IF NOT EXISTS help_request_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  action text NOT NULL, -- 'created', 'updated', 'status_changed', 'completed', 'cancelled'
  old_data jsonb,
  new_data jsonb,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create system logs table
CREATE TABLE IF NOT EXISTS system_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level text NOT NULL CHECK (level IN ('info', 'warning', 'error', 'critical')),
  category text NOT NULL, -- 'auth', 'help_request', 'notification', 'system'
  message text NOT NULL,
  user_id uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create user ratings table
CREATE TABLE IF NOT EXISTS user_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rater_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  rated_user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  help_request_id uuid REFERENCES help_requests(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback text,
  is_anonymous boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(rater_id, rated_user_id, help_request_id)
);

-- Create emergency contacts table
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text NOT NULL,
  relationship text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create location cache table for performance
CREATE TABLE IF NOT EXISTS location_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_key text NOT NULL UNIQUE, -- lat,lng rounded to 3 decimal places
  address text,
  city text,
  state text,
  country text DEFAULT 'India',
  postal_code text,
  geocoded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_request_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_cache ENABLE ROW LEVEL SECURITY;

-- Function to log system events (create before using it)
CREATE OR REPLACE FUNCTION log_system_event(
  event_level text,
  event_category text,
  event_message text,
  event_user_id uuid DEFAULT NULL,
  event_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid AS $$
DECLARE
  log_id uuid;
BEGIN
  INSERT INTO system_logs (level, category, message, user_id, metadata)
  VALUES (event_level, event_category, event_message, event_user_id, event_metadata)
  RETURNING id INTO log_id;
  
  RETURN log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies for user_sessions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_sessions' AND policyname = 'Users can view their own sessions'
  ) THEN
    CREATE POLICY "Users can view their own sessions"
      ON user_sessions FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_sessions' AND policyname = 'Users can update their own sessions'
  ) THEN
    CREATE POLICY "Users can update their own sessions"
      ON user_sessions FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END
$$;

-- RLS Policies for help_request_history
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'help_request_history' AND policyname = 'Users can view history of their requests'
  ) THEN
    CREATE POLICY "Users can view history of their requests"
      ON help_request_history FOR SELECT
      TO authenticated
      USING (
        auth.uid() = user_id OR 
        auth.uid() IN (
          SELECT user_id FROM help_requests WHERE id = request_id
        )
      );
  END IF;
END
$$;

-- RLS Policies for user_ratings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_ratings' AND policyname = 'Users can view ratings about them'
  ) THEN
    CREATE POLICY "Users can view ratings about them"
      ON user_ratings FOR SELECT
      TO authenticated
      USING (auth.uid() = rated_user_id OR auth.uid() = rater_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_ratings' AND policyname = 'Users can create ratings'
  ) THEN
    CREATE POLICY "Users can create ratings"
      ON user_ratings FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = rater_id);
  END IF;
END
$$;

-- RLS Policies for emergency_contacts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'emergency_contacts' AND policyname = 'Users can manage their emergency contacts'
  ) THEN
    CREATE POLICY "Users can manage their emergency contacts"
      ON emergency_contacts FOR ALL
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END
$$;

-- RLS Policies for location_cache
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'location_cache' AND policyname = 'Authenticated users can read location cache'
  ) THEN
    CREATE POLICY "Authenticated users can read location cache"
      ON location_cache FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END
$$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_active ON user_sessions(is_active, last_activity);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_help_request_history_request_id ON help_request_history(request_id);
CREATE INDEX IF NOT EXISTS idx_help_request_history_user_id ON help_request_history(user_id);
CREATE INDEX IF NOT EXISTS idx_help_request_history_created_at ON help_request_history(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_system_logs_level ON system_logs(level);
CREATE INDEX IF NOT EXISTS idx_system_logs_category ON system_logs(category);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_ratings_rated_user ON user_ratings(rated_user_id);
CREATE INDEX IF NOT EXISTS idx_user_ratings_rater ON user_ratings(rater_id);
CREATE INDEX IF NOT EXISTS idx_user_ratings_request ON user_ratings(help_request_id);

CREATE INDEX IF NOT EXISTS idx_emergency_contacts_user_id ON emergency_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_primary ON emergency_contacts(user_id, is_primary);

CREATE INDEX IF NOT EXISTS idx_location_cache_key ON location_cache(location_key);

-- Enhanced function to log help request changes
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

-- Create trigger for help request history
DROP TRIGGER IF EXISTS help_request_history_trigger ON help_requests;
CREATE TRIGGER help_request_history_trigger
  AFTER INSERT OR UPDATE OR DELETE ON help_requests
  FOR EACH ROW EXECUTE FUNCTION log_help_request_change();

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  WITH deleted AS (
    DELETE FROM user_sessions 
    WHERE expires_at < now() OR last_activity < now() - INTERVAL '7 days'
    RETURNING id
  )
  SELECT COUNT(*) INTO deleted_count FROM deleted;
  
  PERFORM log_system_event(
    'info', 
    'system', 
    'Cleaned up expired sessions', 
    NULL,
    jsonb_build_object('deleted_count', deleted_count)
  );
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user statistics
CREATE OR REPLACE FUNCTION get_user_statistics(target_user_id uuid)
RETURNS JSON AS $$
DECLARE
  stats JSON;
BEGIN
  WITH user_stats AS (
    SELECT 
      -- Help requests stats
      COUNT(hr.id) FILTER (WHERE hr.user_id = target_user_id) as requests_created,
      COUNT(hr.id) FILTER (WHERE hr.user_id = target_user_id AND hr.status = 'completed') as requests_completed,
      
      -- Help responses stats
      COUNT(hresp.id) FILTER (WHERE hresp.helper_id = target_user_id) as help_offered,
      COUNT(hresp.id) FILTER (WHERE hresp.helper_id = target_user_id AND hresp.status = 'accepted') as help_accepted,
      
      -- Rating stats
      AVG(ur.rating) FILTER (WHERE ur.rated_user_id = target_user_id) as avg_rating,
      COUNT(ur.id) FILTER (WHERE ur.rated_user_id = target_user_id) as total_ratings,
      
      -- Activity stats
      MAX(hr.created_at) FILTER (WHERE hr.user_id = target_user_id) as last_request_date,
      MAX(hresp.created_at) FILTER (WHERE hresp.helper_id = target_user_id) as last_help_date
      
    FROM user_profiles up
    LEFT JOIN help_requests hr ON hr.user_id = up.id OR hr.id IN (
      SELECT request_id FROM help_responses WHERE helper_id = up.id
    )
    LEFT JOIN help_responses hresp ON hresp.helper_id = up.id
    LEFT JOIN user_ratings ur ON ur.rated_user_id = up.id
    WHERE up.id = target_user_id
  )
  SELECT json_build_object(
    'requests_created', COALESCE(requests_created, 0),
    'requests_completed', COALESCE(requests_completed, 0),
    'help_offered', COALESCE(help_offered, 0),
    'help_accepted', COALESCE(help_accepted, 0),
    'avg_rating', ROUND(COALESCE(avg_rating, 0)::numeric, 2),
    'total_ratings', COALESCE(total_ratings, 0),
    'last_request_date', last_request_date,
    'last_help_date', last_help_date,
    'completion_rate', CASE 
      WHEN COALESCE(requests_created, 0) > 0 
      THEN ROUND((COALESCE(requests_completed, 0)::numeric / requests_created::numeric) * 100, 1)
      ELSE 0 
    END,
    'help_success_rate', CASE 
      WHEN COALESCE(help_offered, 0) > 0 
      THEN ROUND((COALESCE(help_accepted, 0)::numeric / help_offered::numeric) * 100, 1)
      ELSE 0 
    END
  ) INTO stats
  FROM user_stats;

  RETURN COALESCE(stats, '{}'::JSON);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get system health metrics
CREATE OR REPLACE FUNCTION get_system_health()
RETURNS JSON AS $$
DECLARE
  health_data JSON;
BEGIN
  WITH health_metrics AS (
    SELECT 
      -- User metrics
      COUNT(DISTINCT up.id) as total_users,
      COUNT(DISTINCT up.id) FILTER (WHERE up.created_at > now() - INTERVAL '24 hours') as new_users_24h,
      COUNT(DISTINCT us.user_id) FILTER (WHERE us.last_activity > now() - INTERVAL '1 hour') as active_users_1h,
      
      -- Request metrics
      COUNT(DISTINCT hr.id) as total_requests,
      COUNT(DISTINCT hr.id) FILTER (WHERE hr.created_at > now() - INTERVAL '24 hours') as new_requests_24h,
      COUNT(DISTINCT hr.id) FILTER (WHERE hr.status = 'pending') as pending_requests,
      COUNT(DISTINCT hr.id) FILTER (WHERE hr.urgency = 'critical' AND hr.status = 'pending') as critical_pending,
      
      -- Response metrics
      COUNT(DISTINCT hresp.id) as total_responses,
      COUNT(DISTINCT hresp.id) FILTER (WHERE hresp.created_at > now() - INTERVAL '24 hours') as new_responses_24h,
      
      -- System metrics
      COUNT(DISTINCT sl.id) FILTER (WHERE sl.level = 'error' AND sl.created_at > now() - INTERVAL '1 hour') as errors_1h,
      COUNT(DISTINCT sl.id) FILTER (WHERE sl.level = 'critical' AND sl.created_at > now() - INTERVAL '24 hours') as critical_errors_24h
      
    FROM user_profiles up
    LEFT JOIN user_sessions us ON us.user_id = up.id
    LEFT JOIN help_requests hr ON hr.user_id = up.id
    LEFT JOIN help_responses hresp ON hresp.helper_id = up.id
    LEFT JOIN system_logs sl ON sl.user_id = up.id
  )
  SELECT json_build_object(
    'users', json_build_object(
      'total', total_users,
      'new_24h', new_users_24h,
      'active_1h', active_users_1h
    ),
    'requests', json_build_object(
      'total', total_requests,
      'new_24h', new_requests_24h,
      'pending', pending_requests,
      'critical_pending', critical_pending
    ),
    'responses', json_build_object(
      'total', total_responses,
      'new_24h', new_responses_24h
    ),
    'system', json_build_object(
      'errors_1h', errors_1h,
      'critical_errors_24h', critical_errors_24h,
      'status', CASE 
        WHEN critical_errors_24h > 10 THEN 'critical'
        WHEN errors_1h > 5 THEN 'warning'
        ELSE 'healthy'
      END
    ),
    'timestamp', now()
  ) INTO health_data
  FROM health_metrics;

  RETURN health_data;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update user session activity
CREATE OR REPLACE FUNCTION update_user_session(
  session_token text,
  user_ip inet DEFAULT NULL,
  user_agent_string text DEFAULT NULL
)
RETURNS boolean AS $$
DECLARE
  session_count INTEGER;
BEGIN
  WITH updated AS (
    UPDATE user_sessions 
    SET 
      last_activity = now(),
      ip_address = COALESCE(user_ip, ip_address),
      user_agent = COALESCE(user_agent_string, user_agent)
    WHERE session_token = update_user_session.session_token
      AND is_active = true
      AND expires_at > now()
    RETURNING id
  )
  SELECT COUNT(*) INTO session_count FROM updated;
  
  RETURN session_count > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get location from cache or geocode
CREATE OR REPLACE FUNCTION get_or_cache_location(
  lat numeric,
  lng numeric
)
RETURNS location_cache AS $$
DECLARE
  location_key text;
  cached_location location_cache;
BEGIN
  -- Create location key (rounded to 3 decimal places for caching)
  location_key := ROUND(lat, 3)::text || ',' || ROUND(lng, 3)::text;
  
  -- Try to get from cache
  SELECT * INTO cached_location 
  FROM location_cache 
  WHERE location_cache.location_key = get_or_cache_location.location_key
    AND geocoded_at > now() - INTERVAL '30 days'; -- Cache for 30 days
  
  -- If not in cache, create placeholder entry
  IF cached_location.id IS NULL THEN
    INSERT INTO location_cache (location_key, address, created_at)
    VALUES (location_key, 'Location pending geocoding', now())
    RETURNING * INTO cached_location;
  END IF;
  
  RETURN cached_location;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add trigger for emergency contacts updated_at
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_emergency_contacts_updated_at'
  ) THEN
    CREATE TRIGGER update_emergency_contacts_updated_at
      BEFORE UPDATE ON emergency_contacts
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION cleanup_expired_sessions TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_statistics TO authenticated;
GRANT EXECUTE ON FUNCTION get_system_health TO authenticated;
GRANT EXECUTE ON FUNCTION log_system_event TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_session TO authenticated;
GRANT EXECUTE ON FUNCTION get_or_cache_location TO authenticated;

-- Create a function to initialize system health monitoring
CREATE OR REPLACE FUNCTION initialize_system_monitoring()
RETURNS void AS $$
BEGIN
  -- Log system initialization with proper type casting
  PERFORM log_system_event(
    'info',
    'system',
    'Backend monitoring system initialized',
    NULL,
    jsonb_build_object(
      'version', '1.0.0',
      'features', jsonb_build_array(
        'user_sessions',
        'audit_logging',
        'system_health',
        'performance_monitoring'
      )
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Initialize the monitoring system
SELECT initialize_system_monitoring();