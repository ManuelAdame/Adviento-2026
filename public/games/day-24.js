function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined && text !== null) {
    element.textContent = text;
  }
  return element;
}

function isSafeImagePath(path) {
  return typeof path === "string"
    && path.startsWith("images/day-24/game/")
    && !path.includes("\\")
    && !path.split("/").includes("..");
}

function validateGame(game) {
  if (!Array.isArray(game.questions) || game.questions.length !== 10) {
    throw new Error("El cuestionario del día 24 necesita exactamente 10 preguntas.");
  }

  for (const [index, item] of game.questions.entries()) {
    if (
      !item
      || typeof item.question !== "string"
      || !isSafeImagePath(item.image)
      || !Array.isArray(item.options)
      || item.options.length < 2
      || item.options.some((opt) => typeof opt !== "string" || !opt.trim())
      || typeof item.correctAnswer !== "string"
      || !item.options.map((opt) => opt.trim()).includes(item.correctAnswer.trim())
    ) {
      throw new Error(
        `La pregunta ${index + 1} necesita una imagen en images/day-24/game/, texto, al menos 2 opciones y una correctAnswer que coincida con una opción.`,
      );
    }
  }
}

function createStyles() {
  const style = document.createElement("style");
  style.textContent = `
    .quiz-game {
      padding: 20px;
      border: 1px solid rgba(53, 88, 71, 0.18);
      background: rgba(251, 248, 240, 0.94);
      text-align: center;
    }
    .quiz-header {
      position: relative;
      margin-bottom: 18px;
    }
    .quiz-round {
      width: min(100%, 600px);
      margin: 0 auto;
      padding: 18px 16px;
      border: 1px solid rgba(53, 88, 71, 0.16);
      background: rgba(255, 253, 247, 0.8);
    }
    .quiz-image {
      display: block;
      width: min(100%, 420px);
      max-height: 280px;
      margin: 0 auto 16px;
      border: 1px solid rgba(53, 88, 71, 0.16);
      background: #f3efe4;
      object-fit: contain;
    }
    .quiz-image-fallback {
      margin: 0 auto 16px;
      color: #82504a;
      font-size: 11px;
    }
    .quiz-question {
      margin: 0 0 16px;
      color: var(--green-dark);
      font-family: "Playfair Display", Georgia, serif;
      font-size: clamp(19px, 3.6vw, 24px);
      font-weight: 500;
      line-height: 1.35;
    }
    .quiz-options {
      display: grid;
      gap: 9px;
      width: min(100%, 480px);
      margin: 0 auto 16px;
    }
    .quiz-option {
      width: 100%;
      padding: 11px 14px;
      border: 1px solid rgba(53, 88, 71, 0.25);
      border-radius: 3px;
      color: var(--ink);
      background: #fffdf7;
      font: 500 13px "DM Sans", sans-serif;
      text-align: left;
      cursor: pointer;
      transition: background 150ms ease, border-color 150ms ease, transform 120ms ease;
    }
    .quiz-option:hover:not(:disabled) {
      border-color: var(--green);
      background: rgba(220, 232, 216, 0.45);
      transform: translateY(-1px);
    }
    .quiz-option--selected {
      border-color: var(--gold);
      background: #f7edcf;
      box-shadow: inset 3px 0 0 var(--gold);
      font-weight: 700;
    }
    .quiz-option--correct {
      border-color: var(--green);
      background: #e4f0e1;
      color: var(--green-dark);
      box-shadow: inset 3px 0 0 var(--green);
      font-weight: 700;
    }
    .quiz-option--incorrect {
      border-color: var(--red);
      background: #f8e6e3;
      color: #8c3731;
      box-shadow: inset 3px 0 0 var(--red);
    }
    .quiz-option:disabled {
      cursor: default;
    }
    .quiz-actions {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin-top: 8px;
    }
    @media (max-width: 520px) {
      .quiz-game {
        padding: 15px 10px;
      }
      .quiz-header .price-palito-control {
        position: static;
        justify-content: center;
        margin: 10px auto 0;
      }
      .quiz-round {
        padding: 14px 10px;
      }
      .quiz-actions .video-game-button {
        width: 100%;
      }
    }
  `;
  return style;
}

