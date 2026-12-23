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

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function validateGame(game) {
  const maxLives = game.maxLives ?? 3;
  if (!Number.isInteger(maxLives) || maxLives < 1) {
    throw new Error("maxLives debe ser un número entero mayor o igual que 1.");
  }

  if (!Array.isArray(game.cells) || game.cells.length !== 25) {
    throw new Error("Conecta las respuestas necesita exactamente 25 casillas (tablero 5x5).");
  }

  for (const [index, cell] of game.cells.entries()) {
    if (
      !cell
      || typeof cell.question !== "string"
      || typeof cell.answer !== "string"
    ) {
      throw new Error(`La casilla ${index + 1} necesita un texto de pregunta y otro de respuesta.`);
    }
  }
}

function createStyles() {
  const style = document.createElement("style");
  style.textContent = `
    .connect-game {
      display: flex;
      flex-direction: column;
      gap: 1.15rem;
    }
    .connect-header {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .connect-status-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
    }
    .connect-progress {
      font-size: 0.85rem;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.82;
      margin: 0;
    }
    .connect-lives {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }
    .connect-question-box {
      padding: 1rem 1.25rem;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.18);
      text-align: center;
    }
    .connect-question-label {
      display: block;
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      opacity: 0.75;
      margin-bottom: 0.35rem;
    }
    .connect-question-text {
      margin: 0;
      font-size: 1.25rem;
      line-height: 1.35;
    }
    .connect-feedback {
      margin: 0;
      min-height: 1.4em;
      text-align: center;
      font-weight: 600;
      font-size: 0.95rem;
    }
    .connect-feedback--ok {
      color: #6ee7b7;
    }
    .connect-feedback--error {
      color: #fca5a5;
    }
    .connect-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 0.55rem;
    }
    .connect-cell {
      min-height: 76px;
      padding: 0.5rem 0.4rem;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.22);
      background: rgba(255, 255, 255, 0.06);
      color: inherit;
      font: inherit;
      font-size: 0.88rem;
      font-weight: 600;
      line-height: 1.2;
      text-align: center;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      word-break: break-word;
      transition: transform 0.12s ease, background-color 0.18s ease, border-color 0.18s ease;
    }
    .connect-cell:hover:not(:disabled) {
      transform: translateY(-2px);
      background: rgba(255, 255, 255, 0.14);
      border-color: rgba(255, 255, 255, 0.45);
    }
    .connect-cell:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 2px;
    }
    .connect-cell--correct {
      background: rgba(46, 204, 113, 0.25);
      border-color: rgba(46, 204, 113, 0.75);
      cursor: default;
      opacity: 0.92;
    }
    .connect-cell--wrong {
      background: rgba(231, 76, 60, 0.35);
      border-color: rgba(231, 76, 60, 0.85);
      animation: connect-shake 0.28s ease;
    }
    @keyframes connect-shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-4px); }
      75% { transform: translateX(4px); }
    }
    .connect-completion {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.9rem;
      text-align: center;
      padding: 1.25rem;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.16);
    }
    @media (max-width: 600px) {
      .connect-grid {
        gap: 0.35rem;
      }
      .connect-cell {
        min-height: 62px;
        font-size: 0.75rem;
        padding: 0.35rem 0.25rem;
      }
    }
  `;
  return style;
}

