/*
# Create AI Care Planner tables and activation function

1. New Tables
- `ai_care_plans`: one row per AI-generated plan. Stores the owner's
  original plain-language instruction, optional preferences, the draft
  plan items, the approved items after activation, and a status
  ('draft' or 'activated').
- `ai_generation_log`: one row per accepted generation request, used
  only to enforce the 10-per-user-per-hour rate limit. No client can
  read or write this table.
2. Security
- RLS enabled on both tables. `ai_care_plans` policies are scoped to
  `authenticated` and verify both `user_id = auth.uid()` and that the
  pet is owned by the caller and not soft-deleted. Draft-only rules for
  UPDATE and DELETE.
- Column-restricted INSERT/UPDATE grants on `ai_care_plans`; clients
  can never write `user_id`, `status`, `activated_at` or
  `approved_items`. `ai_generation_log` gets no grants at all.
- New SECURITY DEFINER functions `claim_ai_generation` (rate limit,
  advisory-lock protected) and `activate_care_plan` (single-transaction
  insert of approved items as `care_tasks` with `source = 'ai'`,
  duplicate-skip logic, ownership re-checked). Both revoked from
  PUBLIC/anon, granted to `authenticated` only.
3. Existing objects used
- Triggers reuse `set_updated_at` and `enforce_pet_owner` (from
  migration 20261204_000001). `activate_care_plan` writes rows into
  `care_tasks` with `source = 'ai'`.
4. Notes
- Additive only: no existing tables, columns or policies are modified.
- `activate_care_plan` is the activation path (no Edge Function for
  activation) so the whole approve-and-save step is one transaction.
*/

/* AI Care Planner: drafts, approved plans, and a generation rate limit. Additive only. */

CREATE TABLE IF NOT EXISTS public.ai_care_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  instruction_text text NOT NULL CHECK (char_length(btrim(instruction_text)) BETWEEN 10 AND 2000),
  preferences text CHECK (preferences IS NULL OR char_length(preferences) <= 200),
  plan_title text NOT NULL DEFAULT 'Care plan' CHECK (char_length(plan_title) <= 120),
  summary text CHECK (summary IS NULL OR char_length(summary) <= 400),
  items jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(items) = 'array' AND pg_column_size(items) <= 60000),
  approved_items jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'activated')),
  activated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_care_plans_user_pet_idx
  ON public.ai_care_plans(user_id, pet_id, created_at DESC);

DROP TRIGGER IF EXISTS ai_care_plans_set_updated_at ON public.ai_care_plans;
CREATE TRIGGER ai_care_plans_set_updated_at BEFORE UPDATE ON public.ai_care_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS ai_care_plans_enforce_pet_owner ON public.ai_care_plans;
CREATE TRIGGER ai_care_plans_enforce_pet_owner BEFORE INSERT OR UPDATE ON public.ai_care_plans
  FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner();

ALTER TABLE public.ai_care_plans ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_care_plans FROM anon, authenticated;
GRANT SELECT, DELETE ON public.ai_care_plans TO authenticated;
GRANT INSERT (pet_id, instruction_text, preferences, plan_title, summary, items)
  ON public.ai_care_plans TO authenticated;
GRANT UPDATE (plan_title, summary, items) ON public.ai_care_plans TO authenticated;

DROP POLICY IF EXISTS ai_care_plans_select_own ON public.ai_care_plans;
CREATE POLICY ai_care_plans_select_own ON public.ai_care_plans FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets p
    WHERE p.id = ai_care_plans.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS ai_care_plans_insert_own ON public.ai_care_plans;
CREATE POLICY ai_care_plans_insert_own ON public.ai_care_plans FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.pets p
    WHERE p.id = ai_care_plans.pet_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
DROP POLICY IF EXISTS ai_care_plans_update_own ON public.ai_care_plans;
CREATE POLICY ai_care_plans_update_own ON public.ai_care_plans FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND status = 'draft')
  WITH CHECK (user_id = auth.uid() AND status = 'draft');
DROP POLICY IF EXISTS ai_care_plans_delete_own ON public.ai_care_plans;
CREATE POLICY ai_care_plans_delete_own ON public.ai_care_plans FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND status = 'draft');

