# Learning & Career Guidance Tool — Strategy and Implementation Plan

*Draft v1 — based on the 2025 course catalogue (2,052 courses)*

---

## 1. Executive summary

The aim is a lightweight, self-service tool that helps European Commission staff find relevant training. A user answers a short multiple-choice questionnaire — no free text — and receives a personalised set of course suggestions drawn from the existing catalogue.

The core insight that shapes the whole design is that the catalogue is not one thing. Some courses build skills and genuinely benefit from *recommendation* ("given who you are, here's what would help you grow"). Others — languages, IT tools, policy-area knowledge, mandatory training — are not really recommendable; the user already knows what they want and simply needs to *find and filter* it. The tool therefore runs in two modes behind a single questionnaire: a role-driven recommender for developmental content, and guided browse branches for the rest.

This is deliberately a rule-based system, not machine learning. Recommendations come from clean tags on each course plus a hand-built relevance matrix. That makes the tool transparent, debuggable, cheap to maintain, and quick to build — the right profile for a proof of concept.

---

## 2. How the tool works for the user

The user opens the tool, answers up to seven questions, and lands on a results page with several clearly labelled sections. The whole interaction takes under two minutes and requires no account, no login, and no typing.

The questionnaire establishes two things: who the user is (role, career stage, DG) and which parts of the catalogue they want help navigating (languages, tools, policy areas, mandatory training). The results page then shows a developmental recommendation list plus whichever browse sections the user opted into. A focused user with clear goals gets mostly filtered lists; an exploratory user gets mostly recommendations. The same questionnaire serves both.

---

## 3. The two-mode architecture

This is the central design decision and the reason the tool will feel sharp rather than noisy.

**Recommend mode** is driven by the user's role and career stage. It answers the open question "what should I learn to develop?" It covers the genuinely developmental themes — leadership, communication, the skill-building parts of policy and finance, data and AI literacy, wellbeing and career topics. A relevance matrix maps each role to the themes that matter for it, and the career stage refines which level of course to surface.

**Browse mode** is driven by a filter the user already has in mind. It answers closed questions like "find me an Italian course at my level" or "I need to learn Ares". It covers content that is not role-driven and where recommendation would be the wrong interaction:

- *Languages* — the filter is which language and what level, not the user's role.
- *IT and EC-specific tools* — the filter is which tool (Sysper, SUMMA, Ares, M365, GPT@EC).
- *EU policy areas* — the filter is the policy domain, pre-filled from the user's DG.
- *Mandatory training* — the question is what the user has already completed, so the tool can show only what remains.
- *Newcomer onboarding* — surfaced as a curated list for users in their first year.

The split is made at the *theme* level, not the cluster level, because some clusters contain both kinds of content. Finance & Admin is the clearest example: "Audit & internal control" is developmental (recommend), while "Budget & financial circuits" is largely tool training on SUMMA and ABAC (browse). The theme classification already separates these cleanly.

---

## 4. The questionnaire

Seven questions, in three blocks, ordered so that profiling comes before filtering and the lightest cognitive load comes last.

**Block 1 — Who you are** (mandatory; powers everything downstream)

1. What is your role? — the 18 role families
2. How long have you been in your current role? — Newcomer (under 1 year), Establishing (1–3 years), Experienced (3–7 years), Senior/Specialist (7+ years)
3. Which DG do you work in? — used to pre-fill the policy-area branch and to refine role recommendations

**Block 2 — What you want to focus on** (opt-in; each switches a browse branch on or off)

4. Do you need to learn a specific tool? — if yes, a tool picker appears
5. Are you interested in language learning right now? — if yes, pick language and level
6. Do you want to explore EU policy areas? — pre-filled from the user's DG, with the option to adjust or add

Tools come before languages deliberately: practical capabilities feel lower-commitment than language study, which builds momentum through the questionnaire. Each Block 2 question is skippable for users who just want general recommendations.

**Block 3 — Mandatory training** (a checklist, placed last)

7. Which of these mandatory courses have you completed in the last 24 months? — anything ticked is excluded from results; anything left unticked appears as an obligation on the results page

**The results page** then shows up to five sections, each present only if relevant:

- *Recommended for your growth* — the role + level recommendation list
- *Languages you're learning* — only if the user opted in
- *Tools you said you need* — only if the user opted in
- *Policy areas relevant to your DG* — only if the user opted in
- *Mandatory training to complete* — anything outstanding from question 7

---

## 5. The data foundation