export async function mountGame(container, game) {
  validateGame(game);

  const questions = game.questions.map((item) => ({
    image: item.image.trim(),
    question: item.question.trim(),
    options: item.options.map((opt) => opt.trim()),
    correctAnswer: item.correctAnswer.trim(),
    selectedAnswer: null,
    resolved: false,
    isCorrect: false,
  }));

  const isConfigured = questions.every((q) => q.question && q.image && q.correctAnswer);

  let currentIndex = 0;
  let correctCount = 0;
  let palitos = 0;

  const shell = createElement("section", "quiz-game");
  const styles = createStyles();

  const header = createElement("header", "quiz-header");
  const title = createElement("h3", "price-title", game.title);
  const description = createElement("p", "price-description", game.description);
  const progress = createElement("p", "price-progress");

  // Sistema de palitos
  const palitoControl = createElement("div", "price-palito-control");
  const palitoCount = createElement("span", "price-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "price-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);

  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "price-setup",
    "Completa las 10 preguntas, sus opciones, la respuesta correcta y las fotos en images/day-24/game/ dentro de day-24.json.",
  );
  setupMessage.hidden = isConfigured;

  const roundPanel = createElement("section", "quiz-round");
  const image = document.createElement("img");
  image.className = "quiz-image";
  image.alt = "";
  const imageFallback = createElement("p", "quiz-image-fallback");
  imageFallback.hidden = true;

  const questionTitle = createElement("h4", "quiz-question");
  const optionsContainer = createElement("div", "quiz-options");

  const feedback = createElement("p", "price-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");

  const actions = createElement("div", "quiz-actions");
  const resolveButton = createElement("button", "video-game-button", "Resolver pregunta");
  resolveButton.type = "button";
  const nextButton = createElement("button", "video-game-button", "Siguiente pregunta →");
  nextButton.type = "button";
  nextButton.hidden = true;
  actions.append(resolveButton, nextButton);

  roundPanel.append(image, imageFallback, questionTitle, optionsContainer, feedback, actions);

  const completion = createElement("section", "price-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "price-title", "¡Has completado el cuestionario del día 24!");
  const completionScore = createElement("p", "price-final-score");
  const summary = createElement("ol", "price-summary");
  completion.append(completionTitle, completionScore, summary);

  shell.append(styles, header, setupMessage, roundPanel, completion);
  container.replaceChildren(shell);

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (!completion.hidden) {
      completionScore.textContent = `Has acertado ${correctCount} de ${questions.length} preguntas. Palitos añadidos: ${palitos}.`;
    }
  }

  function renderRound() {
    const item = questions[currentIndex];
    progress.textContent = `PREGUNTA ${currentIndex + 1} DE ${questions.length} · ACIERTOS: ${correctCount}`;
    questionTitle.textContent = item.question;

    image.src = new URL(item.image, document.baseURI).href;
    image.alt = item.question;
    image.hidden = false;
    imageFallback.hidden = true;

    optionsContainer.replaceChildren();
    for (const optionText of item.options) {
      const button = createElement("button", "quiz-option", optionText);
      button.type = "button";
      button.disabled = item.resolved;

      if (!item.resolved && item.selectedAnswer === optionText) {
        button.classList.add("quiz-option--selected");
      } else if (item.resolved) {
        if (optionText === item.correctAnswer) {
          button.classList.add("quiz-option--correct");
        } else if (optionText === item.selectedAnswer) {
          button.classList.add("quiz-option--incorrect");
        }
      }

      button.addEventListener("click", () => {
        if (item.resolved) {
          return;
        }
        item.selectedAnswer = optionText;
        feedback.textContent = "";
        feedback.className = "price-feedback";
        renderRound();
      });

      optionsContainer.append(button);
    }

    resolveButton.hidden = item.resolved;
    resolveButton.disabled = item.selectedAnswer === null;
    nextButton.hidden = !item.resolved;
    nextButton.textContent = currentIndex === questions.length - 1
      ? "Ver resultado final →"
      : "Siguiente pregunta →";

    if (!item.resolved) {
      feedback.textContent = "";
      feedback.className = "price-feedback";
    } else if (item.isCorrect) {
      feedback.textContent = `¡Correcto! La respuesta es "${item.correctAnswer}".`;
      feedback.className = "price-feedback price-feedback--success";
    } else {
      feedback.textContent = `No era esa. La respuesta correcta es "${item.correctAnswer}".`;
      feedback.className = "price-feedback price-feedback--miss";
    }
  }

  function renderCompletion() {
    header.hidden = true;
    roundPanel.hidden = true;
    completionScore.textContent = `Has acertado ${correctCount} de ${questions.length} preguntas. Palitos añadidos: ${palitos}. Ya se acaba el calendario, pero eso significa que podemos estar muchísimo más tiempo juntos, gracias por compartir esta aventura, guapizima, jijiji!!!`;
    summary.replaceChildren();

    for (const item of questions) {
      const status = item.isCorrect ? "✓ Acertada" : `✗ Elegiste "${item.selectedAnswer}"`;
      summary.append(createElement(
        "li",
        "price-summary-item",
        `${item.question} · Correcta: ${item.correctAnswer} (${status})`,
      ));
    }

    completion.append(palitoControl);
    completion.hidden = false;
  }

  image.addEventListener("error", () => {
    image.hidden = true;
    imageFallback.textContent = `Imagen no disponible: ${questions[currentIndex].image}`;
    imageFallback.hidden = false;
  });

  resolveButton.addEventListener("click", () => {
    const item = questions[currentIndex];
    if (item.resolved || item.selectedAnswer === null) {
      return;
    }
    item.resolved = true;
    item.isCorrect = item.selectedAnswer === item.correctAnswer;
    if (item.isCorrect) {
      correctCount += 1;
    }
    renderRound();
  });

  nextButton.addEventListener("click", () => {
    if (!questions[currentIndex].resolved) {
      return;
    }
    if (currentIndex === questions.length - 1) {
      renderCompletion();
      return;
    }
    currentIndex += 1;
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
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS 10 PREGUNTAS";
  }

  return () => container.replaceChildren();
}