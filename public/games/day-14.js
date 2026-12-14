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
  if (!Array.isArray(game.chains) || game.chains.length !== 3) {
    throw new Error("Completa la cadena necesita exactamente tres cadenas.");
  }

  for (const [chainIndex, chain] of game.chains.entries()) {
    if (
      !chain
      || !Array.isArray(chain.words)
      || chain.words.length !== 7
      || chain.words.some((word) => typeof word !== "string")
    ) {
      throw new Error(`La cadena ${chainIndex + 1} debe contener exactamente siete palabras.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const chains = game.chains.map((chain) => ({
    words: chain.words.map((word, index) => ({
      answer: word.trim(),
      revealedLetters: index === 0 || index === chain.words.length - 1
        ? word.trim().length
        : Math.min(word.trim().length, 1),
      solved: index === 0 || index === chain.words.length - 1,
    })),
    lives: 5,
    hints: 5,
    selectedIndex: null,
    finished: false,
  }));
  const isConfigured = chains.every((chain) => (
    chain.words.length === 7 && chain.words.every((word) => word.answer)
  ));
  const totalAnswerableWords = chains.reduce(
    (total, chain) => total + chain.words.length - 2,
    0,
  );

  let chainIndex = 0;
  let totalSolved = 0;
  let palitos = 0;
  let gameFinished = false;

  const shell = createElement("section", "word-chain-game");
  const header = createElement("header", "word-chain-header");
  const title = createElement("h3", "word-chain-title", game.title);
  const description = createElement("p", "word-chain-description", game.description);
  const progress = createElement("p", "word-chain-progress");
  const palitoControl = createElement("div", "word-chain-palito-control");
  const palitoCount = createElement("span", "word-chain-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "word-chain-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);
  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "word-chain-setup",
    "Rellena las siete palabras de cada una de las tres cadenas en public/content/days/day-14.json: primera palabra, cinco palabras intermedias y última palabra. Los dos extremos se mostrarán completos desde el principio.",
  );
  setupMessage.hidden = isConfigured;

  const chainPanel = createElement("section", "word-chain-panel");
  const chainList = createElement("div", "word-chain-list");
  chainList.setAttribute("role", "group");
  chainList.setAttribute("aria-label", "Palabras de la cadena");
  const chainStatus = createElement("p", "word-chain-status");
  const answerPanel = createElement("section", "word-chain-answer-panel");
  answerPanel.hidden = true;
  const selectedLabel = createElement("h4", "word-chain-selected");
  const answerForm = createElement("form", "word-chain-answer-form");
  const answerInput = document.createElement("input");
  answerInput.className = "video-game-input";
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.placeholder = "Escribe la palabra";
  answerInput.setAttribute("aria-label", "Palabra seleccionada");
  const checkButton = createElement("button", "video-game-button", "Comprobar");
  checkButton.type = "submit";
  answerForm.append(answerInput, checkButton);
  const hintButton = createElement("button", "word-chain-hint-button", "Pedir una letra");
  hintButton.type = "button";
  const feedback = createElement("p", "word-chain-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  answerPanel.append(selectedLabel, answerForm, hintButton, feedback);
  const nextButton = createElement("button", "video-game-button", "Siguiente cadena →");
  nextButton.type = "button";
  nextButton.hidden = true;
  chainPanel.append(chainList, chainStatus, answerPanel, nextButton);

  const completion = createElement("section", "word-chain-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "word-chain-title", "¡Has terminado las cadenas, ole esa mente encadenada al estudio, que dentro de poco será libre, TEQUIEROOOOO!");
  const completionSummary = createElement("p", "word-chain-final-score");
  completion.append(completionTitle, completionSummary);
  shell.append(header, setupMessage, chainPanel, completion);
  container.replaceChildren(shell);

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (gameFinished) {
      completionSummary.textContent = `Has acertado ${totalSolved} de ${totalAnswerableWords} palabras. Palitos añadidos: ${palitos}.`;
    }
  }

  function canSelectWord(index, chain) {
    if (chain.finished || chain.words[index].solved) {
      return false;
    }
    const solvedFromStart = chain.words.findIndex((word) => !word.solved);
    let solvedFromEnd = chain.words.length - 1;
    while (solvedFromEnd >= 0 && chain.words[solvedFromEnd].solved) {
      solvedFromEnd -= 1;
    }
    return index === solvedFromStart || index === solvedFromEnd;
  }

  function renderChain() {
    const chain = chains[chainIndex];
    progress.textContent = `CADENA ${chainIndex + 1} DE ${chains.length} · VIDAS ${chain.lives} DE 5 · LETRAS ${chain.hints} DE 5`;
    chainList.replaceChildren();

    for (const [index, word] of chain.words.entries()) {
      const revealed = chain.finished || word.solved;
      const row = createElement(
        revealed ? "div" : "button",
        "word-chain-word",
      );
      if (!revealed) {
        row.type = "button";
        row.disabled = !canSelectWord(index, chain);
        row.classList.toggle("word-chain-word--available", !row.disabled);
        row.classList.toggle("word-chain-word--selected", chain.selectedIndex === index);
        row.setAttribute(
          "aria-label",
          `Palabra ${index + 1}: ${word.answer.slice(0, word.revealedLetters)}${row.disabled ? "" : ", seleccionar para adivinar"}`,
        );
        row.addEventListener("click", () => {
          if (!canSelectWord(index, chain)) {
            return;
          }
          chain.selectedIndex = index;
          selectedLabel.textContent = `Palabra ${index + 1} · ${word.answer[0].toLocaleUpperCase("es")}…`;
          answerInput.value = "";
          feedback.textContent = "";
          feedback.className = "word-chain-feedback";
          answerPanel.hidden = false;
          renderChain();
          answerInput.focus();
        });
      } else {
        row.classList.add("word-chain-word--solved");
        row.setAttribute("aria-label", `Palabra ${index + 1}: ${word.answer}`);
      }

      const number = createElement("span", "word-chain-word-number", String(index + 1));
      const text = revealed
        ? word.answer
        : `${word.answer.slice(0, word.revealedLetters)}${"·".repeat(Math.max(0, Math.min(8, word.answer.length - word.revealedLetters)))}`;
      const answerText = createElement("span", "word-chain-word-text", text);
      row.append(number, answerText);
      chainList.append(row);
    }

    chainStatus.textContent = chain.finished
      ? chain.lives === 0
        ? "Se han acabado las vidas; se han revelado las palabras restantes."
        : "¡Cadena completada!"
      : "Elige la siguiente palabra desde cualquiera de los extremos resueltos.";
    nextButton.hidden = !chain.finished;
    nextButton.textContent = chainIndex === chains.length - 1
      ? "Ver resultado final →"
      : "Siguiente cadena →";

    if (chain.selectedIndex === null || chain.finished) {
      answerPanel.hidden = true;
      return;
    }
    answerPanel.hidden = false;
    const selectedWord = chain.words[chain.selectedIndex];
    selectedLabel.textContent = `Palabra ${chain.selectedIndex + 1} · ${selectedWord.answer[0].toLocaleUpperCase("es")}…`;
    hintButton.disabled = chain.hints === 0
      || selectedWord.revealedLetters >= selectedWord.answer.length;
    hintButton.textContent = `Pedir una letra (${chain.hints} restantes)`;
  }

  function finishChain(chain) {
    chain.finished = true;
    chain.selectedIndex = null;
    answerPanel.hidden = true;
    renderChain();
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const chain = chains[chainIndex];
    const index = chain.selectedIndex;
    if (index === null || chain.finished || gameFinished) {
      return;
    }
    const guess = normalizeAnswer(answerInput.value);
    if (!guess) {
      feedback.textContent = "Escribe una palabra antes de comprobarla.";
      feedback.className = "word-chain-feedback word-chain-feedback--error";
      answerInput.focus();
      return;
    }

    const word = chain.words[index];
    if (guess === normalizeAnswer(word.answer)) {
      word.solved = true;
      word.revealedLetters = word.answer.length;
      totalSolved += 1;
      chain.selectedIndex = null;
      answerPanel.hidden = true;
      const allInteriorSolved = chain.words.every((chainWord) => chainWord.solved);
      renderChain();
      if (allInteriorSolved) {
        finishChain(chain);
      }
      return;
    }

    chain.lives -= 1;
    feedback.textContent = chain.lives === 0
      ? "No es correcto. Se han acabado las cinco vidas de esta cadena."
      : `No es correcto. Te ${chain.lives === 1 ? "queda" : "quedan"} ${chain.lives} ${chain.lives === 1 ? "vida" : "vidas"}.`;
    feedback.className = "word-chain-feedback word-chain-feedback--error";
    answerInput.value = "";
    if (chain.lives === 0) {
      finishChain(chain);
      return;
    }
    renderChain();
    answerInput.focus();
  });

  hintButton.addEventListener("click", () => {
    const chain = chains[chainIndex];
    if (chain.selectedIndex === null || chain.hints === 0) {
      return;
    }
    const word = chain.words[chain.selectedIndex];
    if (word.revealedLetters >= word.answer.length) {
      return;
    }
    word.revealedLetters += 1;
    chain.hints -= 1;
    feedback.textContent = `Letra revelada: ${word.answer[word.revealedLetters - 1].toLocaleUpperCase("es")}.`;
    feedback.className = "word-chain-feedback";
    renderChain();
  });

  nextButton.addEventListener("click", () => {
    const chain = chains[chainIndex];
    if (!chain.finished) {
      return;
    }
    if (chainIndex === chains.length - 1) {
      gameFinished = true;
      header.hidden = true;
      chainPanel.hidden = true;
      completionSummary.textContent = `Has acertado ${totalSolved} de ${totalAnswerableWords} palabras. Palitos añadidos: ${palitos}.`;
      completion.append(palitoControl);
      completion.hidden = false;
      return;
    }
    chainIndex += 1;
    renderChain();
  });

  palitoButton.addEventListener("click", () => {
    palitos += 1;
    renderPalitos();
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    renderChain();
    renderPalitos();
  } else {
    chainPanel.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS TRES CADENAS";
  }

  return () => container.replaceChildren();
}
