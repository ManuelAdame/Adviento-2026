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
  if (!Array.isArray(game.cells) || game.cells.length !== 25) {
    throw new Error("El logic game del día 8 necesita exactamente 25 casillas.");
  }

  for (const [index, cell] of game.cells.entries()) {
    if (
      !cell
      || cell.id !== index + 1
      || typeof cell.answer !== "string"
      || typeof cell.clue !== "string"
      || (cell.acceptedAnswers !== undefined
        && (!Array.isArray(cell.acceptedAnswers)
          || cell.acceptedAnswers.some((answer) => typeof answer !== "string")))
    ) {
      throw new Error(`La casilla ${index + 1} debe tener un número, una respuesta y una pista.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const cells = game.cells.map((cell) => ({
    ...cell,
    acceptedAnswers: new Set(
      [cell.answer, ...(cell.acceptedAnswers || [])]
        .filter((answer) => answer.trim())
        .map(normalizeAnswer),
    ),
    solved: cell.id === 1,
  }));
  const isConfigured = cells.every((cell) => cell.answer.trim() && cell.clue.trim());
  let lives = 3;
  let selectedCell = null;
  let gameState = "playing";

  const shell = createElement("section", "logic-game");
  const header = createElement("header", "logic-game-header");
  const title = createElement("h3", "logic-game-title", game.title);
  const description = createElement("p", "logic-game-description", game.description);
  const status = createElement("div", "logic-game-status");
  const livesLabel = createElement("p", "logic-game-lives");
  const progress = createElement("p", "logic-game-progress");
  status.append(livesLabel, progress);

  const setupMessage = createElement(
    "p",
    "logic-game-setup",
    "La plantilla está lista. Completa las 25 respuestas y pistas en el contenido del día 8 para activar la partida.",
  );
  setupMessage.hidden = isConfigured;

  const board = createElement("div", "logic-game-board");
  board.setAttribute("role", "group");
  board.setAttribute("aria-label", "Tablero de lógica de 5 por 5");

  const answerPanel = createElement("section", "logic-game-answer-panel");
  const selectedLabel = createElement("h4", "logic-game-selected");
  const answerForm = createElement("form", "logic-game-answer-form");
  const answerInput = createElement("input", "video-game-input");
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.placeholder = "Escribe tu respuesta";
  answerInput.setAttribute("aria-label", "Respuesta para la casilla seleccionada");
  const submitButton = createElement("button", "video-game-button", "Comprobar");
  submitButton.type = "submit";
  answerForm.append(answerInput, submitButton);
  const feedback = createElement("p", "logic-game-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const restartButton = createElement("button", "video-game-button", "Empezar de nuevo");
  restartButton.type = "button";
  restartButton.hidden = true;
  answerPanel.append(selectedLabel, answerForm, feedback, restartButton);
  answerPanel.hidden = true;

  header.append(title, description);
  shell.append(header, status, setupMessage, board, answerPanel);
  container.replaceChildren(shell);

  const cellButtons = cells.map((cell) => {
    const button = createElement("button", "logic-game-cell");
    const number = createElement("span", "logic-game-cell-number", String(cell.id));
    const clue = createElement("span", "logic-game-cell-clue");
    button.type = "button";
    button.append(number, clue);
    button.addEventListener("click", () => {
      if (gameState !== "playing" || cell.solved) {
        return;
      }
      selectedCell = cell;
      selectedLabel.textContent = `Casilla ${cell.id}`;
      answerInput.value = "";
      answerForm.hidden = false;
      feedback.textContent = "";
      feedback.className = "logic-game-feedback";
      answerPanel.hidden = false;
      answerInput.focus();
    });
    board.append(button);
    return button;
  });

  function render() {
    const solvedCount = cells.filter((cell) => cell.solved).length;
    livesLabel.textContent = `Vidas: ${lives} de 3`;
    progress.textContent = `CASILLAS RESUELTAS: ${solvedCount} DE ${cells.length}`;

    for (const [index, cell] of cells.entries()) {
      const button = cellButtons[index];
      button.disabled = !isConfigured || gameState !== "playing" || cell.solved;
      button.classList.toggle("logic-game-cell--solved", cell.solved);
      button.classList.toggle("logic-game-cell--pre-solved", cell.id === 1 && cell.solved);
      button.classList.toggle("logic-game-cell--selected", selectedCell === cell);
      button.children[0].textContent = cell.solved
        ? `${cell.id} · ${cell.answer}`
        : String(cell.id);
      button.setAttribute(
        "aria-label",
        cell.solved
          ? `Casilla ${cell.id}, ya resuelta. Pista: ${cell.clue}`
          : `Casilla ${cell.id}, sin resolver`,
      );
      button.setAttribute("aria-pressed", String(selectedCell === cell));
      button.children[1].textContent = cell.solved ? cell.clue : "";
    }

    if (gameState === "lost") {
      answerForm.hidden = true;
      selectedLabel.textContent = "Partida terminada";
      feedback.textContent = "Te has quedado sin vidas. Vuelve a empezar para intentarlo de nuevo.";
      feedback.className = "logic-game-feedback logic-game-feedback--error";
      restartButton.hidden = false;
      answerPanel.hidden = false;
    } else if (gameState === "won") {
      answerForm.hidden = true;
      selectedLabel.textContent = "¡Tablero completado!";
      feedback.textContent = "¡Has resuelto las 25 casillas! Perdón por maltratar esa cabeza, pero seguro que ya está bien carburada ;).";
      feedback.className = "logic-game-feedback logic-game-feedback--success";
      restartButton.hidden = false;
      answerPanel.hidden = false;
    } else if (selectedCell) {
      answerForm.hidden = false;
      restartButton.hidden = true;
      answerPanel.hidden = false;
    } else if (solvedCount > 0) {
      answerForm.hidden = true;
      restartButton.hidden = true;
      selectedLabel.textContent = "Pista descubierta";
      answerPanel.hidden = false;
    } else {
      answerPanel.hidden = true;
    }
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!selectedCell || gameState !== "playing") {
      return;
    }

    const answer = normalizeAnswer(answerInput.value);
    if (!answer) {
      feedback.textContent = "Escribe una respuesta para esta casilla.";
      feedback.className = "logic-game-feedback logic-game-feedback--error";
      answerInput.focus();
      return;
    }

    if (selectedCell.acceptedAnswers.has(answer)) {
      selectedCell.solved = true;
      feedback.textContent = `¡Correcto! La pista de la casilla ${selectedCell.id} ya está descubierta.`;
      feedback.className = "logic-game-feedback logic-game-feedback--success";
      selectedCell = null;
      selectedLabel.textContent = "¡Respuesta correcta!";
      answerForm.hidden = true;
      if (cells.every((cell) => cell.solved)) {
        gameState = "won";
      } else {
        answerPanel.hidden = false;
      }
      render();
      return;
    }

    lives -= 1;
    feedback.textContent = `No es correcto. Te ${lives === 1 ? "queda" : "quedan"} ${lives} ${lives === 1 ? "vida" : "vidas"}.`;
    feedback.className = "logic-game-feedback logic-game-feedback--error";
    answerInput.value = "";
    if (lives === 0) {
      gameState = "lost";
    }
    render();
    if (gameState === "playing") {
      answerInput.focus();
    }
  });

  restartButton.addEventListener("click", () => {
    lives = 3;
    selectedCell = null;
    gameState = "playing";
    for (const cell of cells) {
      cell.solved = cell.id === 1;
    }
    answerInput.value = "";
    feedback.textContent = "";
    feedback.className = "logic-game-feedback";
    answerForm.hidden = false;
    render();
  });

  render();
  return () => container.replaceChildren();
}
