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

function isSafeImagePath(path, folder) {
  return typeof path === "string"
    && path.startsWith(`images/day-09/${folder}/`)
    && !path.includes("\\")
    && !path.split("/").includes("..");
}

function validateGame(game) {
  if (!Array.isArray(game.logos) || game.logos.length !== 10) {
    throw new Error("El juego de logos del día 9 necesita exactamente diez imágenes.");
  }

  for (const [index, logo] of game.logos.entries()) {
    if (
      !logo
      || logo.id !== index + 1
      || !isSafeImagePath(logo.image, "game")
      || !isSafeImagePath(logo.revealImage, "res")
      || typeof logo.answer !== "string"
      || (logo.acceptedAnswers !== undefined
        && (!Array.isArray(logo.acceptedAnswers)
          || logo.acceptedAnswers.some((answer) => typeof answer !== "string")))
    ) {
      throw new Error(`La configuración del logo ${index + 1} no es válida.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const logos = game.logos.map((logo) => ({
    ...logo,
    acceptedAnswers: new Set(
      [logo.answer, ...(logo.acceptedAnswers || [])]
        .filter((answer) => answer.trim())
        .map(normalizeAnswer),
    ),
    answered: false,
    correct: false,
  }));
  let currentLogo = 0;
  let correctCount = 0;
  let gameFinished = false;

  const shell = createElement("section", "logo-game");
  const header = createElement("header", "logo-game-header");
  const title = createElement("h3", "logo-game-title", game.title);
  const description = createElement("p", "logo-game-description", game.description);
  const progress = createElement("p", "logo-game-progress");
  header.append(title, description, progress);

  const card = createElement("article", "logo-game-card");
  const cardTitle = createElement("h4", "logo-game-card-title");

  function createImageFigure(src, alt, label, fallbackText) {
    const figure = createElement("figure", "logo-game-figure");
    const caption = createElement("figcaption", "logo-game-image-label", label);
    const image = document.createElement("img");
    const fallback = createElement("p", "logo-game-image-fallback", fallbackText);
    image.src = src;
    image.alt = alt;
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.hidden = true;
      fallback.hidden = false;
    }, { once: true });
    fallback.hidden = true;
    figure.append(caption, image, fallback);
    return figure;
  }

  const imageStage = createElement("div", "logo-game-image-stage");

  const form = createElement("form", "logo-game-answer-form");
  const label = createElement("label", "video-game-label", "¿Qué marca es?");
  const input = document.createElement("input");
  input.className = "video-game-input";
  input.type = "text";
  input.autocomplete = "off";
  input.placeholder = "Escribe tu respuesta";
  input.setAttribute("aria-label", "Respuesta para el logo");
  const submitButton = createElement("button", "video-game-button", "Comprobar");
  submitButton.type = "submit";
  label.append(input);
  form.append(label, submitButton);

  const feedback = createElement("p", "logo-game-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente logo →");
  nextButton.type = "button";
  nextButton.hidden = true;
  const completion = createElement("p", "logo-game-completion");
  completion.hidden = true;

  card.append(cardTitle, imageStage, form, feedback, nextButton);
  shell.append(header, card, completion);
  container.replaceChildren(shell);

  function updateProgress() {
    progress.textContent = `LOGO ${currentLogo + 1} DE ${logos.length} · ACIERTOS: ${correctCount}`;
  }

  function renderLogo() {
    const logo = logos[currentLogo];
    const showingAnswer = logo.answered;
    cardTitle.textContent = `Logo ${logo.id}`;
    imageStage.replaceChildren(showingAnswer
      ? createImageFigure(
        logo.revealImage,
        `Imagen original del logo ${logo.id}`,
        "IMAGEN ORIGINAL",
        `Añade la imagen en ${logo.revealImage}`,
      )
      : createImageFigure(
        logo.image,
        `Logo ${logo.id} sin letras`,
        "LOGO SIN LETRAS",
        `Añade tu imagen en ${logo.image}`,
      ));
    input.value = "";
    input.disabled = logo.answered || !logo.answer.trim();
    input.setAttribute("aria-label", `Respuesta para el logo ${logo.id}`);
    submitButton.disabled = logo.answered || !logo.answer.trim();
    form.hidden = logo.answered;
    nextButton.hidden = !logo.answered;
    nextButton.textContent = currentLogo === logos.length - 1
      ? "Ver resultado final →"
      : "Siguiente logo →";
    card.classList.toggle("logo-game-card--solved", logo.answered && logo.correct);
    card.classList.toggle("logo-game-card--incorrect", logo.answered && !logo.correct);

    if (!logo.answer.trim()) {
      feedback.textContent = "Añade la respuesta en answer y, si quieres, sus variantes en acceptedAnswers en el contenido del día 9.";
      feedback.className = "logo-game-feedback logo-game-feedback--setup";
    } else if (logo.answered && logo.correct) {
      feedback.textContent = `¡Correcto! Es ${logo.answer}.`;
      feedback.className = "logo-game-feedback logo-game-feedback--success";
    } else if (logo.answered) {
      feedback.textContent = `No es correcto. La respuesta era ${logo.answer}.`;
      feedback.className = "logo-game-feedback logo-game-feedback--error";
    } else {
      feedback.textContent = "";
      feedback.className = "logo-game-feedback";
    }

    updateProgress();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const logo = logos[currentLogo];
    if (gameFinished || logo.answered) {
      return;
    }

    const guess = normalizeAnswer(input.value);
    if (!guess) {
      feedback.textContent = "Escribe una respuesta para este logo.";
      feedback.className = "logo-game-feedback logo-game-feedback--error";
      input.focus();
      return;
    }

    logo.answered = true;
    logo.correct = logo.acceptedAnswers.has(guess);
    if (logo.correct) {
      correctCount += 1;
    }
    renderLogo();
  });

  nextButton.addEventListener("click", () => {
    if (!logos[currentLogo].answered) {
      return;
    }
    if (currentLogo === logos.length - 1) {
      gameFinished = true;
      header.hidden = true;
      card.hidden = true;
      completion.textContent = `Has acertado ${correctCount} de ${logos.length} logos. No necesitas gafas todavía, aunque te tiemble el ojito jiji. Enhorabuena guapizima!!`;
      completion.hidden = false;
      return;
    }
    currentLogo += 1;
    renderLogo();
  });

  renderLogo();
  return () => container.replaceChildren();
}
