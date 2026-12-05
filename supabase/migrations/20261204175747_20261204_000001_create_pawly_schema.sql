/*
# Create Pawly Phase 3 database foundation

1. Purpose
- Creates the owner-scoped data model for Pawly's pet-care foundation.
- Uses the approved document model: feeding/walking schedules, unified care tasks,
  a per-day completion ledger, vaccinations, grooming activities, and appointments.
- AI-generated items are represented by `care_tasks.source = 'ai'`; no duplicate
  AI plan table is created because the approved decision log explicitly chose the
  unified task path.

2. New tables
- `profiles`: one owner profile row keyed to `auth.users.id`.
- `pets`: pet profiles with species, health context, photo path, notes, and soft delete.
- `feeding_schedules`: recurring food and water schedule definitions.
- `walking_schedules`: recurring walking schedule definitions.
- `care_tasks`: manual and AI-generated recurring checklist definitions.
- `care_task_completions`: one completion record per task and due date.
- `vaccinations`: administered vaccines and next due dates.
- `grooming_activities`: recurring grooming records and next due dates.
- `appointments`: scheduled veterinary appointments and status.

3. Security
- Enables RLS on every public table.
- Grants data access only to `authenticated`; no table policy is available to `anon`.
- Adds separate SELECT, INSERT, UPDATE, and DELETE policies for every table.
- Derives ownership from `auth.uid()` and protects child-to-pet relationships.
- Restricts client writes to editable columns so ownership and audit fields remain database-controlled.
- Creates a private `pet-photos` bucket with owner-folder storage policies.

4. Integrity and performance
- Uses UUID primary keys, foreign keys, check constraints, timestamps, and indexes.
- Keeps recurring schedule definitions separate from completion history.
- Soft-deletes pets; child rows cascade only on a deliberate hard delete.
- Schedule `time_of_day` values are local wall-clock times for the owner's future timezone setting.
- Appointment timestamps use `timestamptz` for an absolute instant.

5. Important notes
- The profile signup trigger is intentionally deferred to the authentication phase.
- No business workflows, authentication screens, or Edge Functions are created here.
- Re-running this migration is safe for the empty Phase 3 database and does not delete data.
*/

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_pet_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id uuid;
BEGIN
  SELECT p.user_id INTO owner_id
  FROM public.pets AS p
  WHERE p.id = NEW.pet_id
    AND p.deleted_at IS NULL;

  IF owner_id IS NULL OR NEW.user_id IS DISTINCT FROM owner_id THEN
    RAISE EXCEPTION 'Pet ownership mismatch';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_care_task_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id uuid;
BEGIN
  SELECT ct.user_id INTO owner_id
  FROM public.care_tasks AS ct
  JOIN public.pets AS p ON p.id = ct.pet_id
  WHERE ct.id = NEW.care_task_id
    AND p.deleted_at IS NULL;

  IF owner_id IS NULL OR NEW.user_id IS DISTINCT FROM owner_id THEN
    RAISE EXCEPTION 'Care task ownership mismatch';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR (btrim(display_name) <> '' AND char_length(display_name) <= 120)),
  avatar_url text CHECK (avatar_url IS NULL OR char_length(avatar_url) <= 2048),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (btrim(name) <> '' AND char_length(name) <= 120),
  species text NOT NULL CHECK (species IN ('dog', 'cat', 'other')),
  breed text,
  birth_date date,
  sex text CHECK (sex IN ('male', 'female', 'unknown')),
  weight_kg numeric(6, 2) CHECK (weight_kg IS NULL OR (weight_kg > 0 AND weight_kg <= 500)),
  activity_level text NOT NULL DEFAULT 'moderate' CHECK (activity_level IN ('low', 'moderate', 'high')),
  photo_path text,
  notes text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feeding_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  food_name text NOT NULL CHECK (btrim(food_name) <> '' AND char_length(food_name) <= 160),
  portion text CHECK (portion IS NULL OR char_length(portion) <= 120),
  time_of_day time NOT NULL,
  days_of_week smallint[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT feeding_schedules_days_check CHECK (
    cardinality(days_of_week) > 0
    AND days_of_week <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]
    AND array_position(days_of_week, NULL) IS NULL
  )
);

CREATE TABLE IF NOT EXISTS public.walking_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  time_of_day time NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
  intensity text NOT NULL DEFAULT 'moderate' CHECK (intensity IN ('low', 'moderate', 'high')),
  days_of_week smallint[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT walking_schedules_days_check CHECK (
    cardinality(days_of_week) > 0
    AND days_of_week <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]
    AND array_position(days_of_week, NULL) IS NULL
  )
);

