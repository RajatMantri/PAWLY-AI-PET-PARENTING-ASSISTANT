/*
# Fix pet-photos storage policies and widen accepted image formats

1. Bug fix (policies)
- The `pet_photos_select_own`, `pet_photos_insert_own`, and
  `pet_photos_update_own` policies on `storage.objects` referenced
  `(storage.foldername(p.name))[2]` — the pet's NAME column — instead of
  `(storage.foldername(objects.name))[2]` — the uploaded file's path.
  Because a pet name never contains a folder separator, the comparison was
  always NULL and EVERY photo upload or read failed with
  "new row violates row-level security policy", even for valid owners.
- The policies now compare against `objects.name`, matching the app's upload
  path `<user_id>/<pet_id>/profile.<ext>`. This is a correctness fix only:
  the ownership check (`pets.user_id = auth.uid()`, not archived) is
  unchanged and no access is widened beyond the owner.

2. Accepted formats (bucket + policies)
- `storage.buckets` row `pet-photos`: `allowed_mime_types` widened from
  jpeg/png/webp/gif to also accept heic, heif, avif, bmp, and tiff images,
  per product request to accept all common image formats. The bucket stays
  PRIVATE; files are still served via short-lived signed URLs.
- The three pet-photos policies above now allow the same extension set
  (jpg, jpeg, png, webp, gif, heic, heif, avif, bmp, tif, tiff).

3. Security
- RLS on `storage.objects` remains enabled (untouched).
- No roles, grants, or table policies are changed.
- The `pet_photos_delete_own` policy (which already lacked the faulty
  EXISTS clause) is left as-is.
*/

UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/avif',
  'image/bmp',
  'image/tiff'
]
WHERE id = 'pet-photos';

DROP POLICY IF EXISTS "pet_photos_select_own" ON storage.objects;
CREATE POLICY "pet_photos_select_own"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'pet-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) = ANY (ARRAY[
    'jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'avif', 'bmp', 'tif', 'tiff'
  ])
  AND EXISTS (
    SELECT 1 FROM pets p
    WHERE p.id::text = (storage.foldername(objects.name))[2]
      AND p.user_id = auth.uid()
      AND p.deleted_at IS NULL
  )
);

DROP POLICY IF EXISTS "pet_photos_insert_own" ON storage.objects;
CREATE POLICY "pet_photos_insert_own"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'pet-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) = ANY (ARRAY[
    'jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'avif', 'bmp', 'tif', 'tiff'
  ])
  AND EXISTS (
    SELECT 1 FROM pets p
    WHERE p.id::text = (storage.foldername(objects.name))[2]
      AND p.user_id = auth.uid()
      AND p.deleted_at IS NULL
  )
);

DROP POLICY IF EXISTS "pet_photos_update_own" ON storage.objects;
CREATE POLICY "pet_photos_update_own"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'pet-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) = ANY (ARRAY[
    'jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'avif', 'bmp', 'tif', 'tiff'
  ])
  AND EXISTS (
    SELECT 1 FROM pets p
    WHERE p.id::text = (storage.foldername(objects.name))[2]
      AND p.user_id = auth.uid()
      AND p.deleted_at IS NULL
  )
)
WITH CHECK (
  bucket_id = 'pet-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) = ANY (ARRAY[
    'jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'avif', 'bmp', 'tif', 'tiff'
  ])
  AND EXISTS (
    SELECT 1 FROM pets p
    WHERE p.id::text = (storage.foldername(objects.name))[2]
      AND p.user_id = auth.uid()
      AND p.deleted_at IS NULL
  )
);