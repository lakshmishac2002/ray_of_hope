/*
  # Remove conflicting user creation trigger

  1. Changes
    - Drop the trigger that automatically creates user profiles on auth.users insert
    - Drop the associated trigger function if it exists
    - This allows the client-side profile creation in AuthContext to work without conflicts

  2. Security
    - User profile creation will be handled entirely by the client-side code
    - RLS policies remain in place to ensure security
*/

-- Drop the trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop the trigger function if it exists
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Also check for any other potential triggers on auth.users that might cause conflicts
-- This query will help identify any remaining triggers (for manual review)
-- SELECT trigger_name, event_manipulation, event_object_table 
-- FROM information_schema.triggers 
-- WHERE event_object_schema = 'auth' AND event_object_table = 'users';