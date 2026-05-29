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

1. Drop the whole repo (these `specs/` files **and** the `data/` files) into a new
   project folder and open it in Cursor.
2. Start with this file, then read the specs in order. Each is self-contained.
3. Use `05_build_plan.md` as your task list. It contains ready-to-paste Cursor
   prompts, one per build step, in dependency order.
4. The `data/` folder already contains real seed data derived from the Commission's
   2025 catalogue and the draft matrix — the app can run against it on day one.

## Reading order

| File | What it covers |
|---|---|
| `00_README.md` | This file — orientation and conventions |
| `01_product_spec.md` | What the tool does: questionnaire, two-mode behaviour, results page |
| `02_data_model.md` | Every data file, its schema, and the **critical data gap** to plan around |
| `03_ranking_algorithm.md` | The exact recommend-mode scoring + browse-mode filtering logic |
| `04_architecture.md` | Stack, repo layout, components, state machine, instrumentation |
| `05_build_plan.md` | Phased task list with copy-paste Cursor prompts and acceptance checks |

## Source documents this package is derived from

- `Learning_Guidance_Tool_Strategy.md` — the strategy and implementation plan
- `Role_Theme_matrix.xlsx` — the 18-role × 57-theme draft relevance matrix
- `Courses_2025_classified.xlsx` — the 2,052-course catalogue, cluster-tagged

## The one thing to read before writing any code

The strategy assumes courses are tagged at **theme** level. **They are not yet** —
the catalogue is currently tagged only at **cluster** level (9 categories). The
recommend engine's join key is the *theme*, so the tool ships in a clearly-defined
**degraded (cluster-granularity) mode** until theme tags exist, and upgrades
automatically once they do. This is spelled out in `02_data_model.md §4` and the
engine handles both. Build for the target model; degrade gracefully to today's data.

## Non-negotiable product rules (carried from the strategy)

- **Rule-based, transparent, debuggable.** Every recommendation must be explainable
  by the rule that produced it. No black box.
- **Mandatory training never mixes into developmental recommendations.** It lives in
  its own browse branch only.
- **"General — [cluster]" / low-confidence courses are excluded** from
  recommendations rather than surfaced with weak relevance.
- **No free text, no accounts, no login, no learning history** in this PoC.
- **Thumbs up/down instrumentation from day one** on every suggestion.
