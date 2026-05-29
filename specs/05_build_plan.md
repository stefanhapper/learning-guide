# 05 — Build Plan (Cursor task list)

Eight steps in dependency order. Each step has a **paste-into-Cursor prompt** and an
**acceptance check**. Do them in sequence; each produces what the next needs. Keep the
`specs/` and `public/data/` folders in the repo so Cursor can reference them.

---

### Step 0 — Scaffold
**Prompt:**
> Scaffold a Vite + React + TypeScript app with Tailwind CSS and Vitest. Create the
> folder structure described in `specs/04_architecture.md §2` (JSON seed data is
> already in `public/data/`). Add npm scripts for dev, build, and test. Don't write app
> logic yet — just the skeleton, an empty `App.tsx`, and a passing placeholder test.

**Accept:** `npm run dev` serves a blank app; `npm run test` passes.

---

### Step 1 — Types + data loading + validation
**Prompt:**
> From `specs/02_data_model.md`, create `src/data/types.ts` with exact TypeScript types
> for Cluster, Role, CareerStage, Theme, Course, Tool, MandatoryList, DgPolicyMap, and an
> `AppData` aggregate. Create `src/data/loadData.ts` that fetches all 8 files from
> `/data/`, returns a typed `AppData`, and (dev only) runs `validateData()` implementing
> every check in `02_data_model.md §7`, logging loud errors on broken joins. Render a
> loading state and a data-error state in `App.tsx`.

**Accept:** App loads, `validateData` reports zero errors against the supplied data,
broken joins (test by editing one id) surface a console error.

---

### Step 2 — Engine config + types
**Prompt:**
> Create `src/engine/config.ts` containing every tunable constant from
> `specs/03_ranking_algorithm.md §8`: weight map (H=3,M=2,L=1), the level-factor table,
> `CONF_THRESHOLD=0.5`, `TARGET_COUNT=8`, `THEME_CAP=2`, and the confidence-nudge
> formula. Define `UserProfile` and `Section` types per `03 §1` and `04 §4`.

**Accept:** Constants importable; no magic numbers will live anywhere else.

---

### Step 3 — Recommend engine
**Prompt:**
> Implement `src/engine/recommend.ts` exactly per `specs/03_ranking_algorithm.md §2–§5`.
> It must be a pure function `recommend(profile, data): Section`. Critically, support
> **both** theme-granularity and degraded cluster-granularity per `02_data_model.md §4`
> and `03 §3a` — read whatever fields exist on each course; do not assume `theme`/`level`
> are populated. Implement the eligibility filter, scoring, the round-robin diversity
> cap, the cross-cutting backfill, and the newcomer onboarding block.

**Accept:** Given a sample profile (e.g. role=`management`, stage=`establishing`), it
returns 5–8 deduplicated courses, none mandatory, none below the confidence threshold,
no single theme over the cap, each with a resolved weight. Runs on today's all-null-theme
data without crashing (degraded mode).

---

### Step 4 — Explanations + browse filters
**Prompt:**
> Implement `src/engine/explain.ts` with the exact templates in `03 §6`, choosing by the
> rule that fired. Implement `src/engine/browse.ts` with the four pure filters in `03 §7`
> (languages by parsed language+level, tools by tool theme/name match, policy by selected
> policy themes, mandatory = list minus completed). Then `assembleResults(profile, data)`
> per `04 §4` that composes recommend + browse into the ordered section array, dropping
> empty opt-in sections and hiding mandatory when nothing is outstanding.

**Accept:** Each browse filter returns sensible lists; a fully-opted-in profile yields up
to 5 ordered sections; skipped opt-ins produce no section.

---

### Step 5 — Engine unit tests
**Prompt:**
> Write Vitest tests in `src/engine/engine.test.ts` covering: weight→number mapping,
> level-distance factor (exact/adjacent/far/null), the three exclusion rules
> (mandatory, low-confidence/General, audience override mismatch), the theme diversity
> cap, degraded-mode max-weight resolution, and that explanations match the rule fired.
> Use small hand-built fixtures, not the full catalogue.

**Accept:** `npm run test` green; tests fail if any §2/§3 rule is broken.

---

### Step 6 — Questionnaire flow
**Prompt:**
> Build the 7-question flow per `specs/01_product_spec.md §3` and `04_architecture.md §3`:
> `flowReducer.ts` plus `QuestionnaireFlow.tsx` and seven step components. Block 1 (role,
> stage, DG) is required and gates Next; Block 2 (tool, language, policy) each have a
> "Not right now" skip; Q6 pre-fills policy themes from `dg_policy_map` based on the
> chosen DG; Q7 is the mandatory checklist from `mandatory_list.json`. All inputs are
> tap-based, no free text. Include Back, a 7-step progress indicator, and preserve
> answers on Back.

**Accept:** A user can complete all 7 steps by tapping only; skipping Block 2 questions
works; the assembled `UserProfile` is correct.

---

### Step 7 — Results page + instrumentation
**Prompt:**
> Build `ResultsPage.tsx`, `Section.tsx`, and `CourseCard.tsx` per `01 §4` and
> `04 §5`. Render the ordered sections from `assembleResults`; show the explanation line
> on recommend cards only; truncate descriptions with tap-to-expand; show hours and
> participant count. Add thumbs up/down per card wired to `instrumentation/feedback.ts`
> implementing `logFeedback`/`logResults` per `04 §7` (localStorage buffer + optional
> `VITE_FEEDBACK_URL` POST + a "Download feedback JSON" debug button). Add "Start over".

**Accept:** Completing the questionnaire shows a correct results page; thumbs votes
persist to localStorage with `courseId`, `vote`, `profile`, and `ruleFired`; empty
sections render friendly empty states.

---

## Definition of done (PoC)

- A user completes the questionnaire by tapping only and gets a relevant, explainable
  results page in well under two minutes.
- Recommend mode never shows mandatory or low-confidence/General courses.
- The tool runs on **today's cluster-only data** (degraded mode) and will sharpen
  automatically when `theme`/`level` tags are added — no code change required.
- Every suggestion is rate-able; feedback is captured for the pilot.
- Engine is pure and unit-tested; all tunables live in `config.ts`.

## What the build does NOT do (and shouldn't, per the strategy)

No free text, no accounts/profiles/history, no learning paths, no competency/skills
layer, no HR integration, no ML. These are post-pilot decisions, not PoC scope.

## Data work that runs in parallel (not blocking this build)

Owned by L&D, feeds the same JSON files: (1) theme-level tagging of courses, (2) the
level field, (3) the audience overrides, (4) the full DG→policy map, (5) the full tool
list, (6) the real mandatory course list, (7) the human-review pass over low-confidence
tags. The app consumes these the moment they land in `public/data/`.
