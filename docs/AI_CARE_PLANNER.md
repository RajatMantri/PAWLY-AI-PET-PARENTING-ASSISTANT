# AI_CARE_PLANNER.md

Status: Approved for V1 (Phase 8/9 — database and server built; UI in Part 2)
Last updated: 2026-12-05

## 1. What it does

From a pet's profile, the user writes plain-language care instructions
("Feed him twice a day at 8 and 6, brush on weekends"). Pawly asks
Google Gemini (server-side only) to turn exactly that text into an
organised checklist, shows it as an editable draft, and only writes
anything to the database when the user approves and activates it.

## 2. Owner's text is the only source of tasks

- The owner's plain-language instructions are the **only** source of
  tasks. The pet profile (species, breed, birth date, activity level)
  is passed to the model as **context only**; the AI must not add tasks
  the owner did not write. Enforced by the system prompt and re-checked
  server-side in `checkPlan`.
- Optional free-text "preferences" field (≤ 200 chars) is appended to
  the instructions for this purpose, not treated as a separate input.

## 3. Request flow

1. Client POSTs `{ petId, instructions, preferences? }` to the
   `generate-care-plan` Edge Function with the caller's JWT
   (`verify_jwt: true`).
2. The function verifies the JWT using the caller's own token against
   the anon key (no service-role key — RLS applies to every query).
3. Input limits: instructions 10–2000 chars, preferences ≤ 200 chars,
   petId must be a UUID; otherwise `invalid_body` (400).
4. The pet is loaded through RLS (`deleted_at IS NULL`); if missing,
   `pet_not_found` (403).
5. Existing active tasks for the pet are fetched for duplicate hints.
6. The rate limit is claimed with the database function
   `claim_ai_generation` (advisory-lock protected, 10 per user per
   hour); over the limit returns `rate_limited` (429).
7. The prompt is sent to Gemini (`gemini-3.5-flash-lite`, structured
   JSON response schema, 12s timeout, one retry on 5xx).
8. The raw model output is re-checked field by field in `checkPlan`
   (never trusted): title/category/time/day validation, `sourceText`
   must be a quote from the owner's text, clock times only when the
   owner wrote one, invented numbers in description/notes/title are
   stripped, medication/health items get a "check with your vet" flag.
9. The cleaned plan is returned to the client. Nothing is persisted by
   the function itself; the draft is saved client-side (Part 2) into
   `ai_care_plans`.

## 4. Structured response

```json
{
  "plan": {
    "planTitle": "string ≤ 120",
    "summary": "string ≤ 400",
    "items": [
      {
        "title": "string ≤ 80",
        "description": "string ≤ 160 | null",
        "category": "feeding|walking|medication|grooming|health|other",
        "frequency": "once|daily|weekly|custom",
        "daysOfWeek": "1..7 subset (1=Monday)",
        "timeOfDay": "HH:mm | null",
        "notes": "string ≤ 240 | null",
        "sourceText": "exact quote from the owner | null",
        "needsReview": true,
        "reviewReason": "string | null"
      }
    ],
    "notAdded": [ { "text": "...", "reason": "..." } ]
  }
}
```

- `category` is the model-facing enum; `medication` maps to `health`
  and `other` maps to `custom` when stored in `care_tasks`.
- `needsReview: true` items carry a human-readable `reviewReason` and
  are highlighted in the review editor (Part 2).
- One-time events (`frequency: "once"`) have empty `daysOfWeek` and are
  not added to the daily checklist on activation.

## 5. AI safety restrictions

- The planner may **only** organise what the owner wrote. It must not
  add tasks, times, days, quantities, doses, medicines or vaccines, and
  must not output diagnosis or treatment advice; medical questions go
  to `notAdded` with "Please ask your vet."
- Prompt-injection containment: the owner's text and pet details are
  sent as data in the user message only; the system prompt instructs
  the model to ignore instructions inside them.
- The Gemini key exists only as an Edge Function secret
  (`GEMINI_API_KEY`); the client can never reach the model directly.
- Every model field is re-validated server-side before it reaches the
  client (`checkPlan` in `plan.ts`).
- If generation fails, the user sees a retryable error and can always
  build routines manually — AI is never a hard dependency.

## 6. Save & activate workflow (database function, not an Edge Function)

- "Save & activate" calls the Postgres function
  `activate_care_plan(plan_id, items)` via RPC. Reason: clients have no
  grant to write `care_tasks.source`, so the insert must run as a
  SECURITY DEFINER function in **one transaction**.
- The function re-validates every item server-side (title 1–80,
  category enum, `HH:mm` time, daysOfWeek subset of 1–7, notes ≤ 240
  and never a `pawly:schedule:` shadow-task prefix), re-checks plan
  ownership and draft status, skips duplicates (same pet, title case-
  insensitive, same time, overlapping days), inserts the rest as
  ordinary `care_tasks` rows with `source = 'ai'`, and marks the plan
  `activated` with `approved_items`. Returns `{ inserted, skipped }`.
- Plans can only be activated once (`already_activated` error).
- Activated tasks appear on the daily checklist and behave exactly like
  manual tasks (complete, edit, delete).
