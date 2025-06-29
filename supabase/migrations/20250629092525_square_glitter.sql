/*
  # Storage Bucket Setup for User Uploads

  1. Storage Bucket
    - Creates 'user-uploads' bucket for profile pictures and other user files
    - Sets appropriate file size limits and MIME type restrictions
    - Enables public read access for profile pictures

  2. Security Policies
    - Authenticated users can upload files
    - Users can manage their own files
    - Public read access for all uploaded files
    - Proper RLS policies to ensure data security

  3. Configuration
    - 5MB file size limit
    - Supports common image formats (JPEG, PNG, GIF, WebP)
*/

-- Create the user-uploads bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'user-uploads',
  'user-uploads',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Authenticated users can upload files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;
DROP POLICY IF EXISTS "Public read access for profile pictures" ON storage.objects;
DROP POLICY IF EXISTS "Public read access for user uploads" ON storage.objects;

-- Create policy for authenticated users to upload files
CREATE POLICY "Authenticated users can upload files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'user-uploads');

-- Create policy for users to update their own files
CREATE POLICY "Users can update their own files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'user-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create policy for users to delete their own files
CREATE POLICY "Users can delete their own files"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'user-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create policy for public read access to all user uploads
CREATE POLICY "Public read access for user uploads"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'user-uploads');