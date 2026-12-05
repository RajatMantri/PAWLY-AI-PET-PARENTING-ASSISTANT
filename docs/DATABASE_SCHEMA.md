# DATABASE_SCHEMA.md

Status: Implemented in Phase 3 (migration `20261204175747_20261204_000001_create_pawly_schema`) + AI Care Planner tables (migration `20261205000000_create_ai_care_planner`)
Last updated: 2026-12-05

PostgreSQL via Supabase. Conventions for every table:

- `id uuid primary key default gen_random_uuid()`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()` (kept fresh by trigger)
- `user_id uuid not null references auth.users(id) on delete cascade` —
  ownership anchor for RLS
- RLS enabled; policies per `SECURITY_AND_RLS.md`
- Indexes on every `user_id`, `pet_id` and hot filter column

## Tables

### profiles
1:1 with auth users; created by trigger on user signup.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid PK | = auth.users.id |
| display_name | text | |
| avatar_url | text | nullable |
| created_at / updated_at | timestamptz | |

### pets
| Column | Type | Notes |
| --- | --- | --- |
| id | uuid PK | |
| user_id | uuid FK → auth.users | cascade |
| name | text not null | |
| species | text not null | check in ('dog','cat','other') |
| breed | text | |
| birth_date | date | |
| sex | text | check in ('male','female','unknown') |
| weight_kg | numeric(6,2) | |
| activity_level | text | check in ('low','moderate','high') default 'moderate' |
| photo_path | text | Storage object path, nullable |
| notes | text | |
| deleted_at | timestamptz | soft delete |
| created_at / updated_at | timestamptz | |

Indexes: `pets_user_id_idx (user_id)`.

### feeding_schedules
| Column | Type | Notes |
| --- | --- | --- |
| id, user_id, created_at, updated_at | standard | |
| pet_id | uuid FK → pets on delete cascade | |
| food_name | text not null | |
| portion | text | e.g. "1 cup" |
| time_of_day | time not null | |
| days_of_week | smallint[] not null | ISO weekdays 1-7, default all |

### walking_schedules
Same shape as feeding: `pet_id`, `time_of_day`, `duration_minutes int`,
`intensity text check in ('low','moderate','high')`, `days_of_week smallint[]`.

### care_tasks
Unified checklist items, including items produced by the AI planner.

| Column | Type | Notes |
| --- | --- | --- |
| id, user_id, created_at, updated_at | standard | |
| pet_id | uuid FK → pets cascade | |
| title | text not null | |
| category | text not null | check in ('feeding','walking','grooming','health','custom') |
| time_of_day | time | nullable |
| days_of_week | smallint[] not null | recurrence |
| source | text not null default 'manual' | check in ('manual','ai') |
| active | boolean not null default true | |
| sort_order | integer not null default 0 | |

### care_task_completions
Completion ledger; unique per task per day so history is preserved.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid PK | |
| care_task_id | uuid FK → care_tasks cascade | |
| user_id | uuid FK → auth.users cascade | denormalized for RLS |
| due_date | date not null | |
| completed_at | timestamptz not null default now() | |
| unique (care_task_id, due_date) | | |

### vaccinations
| Column | Type | Notes |
| --- | --- | --- |
| standard columns, pet_id | | |
| vaccine_name | text not null | |
| date_administered | date not null | |
| next_due_date | date | nullable |
| veterinarian | text | |
| clinic | text | |
| notes | text | |
| document_path | text | Storage path, nullable |

Index: `(user_id, next_due_date)` for due-soon queries.

### grooming_activities
| Column | Type | Notes |
| --- | --- | --- |
| standard columns, pet_id | | |
| activity_type | text not null | check in ('bath','nails','brushing','teeth','other') |
| frequency_days | integer | nullable |
| last_done_at | date | |
| next_due_date | date not null | |

### appointments
| Column | Type | Notes |
| --- | --- | --- |
| standard columns, pet_id | | |
| scheduled_at | timestamptz not null | |
| clinic | text | |
| veterinarian | text | |
| reason | text | |
| notes | text | |
| status | text not null default 'scheduled' | check in ('scheduled','completed','cancelled') |

Index: `(user_id, scheduled_at)`.

### ai_care_plans (Phase 8/9)
One row per AI-generated care plan; owner's text is the source of truth.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid PK | |
| user_id | uuid FK → auth.users cascade | default `auth.uid()` |
| pet_id | uuid FK → pets cascade | |
| instruction_text | text 10–2000 | the owner's plain-language instructions |
| preferences | text ≤ 200 | nullable |
| plan_title | text ≤ 120 | default 'Care plan' |
| summary | text ≤ 400 | nullable |
| items | jsonb array ≤ 60 KB | draft plan items |
| approved_items | jsonb | set on activation |
| status | text | `draft` \| `activated` |
| activated_at | timestamptz | nullable |

Index: `(user_id, pet_id, created_at DESC)`. Triggers: `set_updated_at`,
`enforce_pet_owner`. RLS: owner-only, pet must exist, not soft-deleted;
UPDATE/DELETE only while `status = 'draft'`. Column grants: INSERT
`(pet_id, instruction_text, preferences, plan_title, summary, items)`,
UPDATE `(plan_title, summary, items)`, SELECT + DELETE row-level only.

### ai_generation_log (Phase 8/9)
Rate-limit ledger for AI generation (10 per user per hour). No client
grants at all; written only by `claim_ai_generation()`.

| Column | Type | Notes |
| --- | --- | --- |
| id | bigint identity PK | |
| user_id | uuid FK → auth.users cascade | |
| created_at | timestamptz | |

Index: `(user_id, created_at)`.

### Database functions (Phase 8/9)
- `claim_ai_generation() returns boolean` — SECURITY DEFINER; advisory-
  lock protected rate-limit claim; EXECUTE granted to `authenticated`.
- `activate_care_plan(p_plan_id uuid, p_items jsonb) returns jsonb` —
  SECURITY DEFINER; one transaction: validates items, inserts
  `care_tasks` with `source = 'ai'` (duplicates skipped), marks plan
  activated; EXECUTE granted to `authenticated`.

## Relationships

```
auth.users 1─1 profiles
auth.users 1─* pets 1─* feeding_schedules / walking_schedules / care_tasks
                     1─* vaccinations / grooming_activities / appointments
care_tasks 1─* care_task_completions
```

Deleting a pet cascades to all child rows (hard cascade on FK). The pet
row itself is soft-deleted (`deleted_at`) and filtered in queries.

## Constraints & integrity

- `updated_at` maintained by a shared trigger function.
- Check constraints on all enumerated text columns (listed above).
- `days_of_week` validated by check (all elements between 1 and 7).
- Completion uniqueness prevents duplicate toggles under races.

## Migration plan

Applied in order by phase: 3 (schema + RLS + grants), 4 (profiles trigger),
AI Care Planner (`20261205000000_create_ai_care_planner`: `ai_care_plans`,
`ai_generation_log`, `claim_ai_generation`, `activate_care_plan`).
Migrations are applied via the Bolt Supabase MCP `apply_migration` tool only.