CREATE TABLE IF NOT EXISTS public.care_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (btrim(title) <> '' AND char_length(title) <= 160),
  category text NOT NULL CHECK (category IN ('feeding', 'walking', 'grooming', 'health', 'custom')),
  time_of_day time,
  days_of_week smallint[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[],
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ai')),
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 240),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT care_tasks_days_check CHECK (
    cardinality(days_of_week) > 0
    AND days_of_week <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]
    AND array_position(days_of_week, NULL) IS NULL
  )
);

CREATE TABLE IF NOT EXISTS public.care_task_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  care_task_id uuid NOT NULL REFERENCES public.care_tasks(id) ON DELETE CASCADE,
  due_date date NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT care_task_completions_unique_day UNIQUE (care_task_id, due_date)
);

CREATE TABLE IF NOT EXISTS public.vaccinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  vaccine_name text NOT NULL CHECK (btrim(vaccine_name) <> '' AND char_length(vaccine_name) <= 160),
  date_administered date NOT NULL,
  next_due_date date,
  veterinarian text CHECK (veterinarian IS NULL OR char_length(veterinarian) <= 160),
  clinic text CHECK (clinic IS NULL OR char_length(clinic) <= 160),
  notes text,
  document_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vaccinations_due_after_administered CHECK (next_due_date IS NULL OR next_due_date >= date_administered)
);

CREATE TABLE IF NOT EXISTS public.grooming_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  activity_type text NOT NULL CHECK (activity_type IN ('bath', 'nails', 'brushing', 'teeth', 'other')),
  frequency_days integer CHECK (frequency_days IS NULL OR (frequency_days > 0 AND frequency_days <= 3650)),
  last_done_at date,
  next_due_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  scheduled_at timestamptz NOT NULL,
  clinic text CHECK (clinic IS NULL OR char_length(clinic) <= 160),
  veterinarian text CHECK (veterinarian IS NULL OR char_length(veterinarian) <= 160),
  reason text CHECK (reason IS NULL OR char_length(reason) <= 240),
  notes text,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON COLUMN public.feeding_schedules.time_of_day IS 'Local wall-clock time in the pet owner''s future profile timezone.';
COMMENT ON COLUMN public.walking_schedules.time_of_day IS 'Local wall-clock time in the pet owner''s future profile timezone.';
COMMENT ON COLUMN public.care_tasks.time_of_day IS 'Local wall-clock time in the pet owner''s future profile timezone.';
COMMENT ON COLUMN public.appointments.scheduled_at IS 'Absolute appointment instant stored with timezone.';

