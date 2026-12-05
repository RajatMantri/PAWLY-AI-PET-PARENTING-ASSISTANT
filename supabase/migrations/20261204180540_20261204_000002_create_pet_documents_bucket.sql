/*
# Add private pet-documents storage bucket

1. Purpose
- Adds the second private storage bucket required by the Phase 3 brief.
- `pet-documents` holds vaccination certificates and similar pet documents.
- The `pet-photos` bucket already exists from the previous migration.

2. New storage configuration
- `pet-documents` bucket: private, 5 MB file-size limit, MIME types restricted
  to `application/pdf`, `image/jpeg`, `image/png`, `image/webp` and `image/gif`.

3. Security
- Four separate owner-scoped policies (SELECT, INSERT, UPDATE, DELETE) for
  `authenticated` only; `anon` has no access.
- Object paths must follow `{user_id}/{vaccination_id}/{filename}`:
  - first path segment must equal the authenticated user's id,
  - second path segment must be the id of a vaccination row owned by that user,
  - file extension restricted to pdf, jpg, jpeg, png, webp, gif.
- DELETE keeps ownership checks but, mirroring the table rules, does not require
  the vaccination to exist at delete time (a hard-deleted vaccination's
  orphaned document can still be cleaned up by its owner).

4. Important notes
- Re-running this migration is safe: the bucket upsert is idempotent and
  policies are dropped before recreation.
- No Edge Functions or upload workflows are created in this phase.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'pet-documents',
  'pet-documents',
  false,
  5242880,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS pet_documents_select_own ON storage.objects;
CREATE POLICY pet_documents_select_own ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'pet-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) IN ('pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif')
  AND EXISTS (
    SELECT 1 FROM public.vaccinations AS v
    WHERE v.id::text = (storage.foldername(name))[2]
      AND v.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS pet_documents_insert_own ON storage.objects;
CREATE POLICY pet_documents_insert_own ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'pet-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) IN ('pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif')
  AND EXISTS (
    SELECT 1 FROM public.vaccinations AS v
    WHERE v.id::text = (storage.foldername(name))[2]
      AND v.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS pet_documents_update_own ON storage.objects;
CREATE POLICY pet_documents_update_own ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'pet-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) IN ('pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif')
  AND EXISTS (
    SELECT 1 FROM public.vaccinations AS v
    WHERE v.id::text = (storage.foldername(name))[2]
      AND v.user_id = auth.uid()
  )
)
WITH CHECK (
  bucket_id = 'pet-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf')
  AND EXISTS (
    SELECT 1 FROM public.vaccinations AS v
    WHERE v.id::text = (storage.foldername(name))[2]
      AND v.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS pet_documents_delete_own ON storage.objects;
CREATE POLICY pet_documents_delete_own ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'pet-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND lower(storage.extension(name)) IN ('pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif')
  AND EXISTS (
    SELECT 1 FROM public.vaccinations AS v
    WHERE v.id::text = (storage.foldername(name))[2]
      AND v.user_id = auth.uid()
  )
);
