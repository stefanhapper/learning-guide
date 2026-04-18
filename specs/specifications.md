# Learning & Development Self-Assessment Tool — Revised Specification (v2)

> Revised from the original brief. Changes are driven by four principles:
> fewer questions to improve completion rates, a primary + modifier profile
> model to reduce score flatness, a leaner offer dataset for a more credible
> prototype, and a tighter results page structure.

---

## Overview

A single-page, browser-only self-assessment tool for European Commission staff.
No backend, no login, no external dependencies. Plain HTML, CSS, and JavaScript.

The tool helps staff identify suitable learning directions and matched learning
offers based on a short, honest reflection of their current situation.

Estimated completion time: 3 to 4 minutes.

---

## Files

```
index.html
styles.css
app.js       (core logic + README comment block at top)
data.js      (all editable content: questions, profiles, offers, directions)
```

---

## User flow

```
Welcome screen → 8 questions (one per card) → Results screen
```

A restart button is available on the results screen.
No back-navigation is required for the MVP, but should be easy to add.

---

## Welcome screen

**Title:** Find your next learning step

**Body:**
This self-assessment helps you reflect on your current development needs and
suggests learning directions and offers that may fit your goals, role, and
available time. It takes around 3 to 4 minutes and gives you a personalised
starting point — not a definitive answer.

**CTA button:** Start

---

## Questionnaire

### Structure

- 8 questions total
- One question per card / screen
- Progress bar showing current step (e.g. "3 of 8")
- Back and Next navigation
- Answer required before proceeding
- Selected answers visually highlighted

### Questions

---

**Q1 — Development intention** (single choice)
*What best describes what you are looking for right now?*

- I want to grow in my current role
- I want to prepare for a future or different role
- I want to solve a concrete challenge in my work
- I am exploring and not yet sure what I need

> Scoring:
> - "current role" → +3 currentRole
> - "future role" → +3 futureRole
> - "concrete challenge" → +3 problemSolving, +1 currentRole
> - "exploring" → +3 exploration

---

**Q2 — Competence interest** (multi-select, choose up to 3)
*Which areas are most relevant to you right now?*

- Communication
- Leadership
- Collaboration
- Digital skills and tools
- AI and innovation
- Project and coordination skills
- Personal effectiveness
- Data and analysis
- Policy and domain knowledge
- Finance and procedures

> Scoring: each selection adds +3 to its matching competence tag.
> Leadership also adds +1 futureRole.
> AI adds +2 digital.

---

**Q3 — Confidence level** (single choice)
*How would you describe your current level in the areas you selected?*

- I need a solid introduction
- I have some experience and want to build on it
- I already have a strong base and want to go deeper

> Scoring:
> - "introduction" → +3 foundational
> - "build on it" → +2 intermediate
> - "go deeper" → +3 advanced, +2 specialist

---

**Q4 — Time available** (single choice)
*How much time can you realistically dedicate to learning each week?*

- Very little — under 1 hour
- Around 1 to 2 hours
- Around half a day
- I can invest significant time for a defined period

> Scoring:
> - "under 1 hour" → +3 timeConstrained, +2 flexibleLearning
> - "1 to 2 hours" → +1 timeConstrained, +1 flexibleLearning
> - "half a day" → +1 structuredPath
> - "significant time" → +2 structuredPath, +1 advanced

---

**Q5 — Preferred format** (multi-select, choose up to 2)
*What kind of learning works best for you in practice?*

- Short online modules I can do at my own pace
- Live sessions with a trainer or facilitator
- In-person workshops or training
- Peer learning, communities, or discussion groups
- Coaching or structured guided support

> Scoring:
> - "short online" → +3 online, +2 flexibleLearning
> - "live sessions" → +2 online, +1 socialLearning
> - "in-person" → +3 inPerson
> - "peer learning" → +3 socialLearning
> - "coaching" → +3 coaching, +1 structuredPath

---

**Q6 — Role context** (single choice)
*Which best describes your current role?*

- Individual contributor or staff member
- Coordinator or project lead
- Team leader or manager
- Support or assistant role

