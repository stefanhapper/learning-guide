# 02 — Data Model

The tool runs entirely on static JSON: a tagged catalogue plus a few small reference
tables. **No database, no pipeline, no backend** is required for the PoC. All files live
in `public/data/` and are fetched as static assets at `/data/`. The reference tables are the
"brain" of the tool, owned by L&D and maintained by hand.

All `id` fields are **slugs** (lowercase, `&`→`and`, non-alphanumerics→`-`). Slugs are
the join keys between files. Keep them stable.

JSON files may include a `_note` string field for human editors; **ignore it at runtime**.

---

## File shapes (read before `types.ts`)

| File | Top-level shape |
|------|-----------------|
| `clusters.json` | `Cluster[]` — bare array |
| `roles.json` | `Role[]` — bare array |
| `career_stages.json` | `CareerStage[]` — bare array (**not** wrapped) |
| `themes.json` | `Theme[]` — bare array |
| `courses.json` | `Course[]` — bare array |
| `tool_list.json` | `ToolList` — **object** with a `tools` array (**not** a bare array) |
| `mandatory_list.json` | `MandatoryList` — object |
| `dg_policy_map.json` | `DgPolicyMap` — object with `policyThemes`, `departments`, `map` |

Aggregate type for `loadData()`:

```ts
type AppData = {
  clusters: Cluster[];
  roles: Role[];
  careerStages: CareerStage[];
  themes: Theme[];
  courses: Course[];
  toolList: ToolList;
  mandatoryList: MandatoryList;
  dgPolicyMap: DgPolicyMap;
};
```

---

## 1. `clusters.json` — 9 top-level L&D categories
```ts
type Cluster = { id: string; name: string };
// File: Cluster[]  (bare array)
```
The 9: Strategy/Law & Policymaking, Leadership & Management, Human Resources,
IT & Digital Skills, Languages, Finance & Admin, Communication,
Security/Safety & Compliance, EU Policy Areas.

## 2. `roles.json` — the 18 role families (matrix columns)
```ts
type Role = { id: string; label: string };
// File: Role[]  (bare array)
```
Roles: Administrative assistance, Audit, Budget and finance, Communication,
Conferences and logistics, Document management, Economics, Learning & development,
Statistics, Law, Science and Research, Policymaking, IT, International relations,
Security, Translation and interpretation, Management, Human resources.

> Open items for L&D (from the strategy, §9): confirm the "Learning & development"
> role; consider splitting "Management" into team-leader / middle / senior; check the
> breadth of "Administrative assistance". The data model is unaffected by these — they
> only change the contents of `roles.json` and the matrix columns.

## 3. `career_stages.json` — 4 levels (NOT in the matrix)
```ts
type CareerStage = { id: string; label: string; desc: string; order: number };
// File: CareerStage[]  (bare array — do NOT wrap in { stages: [...] })
```
`newcomer`(0), `establishing`(1), `experienced`(2), `senior`(3). The `order` field is
used by the ranker for level-distance maths. **Career stage is applied at scoring time,
never encoded in the matrix.**

## 4. `themes.json` — the ~50 themes WITH the role matrix folded in ⭐
This is the single source of truth for the relevance matrix. 57 theme rows. File: `Theme[]`
(bare array). **`general-<cluster>` ids are never rows here** — see §5.1.
```ts
type Branch =
  | 'Recommend'
  | 'Browse: language'
  | 'Browse: tool'
  | 'Browse: policy'
  | 'Browse: mandatory'
  | 'Browse: newcomer';

type Weight = 'H' | 'M' | 'L'; // blank/not-relevant is simply absent from roleWeights

type Theme = {
  id: string;
  name: string;
  cluster: string;       // -> clusters.json id
  clusterName: string;
  branch: Branch;
  roleWeights: Record<string /*roleId*/, Weight>; // only present roles are relevant
};
```
Read H/M/L as: **H** strongly relevant (prominent), **M** somewhat relevant (secondary,
broadening), **L** mildly relevant (occasional, low weight). Absent = not relevant,
exclude. Cross-cutting themes (Wellbeing, Ethics, D&I, Career & mobility) carry an
**L floor across all roles** so they surface quietly everywhere — confirm/tighten in
the workshop.

