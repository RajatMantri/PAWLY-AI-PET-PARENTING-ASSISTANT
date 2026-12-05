# ENVIRONMENT_SETUP.md

Status: Approved
Last updated: 2026-12-04

**Never commit real secrets.** `.env` is gitignored; `.env.example` holds
placeholders only. The Bolt workspace already provisions Supabase variables
automatically — do not hand-edit `.env` for Supabase values.

## Variables

| Variable | Used by | When needed | Placeholder in `.env.example` |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Client | Phase 3+ | `https://YOUR_PROJECT_REF.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Client | Phase 3+ | `your-anon-key` |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions only | Phase 8 | `your-service-role-key` |
| `OPENAI_API_KEY` | Edge Function secret | Phase 8 | `your-openai-api-key` |

Rules:

- Only `VITE_`-prefixed variables reach the client bundle. Nothing secret
  may be `VITE_`-prefixed.
- `SUPABASE_SERVICE_ROLE_KEY` and `OPENAI_API_KEY` are set as **Edge
  Function secrets** (Supabase dashboard or deploy tooling), never in
  `.env`, never in the repo.
- The anon key is safe to expose only because RLS is enabled on every
  table before any client reads data.

## Setup steps

1. `npm install`
2. `cp .env.example .env` and replace placeholders when the relevant
   phase lands (Phase 3 for client vars).
3. `npm run dev` — development server.
4. `npm run build` — production build; `npm run preview` to serve it.
5. `npm run typecheck` / `npm run lint` — quality gates.

## Phase gating

- Phases 1–2 run with no real credentials (tokens are placeholders).
- Phase 3 requires a Supabase project (provisioned automatically in Bolt).
- Phase 8 requires adding `OPENAI_API_KEY` to Edge Function secrets before
  the planner will return proposals.
