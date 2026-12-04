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

function normalizeWord(value) {
  const enye = "\uE000";
  return value
    .toLocaleUpperCase("es")
    .replace(/Ñ/g, enye)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(new RegExp(enye, "g"), "Ñ")
    .replace(/[^A-ZÑ]/g, "");
}

function validateGame(game) {
  if (
    game.maxAttempts !== 6
    || !Array.isArray(game.words)
    || game.words.length !== 5
  ) {
    throw new Error("El Wordle debe tener cinco palabras y seis intentos por palabra.");
  }

  for (const [index, word] of game.words.entries()) {
    if (
      !word
      || typeof word.answer !== "string"
      || normalizeWord(word.answer).length !== 5
      || typeof word.hint !== "string"
      || !word.hint.trim()
    ) {
      throw new Error(`La palabra ${index + 1} del Wordle necesita cinco letras y una pista.`);
    }
  }
}

function getFeedback(guess, answer) {
  const feedback = Array(guess.length).fill("absent");
  const remaining = new Map();

  for (let index = 0; index < guess.length; index += 1) {
    if (guess[index] === answer[index]) {
      feedback[index] = "correct";
    } else {
      remaining.set(answer[index], (remaining.get(answer[index]) || 0) + 1);
    }
  }

  for (let index = 0; index < guess.length; index += 1) {
    if (feedback[index] !== "correct" && remaining.has(guess[index])) {
      feedback[index] = "present";
      remaining.set(guess[index], remaining.get(guess[index]) - 1);
      if (remaining.get(guess[index]) === 0) {
        remaining.delete(guess[index]);
      }
    }
  }

  return feedback;
}

