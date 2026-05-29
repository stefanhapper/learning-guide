# 03 — Ranking & Filtering Algorithm

This is the engine. It is **simple arithmetic over the matrix** — deliberately
transparent so every result is explainable. Two parts: recommend-mode scoring and
browse-mode filtering. Implement as pure functions (no side effects, easy to unit-test).

---

## 1. Inputs

```ts
type UserProfile = {
  role: string;            // roles.json id
  stage: string;           // career_stages.json id
  dg?: string;             // dg_policy_map.map key (Q3 dropdown label), NOT acronym alone
  wantsTool?: string[];    // tool_list.tools[].id values (Q4)
  wantsLanguage?: { language: string; level: string } | null; // (Q5)
  wantsPolicy?: string[];  // policy theme ids, defaulted from map[dg], adjustable (Q6)
  completedMandatory: string[]; // course ids ticked in Q7
};
```

Data inputs: `AppData` (see `02_data_model.md` — file shapes). Browse mode reads
`toolList.tools`, `mandatoryList`, and `dgPolicyMap.map` in addition to the catalogue.

---

## 2. Recommend mode — eligibility (what is even a candidate)

A course is a recommend candidate **only if all** of these hold:

1. Its cluster is **not** `Languages`, `EU Policy Areas` (those are browse-only), and it
   is not in a `Browse: *` theme. (Judge by the resolved theme; if the theme is a
   `general-*` sentinel, judge by cluster and skip Languages / EU Policy Areas.)
2. It is **not** in the user's `completedMandatory` list, and it is not a
   `Browse: mandatory` course. **Mandatory training never enters recommend mode.**
3. It is **not low-confidence or "General"**: exclude `themeConfidence < 0.5`, and
   exclude any course whose `theme` starts with `general-` (the "no match" sentinel,
   pinned at 0.20). Both flag a course for human review — do not surface with weak
   relevance. **`clusterConfidence` is never used for eligibility** (metadata only; see
   `02_data_model.md`).
4. The user's role has a non-absent weight for at least one matching `Recommend` theme
   (see §3 for how a course maps to themes).

> The threshold (`themeConfidence >= 0.5`) is a tunable constant — put it in one
> `config.ts` so the workshop/pilot can adjust it without hunting through code.

---

## 3. Recommend mode — scoring a candidate

For a candidate course `c` and user `{role, stage}`:

### 3a. Resolve the course's theme weight for this role
Only courses that passed §2 reach here. `general-*` sentinels are already excluded — do
not look them up in `themes.json`.

- **If `c.theme` is a real theme id** (exists in `themes.json`): `weight =
  themes[c.theme].roleWeights[role]` (may be absent → score 0, drop).
- **If `c.theme` is null or missing (fallback for untagged courses):** look at all
  `Recommend` themes in `c.cluster`; take `weight = max(roleWeights[role])` (H>M>L). If
  none present → drop. No untagged courses exist today; keep this path for future data.