The tool runs entirely on a well-tagged version of the catalogue plus a few small reference tables. No tagging, no tool.

**Per-course fields**

The catalogue already carries the original six fields (template, average hours, participants, participant hours, course name, course description). On top of these the tool needs:

- *Cluster* — the 9 top-level L&D categories. Done.
- *Theme* — the ~50 sub-categories within clusters. Done.
- *Level* — Newcomer / Establishing / Experienced / Senior-Specialist. To do.
- *Audience override* — optional; filled in only when a course breaks its theme's default role profile (for example, "Financial basics for non-financial staff" sitting inside an otherwise specialist theme). Expected on perhaps 200–300 courses, blank on the rest.

Note that we decided *not* to tag every course with its applicable roles. The role relevance is carried once, at theme level, in the matrix — with the per-course override handling the exceptions. This cut the tagging effort by roughly two thirds without materially affecting quality.

**Reference tables (small, hand-maintained)**

- *Role list* — the 18 roles, as the columns of the matrix.
- *Theme list* — the ~50 themes, as the rows of the matrix, grouped by cluster.
- *Role × theme matrix* — the relevance map (High / Medium / Low / not relevant), plus the branch tag that says how each theme is reached. Draft done.
- *DG → policy area map* — which EU policy themes to pre-fill for each DG (DG ENV → environment and climate; DG TRADE → trade and customs; and so on). To do.
- *Tool list* — the named tools offered in the tool branch. To do.
- *Mandatory training list* — the courses shown in the question 7 checklist. To do.

These reference tables are the "brain" of the tool. They are small enough to maintain by hand and are owned by L&D, not by a data pipeline.

---

## 6. The recommendation logic

For the recommend-mode section, the engine is simple arithmetic over the matrix, filtered to themes tagged "Recommend".

A user arrives with a role and a career stage. The matrix gives, for that role, the set of relevant themes with H/M/L weights. The career stage then determines which level of course within those themes to favour. A workable scoring sketch:

- High-relevance theme, level matches the user's stage → top picks
- High-relevance theme, adjacent level → secondary picks
- Medium-relevance theme, level matches → broadening picks
- Low-relevance theme, any level → quiet background relevance, surfaces only if higher-priority slots are unfilled

The system then returns the top 5–10, ensures variety by drawing across themes rather than stacking one, and writes a short, honest explanation under each ("for your role at Establishing level", "commonly relevant to your role", "a foundation worth having"). No black box; the explanation is literally the rule that fired.

The browse-mode sections need no scoring at all — they are filtered lists. Languages filter by chosen language and level; tools filter by chosen tool; policy areas filter by DG-derived domains; mandatory shows the outstanding checklist.

Crucially, career stage is not encoded in the matrix. The matrix carries the role dimension only; the stage dimension is applied at scoring time. This keeps the matrix readable and avoids an explosion of role × stage rows.

---

## 7. Current status

What exists today, all built from the 2025 catalogue:

| Asset | Status | Notes |
|---|---|---|
| Cluster classification (9 categories) | Done | All 2,052 courses tagged, with a confidence score each |
| Theme classification (~50 themes) | Done | All courses tagged within their cluster, with a confidence score |
| Role × theme matrix (18 roles) | Draft | First-pass H/M/L ratings plus branch tags; needs L&D validation |
| Level tagging | Not started | Auto-extractable from names and descriptions |
| DG → policy map | Not started | Hand-built reference table |
| Tool list | Not started | Derivable from the IT and tool-training themes |
| Mandatory training list | Not started | Derivable from the Security/Compliance and HR ethics themes |
| The tool itself | Not started | Questionnaire + ranker + results page |

**Confidence on the classifications.** For clusters, roughly 44% of courses are high-confidence, 33% medium, 23% low. For themes, roughly 47% high, 17% medium, 36% low. The low-confidence cases cluster in a few places — generic info sessions, away days, and courses that were mis-clustered upstream and consequently land in a "General — [cluster]" theme. These are the priority for a human review pass before launch, because a wrong tag systematically mis-ranks a course.

---

## 8. Implementation plan

Four phases. The ordering matters: each phase produces what the next one needs.

**Phase 1 — Lock the vocabularies and the matrix.** Run a focused workshop with L&D to confirm the role list, the theme list, and the relevance ratings in the draft matrix. This is judgement work, not data work, and it is the foundation everything rests on. Resolve the open questions in section 9 here. Output: a signed-off matrix and final reference lists.

