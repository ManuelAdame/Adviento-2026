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

function isSafeImagePath(path) {
  return typeof path === "string"
    && path.startsWith("images/day-11/game/")
    && !path.includes("\\")
    && !path.split("/").includes("..");
}

function validateGame(game) {
  if (!Array.isArray(game.options) || game.options.length !== 20) {
    throw new Error("Higher or Lower necesita exactamente veinte opciones.");
  }

  for (const [index, option] of game.options.entries()) {
    if (
      !option
      || typeof option.text !== "string"
      || !isSafeImagePath(option.image)
      || (option.value !== null && typeof option.value !== "number")
    ) {
      throw new Error(`La opción ${index + 1} necesita un texto, una imagen y un valor numérico.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const options = game.options.map((option) => ({
    ...option,
    text: option.text.trim(),
  }));
  const isConfigured = options.every((option) => (
    option.text
    && typeof option.value === "number"
    && Number.isFinite(option.value)
  ));

  let comparisonIndex = 0;
  let answered = false;
  let correctCount = 0;

  const shell = createElement("section", "higher-lower-game");
  const header = createElement("header", "higher-lower-header");
  const title = createElement("h3", "higher-lower-title", game.title);
  const description = createElement("p", "higher-lower-description", game.description);
  const progress = createElement("p", "higher-lower-progress");
  header.append(title, description, progress);

  const setupMessage = createElement(
    "p",
    "higher-lower-setup",
    "Completa el texto y el valor de las 20 opciones en public/content/days/day-11.json. La pregunta general es opcional. Guarda las imágenes en public/images/day-11/game/ y actualiza cada ruta image si usas otros nombres o formatos.",
  );
  setupMessage.hidden = isConfigured;

  const gameQuestion = typeof game.question === "string" ? game.question.trim() : "";
  const question = createElement("h4", "higher-lower-question", gameQuestion);
  question.hidden = !gameQuestion;
  const comparison = createElement("div", "higher-lower-comparison");
  const choiceControls = createElement("div", "higher-lower-choices");
  const higherButton = createElement("button", "video-game-button", "Más alto");
  higherButton.type = "button";
  const lowerButton = createElement("button", "video-game-button video-game-button--secondary", "Más bajo");
  lowerButton.type = "button";
  choiceControls.append(higherButton, lowerButton);
  const feedback = createElement("p", "higher-lower-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente comparación →");
  nextButton.type = "button";
  nextButton.hidden = true;
  const score = createElement("p", "higher-lower-score");

  const completion = createElement("section", "higher-lower-completion");
  completion.hidden = true;
  completion.append(
    createElement("h4", "higher-lower-title", "¡Has llegado al final, ya puedes dormir tu tan ansiada siesta y a toma viento al Pili!"),
    createElement("p", "higher-lower-final-score"),
  );

  shell.append(header, setupMessage, question, comparison, choiceControls, feedback, nextButton, score, completion);
  container.replaceChildren(shell);

  function createOptionCard(index, side) {
    const option = options[index];
    const card = createElement("article", "higher-lower-card");
    const image = document.createElement("img");
    const overlay = createElement("span", "higher-lower-card-overlay");
    const sideLabel = createElement(
      "span",
      "higher-lower-side-label",
      side === "left" ? "REFERENCIA" : "OPCIÓN NUEVA",
    );
    const name = createElement("span", "higher-lower-option-name", option.text);
    const value = createElement("span", "higher-lower-option-value");
    const imageMessage = createElement("span", "higher-lower-image-message");
    imageMessage.hidden = true;
    image.src = option.image;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.hidden = true;
      card.classList.add("higher-lower-card--image-missing");
      imageMessage.textContent = `Imagen no disponible: ${option.image}`;
      imageMessage.hidden = false;
    }, { once: true });
    overlay.append(sideLabel, name, value, imageMessage);
    card.append(image, overlay);
    return { card, sideLabel, value };
  }

  function renderComparison() {
    const leftIndex = comparisonIndex;
    const rightIndex = comparisonIndex + 1;
    const left = createOptionCard(leftIndex, "left");
    const right = createOptionCard(rightIndex, "right");

    left.sideLabel.textContent = "REFERENCIA";
    left.value.textContent = `${options[leftIndex].value}`;
    left.card.classList.add("higher-lower-card--reference");

    comparison.replaceChildren(left.card, right.card);
    choiceControls.hidden = false;
    higherButton.disabled = false;
    lowerButton.disabled = false;
    higherButton.classList.remove("higher-lower-choice--selected");
    lowerButton.classList.remove("higher-lower-choice--selected");
    progress.textContent = `COMPARACIÓN ${comparisonIndex + 1} DE ${options.length - 1}`;
    feedback.textContent = "";
    feedback.className = "higher-lower-feedback";
    nextButton.hidden = true;
    score.textContent = `Aciertos: ${correctCount}`;
    answered = false;
  }

  function revealAnswer(guess) {
    answered = true;
    const leftOption = options[comparisonIndex];
    const rightOption = options[comparisonIndex + 1];
    const rightCard = comparison.children[1];
    const rightValue = rightCard.querySelector(".higher-lower-option-value");
    const rightLabel = rightCard.querySelector(".higher-lower-side-label");
    const leftCard = comparison.children[0];
    const isTie = rightOption.value === leftOption.value;
    const isCorrect = isTie || (guess === "higher"
      ? rightOption.value > leftOption.value
      : rightOption.value < leftOption.value);

    rightValue.textContent = `${rightOption.value}`;
    rightLabel.textContent = isTie
      ? "EMPATE"
      : (rightOption.value > leftOption.value ? "MÁS ALTO" : "MÁS BAJO");
    rightCard.classList.add(isCorrect
      ? "higher-lower-card--correct"
      : "higher-lower-card--incorrect");
    leftCard.querySelector(".higher-lower-option-value").textContent = `${leftOption.value}`;
    higherButton.disabled = true;
    lowerButton.disabled = true;
    (guess === "higher" ? higherButton : lowerButton).classList.add("higher-lower-choice--selected");

    if (isTie) {
      feedback.textContent = `¡Empate! Las dos opciones tienen ${rightOption.value}. La respuesta cuenta como correcta.`;
      feedback.className = "higher-lower-feedback higher-lower-feedback--correct";
      correctCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
      feedback.textContent = `¡Correcto! ${rightOption.text} tiene ${rightOption.value}, ${guess === "higher" ? "más" : "menos"} que ${leftOption.text} (${leftOption.value}).`;
      feedback.className = "higher-lower-feedback higher-lower-feedback--correct";
    } else {
      feedback.textContent = `No era ${guess === "higher" ? "más alto" : "más bajo"}. ${rightOption.text} tiene ${rightOption.value}; ${leftOption.text}, ${leftOption.value}.`;
      feedback.className = "higher-lower-feedback higher-lower-feedback--incorrect";
    }

    score.textContent = `Aciertos: ${correctCount}`;
    nextButton.hidden = false;
    nextButton.textContent = comparisonIndex === options.length - 2
      ? "Ver resultado final →"
      : "Siguiente comparación →";
  }

  function renderCompletion() {
    header.hidden = true;
    question.hidden = true;
    comparison.hidden = true;
    choiceControls.hidden = true;
    feedback.hidden = true;
    nextButton.hidden = true;
    score.hidden = true;
    completion.children[1].textContent = `Has acertado ${correctCount} de ${options.length - 1} comparaciones.`;
    completion.hidden = false;
  }

  nextButton.addEventListener("click", () => {
    if (!answered) {
      return;
    }
    if (comparisonIndex === options.length - 2) {
      renderCompletion();
      return;
    }
    comparisonIndex += 1;
    renderComparison();
  });

  higherButton.addEventListener("click", () => revealAnswer("higher"));
  lowerButton.addEventListener("click", () => revealAnswer("lower"));

  if (isConfigured) {
    setupMessage.hidden = true;
    renderComparison();
  } else {
    question.hidden = true;
    comparison.hidden = true;
    choiceControls.hidden = true;
    feedback.hidden = true;
    nextButton.hidden = true;
    score.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS 20 OPCIONES";
  }

  return () => container.replaceChildren();
}
