/*
README - Learning & Development Self-Assessment Tool

1) How scoring works
   - Each question option in data.js has a `scores` object.
   - When an answer is selected, all score keys in that option are added into a
     single running `scores` object.
   - Score categories include profile drivers, competence tags, and format/context tags.

2) How profiles are determined
   - Primary profile is chosen from profile driver scores:
     currentRole, futureRole, problemSolving, exploration, specialist.
   - Explorer is used as a fallback when no driver exceeds 2.
   - Deep Specialist can override if specialist >= 4 and a competence tag >= 6.
   - Two modifiers are applied:
       timeConstrained when timeConstrained >= 3
       advanced when advanced >= 4

3) Where to edit questions
   - Edit `QUESTIONS` in data.js.
   - For each option, update `scores` to adjust how answers influence matching.

4) Where to add offers
   - Edit `OFFERS` in data.js.
   - Include title, format, durationMinutes, level, tags, and location.

5) How to adjust scoring weights
   - Update option score values in data.js.
   - Update matching weights in `scoreOffer()` if you want different ranking behaviour.
*/

const INITIAL_STATE = {
  phase: "welcome",
  currentQuestion: 0,
  answers: {},
  accessContext: "inPersonAccess",
};

const appRoot = document.getElementById("app");
let state = cloneInitialState();

function cloneInitialState() {
  return JSON.parse(JSON.stringify(INITIAL_STATE));
}

function createZeroScores() {
  return SCORE_KEYS.reduce((acc, key) => {
    acc[key] = 0;
    return acc;
  }, {});
}

function getQuestionAnswer(questionId) {
  return state.answers[questionId];
}

function setQuestionAnswer(question, optionId) {
  if (question.type === "single") {
    state.answers[question.id] = optionId;
  } else {
    const selected = new Set(getQuestionAnswer(question.id) || []);
    if (selected.has(optionId)) {
      selected.delete(optionId);
    } else if (selected.size < question.maxSelections) {
      selected.add(optionId);
    }
    state.answers[question.id] = Array.from(selected);
  }
}

function isQuestionAnswered(question) {
  const answer = getQuestionAnswer(question.id);
  if (question.type === "single") {
    return typeof answer === "string" && answer.length > 0;
  }
  return Array.isArray(answer) && answer.length > 0;
}

function getSelectedOption(question, optionId) {
  return question.options.find((option) => option.id === optionId);
}

function scoreAnswers(answers) {
  const scores = createZeroScores();
  let accessContext = "inPersonAccess";

  QUESTIONS.forEach((question) => {
    const answer = answers[question.id];
    const selectedIds = Array.isArray(answer) ? answer : answer ? [answer] : [];

    selectedIds.forEach((optionId) => {
      const option = getSelectedOption(question, optionId);
      if (!option) {
        return;
      }
      Object.entries(option.scores || {}).forEach(([key, value]) => {
        scores[key] = (scores[key] || 0) + value;
      });
      if (option.context && option.context.access) {
        accessContext = option.context.access;
      }
    });
  });

  return { scores, accessContext };
}

