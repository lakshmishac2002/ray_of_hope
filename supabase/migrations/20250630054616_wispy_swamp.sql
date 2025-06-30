/*
  # Fix RLS policies for help_request_history table

  1. Security
    - Add INSERT policy for service_role to allow database triggers to insert audit records
    - Add INSERT policy for authenticated users to insert audit records for their own actions
    - Uses auth.uid() instead of uid() function
*/

-- Add INSERT policy for service_role to allow triggers to insert audit records
CREATE POLICY "Service role can insert audit records"
  ON help_request_history
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Also add INSERT policy for authenticated users when they are the ones making the change
-- This covers cases where the trigger might run in the context of the authenticated user
CREATE POLICY "Users can insert audit records for their actions"
  ON help_request_history
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);