/* Rate limit: no client can read or change this table directly. */
CREATE TABLE IF NOT EXISTS public.ai_generation_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_generation_log_user_idx
  ON public.ai_generation_log(user_id, created_at);
ALTER TABLE public.ai_generation_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_generation_log FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_ai_generation()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_user IS NULL THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(v_user::text));
  SELECT count(*) INTO v_count FROM public.ai_generation_log
    WHERE user_id = v_user AND created_at > now() - interval '1 hour';
  IF v_count >= 10 THEN RETURN false; END IF;
  INSERT INTO public.ai_generation_log(user_id) VALUES (v_user);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.claim_ai_generation() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_ai_generation() TO authenticated;

/* One transaction: save approved items as ordinary care tasks with source = 'ai'.
   p_items: [{title, category, timeOfDay, daysOfWeek, notes}] */
CREATE OR REPLACE FUNCTION public.activate_care_plan(p_plan_id uuid, p_items jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := auth.uid();
  v_plan public.ai_care_plans%ROWTYPE;
  v_item jsonb;
  v_title text;
  v_category text;
  v_time_text text;
  v_time time;
  v_days smallint[];
  v_notes text;
  v_sort integer := 0;
  v_inserted integer := 0;
  v_skipped integer := 0;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;

  SELECT * INTO v_plan FROM public.ai_care_plans
    WHERE id = p_plan_id AND user_id = v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'plan_not_found'; END IF;
  IF v_plan.status <> 'draft' THEN RAISE EXCEPTION 'already_activated'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.pets
      WHERE id = v_plan.pet_id AND user_id = v_user AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'pet_not_found';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 21 THEN
    RAISE EXCEPTION 'invalid_items';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    v_title := btrim(coalesce(v_item->>'title', ''));
    v_category := coalesce(v_item->>'category', '');
    v_time_text := nullif(v_item->>'timeOfDay', '');
    v_notes := nullif(btrim(coalesce(v_item->>'notes', '')), '');

    IF char_length(v_title) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'invalid_title'; END IF;
    IF v_category NOT IN ('feeding','walking','grooming','health','custom') THEN
      RAISE EXCEPTION 'invalid_category';
    END IF;
    IF v_time_text IS NOT NULL AND v_time_text !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN
      RAISE EXCEPTION 'invalid_time';
    END IF;
    v_time := v_time_text::time;
    IF coalesce(jsonb_typeof(v_item->'daysOfWeek'), '') <> 'array' THEN
      RAISE EXCEPTION 'invalid_days';
    END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_item->'daysOfWeek') d
               WHERE d IS NULL OR d !~ '^[1-7]$') THEN
      RAISE EXCEPTION 'invalid_days';
    END IF;
    SELECT array_agg(DISTINCT d::smallint ORDER BY d::smallint) INTO v_days
      FROM jsonb_array_elements_text(v_item->'daysOfWeek') d;
    IF v_days IS NULL THEN RAISE EXCEPTION 'invalid_days'; END IF;
    IF v_notes IS NOT NULL AND (char_length(v_notes) > 240 OR v_notes LIKE 'pawly:schedule:%') THEN
      RAISE EXCEPTION 'invalid_notes';
    END IF;

    IF EXISTS (SELECT 1 FROM public.care_tasks
        WHERE pet_id = v_plan.pet_id AND lower(title) = lower(v_title)
          AND time_of_day IS NOT DISTINCT FROM v_time
          AND days_of_week && v_days) THEN
      v_skipped := v_skipped + 1;
    ELSE
      INSERT INTO public.care_tasks
        (user_id, pet_id, title, category, time_of_day, days_of_week, source, active, sort_order, notes)
      VALUES
        (v_user, v_plan.pet_id, v_title, v_category, v_time, v_days, 'ai', true, v_sort, v_notes);
      v_inserted := v_inserted + 1;
    END IF;
    v_sort := v_sort + 1;
  END LOOP;

  UPDATE public.ai_care_plans
    SET status = 'activated', activated_at = now(), approved_items = p_items
    WHERE id = v_plan.id;

  RETURN jsonb_build_object('inserted', v_inserted, 'skipped', v_skipped);
END $$;
REVOKE ALL ON FUNCTION public.activate_care_plan(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_care_plan(uuid, jsonb) TO authenticated;
