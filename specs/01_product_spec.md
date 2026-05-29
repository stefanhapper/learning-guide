# 01 — Product Specification

## 1. Goal and shape

A lightweight, self-service tool that helps European Commission staff find relevant
training. The user answers a short multiple-choice questionnaire (no free text) and
receives a personalised set of course suggestions drawn from the existing 2,052-course
catalogue. The whole interaction takes under two minutes and requires **no account, no
login, and no typing**.

## 2. The two-mode architecture (the central design decision)

The tool runs two behaviours behind a single questionnaire. The split is made at the
**theme** level (every theme carries a `branch` tag in the matrix), not the cluster
level, because some clusters contain both kinds of content.

### Recommend mode
Driven by the user's **role + career stage**. Answers "what should I learn to develop?"
Covers genuinely developmental themes (leadership, communication, skill-building parts
of policy/finance, data & AI literacy, wellbeing, career). Uses the relevance matrix +
an arithmetic ranker. **35 of 57 themes** are `Recommend`.

### Browse mode
Driven by a filter the user already has in mind. Answers closed questions
("find me an Italian course at my level", "I need to learn Ares"). These are filtered
lists, **no scoring**. The browse branches and their theme counts:

| Branch tag | Themes | Reached via questionnaire |
|---|---|---|
| `Browse: language` | 4 | "Interested in language learning?" → pick language + level |
| `Browse: tool` | 5 | "Need to learn a specific tool?" → tool picker |
| `Browse: policy` | 9 | "Explore EU policy areas?" → pre-filled from DG |
| `Browse: mandatory` | 3 | Mandatory checklist (Q7) |
| `Browse: newcomer` | 1 | Auto-surfaced for Newcomer career stage |

## 3. The questionnaire — 7 questions, 3 blocks

Ordered so profiling comes before filtering, and the lightest cognitive load comes last.

### Block 1 — Who you are (mandatory; powers everything)
1. **What is your role?** — single select from the **18 role families** (`roles.json`).
2. **How long in your current role?** — single select from the **4 career stages**
   (`career_stages.json`): Newcomer (<1y), Establishing (1–3y), Experienced (3–7y),
   Senior/Specialist (7+y).
3. **Which DG do you work in?** — single select from `dg_policy_map.departments` (55
   departments); stores the **`map` key** (dropdown label, e.g. `"DG AGRI — Agriculture
   and Rural Development"`) in the profile. Used to pre-fill Q6 via `map[dg]`. Plus
   "Other / not listed" (skips pre-fill).

### Block 2 — What you want to focus on (opt-in; each toggles a browse branch)
4. **Need to learn a specific tool?** — yes → tool picker from `tool_list.json` →
   `tools[]` (7 seeded tools).
   *Tools come before languages deliberately: lower commitment, builds momentum.*
5. **Interested in language learning right now?** — yes → pick language + level.
6. **Want to explore EU policy areas?** — pre-filled from DG, adjustable/add more.

Each Block 2 question is **skippable**. Skipping = that browse section does not appear.

### Block 3 — Mandatory training (a checklist, last)
7. **Which mandatory courses have you completed in the last 24 months?** — anything
   ticked is **excluded** from results; anything unticked appears as an outstanding
   obligation on the results page. Source list: `mandatory_list.json`.

## 4. The results page — up to 5 sections

Each section appears **only if relevant**. Order top to bottom:

1. **Recommended for your growth** — the role + level recommendation list (recommend
   mode). Always present (unless the user's role has no relevant themes, which should
   not happen given the cross-cutting floor). Target **5–10 items**, drawn across
   themes for variety, each with a one-line plain-language explanation.
2. **Languages you're learning** — only if Q5 opted in. Filtered by language + level.
3. **Tools you said you need** — only if Q4 opted in. Filtered by chosen tool(s).
4. **Policy areas relevant to your DG** — only if Q6 opted in. Filtered by DG-derived
   policy themes.
5. **Mandatory training to complete** — anything outstanding from Q7.

### Per-course card (every section)
- Course name
- Short description (truncated, expandable)
- Average hours, participant count (from catalogue)
- **Explanation line** (recommend section only) — literally the rule that fired, e.g.
  *"For your role at Establishing level"*, *"Commonly relevant to your role"*,
  *"A foundation worth having"*. See `03_ranking_algorithm.md §6`.
- **Thumbs up / thumbs down** control (instrumentation; see `04_architecture.md §7`).

## 5. Empty / edge states

- A focused user who opts into everything and whose role has few `Recommend` themes
  gets mostly filtered lists — that is correct, not a bug.
- If a browse section has zero matches (e.g. a tool with no tagged courses yet), show a
  friendly empty state, not a blank.
- Newcomer stage always surfaces the `Browse: newcomer` onboarding list in the
  recommend area regardless of Block 2 choices.

## 6. Explicitly out of scope for the PoC

Free-text input of any kind. Accounts, saved profiles, learning history. Ratings beyond
thumbs up/down. Multi-month learning paths/sequencing. A skills/competency layer
(the word "skills" is reserved for that future use — do **not** conflate it with
clusters or themes). HR-system integration to auto-populate the profile.
