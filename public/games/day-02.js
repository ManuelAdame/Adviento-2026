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

function validateGame(game) {
  if (!Array.isArray(game.boards) || game.boards.length !== 2) {
    throw new Error("El juego del día 2 debe tener exactamente dos cuadrículas.");
  }

  for (const [boardIndex, board] of game.boards.entries()) {
    if (
      !Array.isArray(board.syllables)
      || board.syllables.length !== 16
      || board.syllables.some((syllable) => typeof syllable !== "string" || !syllable.trim())
      || !Array.isArray(board.questions)
      || board.questions.length !== 4
    ) {
      throw new Error(`La cuadrícula ${boardIndex + 1} debe tener 16 sílabas y cuatro preguntas.`);
    }

    const answers = board.questions.flatMap((question) => question.answerCells || []);
    const hasValidQuestions = board.questions.every((question) => (
      typeof question.question === "string"
      && question.question.trim()
      && Array.isArray(question.answerCells)
      && question.answerCells.length > 0
      && question.answerCells.every((cell) => Number.isInteger(cell) && cell >= 0 && cell < 16)
      && new Set(question.answerCells).size === question.answerCells.length
    ));
    if (
      !hasValidQuestions
      || answers.length !== 16
      || new Set(answers).size !== 16
      || answers.some((cell) => !Number.isInteger(cell) || cell < 0 || cell > 15)
    ) {
      throw new Error(`Las respuestas de la cuadrícula ${boardIndex + 1} deben usar cada casilla una sola vez.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  let currentBoardIndex = 0;
  let currentQuestionIndex = 0;
  let selectedCells = [];
  let usedCells = new Set();
  let solved = false;

  const shell = createElement("section", "syllable-game");
  const header = createElement("header", "syllable-game-header");
  const title = createElement("h3", "syllable-game-title", game.title);
  const description = createElement("p", "syllable-game-description", game.description);
  const progress = createElement("p", "syllable-game-progress");
  const question = createElement("h4", "syllable-game-question");
  question.tabIndex = -1;
  const board = createElement("div", "syllable-game-board");
  board.setAttribute("aria-label", "Cuadrícula de sílabas. Las casillas vacías ya se han utilizado.");
  const selectedWord = createElement("p", "syllable-game-selected");
  selectedWord.setAttribute("aria-live", "polite");
  const feedback = createElement("p", "syllable-game-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const controls = createElement("div", "syllable-game-controls");
  const clearButton = createElement("button", "video-game-button video-game-button--secondary", "Borrar selección");
  clearButton.type = "button";
  const checkButton = createElement("button", "video-game-button", "Comprobar palabra");
  checkButton.type = "button";
  const nextButton = createElement("button", "video-game-button", "Siguiente pregunta →");
  nextButton.type = "button";
  nextButton.hidden = true;
  controls.append(clearButton, checkButton, nextButton);

  const completion = createElement("div", "syllable-game-completion");
  completion.hidden = true;
  completion.append(
    createElement("span", "video-game-completion-star", "✦"),
    createElement("h4", "syllable-game-title", "¡Has usado todas las sílabas!"),
    createElement("p", "syllable-game-description", "Has completado las dos cuadrículas, te acuerdas bien de todo :). ¡Qué ilusión guapa, te quiero!")
  );

  header.append(title, description, progress);
  shell.append(header, question, board, selectedWord, feedback, controls, completion);
  container.replaceChildren(shell);

  function getCurrentBoard() {
    return game.boards[currentBoardIndex];
  }

  function getCurrentQuestion() {
    return getCurrentBoard().questions[currentQuestionIndex];
  }

  function updateSelection() {
    const currentBoard = getCurrentBoard();
    const selectedWordText = selectedCells
      .map((cell) => currentBoard.syllables[cell])
      .join(" · ");
    selectedWord.textContent = selectedWordText
      ? `Tu palabra: ${selectedWordText}`
      : "Selecciona las sílabas en el orden correcto.";
    checkButton.disabled = selectedCells.length === 0;

    for (const [index, button] of [...board.children].entries()) {
      const isUsed = usedCells.has(index);
      const selectionOrder = selectedCells.indexOf(index);
      const syllable = button.querySelector(".syllable-game-syllable");
      const orderLabel = button.querySelector(".syllable-game-order");
      button.classList.toggle("syllable-game-cell--used", isUsed);
      button.classList.toggle("syllable-game-cell--selected", selectionOrder !== -1);
      button.disabled = isUsed || solved;
      button.setAttribute("aria-pressed", String(selectionOrder !== -1));
      button.setAttribute(
        "aria-label",
        isUsed
          ? `Casilla ${index + 1}, ya utilizada`
          : `Casilla ${index + 1}: ${currentBoard.syllables[index]}`
      );
      syllable.textContent = isUsed ? "" : currentBoard.syllables[index];
      orderLabel.textContent = selectionOrder === -1 ? "" : String(selectionOrder + 1);
    }
  }

  function renderQuestion() {
    const currentBoard = getCurrentBoard();
    selectedCells = [];
    solved = false;
    progress.textContent = `CUADRÍCULA ${currentBoardIndex + 1} DE 2 · PREGUNTA ${currentQuestionIndex + 1} DE 4`;
    question.textContent = getCurrentQuestion().question;
    feedback.textContent = "";
    feedback.classList.remove("syllable-game-feedback--error", "syllable-game-feedback--correct");
    nextButton.hidden = true;
    nextButton.textContent = currentQuestionIndex === 3 && currentBoardIndex === 1
      ? "Terminar el juego ✓"
      : "Siguiente pregunta →";
    board.replaceChildren();

    for (const [index, syllable] of currentBoard.syllables.entries()) {
      const button = createElement("button", "syllable-game-cell");
      const syllableLabel = createElement("span", "syllable-game-syllable", syllable);
      const orderLabel = createElement("span", "syllable-game-order");
      button.type = "button";
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", `Casilla ${index + 1}: ${syllable}`);
      button.append(syllableLabel, orderLabel);
      button.addEventListener("click", () => {
        if (solved || usedCells.has(index)) {
          return;
        }
        const selectedIndex = selectedCells.indexOf(index);
        if (selectedIndex === -1) {
          selectedCells.push(index);
        } else {
          selectedCells.splice(selectedIndex, 1);
        }
        feedback.textContent = "";
        feedback.classList.remove("syllable-game-feedback--error");
        updateSelection();
      });
      board.append(button);
    }

    clearButton.hidden = false;
    checkButton.hidden = false;
    updateSelection();
  }

  clearButton.addEventListener("click", () => {
    selectedCells = [];
    feedback.textContent = "";
    feedback.classList.remove("syllable-game-feedback--error");
    updateSelection();
    board.querySelector(".syllable-game-cell:not(:disabled)")?.focus();
  });

  checkButton.addEventListener("click", () => {
    const answerCells = getCurrentQuestion().answerCells;
    const isCorrect = selectedCells.length === answerCells.length
      && selectedCells.every((cell, index) => cell === answerCells[index]);

    if (!isCorrect) {
      feedback.textContent = "Esa no es la palabra. Prueba otra combinación.";
      feedback.classList.add("syllable-game-feedback--error");
      return;
    }

    solved = true;
    for (const cell of answerCells) {
      usedCells.add(cell);
    }
    selectedCells = [];
    const answer = answerCells.map((cell) => getCurrentBoard().syllables[cell]).join("");
    feedback.textContent = `¡Correcto! La palabra es ${answer}.`;
    feedback.classList.remove("syllable-game-feedback--error");
    feedback.classList.add("syllable-game-feedback--correct");
    checkButton.hidden = true;
    clearButton.hidden = true;
    nextButton.hidden = false;
    updateSelection();
    nextButton.focus();
  });

  nextButton.addEventListener("click", () => {
    if (!solved) {
      return;
    }
    if (currentQuestionIndex < 3) {
      currentQuestionIndex += 1;
    } else if (currentBoardIndex === 0) {
      currentBoardIndex = 1;
      currentQuestionIndex = 0;
      usedCells = new Set();
    } else {
      question.hidden = true;
      board.hidden = true;
      selectedWord.hidden = true;
      feedback.hidden = true;
      controls.hidden = true;
      progress.hidden = true;
      completion.hidden = false;
      return;
    }
    renderQuestion();
    question.focus();
  });

  renderQuestion();
  return () => container.replaceChildren();
}
