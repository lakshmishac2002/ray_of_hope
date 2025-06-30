/*
  # Fix RLS policies for help_request_history table

  1. Security
    - Add INSERT policy for service_role to allow triggers to insert audit records (if not exists)
    - Add INSERT policy for authenticated users for their own actions (if not exists)
*/

-- Add INSERT policy for service_role to allow triggers to insert audit records
-- Use DO block to check if policy exists before creating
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

-- Add INSERT policy for authenticated users when they are the ones making the change
-- Use DO block to check if policy exists before creating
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