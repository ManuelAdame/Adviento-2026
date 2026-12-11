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

function isSafeImagePath(path) {
  return typeof path === "string"
    && path.startsWith("images/day-12/game/")
    && !path.includes("\\")
    && !path.split("/").includes("..");
}

function validateGame(game) {
  if (!Array.isArray(game.puzzles) || game.puzzles.length !== 3) {
    throw new Error("Conecta los 5 necesita exactamente tres imágenes.");
  }

  for (const [puzzleIndex, puzzle] of game.puzzles.entries()) {
    if (
      !puzzle
      || !isSafeImagePath(puzzle.image)
      || !Array.isArray(puzzle.items)
      || puzzle.items.length !== 5
    ) {
      throw new Error(`La imagen ${puzzleIndex + 1} debe tener una ruta y cinco números.`);
    }

    for (const [itemIndex, item] of puzzle.items.entries()) {
      if (
        !item
        || item.id !== itemIndex + 1
        || (typeof item.number !== "string" && typeof item.number !== "number")
        || !String(item.number).trim()
        || typeof item.answer !== "string"
        || (item.acceptedAnswers !== undefined
          && (!Array.isArray(item.acceptedAnswers)
            || item.acceptedAnswers.some((answer) => typeof answer !== "string")))
      ) {
        throw new Error(`El número ${itemIndex + 1} de la imagen ${puzzleIndex + 1} no es válido.`);
      }
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const puzzles = game.puzzles.map((puzzle) => ({
    ...puzzle,
    items: puzzle.items.map((item) => ({
      ...item,
      solved: false,
      acceptedAnswers: new Set(
        [item.answer, ...(item.acceptedAnswers || [])]
          .filter((answer) => answer.trim())
          .map(normalizeAnswer),
      ),
    })),
  }));
  const isConfigured = puzzles.every((puzzle) => (
    puzzle.items.every((item) => item.answer.trim() && item.acceptedAnswers.size > 0)
  ));

  let puzzleIndex = 0;
  let lives = 3;
  let solvedTotal = 0;
  let palitos = 0;
  let selectedItem = null;
  let puzzleFinished = false;
  let gameFinished = false;

  const shell = createElement("section", "connect-five-game");
  const header = createElement("header", "connect-five-header");
  const title = createElement("h3", "connect-five-title", game.title);
  const description = createElement("p", "connect-five-description", game.description);
  const progress = createElement("p", "connect-five-progress");
  const palitoControl = createElement("div", "connect-five-palito-control");
  const palitoCount = createElement("span", "connect-five-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "connect-five-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);
  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "connect-five-setup",
    "Personaliza los cinco números y completa sus respuestas en cada imagen. Guarda las fotos como 01.png, 02.png y 03.png en public/images/day-12/game/. Puedes añadir respuestas alternativas en acceptedAnswers.",
  );
  setupMessage.hidden = isConfigured;

  const puzzle = createElement("section", "connect-five-puzzle");
  const board = createElement("div", "connect-five-board");
  board.setAttribute("role", "group");
  board.setAttribute("aria-label", "Imagen y cinco números relacionados");
  const image = document.createElement("img");
  image.className = "connect-five-image";
  image.alt = "Imagen central del acertijo";
  image.loading = "lazy";
  const imageFallback = createElement("p", "connect-five-image-fallback");
  imageFallback.hidden = true;
  const imageFrame = createElement("div", "connect-five-image-frame");
  imageFrame.append(image, imageFallback);
  let numberButtons = [];

  const answerPanel = createElement("section", "connect-five-answer-panel");
  const selectedLabel = createElement("h4", "connect-five-selected");
  const answerForm = createElement("form", "connect-five-answer-form");
  const input = document.createElement("input");
  input.className = "video-game-input";
  input.type = "text";
  input.autocomplete = "off";
  input.placeholder = "Escribe tu respuesta";
  input.setAttribute("aria-label", "Respuesta para el número seleccionado");
  const submitButton = createElement("button", "video-game-button", "Comprobar");
  submitButton.type = "submit";
  answerForm.append(input, submitButton);
  const feedback = createElement("p", "connect-five-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente imagen →");
  nextButton.type = "button";
  nextButton.hidden = true;
  answerPanel.append(selectedLabel, answerForm, feedback, nextButton);
  puzzle.append(board, answerPanel);

  const completion = createElement("section", "connect-five-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "connect-five-title", "¡Se acabó lo que se daba, a dormir ahora, que mañana nos vemos. OLEEEEEE!");
  const completionMessage = createElement("p", "connect-five-final-score");
  completion.append(completionTitle, completionMessage);

  shell.append(header, setupMessage, puzzle, completion);
  container.replaceChildren(shell);

  function renderProgress() {
    const solvedOnPuzzle = puzzles[puzzleIndex].items.filter((item) => item.solved).length;
    progress.textContent = `IMAGEN ${puzzleIndex + 1} DE ${puzzles.length} · VIDAS ${lives} DE 3 · NÚMEROS: ${solvedOnPuzzle} DE 5`;
  }

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (gameFinished) {
      completionMessage.textContent = `Has conectado ${solvedTotal} de ${puzzles.length * 5} números. Palitos añadidos: ${palitos}.`;
    }
  }

  function renderBoard() {
    for (const { button, item } of numberButtons) {
      const solved = item.solved;
      const revealed = puzzleFinished && !solved && lives === 0;
      button.disabled = puzzleFinished || solved || !isConfigured;
      button.classList.toggle("connect-five-number--solved", solved);
      button.classList.toggle("connect-five-number--selected", selectedItem === item);
      button.classList.toggle("connect-five-number--revealed", revealed);
      button.setAttribute("aria-pressed", String(selectedItem === item));
      button.setAttribute(
        "aria-label",
        solved || revealed
          ? `Número ${item.number}: ${item.answer}`
          : `Número ${item.number}${selectedItem === item ? ", seleccionado" : ""}`,
      );
      button.children[1].textContent = solved || revealed ? item.answer : "";
    }
    renderProgress();
  }

  function finishPuzzle() {
    puzzleFinished = true;
    selectedItem = null;
    answerPanel.hidden = false;
    answerForm.hidden = true;
    nextButton.hidden = false;
    nextButton.textContent = puzzleIndex === puzzles.length - 1
      ? "Ver resultado final →"
      : "Siguiente imagen →";
    if (lives === 0) {
      selectedLabel.textContent = "Se han acabado las vidas";
      feedback.textContent = "Estas eran las respuestas que faltaban. Vamos con la siguiente imagen.";
      feedback.className = "connect-five-feedback connect-five-feedback--error";
    } else {
      selectedLabel.textContent = "¡Los cinco números conectados!";
      feedback.textContent = "¡Has encontrado las cinco relaciones! Cuando quieras, pasa a la siguiente imagen.";
      feedback.className = "connect-five-feedback connect-five-feedback--success";
    }
    renderBoard();
  }

  function renderPuzzle() {
    const currentPuzzle = puzzles[puzzleIndex];
    lives = 3;
    selectedItem = null;
    puzzleFinished = false;
    answerPanel.hidden = true;
    answerForm.hidden = false;
    nextButton.hidden = true;
    feedback.textContent = "";
    feedback.className = "connect-five-feedback";
    image.hidden = false;
    imageFallback.hidden = true;
    image.src = currentPuzzle.image;
    image.onerror = () => {
      image.hidden = true;
      imageFallback.textContent = `Añade la imagen en ${currentPuzzle.image}`;
      imageFallback.hidden = false;
    };
    numberButtons = currentPuzzle.items.map((item, index) => {
      const button = createElement("button", `connect-five-number connect-five-number--${index + 1}`);
      const number = createElement("span", "connect-five-number-label", String(item.number));
      const answer = createElement("span", "connect-five-answer-reveal");
      button.type = "button";
      button.append(number, answer);
      button.addEventListener("click", () => {
        if (puzzleFinished || item.solved) {
          return;
        }
        selectedItem = item;
        selectedLabel.textContent = `¿Qué relación tiene el ${item.number} con la imagen?`;
        answerForm.hidden = false;
        input.value = "";
        feedback.textContent = "";
        feedback.className = "connect-five-feedback";
        answerPanel.hidden = false;
        input.focus();
      });
      return { button, item };
    });
    board.replaceChildren(imageFrame, ...numberButtons.map(({ button }) => button));
    renderBoard();
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!selectedItem || puzzleFinished || gameFinished) {
      return;
    }
    const guess = normalizeAnswer(input.value);
    if (!guess) {
      feedback.textContent = "Escribe una respuesta para el número seleccionado.";
      feedback.className = "connect-five-feedback connect-five-feedback--error";
      input.focus();
      return;
    }

    if (selectedItem.acceptedAnswers.has(guess)) {
      selectedItem.solved = true;
      solvedTotal += 1;
      selectedLabel.textContent = "¡Respuesta correcta!";
      feedback.textContent = `¡Correcto! ${selectedItem.answer} conecta el número ${selectedItem.number} con la imagen.`;
      feedback.className = "connect-five-feedback connect-five-feedback--success";
      selectedItem = null;
      input.value = "";
      answerForm.hidden = true;
      answerPanel.hidden = false;
      renderBoard();
      if (puzzles[puzzleIndex].items.every((item) => item.solved)) {
        finishPuzzle();
      }
      return;
    }

    lives -= 1;
    feedback.textContent = lives === 0
      ? "No es correcto. Se han acabado las tres vidas de esta imagen."
      : `No es correcto. Te ${lives === 1 ? "queda" : "quedan"} ${lives} ${lives === 1 ? "vida" : "vidas"} para esta imagen.`;
    feedback.className = "connect-five-feedback connect-five-feedback--error";
    input.value = "";
    if (lives === 0) {
      finishPuzzle();
      return;
    }
    renderBoard();
    input.focus();
  });

  nextButton.addEventListener("click", () => {
    if (!puzzleFinished) {
      return;
    }
    if (puzzleIndex === puzzles.length - 1) {
      gameFinished = true;
      header.hidden = true;
      puzzle.hidden = true;
      completionMessage.textContent = `Has conectado ${solvedTotal} de ${puzzles.length * 5} números. Palitos añadidos: ${palitos}.`;
      completion.append(palitoControl);
      completion.hidden = false;
      return;
    }
    puzzleIndex += 1;
    renderPuzzle();
  });

  palitoButton.addEventListener("click", () => {
    palitos += 1;
    renderPalitos();
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    renderPuzzle();
    renderPalitos();
  } else {
    puzzle.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN RESPUESTAS PARA CONFIGURAR LAS TRES IMÁGENES";
  }

  return () => container.replaceChildren();
}
