function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined && text !== null) {
    element.textContent = text;
  }
  return element;
}

function formatMoney(amount) {
  return `${amount} €`;
}

function validateGame(game) {
  const budget = game.budgetPerTheme ?? 20;
  if (!Number.isInteger(budget) || budget < 0) {
    throw new Error("budgetPerTheme debe ser un número entero mayor o igual que 0.");
  }

  if (!Array.isArray(game.themes) || game.themes.length === 0) {
    throw new Error("This or That necesita al menos una temática.");
  }

  for (const [themeIndex, theme] of game.themes.entries()) {
    if (!theme || typeof theme.title !== "string" || !Array.isArray(theme.items) || theme.items.length === 0) {
      throw new Error(`La temática ${themeIndex + 1} necesita un título y al menos un objeto.`);
    }

    for (const [itemIndex, item] of theme.items.entries()) {
      if (
        !item
        || typeof item.name !== "string"
        || typeof item.bid !== "number"
        || !Number.isFinite(item.bid)
        || item.bid < 0
      ) {
        throw new Error(
          `El objeto ${itemIndex + 1} de la temática "${theme.title || themeIndex + 1}" necesita un nombre y una puja numérica >= 0.`,
        );
      }
    }
  }
}

function createStyles() {
  const style = document.createElement("style");
  style.textContent = `
    .tot-game {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .tot-header {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .tot-progress {
      font-size: 0.85rem;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.8;
      margin: 0;
    }
    .tot-theme-banner {
      padding: 0.9rem 1.1rem;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.16);
      text-align: center;
    }
    .tot-theme-label {
      display: block;
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      opacity: 0.75;
      margin-bottom: 0.25rem;
    }
    .tot-theme-title {
      margin: 0;
      font-size: 1.35rem;
    }
    .tot-round-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1rem;
      padding: 1.25rem;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.14);
      text-align: center;
    }
    .tot-item-name {
      margin: 0;
      font-size: 1.5rem;
    }
    .tot-item-image {
      max-width: 220px;
      max-height: 180px;
      border-radius: 10px;
      object-fit: cover;
    }
    .tot-bid-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      width: 100%;
    }
    .tot-bid-input-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .tot-bid-input {
      width: 96px;
      padding: 0.5rem 0.7rem;
      font-size: 1.15rem;
      font-weight: 600;
      text-align: center;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.35);
      background: rgba(0, 0, 0, 0.2);
      color: inherit;
    }
    .tot-bid-hint {
      margin: 0;
      font-size: 0.88rem;
      opacity: 0.82;
    }
    .tot-bid-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
    }
    .tot-feedback {
      margin: 0;
      padding: 0.75rem 1rem;
      border-radius: 10px;
      font-weight: 500;
      width: 100%;
      box-sizing: border-box;
    }
    .tot-feedback--win {
      background: rgba(46, 204, 113, 0.18);
      border: 1px solid rgba(46, 204, 113, 0.45);
    }
    .tot-feedback--lose {
      background: rgba(231, 76, 60, 0.18);
      border: 1px solid rgba(231, 76, 60, 0.45);
    }
    .tot-feedback--error {
      background: rgba(243, 156, 18, 0.2);
      border: 1px solid rgba(243, 156, 18, 0.5);
    }
    .tot-boards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
    }
    .tot-board {
      padding: 1rem;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .tot-board-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 0.5rem;
      margin-bottom: 0.65rem;
      padding-bottom: 0.45rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    }
    .tot-board-title {
      margin: 0;
      font-size: 1.05rem;
    }
    .tot-board-money {
      font-weight: 700;
      font-size: 1rem;
    }
    .tot-board-list {
      margin: 0;
      padding-left: 1.2rem;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }
    .tot-board-empty {
      margin: 0;
      font-size: 0.9rem;
      opacity: 0.65;
      font-style: italic;
    }
    .tot-summary-section {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .tot-summary-block {
      padding: 1rem;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .tot-summary-block h5 {
      margin: 0 0 0.75rem;
      font-size: 1.1rem;
    }
  `;
  return style;
}

