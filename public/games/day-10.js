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
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function validateGame(game) {
  if (!Array.isArray(game.questions) || game.questions.length !== 5) {
    throw new Error("El exacto necesita exactamente cinco preguntas.");
  }

  for (const [index, question] of game.questions.entries()) {
    if (
      !question
      || typeof question.question !== "string"
      || !Number.isInteger(question.targetPosition)
      || !Array.isArray(question.items)
    ) {
      throw new Error(`La configuración de la pregunta ${index + 1} no es válida.`);
    }

    for (const [itemIndex, item] of question.items.entries()) {
      if (
        (typeof item !== "string" && (
          !item
          || typeof item.answer !== "string"
          || (item.acceptedAnswers !== undefined
            && (!Array.isArray(item.acceptedAnswers)
              || item.acceptedAnswers.some((answer) => typeof answer !== "string")))
        ))
      ) {
        throw new Error(`El elemento ${itemIndex + 1} de la pregunta ${index + 1} no es válido.`);
      }
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const questions = game.questions.map((question) => ({
    question: question.question.trim(),
    targetPosition: question.targetPosition,
    items: question.items.map((item) => ({
      answer: (typeof item === "string" ? item : item.answer).trim(),
      acceptedAnswers: (typeof item === "string" ? [] : item.acceptedAnswers || [])
        .filter((answer) => answer.trim())
        .map(normalizeAnswer),
    })),
    answered: false,
    submittedAnswer: "",
    guessedPosition: null,
    points: 0,
  }));
  const isConfigured = questions.every((question) => (
    question.question
    && question.items.length >= 20
    && question.items.length <= 30
    && question.targetPosition >= 1
    && question.targetPosition <= question.items.length
    && question.items.every((item) => item.answer)
  ));

  if (isConfigured) {
    for (const [questionIndex, question] of questions.entries()) {
      const seenAnswers = new Map();
      for (const [itemIndex, item] of question.items.entries()) {
        const itemAnswers = new Set([item.answer, ...item.acceptedAnswers].map(normalizeAnswer));
        for (const normalized of itemAnswers) {
          if (!normalized || (seenAnswers.has(normalized) && seenAnswers.get(normalized) !== itemIndex)) {
            throw new Error(`La pregunta ${questionIndex + 1} tiene una respuesta vacía o duplicada cerca de la posición ${itemIndex + 1}.`);
          }
          seenAnswers.set(normalized, itemIndex);
        }
      }
    }
  }

  let currentQuestion = 0;
  let totalPoints = 0;

  const shell = createElement("section", "exact-game");
  const header = createElement("header", "exact-game-header");
  const title = createElement("h3", "exact-game-title", game.title);
  const description = createElement("p", "exact-game-description", game.description);
  const progress = createElement("p", "exact-game-progress");
  header.append(title, description, progress);

  const setupMessage = createElement(
    "p",
    "exact-game-setup",
    "Completa las cinco preguntas en public/content/days/day-10.json. Cada lista debe tener entre 20 y 30 elementos ordenados desde la posición 1; indica también la posición objetivo y la respuesta correcta de cada elemento.",
  );
  setupMessage.hidden = isConfigured;

  const questionText = createElement("h4", "exact-game-question");
  const targetText = createElement("p", "exact-game-target");
  const answerForm = createElement("form", "exact-game-answer-form");
  const answerLabel = createElement("label", "video-game-label", "Escribe un elemento de la lista");
  const answerInput = createElement("input", "video-game-input");
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.placeholder = "Tu respuesta…";
  answerInput.setAttribute("aria-label", "Escribe un elemento de la lista");
  const answerButton = createElement("button", "video-game-button", "Comprobar respuesta");
  answerButton.type = "submit";
  answerLabel.append(answerInput);
  answerForm.append(answerLabel, answerButton);

  const feedback = createElement("p", "exact-game-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente pregunta →");
  nextButton.type = "button";
  nextButton.hidden = true;
  const score = createElement("p", "exact-game-score");

  const completion = createElement("section", "exact-game-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "exact-game-title", "¡Has terminado las cinco listas!");
  const completionScore = createElement("p", "exact-game-final-score");
  const summary = createElement("ol", "exact-game-summary");
  completion.append(completionTitle, completionScore, summary);

  shell.append(
    header,
    setupMessage,
    questionText,
    targetText,
    answerForm,
    feedback,
    nextButton,
    score,
    completion,
  );
  container.replaceChildren(shell);

  function renderQuestion() {
    const question = questions[currentQuestion];
    progress.textContent = `PREGUNTA ${currentQuestion + 1} DE ${questions.length}`;
    questionText.textContent = question.question;
    targetText.textContent = `Adivina el elemento de la posición ${question.targetPosition}.`;
    answerInput.value = question.submittedAnswer;
    answerInput.disabled = question.answered;
    answerButton.disabled = question.answered;
    answerForm.hidden = question.answered;
    feedback.textContent = "";
    feedback.className = "exact-game-feedback";
    nextButton.hidden = !question.answered;
    nextButton.textContent = currentQuestion === questions.length - 1
      ? "Ver resultado final →"
      : "Siguiente pregunta →";
    score.textContent = `Puntuación acumulada: ${totalPoints}`;
  }

  function renderCompletion() {
    header.hidden = true;
    questionText.hidden = true;
    targetText.hidden = true;
    answerForm.hidden = true;
    feedback.hidden = true;
    nextButton.hidden = true;
    score.hidden = true;
    completionScore.textContent = `Puntuación final: ${totalPoints} puntos. Hoy era complicado pero seguro que has estimado muy bien con esa mente privilegiada, ole tu guapizima!!`;
    summary.replaceChildren();

    for (const [index, question] of questions.entries()) {
      summary.append(createElement(
        "li",
        "exact-game-summary-item",
        `Pregunta ${index + 1}: ${question.submittedAnswer} — ${question.points} ${question.points === 1 ? "punto" : "puntos"}`,
      ));
    }
    completion.hidden = false;
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = questions[currentQuestion];
    if (question.answered) {
      return;
    }

    const submittedAnswer = answerInput.value.trim();
    if (!submittedAnswer) {
      feedback.textContent = "Escribe una respuesta antes de comprobarla.";
      feedback.className = "exact-game-feedback exact-game-feedback--error";
      answerInput.focus();
      return;
    }

    const normalizedGuess = normalizeAnswer(submittedAnswer);
    const guessedIndex = question.items.findIndex((item) => (
      [item.answer, ...item.acceptedAnswers].some(
        (answer) => normalizeAnswer(answer) === normalizedGuess,
      )
    ));

    question.answered = true;
    question.submittedAnswer = submittedAnswer;
    if (guessedIndex === -1) {
      question.guessedPosition = null;
      question.points = 30;
      feedback.textContent = `La respuesta no está en la lista: sumas 30 puntos. En la posición ${question.targetPosition} estaba ${question.items[question.targetPosition - 1].answer}.`;
      feedback.className = "exact-game-feedback exact-game-feedback--error";
    } else {
      question.guessedPosition = guessedIndex + 1;
      question.points = Math.abs(question.guessedPosition - question.targetPosition);
      const targetAnswer = question.items[question.targetPosition - 1].answer;
      feedback.textContent = question.points === 0
        ? `¡Exacto! ${question.items[guessedIndex].answer} ocupa la posición ${question.targetPosition}: 0 puntos.`
        : `${question.items[guessedIndex].answer} está en la posición ${question.guessedPosition}. La respuesta exacta era ${targetAnswer}, en la posición ${question.targetPosition}: sumas ${question.points} ${question.points === 1 ? "punto" : "puntos"}.`;
      feedback.className = question.points === 0
        ? "exact-game-feedback exact-game-feedback--success"
        : "exact-game-feedback exact-game-feedback--points";
    }

    totalPoints += question.points;
    answerInput.disabled = true;
    answerButton.disabled = true;
    answerForm.hidden = true;
    nextButton.hidden = false;
    score.textContent = `Puntuación acumulada: ${totalPoints}`;
  });

  nextButton.addEventListener("click", () => {
    if (!questions[currentQuestion].answered) {
      return;
    }
    if (currentQuestion === questions.length - 1) {
      renderCompletion();
      return;
    }
    currentQuestion += 1;
    renderQuestion();
    answerInput.focus();
  });

  if (isConfigured) {
    renderQuestion();
    setupMessage.hidden = true;
  } else {
    questionText.hidden = true;
    targetText.hidden = true;
    answerForm.hidden = true;
    feedback.hidden = true;
    nextButton.hidden = true;
    score.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS CINCO LISTAS";
  }

  return () => container.replaceChildren();
}