> Scoring:
> - "coordinator/project lead" → +2 projectManagement, +1 futureRole
> - "team leader/manager" → +3 leadership, +2 futureRole
> - "individual contributor" → +1 currentRole
> - "support/assistant" → +1 currentRole

---

**Q7 — Access context** (single choice)
*Where do you mainly work?*

- Brussels or Luxembourg — I have access to in-person options
- Another location — in-person options are limited
- I am fully remote or mainly need online options

> Scoring:
> - "Brussels/Luxembourg" → +1 inPerson
> - "another location" → +2 online
> - "fully remote" → +3 online, +1 flexibleLearning

> Note: This question acts as a filter on the results screen, not a
> scored dimension. Online and inPerson scores already capture the
> preference signal. Use the access context to deprioritise in-person
> offers when the user is remote.

---

**Q8 — Learning approach** (single choice)
*How do you prefer to receive recommendations?*

- Give me a clear, focused recommendation
- Give me a few options to choose from
- Give me a broader overview to explore

> Scoring:
> - "focused" → +2 structured, −0 (no exploration boost)
> - "a few options" → +1 flexibleLearning
> - "broader overview" → +3 exploration, +2 flexibleLearning

---

## Scoring model

Maintain a single scores object throughout the session.
All scores start at 0.

### Score categories

**Profile drivers** (used to determine primary profile):
- currentRole
- futureRole
- exploration
- problemSolving
- timeConstrained
- advanced / specialist (treated as one signal for profiling)

**Competence tags** (used to rank learning directions and offers):
- communication
- leadership
- collaboration
- digital
- ai
- projectManagement
- personalEffectiveness
- data
- policy
- finance

**Format and context tags** (used to filter and rank offers):
- online
- inPerson
- socialLearning
- coaching
- flexibleLearning
- structuredPath
- foundational
- intermediate
- advanced

---

## Profile model — primary + modifier

Rather than choosing between six competing archetypes, determine:

1. **Primary profile** — based on the highest score in the profile drivers cluster
2. **Time modifier** — applied if timeConstrained score ≥ 3
3. **Depth modifier** — applied if advanced/specialist score ≥ 4

The primary profile determines the framing and tone of the results.
The modifiers adjust which offers are surfaced and how next steps are phrased.

### Primary profiles (5)

---

**1. Current Role Improver**
Trigger: currentRole is highest driver score, or problemSolving is highest
and currentRole is close second.

Title: Growing in your current role
Summary tone: Practical, grounded, focused on immediate effectiveness.
Direction: Build skills that make a direct difference to day-to-day work.
Next steps tone: Start small, apply quickly, build habits.

---

**2. Future Role Builder**
Trigger: futureRole is highest driver score.

Title: Preparing for what comes next
Summary tone: Forward-looking, development-oriented, career aware.
Direction: Develop breadth, leadership readiness, and cross-cutting skills.
Next steps tone: Plan deliberately, seek stretch opportunities, build visibility.

---

**3. Practical Problem-Solver**
Trigger: problemSolving is highest driver score and currentRole is not close.

Title: Solving a specific challenge
Summary tone: Action-oriented, direct, focused on quick results.
Direction: Find targeted learning that addresses a concrete need.
Next steps tone: Identify the specific gap, get a tool or method, apply it.

---

**4. Explorer**
Trigger: exploration is highest driver score, or no driver exceeds 2 points.
(Fallback profile when signal is weak.)

Title: Taking stock and exploring options
Summary tone: Open, supportive, without pressure.
Direction: Discover what resonates before committing to a direction.
Next steps tone: Browse broadly, have a conversation, stay curious.

---

**5. Deep Specialist**
Trigger: advanced/specialist score ≥ 4 AND a clear competence tag
dominates (≥ 6 points) regardless of primary driver.

Title: Going deeper in your area of expertise
Summary tone: Ambitious, intellectually stimulating, peer-level.
Direction: Seek advanced content, expert communities, and stretch challenges.
Next steps tone: Seek out advanced peers, go beyond standard offers.

---

### Modifiers

