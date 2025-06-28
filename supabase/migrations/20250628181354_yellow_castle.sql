/*
  # Fix User Profile Creation Trigger

  1. Updates
    - Fix the handle_new_user function to properly handle user metadata
    - Ensure phone and other attributes are saved correctly
    - Add better error handling

  2. Security
    - Maintain RLS policies
    - Ensure proper data validation
*/

-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Create improved function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_name text;
  user_phone text;
  user_role user_role;
BEGIN
  -- Extract data from user metadata
  user_name := COALESCE(NEW.raw_user_meta_data->>'name', 'New User');
  user_phone := COALESCE(NEW.raw_user_meta_data->>'phone', '');
  user_role := COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'both');

  -- Insert user profile
  INSERT INTO public.user_profiles (
    id, 
    name, 
    phone, 
    role,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    user_name,
    user_phone,
    user_role,
    NOW(),
    NOW()
  );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the user creation
    RAISE WARNING 'Failed to create user profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Add function to safely update user profiles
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
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- Update profile with provided values
  UPDATE user_profiles 
  SET 
    name = COALESCE(profile_name, name),
    phone = COALESCE(profile_phone, phone),
    bio = COALESCE(profile_bio, bio),
    location = COALESCE(profile_location, location),
    emergency_contact = COALESCE(profile_emergency_contact, emergency_contact),
    updated_at = NOW()
  WHERE id = profile_id
  RETURNING * INTO updated_profile;

  RETURN updated_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.update_user_profile TO authenticated;