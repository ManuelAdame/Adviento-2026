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
    .toLocaleUpperCase("es")
    .replace(/[^A-Z]/g, "");
}

function validateGame(game) {
  if (
    !Number.isInteger(game.rows)
    || !Number.isInteger(game.columns)
    || game.rows < 1
    || game.columns < 1
    || !Array.isArray(game.entries)
    || game.entries.length < 1
  ) {
    throw new Error("El crucigrama necesita una cuadrícula y al menos una palabra.");
  }

  const letters = new Map();
  for (const [index, entry] of game.entries.entries()) {
    if (!entry || typeof entry !== "object" || typeof entry.answer !== "string") {
      throw new Error(`La pista ${index + 1} del crucigrama no tiene una respuesta válida.`);
    }
    const answer = normalizeAnswer(entry.answer);
    if (
      !["across", "down"].includes(entry.direction)
      || !Number.isInteger(entry.row)
      || !Number.isInteger(entry.column)
      || entry.row < 0
      || entry.column < 0
      || typeof entry.clue !== "string"
      || !entry.clue.trim()
      || !answer
    ) {
      throw new Error(`La pista ${index + 1} del crucigrama no tiene una configuración válida.`);
    }

    for (let offset = 0; offset < answer.length; offset += 1) {
      const row = entry.row + (entry.direction === "down" ? offset : 0);
      const column = entry.column + (entry.direction === "across" ? offset : 0);
      if (row >= game.rows || column >= game.columns) {
        throw new Error(`La respuesta de la pista ${index + 1} no cabe en la cuadrícula.`);
      }
      const key = `${row},${column}`;
      if (letters.has(key) && letters.get(key) !== answer[offset]) {
        throw new Error(`Las respuestas se cruzan con letras distintas en la pista ${index + 1}.`);
      }
      letters.set(key, answer[offset]);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const entries = game.entries.map((entry, index) => ({
    ...entry,
    answer: normalizeAnswer(entry.answer),
    originalIndex: index,
    number: 0,
    cells: [],
    correct: false,
  }));
  const letters = new Map();
  const starts = new Map();

  for (const entry of entries) {
    const key = `${entry.row},${entry.column}`;
    if (!starts.has(key)) {
      starts.set(key, []);
    }
    starts.get(key).push(entry);
    entry.cells = [...entry.answer].map((_, offset) => {
      const row = entry.row + (entry.direction === "down" ? offset : 0);
      const column = entry.column + (entry.direction === "across" ? offset : 0);
      const cellKey = `${row},${column}`;
      if (!letters.has(cellKey)) {
        letters.set(cellKey, { row, column, entries: [] });
      }
      const cell = letters.get(cellKey);
      cell.entries.push(entry);
      return cell;
    });
  }

  let number = 0;
  for (let row = 0; row < game.rows; row += 1) {
    for (let column = 0; column < game.columns; column += 1) {
      const startingEntries = starts.get(`${row},${column}`);
      if (startingEntries) {
        number += 1;
        for (const entry of startingEntries) {
          entry.number = number;
        }
      }
    }
  }

  let activeEntry;
  let completed = false;
  const shell = createElement("section", "crossword-game");
  const header = createElement("header", "crossword-game-header");
  const title = createElement("h3", "crossword-game-title", game.title);
  const description = createElement("p", "crossword-game-description", game.description);
  const board = createElement("div", "crossword-board");
  board.setAttribute("role", "group");
  board.setAttribute("aria-label", "Cuadrícula del crucigrama");
  board.style.setProperty("--crossword-columns", String(game.columns));
  board.style.setProperty("--crossword-rows", String(game.rows));
  const clues = createElement("div", "crossword-clues");
  const acrossClues = createElement("section", "crossword-clue-group");
  const acrossHeading = createElement("h4", "crossword-clue-heading", "Horizontales");
  const acrossList = createElement("div", "crossword-clue-list");
  const downClues = createElement("section", "crossword-clue-group");
  const downHeading = createElement("h4", "crossword-clue-heading", "Verticales");
  const downList = createElement("div", "crossword-clue-list");
  const status = createElement("p", "crossword-status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  const checkButton = createElement("button", "video-game-button", "Comprobar crucigrama");
  checkButton.type = "button";
  const completion = createElement("div", "crossword-completion");
  completion.hidden = true;
  completion.append(
    createElement("span", "video-game-completion-star", "✦"),
    createElement("h4", "crossword-game-title", "¡Crucigrama completado!"),
    createElement("p", "crossword-game-description", "Has resuelto todas las palabras, no estabas tan dormida todavía. ¡Descansa ahora mailof!")
  );

  acrossClues.append(acrossHeading, acrossList);
  downClues.append(downHeading, downList);
  clues.append(acrossClues, downClues);
  header.append(title, description);
  shell.append(header, board, clues, status, checkButton, completion);
  container.replaceChildren(shell);

  const cellInputs = new Map();
  for (let row = 0; row < game.rows; row += 1) {
    for (let column = 0; column < game.columns; column += 1) {
      const key = `${row},${column}`;
      const cell = letters.get(key);
      if (!cell) {
        board.append(createElement("span", "crossword-cell crossword-cell--block"));
        continue;
      }

      const wrapper = createElement("label", "crossword-cell");
      wrapper.setAttribute("aria-label", `Fila ${row + 1}, columna ${column + 1}`);
      const startingEntries = starts.get(key);
      if (startingEntries) {
        wrapper.append(createElement("span", "crossword-cell-number", String(startingEntries[0].number)));
      }
      const input = createElement("input", "crossword-cell-input");
      input.type = "text";
      input.maxLength = 1;
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("aria-label", `Casilla fila ${row + 1}, columna ${column + 1}`);
      wrapper.append(input);
      board.append(wrapper);
      cellInputs.set(key, input);
    }
  }

  function activateEntry(entry) {
    if (!entry || completed) {
      return;
    }
    activeEntry = entry;
    for (const clueButton of shell.querySelectorAll(".crossword-clue-button")) {
      clueButton.classList.toggle("crossword-clue-button--active", clueButton.dataset.entryIndex === String(entry.originalIndex));
    }
  }

  function focusEntry(entry) {
    activateEntry(entry);
    if (entry && !completed) {
      cellInputs.get(`${entry.cells[0].row},${entry.cells[0].column}`).focus();
    }
  }

  function entryValue(entry) {
    return entry.cells
      .map((cell) => cellInputs.get(`${cell.row},${cell.column}`).value)
      .join("");
  }

  function updateEntryState(entry) {
    const value = normalizeAnswer(entryValue(entry));
    entry.correct = value === entry.answer;
    const clueButton = shell.querySelector(`[data-entry-index="${entry.originalIndex}"]`);
    clueButton?.classList.toggle("crossword-clue-button--solved", entry.correct);
    return value.length === entry.answer.length && !entry.correct;
  }

  function updateCellStates() {
    for (const [key, cell] of letters) {
      const input = cellInputs.get(key);
      const hasCorrectEntry = cell.entries.some((entry) => entry.correct);
      const hasIncorrectEntry = cell.entries.some((entry) => {
        const value = normalizeAnswer(entryValue(entry));
        return value.length === entry.answer.length && !entry.correct;
      });
      input.classList.toggle("crossword-cell-input--correct", hasCorrectEntry);
      input.classList.toggle("crossword-cell-input--incorrect", !hasCorrectEntry && hasIncorrectEntry);
    }
  }

  function renderClues(direction, list) {
    entries
      .filter((entry) => entry.direction === direction)
      .sort((left, right) => left.number - right.number)
      .forEach((entry) => {
        const clueButton = createElement("button", "crossword-clue-button");
        clueButton.type = "button";
        clueButton.dataset.entryIndex = String(entry.originalIndex);
        clueButton.append(
          createElement("span", "crossword-clue-number", `${entry.number}.`),
          createElement("span", "crossword-clue-text", entry.clue),
          createElement("span", "crossword-clue-length", `${entry.answer.length} letras`)
        );
        clueButton.addEventListener("click", () => focusEntry(entry));
        list.append(clueButton);
      });
  }

  renderClues("across", acrossList);
  renderClues("down", downList);

  for (const [key, input] of cellInputs) {
    const cell = letters.get(key);
    input.addEventListener("focus", () => {
      input.select();
      const candidate = activeEntry && activeEntry.cells.includes(cell)
        ? activeEntry
        : cell.entries[0];
      activateEntry(candidate);
    });
    input.addEventListener("input", () => {
      const value = normalizeAnswer(input.value);
      input.value = value.slice(-1);
      if (activeEntry && activeEntry.cells.includes(cell)) {
        for (const entry of cell.entries) {
          updateEntryState(entry);
        }
        updateCellStates();
        const index = activeEntry.cells.indexOf(cell);
        const nextCell = activeEntry.cells[index + 1];
        if (input.value && nextCell) {
          cellInputs.get(`${nextCell.row},${nextCell.column}`).focus();
        }
      }
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && !input.value && activeEntry?.cells.includes(cell)) {
        const index = activeEntry.cells.indexOf(cell);
        const previousCell = activeEntry.cells[index - 1];
        if (previousCell) {
          event.preventDefault();
          const previousInput = cellInputs.get(`${previousCell.row},${previousCell.column}`);
          previousInput.value = "";
          updateEntryState(activeEntry);
          previousInput.focus();
        }
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const candidate = cell.entries.find((entry) => entry.direction === "across") || cell.entries[0];
        activateEntry(candidate);
        const index = candidate.cells.indexOf(cell);
        const nextIndex = event.key === "ArrowRight" ? index + 1 : index - 1;
        const nextCell = candidate.cells[nextIndex];
        if (nextCell) {
          cellInputs.get(`${nextCell.row},${nextCell.column}`).focus();
        }
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const candidate = cell.entries.find((entry) => entry.direction === "down") || cell.entries[0];
        activateEntry(candidate);
        const index = candidate.cells.indexOf(cell);
        const nextIndex = event.key === "ArrowDown" ? index + 1 : index - 1;
        const nextCell = candidate.cells[nextIndex];
        if (nextCell) {
          cellInputs.get(`${nextCell.row},${nextCell.column}`).focus();
        }
      }
    });
  }

  checkButton.addEventListener("click", () => {
    let correctCount = 0;
    for (const entry of entries) {
      updateEntryState(entry);
      if (entry.correct) {
        correctCount += 1;
      }
    }

    if (correctCount === entries.length) {
      completed = true;
      for (const input of cellInputs.values()) {
        input.disabled = true;
      }
      status.textContent = `¡Perfecto! Has completado las ${entries.length} palabras.`;
      status.classList.remove("crossword-status--error");
      status.classList.add("crossword-status--success");
      checkButton.hidden = true;
      completion.hidden = false;
      return;
    }

    updateCellStates();
    const firstIncorrect = entries.find((entry) => !entry.correct);
    status.textContent = `Llevas ${correctCount} de ${entries.length} palabras correctas. Revisa las casillas marcadas en rojo.`;
    status.classList.add("crossword-status--error");
    if (firstIncorrect) {
      focusEntry(firstIncorrect);
    }
  });

  return () => container.replaceChildren();
}
