# 05 — Build Plan (Cursor task list)

Eight steps in dependency order. Each step has a **paste-into-Cursor prompt** and an
**acceptance check**. Do them in sequence; each produces what the next needs. Keep the
`specs/` and `public/data/` folders in the repo so Cursor can reference them.

**Build order:** complete Steps **0–5** (scaffold → engine → tests) before Steps **6–7**
(questionnaire + results UI). See `04_architecture.md §3` for implementation conventions
(file shapes, `themeConfidence` vs `clusterConfidence`, `general-*` handling).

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
> for Cluster, Role, CareerStage, Theme, Course, Tool, ToolList, MandatoryList,
> DgPolicyMap, and the `AppData` aggregate (respect file shapes: bare arrays for
> clusters/roles/career_stages/themes/courses; `tool_list` is `{ tools: Tool[] }`;
> `dg_policy_map` has `departments` + `map`). Create `src/data/loadData.ts` that fetches
> all 8 files from `/data/`, returns typed `AppData`, and (dev only) runs `validateData()`
> per `02_data_model.md §7`. Render a loading state and a data-error state in `App.tsx`.

**Accept:** App loads, `validateData` reports zero errors against the supplied data,
broken joins (test by editing one id) surface a console error.

---

### Step 2 — Engine config + types
**Prompt:**
> Create `src/engine/config.ts` containing every tunable constant from
> `specs/03_ranking_algorithm.md §8`: weight map (H=3,M=2,L=1), the level-factor table,
> `THEME_CONF_THRESHOLD=0.5`, `TARGET_COUNT=8`, `THEME_CAP=2`, and the confidence-nudge
> formula (uses `themeConfidence`, not `clusterConfidence`). Define `UserProfile` and
> `Section` types per `03 §1` and `04 §5`.

**Accept:** Constants importable; no magic numbers will live anywhere else.

---

### Step 3 — Recommend engine
**Prompt:**
> Implement `src/engine/recommend.ts` exactly per `specs/03_ranking_algorithm.md §2–§5`.
> Pure function `recommend(profile, data): Section`. Exclude `general-*` themes and
> `themeConfidence < THEME_CONF_THRESHOLD`; never use `clusterConfidence` for eligibility
> or scoring. Theme-granularity is the normal path; cluster max-weight fallback only when
> `course.theme` is null/missing (not for `general-*`). `level` null → neutral levelFactor.
> Implement diversity cap, cross-cutting backfill, newcomer block.

**Accept:** For role=`management`, stage=`establishing`, returns 5–8 courses: no mandatory,
no `general-*`, none below theme confidence threshold, no single theme over cap, each with
a resolved weight. Runs against real `public/data/courses.json` without crashing.

---

### Step 4 — Explanations + browse filters
**Prompt:**
> Implement `src/engine/explain.ts` with the exact templates in `03 §6`, choosing by the
> rule that fired. Implement `src/engine/browse.ts` with the four pure filters in `03 §7`
> (languages by parsed language+level, tools by tool theme/name match, policy by selected
> policy themes, mandatory = list minus completed). Then `assembleResults(profile, data)`
> per `04 §5` that composes recommend + browse into the ordered section array, dropping
> empty opt-in sections and hiding mandatory when nothing is outstanding.

**Accept:** Each browse filter returns sensible lists; a fully-opted-in profile yields up
to 5 ordered sections; skipped opt-ins produce no section.

---

### Step 5 — Engine unit tests
**Prompt:**
> Write Vitest tests in `src/engine/engine.test.ts` covering: weight→number mapping,
> level-distance factor (exact/adjacent/far/null), the three exclusion rules
> (mandatory, `themeConfidence`/General exclusion, audience-override mismatch), the theme
> diversity cap, null-theme cluster max-weight fallback, and that explanations match the
> rule fired.
> Use small hand-built fixtures, not the full catalogue.

**Accept:** `npm run test` green; tests fail if any §2/§3 rule is broken.

---

### Step 6 — Questionnaire flow
**Prompt:**
> Build the 7-question flow per `specs/01_product_spec.md §3` and `04_architecture.md §4`:
> `flowReducer.ts` plus `QuestionnaireFlow.tsx` and seven step components. Block 1 (role,
> stage, DG) is required and gates Next; Block 2 (tool, language, policy) each have a
> "Not right now" skip; Q3 stores the `dg_policy_map.map` key (dropdown label); Q6
> pre-fills from `map[dg]`; Q4 reads `tool_list.tools`; Q7 uses `mandatory_list.courses`.
> All inputs are
> tap-based, no free text. Include Back, a 7-step progress indicator, and preserve
> answers on Back.

**Accept:** A user can complete all 7 steps by tapping only; skipping Block 2 questions
works; the assembled `UserProfile` is correct.

---

### Step 7 — Results page + instrumentation
**Prompt:**
> Build `ResultsPage.tsx`, `Section.tsx`, and `CourseCard.tsx` per `01 §4` and
> `04 §6`. Render the ordered sections from `assembleResults`; show the explanation line
> on recommend cards only; truncate descriptions with tap-to-expand; show hours and
> participant count. Add thumbs up/down per card wired to `instrumentation/feedback.ts`
> implementing `logFeedback`/`logResults` per `04 §8` (localStorage buffer + optional
> `VITE_FEEDBACK_URL` POST + a "Download feedback JSON" debug button). Add "Start over".

**Accept:** Completing the questionnaire shows a correct results page; thumbs votes
persist to localStorage with `courseId`, `vote`, `profile`, and `ruleFired`; empty
sections render friendly empty states.

---

## Definition of done (PoC)

- A user completes the questionnaire by tapping only and gets a relevant, explainable
  results page in well under two minutes.
- Recommend mode never shows mandatory, `general-*`, or `themeConfidence < 0.5` courses.
- Runs on today's **draft theme-tagged** catalogue; sharpens when L&D improves tags and
  fills `level` — no code change required.
- Every suggestion is rate-able; feedback is captured for the pilot.
- Engine is pure and unit-tested; all tunables live in `config.ts`.

## What the build does NOT do (and shouldn't, per the strategy)

No free text, no accounts/profiles/history, no learning paths, no competency/skills
layer, no HR integration, no ML. These are post-pilot decisions, not PoC scope.

## Data work that runs in parallel (not blocking this build)

Owned by L&D, feeds the same JSON files: (1) human review of draft theme tags, (2) the
`level` field, (3) audience overrides, (4) extend tool list, (5) populate mandatory
`courses[]`, (6) tune policy-theme mappings in `dg_policy_map`. DG list and draft theme
tags are already in place. The app consumes updates the moment they land in `public/data/`.
