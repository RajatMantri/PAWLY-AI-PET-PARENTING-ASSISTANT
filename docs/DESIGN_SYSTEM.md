# DESIGN_SYSTEM.md

Status: Approved for hackathon V1
Last updated: 2026-12-04

## 1. Botanical Calm theme

Pawly should feel like a premium, modern, trustworthy pet-care product:
deep forest greens, soft sage, warm coral and honey accents on a calm
off-white background. Generous whitespace, soft shadows, restrained motion.

Design references for inspiration (not to copy): tweakcn.com/community and
skills.sh.

## 2. Color tokens

Raw hex values live only in `src/styles/theme.css` as semantic CSS
variables; components use Tailwind semantic classes.

| Token | Value | Usage |
| --- | --- | --- |
| `--primary` | `#173D32` Forest Green | Primary buttons, active nav, key headings |
| `--secondary` | `#8BAF98` Sage Green | Secondary surfaces, badges, supporting accents |
| `--background` | `#F6F7F2` | App background |
| `--card` | `#FFFFFF` | Cards, sheets, dialogs |
| `--accent` | `#F18B70` Coral | Accent highlights, AI planner identity, attention CTAs |
| `--honey` | `#E9C979` | Highlight token for streaks/warnings-positive |
| `--foreground` | `#23352D` | Default text |
| `--muted-foreground` | `#77847C` | Secondary text, placeholders |
| `--border` | `#E3E9E2` | Dividers, card borders, input borders |
| `--success` | `#39845B` | Completed states, positive deltas |
| `--warning` | `#D69A38` | Due-soon states |
| `--destructive` | `#D65F58` | Errors, overdue, destructive confirmations |

Additional derived tokens (tints/shades of the above) are defined in
`theme.css` for chart ramps, hover states and subtle fills. Contrast rule:
body text uses `--foreground` on `--background`/`--card` (≥ 12:1); text on
`--primary` is white; text on `--accent`/`--honey` uses `--foreground` for
AA compliance. Never place muted text on tinted backgrounds below AA.

## 3. Typography

| Role | Font | Notes |
| --- | --- | --- |
| Headings | Plus Jakarta Sans | 600/700, line-height ~120%, -0.01em tracking |
| Body / UI | Inter | 400/500, line-height 150% |

Loaded via Google Fonts with `font-display: swap`. Maximum three weights in
view. Scale (desktop → mobile): h1 30/28, h2 24/22, h3 20/18, body 16,
small 14, caption 12.

## 4. Spacing & shape

- 4px base scale (4, 8, 12, 16, 24, 32, 48, 64). Page gutter 16px mobile,
  24px desktop; content max-width 1200px.
- Card radius **16px**; button and input radius **10px**; badges fully
  rounded.
- Shadows: two-step soft system —
  `shadow-card: 0 1px 2px rgba(23,61,50,.05), 0 4px 16px rgba(23,61,50,.06)`
  and `shadow-pop` for dialogs/dropdowns. No heavy shadows.

## 5. Components

Standards applied on top of shadcn/ui:

- **Buttons:** primary (forest), secondary (sage tint), outline, ghost,
  destructive. 40px default height, 36px compact. Hover darkens ~6%,
  active scales to 0.98, focus shows 2px sage ring.
- **Cards:** white, 16px radius, `--border` 1px, `shadow-card`, 20-24px
  internal padding.
- **Inputs:** 10px radius, `--border`, focus ring sage; labels above,
  helper/error text below with icons for state.
- **Badges:** species, status and due badges use tinted backgrounds
  (10-14% alpha) with darker text of the same hue.
- **Empty states:** friendly line-art style Lucide icon, one-line message,
  single clear action.
- **Toasts:** bottom-right desktop, top mobile, auto-dismiss 4s, always
  dismissible.

## 6. Motion

- Durations: 150ms (micro), 250ms (surfaces). Easing `cubic-bezier(.2,.7,.3,1)`.
- Animate only opacity/transform (fade, 4-8px rise, subtle scale).
- All motion wrapped in `prefers-reduced-motion: reduce` fallbacks.

## 7. Responsive design rules

- Breakpoints: `sm 640px`, `md 768px`, `lg 1024px`, `xl 1280px`.
- Mobile-first: navigation is a bottom bar / drawer below `md`, sidebar
  from `lg`. Dashboard widgets stack on mobile, 2-col at `md`,
  3-col at `xl`.
- Touch targets ≥ 44px on touch devices; tables become stacked cards on
  small screens.

## 8. UI copywriting principles

- Warm, calm, plain language; talk to the owner ("Milo's breakfast"),
  never "User has scheduled…".
- Sentence case everywhere; no exclamation-mark stacks; no jargon.
- Buttons start with verbs ("Add feeding", "Generate routine");
  destructive buttons name the consequence ("Delete Milo's profile").
- Errors say what happened and what to do next ("We couldn't reach the
  planner. Try again in a moment.").