CREATE INDEX IF NOT EXISTS profiles_id_idx ON public.profiles(id);
CREATE INDEX IF NOT EXISTS pets_user_id_idx ON public.pets(user_id);
CREATE INDEX IF NOT EXISTS feeding_schedules_user_pet_time_idx ON public.feeding_schedules(user_id, pet_id, time_of_day);
CREATE INDEX IF NOT EXISTS walking_schedules_user_pet_time_idx ON public.walking_schedules(user_id, pet_id, time_of_day);
CREATE INDEX IF NOT EXISTS care_tasks_user_pet_active_sort_idx ON public.care_tasks(user_id, pet_id, active, sort_order);
CREATE INDEX IF NOT EXISTS care_task_completions_user_due_date_idx ON public.care_task_completions(user_id, due_date);
CREATE INDEX IF NOT EXISTS vaccinations_user_due_date_idx ON public.vaccinations(user_id, next_due_date);
CREATE INDEX IF NOT EXISTS grooming_activities_user_due_date_idx ON public.grooming_activities(user_id, next_due_date);
CREATE INDEX IF NOT EXISTS appointments_user_scheduled_at_idx ON public.appointments(user_id, scheduled_at);

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS pets_set_updated_at ON public.pets;
CREATE TRIGGER pets_set_updated_at BEFORE UPDATE ON public.pets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS feeding_schedules_set_updated_at ON public.feeding_schedules;
CREATE TRIGGER feeding_schedules_set_updated_at BEFORE UPDATE ON public.feeding_schedules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS walking_schedules_set_updated_at ON public.walking_schedules;
CREATE TRIGGER walking_schedules_set_updated_at BEFORE UPDATE ON public.walking_schedules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS care_tasks_set_updated_at ON public.care_tasks;
CREATE TRIGGER care_tasks_set_updated_at BEFORE UPDATE ON public.care_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS care_task_completions_set_updated_at ON public.care_task_completions;
CREATE TRIGGER care_task_completions_set_updated_at BEFORE UPDATE ON public.care_task_completions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS vaccinations_set_updated_at ON public.vaccinations;
CREATE TRIGGER vaccinations_set_updated_at BEFORE UPDATE ON public.vaccinations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS grooming_activities_set_updated_at ON public.grooming_activities;
CREATE TRIGGER grooming_activities_set_updated_at BEFORE UPDATE ON public.grooming_activities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS appointments_set_updated_at ON public.appointments;
CREATE TRIGGER appointments_set_updated_at BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS feeding_schedules_enforce_pet_owner ON public.feeding_schedules;
CREATE TRIGGER feeding_schedules_enforce_pet_owner BEFORE INSERT OR UPDATE ON public.feeding_schedules FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner();
DROP TRIGGER IF EXISTS walking_schedules_enforce_pet_owner ON public.walking_schedules;
CREATE TRIGGER walking_schedules_enforce_pet_owner BEFORE INSERT OR UPDATE ON public.walking_schedules FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner();
DROP TRIGGER IF EXISTS care_tasks_enforce_pet_owner ON public.care_tasks;
CREATE TRIGGER care_tasks_enforce_pet_owner BEFORE INSERT OR UPDATE ON public.care_tasks FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner();
DROP TRIGGER IF EXISTS vaccinations_enforce_pet_owner ON public.vaccinations;
CREATE TRIGGER vaccinations_enforce_pet_owner BEFORE INSERT OR UPDATE ON public.vaccinations FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner();
DROP TRIGGER IF EXISTS grooming_activities_enforce_pet_owner ON public.grooming_activities;
CREATE TRIGGER grooming_activities_enforce_pet_owner BEFORE INSERT OR UPDATE ON public.grooming_activities FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner();
DROP TRIGGER IF EXISTS appointments_enforce_pet_owner ON public.appointments;
CREATE TRIGGER appointments_enforce_pet_owner BEFORE INSERT OR UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner();
DROP TRIGGER IF EXISTS care_task_completions_enforce_owner ON public.care_task_completions;
CREATE TRIGGER care_task_completions_enforce_owner BEFORE INSERT OR UPDATE ON public.care_task_completions FOR EACH ROW EXECUTE FUNCTION public.enforce_care_task_owner();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feeding_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.walking_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.care_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.care_task_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grooming_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO authenticated;

REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name, avatar_url) ON public.profiles TO authenticated;
REVOKE ALL ON public.pets FROM anon, authenticated;
GRANT SELECT, DELETE ON public.pets TO authenticated;
GRANT INSERT (name, species, breed, birth_date, sex, weight_kg, activity_level, photo_path, notes) ON public.pets TO authenticated;
GRANT UPDATE (name, species, breed, birth_date, sex, weight_kg, activity_level, photo_path, notes, deleted_at) ON public.pets TO authenticated;
REVOKE ALL ON public.feeding_schedules FROM anon, authenticated;
GRANT SELECT, DELETE ON public.feeding_schedules TO authenticated;
GRANT INSERT (pet_id, food_name, portion, time_of_day, days_of_week) ON public.feeding_schedules TO authenticated;
GRANT UPDATE (food_name, portion, time_of_day, days_of_week) ON public.feeding_schedules TO authenticated;
REVOKE ALL ON public.walking_schedules FROM anon, authenticated;
GRANT SELECT, DELETE ON public.walking_schedules TO authenticated;
GRANT INSERT (pet_id, time_of_day, duration_minutes, intensity, days_of_week) ON public.walking_schedules TO authenticated;
GRANT UPDATE (time_of_day, duration_minutes, intensity, days_of_week) ON public.walking_schedules TO authenticated;
REVOKE ALL ON public.care_tasks FROM anon, authenticated;
GRANT SELECT, DELETE ON public.care_tasks TO authenticated;
GRANT INSERT (pet_id, title, category, time_of_day, days_of_week, active, sort_order, notes) ON public.care_tasks TO authenticated;
GRANT UPDATE (title, category, time_of_day, days_of_week, active, sort_order, notes) ON public.care_tasks TO authenticated;
REVOKE ALL ON public.care_task_completions FROM anon, authenticated;
GRANT SELECT, DELETE ON public.care_task_completions TO authenticated;
GRANT INSERT (care_task_id, due_date, completed_at) ON public.care_task_completions TO authenticated;
GRANT UPDATE (due_date, completed_at) ON public.care_task_completions TO authenticated;
REVOKE ALL ON public.vaccinations FROM anon, authenticated;
GRANT SELECT, DELETE ON public.vaccinations TO authenticated;
GRANT INSERT (pet_id, vaccine_name, date_administered, next_due_date, veterinarian, clinic, notes, document_path) ON public.vaccinations TO authenticated;
GRANT UPDATE (vaccine_name, date_administered, next_due_date, veterinarian, clinic, notes, document_path) ON public.vaccinations TO authenticated;
REVOKE ALL ON public.grooming_activities FROM anon, authenticated;
GRANT SELECT, DELETE ON public.grooming_activities TO authenticated;
GRANT INSERT (pet_id, activity_type, frequency_days, last_done_at, next_due_date) ON public.grooming_activities TO authenticated;
GRANT UPDATE (activity_type, frequency_days, last_done_at, next_due_date) ON public.grooming_activities TO authenticated;
REVOKE ALL ON public.appointments FROM anon, authenticated;
GRANT SELECT, DELETE ON public.appointments TO authenticated;
GRANT INSERT (pet_id, scheduled_at, clinic, veterinarian, reason, notes, status) ON public.appointments TO authenticated;
GRANT UPDATE (scheduled_at, clinic, veterinarian, reason, notes, status) ON public.appointments TO authenticated;

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS profiles_delete_own ON public.profiles;
CREATE POLICY profiles_delete_own ON public.profiles FOR DELETE TO authenticated USING (id = auth.uid());

