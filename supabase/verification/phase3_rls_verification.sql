/*
# Pawly Phase 3 RLS verification script

Run these statements from separate authenticated Supabase client sessions, not as
an owner/service-role SQL session. Replace the marked UUID values with records
created by the test accounts. The owner/service-role context bypasses RLS and is
not a valid security test.

Test accounts
- User A: owns `USER_A_PET_ID` and `USER_A_TASK_ID`.
- User B: owns a different pet and task.
*/

-- User A: own rows are visible.
SELECT id, user_id, name FROM public.pets;
SELECT id, user_id, pet_id, title FROM public.care_tasks;

-- User A: inserting without user_id derives ownership from auth.uid().
INSERT INTO public.pets (name, species)
VALUES ('RLS Test A', 'dog')
RETURNING id, user_id;

-- User A: a child row can target only User A's pet.
INSERT INTO public.appointments (pet_id, scheduled_at, status)
VALUES ('USER_A_PET_ID'::uuid, now(), 'scheduled')
RETURNING id, user_id, pet_id;

-- User B: User A's pet is invisible.
SELECT id, user_id, name
FROM public.pets
WHERE id = 'USER_A_PET_ID'::uuid;

-- User B: cross-owner child insert must fail with RLS or ownership mismatch.
INSERT INTO public.appointments (pet_id, scheduled_at, status)
VALUES ('USER_A_PET_ID'::uuid, now(), 'scheduled');

-- User B: cross-owner update and delete must affect zero rows.
UPDATE public.pets
SET name = 'Should not change'
WHERE id = 'USER_A_PET_ID'::uuid;

DELETE FROM public.pets
WHERE id = 'USER_A_PET_ID'::uuid;

-- User A: ownership columns cannot be modified by the client.
UPDATE public.pets
SET user_id = 'USER_B_ID'::uuid
WHERE id = 'USER_A_PET_ID'::uuid;

-- User A: duplicate completion for one task/day must fail the unique constraint.
INSERT INTO public.care_task_completions (care_task_id, due_date)
VALUES ('USER_A_TASK_ID'::uuid, CURRENT_DATE);
INSERT INTO public.care_task_completions (care_task_id, due_date)
VALUES ('USER_A_TASK_ID'::uuid, CURRENT_DATE);

-- Anonymous session: all public tables and private pet photos must be denied.
SELECT id FROM public.pets;
SELECT id FROM public.vaccinations;
SELECT name FROM storage.objects WHERE bucket_id = 'pet-photos';

-- Storage: User A may use only this path shape for their own pet.
-- Upload/read/delete through supabase.storage from User A:
--   {USER_A_ID}/{USER_A_PET_ID}/photo.jpg
-- User B and anon must not read, overwrite, or delete that object.
