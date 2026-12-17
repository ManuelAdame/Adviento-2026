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

function isValidScoringRange(range, minimum, maximum) {
  return Array.isArray(range)
    && range.length === 2
    && range.every((value) => Number.isFinite(value) && value >= minimum && value <= maximum)
    && range[0] <= range[1];
}

function validateGame(game) {
  if (!Array.isArray(game.items) || game.items.length !== 7) {
    throw new Error("El precio justo necesita exactamente siete objetos.");
  }

  for (const [index, item] of game.items.entries()) {
    if (
      !item
      || typeof item.name !== "string"
      || typeof item.image !== "string"
      || (item.price !== null && !Number.isFinite(item.price))
      || !Number.isFinite(item.min)
      || !Number.isFinite(item.max)
      || item.min >= item.max
      || !item.scoringRanges
      || !isValidScoringRange(item.scoringRanges["5"], item.min, item.max)
      || !isValidScoringRange(item.scoringRanges["3"], item.min, item.max)
      || !isValidScoringRange(item.scoringRanges["1"], item.min, item.max)
    ) {
      throw new Error(`La configuración del objeto ${index + 1} no es válida.`);
    }
    const [fiveLow, fiveHigh] = item.scoringRanges["5"];
    const [threeLow, threeHigh] = item.scoringRanges["3"];
    const [oneLow, oneHigh] = item.scoringRanges["1"];
    if (
      oneLow > threeLow
      || threeLow > fiveLow
      || fiveLow > fiveHigh
      || fiveHigh > threeHigh
      || threeHigh > oneHigh
    ) {
      throw new Error(`Los intervalos de puntuación del objeto ${index + 1} deben estar anidados.`);
    }
    if (Number.isFinite(item.price) && (item.price < item.min || item.price > item.max)) {
      throw new Error(`El precio del objeto ${index + 1} debe estar entre su mínimo y su máximo.`);
    }
  }
}

function formatPrice(value) {
  return `${new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)} €`;
}

function getPoints(guess, scoringRanges) {
  for (const points of [5, 3, 1]) {
    const [minimum, maximum] = scoringRanges[String(points)];
    if (guess >= minimum && guess <= maximum) {
      return points;
    }
  }
  return 0;
}

