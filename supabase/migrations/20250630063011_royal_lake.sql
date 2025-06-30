/*
  # Fix Duplicate Policy Migration

  This migration adds policies to the help_request_history table to allow:
  1. Service role to insert audit records (needed for database functions)
  2. Authenticated users to insert audit records for their own actions

  The migration uses DO blocks to check if policies already exist before creating them,
  making it safe to run multiple times.
*/

-- Add INSERT policy for service_role to allow triggers to insert audit records
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'help_request_history' 
    AND policyname = 'Service role can insert audit records'
  ) THEN
    CREATE POLICY "Service role can insert audit records"
      ON help_request_history
      FOR INSERT
      TO service_role
      WITH CHECK (true);
  END IF;
END $$;

-- Also add INSERT policy for authenticated users when they are the ones making the change
-- This covers cases where the trigger might run in the context of the authenticated user
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'help_request_history' 
    AND policyname = 'Users can insert audit records for their actions'
  ) THEN
    CREATE POLICY "Users can insert audit records for their actions"
      ON help_request_history
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;