export async function mountGame(container, game) {
  validateGame(game);

  const budgetPerTheme = game.budgetPerTheme ?? 20;
  const playerLabel = (typeof game.playerLabel === "string" && game.playerLabel.trim()) || "Tú";
  const opponentLabel = (typeof game.opponentLabel === "string" && game.opponentLabel.trim()) || "Yo";

  const themes = game.themes.map((theme) => ({
    title: theme.title.trim(),
    items: theme.items.map((item) => ({
      name: item.name.trim(),
      bid: Math.round(item.bid),
      image: typeof item.image === "string" ? item.image.trim() : "",
    })),
  }));

  const isConfigured = themes.every((theme) => (
    theme.title && theme.items.every((item) => item.name)
  ));

  let themeIndex = 0;
  let itemIndex = 0;
  let playerMoney = budgetPerTheme;
  let opponentMoney = budgetPerTheme;
  let playerItems = [];
  let opponentItems = [];
  let roundResolved = false;
  let palitos = 0;
  const completedThemes = [];

  const shell = createElement("section", "tot-game");
  const styles = createStyles();

  const header = createElement("header", "tot-header");
  const title = createElement("h3", "price-title", game.title);
  const description = createElement("p", "price-description", game.description);
  const progress = createElement("p", "tot-progress");

  // Sistema de palitos (misma estructura y clases que day-17.js)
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
    "Completa las temáticas, los objetos y tus pujas en public/content/days/day-22.json.",
  );
  setupMessage.hidden = isConfigured;

  // Zona de juego activo
  const playArea = createElement("div", "tot-play-area");

  const themeBanner = createElement("div", "tot-theme-banner");
  const themeLabel = createElement("span", "tot-theme-label");
  const themeTitle = createElement("h4", "tot-theme-title");
  themeBanner.append(themeLabel, themeTitle);

  const roundCard = createElement("section", "tot-round-card");
  const itemName = createElement("h4", "tot-item-name");
  const itemImage = document.createElement("img");
  itemImage.className = "tot-item-image";
  itemImage.alt = "";
  itemImage.hidden = true;

  const bidBox = createElement("div", "tot-bid-box");
  const bidInputRow = createElement("div", "tot-bid-input-row");
  const bidLabel = createElement("label", "tot-bid-label", "Tu puja (€):");
  bidLabel.htmlFor = "tot-bid-input";
  const bidInput = document.createElement("input");
  bidInput.id = "tot-bid-input";
  bidInput.className = "tot-bid-input";
  bidInput.type = "number";
  bidInput.min = "0";
  bidInput.max = String(budgetPerTheme);
  bidInput.step = "1";
  bidInput.value = "0";
  bidInputRow.append(bidLabel, bidInput);

  const bidHint = createElement("p", "tot-bid-hint");
  const bidActions = createElement("div", "tot-bid-actions");
  const bidForSelfButton = createElement("button", "video-game-button", `Lo quiero para mí (${playerLabel})`);
  bidForSelfButton.type = "button";
  const bidForOpponentButton = createElement(
    "button",
    "video-game-button video-game-button--secondary",
    `Que te lo lleves tú (${opponentLabel})`,
  );
  bidForOpponentButton.type = "button";
  bidActions.append(bidForSelfButton, bidForOpponentButton);

  bidBox.append(bidInputRow, bidHint, bidActions);

  const feedback = createElement("p", "tot-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.hidden = true;

  const nextButton = createElement("button", "video-game-button", "Siguiente objeto →");
  nextButton.type = "button";
  nextButton.hidden = true;

  roundCard.append(itemName, itemImage, bidBox, feedback, nextButton);

  // Listas de ambos jugadores en la temática actual
  const boards = createElement("div", "tot-boards");

  const playerBoard = createElement("section", "tot-board");
  const playerBoardHeader = createElement("div", "tot-board-header");
  const playerBoardTitle = createElement("h5", "tot-board-title", `Lista de ${playerLabel}`);
  const playerBoardMoney = createElement("span", "tot-board-money");
  playerBoardHeader.append(playerBoardTitle, playerBoardMoney);
  const playerBoardContent = createElement("div");
  playerBoard.append(playerBoardHeader, playerBoardContent);

  const opponentBoard = createElement("section", "tot-board");
  const opponentBoardHeader = createElement("div", "tot-board-header");
  const opponentBoardTitle = createElement("h5", "tot-board-title", `Lista de ${opponentLabel}`);
  const opponentBoardMoney = createElement("span", "tot-board-money");
  opponentBoardHeader.append(opponentBoardTitle, opponentBoardMoney);
  const opponentBoardContent = createElement("div");
  opponentBoard.append(opponentBoardHeader, opponentBoardContent);

  boards.append(playerBoard, opponentBoard);
  playArea.append(themeBanner, roundCard, boards);

  // Resumen entre temáticas
  const themeSummary = createElement("section", "tot-summary-section");
  themeSummary.hidden = true;
  const themeSummaryTitle = createElement("h4", "price-title");
  const themeSummaryBoards = createElement("div", "tot-boards");
  const nextThemeButton = createElement("button", "video-game-button", "Siguiente temática →");
  nextThemeButton.type = "button";
  themeSummary.append(themeSummaryTitle, themeSummaryBoards, nextThemeButton);

  // Pantalla final
  const completion = createElement("section", "tot-summary-section");
  completion.hidden = true;
  const completionTitle = createElement("h4", "price-title", "¡Fin del This or That! Así han quedado vuestras creaciones:");
  const completionPalitos = createElement("p", "price-final-score");
  const completionDetails = createElement("div", "tot-summary-section");
  completion.append(completionTitle, completionPalitos, completionDetails);

  shell.append(styles, header, setupMessage, playArea, themeSummary, completion);
  container.replaceChildren(shell);

  function renderPalitos() {
    palitoCount.textContent = `Palitos: ${palitos}`;
    if (!completion.hidden) {
      completionPalitos.textContent = `Palitos añadidos: ${palitos}.`;
    }
  }

  function buildListElement(items) {
    if (items.length === 0) {
      return createElement("p", "tot-board-empty", "Todavía no hay nada aquí.");
    }
    const list = createElement("ul", "tot-board-list");
    for (const entry of items) {
      list.append(createElement("li", "", entry));
    }
    return list;
  }

  function renderBoards() {
    playerBoardMoney.textContent = `Saldo: ${formatMoney(playerMoney)}`;
    opponentBoardMoney.textContent = `Saldo: ${formatMoney(opponentMoney)}`;
    playerBoardContent.replaceChildren(buildListElement(playerItems));
    opponentBoardContent.replaceChildren(buildListElement(opponentItems));
  }

  function renderRound() {
    const theme = themes[themeIndex];
    const item = theme.items[itemIndex];
    roundResolved = false;

    playArea.hidden = false;
    themeSummary.hidden = true;
    completion.hidden = true;

    progress.textContent = `TEMÁTICA ${themeIndex + 1} DE ${themes.length} · OBJETO ${itemIndex + 1} DE ${theme.items.length}`;
    themeLabel.textContent = `Temática ${themeIndex + 1} de ${themes.length}`;
    themeTitle.textContent = theme.title;
    itemName.textContent = item.name;

    if (item.image) {
      itemImage.src = new URL(item.image, document.baseURI).href;
      itemImage.alt = item.name;
      itemImage.hidden = false;
    } else {
      itemImage.hidden = true;
    }

    bidInput.min = "0";
    bidInput.max = String(playerMoney);
    bidInput.value = "0";
    bidInput.disabled = playerMoney === 0;
    bidForSelfButton.disabled = false;
    bidForOpponentButton.disabled = false;
    bidBox.hidden = false;

    bidHint.textContent = playerMoney === 0
      ? "Te has quedado sin dinero en esta temática: solo puedes pujar 0 €."
      : `Puedes pujar entre 0 € y ${formatMoney(playerMoney)}.`;

    feedback.hidden = true;
    feedback.textContent = "";
    feedback.className = "tot-feedback";
    nextButton.hidden = true;

    renderBoards();
  }

  function resolveBid(target) {
    if (roundResolved) {
      return;
    }

    const rawValue = bidInput.value.trim();
    const playerBid = Number(rawValue);

    if (rawValue === "" || !Number.isInteger(playerBid) || playerBid < 0 || playerBid > playerMoney) {
      feedback.hidden = false;
      feedback.className = "tot-feedback tot-feedback--error";
      feedback.textContent = `Introduce un número entero entre 0 y ${playerMoney}.`;
      return;
    }

    const theme = themes[themeIndex];
    const item = theme.items[itemIndex];
    const plannedOpponentBid = item.bid;
    const effectiveOpponentBid = Math.min(plannedOpponentBid, opponentMoney);
    const playerWonAuction = playerBid >= effectiveOpponentBid;

    let recipient;
    if (target === "self") {
      recipient = playerWonAuction ? "player" : "opponent";
    } else {
      recipient = playerWonAuction ? "opponent" : "player";
    }

    if (playerWonAuction) {
      playerMoney -= playerBid;
    } else {
      opponentMoney -= effectiveOpponentBid;
    }

    if (recipient === "player") {
      playerItems.push(item.name);
    } else {
      opponentItems.push(item.name);
    }

    roundResolved = true;
    bidInput.disabled = true;
    bidForSelfButton.disabled = true;
    bidForOpponentButton.disabled = true;

    const opponentBidNote = effectiveOpponentBid < plannedOpponentBid
      ? `${formatMoney(effectiveOpponentBid)} (tenía ${formatMoney(plannedOpponentBid)}, pero solo le quedaban ${formatMoney(effectiveOpponentBid)})`
      : formatMoney(effectiveOpponentBid);

    const actionText = target === "self" ? "quedártelo" : `que se lo llevara ${opponentLabel}`;
    const recipientText = recipient === "player" ? playerLabel : opponentLabel;

    feedback.hidden = false;
    if (playerWonAuction) {
      feedback.className = "tot-feedback tot-feedback--win";
      feedback.textContent = `¡Ganas la puja! Apostaste ${formatMoney(playerBid)} para ${actionText} frente a mi puja de ${opponentBidNote}. "${item.name}" va para ${recipientText} y pagas ${formatMoney(playerBid)}.`;
    } else {
      feedback.className = "tot-feedback tot-feedback--lose";
      feedback.textContent = `Gano yo la puja. Apostaste ${formatMoney(playerBid)} para ${actionText}, pero mi puja era de ${opponentBidNote}. "${item.name}" va para ${recipientText} y pago ${formatMoney(effectiveOpponentBid)}.`;
    }

    nextButton.hidden = false;
    nextButton.textContent = itemIndex === theme.items.length - 1
      ? "Ver resumen de la temática →"
      : "Siguiente objeto →";

    renderBoards();
  }

  function createStaticBoard(ownerLabel, moneyLeft, items) {
    const board = createElement("section", "tot-board");
    const boardHeader = createElement("div", "tot-board-header");
    boardHeader.append(
      createElement("h5", "tot-board-title", ownerLabel),
      createElement("span", "tot-board-money", `Sobraron ${formatMoney(moneyLeft)}`),
    );
    board.append(boardHeader, buildListElement(items));
    return board;
  }

  function renderThemeSummary() {
    const theme = themes[themeIndex];
    completedThemes.push({
      title: theme.title,
      playerMoney,
      opponentMoney,
      playerItems: [...playerItems],
      opponentItems: [...opponentItems],
    });

    playArea.hidden = true;
    themeSummary.hidden = false;
    themeSummaryTitle.textContent = `Resultado de "${theme.title}"`;
    themeSummaryBoards.replaceChildren(
      createStaticBoard(`Lista de ${playerLabel}`, playerMoney, playerItems),
      createStaticBoard(`Lista de ${opponentLabel}`, opponentMoney, opponentItems),
    );
    nextThemeButton.textContent = themeIndex === themes.length - 1
      ? "Ver resultado final →"
      : "Siguiente temática →";
  }

  function renderCompletion() {
    header.hidden = true;
    playArea.hidden = true;
    themeSummary.hidden = true;
    completionPalitos.textContent = `Palitos añadidos: ${palitos}.`;
    completionDetails.replaceChildren();

    for (const finished of completedThemes) {
      const block = createElement("article", "tot-summary-block");
      block.append(createElement("h5", "", finished.title));
      const grid = createElement("div", "tot-boards");
      grid.append(
        createStaticBoard(`Lista de ${playerLabel}`, finished.playerMoney, finished.playerItems),
        createStaticBoard(`Lista de ${opponentLabel}`, finished.opponentMoney, finished.opponentItems),
      );
      block.append(grid);
      completionDetails.append(block);
    }

    completion.append(palitoControl);
    completion.hidden = false;
  }

  itemImage.addEventListener("error", () => {
    itemImage.hidden = true;
  });

  bidForSelfButton.addEventListener("click", () => resolveBid("self"));
  bidForOpponentButton.addEventListener("click", () => resolveBid("opponent"));

  nextButton.addEventListener("click", () => {
    if (!roundResolved) {
      return;
    }
    const theme = themes[themeIndex];
    if (itemIndex === theme.items.length - 1) {
      renderThemeSummary();
      return;
    }
    itemIndex += 1;
    renderRound();
  });

  nextThemeButton.addEventListener("click", () => {
    if (themeIndex === themes.length - 1) {
      renderCompletion();
      return;
    }
    themeIndex += 1;
    itemIndex = 0;
    playerMoney = budgetPerTheme;
    opponentMoney = budgetPerTheme;
    playerItems = [];
    opponentItems = [];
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
    playArea.hidden = true;
    palitoControl.hidden = true;
    progress.textContent = "FALTAN DATOS PARA CONFIGURAR LAS TEMÁTICAS";
  }

  return () => container.replaceChildren();
}