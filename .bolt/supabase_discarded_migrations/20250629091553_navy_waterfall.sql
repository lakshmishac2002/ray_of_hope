/*
  # Create user-uploads storage bucket

  1. New Storage Bucket
    - Create 'user-uploads' bucket for storing user profile pictures and other uploads
    - Configure bucket to be public for profile picture access
    
  2. Security Policies
    - Allow authenticated users to upload files to their own folders
    - Allow public read access to uploaded files
    - Restrict file types and sizes for security
    
  3. Folder Structure
    - profile-pictures/ for user profile images
    - documents/ for user document uploads (future use)
*/

-- Create the user-uploads bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'user-uploads',
  'user-uploads',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
);

-- Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Policy: Allow authenticated users to upload files to their own folder
CREATE POLICY "Users can upload their own files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'user-uploads' 
  AND (storage.foldername(name))[1] = 'profile-pictures'
  AND auth.uid()::text = (storage.foldername(name))[2]
);

-- Policy: Allow authenticated users to update their own files
CREATE POLICY "Users can update their own files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'user-uploads'
  AND (storage.foldername(name))[1] = 'profile-pictures'
  AND auth.uid()::text = (storage.foldername(name))[2]
)
WITH CHECK (
  bucket_id = 'user-uploads'
  AND (storage.foldername(name))[1] = 'profile-pictures'
  AND auth.uid()::text = (storage.foldername(name))[2]
);

-- Policy: Allow authenticated users to delete their own files
CREATE POLICY "Users can delete their own files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'user-uploads'
  AND (storage.foldername(name))[1] = 'profile-pictures'
  AND auth.uid()::text = (storage.foldername(name))[2]
);

-- Policy: Allow public read access to all files in user-uploads bucket
CREATE POLICY "Public read access for user uploads"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'user-uploads');