**Time-constrained modifier** (timeConstrained ≥ 3):
- Prepend a note on the profile card: "You've indicated limited time. Your
  recommendations prioritise shorter, flexible formats."
- Rank offers with duration ≤ 90 minutes higher.
- Deprioritise multi-day programmes unless no better match exists.
- Adjust next steps to reflect realistic commitment.

**Advanced modifier** (advanced ≥ 4):
- Deprioritise introductory offers.
- Favour offers tagged intermediate or advanced.
- Add a note: "We've filtered out introductory content based on your
  experience level."

---

## Learning directions (6)

Each direction maps closely to one or two primary profiles and is scored
against competence tags.

---

**1. Strengthen your communication impact**
Tags: communication, collaboration, personalEffectiveness
Suited for: Current Role Improver, Future Role Builder
All confidence levels.
Description: Develop your ability to write clearly, speak with confidence,
and connect with different audiences.

---

**2. Build leadership and coordination skills**
Tags: leadership, projectManagement, collaboration
Suited for: Future Role Builder, Current Role Improver (coordinator/manager)
Intermediate to advanced confidence preferred.
Description: Grow your ability to lead, coordinate, and bring people together
— whether or not you have a formal management role.

---

**3. Explore digital tools and AI for everyday work**
Tags: digital, ai, personalEffectiveness
Suited for: Explorer, Current Role Improver, Practical Problem-Solver
All confidence levels.
Description: Get familiar with digital tools and find practical ways to use
AI in your daily work, without needing a technical background.

---

**4. Improve personal effectiveness and work habits**
Tags: personalEffectiveness, collaboration, communication
Suited for: Current Role Improver, Practical Problem-Solver
All confidence levels, especially foundational and intermediate.
Description: Manage your time, energy, and priorities more effectively —
especially in a demanding or changing environment.

---

**5. Build data confidence and analytical skills**
Tags: data, digital, policy
Suited for: Deep Specialist, Future Role Builder, Current Role Improver
Intermediate to advanced confidence preferred.
Description: Develop your ability to work with data, interpret evidence,
and make more informed decisions.

---

**6. Navigate complexity and deepen domain knowledge**
Tags: policy, finance, projectManagement, collaboration
Suited for: Deep Specialist, Future Role Builder
Advanced confidence preferred.
Description: Go further in your area of expertise — policy, finance,
institutional processes — and build the judgement that comes with depth.

---

## Learning offers (12)

A manageable mock dataset. Each offer includes enough variety of format,
duration, level, and tags to demonstrate meaningful matching.

---

**O1 — Introduction to AI for everyday work**
Format: Self-paced online module
Duration: 2 hours
Level: Foundational
Tags: ai, digital
Location: Online
Description: A practical starting point for understanding how AI tools
work and where they can help you in your daily tasks.

---

**O2 — AI in practice: from basics to use cases**
Format: Live online session (series of 3)
Duration: 3 × 90 minutes
Level: Intermediate
Tags: ai, digital, collaboration
Location: Online
Description: Goes further than an introduction — explores real use cases,
prompting strategies, and critical use of AI outputs.

---

**O3 — Writing clearly for professional audiences**
Format: Self-paced online module
Duration: 3 hours
Level: Foundational to intermediate
Tags: communication, personalEffectiveness
Location: Online
Description: Practical guidance on structure, plain language, and adapting
your writing to different readers and formats.

---

**O4 — Advanced stakeholder communication**
Format: In-person workshop
Duration: 1 day
Level: Advanced
Tags: communication, leadership, collaboration
Location: In-person
Description: For experienced communicators. Focus on navigating difficult
conversations, building alignment, and influencing without authority.

---

**O5 — Confidence with data in daily work**
Format: Self-paced online module
Duration: 4 hours
Level: Foundational to intermediate
Tags: data, digital, personalEffectiveness
Location: Online
Description: Learn to read, interpret, and use data without a statistics
background. Focused on practical application in institutional work.

---

**O6 — Practical project coordination for non-project managers**
Format: Live online session
Duration: Half day
Level: Intermediate
Tags: projectManagement, collaboration, communication
Location: Online
Description: Concrete tools and approaches for coordinating work across
teams — planning, tracking, and keeping things moving.

