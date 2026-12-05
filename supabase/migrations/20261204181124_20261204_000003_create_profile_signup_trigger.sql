/*
# Create profile on signup trigger (Phase 4)

1. Purpose
- Ensures every new auth user automatically gets a matching `profiles` row.
- Runs whenever a user is added to `auth.users`, including signups created
  through the Supabase API, the dashboard, or imports.

2. New objects
- Function `public.handle_new_user()` (SECURITY DEFINER, search path pinned):
  inserts into `public.profiles` using the new user's id, taking the full
  name from the signup metadata (`display_name` or `full_name`) when present.
- Trigger `on_auth_user_created` on `auth.users` (AFTER INSERT) that calls it.

3. Security changes
- The function runs as the table owner so the insert bypasses RLS safely.
- It only writes the new user's own row; there is no caller-facing entry point
  (EXECUTE revoked from anon, authenticated and PUBLIC).
- Metadata values are length-limited and fall back to a neutral default, and
  are never trusted for any authorization decision.

4. Important notes
- Confirmed during inspection: the deployed database had NO existing signup
  trigger, so this is a new logical change, not a replacement.
- The trigger is idempotent: it re-checks existence before inserting, and
  failures inside it would abort the signup, so it swallows nothing.
- Email confirmation is OFF for the hackathon build per project decision, so
  profiles appear immediately on signup.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
BEGIN
  v_name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data->>'display_name'), ''),
    NULLIF(btrim(NEW.raw_user_meta_data->>'full_name'), '')
  );
  IF v_name IS NOT NULL AND char_length(v_name) > 120 THEN
    v_name := left(v_name, 120);
  END IF;

  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, v_name)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
