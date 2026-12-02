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
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es");
}

function validateGame(game) {
  if (!Array.isArray(game.songs) || game.songs.length !== 5) {
    throw new Error("El juego del día 3 debe tener exactamente cinco canciones.");
  }

  for (const [index, song] of game.songs.entries()) {
    const segments = typeof song.src === "string" ? song.src.split("/") : [];
    if (
      typeof song.src !== "string"
      || !song.src
      || song.src.startsWith("/")
      || song.src.includes("\\")
      || /^[a-z][a-z\d+.-]*:/i.test(song.src)
      || segments.includes("..")
      || !Array.isArray(song.acceptedAnswers)
      || song.acceptedAnswers.length === 0
      || song.acceptedAnswers.some((answer) => typeof answer !== "string" || !answer.trim())
    ) {
      throw new Error(`La configuración de la canción ${index + 1} no es válida.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  let currentSong = 0;
  let audioObjectUrl;
  let loadController;
  let loadVersion = 0;
  let primaryStart;
  let hintUsed = false;
  let isPlaying = false;
  let destroyed = false;
  let playbackTimer;

  const shell = createElement("section", "song-game");
  const header = createElement("header", "song-game-header");
  const title = createElement("h3", "song-game-title", game.title);
  const description = createElement("p", "song-game-description", game.description);
  const progress = createElement("p", "song-game-progress");
  const audio = document.createElement("audio");
  audio.preload = "auto";
  audio.hidden = true;

  const controls = createElement("div", "song-game-audio-controls");
  const listenButton = createElement("button", "video-game-button", "Escuchar fragmento (1 s)");
  listenButton.type = "button";
  const hintButton = createElement("button", "video-game-button video-game-button--secondary", "Pedir pista (+1 s)");
  hintButton.type = "button";
  hintButton.disabled = true;
  controls.append(listenButton, hintButton);

  const status = createElement("p", "song-game-status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  const answerForm = createElement("form", "song-game-answer-form");
  const answerLabel = createElement("label", "video-game-label", "¿Cómo se llama la canción?");
  const answerInput = createElement("input", "video-game-input");
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.placeholder = "Escribe el título…";
  const answerButton = createElement("button", "video-game-button", "Comprobar respuesta");
  answerButton.type = "submit";
  answerButton.disabled = true;
  const answerControls = createElement("div", "song-game-answer-controls");
  answerControls.append(answerInput, answerButton);
  answerLabel.append(answerControls);
  answerForm.append(answerLabel);

  const feedback = createElement("p", "song-game-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const nextButton = createElement("button", "video-game-button", "Siguiente canción →");
  nextButton.type = "button";
  nextButton.hidden = true;

  const completion = createElement("div", "song-game-completion");
  completion.hidden = true;
  completion.append(
    createElement("span", "video-game-completion-star", "✦"),
    createElement("h4", "song-game-title", "¡Has llegado al final del concierto!"),
    createElement("p", "song-game-description", "Gracias por jugar y por tener tanta cultura musical, quiero que sigas siendo mi copilota DJ. Te quiero guapa.")
  );

  header.append(title, description, progress);
  shell.append(header, audio, controls, status, answerForm, feedback, nextButton, completion);
  container.replaceChildren(shell);

  function setControlsDisabled(disabled) {
    listenButton.disabled = disabled;
    hintButton.disabled = disabled || hintUsed || primaryStart === undefined;
    answerInput.disabled = disabled;
    answerButton.disabled = disabled || primaryStart === undefined;
  }

  function clearAudioSource() {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    if (audioObjectUrl) {
      URL.revokeObjectURL(audioObjectUrl);
      audioObjectUrl = undefined;
    }
  }

  function loadSong(index) {
    currentSong = index;
    loadVersion += 1;
    const currentLoad = loadVersion;
    loadController?.abort();
    loadController = new AbortController();
    clearTimeout(playbackTimer);
    clearAudioSource();
    primaryStart = undefined;
    hintUsed = false;
    isPlaying = false;
    progress.textContent = `CANCIÓN ${index + 1} DE ${game.songs.length}`;
    answerInput.value = "";
    answerInput.disabled = true;
    answerButton.disabled = true;
    listenButton.disabled = true;
    hintButton.disabled = true;
    answerForm.hidden = false;
    controls.hidden = false;
    feedback.textContent = "";
    feedback.classList.remove("song-game-feedback--correct", "song-game-feedback--incorrect");
    nextButton.hidden = true;
    nextButton.textContent = index === game.songs.length - 1
      ? "Terminar el juego ✓"
      : "Siguiente canción →";
    status.textContent = `Preparando ${game.songs[index].src}…`;
    status.classList.remove("song-game-status--error");

    fetch(new URL(game.songs[index].src, document.baseURI), { signal: loadController.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`No se pudo cargar el audio “${game.songs[index].src}” (HTTP ${response.status}).`);
        }
        return response.blob();
      })
      .then((blob) => {
        if (destroyed || currentLoad !== loadVersion) {
          return null;
        }
        audioObjectUrl = URL.createObjectURL(blob);
        return new Promise((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            cleanup();
            reject(new Error("El audio tardó demasiado en prepararse."));
          }, 20000);

          function cleanup() {
            window.clearTimeout(timeout);
            audio.removeEventListener("canplay", onReady);
            audio.removeEventListener("error", onError);
            loadController?.signal.removeEventListener("abort", onAbort);
          }

          function onReady() {
            cleanup();
            resolve();
          }

          function onError() {
            cleanup();
            reject(new Error("El navegador no puede reproducir este archivo de audio. Prueba con MP3, M4A u OGG."));
          }

          function onAbort() {
            cleanup();
            reject(new Error("Se canceló la carga de la canción."));
          }

          audio.addEventListener("canplay", onReady, { once: true });
          audio.addEventListener("error", onError, { once: true });
          loadController?.signal.addEventListener("abort", onAbort, { once: true });
          audio.src = audioObjectUrl;
          audio.load();
        });
      })
      .then(() => {
        if (destroyed || currentLoad !== loadVersion) {
          return;
        }
        if (!Number.isFinite(audio.duration) || audio.duration < 3) {
          throw new Error("Cada canción debe durar al menos 3 segundos para ofrecer dos fragmentos distintos.");
        }
        status.textContent = "Audio listo. Pulsa para escuchar un segundo aleatorio.";
        answerInput.disabled = false;
        listenButton.disabled = false;
        answerInput.focus();
      })
      .catch((error) => {
        if (destroyed || currentLoad !== loadVersion || error.name === "AbortError") {
          return;
        }
        console.error("No se pudo preparar la canción.", error);
        status.textContent = error.message;
        status.classList.add("song-game-status--error");
      });
  }

  function chooseRandomStart(excludedStart) {
    const latestStart = Math.max(0, audio.duration - 1);
    if (excludedStart === undefined) {
      return Math.random() * latestStart;
    }

    let start;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      start = Math.random() * latestStart;
      if (Math.abs(start - excludedStart) >= 1) {
        return start;
      }
    }

    return Math.abs(excludedStart) >= Math.abs(latestStart - excludedStart)
      ? latestStart
      : 0;
  }

  function seekTo(start) {
    if (Math.abs(audio.currentTime - start) < 0.02 && audio.readyState >= 2) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error("No se pudo buscar el fragmento en la canción."));
      }, 10000);

      function cleanup() {
        window.clearTimeout(timeout);
        audio.removeEventListener("seeked", onSeeked);
        audio.removeEventListener("error", onError);
      }

      function onSeeked() {
        cleanup();
        if (Math.abs(audio.currentTime - start) > 0.2) {
          reject(new Error("El audio no llegó al fragmento seleccionado."));
          return;
        }
        resolve();
      }

      function onError() {
        cleanup();
        reject(new Error("No se pudo leer este fragmento de audio."));
      }

      audio.addEventListener("seeked", onSeeked, { once: true });
      audio.addEventListener("error", onError, { once: true });
      audio.currentTime = start;
    });
  }

  async function playClip(isHint) {
    if (isPlaying || isHint && (primaryStart === undefined || hintUsed)) {
      return;
    }

    isPlaying = true;
    setControlsDisabled(true);
    status.textContent = isHint ? "Reproduciendo la pista…" : "Reproduciendo el fragmento…";
    status.classList.remove("song-game-status--error");
    try {
      const start = isHint
        ? chooseRandomStart(primaryStart)
        : primaryStart === undefined
          ? chooseRandomStart()
          : primaryStart;
      await seekTo(start);
      await audio.play();
      if (!isHint) {
        primaryStart = start;
        hintButton.disabled = false;
      } else {
        hintUsed = true;
      }

      await new Promise((resolve) => {
        playbackTimer = window.setTimeout(resolve, 1000);
      });
      audio.pause();
      if (isHint) {
        status.textContent = "Pista escuchada. Ya puedes responder.";
      } else {
        status.textContent = "Fragmento escuchado. Puedes repetirlo, pedir una pista o responder.";
      }
    } catch (error) {
      console.error("No se pudo reproducir el fragmento.", error);
      status.textContent = error.message || "No se pudo reproducir el audio.";
      status.classList.add("song-game-status--error");
    } finally {
      isPlaying = false;
      setControlsDisabled(false);
    }
  }

  listenButton.addEventListener("click", () => playClip(false));
  hintButton.addEventListener("click", () => playClip(true));

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (primaryStart === undefined) {
      status.textContent = "Escucha primero el fragmento antes de responder.";
      return;
    }
    const answer = normalizeAnswer(answerInput.value);
    if (!answer) {
      answerInput.focus();
      status.textContent = "Escribe una respuesta antes de comprobarla.";
      return;
    }

    const song = game.songs[currentSong];
    const isCorrect = song.acceptedAnswers.some((accepted) => normalizeAnswer(accepted) === answer);
    feedback.textContent = isCorrect
      ? "¡Correcto! Has acertado la canción."
      : `No era esa. La respuesta correcta era: ${song.acceptedAnswers[0]}`;
    feedback.classList.toggle("song-game-feedback--correct", isCorrect);
    feedback.classList.toggle("song-game-feedback--incorrect", !isCorrect);
    status.textContent = "";
    answerForm.hidden = true;
    controls.hidden = true;
    nextButton.hidden = false;
  });

  nextButton.addEventListener("click", () => {
    if (currentSong === game.songs.length - 1) {
      clearAudioSource();
      status.hidden = true;
      feedback.hidden = true;
      nextButton.hidden = true;
      completion.hidden = false;
      return;
    }
    loadSong(currentSong + 1);
  });

  loadSong(0);
  return () => {
    destroyed = true;
    loadVersion += 1;
    loadController?.abort();
    clearTimeout(playbackTimer);
    clearAudioSource();
  };
}