---

**O7 — Leading without formal authority**
Format: In-person workshop
Duration: 1 day
Level: Intermediate to advanced
Tags: leadership, collaboration, communication
Location: In-person
Description: For team leads, coordinators, and senior staff who need to
influence and align people without hierarchical authority.

---

**O8 — Time and energy management in demanding environments**
Format: Self-paced online module
Duration: 90 minutes
Level: Foundational
Tags: personalEffectiveness
Location: Online
Description: Short, practical, and immediately applicable. Focus on
prioritisation, managing interruptions, and sustainable work habits.

---

**O9 — Learning circle: working across teams and institutions**
Format: Peer learning group (facilitated, 4 sessions)
Duration: 4 × 1 hour
Level: Intermediate
Tags: collaboration, communication, socialLearning
Location: Online or hybrid
Description: A small-group learning experience for staff who work in
cross-functional or inter-institutional settings.

---

**O10 — Policy knowledge deep dive (series)**
Format: Self-paced modules + live discussion
Duration: 6 hours total
Level: Advanced
Tags: policy, collaboration, data
Location: Online
Description: A structured journey through key policy frameworks, tools
for evidence-based analysis, and institutional processes.

---

**O11 — Coaching conversation starter (3-session package)**
Format: Coaching (guided 1-to-1)
Duration: 3 × 45 minutes
Level: All levels
Tags: personalEffectiveness, leadership, coaching
Location: Online
Description: A short coaching package to help you clarify your direction,
set a development goal, and take the first concrete steps.

---

**O12 — Quick wins: 5 digital tools you should know**
Format: Self-paced micro-learning
Duration: 45 minutes
Level: Foundational
Tags: digital, personalEffectiveness
Location: Online
Description: A fast, focused overview of five tools that can immediately
improve how you manage information, collaborate, and get things done.

---

## Matching and ranking logic

### Step 1 — Determine primary profile and apply modifiers

Use the scoring rules above. If no driver score exceeds 2, assign Explorer.

### Step 2 — Score each learning direction

For each direction, sum the user's scores in its competence tags.
Rank directions by this total. Show top 3.

### Step 3 — Score each learning offer

For each offer, calculate a relevance score:
- +3 for each matching competence tag in the user's top 3 tags
- +2 if the offer's format matches a preferred format tag (online, inPerson,
  socialLearning, coaching)
- +2 if the offer's level matches the user's confidence signal
  (foundational / intermediate / advanced)
- +2 if the user is time-constrained and the offer is ≤ 90 minutes
- −2 if the user is remote and the offer is in-person only
- −2 if the user is advanced and the offer is foundational only

Show top 4 offers. If scores are tied, prefer shorter duration.

### Step 4 — Explorer handling

If primary profile is Explorer:
- Do not narrow to top 3 competence tags
- Instead, include at least one offer from 3 different directions
- Frame results as "areas to explore" rather than "recommended directions"

---

## Results page structure

Three sections. No tabs. Everything visible on scroll.

---

### Section 1 — Profile card

Show:
- Profile title (e.g. "Growing in your current role")
- 2 to 3 sentences synthesising what the answers suggest
- 2 or 3 signal phrases derived from top-scoring tags
  (e.g. "Focus on communication", "Limited time available",
  "Intermediate level")

If a modifier applies, show a short contextual note below the card
(e.g. "We've prioritised shorter formats based on your available time.").

---

### Section 2 — Suggested learning directions and matched offers

Present directions and offers together rather than as two separate sections.

For each top direction (show 3 max):
- Direction title
- One sentence: why it fits this user

Below or alongside each direction, show 1 to 2 matched offers.
Total offers shown: 4 maximum.

For each offer:
- Title
- Format and duration (shown as a simple tag or meta line)
- Level
- One-sentence description
- One-line relevance reason (e.g. "Short format, suits your available time"
  or "Matches your interest in communication and your intermediate level")

---

### Section 3 — Suggested next steps

3 short practical suggestions, tailored to the primary profile and modifiers.

