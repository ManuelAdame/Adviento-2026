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

function parseTimestamp(value) {
  const timestamp = value.trim();
  const minutesAndSeconds = /^(\d+):([0-5]\d)$/.exec(timestamp);
  if (minutesAndSeconds) {
    return (Number(minutesAndSeconds[1]) * 60) + Number(minutesAndSeconds[2]);
  }

  const hoursMinutesAndSeconds = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(timestamp);
  if (hoursMinutesAndSeconds) {
    return (Number(hoursMinutesAndSeconds[1]) * 3600)
      + (Number(hoursMinutesAndSeconds[2]) * 60)
      + Number(hoursMinutesAndSeconds[3]);
  }

  return null;
}

function formatTime(seconds) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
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
  if (!Array.isArray(game.videos) || game.videos.length !== 5) {
    throw new Error("El juego del día 1 debe tener exactamente cinco vídeos configurados.");
  }

  for (const [index, video] of game.videos.entries()) {
    const segments = typeof video.src === "string" ? video.src.split("/") : [];
    if (
      typeof video.title !== "string"
      || typeof video.question !== "string"
      || !Array.isArray(video.acceptedAnswers)
      || video.acceptedAnswers.length === 0
      || video.acceptedAnswers.some((answer) => typeof answer !== "string" || !answer.trim())
      || !video.src
      || video.src.startsWith("/")
      || video.src.includes("\\")
      || /^[a-z][a-z\d+.-]*:/i.test(video.src)
      || segments.includes("..")
    ) {
      throw new Error(`La configuración del vídeo ${index + 1} no es válida.`);
    }
  }
}

