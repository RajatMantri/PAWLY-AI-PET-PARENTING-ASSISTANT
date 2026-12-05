# SECURITY_AND_RLS.md

Status: Approved for V1 (enforced from Phase 3 — live as of migration `20261204175747_20261204_000001_create_pawly_schema`); AI Care Planner tables added in migration `20261205000000_create_ai_care_planner`
Last updated: 2026-12-05

> **Phase 3 implementation notes (deviations from the original sketch):**
> - Email confirmation is **OFF** during the hackathon build (per platform default
>   and project decision); flip it on before any real users sign up.
> - `pets_insert` additionally requires `deleted_at IS NULL` so a pet can never be
>   created pre-deleted.
> - `pets_delete` (and the DELETE policies of child tables) deliberately ignore
>   `deleted_at` so an owner can hard-delete a soft-deleted pet and its orphans.
> - Ownership is double-locked: RLS policies plus `SECURITY DEFINER` triggers
>   (`enforce_pet_owner`, `enforce_care_task_owner`) reject any child row whose
>   `user_id` does not match the parent pet's owner. Trigger functions are revoked
>   from client roles.
> - Column-level grants: clients cannot write `id`, `user_id`, `created_at`,
>   `updated_at`, `source` or `sort_order` defaults; `profiles` is SELECT plus
>   UPDATE on `(display_name, avatar_url)` only.
> - Storage policies additionally pin the second path segment to an owned pet id
>   (`{user_id}/{pet_id}/{filename}` for photos) and validate file extensions;
>   `pet-photos` allows jpeg/png/webp/gif, `pet-documents` allows pdf plus images,
>   both capped at 5 MB by the bucket.
>
> **AI Care Planner additions (migration `20261205000000`):**
> - `ai_care_plans` is owner-scoped twice: `user_id = auth.uid()` plus an EXISTS
>   check that the pet is owned by the caller and not soft-deleted. UPDATE and
>   DELETE are further restricted to `status = 'draft'`.
> - Clients have **no grant** to write `care_tasks.source`; activation therefore
>   runs inside the SECURITY DEFINER function `activate_care_plan` (one
>   transaction), not from the client.
> - `ai_generation_log` (rate limit) has **no** client grants at all; it is only
>   written by the SECURITY DEFINER function `claim_ai_generation`, which is
>   advisory-lock protected against concurrent requests.

## 1. Supabase Auth

- Email/password with email confirmation enabled; minimum 8 characters
  enforced in the Zod schema client-side and never trusted server-side.

  > Phase 4 build note: email confirmation is currently **OFF** (hackathon
  > setting) so signups get a session immediately. Enable it in the Supabase
  > dashboard before real users sign up; the app already handles the
  > "confirm your email" flow via `onAuthStateChange`.
- Sessions are managed by supabase-js; the app reacts to
  `onAuthStateChange` in a single hook to avoid duplicate-event bugs.
- Authorization decisions are never based on client-accessible
  `user_metadata` or app_metadata.

## 2. User ownership model

- Every user-owned table carries `user_id uuid not null default
  auth.uid()`; RLS policies compare `user_id = auth.uid()` — never
  `current_user`.
- Child rows (schedules, tasks, vaccinations, …) are additionally scoped
  by `pet_id`; ownership is guaranteed by the `user_id` column and by
  triggers/derivation so a user can never attach a child row to another
  user's pet.
- `USING (true)` is never used as a shortcut; public data does not exist
  in V1 (the landing page is fully static).

## 3. RLS policies

Per table, four separate policies (never `FOR ALL`):

```sql
ALTER TABLE pets ENABLE ROW LEVEL SECURITY;

CREATE POLICY pets_select ON pets FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND deleted_at IS NULL);
CREATE POLICY pets_insert ON pets FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY pets_update ON pets FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());  -- user_id immutable
CREATE POLICY pets_delete ON pets FOR DELETE TO authenticated
  USING (user_id = auth.uid());
```

The same pattern applies to `feeding_schedules`, `walking_schedules`,
`care_tasks`, `care_task_completions`, `vaccinations`,
`grooming_activities`, `appointments`. `profiles` uses `id = auth.uid()`.

Grants: each table is granted only the verbs the app uses, only to
`authenticated` (plus `service_role`), in the same migration as the table.
Column-level grants protect any column users must not control.

## 4. Storage access

- Buckets `pet-photos` and `pet-documents` are **private**.
- Object path convention `{user_id}/...`; storage policies verify
  `(storage.foldername(name))[1] = auth.uid()` for read and write.
- Upload MIME types restricted to `image/*` (photos) and `application/pdf,
  image/*` (documents); 5 MB size limit validated client-side and
  re-checked on display.

## 5. Server-side secret management

- Secrets (Gemini key) live only in Supabase Edge Function
  secrets — never in `.env` that ships to the client, never in the repo.
- `.env.example` contains placeholders only. `.env` is gitignored.
- Public env exposure is limited to `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` (safe by design — RLS is the gate).

## 6. API security (Edge Functions)

- Every function verifies the caller's JWT (`verify_jwt: true`)
  and checks ownership of the referenced pet before any query. The
  `generate-care-plan` function uses the caller's own JWT with the anon
  key, so RLS applies to every query (no service-role key).
- Request bodies validated (length caps, UUID check); the AI model's
  output is re-validated field by field server-side (`checkPlan`)
  before it reaches the client.
- Responses are generic on failure: `{ "error": { "code": "...",
  "message": "..." } }` — no stack traces, no key material, no model
  internals. The owner's text is never logged.
- CORS: origin allowlist via the `ALLOWED_ORIGINS` secret (any origin if
  unset — acceptable because every request needs a user token);
  credentials not required (bearer JWT).
- Prompts/system messages are assembled server-side; user content
  is interpolated only into user-role messages, never into system
  prompts. Prompt-injection rule stated in the system prompt.
- Outbound calls limited to `https://generativelanguage.googleapis.com`
  (Gemini API).
- Rate limit: `claim_ai_generation` database function enforces 10
  generations per user per hour with a per-user advisory lock; its log
  table has no client grants.

## 7. Client hardening

- No `dangerouslySetInnerHTML` anywhere; all user content renders as text.
- Route guards are UX, not security — actual protection is RLS. The client
  treats "row not found" and "row forbidden" identically.
- Error toasts show generic messages; details go to the console in dev
  only.