Examples by profile:

**Current Role Improver:**
- Pick one short offer and try it this month
- Identify the one habit or skill that would have the biggest impact on
  your week
- Share what you are working on with your manager to align expectations

**Future Role Builder:**
- Choose one competence to develop intentionally over the next 3 months
- Look for one opportunity to take on a stretch task or coordination role
- Consider a conversation with a mentor or someone in a role you are
  interested in

**Practical Problem-Solver:**
- Identify the specific gap or friction in your current work
- Start with the most targeted offer on your list — apply it within a week
- Reflect after 2 weeks on whether it helped

**Explorer:**
- Browse two or three directions without committing yet
- Have a short conversation with your manager or a colleague about what
  you are noticing
- Return to this tool in a few weeks — your priorities may become clearer

**Deep Specialist:**
- Look beyond standard training catalogues — seek expert communities and
  advanced content
- Consider a coaching conversation to define a longer development arc
- Explore whether there are projects or assignments that stretch your
  expertise further

---

### Restart

A single "Start again" button at the bottom of the results page.
Clears all scores and returns to the welcome screen.

---

## Technical architecture

```javascript
// data.js
const QUESTIONS = [ ... ]       // 8 question objects
const PROFILES = { ... }        // 5 profile objects
const DIRECTIONS = [ ... ]      // 6 direction objects
const OFFERS = [ ... ]          // 12 offer objects

// app.js
let state = {
  currentQuestion: 0,
  answers: {},
  scores: {}
}

function scoreAnswers(answers) { ... }
function determinePrimaryProfile(scores) { ... }
function determineModifiers(scores) { ... }
function rankDirections(scores) { ... }
function rankOffers(scores, profile, modifiers) { ... }
function renderWelcome() { ... }
function renderQuestion(index) { ... }
function renderResults(profile, modifiers, directions, offers) { ... }
function restart() { ... }
```

The README comment block at the top of app.js should explain:
1. How scoring works
2. How profiles are determined
3. Where to edit questions (data.js, QUESTIONS array)
4. Where to add offers (data.js, OFFERS array)
5. How to adjust scoring weights (app.js, scoreAnswers function)

---

## Design

### Palette

- Background: off-white (#F8F7F4 or similar)
- Card background: white
- Primary accent: a calm institutional blue (e.g. #1A56A0 or similar)
- Secondary text: medium grey
- Border: light grey
- Highlight (selected answer): light blue tint with a solid left border or
  filled background

Avoid strong colours, gradients, decorative illustration, or playful icons.

### Layout

- Max content width: 680px, centred
- Cards with generous padding (24–32px)
- Clear typographic hierarchy (no more than 3 font sizes in use)
- Progress bar: thin, above the question card, fills left to right

### Interactions

- Selected answer: clear visual highlight (background fill + border change)
- Next button: disabled until an answer is selected
- Transitions: subtle fade or slide between questions (optional, should be
  lightweight and use prefers-reduced-motion)
- Results page: sections separated by clear whitespace, not dividers or
  heavy lines

### Accessibility

- Sufficient contrast on all text (WCAG AA minimum)
- Focus states on all interactive elements
- Keyboard navigation support
- No colour as the only means of conveying information

---

## Tone guidelines

All interface copy should be:
- Direct and clear
- Supportive without being soft
- Practical, not motivational
- Non-judgmental — this is a reflection tool, not a test

Avoid:
- Corporate jargon ("leverage", "upskill", "synergy")
- HR clichés ("your learning journey", "unlock your potential")
- Academic or bureaucratic phrasing

---

## Not in scope for this prototype

- Login or authentication
- Data persistence or history
- PDF or email export
- Admin interface or offer management
- Analytics or tracking
- AI or chat features
- Multi-language support

---

## Extension points (for future iterations)

These are not built now but should be easy to add given the architecture:

- An expandable "Why these recommendations?" section on the results page
- A short answer summary before the results card
- A simple print/save view of results
- A manager view showing team-level patterns (would require backend)
- Integration with an actual offer catalogue (replace mock data in data.js)
