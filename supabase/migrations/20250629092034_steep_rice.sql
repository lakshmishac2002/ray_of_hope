/*
  # Create Storage Bucket for User Uploads

  1. Storage Setup
    - Create 'user-uploads' bucket for profile pictures
    - Configure bucket settings and permissions
    - Set up Row Level Security policies

  2. Security Policies
    - Users can upload/update/delete their own files
    - Public read access for profile pictures
    - File type and size restrictions
*/

-- Create the user-uploads bucket using the storage admin functions
DO $$
BEGIN
  -- Check if bucket already exists
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'user-uploads'
  ) THEN
    -- Insert the bucket
    INSERT INTO storage.buckets (
      id, 
      name, 
      public, 
      file_size_limit, 
      allowed_mime_types,
      created_at,
      updated_at
    ) VALUES (
      'user-uploads',
      'user-uploads',
      true,
      5242880, -- 5MB limit
      ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/jpg'],
      now(),
      now()
    );
  END IF;
END $$;

-- Enable RLS on storage.objects if not already enabled
DO $$
BEGIN
  -- Check if RLS is already enabled
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relname = 'objects' 
    AND n.nspname = 'storage'
    AND c.relrowsecurity = true
  ) THEN
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Users can upload their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;
DROP POLICY IF EXISTS "Public read access for user uploads" ON storage.objects;
DROP POLICY IF EXISTS "Give users access to own folder" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access" ON storage.objects;

-- Policy: Allow authenticated users to upload files to their own folder
CREATE POLICY "Users can upload their own files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'user-uploads' 
  AND (
    -- Allow uploads to profile-pictures folder with user ID
    name LIKE 'profile-pictures/' || auth.uid()::text || '%'
    OR
    -- Allow uploads directly with user ID prefix
    name LIKE auth.uid()::text || '%'
  )
);

-- Policy: Allow authenticated users to update their own files
CREATE POLICY "Users can update their own files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'user-uploads'
  AND (
    name LIKE 'profile-pictures/' || auth.uid()::text || '%'
    OR
    name LIKE auth.uid()::text || '%'
  )
)
WITH CHECK (
  bucket_id = 'user-uploads'
  AND (
    name LIKE 'profile-pictures/' || auth.uid()::text || '%'
    OR
    name LIKE auth.uid()::text || '%'
  )
);

-- Policy: Allow authenticated users to delete their own files
CREATE POLICY "Users can delete their own files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'user-uploads'
  AND (
    name LIKE 'profile-pictures/' || auth.uid()::text || '%'
    OR
    name LIKE auth.uid()::text || '%'
  )
);

-- Policy: Allow public read access to all files in user-uploads bucket
CREATE POLICY "Public read access for user uploads"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'user-uploads');

-- Grant necessary permissions to authenticated users
GRANT ALL ON storage.objects TO authenticated;
GRANT ALL ON storage.buckets TO authenticated;

-- Ensure the storage schema has proper permissions
GRANT USAGE ON SCHEMA storage TO authenticated;
GRANT USAGE ON SCHEMA storage TO anon;