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
  if (!Array.isArray(game.characters) || game.characters.length !== 5) {
    throw new Error("El juego ¿Quién soy? necesita exactamente cinco personajes.");
  }

  for (const [index, character] of game.characters.entries()) {
    if (
      !character
      || typeof character.answer !== "string"
      || !character.answer.trim()
      || (character.acceptedAnswers !== undefined
        && (!Array.isArray(character.acceptedAnswers)
          || character.acceptedAnswers.some((answer) => typeof answer !== "string" || !answer.trim())))
      || !Array.isArray(character.clues)
      || character.clues.length !== 5
      || character.clues.some((clue) => typeof clue !== "string" || !clue.trim())
    ) {
      throw new Error(`El personaje ${index + 1} necesita una respuesta y exactamente cinco pistas.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const characters = game.characters.map((character) => ({
    answer: character.answer.trim(),
    acceptedAnswers: new Set(
      [character.answer, ...(character.acceptedAnswers || [])].map(normalizeAnswer),
    ),
    clues: character.clues.map((clue) => clue.trim()),
    clueIndex: 0,
    points: 0,
    solved: false,
    failed: false,
  }));
  let currentCharacter = 0;
  let totalPoints = 0;

  const shell = createElement("section", "who-am-i-game");
  const header = createElement("header", "who-am-i-header");
  const title = createElement("h3", "who-am-i-title", game.title);
  const description = createElement("p", "who-am-i-description", game.description);
  const progress = createElement("p", "who-am-i-progress");
  const clueProgress = createElement("p", "who-am-i-clue-progress");
  const clueHistory = createElement("ol", "who-am-i-clue-history");
  clueHistory.setAttribute("aria-live", "polite");
  const answerForm = createElement("form", "who-am-i-answer-form");
  const answerInput = createElement("input", "video-game-input");
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.placeholder = "¿Quién soy?";
  answerInput.setAttribute("aria-label", "Escribe el nombre del personaje");
  const submitButton = createElement("button", "video-game-button", "Comprobar");
  submitButton.type = "submit";
  answerForm.append(answerInput, submitButton);
  const feedback = createElement("p", "who-am-i-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const controls = createElement("div", "who-am-i-controls");
  const passButton = createElement("button", "video-game-button video-game-button--secondary", "Pasar a la siguiente pista");
  passButton.type = "button";
  const nextButton = createElement("button", "video-game-button", "Siguiente personaje →");
  nextButton.type = "button";
  nextButton.hidden = true;
  controls.append(passButton, nextButton);

  const completion = createElement("section", "who-am-i-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "who-am-i-title", "¡Fin del juego!");
  const totalScore = createElement("p", "who-am-i-total");
  const summary = createElement("ol", "who-am-i-summary");
  completion.append(
    createElement("span", "video-game-completion-star", "✦"),
    completionTitle,
    totalScore,
    summary,
  );

  header.append(title, description, progress);
  shell.append(header, clueProgress, clueHistory, answerForm, feedback, controls, completion);
  container.replaceChildren(shell);

  function isFinished(character) {
    return character.solved || character.failed;
  }

  function updateControls(character) {
    const finished = isFinished(character);
    answerForm.hidden = finished;
    passButton.hidden = finished;
    nextButton.hidden = !finished;
    nextButton.textContent = currentCharacter === characters.length - 1
      ? "Ver puntuación final →"
      : "Siguiente personaje →";
  }

  function renderCharacter() {
    const character = characters[currentCharacter];
    progress.textContent = `PERSONAJE ${currentCharacter + 1} DE ${characters.length}`;
    const cluePoints = 5 - character.clueIndex;
    clueProgress.textContent = `PISTA ${character.clueIndex + 1} DE ${character.clues.length} · ${cluePoints} ${cluePoints === 1 ? "PUNTO" : "PUNTOS"}`;
    if (clueHistory.dataset.characterIndex !== String(currentCharacter)) {
      clueHistory.replaceChildren();
      clueHistory.dataset.characterIndex = String(currentCharacter);
    }
    while (clueHistory.children.length <= character.clueIndex) {
      const clueIndex = clueHistory.children.length;
      const clueItem = createElement("li", "who-am-i-clue");
      clueItem.append(
        createElement("span", "who-am-i-clue-label", `Pista ${clueIndex + 1}`),
        createElement("p", "", character.clues[clueIndex]),
      );
      clueHistory.append(clueItem);
    }
    answerInput.value = "";
    feedback.textContent = "";
    feedback.className = "who-am-i-feedback";
    updateControls(character);
  }

  function revealRemainingClues(character) {
    while (clueHistory.children.length < character.clues.length) {
      const clueIndex = clueHistory.children.length;
      const clueItem = createElement("li", "who-am-i-clue who-am-i-clue--extra");
      clueItem.append(
        createElement("span", "who-am-i-clue-label", `Pista ${clueIndex + 1} · extra`),
        createElement("p", "", character.clues[clueIndex]),
      );
      clueHistory.append(clueItem);
    }
  }

  function finishCharacter(solved) {
    const character = characters[currentCharacter];
    if (solved) {
      character.solved = true;
      character.points = 5 - character.clueIndex;
      totalPoints += character.points;
      feedback.textContent = `¡Correcto! Has ganado ${character.points} ${character.points === 1 ? "punto" : "puntos"}.`;
      feedback.className = "who-am-i-feedback who-am-i-feedback--success";
    } else {
      character.failed = true;
      feedback.textContent = `Se han acabado las pistas. La respuesta era ${character.answer}. Esta ronda suma 0 puntos.`;
      feedback.className = "who-am-i-feedback who-am-i-feedback--error";
    }
    revealRemainingClues(character);
    updateControls(character);
  }

  function advanceClue(message) {
    const character = characters[currentCharacter];
    if (character.clueIndex === character.clues.length - 1) {
      finishCharacter(false);
      return;
    }
    character.clueIndex += 1;
    renderCharacter();
    if (message) {
      feedback.textContent = `${message} Aquí va la siguiente pista.`;
      feedback.classList.add("who-am-i-feedback--error");
    }
    answerInput.focus();
  }

  function renderCompletion() {
    header.hidden = true;
    clueProgress.hidden = true;
    clueHistory.hidden = true;
    answerForm.hidden = true;
    feedback.hidden = true;
    controls.hidden = true;
    totalScore.textContent = `Puntuación total: ${totalPoints} de 25 puntos. Como puede seguir activa esa neurona? Jeje, enhohrabuena guapa.`;
    summary.replaceChildren();

    for (const [index, character] of characters.entries()) {
      const result = character.solved
        ? `${character.answer} — ${character.points} ${character.points === 1 ? "punto" : "puntos"}`
        : `${character.answer} — sin resolver, 0 puntos`;
      summary.append(createElement("li", "who-am-i-summary-item", `Personaje ${index + 1}: ${result}`));
    }
    completion.hidden = false;
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const guess = normalizeAnswer(answerInput.value);
    if (!guess) {
      feedback.textContent = "Escribe una respuesta o pasa a la siguiente pista.";
      feedback.className = "who-am-i-feedback who-am-i-feedback--error";
      answerInput.focus();
      return;
    }
    const character = characters[currentCharacter];
    if (character.acceptedAnswers.has(guess)) {
      finishCharacter(true);
      return;
    }
    advanceClue("Esa respuesta no es correcta.");
  });

  passButton.addEventListener("click", () => {
    advanceClue("Has pasado esta pista.");
  });

  nextButton.addEventListener("click", () => {
    if (!isFinished(characters[currentCharacter])) {
      return;
    }
    if (currentCharacter === characters.length - 1) {
      renderCompletion();
      return;
    }
    currentCharacter += 1;
    renderCharacter();
    answerInput.focus();
  });

  renderCharacter();
  return () => container.replaceChildren();
}
