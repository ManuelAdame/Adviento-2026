function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

function isValidRange(range) {
  return Array.isArray(range)
    && range.length === 2
    && range.every((value) => Number.isFinite(value) && value >= 0 && value <= 100)
    && range[0] <= range[1];
}

function validateGame(game) {
  if (!Array.isArray(game.rounds) || game.rounds.length !== 5) {
    throw new Error("Wavelength necesita exactamente cinco rondas.");
  }

  for (const [index, round] of game.rounds.entries()) {
    if (
      !round
      || typeof round.category !== "string"
      || typeof round.leftLabel !== "string"
      || typeof round.rightLabel !== "string"
      || typeof round.answer !== "string"
      || !round.scoringRanges
      || !isValidRange(round.scoringRanges["5"])
      || !isValidRange(round.scoringRanges["3"])
      || !isValidRange(round.scoringRanges["1"])
    ) {
      throw new Error(`La configuración de la ronda ${index + 1} de Wavelength no es válida.`);
    }

    const [fiveLow, fiveHigh] = round.scoringRanges["5"];
    const [threeLow, threeHigh] = round.scoringRanges["3"];
    const [oneLow, oneHigh] = round.scoringRanges["1"];
    if (oneLow > threeLow || threeLow > fiveLow || fiveLow > fiveHigh
      || fiveHigh > threeHigh || threeHigh > oneHigh) {
      throw new Error(`Los intervalos de puntuación de la ronda ${index + 1} deben estar anidados.`);
    }
  }
}

function getPoints(position, ranges) {
  for (const points of [5, 3, 1]) {
    const [minimum, maximum] = ranges[String(points)];
    if (position >= minimum && position <= maximum) {
      return points;
    }
  }
  return 0;
}

