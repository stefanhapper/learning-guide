# Learning & Career Guidance Tool

A proof-of-concept, client-side web app that helps European Commission staff find
relevant training from the 2025 course catalogue via a short questionnaire and
rule-based recommendations.

## Quick start (once the app is scaffolded)

```bash
npm install
npm run dev
npm run test
npm run build
```

## Repository layout

```
├── specs/              # Build specifications (start at specs/00_README.md)
├── public/data/        # Static JSON seed data (catalogue + reference tables)
├── src/                # Application source (created during build — see specs/05_build_plan.md)
└── README.md           # This file
```

## Build instructions

Read **`specs/00_README.md`**, then follow **`specs/05_build_plan.md`** step by step
(eight Cursor prompts, 0–7). Do not skip ahead — each step depends on the previous one.

## Data

Seed data lives in `public/data/`:

| File | Purpose |
|------|---------|
| `courses.json` | 2,052-course catalogue (theme-tagged, draft) |
| `themes.json` | 57 themes with role relevance matrix |
| `roles.json` | 18 role families |
| `career_stages.json` | 4 career stages |
| `clusters.json` | 9 L&D clusters |
| `tool_list.json` | Tool picker for Q4 |
| `dg_policy_map.json` | 55 departments + policy pre-fill map |
| `mandatory_list.json` | Mandatory training checklist (courses TBD) |

L&D updates these JSON files in place; the app picks up changes on reload.