export async function mountGame(container, game) {
  validateGame(game);

  const maxLives = game.maxLives ?? 3;
  const shuffleBoard = Boolean(game.shuffleBoard);
  const shuffleQuestions = game.shuffleQuestions !== false;

  const baseCells = game.cells.map((cell, index) => ({
    id: index,
    question: cell.question.trim(),
    answer: cell.answer.trim(),
  }));

  const isConfigured = baseCells.every((cell) => cell.question && cell.answer);

  let boardCells = [];
  let questionQueue = [];
  let currentQuestionIndex = 0;
  let lives = maxLives;
  let solvedIds = new Set();
  let gameEnded = false;
  let palitos = 0;

  const shell = createElement("section", "connect-game");
  const styles = createStyles();

  const header = createElement("header", "connect-header");
  const title = createElement("h3", "price-title", game.title);
  const description = createElement("p", "price-description", game.description);

  const statusBar = createElement("div", "connect-status-bar");
  const progress = createElement("p", "connect-progress");
  const livesDisplay = createElement("p", "connect-lives");
  livesDisplay.setAttribute("aria-live", "polite");
  statusBar.append(progress, livesDisplay);

  // Sistema de palitos (misma estructura y clases que day-17.js)
  const palitoControl = createElement("div", "price-palito-control");
  const palitoCount = createElement("span", "price-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "price-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);

  header.append(title, description, statusBar, palitoControl);

  const setupMessage = createElement(
    "p",
    "price-setup",
    "Completa las 25 preguntas y respuestas en public/content/days/day-23.json.",
  );
  setupMessage.hidden = isConfigured;

  const playArea = createElement("div", "connect-game");

  const questionBox = createElement("section", "connect-question-box");
  const questionLabel = createElement("span", "connect-question-label");
  const questionText = createElement("h4", "connect-question-text");
  questionBox.append(questionLabel, questionText);

  const feedback = createElement("p", "connect-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");

  const grid = createElement("div", "connect-grid");
  grid.setAttribute("role", "grid");

  playArea.append(questionBox, feedback, grid);

  const completion = createElement("section", "connect-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "price-title");
  const completionScore = createElement("p", "price-final-score");
  const retryButton = createElement("button", "video-game-button", "Jugar otra vez");
  retryButton.type = "button";
  completion.append(completionTitle, completionScore, retryButton);

  shell.append(styles, header, setupMessage, playArea, completion);
  container.replaceChildren(shell);

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (!completion.hidden) {
      updateCompletionText();
    }
  }

  function renderLives() {
    const hearts = "❤️".repeat(lives) + "🖤".repeat(maxLives - lives);
    livesDisplay.textContent = `Vidas: ${hearts}`;
  }

  function updateCompletionText() {
    const won = solvedIds.size === baseCells.length;
    completionTitle.textContent = won
      ? "¡Tablero completado! Has conectado todas las respuestas."
      : "¡Te has quedado sin vidas!";
    completionScore.textContent = `Aciertos: ${solvedIds.size} de ${baseCells.length} · Vidas restantes: ${lives} · Palitos añadidos: ${palitos}.`;
  }

  function renderCurrentQuestion() {
    const current = questionQueue[currentQuestionIndex];
    progress.textContent = `PREGUNTA ${currentQuestionIndex + 1} DE ${questionQueue.length} · ACIERTOS: ${solvedIds.size}/${baseCells.length}`;
    questionLabel.textContent = `Pregunta ${currentQuestionIndex + 1} de ${questionQueue.length}`;
    questionText.textContent = current.question;
    renderLives();
  }

  function finishGame() {
    gameEnded = true;
    playArea.hidden = true;
    updateCompletionText();
    completion.append(palitoControl);
    completion.hidden = false;
  }

  function handleCellClick(cell, button) {
    if (gameEnded || solvedIds.has(cell.id)) {
      return;
    }

    const currentQuestion = questionQueue[currentQuestionIndex];

    if (cell.id === currentQuestion.id) {
      solvedIds.add(cell.id);
      button.disabled = true;
      button.classList.remove("connect-cell--wrong");
      button.classList.add("connect-cell--correct");
      button.setAttribute("aria-pressed", "true");

      feedback.textContent = `¡Correcto! "${cell.answer}"`;
      feedback.className = "connect-feedback connect-feedback--ok";

      if (solvedIds.size === baseCells.length) {
        finishGame();
        return;
      }

      currentQuestionIndex += 1;
      renderCurrentQuestion();
    } else {
      lives -= 1;
      renderLives();

      button.classList.remove("connect-cell--wrong");
      void button.offsetWidth;
      button.classList.add("connect-cell--wrong");
      setTimeout(() => button.classList.remove("connect-cell--wrong"), 450);

      if (lives <= 0) {
        feedback.textContent = "Has fallado y te has quedado sin vidas.";
        feedback.className = "connect-feedback connect-feedback--error";
        finishGame();
        return;
      }

      feedback.textContent = `Ups, esa no era. Te ${lives === 1 ? "queda 1 vida" : `quedan ${lives} vidas`}.`;
      feedback.className = "connect-feedback connect-feedback--error";
    }
  }

  function startNewGame() {
    boardCells = shuffleBoard ? shuffleArray(baseCells) : [...baseCells];
    questionQueue = shuffleQuestions ? shuffleArray(baseCells) : [...baseCells];
    currentQuestionIndex = 0;
    lives = maxLives;
    solvedIds = new Set();
    gameEnded = false;

    header.append(palitoControl);
    playArea.hidden = false;
    completion.hidden = true;
    feedback.textContent = "";
    feedback.className = "connect-feedback";

    grid.replaceChildren();
    for (const cell of boardCells) {
      const button = createElement("button", "connect-cell", cell.answer);
      button.type = "button";
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => handleCellClick(cell, button));
      grid.append(button);
    }

    renderCurrentQuestion();
    renderPalitos();
  }

  retryButton.addEventListener("click", startNewGame);

  palitoButton.addEventListener("click", () => {
    palitos += 1;
    renderPalitos();
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    startNewGame();
  } else {
    playArea.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS 25 CASILLAS";
  }

  return () => container.replaceChildren();
}