export async function mountGame(container, game) {
  validateGame(game);
  const rounds = game.rounds.map((round) => ({
    ...round,
    category: round.category.trim(),
    leftLabel: round.leftLabel.trim(),
    rightLabel: round.rightLabel.trim(),
    answer: round.answer.trim(),
    scoringRanges: round.scoringRanges,
    position: 50,
    points: null,
  }));
  const isConfigured = rounds.every((round) => (
    round.category && round.leftLabel && round.rightLabel && round.answer
  ));

  let currentRound = 0;
  let totalPoints = 0;
  let palitos = 0;

  const shell = createElement("section", "wavelength-game");
  const header = createElement("header", "wavelength-header");
  const title = createElement("h3", "wavelength-title", game.title);
  const description = createElement("p", "wavelength-description", game.description);
  const progress = createElement("p", "wavelength-progress");
  const palitoControl = createElement("div", "wavelength-palito-control");
  const palitoCount = createElement("span", "wavelength-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "wavelength-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);
  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "wavelength-setup",
    "Completa la categoría, los extremos y la respuesta de las cinco rondas en public/content/days/day-13.json. Ajusta scoringRanges en una escala de 0 a 100: el intervalo de 1 punto es la zona válida exterior, dentro va el de 3 y en el centro el de 5.",
  );
  setupMessage.hidden = isConfigured;

  const roundPanel = createElement("section", "wavelength-round");
  const category = createElement("p", "wavelength-category");
  const answer = createElement("h4", "wavelength-answer");
  const scale = createElement("div", "wavelength-scale");
  const leftLabel = createElement("span", "wavelength-endpoint");
  const track = createElement("div", "wavelength-track");
  const targetMarker = createElement("span", "wavelength-target-marker");
  targetMarker.setAttribute("aria-hidden", "true");
  const slider = document.createElement("input");
  slider.className = "wavelength-slider";
  slider.type = "range";
  slider.min = "0";
  slider.max = "100";
  slider.step = "1";
  slider.value = "50";
  slider.setAttribute("aria-label", "Coloca la respuesta entre los dos extremos");
  const rightLabel = createElement("span", "wavelength-endpoint");
  track.append(targetMarker, slider);
  scale.append(leftLabel, track, rightLabel);
  const positionLabel = createElement("p", "wavelength-position");
  positionLabel.setAttribute("aria-live", "polite");
  const submitButton = createElement("button", "video-game-button", "Resolver");
  submitButton.type = "button";
  const feedback = createElement("p", "wavelength-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente wavelength →");
  nextButton.type = "button";
  nextButton.hidden = true;
  roundPanel.append(category, answer, scale, positionLabel, submitButton, feedback, nextButton);

  const completion = createElement("section", "wavelength-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "wavelength-title", "¡Has completado el juego, seguro que no hemos tenido las mismas opiniones, o zii, jiji!");
  const completionScore = createElement("p", "wavelength-final-score");
  const summary = createElement("ol", "wavelength-summary");
  completion.append(completionTitle, completionScore, summary);

  shell.append(header, setupMessage, roundPanel, completion);
  container.replaceChildren(shell);

  function renderRound() {
    const round = rounds[currentRound];
    category.textContent = round.category;
    answer.textContent = round.answer;
    leftLabel.textContent = round.leftLabel;
    rightLabel.textContent = round.rightLabel;
    progress.textContent = `WAVELENGTH ${currentRound + 1} DE ${rounds.length} · PUNTOS: ${totalPoints}`;
    slider.value = String(round.position);
    slider.disabled = round.points !== null;
    submitButton.hidden = round.points !== null;
    nextButton.hidden = round.points === null;
    nextButton.textContent = currentRound === rounds.length - 1
      ? "Ver resultado final →"
      : "Siguiente wavelength →";
    feedback.textContent = "";
    feedback.className = "wavelength-feedback";
    track.classList.toggle("wavelength-track--revealed", round.points !== null);
    track.style.setProperty("--range-one-low", `${round.scoringRanges["1"][0]}%`);
    track.style.setProperty("--range-three-low", `${round.scoringRanges["3"][0]}%`);
    track.style.setProperty("--range-five-low", `${round.scoringRanges["5"][0]}%`);
    track.style.setProperty("--range-five-high", `${round.scoringRanges["5"][1]}%`);
    track.style.setProperty("--range-three-high", `${round.scoringRanges["3"][1]}%`);
    track.style.setProperty("--range-one-high", `${round.scoringRanges["1"][1]}%`);
    targetMarker.hidden = round.points === null;
    targetMarker.style.left = `${(round.scoringRanges["5"][0] + round.scoringRanges["5"][1]) / 2}%`;
    positionLabel.textContent = `Tu posición: ${round.position}`;
  }

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (!completion.hidden) {
      completionScore.textContent = `Puntuación final: ${totalPoints} de 25 puntos. Palitos añadidos: ${palitos}.`;
    }
  }

  slider.addEventListener("input", () => {
    const round = rounds[currentRound];
    round.position = Number(slider.value);
    positionLabel.textContent = `Tu posición: ${round.position}`;
  });

  submitButton.addEventListener("click", () => {
    const round = rounds[currentRound];
    if (round.points !== null) {
      return;
    }

    round.points = getPoints(round.position, round.scoringRanges);
    totalPoints += round.points;
    slider.disabled = true;
    submitButton.hidden = true;
    nextButton.hidden = false;
    track.classList.add("wavelength-track--revealed");
    targetMarker.hidden = false;
    feedback.textContent = round.points === 0
      ? `Fuera de la zona correcta: 0 puntos. La zona de 1 punto iba de ${round.scoringRanges["1"][0]} a ${round.scoringRanges["1"][1]}.`
      : `¡Has conseguido ${round.points} ${round.points === 1 ? "punto" : "puntos"}! Tu posición era ${round.position}.`;
    feedback.className = round.points > 0
      ? "wavelength-feedback wavelength-feedback--success"
      : "wavelength-feedback wavelength-feedback--miss";
    progress.textContent = `WAVELENGTH ${currentRound + 1} DE ${rounds.length} · PUNTOS: ${totalPoints}`;
  });

  function renderCompletion() {
    header.hidden = true;
    roundPanel.hidden = true;
    completionScore.textContent = `Puntuación final: ${totalPoints} de 25 puntos. Palitos añadidos: ${palitos}.`;
    summary.replaceChildren();
    for (const [index, round] of rounds.entries()) {
      summary.append(createElement(
        "li",
        "wavelength-summary-item",
        `${round.category}: ${round.answer} — ${round.points} ${round.points === 1 ? "punto" : "puntos"}`,
      ));
    }
    completion.append(palitoControl);
    completion.hidden = false;
  }

  nextButton.addEventListener("click", () => {
    if (rounds[currentRound].points === null) {
      return;
    }
    if (currentRound === rounds.length - 1) {
      renderCompletion();
      return;
    }
    currentRound += 1;
    renderRound();
  });

  palitoButton.addEventListener("click", () => {
    palitos += 1;
    renderPalitos();
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    renderRound();
    renderPalitos();
  } else {
    roundPanel.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LOS CINCO WAVELENGTHS";
  }

  return () => container.replaceChildren();
}
