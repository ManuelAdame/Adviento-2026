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

function normalizeAnswer(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .trim()
    .replace(/\s+/g, " ");
}

function validateGame(game) {
  if (
    !Array.isArray(game.categories)
    || game.categories.length !== 9
    || game.categories.some((category) => typeof category !== "string")
  ) {
    throw new Error("Punto en Lápiz necesita exactamente nueve categorías.");
  }
  if (!Number.isInteger(game.timeLimitSeconds) || game.timeLimitSeconds < 1) {
    throw new Error("El tiempo por ronda debe ser un número entero positivo.");
  }
  if (!Array.isArray(game.rounds) || game.rounds.length !== 5) {
    throw new Error("Punto en Lápiz necesita exactamente cinco rondas.");
  }

  for (const [index, round] of game.rounds.entries()) {
    if (
      !round
      || typeof round.letter !== "string"
      || (round.letter.trim()
        && ![..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"].includes(round.letter.trim().toLocaleUpperCase("es")))
      || !Array.isArray(round.answers)
      || round.answers.length !== 9
      || round.answers.some((answer) => typeof answer !== "string")
    ) {
      throw new Error(`La ronda ${index + 1} debe tener una letra y nueve respuestas de referencia.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const categories = game.categories.map((category) => category.trim());
  const rounds = game.rounds.map((round) => ({
    letter: round.letter.trim().toLocaleUpperCase("es"),
    answers: round.answers.map((answer) => answer.trim()),
    playerAnswers: Array(categories.length).fill(""),
    results: [],
    status: "playing",
  }));
  const isConfigured = categories.every(Boolean)
    && rounds.every((round) => round.letter);

  let roundIndex = 0;
  let totalPoints = 0;
  let palitos = 0;
  let deadline = 0;
  let timerId;
  let gameFinished = false;

  const shell = createElement("section", "pencil-game");
  const header = createElement("header", "pencil-header");
  const title = createElement("h3", "pencil-title", game.title);
  const description = createElement("p", "pencil-description", game.description);
  const progress = createElement("p", "pencil-progress");
  const palitoControl = createElement("div", "pencil-palito-control");
  const palitoCount = createElement("span", "pencil-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "pencil-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);
  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "pencil-setup",
    "Configura las nueve categorías y las cinco letras en public/content/days/day-21.json. Añade también las respuestas de referencia de cada ronda; si una categoría no tiene respuesta, deja su casilla vacía. El tiempo, en segundos por ronda, se cambia en game.timeLimitSeconds.",
  );
  setupMessage.hidden = isConfigured;

  const roundPanel = createElement("section", "pencil-round");
  const roundTitle = createElement("h4", "pencil-round-title");
  const timer = createElement("div", "pencil-timer");
  timer.setAttribute("role", "timer");
  const timerText = createElement("span", "pencil-timer-text");
  const timerTrack = createElement("span", "pencil-timer-track");
  const timerFill = createElement("span", "pencil-timer-fill");
  timerTrack.append(timerFill);
  timer.append(timerText, timerTrack);

  const tableRegion = createElement("div", "pencil-table-scroll");
  tableRegion.setAttribute("role", "region");
  tableRegion.setAttribute("aria-label", "Tabla de categorías y respuestas");
  const answerTable = createElement("table", "pencil-answer-table");
  const tableHead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  const answerRow = document.createElement("tr");
  const answerInputs = [];
  for (const category of categories) {
    const heading = createElement("th", "", category);
    heading.scope = "col";
    headerRow.append(heading);

    const cell = document.createElement("td");
    const input = document.createElement("input");
    input.className = "pencil-answer-input";
    input.type = "text";
    input.autocomplete = "off";
    input.setAttribute("aria-label", `Respuesta para ${category}`);
    cell.append(input);
    answerRow.append(cell);
    answerInputs.push(input);
  }
  tableHead.append(headerRow);
  const tableBody = document.createElement("tbody");
  tableBody.append(answerRow);
  answerTable.append(tableHead, tableBody);
  tableRegion.append(answerTable);

  const submitButton = createElement("button", "video-game-button", "Terminar ronda");
  submitButton.type = "submit";
  const answerForm = createElement("form", "pencil-answer-form");
  answerForm.append(tableRegion, submitButton);
  const feedback = createElement("p", "pencil-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const roundResults = createElement("ol", "pencil-round-results");
  const nextButton = createElement("button", "video-game-button", "Siguiente ronda →");
  nextButton.type = "button";
  nextButton.hidden = true;
  roundPanel.append(roundTitle, timer, answerForm, feedback, roundResults, nextButton);

  const completion = createElement("section", "pencil-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "pencil-title", "¡Partida completada!");
  const completionScore = createElement("p", "pencil-final-score");
  const completionRounds = createElement("ol", "pencil-completion-rounds");
  completion.append(completionTitle, completionScore, completionRounds);

  shell.append(header, setupMessage, roundPanel, completion);
  container.replaceChildren(shell);

  function getCurrentRound() {
    return rounds[roundIndex];
  }

  function stopTimer() {
    if (timerId !== undefined) {
      clearInterval(timerId);
      timerId = undefined;
    }
  }

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (gameFinished) {
      completionScore.textContent = `Puntuación final: ${totalPoints} puntos de 900. Palitos añadidos: ${palitos}.`;
    }
  }

  function renderTimer() {
    const secondsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    timerText.textContent = `Tiempo: ${secondsLeft} s`;
    timerTrack.style.setProperty(
      "--timer-progress",
      `${(secondsLeft / game.timeLimitSeconds) * 100}%`,
    );
    timer.classList.toggle("pencil-timer--urgent", secondsLeft <= 10);
    if (secondsLeft === 0) {
      finishRound();
    }
  }

  function renderProgress() {
    progress.textContent = `RONDA ${roundIndex + 1} DE ${rounds.length} · PUNTOS: ${totalPoints}`;
  }

  function renderRound() {
    const round = getCurrentRound();
    roundTitle.textContent = `Ronda ${roundIndex + 1} · Letra ${round.letter}`;
    renderProgress();
    for (const [index, input] of answerInputs.entries()) {
      input.value = round.playerAnswers[index];
      input.disabled = round.status !== "playing";
    }
    answerForm.hidden = round.status !== "playing";
    submitButton.disabled = round.status !== "playing";
    nextButton.hidden = round.status === "playing";
    nextButton.textContent = roundIndex === rounds.length - 1
      ? "Ver resultado final →"
      : "Siguiente ronda →";
    roundResults.replaceChildren();

    if (round.status === "playing") {
      feedback.textContent = "Rellena las categorías antes de que termine el tiempo.";
      feedback.className = "pencil-feedback";
      return;
    }

    feedback.textContent = `Ronda terminada: ${round.results.reduce((sum, result) => sum + result.points, 0)} puntos.`;
    feedback.className = "pencil-feedback pencil-feedback--success";
    for (const result of round.results) {
      const line = createElement(
        "li",
        "pencil-round-result",
        `${result.category}: tu respuesta «${result.playerAnswer || "—"}» · referencia «${result.expectedAnswer || "—"}» · ${result.points} puntos`,
      );
      roundResults.append(line);
    }
  }

  function scoreRound(round) {
    round.results = categories.map((category, index) => {
      const playerAnswer = round.playerAnswers[index].trim();
      const expectedAnswer = round.answers[index];
      let points = 0;
      if (playerAnswer) {
        if (!expectedAnswer) {
          points = 20;
        } else if (normalizeAnswer(playerAnswer) === normalizeAnswer(expectedAnswer)) {
          points = 5;
        } else {
          points = 10;
        }
      }
      totalPoints += points;
      return { category, playerAnswer, expectedAnswer, points };
    });
    round.status = "complete";
  }

  function finishRound() {
    const round = getCurrentRound();
    if (round.status !== "playing") {
      return;
    }
    stopTimer();
    answerInputs.forEach((input, index) => {
      round.playerAnswers[index] = input.value.trim();
    });
    scoreRound(round);
    renderRound();
  }

  function startRoundTimer() {
    stopTimer();
    deadline = Date.now() + (game.timeLimitSeconds * 1000);
    renderTimer();
    timerId = setInterval(renderTimer, 250);
  }

  function finishGame() {
    gameFinished = true;
    stopTimer();
    header.hidden = true;
    roundPanel.hidden = true;
    completionScore.textContent = `Puntuación final: ${totalPoints} puntos de 900. Palitos añadidos: ${palitos}.`;
    completionRounds.replaceChildren();
    for (const [index, round] of rounds.entries()) {
      const points = round.results.reduce((sum, result) => sum + result.points, 0);
      const details = createElement("li", "pencil-completion-round");
      details.append(createElement("h5", "pencil-completion-round-title", `Ronda ${index + 1} · Letra ${round.letter} · ${points} puntos`));
      const results = createElement("ul", "pencil-completion-results");
      for (const result of round.results) {
        results.append(createElement(
          "li",
          "pencil-completion-result",
          `${result.category}: tú «${result.playerAnswer || "—"}» · referencia «${result.expectedAnswer || "—"}» · ${result.points} puntos`,
        ));
      }
      details.append(results);
      completionRounds.append(details);
    }
    completion.append(palitoControl);
    completion.hidden = false;
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    finishRound();
  });

  nextButton.addEventListener("click", () => {
    if (getCurrentRound().status !== "complete") {
      return;
    }
    if (roundIndex === rounds.length - 1) {
      finishGame();
      return;
    }
    roundIndex += 1;
    renderRound();
    startRoundTimer();
  });

  palitoButton.addEventListener("click", () => {
    palitos += 1;
    renderPalitos();
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    renderRound();
    startRoundTimer();
  } else {
    roundPanel.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN CATEGORÍAS O LETRAS PARA CONFIGURAR LAS CINCO RONDAS";
  }

  return () => {
    stopTimer();
    container.replaceChildren();
  };
}