export async function mountGame(container, game) {
  validateGame(game);
  const items = game.items.map((item) => ({
    ...item,
    name: item.name.trim(),
    image: item.image.trim(),
    guess: (item.min + item.max) / 2,
    points: null,
    resultMessage: "",
  }));
  const isConfigured = items.every((item) => item.name && item.image && Number.isFinite(item.price));

  let currentItem = 0;
  let totalPoints = 0;
  let palitos = 0;

  const shell = createElement("section", "price-game");
  const header = createElement("header", "price-header");
  const title = createElement("h3", "price-title", game.title);
  const description = createElement("p", "price-description", game.description);
  const progress = createElement("p", "price-progress");
  const palitoControl = createElement("div", "price-palito-control");
  const palitoCount = createElement("span", "price-palito-count", "Palitos: 0");
  const palitoButton = createElement("button", "price-palito-button", "Palito");
  palitoButton.type = "button";
  palitoButton.setAttribute("aria-label", "Añadir un palito");
  palitoControl.append(palitoCount, palitoButton);
  header.append(title, description, progress, palitoControl);

  const setupMessage = createElement(
    "p",
    "price-setup",
    "Completa los siete objetos de public/content/days/day-17.json con nombre, imagen y precio. En cada objeto configura min y max para la barra y scoringRanges con los intervalos [mínimo, máximo] para 5, 3 y 1 punto. Coloca las imágenes en public/images/day-17/game/ o edita su ruta.",
  );
  setupMessage.hidden = isConfigured;

  const roundPanel = createElement("section", "price-round");
  const itemName = createElement("h4", "price-item-name");
  const image = document.createElement("img");
  image.className = "price-item-image";
  image.alt = "";
  const imageFallback = createElement("p", "price-image-fallback", "Añade la imagen indicada en la configuración.");
  imageFallback.hidden = true;
  const scale = createElement("div", "price-scale");
  const minimum = createElement("span", "price-endpoint");
  const track = createElement("div", "price-track");
  const priceMarker = createElement("span", "price-marker");
  priceMarker.setAttribute("aria-hidden", "true");
  const slider = document.createElement("input");
  slider.className = "price-slider";
  slider.type = "range";
  slider.min = "0";
  slider.max = "1000";
  slider.step = "1";
  slider.setAttribute("aria-label", "Estimación del precio del objeto");
  const maximum = createElement("span", "price-endpoint");
  track.append(priceMarker, slider);
  scale.append(minimum, track, maximum);
  const guessLabel = createElement("p", "price-guess");
  guessLabel.setAttribute("aria-live", "polite");
  const resolveButton = createElement("button", "video-game-button", "Descubrir precio");
  resolveButton.type = "button";
  const feedback = createElement("p", "price-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente objeto →");
  nextButton.type = "button";
  nextButton.hidden = true;
  roundPanel.append(itemName, image, imageFallback, scale, guessLabel, resolveButton, feedback, nextButton);

  const completion = createElement("section", "price-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "price-title", "¡Has terminado El precio justo, que bien estimas guapa, te estimo molt!");
  const completionScore = createElement("p", "price-final-score");
  const summary = createElement("ol", "price-summary");
  completion.append(completionTitle, completionScore, summary);

  shell.append(header, setupMessage, roundPanel, completion);
  container.replaceChildren(shell);

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (!completion.hidden) {
      completionScore.textContent = `Puntuación final: ${totalPoints} puntos. Palitos añadidos: ${palitos}.`;
    }
  }

  function renderRound() {
    const item = items[currentItem];
    itemName.textContent = item.name;
    slider.min = String(item.min);
    slider.max = String(item.max);
    image.src = new URL(item.image, document.baseURI).href;
    image.alt = item.name;
    image.hidden = false;
    imageFallback.hidden = true;
    progress.textContent = `OBJETO ${currentItem + 1} DE ${items.length} · PUNTOS: ${totalPoints}`;
    minimum.textContent = formatPrice(item.min);
    maximum.textContent = formatPrice(item.max);
    slider.value = String(item.guess);
    slider.disabled = item.points !== null;
    resolveButton.hidden = item.points !== null;
    nextButton.hidden = item.points === null;
    nextButton.textContent = currentItem === items.length - 1
      ? "Ver resultado final →"
      : "Siguiente objeto →";
    feedback.textContent = item.resultMessage;
    feedback.className = item.points === null
      ? "price-feedback"
      : item.points > 0
        ? "price-feedback price-feedback--success"
        : "price-feedback price-feedback--miss";
    track.classList.toggle("price-track--revealed", item.points !== null);
    if (item.points !== null) {
      const [oneLow, oneHigh] = item.scoringRanges["1"];
      const [threeLow, threeHigh] = item.scoringRanges["3"];
      const [fiveLow, fiveHigh] = item.scoringRanges["5"];
      for (const [key, value] of Object.entries({
        "--price-one-low": oneLow,
        "--price-three-low": threeLow,
        "--price-five-low": fiveLow,
        "--price-five-high": fiveHigh,
        "--price-three-high": threeHigh,
        "--price-one-high": oneHigh,
      })) {
        track.style.setProperty(key, `${((value - item.min) / (item.max - item.min)) * 100}%`);
      }
      priceMarker.hidden = false;
      priceMarker.style.left = `${((item.price - item.min) / (item.max - item.min)) * 100}%`;
    } else {
      priceMarker.hidden = true;
    }
    guessLabel.textContent = `Tu estimación: ${formatPrice(item.guess)}`;
  }

  function renderCompletion() {
    header.hidden = true;
    roundPanel.hidden = true;
    completionScore.textContent = `Puntuación final: ${totalPoints} puntos. Palitos añadidos: ${palitos}.`;
    summary.replaceChildren();
    for (const [index, item] of items.entries()) {
      summary.append(createElement(
        "li",
        "price-summary-item",
        `${item.name}: ${formatPrice(item.price)} · tu estimación: ${formatPrice(item.guess)} · ${item.points} ${item.points === 1 ? "punto" : "puntos"}`,
      ));
    }
    completion.append(palitoControl);
    completion.hidden = false;
  }

  slider.addEventListener("input", () => {
    const item = items[currentItem];
    item.guess = Number(slider.value);
    guessLabel.textContent = `Tu estimación: ${formatPrice(item.guess)}`;
  });

  image.addEventListener("error", () => {
    image.hidden = true;
    imageFallback.hidden = false;
  });

  resolveButton.addEventListener("click", () => {
    const item = items[currentItem];
    if (item.points !== null) {
      return;
    }
    item.points = getPoints(item.guess, item.scoringRanges);
    totalPoints += item.points;
    item.resultMessage = `El precio era ${formatPrice(item.price)}. Tu estimación fue ${formatPrice(item.guess)}. ${item.points} ${item.points === 1 ? "punto" : "puntos"}.`;
    renderRound();
    progress.textContent = `OBJETO ${currentItem + 1} DE ${items.length} · PUNTOS: ${totalPoints}`;
  });

  nextButton.addEventListener("click", () => {
    if (items[currentItem].points === null) {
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
    renderPalitos();
  } else {
    roundPanel.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LOS SIETE OBJETOS";
  }

  return () => container.replaceChildren();
}
