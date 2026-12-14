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
  if (!Array.isArray(game.mountains) || game.mountains.length !== 2) {
    throw new Error("La montaña necesita exactamente dos montañas.");
  }
  if (!Number.isInteger(game.timeLimitSeconds) || game.timeLimitSeconds < 1) {
    throw new Error("El tiempo de cada pregunta debe ser un número entero positivo.");
  }

  for (const [mountainIndex, mountain] of game.mountains.entries()) {
    if (
      !mountain
      || typeof mountain.title !== "string"
      || !Array.isArray(mountain.questions)
      || mountain.questions.length === 0
    ) {
      throw new Error(`La montaña ${mountainIndex + 1} necesita un título y preguntas.`);
    }

    for (const [questionIndex, question] of mountain.questions.entries()) {
      if (
        !question
        || typeof question.question !== "string"
        || !Array.isArray(question.answers)
        || question.answers.some((answer) => typeof answer !== "string")
      ) {
        throw new Error(`La pregunta ${questionIndex + 1} de la montaña ${mountainIndex + 1} no es válida.`);
      }
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const mountains = game.mountains.map((mountain) => ({
    title: mountain.title.trim(),
    questions: mountain.questions.map((question) => ({
      question: question.question.trim(),
      answers: question.answers.map((answer) => answer.trim()).filter(Boolean),
      solved: false,
      submittedAnswer: "",
    })),
    usedAnswers: new Set(),
  }));
  const isConfigured = mountains.every((mountain) => (
    mountain.title
    && mountain.questions.length > 0
    && mountain.questions.every((question) => question.question && question.answers.length > 0)
  ));
  const totalQuestions = mountains.reduce((total, mountain) => total + mountain.questions.length, 0);

  let mountainIndex = 0;
  let totalCorrect = 0;
  let palitos = 0;
  let remainingSeconds = game.timeLimitSeconds;
  let timerId;
  let gameState = "playing";

  const shell = createElement("section", "mountain-game");
  const header = createElement("header", "mountain-header");
  const title = createElement("h3", "mountain-title", game.title);
  const description = createElement("p", "mountain-description", game.description);
  const progress = createElement("p", "mountain-progress");
  const palitoControl = createElement("div", "mountain-palito-control");
  const palitoCount = createElement("span", "mountain-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "mountain-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);
  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "mountain-setup",
    "Completa el título, la pregunta y todas las respuestas válidas de cada peldaño en public/content/days/day-15.json. Puedes añadir o quitar preguntas y respuestas; el tiempo para cada pregunta se configura en timeLimitSeconds.",
  );
  setupMessage.hidden = isConfigured;

  const timer = createElement("div", "mountain-timer");
  timer.setAttribute("role", "timer");
  const timerText = createElement("span", "mountain-timer-text");
  const timerTrack = createElement("span", "mountain-timer-track");
  const timerFill = createElement("span", "mountain-timer-fill");
  timerTrack.append(timerFill);
  timer.append(timerText, timerTrack);

  const mountainTitle = createElement("h4", "mountain-round-title");
  const path = createElement("div", "mountain-path");
  path.setAttribute("aria-label", "Preguntas de la montaña, desde la base hasta la cima");
  const answerForm = createElement("form", "mountain-answer-form");
  const answerInput = document.createElement("input");
  answerInput.className = "video-game-input";
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.placeholder = "Escribe una respuesta";
  answerInput.setAttribute("aria-label", "Respuesta a la pregunta del peldaño actual");
  const answerButton = createElement("button", "video-game-button", "Comprobar");
  answerButton.type = "submit";
  answerForm.append(answerInput, answerButton);
  const feedback = createElement("p", "mountain-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente montaña →");
  nextButton.type = "button";
  nextButton.hidden = true;

  const mountainPanel = createElement("section", "mountain-panel");
  mountainPanel.append(timer, mountainTitle, path, answerForm, feedback, nextButton);

  const completion = createElement("section", "mountain-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "mountain-title");
  const completionSummary = createElement("p", "mountain-final-score");
  completion.append(completionTitle, completionSummary);
  shell.append(header, setupMessage, mountainPanel, completion);
  container.replaceChildren(shell);

  function stopTimer() {
    if (timerId !== undefined) {
      clearInterval(timerId);
      timerId = undefined;
    }
  }

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (gameState !== "playing") {
      completionSummary.textContent = gameState === "won"
        ? `Has respondido correctamente a ${totalCorrect} de ${totalQuestions} preguntas. Palitos añadidos: ${palitos}.`
        : `Has respondido correctamente a ${totalCorrect} de ${totalQuestions} preguntas antes de perder. Palitos añadidos: ${palitos}.`;
    }
  }

  function renderTimer() {
    timerText.textContent = `Tiempo: ${remainingSeconds} s`;
    timerTrack.style.setProperty(
      "--timer-progress",
      `${(remainingSeconds / game.timeLimitSeconds) * 100}%`,
    );
    timer.classList.toggle("mountain-timer--urgent", remainingSeconds <= 10);
  }

  function finishGame(state) {
    if (gameState !== "playing") {
      return;
    }
    gameState = state;
    stopTimer();
    header.hidden = true;
    mountainPanel.hidden = true;
    completionTitle.textContent = state === "won"
      ? "¡Has conquistado las dos montañas!"
      : "Se acabó el tiempo";
    completionSummary.textContent = state === "won"
      ? `Has respondido correctamente a ${totalCorrect} de ${totalQuestions} preguntas. Palitos añadidos: ${palitos}.`
      : `Has respondido correctamente a ${totalCorrect} de ${totalQuestions} preguntas antes de perder. Palitos añadidos: ${palitos}.`;
    completion.append(palitoControl);
    completion.hidden = false;
  }

  function startTimer() {
    stopTimer();
    remainingSeconds = game.timeLimitSeconds;
    renderTimer();
    timerId = setInterval(() => {
      remainingSeconds -= 1;
      renderTimer();
      if (remainingSeconds <= 0) {
        finishGame("lost");
      }
    }, 1000);
  }

  function renderMountain() {
    const mountain = mountains[mountainIndex];
    progress.textContent = `MONTAÑA ${mountainIndex + 1} DE ${mountains.length} · RESPUESTAS: ${totalCorrect} DE ${totalQuestions}`;
    mountainTitle.textContent = mountain.title;
    path.replaceChildren();

    const activeQuestionIndex = mountain.questions.findIndex((question) => !question.solved);
    for (const [index, question] of mountain.questions.entries()) {
      const step = createElement("article", "mountain-step");
      step.style.setProperty("--step-index", String(index));
      step.style.setProperty("--step-inset", `${Math.min(28, 4 + Math.floor(index / 2) * 12)}%`);
      step.classList.toggle("mountain-step--left", index % 2 === 0);
      step.classList.toggle("mountain-step--right", index % 2 !== 0);
      step.classList.toggle("mountain-step--active", index === activeQuestionIndex);
      step.classList.toggle("mountain-step--solved", question.solved);
      step.classList.toggle("mountain-step--unanswered", gameState === "lost" && !question.solved);
      step.append(createElement("span", "mountain-step-number", `PELDAÑO ${index + 1}`));
      if (index === activeQuestionIndex) {
        step.append(createElement("span", "mountain-step-question", question.question));
      }
      if (question.solved || (gameState === "lost" && !question.solved)) {
        step.append(createElement(
          "span",
          "mountain-step-answer",
          question.solved
            ? question.submittedAnswer
            : `Respuesta: ${question.answers[0]}`,
        ));
      }
      path.append(step);
    }

    const isMountainComplete = activeQuestionIndex === -1;
    answerForm.hidden = isMountainComplete;
    answerInput.value = "";
    feedback.textContent = "";
    feedback.className = "mountain-feedback";
    nextButton.hidden = !isMountainComplete;
    nextButton.textContent = mountainIndex === mountains.length - 1
      ? "Ver resultado final →"
      : "Siguiente montaña →";
    if (isMountainComplete) {
      stopTimer();
      timerText.textContent = "¡Montaña completada!";
      timerTrack.style.setProperty("--timer-progress", "0%");
    }
    progress.textContent = `MONTAÑA ${mountainIndex + 1} DE ${mountains.length} · RESPUESTAS: ${totalCorrect} DE ${totalQuestions}`;
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (gameState !== "playing") {
      return;
    }

    const mountain = mountains[mountainIndex];
    const questionIndex = mountain.questions.findIndex((question) => !question.solved);
    const question = mountain.questions[questionIndex];
    if (!question) {
      return;
    }

    const submittedAnswer = answerInput.value.trim();
    const normalizedAnswer = normalizeAnswer(submittedAnswer);
    if (!normalizedAnswer) {
      feedback.textContent = "Escribe una respuesta antes de comprobarla.";
      feedback.className = "mountain-feedback mountain-feedback--error";
      answerInput.focus();
      return;
    }

    if (mountain.usedAnswers.has(normalizedAnswer)) {
      feedback.textContent = "Esa respuesta ya se ha utilizado en esta montaña. Prueba otra.";
      feedback.className = "mountain-feedback mountain-feedback--error";
      answerInput.select();
      return;
    }

    const acceptedAnswers = question.answers.map(normalizeAnswer);
    if (!acceptedAnswers.includes(normalizedAnswer)) {
      feedback.textContent = "No es esa. Prueba otra respuesta antes de que se agote el tiempo.";
      feedback.className = "mountain-feedback mountain-feedback--error";
      answerInput.select();
      return;
    }

    mountain.usedAnswers.add(normalizedAnswer);
    question.solved = true;
    question.submittedAnswer = submittedAnswer;
    totalCorrect += 1;
    renderMountain();
    if (mountain.questions.every((item) => item.solved)) {
      if (mountainIndex === mountains.length - 1) {
        finishGame("won");
      }
    } else {
      startTimer();
      answerInput.focus();
    }
  });

  nextButton.addEventListener("click", () => {
    if (gameState !== "playing") {
      return;
    }
    if (mountainIndex === mountains.length - 1) {
      finishGame("won");
      return;
    }
    mountainIndex += 1;
    renderMountain();
    startTimer();
    answerInput.focus();
  });

  palitoButton.addEventListener("click", () => {
    palitos += 1;
    renderPalitos();
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    renderMountain();
    startTimer();
    answerInput.focus();
  } else {
    mountainPanel.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS DOS MONTAÑAS";
  }

  return () => {
    stopTimer();
    container.replaceChildren();
  };
}