**Phase 2 — Complete the data.** Extend the catalogue tagging: add the level field (mostly automated extraction from descriptions, with a sample reviewed by hand), build the DG → policy map, finalise the tool list and the mandatory training list, and run the human-review pass over the low-confidence cluster and theme assignments. Add audience overrides for the handful of courses that need them. Output: a clean master catalogue ready for the tool.

**Phase 3 — Build the prototype.** A simple front end with the seven-question questionnaire, the arithmetic ranker for recommend mode, the filtered lists for browse mode, and the five-section results page. No machine learning, no infrastructure beyond the catalogue and reference tables. Instrument it from day one with a thumbs-up / thumbs-down on each suggestion. Output: a working tool for a pilot group.

**Phase 4 — Pilot and learn.** Put it in front of a small, mixed group (a few roles, a range of tenures). Watch what they click, what they rate down, and which sections they ignore. Use the feedback to tune the matrix weights and fix bad tags. Decide from real evidence whether the next investment is broader rollout, free-text search, saved profiles, or learning paths. Output: a validated decision on whether and how to scale.

---

## 9. Open decisions for the L&D workshop

A handful of judgement calls that should be settled before building, not after:

The role labelled "Learning & development" was inferred from the catalogue entry "Learning package with courses and learning materials" and read as L&D practitioners. This needs confirming — if it meant something else, that matrix column must be reworked.

"Management" is currently a single role. It is worth considering a split into team leader, middle manager, and senior manager, because relevance to themes like senior management programmes differs sharply across them. The career-stage dropdown partly compensates, but not fully.

"Administrative assistance" is a broad role spanning DG-level and unit-level assistants; some borderline ratings (procurement, for instance) should be checked against how the role actually operates.

The AI and digital-literacy themes are rated optimistically, reflecting where the organisation is heading rather than where the 2024 catalogue sat. Confirm whether the matrix should describe the catalogue as-is or as-intended.

The treatment of cross-cutting themes (wellbeing, ethics, diversity, career) — currently given a low-relevance floor across all roles so they surface quietly everywhere — should be confirmed or made stricter.

---

## 10. Risks and trade-offs

A few things to go in with eyes open about.

*Tag quality is the ceiling.* Because there is no semantic safety net (no free text, no embeddings), recommendation quality is bounded entirely by how good the tags and matrix are. Bad tags produce bad recommendations with nothing to catch them. This is why Phases 1 and 2 carry most of the project's weight, and why the human-review pass is not optional.

*Limited personalisation by design.* With role and stage as the only profiling inputs, every Policy Officer at "Establishing" level sees the same recommendations regardless of their actual interests or DG. That is a deliberate simplification for the proof of concept, not a defect. The design extends cleanly — a theme-interest question or free-text search can be added later without rebuilding anything.

*Maintenance is ongoing.* The catalogue goes stale, the controlled vocabularies evolve, and the matrix needs occasional revisiting. Someone in L&D must own this. It is light work, but it is not zero.

*Mandatory training must stay separated.* If compliance courses ever leak into the developmental list, they will dominate every newcomer's results and make the tool feel broken. The browse-mandatory branch exists precisely to prevent this.

*The "General" buckets.* Courses that did not match any specific theme sit in "General — [cluster]" and do not slot neatly into the matrix logic. These should be flagged for review or excluded from recommendations rather than surfaced with weak relevance.

---

## 11. Explicitly out of scope for the proof of concept

To keep the first version honest and shippable, the following are deliberately deferred. Each is a natural extension once the core idea is validated, and none is needed to test whether the questionnaire-to-recommendation approach helps people.

Free-text input of any kind. Personal accounts, saved profiles, or learning history. Course ratings beyond a simple thumbs up/down. Multi-month learning paths and sequencing. A skills layer mapping courses to a competency framework (the word "skills" is reserved for this future use and should not be conflated with clusters or themes). Integration with HR systems to auto-populate the user's profile.

---

## 12. Recommended next steps

1. Hold the L&D workshop to lock the role list, theme list, and matrix (Phase 1). Bring the draft matrix and reference lists as the starting point.
2. In parallel, draft the level-tagging job and the three outstanding reference tables (DG map, tool list, mandatory list) so they are ready for sign-off at the workshop.
3. Schedule the human-review pass over the low-confidence classifications.
4. Once the matrix is signed off, write the one-page ranker specification and brief whoever builds the prototype.

The single highest-leverage action right now is the workshop. The data work is largely mechanical and well understood; it is the human judgement encoded in the matrix and vocabularies that determines whether the tool feels intelligent or arbitrary.
