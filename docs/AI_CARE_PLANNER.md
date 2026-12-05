# AI_CARE_PLANNER.md

Status: Approved for V1 (implemented in Phase 8)
Last updated: 2026-12-04

## 1. What it does

From a pet's profile, the user taps **Generate care routine**. Pawly asks
OpenAI (server-side only) for a proposed daily and weekly care routine,
shows it as a fully editable checklist, and only writes anything to the
database when the user taps **Save & activate**.

## 2. User input

No free-form text is required. The planner reads structured profile data:
species, breed, birth date (→ age), weight, activity level, feeding notes,
existing routines (titles + times only), and — for V1 — one optional short
"focus" field (max 200 chars, e.g. "puppy, needs more enrichment").

## 3. Request flow

1. Client POSTs `{ petId }` (Zod-validated) to the `generate-care-plan`
   Edge Function with the caller's JWT.
2. The function verifies the JWT, loads the pet with the service role,
   and confirms `pet.user_id = caller` — otherwise a generic 403.
3. The function builds the prompt and calls OpenAI (`gpt-4o-mini`,
   JSON response format, temperature 0.7, max ~1200 tokens, 25s timeout).
4. The raw model output is validated with Zod; invalid output triggers one
   automatic repair retry (append the validation error, ask for corrected
   JSON), then a generic error.
5. The validated proposal is returned to the client. Nothing is persisted
   yet.

## 4. Structured JSON response

```json
{
  "proposal": {
    "summary": "A calm daily routine for an adult beagle",
    "daily": [
      {
        "title": "Morning walk — 25 minutes",
        "category": "walking",
        "timeOfDay": "07:30",
        "daysOfWeek": [1,2,3,4,5,6,7],
        "notes": "Keep a steady pace; sniff breaks are good"
      }
    ],
    "weekly": [
      {
        "title": "Brush coat",
        "category": "grooming",
        "timeOfDay": null,
        "daysOfWeek": [3, 6],
        "notes": null
      }
    ]
  }
}
```

`category` ∈ `feeding | walking | grooming | health | custom`;
`daysOfWeek` ISO 1-7 subset; `timeOfDay` nullable `HH:mm`. The Zod schema
rejects anything outside these shapes.

## 5. Validation

- Server-side Zod parse of the model output (after JSON extraction from
  the response).
- Server-side sanity limits: ≤ 14 daily items, ≤ 7 weekly items, title
  ≤ 80 chars, notes ≤ 240 chars. Extra items are dropped, not errored.
- Client re-validates the proposal with the same schema before rendering
  the editor (defense in depth).

## 6. Editable tasks (review editor)

The review editor lets the user, before saving:

- Rename any item; edit time and notes.
- Change recurrence (toggle weekdays).
- Reorder items (drag or up/down buttons on mobile).
- Delete suggested items; add custom items.
- See per-item category badges and a one-line AI summary with a
  "regenerate" affordance (creates a new proposal; the current edits are
  discarded with confirmation).

## 7. Save & activate workflow

- "Save & activate" POSTs the final edited items to the
  `activate-care-plan` Edge Function, which re-validates every item
  server-side (same schema + limits) and inserts rows into `care_tasks`
  with `source = 'ai'` in a single transaction-style batch.
- Duplicate protection: items with identical `(pet_id, title,
  time_of_day)` that already exist are skipped, and the response reports
  counts `{ inserted, skipped }`.
- "Discard" deletes the proposal client-side only; nothing was persisted.
- Activated tasks appear on the daily checklist and are indistinguishable
  in behavior from manual tasks (complete, edit, delete).

## 8. AI safety restrictions

- The planner may **only** suggest care-routine items within the allowed
  categories. It must not output medical advice, diagnoses, medication or
  dosage guidance. The system prompt states this explicitly and the
  category enum enforces it structurally.
- A fixed disclaimer renders under every proposal: "Suggestions are
  general guidance, not veterinary advice. For health concerns, ask your
  vet."
- User "focus" text is interpolated only into the user-role message,
  length-capped, and never into the system prompt (prompt-injection
  containment).
- The OpenAI key exists only as an Edge Function secret; the client can
  never reach OpenAI directly.
- If generation fails, the user sees a retryable error and can always
  build routines manually — AI is never a hard dependency.
