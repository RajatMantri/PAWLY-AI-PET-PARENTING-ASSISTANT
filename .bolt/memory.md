# Project memory

## Product intent & audience

- **Pawly** — pet-care management web app: multi-pet profiles, feeding, walking, vaccinations, grooming, vet appointments, AI care routine generator with editable checklists, pet dashboard.
- V1 scope frozen (no GPS, wearables, telemedicine, marketplace, social, payments, multi-language, admin portal).
- Approved landing page is the premium visual reference identity.
- **Phase 6 (care routines & daily checklist) built; live-data review done** — checklist empty-state issue diagnosed and fixed. Phases 1–5 approved.

## Brand personality & voice

- "Botanical Calm" theme: calm, warm, nature-inspired premium feel — **locked; do not re-theme**.
- Documentation-first: 15 docs under `docs/` (incl. `DESIGN_SYSTEM.md`, `DATABASE_SCHEMA.md`, `SECURITY_AND_RLS.md`); decisions logged in `DECISIONS_LOG.md`.
- UI copy favors concrete, readable detail over vague descriptions; error/empty states must state exactly what's wrong and guide next steps.

## Visual design & UX direction

- Approved landing composition is the benchmark; refinements targeted, not redesigns.
- Readable contrast for small text/metadata; consistent type hierarchy; realistic, legible product previews.
- My Pets listing: per-pet cards with photo (or species icon fallback), name, species badge, breed, age, weight, activity level; View profile / Edit actions; friendly empty state; loading/error/retry states.
- Pet profile page: large photo header, details, notes, Edit/Archive with confirmation.
- **Checklist empty states are differentiated:** "nothing scheduled today" (routines exist for another weekday) vs. "no routines at all" — prevents schedules existing but hidden by day/account from looking like lost data.
- Photo upload errors name the actual problem (format/size), never vague failure.

## Decisions, constraints & rationale

- **Supabase-only backend (explicit user rule):** Supabase Auth, PostgreSQL, private Storage, RLS, Edge Functions via `@supabase/supabase-js`. Never create/switch to a "Bolt Database."
- Stack: Vite + React + TypeScript (strict); Tailwind + shadcn/ui + Lucide icons only; deps limited to `react-router-dom`, `@tanstack/react-query`, `@supabase/supabase-js`.
- Feature-based architecture (`src/app`, `src/features/*`, `src/lib/{supabase,validation,date}`, `supabase/{migrations,functions}`) — **approved, do not modify**.
- Phase 3 database schema is source of truth.
- **Ownership/RLS:** always from `auth.uid()` session; never trust client `user_id`. RLS correctly isolates accounts (verified with live two-account data: Sweety's account has routines, Jacky's does not — "empty" screen was expected behavior, not a bug).
- **Photo uploads:** private `pet-photos` bucket under owner folder; short-lived signed URLs; replacing deletes old file; ≤5 MB. Storage RLS fixed to path-based ownership checks (name-based policies previously rejected all uploads). Formats: JPG, PNG, WebP, GIF, HEIC/HEIF, AVIF, BMP, TIFF.
- Form validation: name+species required; no future birth dates; weight ≤500 kg; activity defaults to Moderate; save button locks against duplicate submits.
- **Checklist data source:** single consistent fetch (removed a duplicate completion fetch); weekday-aware filtering drives what shows "today."
- Env vars `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; never expose service-role keys in frontend.
- Pre-existing shadcn starter lint findings (9) intentionally untouched; typecheck + production build pass with no new issues.

## Open questions & assumptions

- No browser/screenshot tooling — verified by compile checks, live DB inspection, and code review.
- User should confirm the checklist now behaves correctly when signed into Sweety's owner account (or after creating routines for Jacky).
- Real two-account RLS flow via the app still worth a manual pass; verification script in `supabase/verification/` ready.
- Edge Functions and OpenAI integration deferred; edge function dirs remain scaffolds.
- Assume future UI matches landing polish (contrast, hierarchy, realistic previews) — confirm if not.