DROP POLICY IF EXISTS pets_select_own ON public.pets;
CREATE POLICY pets_select_own ON public.pets FOR SELECT TO authenticated USING (user_id = auth.uid() AND deleted_at IS NULL);
DROP POLICY IF EXISTS pets_insert_own ON public.pets;
CREATE POLICY pets_insert_own ON public.pets FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND deleted_at IS NULL);
DROP POLICY IF EXISTS pets_update_own ON public.pets;
CREATE POLICY pets_update_own ON public.pets FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS pets_delete_own ON public.pets;
CREATE POLICY pets_delete_own ON public.pets FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS feeding_schedules_select_own ON public.feeding_schedules;
CREATE POLICY feeding_schedules_select_own ON public.feeding_schedules FOR SELECT TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = feeding_schedules.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS feeding_schedules_insert_own ON public.feeding_schedules;
CREATE POLICY feeding_schedules_insert_own ON public.feeding_schedules FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = feeding_schedules.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS feeding_schedules_update_own ON public.feeding_schedules;
CREATE POLICY feeding_schedules_update_own ON public.feeding_schedules FOR UPDATE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = feeding_schedules.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL)) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = feeding_schedules.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS feeding_schedules_delete_own ON public.feeding_schedules;
CREATE POLICY feeding_schedules_delete_own ON public.feeding_schedules FOR DELETE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = feeding_schedules.pet_id AND p.user_id = auth.uid()));

DROP POLICY IF EXISTS walking_schedules_select_own ON public.walking_schedules;
CREATE POLICY walking_schedules_select_own ON public.walking_schedules FOR SELECT TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = walking_schedules.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS walking_schedules_insert_own ON public.walking_schedules;
CREATE POLICY walking_schedules_insert_own ON public.walking_schedules FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = walking_schedules.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS walking_schedules_update_own ON public.walking_schedules;
CREATE POLICY walking_schedules_update_own ON public.walking_schedules FOR UPDATE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = walking_schedules.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL)) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = walking_schedules.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS walking_schedules_delete_own ON public.walking_schedules;
CREATE POLICY walking_schedules_delete_own ON public.walking_schedules FOR DELETE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = walking_schedules.pet_id AND p.user_id = auth.uid()));

DROP POLICY IF EXISTS care_tasks_select_own ON public.care_tasks;
CREATE POLICY care_tasks_select_own ON public.care_tasks FOR SELECT TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = care_tasks.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS care_tasks_insert_own ON public.care_tasks;
CREATE POLICY care_tasks_insert_own ON public.care_tasks FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = care_tasks.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS care_tasks_update_own ON public.care_tasks;
CREATE POLICY care_tasks_update_own ON public.care_tasks FOR UPDATE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = care_tasks.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL)) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = care_tasks.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS care_tasks_delete_own ON public.care_tasks;
CREATE POLICY care_tasks_delete_own ON public.care_tasks FOR DELETE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = care_tasks.pet_id AND p.user_id = auth.uid()));

