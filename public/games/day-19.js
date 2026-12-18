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
  if (game.maxLives !== 6 || !Array.isArray(game.words) || game.words.length !== 5) {
    throw new Error("El ahorcado necesita exactamente cinco palabras y seis vidas.");
  }

  for (const [index, word] of game.words.entries()) {
    if (
      !word
      || typeof word.answer !== "string"
      || typeof word.hint !== "string"
      || (word.answer.trim() && !normalizeWord(word.answer))
    ) {
      throw new Error(`La palabra ${index + 1} necesita una respuesta y una pista.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const words = game.words.map((word) => ({
    answer: normalizeWord(word.answer),
    hint: word.hint.trim(),
    guessedLetters: new Set(),
    wrongLetters: new Set(),
    lives: game.maxLives,
    hintUsed: false,
    status: "playing",
  }));
  const isConfigured = words.every((word) => word.answer && word.hint);
  let wordIndex = 0;
  let totalSolved = 0;
  let totalPalitos = 0;
  let gameFinished = false;

  const shell = createElement("section", "hangman-game");
  const header = createElement("header", "hangman-header");
  const title = createElement("h3", "hangman-title", game.title);
  const description = createElement("p", "hangman-description", game.description);
  const progress = createElement("p", "hangman-progress");
  const palitoControl = createElement("div", "hangman-palito-control");
  const palitoCount = createElement("span", "hangman-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "hangman-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);
  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "hangman-setup",
    "Completa las cinco palabras y sus pistas en public/content/days/day-19.json, dentro de game.words. Se aceptan palabras con espacios y tildes; el teclado mostrará las letras sin tildes.",
  );
  setupMessage.hidden = isConfigured;

  const round = createElement("section", "hangman-round");
  const drawing = createElement("div", "hangman-drawing");
  drawing.setAttribute("role", "img");
  drawing.setAttribute("aria-label", "Ahorcado, sin partes dibujadas");
  const gallows = createElement("div", "hangman-gallows");
  const rope = createElement("span", "hangman-rope");
  const figure = createElement("div", "hangman-figure");
  const head = createElement("span", "hangman-part hangman-head");
  const torso = createElement("span", "hangman-part hangman-torso");
  const leftArm = createElement("span", "hangman-part hangman-left-arm");
  const rightArm = createElement("span", "hangman-part hangman-right-arm");
  const leftLeg = createElement("span", "hangman-part hangman-left-leg");
  const rightLeg = createElement("span", "hangman-part hangman-right-leg");
  figure.append(head, torso, leftArm, rightArm, leftLeg, rightLeg);
  gallows.append(rope, figure);
  drawing.append(gallows);
  const hint = createElement("p", "hangman-hint");
  hint.hidden = true;
  const wordDisplay = createElement("div", "hangman-word");
  wordDisplay.setAttribute("aria-label", "Letras de la palabra");
  const status = createElement("p", "hangman-status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  const keyboard = createElement("div", "hangman-keyboard");
  keyboard.setAttribute("aria-label", "Teclado de letras");
  const hintButton = createElement("button", "video-game-button video-game-button--secondary", "Pedir pista (-1 vida)");
  hintButton.type = "button";
  const nextButton = createElement("button", "video-game-button", "Siguiente palabra →");
  nextButton.type = "button";
  nextButton.hidden = true;
  round.append(drawing, hint, wordDisplay, status, keyboard, hintButton, nextButton);

  const completion = createElement("section", "hangman-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "hangman-title", "¡Ahorcado completado!");
  const completionText = createElement("p", "hangman-final-score");
  completion.append(completionTitle, completionText);
  shell.append(header, setupMessage, round, completion);
  container.replaceChildren(shell);

  const letterButtons = new Map();
  for (const letter of "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ") {
    const button = createElement("button", "hangman-key", letter);
    button.type = "button";
    button.setAttribute("aria-label", `Elegir letra ${letter}`);
    button.addEventListener("click", () => guessLetter(letter));
    letterButtons.set(letter, button);
    keyboard.append(button);
  }

  function getCurrentWord() {
    return words[wordIndex];
  }

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${totalPalitos}`;
    if (gameFinished) {
      completionText.textContent = `Has acertado ${totalSolved} de ${words.length} palabras. Palitos añadidos: ${totalPalitos}.`;
    }
  }

  function render() {
    const word = getCurrentWord();
    const lostLives = game.maxLives - word.lives;
    const bodyParts = [head, torso, leftArm, rightArm, leftLeg, rightLeg];
    bodyParts.forEach((part, index) => {
      part.hidden = index >= lostLives;
    });
    drawing.setAttribute(
      "aria-label",
      `Ahorcado, ${lostLives} de ${game.maxLives} partes dibujadas`,
    );

    wordDisplay.replaceChildren();
    for (const character of word.answer) {
      const characterTile = createElement(
        "span",
        "hangman-letter",
        character === " " ? "\u00a0" : word.guessedLetters.has(character) || word.status !== "playing" ? character : "",
      );
      if (character === " ") {
        characterTile.classList.add("hangman-letter--space");
      }
      wordDisplay.append(characterTile);
    }

    hint.textContent = `Pista: ${word.hint}`;
    hint.hidden = !word.hintUsed;
    hintButton.hidden = word.hintUsed || word.status !== "playing";
    keyboard.hidden = word.status !== "playing";
    nextButton.hidden = word.status === "playing";
    nextButton.textContent = wordIndex === words.length - 1
      ? "Ver resultado final →"
      : "Siguiente palabra →";
    progress.textContent = `PALABRA ${wordIndex + 1} DE ${words.length} · VIDAS: ${word.lives} DE ${game.maxLives} · ACIERTOS: ${totalSolved}`;

    if (word.status === "won") {
      status.textContent = "¡Correcto! Has adivinado la palabra.";
      status.className = "hangman-status hangman-status--success";
    } else if (word.status === "lost") {
      status.textContent = `Se han acabado las vidas. La palabra era ${word.answer}.`;
      status.className = "hangman-status hangman-status--error";
    } else {
      status.textContent = "Elige una letra para probar.";
      status.className = "hangman-status";
    }

    for (const [letter, button] of letterButtons) {
      button.disabled = word.guessedLetters.has(letter) || word.wrongLetters.has(letter) || word.status !== "playing";
      button.classList.toggle("hangman-key--correct", word.guessedLetters.has(letter));
      button.classList.toggle("hangman-key--wrong", word.wrongLetters.has(letter));
    }
  }

  function finishGame() {
    gameFinished = true;
    header.hidden = true;
    round.hidden = true;
    completionText.textContent = `Has acertado ${totalSolved} de ${words.length} palabras. Palitos añadidos: ${totalPalitos}.`;
    completion.append(palitoControl);
    completion.hidden = false;
  }

  function guessLetter(letter) {
    const word = getCurrentWord();
    if (word.status !== "playing" || word.guessedLetters.has(letter) || word.wrongLetters.has(letter)) {
      return;
    }

    if (word.answer.includes(letter)) {
      word.guessedLetters.add(letter);
      const remainingLetters = [...new Set(word.answer.replace(/ /g, ""))]
        .filter((character) => !word.guessedLetters.has(character));
      if (remainingLetters.length === 0) {
        word.status = "won";
        totalSolved += 1;
      }
    } else {
      word.wrongLetters.add(letter);
      word.lives -= 1;
      if (word.lives === 0) {
        word.status = "lost";
      }
    }
    render();
  }

  hintButton.addEventListener("click", () => {
    const word = getCurrentWord();
    if (word.status !== "playing" || word.hintUsed) {
      return;
    }
    word.hintUsed = true;
    word.lives -= 1;
    if (word.lives === 0) {
      word.status = "lost";
    }
    render();
  });

  nextButton.addEventListener("click", () => {
    if (getCurrentWord().status === "playing") {
      return;
    }
    if (wordIndex === words.length - 1) {
      finishGame();
      return;
    }
    wordIndex += 1;
    render();
  });

  palitoButton.addEventListener("click", () => {
    totalPalitos += 1;
    renderPalitos();
  });

  shell.addEventListener("keydown", (event) => {
    if (/^[a-zñ]$/i.test(event.key)) {
      guessLetter(normalizeWord(event.key));
    }
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    render();
  } else {
    round.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS CINCO PALABRAS";
  }

  return () => container.replaceChildren();
}
