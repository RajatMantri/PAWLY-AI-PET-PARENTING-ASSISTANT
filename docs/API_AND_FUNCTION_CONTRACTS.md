# API_AND_FUNCTION_CONTRACTS.md

Status: Updated for the AI Care Planner (Phase 8/9, Gemini) — 2026-12-05

## Conventions (all Edge Functions)

- Auth: `Authorization: Bearer <supabase JWT>`; `verify_jwt: true`.
- Success: HTTP 200 with `Content-Type: application/json`.
- Failure: 400 (bad input), 401 (missing/invalid JWT), 403 (not owner),
  429 (rate limited), 500 (unexpected) with body
  `{ "error": { "code": string, "message": string } }`.
- CORS: preflight handled; `ALLOWED_ORIGINS` allowlist (any origin if
  unset — acceptable because every request needs a user token);
  `OPTIONS` returns 204.

## 1. generate-care-plan

Generates an AI care-routine plan from the owner's own plain-language
instructions using Google Gemini (`gemini-3.5-flash-lite` by default,
override with the `GEMINI_MODEL` secret). Persisted: nothing by the
function itself; the client saves the draft to `ai_care_plans`.

**Request**
```json
{ "petId": "uuid", "instructions": "10–2000 chars", "preferences": "≤ 200 chars, optional" }
```

**200 Response** — shape documented in `AI_CARE_PLANNER.md` §4
(`planTitle`, `summary`, `items[]` with per-item `needsReview`
reasons, `notAdded[]`).

**Errors**
| Code | HTTP | Cause |
| --- | --- | --- |
| `invalid_body` | 400 | Malformed body, length limits, bad UUID |
| `unauthorized` | 401 | JWT missing/invalid |
| `pet_not_found` | 403 | Pet missing, archived, or caller not owner |
| `not_configured` | 500 | `GEMINI_API_KEY` secret not set |
| `rate_limited` | 429 | > 10 generations per user per hour |
| `upstream_unavailable` | 502 | Gemini timeout/unreachable/5xx |
| `invalid_model_output` | 502 | Gemini output failed validation after retry |
| `server_error` | 500 | Unexpected |

Notes: uses the caller's JWT against the anon key (RLS applies; no
service-role key). Rate limit is claimed via the `claim_ai_generation`
RPC before calling the model.

## 2. activate-care-plan (database function, NOT an Edge Function)

Activation is the RPC `activate_care_plan(p_plan_id uuid, p_items jsonb)`
— one transaction that validates the approved items, inserts them into
`care_tasks` with `source = 'ai'`, and marks the plan activated.

**Request (via `supabase.rpc`)**
```json
{ "p_plan_id": "uuid", "p_items": [
  { "title": "string 1–80", "category": "feeding|walking|grooming|health|custom",
    "timeOfDay": "HH:mm | null", "daysOfWeek": [1,7], "notes": "≤ 240 chars | null" } ] }
```
`p_items`: 1–21 items, `daysOfWeek` non-empty subset of 1–7, notes must
not start with `pawly:schedule:` (reserved for schedule shadow tasks).

**200 Response**
```json
{ "inserted": 5, "skipped": 1 }
```

**Errors (raised as Postgres exceptions)**
| Code | Cause |
| --- | --- |
| `not_signed_in` | No authenticated session |
| `plan_not_found` | Plan missing or caller not owner |
| `already_activated` | Plan status is not `draft` |
| `pet_not_found` | Pet missing, archived, or not owned by caller |
| `invalid_items` | Not an array of 1–21 items |
| `invalid_title` / `invalid_category` / `invalid_time` / `invalid_days` / `invalid_notes` | Item validation |

## 3. claim_ai_generation (database function)

RPC used by `generate-care-plan` only. Returns `true` and logs the
attempt if the caller is under 10 generations per hour, otherwise
`false`. Takes no arguments; `ai_generation_log` has no client grants.

## 4. Client-side data access (not Edge Functions)

All other reads/writes go through supabase-js directly against
RLS-protected tables, wrapped in feature services. The AI planner adds
the `ai_care_plans` table (SELECT, INSERT of draft fields, UPDATE of
`(plan_title, summary, items)` on drafts, DELETE of drafts) — column
grants prevent clients writing `user_id`, `status`, `activated_at` or
`approved_items`. TanStack Query keys use the convention
`["pets"]`, `["care-tasks", petId, dateISO]`, `["ai-care-plans", petId]`,
`["vaccinations", petId]`, `["appointments", petId]`, `["profile"]`.
