/*
  # Fix RLS policy for help_request_history table

  1. Security Changes
    - Add INSERT policy for service_role to allow database triggers to insert audit records
    - This enables the help_request_history_trigger to function properly when help requests are created/updated

  2. Background
    - The help_request_history table is an audit table populated by database triggers
    - Database triggers run with elevated privileges and need INSERT access to log changes
    - This policy allows the system to automatically track help request changes without user intervention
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
  WITH CHECK (uid() = user_id);