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

function validateGame(game) {
  if (!Array.isArray(game.sets) || game.sets.length !== 3) {
    throw new Error("Aguanta o Cambia necesita exactamente tres tandas.");
  }

  for (const [setIndex, set] of game.sets.entries()) {
    if (
      !set
      || typeof set.theme !== "string"
      || !Array.isArray(set.boxes)
      || set.boxes.length !== 10
      || set.boxes.some((box) => (
        !box || typeof box.value !== "string" || typeof box.clue !== "string"
      ))
    ) {
      throw new Error(`La tanda ${setIndex + 1} debe tener una temática y exactamente diez cajas con valor y pista.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const sets = game.sets.map((set) => ({
    theme: set.theme.trim(),
    boxes: set.boxes.map((box, index) => ({
      number: index + 1,
      value: box.value.trim(),
      clue: box.clue.trim(),
      used: false,
      clueRevealed: false,
      valueRevealed: false,
    })),
  }));
  const isConfigured = sets.every((set) => (
    set.theme && set.boxes.every((box) => box.value && box.clue)
  ));

  let setIndex = 0;
  let round = 1;
  let phase = "pick-two";
  let firstPick = null;
  let heldBox = null;
  let discardedBox = null;

  const shell = createElement("section", "hold-swap-game");
  const header = createElement("header", "hold-swap-header");
  const title = createElement("h3", "hold-swap-title", game.title);
  const description = createElement("p", "hold-swap-description", game.description);
  const progress = createElement("p", "hold-swap-progress");
  header.append(title, description, progress);

  const setupMessage = createElement(
    "p",
    "hold-swap-setup",
    "En public/content/days/day-16.json, personaliza las tres temáticas y completa las diez cajas de cada tanda. Cada caja necesita un value (lo que contiene) y una clue (su pista).",
  );
  setupMessage.hidden = isConfigured;

  const gamePanel = createElement("section", "hold-swap-panel");
  const theme = createElement("h4", "hold-swap-theme");
  const instruction = createElement("p", "hold-swap-instruction");
  const revealedPair = createElement("div", "hold-swap-pair");
  const boxGrid = createElement("div", "hold-swap-grid");
  boxGrid.setAttribute("aria-label", "Cajas de la tanda");
  const choices = createElement("div", "hold-swap-choices");
  const feedback = createElement("p", "hold-swap-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const actionButton = createElement("button", "video-game-button");
  actionButton.type = "button";
  actionButton.hidden = true;
  gamePanel.append(theme, instruction, revealedPair, choices, boxGrid, feedback, actionButton);

  const completion = createElement("section", "hold-swap-completion");
  completion.hidden = true;
  const completionTitle = createElement("h4", "hold-swap-title");
  const completionText = createElement("p", "hold-swap-description");
  completion.append(completionTitle, completionText);
  shell.append(header, setupMessage, gamePanel, completion);
  container.replaceChildren(shell);

  function getCurrentSet() {
    return sets[setIndex];
  }

  function getAvailableBoxes() {
    return getCurrentSet().boxes.filter((box) => !box.used);
  }

  function createRevealedBox(box, { canChoose = false } = {}) {
    const card = createElement("article", "hold-swap-card");
    const label = createElement("span", "hold-swap-card-number", `Caja ${box.number}`);
    const clue = createElement(
      "p",
      "hold-swap-card-clue",
      box.clueRevealed ? box.clue : "Pista todavía oculta",
    );
    card.append(label, clue);

    if (box.valueRevealed) {
      card.append(createElement("p", "hold-swap-card-value", box.value));
    }

    if (canChoose) {
      const chooseButton = createElement(
        "button",
        "video-game-button hold-swap-choice-button",
        box === heldBox ? "Aguantar esta caja" : "Cambiar a esta caja",
      );
      chooseButton.type = "button";
      chooseButton.addEventListener("click", () => selectBetween(box));
      card.append(chooseButton);
    }
    return card;
  }

  function revealClue(box) {
    box.clueRevealed = true;
    box.used = true;
  }

  function selectBetween(selectedBox) {
    if (phase !== "choose-between") {
      return;
    }
    const previousHeldBox = heldBox;
    const candidateBox = discardedBox;
    discardedBox = selectedBox === previousHeldBox ? candidateBox : previousHeldBox;
    heldBox = selectedBox;
    discardedBox.valueRevealed = true;

    if (round < 3) {
      phase = "discard-revealed";
      feedback.textContent = `La caja ${discardedBox.number} descartada contenía: ${discardedBox.value}`;
      actionButton.textContent = "Siguiente ronda →";
      actionButton.hidden = false;
    } else {
      phase = "final-discard";
      feedback.textContent = `Primero, la caja descartada ${discardedBox.number} contenía: ${discardedBox.value}`;
      actionButton.textContent = "Revelar la caja que aguantas";
      actionButton.hidden = false;
    }
    render();
  }

  function startNextRound() {
    if (phase === "discard-revealed" && round < 3) {
      round += 1;
      phase = "pick-one";
      discardedBox = null;
      feedback.textContent = "";
      render();
    }
  }

  function selectBox(box) {
    if (!getAvailableBoxes().includes(box)) {
      return;
    }

    if (phase === "pick-two") {
      if (!firstPick) {
        firstPick = box;
        feedback.textContent = "Ahora elige la segunda caja.";
        render();
        return;
      }

      if (box === firstPick) {
        return;
      }
      revealClue(firstPick);
      revealClue(box);
      heldBox = firstPick;
      discardedBox = box;
      phase = "choose-between";
      feedback.textContent = "Las dos pistas están a la vista. ¿Cuál aguantas?";
      render();
      return;
    }

    if (phase === "pick-one") {
      revealClue(box);
      discardedBox = box;
      phase = "choose-between";
      feedback.textContent = "Compara las dos pistas: ¿aguantas la caja que tienes o cambias?";
      render();
    }
  }

  function revealRemainingBoxes() {
    for (const box of getCurrentSet().boxes) {
      box.clueRevealed = true;
      box.valueRevealed = true;
    }
    phase = "all-revealed";
    feedback.textContent = "Estas son todas las cajas de la tanda.";
    actionButton.textContent = setIndex === sets.length - 1
      ? "Terminar juego"
      : "Siguiente temática →";
    actionButton.hidden = false;
    render();
  }

  function revealHeldBox() {
    if (phase !== "final-discard") {
      return;
    }
    heldBox.valueRevealed = true;
    phase = "final-held";
    feedback.textContent = `La caja que aguantaste, ${heldBox.number}, contenía: ${heldBox.value}`;
    actionButton.textContent = "Revelar todas las cajas";
    actionButton.hidden = false;
    render();
  }

  function render() {
    const currentSet = getCurrentSet();
    theme.textContent = currentSet.theme;
    progress.textContent = `TANDA ${setIndex + 1} DE ${sets.length} · RONDA ${round} DE 3`;
    boxGrid.replaceChildren();
    choices.replaceChildren();
    revealedPair.replaceChildren();
    instruction.textContent = phase === "pick-two"
      ? firstPick
        ? "Has elegido una caja. Elige otra para descubrir sus dos pistas."
        : "Elige dos cajas para revelar sus pistas."
      : phase === "pick-one"
        ? `Elige una caja nueva para compararla con la caja ${heldBox.number} que aguantas.`
        : phase === "choose-between"
          ? "Compara las pistas y elige cuál quieres aguantar."
          : phase === "discard-revealed"
            ? "La caja descartada ya ha revelado su contenido."
            : phase === "final-discard"
              ? "Ronda final: primero se revela la caja descartada."
              : phase === "final-held"
                ? "Ahora se revela la caja que has decidido aguantar."
                : phase === "all-revealed"
                  ? "Tanda completada."
                  : "";

    for (const box of currentSet.boxes) {
      const boxButton = createElement(
        "button",
        "hold-swap-box",
        box.valueRevealed && phase !== "all-revealed"
          ? `Caja ${box.number}: ${box.value}`
          : `Caja ${box.number}`,
      );
      boxButton.type = "button";
      boxButton.disabled = box.used || !["pick-two", "pick-one"].includes(phase);
      boxButton.classList.toggle("hold-swap-box--used", box.used);
      boxButton.classList.toggle("hold-swap-box--selected", box === firstPick && phase === "pick-two");
      if (phase === "all-revealed") {
        boxButton.append(
          createElement("span", "hold-swap-box-clue", box.clue),
          createElement("span", "hold-swap-box-value", box.value),
        );
      }
      boxButton.addEventListener("click", () => selectBox(box));
      boxGrid.append(boxButton);
    }

    if (phase === "choose-between") {
      if (heldBox && heldBox !== discardedBox) {
        revealedPair.append(createRevealedBox(heldBox, { canChoose: true }));
      }
      if (discardedBox) {
        revealedPair.append(createRevealedBox(discardedBox, { canChoose: true }));
      }
    } else if (phase === "discard-revealed") {
      if (heldBox) {
        revealedPair.append(createRevealedBox(heldBox));
      }
      if (discardedBox) {
        revealedPair.append(createRevealedBox(discardedBox));
      }
    } else if (phase === "final-discard" || phase === "final-held") {
      if (heldBox) {
        revealedPair.append(createRevealedBox(heldBox));
      }
      if (discardedBox) {
        revealedPair.append(createRevealedBox(discardedBox));
      }
    } else if (heldBox && (phase === "pick-one" || phase === "pick-two")) {
      revealedPair.append(createRevealedBox(heldBox));
    }

    actionButton.hidden = !["discard-revealed", "final-discard", "final-held", "all-revealed"].includes(phase);
  }

  actionButton.addEventListener("click", () => {
    if (phase === "discard-revealed") {
      startNextRound();
    } else if (phase === "final-discard") {
      revealHeldBox();
    } else if (phase === "final-held") {
      revealRemainingBoxes();
    } else if (phase === "all-revealed") {
      if (setIndex === sets.length - 1) {
        gamePanel.hidden = true;
        completionTitle.textContent = "¡Has terminado el juego, seguro que has tradeado los mejores, pero no pasa nada porque te AMO GUAPA!";
        completionText.textContent = "";
        completion.hidden = false;
        header.hidden = true;
      } else {
        setIndex += 1;
        round = 1;
        phase = "pick-two";
        firstPick = null;
        heldBox = null;
        discardedBox = null;
        feedback.textContent = "";
        render();
      }
    }
  });

  if (isConfigured) {
    setupMessage.hidden = true;
    render();
  } else {
    gamePanel.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS TRES TANDAS";
  }

  return () => container.replaceChildren();
}