export async function mountGame(container, game) {
  validateGame(game);
  const words = game.words.map((word) => ({
    answer: normalizeWord(word.answer),
    hint: word.hint.trim(),
    guesses: [],
    solved: false,
    hintRequested: false,
  }));
  let wordIndex = 0;
  let currentGuess = "";

  const shell = createElement("section", "wordle-game");
  shell.tabIndex = -1;
  const header = createElement("header", "wordle-game-header");
  const title = createElement("h3", "wordle-game-title", game.title);
  const description = createElement("p", "wordle-game-description", game.description);
  const progress = createElement("p", "wordle-game-progress");
  const hintControls = createElement("div", "wordle-hint-controls");
  const hintButton = createElement("button", "video-game-button video-game-button--secondary", "Pedir pista");
  hintButton.type = "button";
  const hintText = createElement("p", "wordle-hint-text");
  hintText.hidden = true;
  hintControls.append(hintButton, hintText);

  const board = createElement("div", "wordle-board");
  board.setAttribute("role", "grid");
  board.setAttribute("aria-label", "Cuadrícula de intentos del Wordle");
  const status = createElement("p", "wordle-status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  const keyboard = createElement("div", "wordle-keyboard");
  keyboard.setAttribute("aria-label", "Teclado del Wordle");
  const keyboardRows = [];
  const keyButtons = new Map();

  function makeKeyboardButton(key, label, className = "") {
    const button = createElement("button", `wordle-key ${className}`.trim(), label);
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.addEventListener("click", () => handleKey(key));
    if (key.length === 1) {
      keyButtons.set(key, button);
    }
    return button;
  }

  for (const letters of ["QWERTYUIOP", "ASDFGHJKL"]) {
    const row = createElement("div", "wordle-keyboard-row");
    for (const letter of letters) {
      row.append(makeKeyboardButton(letter, letter));
    }
    keyboardRows.push(row);
  }

  const bottomRow = createElement("div", "wordle-keyboard-row wordle-keyboard-row--bottom");
  bottomRow.append(makeKeyboardButton("ENTER", "Enter", "wordle-key--wide"));
  for (const letter of "ÑZXCVBNM") {
    bottomRow.append(makeKeyboardButton(letter, letter));
  }
  bottomRow.append(makeKeyboardButton("BACKSPACE", "⌫", "wordle-key--wide"));
  keyboardRows.push(bottomRow);
  keyboard.append(...keyboardRows);

  const nextButton = createElement("button", "video-game-button", "Siguiente palabra →");
  nextButton.type = "button";
  nextButton.hidden = true;
  const completion = createElement("div", "wordle-completion");
  completion.hidden = true;
  const completionHeading = createElement("h4", "wordle-game-title", "¡Wordle completado!");
  const completionText = createElement("p", "wordle-game-description");
  completion.append(
    createElement("span", "video-game-completion-star", "✦"),
    completionHeading,
    completionText,
  );

  header.append(title, description, progress);
  shell.append(header, hintControls, board, status, keyboard, nextButton, completion);
  container.replaceChildren(shell);

  function isRoundFinished(word) {
    return word.solved || word.guesses.length >= game.maxAttempts;
  }

  function updateKeyboard() {
    const word = words[wordIndex];
    const letterStates = new Map();
    for (const guess of word.guesses) {
      for (let index = 0; index < guess.letters.length; index += 1) {
        const letter = guess.letters[index];
        const feedback = guess.feedback[index];
        const priority = { absent: 1, present: 2, correct: 3 };
        if (!letterStates.has(letter) || priority[feedback] > priority[letterStates.get(letter)]) {
          letterStates.set(letter, feedback);
        }
      }
    }

    for (const [letter, button] of keyButtons) {
      button.classList.remove("wordle-key--absent", "wordle-key--present", "wordle-key--correct");
      const state = letterStates.get(letter);
      if (state) {
        button.classList.add(`wordle-key--${state}`);
      }
    }
  }

  function renderBoard() {
    const word = words[wordIndex];
    board.replaceChildren();

    for (let rowIndex = 0; rowIndex < game.maxAttempts; rowIndex += 1) {
      const row = createElement("div", "wordle-board-row");
      row.setAttribute("role", "row");
      const pastGuess = word.guesses[rowIndex];
      const letters = pastGuess ? [...pastGuess.letters] : rowIndex === word.guesses.length
        ? [...currentGuess]
        : [];

      for (let columnIndex = 0; columnIndex < 5; columnIndex += 1) {
        const tile = createElement("div", "wordle-tile", letters[columnIndex] || "");
        tile.setAttribute("role", "gridcell");
        tile.setAttribute("aria-label", letters[columnIndex]
          ? `Intento ${rowIndex + 1}, casilla ${columnIndex + 1}: ${letters[columnIndex]}`
          : `Intento ${rowIndex + 1}, casilla ${columnIndex + 1}, vacía`);
        if (pastGuess) {
          tile.classList.add(`wordle-tile--${pastGuess.feedback[columnIndex]}`);
        } else if (rowIndex === word.guesses.length && letters[columnIndex]) {
          tile.classList.add("wordle-tile--filled");
        }
        row.append(tile);
      }
      board.append(row);
    }
  }

  function renderRound() {
    if (wordIndex >= words.length) {
      return;
    }
    const word = words[wordIndex];
    const finished = isRoundFinished(word);
    const attemptNumber = finished ? word.guesses.length : word.guesses.length + 1;
    progress.textContent = `PALABRA ${wordIndex + 1} DE ${words.length} · INTENTO ${attemptNumber} DE ${game.maxAttempts}`;
    hintText.textContent = `Pista: ${word.hint}`;
    hintText.hidden = !word.hintRequested;
    hintButton.hidden = word.hintRequested || finished;
    board.hidden = finished;
    keyboard.hidden = finished;
    nextButton.hidden = !finished;
    nextButton.textContent = wordIndex === words.length - 1 ? "Ver resultado final →" : "Siguiente palabra →";

    if (word.solved) {
      status.textContent = `¡Correcto! Has encontrado ${word.answer}.`;
      status.className = "wordle-status wordle-status--success";
    } else if (word.guesses.length >= game.maxAttempts) {
      status.textContent = `Se han acabado los intentos. La palabra era ${word.answer}.`;
      status.className = "wordle-status wordle-status--error";
    } else {
      status.textContent = `Escribe una palabra de cinco letras. Te quedan ${game.maxAttempts - word.guesses.length} intentos.`;
      status.className = "wordle-status";
    }

    renderBoard();
    updateKeyboard();
  }

  function finishGame() {
    const solvedCount = words.filter((word) => word.solved).length;
    header.hidden = true;
    hintControls.hidden = true;
    board.hidden = true;
    status.hidden = true;
    keyboard.hidden = true;
    nextButton.hidden = true;
  completionText.textContent = `Has acertado ${solvedCount} de ${words.length} palabras. Ayer te quedaste dormida pero era para hoy acertarlas todas ee ;). Que ilusión!!`;
    completion.hidden = false;
  }

  function submitGuess() {
    const word = words[wordIndex];
    if (isRoundFinished(word)) {
      return;
    }
    if (currentGuess.length !== 5) {
      status.textContent = "La palabra debe tener cinco letras.";
      status.className = "wordle-status wordle-status--error";
      return;
    }

    const feedback = getFeedback(currentGuess, word.answer);
    word.guesses.push({ letters: currentGuess, feedback });
    word.solved = currentGuess === word.answer;
    currentGuess = "";
    renderRound();
  }

  function handleKey(key) {
    if (wordIndex >= words.length || isRoundFinished(words[wordIndex])) {
      return;
    }
    if (key === "ENTER") {
      submitGuess();
      return;
    }
    if (key === "BACKSPACE") {
      currentGuess = currentGuess.slice(0, -1);
    } else if (key.length === 1 && currentGuess.length < 5) {
      currentGuess += key;
    }
    renderBoard();
  }

  hintButton.addEventListener("click", () => {
    words[wordIndex].hintRequested = true;
    hintButton.hidden = true;
    hintText.hidden = false;
    shell.focus();
  });

  nextButton.addEventListener("click", () => {
    if (wordIndex === words.length - 1) {
      finishGame();
      return;
    }
    wordIndex += 1;
    currentGuess = "";
    renderRound();
  });

  shell.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleKey("ENTER");
    } else if (event.key === "Backspace") {
      event.preventDefault();
      handleKey("BACKSPACE");
    } else if (event.key.length === 1 && /^[a-zñ]$/i.test(event.key)) {
      event.preventDefault();
      handleKey(normalizeWord(event.key));
    }
  });

  renderRound();
  shell.focus();
  return () => container.replaceChildren();
}