DROP POLICY IF EXISTS care_task_completions_select_own ON public.care_task_completions;
CREATE POLICY care_task_completions_select_own ON public.care_task_completions FOR SELECT TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.care_tasks AS ct JOIN public.pets AS p ON p.id = ct.pet_id WHERE ct.id = care_task_completions.care_task_id AND ct.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS care_task_completions_insert_own ON public.care_task_completions;
CREATE POLICY care_task_completions_insert_own ON public.care_task_completions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.care_tasks AS ct JOIN public.pets AS p ON p.id = ct.pet_id WHERE ct.id = care_task_completions.care_task_id AND ct.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS care_task_completions_update_own ON public.care_task_completions;
CREATE POLICY care_task_completions_update_own ON public.care_task_completions FOR UPDATE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.care_tasks AS ct JOIN public.pets AS p ON p.id = ct.pet_id WHERE ct.id = care_task_completions.care_task_id AND ct.user_id = auth.uid() AND p.deleted_at IS NULL)) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.care_tasks AS ct JOIN public.pets AS p ON p.id = ct.pet_id WHERE ct.id = care_task_completions.care_task_id AND ct.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS care_task_completions_delete_own ON public.care_task_completions;
CREATE POLICY care_task_completions_delete_own ON public.care_task_completions FOR DELETE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.care_tasks AS ct JOIN public.pets AS p ON p.id = ct.pet_id WHERE ct.id = care_task_completions.care_task_id AND ct.user_id = auth.uid()));

DROP POLICY IF EXISTS vaccinations_select_own ON public.vaccinations;
CREATE POLICY vaccinations_select_own ON public.vaccinations FOR SELECT TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = vaccinations.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS vaccinations_insert_own ON public.vaccinations;
CREATE POLICY vaccinations_insert_own ON public.vaccinations FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = vaccinations.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS vaccinations_update_own ON public.vaccinations;
CREATE POLICY vaccinations_update_own ON public.vaccinations FOR UPDATE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = vaccinations.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL)) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = vaccinations.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS vaccinations_delete_own ON public.vaccinations;
CREATE POLICY vaccinations_delete_own ON public.vaccinations FOR DELETE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = vaccinations.pet_id AND p.user_id = auth.uid()));

DROP POLICY IF EXISTS grooming_activities_select_own ON public.grooming_activities;
CREATE POLICY grooming_activities_select_own ON public.grooming_activities FOR SELECT TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = grooming_activities.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS grooming_activities_insert_own ON public.grooming_activities;
CREATE POLICY grooming_activities_insert_own ON public.grooming_activities FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = grooming_activities.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS grooming_activities_update_own ON public.grooming_activities;
CREATE POLICY grooming_activities_update_own ON public.grooming_activities FOR UPDATE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = grooming_activities.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL)) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = grooming_activities.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS grooming_activities_delete_own ON public.grooming_activities;
CREATE POLICY grooming_activities_delete_own ON public.grooming_activities FOR DELETE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = grooming_activities.pet_id AND p.user_id = auth.uid()));

DROP POLICY IF EXISTS appointments_select_own ON public.appointments;
CREATE POLICY appointments_select_own ON public.appointments FOR SELECT TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = appointments.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS appointments_insert_own ON public.appointments;
CREATE POLICY appointments_insert_own ON public.appointments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = appointments.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS appointments_update_own ON public.appointments;
CREATE POLICY appointments_update_own ON public.appointments FOR UPDATE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = appointments.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL)) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = appointments.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS appointments_delete_own ON public.appointments;
CREATE POLICY appointments_delete_own ON public.appointments FOR DELETE TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id = appointments.pet_id AND p.user_id = auth.uid()));

REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_pet_owner() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_care_task_owner() FROM PUBLIC, anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('pet-photos', 'pet-photos', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[])
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS pet_photos_select_own ON storage.objects;
CREATE POLICY pet_photos_select_own ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'pet-photos' AND (storage.foldername(name))[1] = auth.uid()::text AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif') AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id::text = (storage.foldername(name))[2] AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS pet_photos_insert_own ON storage.objects;
CREATE POLICY pet_photos_insert_own ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'pet-photos' AND (storage.foldername(name))[1] = auth.uid()::text AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif') AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id::text = (storage.foldername(name))[2] AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS pet_photos_update_own ON storage.objects;
CREATE POLICY pet_photos_update_own ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'pet-photos' AND (storage.foldername(name))[1] = auth.uid()::text AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif') AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id::text = (storage.foldername(name))[2] AND p.user_id = auth.uid() AND p.deleted_at IS NULL)) WITH CHECK (bucket_id = 'pet-photos' AND (storage.foldername(name))[1] = auth.uid()::text AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif') AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id::text = (storage.foldername(name))[2] AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS pet_photos_delete_own ON storage.objects;
CREATE POLICY pet_photos_delete_own ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'pet-photos' AND (storage.foldername(name))[1] = auth.uid()::text AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif') AND EXISTS (SELECT 1 FROM public.pets AS p WHERE p.id::text = (storage.foldername(name))[2] AND p.user_id = auth.uid()));
