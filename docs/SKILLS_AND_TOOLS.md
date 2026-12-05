# SKILLS_AND_TOOLS.md

Status: Verified 2026-12-04 against skills.sh listings
Last updated: 2026-12-04

## How skills were verified

Each candidate was checked against its live skills.sh listing and source
repository: exact identifier, owning repo, install command and what the
skill actually contains. Where secondary catalogs disagreed, the skills.sh
source repo was treated as authoritative.

## Bolt compatibility — important context

skills.sh skills install as **instruction packages** (`SKILL.md` + rule
files) read by agent CLIs such as Claude Code, Cursor or Codex. The Bolt
workflow does not run a persistent external agent harness, so installing
these packages into this repo has no effect on how Bolt generates code.
The engineering decision: treat these skills as **guideline sources** and
apply their rules explicitly in our prompts and this documentation. They
can be installed locally later if the team adopts an external agent CLI;
the install commands below are verified for that scenario. This does not
block the project.

## Selected skills

### 1. frontend-design

| Field | Value |
| --- | --- |
| Official source | `anthropics/skills` (skills.sh: skills.sh/anthropics/skills/frontend-design) |
| Purpose | Guides creation of distinctive, production-grade frontend interfaces; explicitly rejects generic "AI slop" aesthetics; covers design thinking, tone, and detail refinement. |
| Install command | `npx skills add anthropics/skills --skill frontend-design` |
| Bolt compatibility | Installable for external agent CLIs; in Bolt, applied via prompts. |
| How we will use it | Invoke its mindset (intentional aesthetic direction, meticulous detail) when building the Botanical Calm design system and every screen — Phase 2 onward. Key directives are baked into `DESIGN_SYSTEM.md`. |

### 2. web-design-guidelines

| Field | Value |
| --- | --- |
| Official source | `vercel-labs/agent-skills` (skills.sh: skills.sh/vercel-labs/agent-skills/web-design-guidelines) |
| Purpose | Reviews **existing** UI code against Vercel's Web Interface Guidelines (100+ rules: accessibility, keyboard support, forms, animation, performance), reporting `file:line` findings. Review-only; it does not generate UI. |
| Install command | `npx skills add vercel-labs/agent-skills --skill web-design-guidelines` |
| Bolt compatibility | Installable for external agent CLIs; in Bolt, applied as a manual audit checklist. |
| How we will use it | During Phase 10 test hardening we will audit changed UI files against its rule categories (focus visibility, semantics, touch targets, contrast, reduced motion) — the same items are encoded in `TEST_PLAN.md` §4. |

### 3. vercel-react-best-practices

| Field | Value |
| --- | --- |
| Official source | `vercel-labs/agent-skills` (skill folder `react-best-practices`) |
| Purpose | ~70 prioritized React/Next.js performance rules (waterfalls, bundle size, server/client data, re-renders) with CRITICAL→LOW impact ratings. |
| Install command | `npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices` |
| Bolt compatibility | Installable for external agent CLIs; rules are written for Next.js/React and transfer to Vite except server-component rules, which do not apply. |
| How we will use it | Its React-relevant rules are adopted as our standards from Phase 2: parallelize independent awaits, avoid barrel-import bloat, stable query keys, memoize only on measured need. Documented here as the source of those conventions. |

### 4. find-skills

| Field | Value |
| --- | --- |
| Official source | `vercel-labs/skills` |
| Purpose | Discovers additional skills from the skills.sh registry when a new need appears. Meta-tool. |
| Install command | `npx skills add vercel-labs/skills --skill find-skills` |
| Bolt compatibility | Installable for external agent CLIs; unnecessary in Bolt where discovery is done directly on skills.sh. |
| How we will use it | **Not installed now** (per "do not install unnecessary skills"). If a later phase needs a new capability (e.g. testing automation), we search skills.sh first and document any addition here with the same verification process. |

## Decision summary

| Skill | Decision | Reason |
| --- | --- | --- |
| frontend-design | Adopt as prompt guidelines | Directly improves every UI phase; content verified. |
| web-design-guidelines | Adopt as audit checklist | Perfect fit for Phase 10 review; review-only so nothing to run in Bolt. |
| vercel-react-best-practices | Adopt React-relevant rules | Best-practice source; Next-only rules excluded. |
| find-skills | Deferred | Discovery only; no project value until a new skill is needed. |

No unverified or invented skill identifiers were used.
