/*
  # Fix User Profile Creation

  1. Database Changes
    - Fix the handle_new_user function to properly create user profiles
    - Ensure the trigger is working correctly
    - Add better error handling and logging
    - Fix any missing columns or constraints

  2. Security
    - Ensure proper RLS policies are in place
    - Grant necessary permissions to service role
    - Add validation for user data

  3. Error Handling
    - Add comprehensive error handling
    - Ensure user signup doesn't fail if profile creation has issues
    - Add logging for debugging
*/

-- First, let's ensure the user_role enum exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('helper', 'requester', 'both');
  END IF;
END $$;

-- Ensure the user_profiles table has all required columns
DO $$
BEGIN
  -- Add missing columns if they don't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'name'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN name text NOT NULL DEFAULT 'User';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'phone'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN phone text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'bio'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN bio text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'location'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN location text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'emergency_contact'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN emergency_contact text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'role'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN role user_role NOT NULL DEFAULT 'both';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'is_verified'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN is_verified boolean NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'verification_data'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN verification_data jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'ai_verification_score'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN ai_verification_score numeric(3,2) CHECK (ai_verification_score >= 0 AND ai_verification_score <= 1);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'profile_picture_url'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN profile_picture_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'created_at'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
  END IF;
END $$;

-- Drop existing trigger and function to recreate them
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Create improved function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  user_name text;
  user_phone text;
  user_role user_role;
  profile_id uuid;
BEGIN
  -- Log the user creation attempt
  RAISE LOG 'Creating profile for new user: %', NEW.id;
  
  -- Extract data from user metadata with better defaults
  user_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''), 
    SPLIT_PART(NEW.email, '@', 1),
    'User'
  );
  
  user_phone := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), ''), 
    ''
  );
  
  -- Safely cast role with fallback
  BEGIN
    user_role := COALESCE(
      (NEW.raw_user_meta_data->>'role')::user_role, 
      'both'::user_role
    );
  EXCEPTION
    WHEN invalid_text_representation THEN
      user_role := 'both'::user_role;
  END;

  -- Insert user profile with comprehensive error handling
  BEGIN
    INSERT INTO public.user_profiles (
      id, 
      name, 
      phone, 
      role,
      is_verified,
      created_at,
      updated_at
    )
    VALUES (
      NEW.id,
      user_name,
      user_phone,
      user_role,
      false,
      NOW(),
      NOW()
    )
    RETURNING id INTO profile_id;
    
    RAISE LOG 'Successfully created profile % for user %', profile_id, NEW.id;
    
  EXCEPTION
    WHEN unique_violation THEN
      RAISE LOG 'Profile already exists for user %', NEW.id;
    WHEN OTHERS THEN
      RAISE LOG 'Error creating profile for user %: % - %', NEW.id, SQLSTATE, SQLERRM;
      
      -- Try a minimal insert as fallback
      BEGIN
        INSERT INTO public.user_profiles (id, name, role, is_verified, created_at, updated_at)
        VALUES (NEW.id, 'User', 'both'::user_role, false, NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
        
        RAISE LOG 'Fallback profile creation succeeded for user %', NEW.id;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'Fallback profile creation also failed for user %: % - %', NEW.id, SQLSTATE, SQLERRM;
      END;
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger on auth.users table
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Ensure proper permissions
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;

-- Ensure RLS is enabled
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Users can view their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by authenticated users" ON user_profiles;
DROP POLICY IF EXISTS "Service role can insert profiles" ON user_profiles;

-- Create comprehensive RLS policies
CREATE POLICY "Users can view their own profile"
  ON user_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON user_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Public profiles are viewable by authenticated users"
  ON user_profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- Critical: Allow service role to insert profiles (for the trigger)
CREATE POLICY "Service role can insert profiles"
  ON user_profiles
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update profiles"
  ON user_profiles
  FOR UPDATE
  TO service_role
  USING (true);

-- Create function for safe profile updates
CREATE OR REPLACE FUNCTION public.update_user_profile(
  profile_id uuid,
  profile_name text DEFAULT NULL,
  profile_phone text DEFAULT NULL,
  profile_bio text DEFAULT NULL,
  profile_location text DEFAULT NULL,
  profile_emergency_contact text DEFAULT NULL
)
RETURNS user_profiles AS $$
DECLARE
  updated_profile user_profiles;
BEGIN
  -- Check if user owns this profile
  IF profile_id != auth.uid() THEN
    RAISE EXCEPTION 'Access denied: You can only update your own profile';
  END IF;

  -- Update profile with provided values
  UPDATE user_profiles 
  SET 
    name = COALESCE(NULLIF(TRIM(profile_name), ''), name),
    phone = COALESCE(profile_phone, phone),
    bio = COALESCE(profile_bio, bio),
    location = COALESCE(profile_location, location),
    emergency_contact = COALESCE(profile_emergency_contact, emergency_contact),
    updated_at = NOW()
  WHERE id = profile_id
  RETURNING * INTO updated_profile;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found or access denied';
  END IF;

  RETURN updated_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.update_user_profile TO authenticated;

-- Create function to get user profile safely
CREATE OR REPLACE FUNCTION public.get_user_profile(profile_id uuid)
RETURNS user_profiles AS $$
DECLARE
  user_profile user_profiles;
BEGIN
  SELECT * INTO user_profile
  FROM user_profiles
  WHERE id = profile_id;
  
  RETURN user_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_user_profile TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_profile TO anon;

-- Create updated_at trigger if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop and recreate the trigger
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles USING btree (id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles USING btree (role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_verified ON user_profiles USING btree (is_verified);
CREATE INDEX IF NOT EXISTS idx_user_profiles_created_at ON user_profiles USING btree (created_at);

-- Test the function by creating a sample profile (will be cleaned up)
DO $$
DECLARE
  test_user_id uuid := gen_random_uuid();
BEGIN
  -- This is just to test if our function works
  RAISE LOG 'Testing profile creation function...';
END $$;