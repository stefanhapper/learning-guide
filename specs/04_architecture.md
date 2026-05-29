# 04 — Architecture

## 1. Stack (opinionated, chosen for a fast, honest PoC)

- **React 18 + TypeScript + Vite** — fast dev server, trivial static build.
- **Tailwind CSS** — quick, consistent styling. Keep it clean and EC-neutral
  (the Commission palette leans blue/`#004494`-ish; don't over-design).
- **No backend, no database.** All data is static JSON in `public/data/` (or imported
  from `src/data/`). The ranker runs **entirely client-side**. This matches the
  strategy's "no infrastructure beyond the catalogue and reference tables".
- **State:** a small reducer (`useReducer`) or Zustand for the questionnaire flow.
  No router strictly needed — the app is a single linear flow + a results view — but
  React Router is fine if you prefer addressable steps.
- **Tests:** Vitest for the engine unit tests.

> Why client-side only: the data is small (catalogue ~2.7 MB JSON; matrix ~25 KB), the
> logic is deterministic arithmetic, and there are no secrets. A server adds cost and
> nothing else at PoC stage. Instrumentation is the one thing that *optionally* wants a
> tiny endpoint — see §7.

## 2. Repository layout

```
.
├── public/
│   └── data/                 # seed JSON (catalogue + reference tables)
│       ├── clusters.json
│       ├── roles.json
│       ├── career_stages.json
│       ├── themes.json
│       ├── courses.json
│       ├── tool_list.json
│       ├── mandatory_list.json
│       └── dg_policy_map.json
├── src/
│   ├── data/
│   │   ├── loadData.ts        # fetch + validateData() (dev), typed accessors
│   │   └── types.ts           # the TS types from 02_data_model.md
│   ├── engine/
│   │   ├── config.ts          # ALL tunable constants
│   │   ├── recommend.ts       # recommend(profile, data) -> Section[]
│   │   ├── browse.ts          # language/tool/policy/mandatory filters
│   │   ├── explain.ts         # explanation templates (03 §6)
│   │   └── engine.test.ts     # Vitest unit tests
│   ├── questionnaire/
│   │   ├── QuestionnaireFlow.tsx   # the 7-question state machine
│   │   ├── steps/Q1Role.tsx ... Q7Mandatory.tsx
│   │   └── flowReducer.ts
│   ├── results/
│   │   ├── ResultsPage.tsx
│   │   ├── Section.tsx        # generic titled section
│   │   └── CourseCard.tsx     # incl. thumbs up/down
│   ├── instrumentation/
│   │   └── feedback.ts        # logFeedback(), logResults()
│   ├── App.tsx
│   └── main.tsx
├── specs/                     # this package
└── README.md
```

## 3. Implementation conventions (lock in on day one)

These are easy to get wrong; they are spelled out fully in `02_data_model.md`:

| Topic | Rule |
|-------|------|
| **File shapes** | `clusters`, `roles`, `career_stages`, `themes`, `courses` = bare arrays. `tool_list` = `{ tools: [...] }`. `dg_policy_map` = `{ policyThemes, departments, map }`. |
| **`UserProfile.dg`** | The Q3 **map key** (dropdown label), looked up via `dgPolicyMap.map[dg]`. |
| **Confidence** | `themeConfidence` for eligibility + `confFactor`. `clusterConfidence` is metadata only. |
| **`general-*` themes** | Never in `themes.json`; never in recommend results; never matrix-looked-up. |
| **Cluster fallback** | Only when `course.theme` is null/missing — not for `general-*`. |
| **Build order** | Complete engine Steps 2–5 (`config` → `recommend` → `browse` → tests) **before** questionnaire UI (Steps 6–7). Validate ranking against real `public/data/` in a dev harness or test before building the flow. |

## 4. The questionnaire as a state machine

State object = the `UserProfile` from `03 §1` plus a `step` cursor. Transitions:

```
Q1 role (required) -> Q2 stage (required) -> Q3 dg (required)
   -> Q4 tool? (yes -> tool picker; no/skip)
   -> Q5 language? (yes -> language+level; no/skip)
   -> Q6 policy? (prefilled from dg; adjust; no/skip)
   -> Q7 mandatory checklist
   -> RESULTS
```

Rules:
- Block 1 (Q1–Q3) cannot be skipped; "Next" is disabled until answered.
- Block 2 (Q4–Q6) each have an explicit "Not right now" that records "skipped".
- A persistent "Back" is available; answers are preserved when navigating back.
- A progress indicator shows 7 steps. No timers, no auto-advance on the opt-in Qs.

## 5. Results assembly

On reaching RESULTS, call once:
```ts
const sections = assembleResults(profile, data);
// returns an ordered array of {key, title, items, emptyMessage?}
```
`assembleResults` composes `recommend()` + the four browse filters per `01 §4`, drops
empty opt-in sections, and keeps the mandatory section if anything is outstanding.
Render each via `<Section>` → `<CourseCard>`.

## 6. Components

- `QuestionnaireFlow` — owns flow state, renders the current step, Back/Next.
- Step components — dumb, controlled inputs; single/multi-select, all tap targets
  (mobile-friendly, no typing).
- `ResultsPage` — maps `sections` to `<Section>`s; sticky "Start over" button.
- `Section` — title + optional intro line + list (or empty state).
- `CourseCard` — name, truncated description (expand on tap), hours/participants,
  explanation line (recommend only), thumbs up/down.

## 7. Data loading & validation

`loadData()` fetches the 8 JSON files in parallel, returns a typed `AppData` object.
In **dev**, run `validateData(appData)` (the checks in `02 §7`) and `console.error`
loudly on any broken join. In prod, skip validation for speed. Show a lightweight
loading state while fetching (`courses.json` is the only sizeable file).

> Optional optimisation if load feels heavy: split `courses.json` into a slim index
> (id, name, cluster, theme, level, confidence, hours, participants) loaded up front and
> a separate `descriptions.json` lazy-loaded on card expand. Not required for the PoC.

## 8. Instrumentation (required from day one)

Every suggestion carries a thumbs up/down. On click, call:
```ts
logFeedback({
  ts: Date.now(),
  courseId, section,            // which list it came from
  vote: 'up' | 'down',
  profile,                      // role, stage, dg, opt-ins (no PII, no free text)
  ruleFired,                    // the explanation key, so we know WHY it was shown
});
```
Also log the results set once per session (`logResults`) so we can see what was shown
vs. clicked vs. rated.

Sink options (configurable, in priority order for a PoC):
1. **`localStorage` buffer** + a "Download my feedback (JSON)" debug control — zero
   infra, good enough to start a pilot.
2. Optional **`POST` to a configurable endpoint** (`VITE_FEEDBACK_URL`) if/when a
   collector exists. Fire-and-forget, never block the UI, never send PII.

This is what Phase 4 (pilot & learn) consumes to tune the matrix weights and fix tags.

## 9. Accessibility & tone

Keyboard-navigable, large tap targets, sufficient contrast, sensible focus order.
Explanation lines and empty states are plain and honest. No dark patterns, no nudging
toward any course. The tool should feel like a calm filing assistant, not a salesperson.

## 10. Build & run

```
npm install
npm run dev       # local
npm run test      # engine unit tests
npm run build     # static bundle in dist/ — host anywhere static
```
No environment variables required to run. `VITE_FEEDBACK_URL` is the only optional one.