## 5. `courses.json` — the 2,052-course catalogue ⭐
```ts
type Course = {
  id: string;                 // catalogue template code, e.g. "002433-GEN"
  name: string;
  description: string;
  cluster: string;            // -> clusters.json id
  clusterName: string;
  clusterConfidence: number;  // 0..1, the upstream cluster-tagging score
  avgHours: number | null;
  participants: number | null;
  participantHours: number | null;

  // --- theme layer (now POPULATED on all rows; see status note below) ---
  theme: string;              // -> themes.json id  (join key for recommend mode)
  themeConfidence: number;    // 0.20..0.97, the theme best-guess score (see §5.1)

  // --- still TODO (null today; the engine degrades gracefully without them) ---
  level: CareerStage['id'] | null;   // newcomer|establishing|experienced|senior
  audienceOverride: string[] | null; // optional [roleId,...] when a course breaks its
                                      // theme's default role profile; null on most
};
```

### 5.1 Status of each tag (read before wiring the engine)
- **`theme` — DONE (draft).** All 2,052 courses are theme-tagged. Tags were produced by a
  keyword best-guess pass (course name + description matched against theme keywords,
  constrained to the themes within each course's cluster). **Not yet human-verified** —
  treat as a strong draft pending the L&D review pass.
- **`themeConfidence` — DONE.** Range **0.20–0.97**. Higher = stronger, more specific
  evidence (a name hit or an anchor term such as SUMMA, GDPR, Ares, EPSO, PM²). A fixed
  **0.20** means the course matched no theme keyword and was placed in a
  **`general-<cluster>` bucket** (e.g. `general-human-resources`). ~31% of courses are
  in a General bucket — mostly generic info-sessions, away-days, and courses mis-clustered
  upstream. **Exclude `general-*` themes and `themeConfidence < 0.5` from recommend mode**
  (see `03_ranking_algorithm.md §2`); they may still appear in browse sections.
- **`level` — TODO.** Null on every course. Auto-extractable from names/descriptions.
- **`audienceOverride` — TODO.** Null on every course; expected on perhaps 200–300.

> Note vs. earlier drafts of this spec: `theme` is no longer null and a new
> `themeConfidence` field has been added. The `general-<cluster>` ids are **not** rows in
> `themes.json` (they are deliberate "no match" sentinels) — the engine must treat any
> `theme` starting with `general-` as "not recommendable", not look it up in the matrix.

### 5.2 Theme resolution vs. cluster fallback (do not conflate)

**`general-*` courses never enter recommend mode.** They are excluded in
`03_ranking_algorithm.md §2.3` (low confidence + not a real theme). They may still
appear in browse sections if a filter matches. **Never look up `general-*` in
`themes.json`.**

For courses that *are* recommend candidates, weight resolution works as follows:

- **Theme-granularity (normal path):** `course.theme` is a real theme id (exists in
  `themes.json`) → join straight to that matrix row. This is the common case (~69% of
  the catalogue after exclusions).
- **Cluster-granularity (fallback only):** `course.theme` is **null or missing**
  (untagged course — none today, but keep the path). Look at all `Recommend` themes in
  `course.cluster` and take `max(roleWeights[role])` (H>M>L). If none → drop.

Do **not** apply the cluster fallback to `general-*` sentinels — they are filtered out
upstream. As L&D upgrades draft tags and fills in `level`, quality climbs with **no code
change**. Do not assume every `theme` value is a matrix row.

When `level` is null the level-distance term is neutralised (treated as
"unknown → no bonus, no penalty"; see `03_ranking_algorithm.md §3`).

### Confidence buckets — which score does what
Two independent scores per course; **do not mix them in the engine**:

| Field | Used for |
|-------|----------|
| **`themeConfidence`** | Recommend **eligibility** (`< 0.5` → exclude) and the **confFactor** tie-break nudge in scoring (`03 §3c`) |
| **`clusterConfidence`** | **Metadata only** in the PoC — upstream cluster-tag quality, useful for L&D review dashboards. **Never** used for eligibility or `confFactor`. |

Distribution today: `themeConfidence` ~911 high (≥0.8), ~466 medium (0.5–0.8), ~675 low
(<0.5), of which ~634 are `general-*` buckets pinned at 0.20. Recommend mode **excludes**
`themeConfidence < 0.5` and any `general-*` theme (see `03_ranking_algorithm.md §2`).
Such courses may still appear in browse sections if they match a filter.

## 6. Reference tables (small, hand-maintained, PLACEHOLDER seeds provided)

### `tool_list.json` — tools offered in the Q4 tool picker
```ts
type Tool = { id: string; name: string; theme: string /* -> themes.json id */ };

type ToolList = {
  tools: Tool[];   // required — the file is NOT a bare Tool[]
  _note?: string;  // optional, ignored at runtime
};
```
Access via `appData.toolList.tools`. Seeded with Sysper, SUMMA, ABAC, Ares, eDomec,
Microsoft 365, GPT@EC. **Confirm/extend in the workshop.**

### `mandatory_list.json` — Q7 checklist source
```ts
type MandatoryList = { mandatoryThemes: string[]; courses: { id: string; name: string }[] };
```
Currently `courses: []` — **must be populated** with the real mandatory course ids
(derivable from the `Browse: mandatory` themes: Cybersecurity & information security,
Data protection (GDPR), Health/safety & first aid). Until populated, Q7 shows an empty
checklist and the mandatory section is hidden.

### `dg_policy_map.json` — DG → policy theme(s) for Q6 pre-fill, plus the Q3 DG list
```ts
type DepartmentType = 'dg' | 'service' | 'agency' | 'interinstitutional';

type Department = {
  acronym: string;          // e.g. "AGRI", "TRADE", "HR"
  name: string;             // full official name
  type: DepartmentType;
  policyThemes: string[];   // -> policyThemes ids; [] for horizontal departments
};

type DgPolicyMap = {
  policyThemes: { id: string; name: string }[]; // the 9 EU Policy Areas themes
  departments: Department[];                     // full structured list (Q3 dropdown source)
  map: Record<string /*dropdown label*/, string[] /*policy theme ids*/>;
};
```
**Now complete (not a seed).** Holds all **55 current Commission departments** (36 DGs,
11 services, 6 executive agencies, 2 interinstitutional), verified against the official
Commission "Departments and executive agencies" page in 2026 — including the Feb-2025
split of DG NEAR into **DG ENEST** and **DG MENA**, and current names (e.g. DG TRADE =
"Trade and Economic Security", DIGIT = "Digital Services").

- **Q3 dropdown** is driven by `departments` (or equivalently `Object.keys(map)`), plus
  an "Other / not listed" option that skips the pre-fill. The `type` field lets you
  group the dropdown (DGs / services / agencies) if desired.
- **`map` keys are the dropdown labels**, formatted `"DG AGRI — Agriculture and Rural
  Development"` (DGs get a `DG ` prefix; services/agencies/interinstitutional do not).
  Values are the policy theme ids used to pre-fill Q6.
- **`UserProfile.dg` stores the chosen map key** (the dropdown label string), **not** the
  acronym alone. Look up pre-fill with `dgPolicyMap.map[profile.dg]`.
- **Horizontal / corporate departments map to `[]`** (18 of them: HR, COMM, DIGIT, DGT,
  SG, Legal Service, OLAF, EPSO, etc.). Their staff get role+stage recommendations; the
  policy browse section only appears if they opt in and pick areas manually.
- **Multi-theme DGs are intentional** (e.g. CLIMA → environment + energy/transport;
  TAXUD → trade & customs + taxation; FISMA → economic policy + single market). The
  theme mapping is a best-guess starting point — **L&D should confirm in the workshop**;
  the department list itself is authoritative.

### Files still "To do" per the strategy (not blocking the build)
Level extraction job, full tool list, full mandatory list, and the human-review pass over
low-confidence tags. (The DG list and policy map are now complete.) The app degrades
gracefully without the remaining items.

---

## 7. Validation the build should run on load (fail loud in dev)
- Every `theme.roleWeights` key exists in `roles.json`.
- Every `course.cluster` exists in `clusters.json`.
- Every `toolList.tools[].theme` and every `mandatoryList.mandatoryThemes[]` id exists in
  `themes.json`.
- Every `dg_policy_map.policyThemes` id exists in `themes.json` (and is a `Browse: policy`
  theme); every theme id used in `departments[].policyThemes` and in `map` values exists
  in `policyThemes`.
- Every key in `map` corresponds to a department in `departments` (labels match).
- Every `course.theme` either exists in `themes.json` **or** starts with `general-`
  followed by a valid cluster id (the "no match" sentinel — not a matrix row).
- No duplicate ids within any file.

A tiny `validateData()` run at startup (dev only) prevents silent mis-joins, which are
the highest-risk failure mode in a tag-driven tool.
