# Learning & Career Guidance Tool — Build Spec Package

This folder is a complete, buildable specification for a proof-of-concept learning
recommendation tool for European Commission staff. It is written to be handed
directly to **Cursor** (or any AI coding assistant) to scaffold and build the app.

## What this tool is, in one sentence

A no-login, no-typing web app where a user answers up to **7 multiple-choice
questions** and gets back a results page with a **role-driven developmental
recommendation list** plus **guided browse sections** (languages, tools, policy
areas, mandatory training) — all powered by clean tags and a hand-built
**role × theme relevance matrix**, with **no machine learning**.

## How to use this package with Cursor

1. Open this repo in Cursor. Specs live in `specs/`; seed data in `public/data/`.
2. Start with this file, then read the specs in order. Each is self-contained.
3. Use `05_build_plan.md` as your task list. It contains ready-to-paste Cursor
   prompts, one per build step, in dependency order.
4. `public/data/` already contains real seed data derived from the Commission's
   2025 catalogue and the draft matrix — the app can run against it on day one.

## Reading order

| File | What it covers |
|---|---|
| `00_README.md` | This file — orientation and conventions |
| `01_product_spec.md` | What the tool does: questionnaire, two-mode behaviour, results page |
| `02_data_model.md` | Every data file, its schema, and data status |
| `03_ranking_algorithm.md` | The exact recommend-mode scoring + browse-mode filtering logic |
| `04_architecture.md` | Stack, repo layout, components, state machine, instrumentation |
| `05_build_plan.md` | Phased task list with copy-paste Cursor prompts and acceptance checks |
| `source_strategy.md` | Original strategy document (background context) |

## Source documents this package is derived from

- `source_strategy.md` — the strategy and implementation plan
- `Role_Theme_matrix.xlsx` — the 18-role × 57-theme draft relevance matrix
- `Courses_2025_classified.xlsx` — the 2,052-course catalogue, cluster-tagged

## The one thing to read before writing any code

All **2,052 courses** now carry draft **theme** tags and a **`themeConfidence`**
score (0.20–0.97). Recommend mode joins on theme; courses with weak or missing
matches land in **`general-<cluster>`** sentinels (~31% of the catalogue) and are
**excluded** from recommendations. The engine also keeps a **cluster-granularity
fallback** for `general-*` rows. See `02_data_model.md §5` and `03_ranking_algorithm.md §2–§3`.

**Still null / placeholder today:** `level` on every course (level-distance scoring
is neutral until filled), empty `mandatory_list.json` courses (Q7 hidden until
populated), and a human-review pass on draft theme tags. The app degrades gracefully;
quality improves as L&D drops updated JSON into `public/data/` — no code change required.

## Implementation conventions (day-one)

Before writing `types.ts` or the engine, read **`02_data_model.md`** (file shapes,
`AppData`, `ToolList`, `UserProfile.dg` = map key) and **`04_architecture.md §3`**
(confidence rules, `general-*` exclusion, engine-before-UI build order).

## Non-negotiable product rules (carried from the strategy)

- **Rule-based, transparent, debuggable.** Every recommendation must be explainable
  by the rule that produced it. No black box.
- **Mandatory training never mixes into developmental recommendations.** It lives in
  its own browse branch only.
- **`general-*` themes and `themeConfidence < 0.5` courses are excluded** from
  recommendations rather than surfaced with weak relevance.
- **No free text, no accounts, no login, no learning history** in this PoC.
- **Thumbs up/down instrumentation from day one** on every suggestion.