function getTopCompetenceTags(scores, topN) {
  const competenceTags = [
    "communication",
    "leadership",
    "collaboration",
    "digital",
    "ai",
    "projectManagement",
    "personalEffectiveness",
    "data",
    "policy",
    "finance",
  ];
  return competenceTags
    .map((tag) => ({ tag, score: scores[tag] || 0 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
}

function determinePrimaryProfile(scores) {
  const topCompetence = getTopCompetenceTags(scores, 1)[0];
  if ((scores.specialist || 0) >= 4 && topCompetence && topCompetence.score >= 6) {
    return PROFILES.deepSpecialist;
  }

  const drivers = [
    { key: "currentRole", value: scores.currentRole || 0 },
    { key: "futureRole", value: scores.futureRole || 0 },
    { key: "problemSolving", value: scores.problemSolving || 0 },
    { key: "exploration", value: scores.exploration || 0 },
    { key: "specialist", value: scores.specialist || 0 },
  ].sort((a, b) => b.value - a.value);

  const top = drivers[0];
  const second = drivers[1];
  if (!top || top.value <= 2) {
    return PROFILES.explorer;
  }
  if (top.key === "futureRole") {
    return PROFILES.futureRoleBuilder;
  }
  if (top.key === "problemSolving") {
    const closeSecondCurrentRole = second && second.key === "currentRole" && top.value - second.value <= 1;
    return closeSecondCurrentRole ? PROFILES.currentRoleImprover : PROFILES.practicalProblemSolver;
  }
  if (top.key === "exploration") {
    return PROFILES.explorer;
  }
  if (top.key === "specialist") {
    return PROFILES.deepSpecialist;
  }
  return PROFILES.currentRoleImprover;
}

function determineModifiers(scores) {
  return {
    timeConstrained: (scores.timeConstrained || 0) >= 3,
    advanced: (scores.advanced || 0) >= 4,
  };
}

function rankDirections(scores) {
  return DIRECTIONS.map((direction) => {
    const total = direction.tags.reduce((sum, tag) => sum + (scores[tag] || 0), 0);
    return { ...direction, directionScore: total };
  }).sort((a, b) => b.directionScore - a.directionScore);
}

function offerMatchesLevel(offerLevel, userLevel) {
  if (offerLevel === "all") {
    return true;
  }
  if (offerLevel.includes("_")) {
    return offerLevel.split("_").includes(userLevel);
  }
  return offerLevel === userLevel;
}

function detectConfidenceLevel(scores) {
  const levels = [
    { level: "foundational", value: scores.foundational || 0 },
    { level: "intermediate", value: scores.intermediate || 0 },
    { level: "advanced", value: scores.advanced || 0 },
  ].sort((a, b) => b.value - a.value);
  return levels[0].level;
}

function deriveFormatMatch(offer) {
  if (offer.location === "inPerson") {
    return "inPerson";
  }
  if (offer.tags.includes("socialLearning")) {
    return "socialLearning";
  }
  if (offer.tags.includes("coaching")) {
    return "coaching";
  }
  return "online";
}

function scoreOffer(offer, scores, topTags, modifiers, accessContext) {
  let total = 0;
  const reasons = [];
  const confidenceLevel = detectConfidenceLevel(scores);

  const competenceHits = offer.tags.filter((tag) => topTags.includes(tag)).length;
  if (competenceHits > 0) {
    total += competenceHits * 3;
    reasons.push(`Matches your focus on ${offer.tags.filter((tag) => topTags.includes(tag)).join(" and ")}.`);
  }

  const formatTag = deriveFormatMatch(offer);
  if ((scores[formatTag] || 0) > 0) {
    total += 2;
    reasons.push("Fits your preferred learning format.");
  }

  if (offerMatchesLevel(offer.level, confidenceLevel)) {
    total += 2;
    reasons.push(`Aligns with your ${confidenceLevel} confidence level.`);
  }

  if (modifiers.timeConstrained && offer.durationMinutes <= 90) {
    total += 2;
    reasons.push("Short format works with your available time.");
  }

  if (accessContext === "remote" && offer.location === "inPerson") {
    total -= 2;
    reasons.push("In-person format is less accessible in your context.");
  }

  if (modifiers.advanced && offer.level === "foundational") {
    total -= 2;
    reasons.push("Introductory depth is less aligned with your experience level.");
  }

  return {
    ...offer,
    offerScore: total,
    reason: reasons[0] || "Relevant to your profile and current priorities.",
  };
}

function directionOfferFit(offer, direction) {
  return direction.tags.reduce((count, tag) => count + (offer.tags.includes(tag) ? 1 : 0), 0);
}

function rankOffers(scores, profile, modifiers, directions, accessContext) {
  const topCompetence = getTopCompetenceTags(scores, 3);
  const topTags = profile.id === "explorer" ? topCompetence.filter((tag) => tag.score > 0).map((item) => item.tag) : topCompetence.map((item) => item.tag);
  const scoredOffers = OFFERS.map((offer) => scoreOffer(offer, scores, topTags, modifiers, accessContext)).sort((a, b) => {
    if (b.offerScore !== a.offerScore) {
      return b.offerScore - a.offerScore;
    }
    return a.durationMinutes - b.durationMinutes;
  });

  const selectedByDirection = {};
  const selectedIds = new Set();

  directions.forEach((direction) => {
    selectedByDirection[direction.id] = [];
  });

  if (profile.id === "explorer") {
    const distinctDirections = directions.slice(0, 3);
    distinctDirections.forEach((direction) => {
      const bestMatch = scoredOffers
        .filter((offer) => !selectedIds.has(offer.id))
        .sort((a, b) => directionOfferFit(b, direction) - directionOfferFit(a, direction) || b.offerScore - a.offerScore)[0];
      if (bestMatch) {
        selectedByDirection[direction.id].push(bestMatch);
        selectedIds.add(bestMatch.id);
      }
    });
  }

  const allDirections = directions;
  allDirections.forEach((direction) => {
    const needed = selectedByDirection[direction.id].length === 0 ? 1 : 2;
    const matches = scoredOffers
      .filter((offer) => !selectedIds.has(offer.id))
      .map((offer) => ({ offer, fit: directionOfferFit(offer, direction) }))
      .filter((item) => item.fit > 0)
      .sort((a, b) => b.fit - a.fit || b.offer.offerScore - a.offer.offerScore);

    for (let i = 0; i < matches.length && selectedByDirection[direction.id].length < needed; i += 1) {
      if (selectedIds.size >= 4) {
        break;
      }
      selectedByDirection[direction.id].push(matches[i].offer);
      selectedIds.add(matches[i].offer.id);
    }
  });

  if (selectedIds.size < 4) {
    scoredOffers.forEach((offer) => {
      if (selectedIds.size >= 4 || selectedIds.has(offer.id)) {
        return;
      }
      const bestDirection = allDirections
        .map((direction) => ({ direction, fit: directionOfferFit(offer, direction) }))
        .sort((a, b) => b.fit - a.fit)[0];
      if (bestDirection) {
        selectedByDirection[bestDirection.direction.id].push(offer);
        selectedIds.add(offer.id);
      }
    });
  }

  return selectedByDirection;
}

function getSignalPhrases(scores, modifiers) {
  const competence = getTopCompetenceTags(scores, 2)
    .filter((item) => item.score > 0)
    .map((item) => `Focus on ${formatTagLabel(item.tag)}`);

  const level = detectConfidenceLevel(scores);
  const signals = [...competence, `${capitalize(level)} level`];
  if (modifiers.timeConstrained) {
    signals.push("Limited time available");
  }
  return signals.slice(0, 3);
}

function formatTagLabel(tag) {
  const map = {
    projectManagement: "project coordination",
    personalEffectiveness: "personal effectiveness",
  };
  return map[tag] || tag.replace(/([A-Z])/g, " $1").toLowerCase();
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function renderWelcome() {
  appRoot.innerHTML = `
    <section class="card fade-in">
      <h1>Find your next learning step</h1>
      <p>This self-assessment helps you reflect on your current development needs and suggests learning directions and offers that may fit your goals, role, and available time. It takes around 3 to 4 minutes and gives you a personalised starting point - not a definitive answer.</p>
      <div class="actions">
        <span></span>
        <button id="start-btn">Start</button>
      </div>
    </section>
  `;

  document.getElementById("start-btn").addEventListener("click", () => {
    state.phase = "questions";
    state.currentQuestion = 0;
    render();
  });
}

function renderQuestion(index) {
  const question = QUESTIONS[index];
  const answer = getQuestionAnswer(question.id);
  const step = index + 1;
  const progressPct = Math.round((step / QUESTIONS.length) * 100);
  const answered = isQuestionAnswered(question);
  const helpText = question.type === "multi" ? `Choose up to ${question.maxSelections}.` : "Choose one option.";

  const optionsHtml = question.options
    .map((option) => {
      const selected = question.type === "multi" ? Array.isArray(answer) && answer.includes(option.id) : answer === option.id;
      return `
        <button class="option ${selected ? "selected" : ""}" data-option-id="${option.id}" type="button" aria-pressed="${selected ? "true" : "false"}">
          ${option.label}
        </button>
      `;
    })
    .join("");

  appRoot.innerHTML = `
    <section class="fade-in">
      <div class="progress-wrap">
        <div class="progress-label">${step} of ${QUESTIONS.length}</div>
        <div class="progress-track" aria-hidden="true">
          <div class="progress-fill" style="width: ${progressPct}%"></div>
        </div>
      </div>
      <div class="card">
        <h2>${question.prompt}</h2>
        <div class="options" role="${question.type === "single" ? "radiogroup" : "group"}">
          ${optionsHtml}
        </div>
        <p class="help-text">${helpText}</p>
        <div class="actions">
          <button class="secondary" id="back-btn" type="button" ${index === 0 ? "disabled" : ""}>Back</button>
          <button id="next-btn" type="button" ${answered ? "" : "disabled"}>${index === QUESTIONS.length - 1 ? "See results" : "Next"}</button>
        </div>
      </div>
    </section>
  `;

  appRoot.querySelectorAll(".option").forEach((button) => {
    button.addEventListener("click", () => {
      const optionId = button.getAttribute("data-option-id");
      setQuestionAnswer(question, optionId);
      renderQuestion(index);
    });
  });

  document.getElementById("back-btn").addEventListener("click", () => {
    if (state.currentQuestion > 0) {
      state.currentQuestion -= 1;
      render();
    }
  });

  document.getElementById("next-btn").addEventListener("click", () => {
    if (!isQuestionAnswered(question)) {
      return;
    }
    if (state.currentQuestion < QUESTIONS.length - 1) {
      state.currentQuestion += 1;
      render();
      return;
    }
    state.phase = "results";
    render();
  });
}

function renderResults(profile, modifiers, directions, offersByDirection, scores) {
  const signalPhrases = getSignalPhrases(scores, modifiers);
  const modifierNotes = [];
  if (modifiers.timeConstrained) {
    modifierNotes.push("You've indicated limited time. Your recommendations prioritise shorter, flexible formats.");
  }
  if (modifiers.advanced) {
    modifierNotes.push("We've filtered down introductory content based on your experience level.");
  }

  const directionLabel = profile.id === "explorer" ? "Areas to explore" : "Suggested learning directions and matched offers";

  const directionsHtml = directions
    .map((direction) => {
      const matchedOffers = offersByDirection[direction.id] || [];
      if (matchedOffers.length === 0) {
        return "";
      }
      const whyLine = `This fits because your strongest signals align with ${direction.tags
        .slice(0, 2)
        .map((tag) => formatTagLabel(tag))
        .join(" and ")}.`;
      const offersHtml = matchedOffers
        .slice(0, 2)
        .map(
          (offer) => `
          <article class="offer">
            <h3>${offer.title}</h3>
            <div class="meta">${offer.format} - ${offer.durationText} - ${capitalize(offer.level.replace(/_/g, " to "))}</div>
            <p>${offer.description}</p>
            <p class="relevance">${offer.reason}</p>
          </article>
        `
        )
        .join("");
      return `
        <section class="direction">
          <h3>${direction.title}</h3>
          <p class="muted">${whyLine}</p>
          <div class="offer-list">${offersHtml}</div>
        </section>
      `;
    })
    .join("");

  appRoot.innerHTML = `
    <section class="fade-in">
      <section class="card section">
        <h2>${profile.title}</h2>
        <p>${profile.summary}</p>
        <div class="signals">
          ${signalPhrases.map((signal) => `<span class="signal">${signal}</span>`).join("")}
        </div>
        ${modifierNotes.map((note) => `<p class="modifier-note">${note}</p>`).join("")}
      </section>

      <section class="card section">
        <h2>${directionLabel}</h2>
        ${directionsHtml}
      </section>

      <section class="card section">
        <h2>Suggested next steps</h2>
        <ol class="next-steps">
          ${profile.nextSteps.map((step) => `<li>${step}</li>`).join("")}
        </ol>
      </section>

      <div class="actions">
        <span></span>
        <button id="restart-btn" class="secondary" type="button">Start again</button>
      </div>
    </section>
  `;

  document.getElementById("restart-btn").addEventListener("click", restart);
}

function restart() {
  state = cloneInitialState();
  render();
}

function render() {
  if (state.phase === "welcome") {
    renderWelcome();
    return;
  }
  if (state.phase === "questions") {
    renderQuestion(state.currentQuestion);
    return;
  }

  const { scores, accessContext } = scoreAnswers(state.answers);
  const profile = determinePrimaryProfile(scores);
  const modifiers = determineModifiers(scores);
  const directions = rankDirections(scores).slice(0, 3);
  const offersByDirection = rankOffers(scores, profile, modifiers, directions, accessContext);

  renderResults(profile, modifiers, directions, offersByDirection, scores);
}

render();