export async function mountGame(container, game) {
  validateGame(game);
  const answers = game.videos.map(() => ({ timestamp: "", answer: "" }));
  let currentIndex = 0;
  let loadVersion = 0;
  let destroyed = false;
  let activeObjectUrl;
  let videoFetchController;

  const shell = createElement("section", "video-game");
  const header = createElement("header", "video-game-header");
  const title = createElement("h3", "video-game-title", game.title);
  const description = createElement("p", "video-game-description", game.description);
  const stepLabel = createElement("p", "video-game-step");
  const videoTitle = createElement("h4", "video-game-video-title");
  const mediaStage = createElement("div", "video-game-stage");
  const video = createElement("video", "video-game-source");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;
  video.hidden = true;
  video.setAttribute("aria-hidden", "true");
  video.tabIndex = -1;

  const placeholder = createElement("div", "video-game-frame-empty", "Elige un instante del vídeo para descubrir la captura.");
  const caption = createElement("p", "video-game-frame-caption");
  caption.hidden = true;
  mediaStage.append(video, placeholder, caption);

  const feedback = createElement("p", "video-game-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");

  const answerResult = createElement("p", "video-game-result");
  answerResult.setAttribute("role", "status");
  answerResult.setAttribute("aria-live", "polite");
  answerResult.hidden = true;

  const timestampForm = createElement("form", "video-game-timestamp-form");
  const timestampLabel = createElement("label", "video-game-label", "Escribe el instante que quieres descubrir");
  const timestampControls = createElement("div", "video-game-controls");
  const timestampInput = createElement("input", "video-game-input");
  timestampInput.id = "video-game-timestamp";
  timestampLabel.htmlFor = timestampInput.id;
  timestampInput.type = "text";
  timestampInput.inputMode = "numeric";
  timestampInput.autocomplete = "off";
  timestampInput.placeholder = "Ejemplo: 3:29";
  timestampInput.setAttribute("aria-label", "Instante del vídeo, minutos y segundos");
  const captureButton = createElement("button", "video-game-button", "Ver este instante");
  captureButton.type = "submit";
  captureButton.disabled = true;
  timestampControls.append(timestampInput, captureButton);
  timestampForm.append(timestampLabel, timestampControls);

  const questionPanel = createElement("section", "video-game-question");
  questionPanel.hidden = true;
  const question = createElement("h4", "video-game-question-text");
  const answerLabel = createElement("label", "video-game-label", "Tu respuesta");
  const answerInput = createElement("textarea", "video-game-answer");
  answerInput.rows = 2;
  answerInput.maxLength = 500;
  answerInput.placeholder = "Escribe aquí tu respuesta…";
  const answerError = createElement("p", "video-game-answer-error");
  answerError.setAttribute("role", "alert");
  const navigation = createElement("div", "video-game-navigation");
  const previousButton = createElement("button", "video-game-button video-game-button--secondary", "← Vídeo anterior");
  previousButton.type = "button";
  const nextButton = createElement("button", "video-game-button", "Guardar respuesta y seguir →");
  nextButton.type = "button";
  navigation.append(previousButton, nextButton);
  answerLabel.append(answerInput);
  questionPanel.append(question, answerLabel, answerError, navigation);

  const completion = createElement("div", "video-game-completion");
  completion.hidden = true;
  completion.append(
    createElement("span", "video-game-completion-star", "✦"),
    createElement("h4", "video-game-title", "¡Qué bien guardas nuestros recuerdos!"),
    createElement("p", "video-game-description", "Has llegado al final de este pequeño viaje por nuestros vídeos.")
  );

  header.append(title, description, stepLabel, videoTitle);
  shell.append(header, answerResult, mediaStage, feedback, timestampForm, questionPanel, completion);
  container.replaceChildren(shell);

  function setFeedback(message, isError) {
    feedback.textContent = message;
    feedback.classList.toggle("video-game-feedback--error", Boolean(isError));
  }

  function showAnswerResult(index) {
    const item = game.videos[index];
    const isCorrect = item.acceptedAnswers
      .some((answer) => normalizeAnswer(answer) === normalizeAnswer(answers[index].answer));
    answerResult.textContent = isCorrect
      ? `¡Correcto! Has acertado la respuesta de ${item.title}.`
      : `No era esa. La respuesta correcta era: ${item.acceptedAnswers[0]}`;
    answerResult.classList.toggle("video-game-result--correct", isCorrect);
    answerResult.classList.toggle("video-game-result--incorrect", !isCorrect);
    answerResult.hidden = false;
  }

  function showSelectedFrame(timestamp) {
    if (!video.videoWidth || !video.videoHeight) {
      throw new Error("El navegador todavía no ha podido decodificar este instante del vídeo.");
    }

    if (Math.abs(video.currentTime - timestamp) > 0.5) {
      throw new Error("El vídeo no ha llegado al instante solicitado. Comprueba que se puede buscar en este archivo.");
    }

    video.pause();
    video.hidden = false;
    placeholder.hidden = true;
    caption.textContent = `Instante elegido: ${formatTime(timestamp)}`;
    caption.hidden = false;
    question.textContent = game.videos[currentIndex].question;
    questionPanel.hidden = false;
    answerError.textContent = "";
    setFeedback("Captura lista. Ahora responde a la pregunta.", false);
    answers[currentIndex].timestamp = timestampInput.value.trim();
  }

  function waitForSeek(timestamp) {
    if (Math.abs(video.currentTime - timestamp) < 0.05 && video.readyState >= 2) {
      return waitForRenderedFrame(timestamp);
    }

    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error("El vídeo ha tardado demasiado en mostrar ese instante."));
      }, 10000);

      function cleanup() {
        window.clearTimeout(timeout);
        video.removeEventListener("seeked", onSeeked);
        video.removeEventListener("error", onVideoError);
      }

      function onSeeked() {
        cleanup();
        if (Math.abs(video.currentTime - timestamp) > 0.5) {
          reject(new Error("El navegador no pudo saltar al instante solicitado. Comprueba que el vídeo permite buscar."));
          return;
        }
        waitForRenderedFrame(timestamp).then(resolve, reject);
      }

      function onVideoError() {
        cleanup();
        reject(new Error("No se pudo leer el vídeo. Comprueba el formato y vuelve a intentarlo."));
      }

      video.addEventListener("seeked", onSeeked, { once: true });
      video.addEventListener("error", onVideoError, { once: true });
      try {
        video.pause();
        video.currentTime = timestamp;
      } catch (error) {
        cleanup();
        reject(error);
      }
    });
  }

  function canSeekTo(timestamp) {
    for (let index = 0; index < video.seekable.length; index += 1) {
      if (timestamp >= video.seekable.start(index) && timestamp <= video.seekable.end(index)) {
        return true;
      }
    }
    return false;
  }

  async function loadVideoForSeeking(item, expectedLoad) {
    videoFetchController?.abort();
    const controller = new AbortController();
    videoFetchController = controller;
    setFeedback("Preparando el vídeo para poder buscar ese instante…", false);

    const response = await fetch(new URL(item.src, document.baseURI), { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`No se pudo descargar el vídeo para buscar el instante (HTTP ${response.status}).`);
    }

    const objectUrl = URL.createObjectURL(await response.blob());
    if (destroyed || expectedLoad !== loadVersion) {
      URL.revokeObjectURL(objectUrl);
      return false;
    }

    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
    }
    activeObjectUrl = objectUrl;

    await new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error("El vídeo descargado tardó demasiado en prepararse."));
      }, 15000);

      function cleanup() {
        window.clearTimeout(timeout);
        video.removeEventListener("loadedmetadata", onLoaded);
        video.removeEventListener("error", onError);
        controller.signal.removeEventListener("abort", onAbort);
      }

      function onLoaded() {
        cleanup();
        resolve();
      }

      function onError() {
        cleanup();
        reject(new Error("El navegador no pudo preparar el vídeo descargado."));
      }

      function onAbort() {
        cleanup();
        reject(new Error("Se canceló la preparación del vídeo."));
      }

      video.addEventListener("loadedmetadata", onLoaded, { once: true });
      video.addEventListener("error", onError, { once: true });
      controller.signal.addEventListener("abort", onAbort, { once: true });
      video.src = objectUrl;
      video.load();
    });

    if (videoFetchController === controller) {
      videoFetchController = undefined;
    }
    return true;
  }

  function waitForRenderedFrame(timestamp) {
    if (Math.abs(video.currentTime - timestamp) > 0.5) {
      return Promise.reject(new Error("El navegador no pudo mostrar el fotograma solicitado."));
    }

    return new Promise((resolve) => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(resolve));
    });
  }

  async function captureTimestamp(value) {
    const timestamp = parseTimestamp(value);
    if (timestamp === null) {
      setFeedback("Escribe el tiempo como minutos:segundos (por ejemplo, 3:29).", true);
      timestampInput.focus();
      return;
    }
    if (!Number.isFinite(video.duration) || timestamp >= video.duration) {
      setFeedback(`Ese instante debe ser anterior a la duración del vídeo (${formatTime(video.duration || 0)}).`, true);
      timestampInput.focus();
      return;
    }

    captureButton.disabled = true;
    questionPanel.hidden = true;
    video.hidden = true;
    caption.hidden = true;
    setFeedback("Buscando ese instante…", false);
    try {
      const item = game.videos[currentIndex];
      if (!activeObjectUrl && !canSeekTo(timestamp)) {
        const loaded = await loadVideoForSeeking(item, loadVersion);
        if (!loaded) {
          return;
        }
      }
      await waitForSeek(timestamp);
      showSelectedFrame(timestamp);
    } catch (error) {
      if (destroyed) {
        return;
      }
      console.error("No se pudo capturar el instante del vídeo.", error);
      setFeedback(error.message, true);
    } finally {
      captureButton.disabled = false;
    }
  }

  function renderVideo(index) {
    currentIndex = index;
    loadVersion += 1;
    videoFetchController?.abort();
    videoFetchController = undefined;
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = undefined;
    }
    const thisLoad = loadVersion;
    const item = game.videos[index];
    const answer = answers[index];
    video.pause();
    video.hidden = true;
    placeholder.hidden = false;
    caption.hidden = true;
    questionPanel.hidden = true;
    timestampInput.value = answer.timestamp;
    answerInput.value = answer.answer;
    answerError.textContent = "";
    captureButton.disabled = true;
    videoTitle.textContent = item.title;
    stepLabel.textContent = `VÍDEO ${index + 1} DE ${game.videos.length}`;
    setFeedback(`Cargando ${item.src}…`, false);
    video.onloadedmetadata = () => {
      if (destroyed || thisLoad !== loadVersion) {
        return;
      }
      captureButton.disabled = false;
      setFeedback(`Vídeo listo · duración ${formatTime(video.duration)}.`, false);
      if (answer.timestamp && !activeObjectUrl) {
        captureTimestamp(answer.timestamp);
      }
    };
    video.onerror = () => {
      if (destroyed || thisLoad !== loadVersion) {
        return;
      }
      setFeedback(`No se pudo cargar “${item.src}”. Coloca el vídeo en public/${item.src} y vuelve a cargar la página.`, true);
    };
    previousButton.disabled = index === 0;
    nextButton.textContent = index === game.videos.length - 1
      ? "Guardar respuesta y terminar ✓"
      : "Guardar respuesta y seguir →";
    video.src = new URL(item.src, document.baseURI).href;
    video.load();
  }

  timestampForm.addEventListener("submit", (event) => {
    event.preventDefault();
    captureTimestamp(timestampInput.value);
  });

  previousButton.addEventListener("click", () => {
    if (currentIndex > 0) {
      answerResult.hidden = true;
      renderVideo(currentIndex - 1);
    }
  });

  nextButton.addEventListener("click", () => {
    if (questionPanel.hidden) {
      setFeedback("Primero elige un instante para ver la captura y la pregunta.", true);
      return;
    }
    if (!answerInput.value.trim()) {
      answerError.textContent = "Escribe tu respuesta antes de continuar.";
      answerInput.focus();
      return;
    }

    answers[currentIndex].answer = answerInput.value.trim();
    showAnswerResult(currentIndex);
    if (currentIndex === game.videos.length - 1) {
      video.pause();
      mediaStage.hidden = true;
      feedback.hidden = true;
      timestampForm.hidden = true;
      questionPanel.hidden = true;
      completion.hidden = false;
      return;
    }
    renderVideo(currentIndex + 1);
  });

  renderVideo(0);
  return () => {
    destroyed = true;
    loadVersion += 1;
    videoFetchController?.abort();
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = undefined;
    }
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
}
