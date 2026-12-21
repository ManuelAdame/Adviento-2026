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
    && path.startsWith("images/day-20/game/")
    && !path.includes("\\")
    && !path.split("/").includes("..");
}

function validateGame(game) {
  if (!Array.isArray(game.items) || game.items.length !== 7) {
    throw new Error("Adivina quién se esconde necesita exactamente siete imágenes.");
  }

  for (const [index, item] of game.items.entries()) {
    if (
      !item
      || !isSafeImagePath(item.image)
      || typeof item.answer !== "string"
      || (item.acceptedAnswers !== undefined
        && (!Array.isArray(item.acceptedAnswers)
          || item.acceptedAnswers.some((answer) => typeof answer !== "string")))
    ) {
      throw new Error(`La configuración de la imagen ${index + 1} no es válida.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const items = game.items.map((item) => ({
    ...item,
    answer: item.answer.trim(),
    acceptedAnswers: new Set(
      [item.answer, ...(item.acceptedAnswers || [])]
        .map((answer) => answer.trim())
        .filter(Boolean)
        .map(normalizeAnswer),
    ),
    reveals: [],
    awaitingGuess: false,
    answered: false,
    correct: false,
    guess: "",
  }));
  const isConfigured = items.every((item) => (
    item.answer && item.acceptedAnswers.size > 0
  ));
  let currentItem = 0;
  let totalPoints = 0;
  let palitos = 0;
  let gameFinished = false;

  const shell = createElement("section", "hidden-person-game");
  const header = createElement("header", "hidden-person-header");
  const title = createElement("h3", "hidden-person-title", game.title);
  const description = createElement("p", "hidden-person-description", game.description);
  const progress = createElement("p", "hidden-person-progress");
  const palitoControl = createElement("div", "hidden-person-palito-control");
  const palitoCount = createElement("span", "hidden-person-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "hidden-person-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);
  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "hidden-person-setup",
    "Añade las siete imágenes a public/images/day-20/game/ (01.png a 07.png) y completa answer y acceptedAnswers para cada una en public/content/days/day-20.json.",
  );
  setupMessage.hidden = isConfigured;

  const round = createElement("section", "hidden-person-round");
  const roundTitle = createElement("h4", "hidden-person-round-title");
  const imageContainer = createElement("div", "hidden-person-image-container");
  const image = document.createElement("img");
  image.className = "hidden-person-image";
  image.alt = "";
  image.draggable = false;
  const cover = document.createElement("canvas");
  cover.className = "hidden-person-cover";
  cover.setAttribute("aria-hidden", "true");
  const imageFallback = createElement("p", "hidden-person-image-fallback");
  imageFallback.hidden = true;
  imageContainer.append(image, cover, imageFallback);

  const guessForm = createElement("form", "hidden-person-answer-form");
  const answerInput = document.createElement("input");
  answerInput.className = "video-game-input";
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.placeholder = "¿Quién se esconde?";
  answerInput.setAttribute("aria-label", "Respuesta");
  const submitButton = createElement("button", "video-game-button", "Comprobar");
  submitButton.type = "submit";
  guessForm.append(answerInput, submitButton);
  const feedback = createElement("p", "hidden-person-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente imagen →");
  nextButton.type = "button";
  nextButton.hidden = true;
  round.append(roundTitle, imageContainer, guessForm, feedback, nextButton);

  const completion = createElement("section", "hidden-person-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "hidden-person-title", "¡Has terminado Adivina quién se esconde!");
  const completionScore = createElement("p", "hidden-person-final-score");
  const summary = createElement("ol", "hidden-person-summary");
  completion.append(completionTitle, completionScore, summary);

  shell.append(header, setupMessage, round, completion);
  container.replaceChildren(shell);

  function getCurrentItem() {
    return items[currentItem];
  }

  function renderProgress() {
    progress.textContent = `IMAGEN ${currentItem + 1} DE ${items.length} · PUNTOS: ${totalPoints}`;
  }

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (gameFinished) {
      completionScore.textContent = `Puntuación final: ${totalPoints} puntos de 70. Palitos añadidos: ${palitos}.`;
    }
  }

  function drawCover() {
    const bounds = imageContainer.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(bounds.width * pixelRatio));
    const height = Math.max(1, Math.round(bounds.height * pixelRatio));
    if (cover.width !== width || cover.height !== height) {
      cover.width = width;
      cover.height = height;
    }
    const context = cover.getContext("2d");
    if (!context) {
      throw new Error("No se pudo dibujar la cubierta del juego.");
    }
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const canvasWidth = width / pixelRatio;
    const canvasHeight = height / pixelRatio;
    const gradient = context.createLinearGradient(0, 0, canvasWidth, canvasHeight);
    gradient.addColorStop(0, "#355847");
    gradient.addColorStop(0.55, "#233d32");
    gradient.addColorStop(1, "#6a583b");
    context.clearRect(0, 0, canvasWidth, canvasHeight);
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvasWidth, canvasHeight);

    context.save();
    context.globalAlpha = 0.18;
    context.strokeStyle = "#f4e3b2";
    context.lineWidth = 1;
    for (let x = -canvasHeight; x < canvasWidth; x += 24) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + canvasHeight, canvasHeight);
      context.stroke();
    }
    context.restore();

    context.save();
    context.globalCompositeOperation = "destination-out";
    const baseRadius = Math.min(canvasWidth, canvasHeight);
    for (const [index, reveal] of getCurrentItem().reveals.entries()) {
      const radius = baseRadius * (0.055 + index * 0.035);
      context.beginPath();
      context.arc(reveal.x * canvasWidth, reveal.y * canvasHeight, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function renderRound() {
    const item = getCurrentItem();
    const resolved = item.answered;

    roundTitle.textContent = `Imagen ${currentItem + 1}`;
    image.src = new URL(item.image, document.baseURI).href;
    image.alt = resolved ? item.answer : "Imagen oculta";
    image.hidden = false;
    imageFallback.hidden = true;
    cover.hidden = resolved;
    drawCover();
    round.classList.toggle("hidden-person-round--revealed", resolved);
    guessForm.hidden = resolved || !item.awaitingGuess;
    answerInput.disabled = resolved || !item.awaitingGuess;
    submitButton.disabled = resolved || !item.awaitingGuess;
    answerInput.value = item.guess;
    nextButton.hidden = !resolved;
    nextButton.textContent = currentItem === items.length - 1
      ? "Ver resultado final →"
      : "Siguiente imagen →";
    renderProgress();

    if (resolved) {
      image.alt = item.answer;
      feedback.textContent = item.correct
        ? `¡Correcto! Era ${item.answer}. Has conseguido ${item.points} ${item.points === 1 ? "punto" : "puntos"}.`
        : item.answered
          ? `No era correcto. La respuesta era ${item.answer}.`
          : `Se acabaron los cinco intentos. La respuesta era ${item.answer}.`;
      feedback.className = item.correct
        ? "hidden-person-feedback hidden-person-feedback--success"
        : "hidden-person-feedback hidden-person-feedback--miss";
      return;
    }

    feedback.textContent = item.awaitingGuess
      ? `Intento ${item.reveals.length} de 5 · ${[10, 7, 4, 2, 1][item.reveals.length - 1]} ${item.reveals.length === 1 ? "punto" : "puntos"} si aciertas.`
      : item.reveals.length > 0
        ? "No es correcto. Toca otra zona de la imagen para el siguiente intento."
      : "Toca la imagen para revelar una parte e intentar adivinar.";
    feedback.className = "hidden-person-feedback";
  }

  function renderCompletion() {
    gameFinished = true;
    header.hidden = true;
    round.hidden = true;
    completionScore.textContent = `Puntuación final: ${totalPoints} puntos de 70. Palitos añadidos: ${palitos}.`;
    summary.replaceChildren();
    for (const [index, item] of items.entries()) {
      summary.append(createElement(
        "li",
        "hidden-person-summary-item",
        `Imagen ${index + 1}: ${item.answer} · ${item.points} ${item.points === 1 ? "punto" : "puntos"}`,
      ));
    }
    completion.append(palitoControl);
    completion.hidden = false;
  }

  function revealArea(event) {
    const item = getCurrentItem();
    if (item.answered || item.awaitingGuess || item.reveals.length >= 5) {
      return;
    }
    const bounds = imageContainer.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((event.clientX - bounds.left) / bounds.width) * 100));
    const y = Math.min(100, Math.max(0, ((event.clientY - bounds.top) / bounds.height) * 100));
    item.reveals.push({ x: x / 100, y: y / 100 });
    item.awaitingGuess = true;
    item.guess = "";
    answerInput.focus();
    renderRound();
  }

  imageContainer.addEventListener("click", revealArea);
  image.addEventListener("load", drawCover);
  image.addEventListener("error", () => {
    image.hidden = true;
    cover.hidden = true;
    imageFallback.textContent = `No se encontró la imagen: ${getCurrentItem().image}`;
    imageFallback.hidden = false;
  });

  guessForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const item = getCurrentItem();
    if (item.answered || !item.awaitingGuess) {
      return;
    }
    const guess = normalizeAnswer(answerInput.value);
    if (!guess) {
      feedback.textContent = "Escribe una respuesta después de revelar una parte de la imagen.";
      feedback.className = "hidden-person-feedback hidden-person-feedback--error";
      answerInput.focus();
      return;
    }

    item.guess = answerInput.value.trim();
    item.awaitingGuess = false;
    item.correct = item.acceptedAnswers.has(guess);
    if (item.correct || item.reveals.length === 5) {
      item.answered = true;
    }
    item.points = item.correct ? [0, 10, 7, 4, 2, 1][item.reveals.length] : 0;
    totalPoints += item.points;
    renderRound();
  });

  nextButton.addEventListener("click", () => {
    if (!getCurrentItem().answered) {
      return;
    }
    if (currentItem === items.length - 1) {
      renderCompletion();
      return;
    }
    currentItem += 1;
    renderRound();
  });

  palitoButton.addEventListener("click", () => {
    palitos += 1;
    renderPalitos();
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    renderRound();
  } else {
    round.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN RESPUESTAS PARA CONFIGURAR LAS SIETE IMÁGENES";
  }

  return () => container.replaceChildren();
}