- **Audience override:** if `c.audienceOverride` is a non-null array and does **not**
  include `role`, drop the course (the override says this course is for other roles).
  If it includes `role`, treat weight as **H** (the override is an explicit "yes, this
  role").

Map letters to numbers: `H=3, M=2, L=1`.

### 3b. Level distance factor
Compare `c.level` to the user's `stage` using `career_stages.order` (0..3):
```
d = |order(c.level) - order(stage)|
levelFactor = c.level == null ? 1.0   // unknown level: neutral
            : d == 0          ? 2.0   // exact stage match
            : d == 1          ? 1.0   // adjacent stage
            :                   0.25  // far off
```

### 3c. Confidence nudge (tiny, tie-breaker only)
```
confFactor = 0.9 + 0.2 * themeConfidence   // ranges ~0.9..1.1
```
Use `themeConfidence` (how sure we are of the theme tag), not `clusterConfidence`. It is
deliberately a weak factor: a slightly-better-tagged course edges ahead of an equal-
relevance one, but confidence never overrides relevance or level fit.

### 3d. Final score
```
score(c) = relevanceWeight * levelFactor * confFactor
```
This produces the strategy's intended ordering:
- High theme × exact level → top picks
- High theme × adjacent level → secondary
- Medium theme × exact level → broadening
- Low theme × any level → quiet background, only fills leftover slots

---

## 4. Recommend mode — selection & diversity

1. Score all candidates; drop score 0.
2. Sort descending by score, then by `participants` desc as a stable tiebreak.
3. **Diversity pass (round-robin across themes):** group by resolved theme (or cluster
   for any fallback-resolved course). Take items in score order but **cap at 2 per
   theme** on the first pass; if fewer than the target count (default **8**, configurable
   5–10) are filled, relax the cap and continue. This stops one theme from stacking the
   whole list.
4. Truncate to the target count.

Edge case: if the role is sparse, the list may legitimately be short. Backfill from
`L`-weight cross-cutting themes (wellbeing/ethics/D&I/career) before showing fewer than
~5 — these exist precisely for this "quiet floor".

---

## 5. Newcomer onboarding

If `stage == 'newcomer'`, additionally surface the single `Browse: newcomer` theme's
courses as a small curated block (max 5, by participants desc) at the top of the
recommend area, labelled "Start here — onboarding". This is a fixed list, not scored.

---

## 6. Explanations (the rule that fired, verbatim)

Every recommend card shows a one-line, honest reason derived from what produced it.
No prose generation — pick the template that matches:

```
weight H + levelFactor 2.0  -> "For your role at {stageLabel} level"
weight H + levelFactor 1.0  -> "Strongly relevant to your role"
weight H + level null/0.25  -> "Strongly relevant to your role"
weight M (any level)        -> "Commonly relevant to your role — broadens your range"
weight L (any level)        -> "A foundation worth having"
audienceOverride hit        -> "Recommended for {roleLabel} specifically"
newcomer block              -> "Recommended for your first months"
```

The explanation **is** the rule. That is the whole point of a rule-based system — no
black box to defend.

---

## 7. Browse mode — pure filtering, no scoring

### Languages (Q5)
From courses in `Browse: language` themes (or, as a fallback, cluster `Languages`),
filter by chosen `language` and `level`. Language and level are parsed from the course
name/description (e.g. "Dutch: Level 1", "French B2"). For the PoC, a lightweight
parser over the name is acceptable; expose matched language/level on the card.

### Tools (Q4)
For each chosen tool id, resolve the row in `toolList.tools` and show courses in that
tool's `theme` (degraded: courses in the tool theme's cluster whose name/description
mentions the tool name). Group results under each tool.

### Policy areas (Q6)
Default `wantsPolicy` to `dgPolicyMap.map[profile.dg]` (where `profile.dg` is the Q3
dropdown label / map key); let the user adjust/add. Show
courses in the selected `Browse: policy` themes (degraded: `EU Policy Areas` cluster,
optionally name-matched to the policy theme keywords).

### Mandatory (Q7)
Show every course in `mandatoryList.courses` **except** those in `completedMandatory`.
No scoring; this is a compliance checklist.

---

## 8. Determinism & testability

- The engine is a **pure function** `recommend(profile, data) -> Section[]`. Same input,
  same output. No randomness in selection (the diversity pass is deterministic).
- Ship unit tests for: weight mapping, level distance, the exclusion rules
  (themeConfidence threshold, `general-*` exclusion, audience-override mismatch), the
  diversity cap, and fallback max-weight resolution. See `05_build_plan.md` Step 5.
- Put every tunable constant (`THEME_CONF_THRESHOLD=0.5`, `TARGET_COUNT=8`,
  `THEME_CAP=2`, the level-factor table, the weight numbers) in a single `config.ts`. The
  pilot will tune these from thumbs-up/down data; they must not be scattered.
