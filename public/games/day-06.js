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
    throw new Error("Pointless necesita exactamente cinco preguntas.");
  }

  for (const [questionIndex, question] of game.questions.entries()) {
    if (
      !question
      || typeof question.question !== "string"
      || !question.question.trim()
      || !Array.isArray(question.answers)
      || question.answers.length < 5
    ) {
      throw new Error(`La pregunta ${questionIndex + 1} necesita un enunciado y al menos cinco respuestas.`);
    }

    const answerTexts = new Set();
    let zeroPointAnswers = 0;
    for (const answer of question.answers) {
      if (
        !answer
        || typeof answer.text !== "string"
        || !answer.text.trim()
        || !Number.isInteger(answer.points)
        || answer.points < 0
        || answer.points > 100
      ) {
        throw new Error(`Las respuestas de la pregunta ${questionIndex + 1} deben tener texto y una puntuación entre 0 y 100.`);
      }
      const normalizedText = normalizeAnswer(answer.text);
      if (answerTexts.has(normalizedText)) {
        throw new Error(`La pregunta ${questionIndex + 1} contiene respuestas duplicadas.`);
      }
      answerTexts.add(normalizedText);
      if (answer.points === 0) {
        zeroPointAnswers += 1;
      }
    }
    if (zeroPointAnswers !== 1) {
      throw new Error(`La pregunta ${questionIndex + 1} debe tener exactamente una respuesta de cero puntos.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const questions = game.questions.map((question) => ({
    question: question.question.trim(),
    answers: question.answers.map((answer) => ({
      text: answer.text.trim(),
      normalizedText: normalizeAnswer(answer.text),
      points: answer.points,
    })),
    submittedAnswer: "",
    matchedAnswer: null,
  }));
  let currentQuestion = 0;
  let totalPoints = 0;

  const shell = createElement("section", "pointless-game");
  const header = createElement("header", "pointless-game-header");
  const title = createElement("h3", "pointless-game-title", game.title);
  const description = createElement("p", "pointless-game-description", game.description);
  const progress = createElement("p", "pointless-game-progress");
  const questionText = createElement("h4", "pointless-question");
  const answerForm = createElement("form", "pointless-answer-form");
  const answerLabel = createElement("label", "pointless-answer-label", "Escribe tu respuesta");
  const answerInput = createElement("input", "video-game-input");
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.placeholder = "Tu respuesta…";
  answerInput.setAttribute("aria-label", "Escribe tu respuesta");
  const answerButton = createElement("button", "video-game-button", "Comprobar respuesta");
  answerButton.type = "submit";
  answerLabel.append(answerInput);
  answerForm.append(answerLabel, answerButton);
  const validAnswers = createElement("section", "pointless-valid-answers");
  validAnswers.hidden = true;
  const validAnswersHeading = createElement("h5", "pointless-valid-answers-heading", "Respuestas válidas y puntuaciones");
  const answerList = createElement("ul", "pointless-answer-list");
  validAnswers.append(validAnswersHeading, answerList);
  const feedback = createElement("p", "pointless-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente pregunta →");
  nextButton.type = "button";
  nextButton.hidden = true;
  const controls = createElement("div", "pointless-controls", "");
  controls.append(nextButton);

  const completion = createElement("section", "pointless-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "pointless-game-title", "¡Fin de Pointless, ya puedes dormirte, guapizima!");
  const completionScore = createElement("p", "pointless-total-score");
  const completionDetails = createElement("ol", "pointless-summary");
  completion.append(
    createElement("span", "video-game-completion-star", "✦"),
    completionTitle,
    completionScore,
    completionDetails,
  );

  header.append(title, description, progress);
  shell.append(header, questionText, answerForm, validAnswers, feedback, controls, completion);
  container.replaceChildren(shell);

  function renderQuestion() {
    const question = questions[currentQuestion];
    const isAnswered = question.matchedAnswer !== null;
    progress.textContent = `PREGUNTA ${currentQuestion + 1} DE ${questions.length}`;
    questionText.textContent = question.question;
    answerInput.value = question.submittedAnswer;
    answerInput.disabled = isAnswered;
    answerButton.disabled = isAnswered;
    answerForm.hidden = isAnswered;
    validAnswers.hidden = !isAnswered;
    answerList.replaceChildren();
    feedback.textContent = "";
    feedback.className = "pointless-feedback";
    nextButton.hidden = !isAnswered;
    nextButton.textContent = currentQuestion === questions.length - 1
      ? "Ver puntuación final →"
      : "Siguiente pregunta →";

    if (isAnswered) {
      for (const answer of question.answers) {
        const detail = createElement(
          "li",
          answer.points === 0 ? "pointless-answer pointless-answer--pointless" : "pointless-answer",
          `${answer.text} — ${answer.points} puntos`,
        );
        if (answer === question.matchedAnswer) {
          detail.classList.add("pointless-answer--matched");
        }
        answerList.append(detail);
      }

      if (question.matchedAnswer.points === 0) {
        feedback.textContent = "¡Pointless! Has encontrado la respuesta de cero puntos.";
        feedback.classList.add("pointless-feedback--success");
      } else {
        feedback.textContent = `Respuesta correcta: ${question.matchedAnswer.points} puntos añadidos.`;
        feedback.classList.add("pointless-feedback--points");
      }
    }
  }

  function renderCompletion() {
    header.hidden = true;
    questionText.hidden = true;
    answerForm.hidden = true;
    validAnswers.hidden = true;
    feedback.hidden = true;
    controls.hidden = true;
    completionScore.textContent = `Tu puntuación total: ${totalPoints} puntos`;
    completionDetails.replaceChildren();

    for (const [index, question] of questions.entries()) {
      const detail = createElement(
        "li",
        "pointless-summary-item",
        `Pregunta ${index + 1}: ${question.matchedAnswer.text} — ${question.matchedAnswer.points} puntos`,
      );
      completionDetails.append(detail);
    }
    completion.hidden = false;
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = questions[currentQuestion];
    const submittedAnswer = answerInput.value.trim();
    if (!submittedAnswer) {
      feedback.textContent = "Escribe una respuesta antes de comprobarla.";
      feedback.className = "pointless-feedback pointless-feedback--error";
      answerInput.focus();
      return;
    }

    const matchedAnswer = question.answers.find(
      (answer) => answer.normalizedText === normalizeAnswer(submittedAnswer),
    );
    if (!matchedAnswer) {
      question.submittedAnswer = submittedAnswer;
      feedback.textContent = "Esa respuesta no está entre las respuestas válidas. Prueba otra vez; todavía no suma puntos.";
      feedback.className = "pointless-feedback pointless-feedback--error";
      answerInput.focus();
      answerInput.select();
      return;
    }

    question.submittedAnswer = submittedAnswer;
    question.matchedAnswer = matchedAnswer;
    totalPoints += matchedAnswer.points;
    renderQuestion();
  });

  nextButton.addEventListener("click", () => {
    if (questions[currentQuestion].matchedAnswer === null) {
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

  renderQuestion();
  return () => container.replaceChildren();
}
