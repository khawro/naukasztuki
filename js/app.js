/*
 * Logika quizu: dwa tryby nauki (autor / styl), pytania zamkniete A-D.
 *
 * Bledne odpowiedzi nie sa losowane z calej bazy - pochodza przede wszystkim
 * z tej samej epoki co obraz w pytaniu. Dzieki temu quiz uczy rozroznien
 * (np. barok vs. rokoko), zamiast dawac sie rozwiazac na wyczucie.
 */

const App = (() => {
  const LETTERS = ["A", "B", "C", "D"];
  const BEST_KEY = "naukasztuki.best.v1";

  const MODES = {
    artist: {
      label: "Kto to namalował?",
      short: "Autor",
      field: "artist",
      question: "Kto jest autorem tego obrazu?",
    },
    style: {
      label: "Jaki to styl?",
      short: "Styl",
      field: "style",
      question: "Do jakiego kierunku należy ten obraz?",
    },
  };

  const state = {
    mode: null,
    size: 20,
    queue: [],
    index: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    answered: false,
    isRetry: false,
    current: null,
    log: [],
  };

  const el = {};

  // --- narzedzia ---------------------------------------------------------

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const sample = (arr, n) => shuffle(arr).slice(0, n);
  const unique = (arr) => Array.from(new Set(arr));

  function loadBest() {
    try {
      return JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
    } catch (err) {
      return {};
    }
  }

  function saveBest(mode, size, percent) {
    const best = loadBest();
    const key = `${mode}-${size}`;
    if (!best[key] || percent > best[key]) {
      best[key] = percent;
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(best));
      } catch (err) {
        /* tryb prywatny - po prostu nie zapisujemy rekordu */
      }
      return true;
    }
    return false;
  }

  // --- budowanie pytan ---------------------------------------------------

  function buildQuestion(painting, mode) {
    const field = MODES[mode].field;
    const correct = painting[field];

    const sameEra = unique(
      PAINTINGS.filter((p) => p.group === painting.group && p[field] !== correct).map((p) => p[field])
    );
    const rest = unique(
      PAINTINGS.filter((p) => p.group !== painting.group && p[field] !== correct).map((p) => p[field])
    );

    let distractors = sample(sameEra, 3);
    if (distractors.length < 3) {
      distractors = distractors.concat(sample(rest, 3 - distractors.length));
    }

    return {
      painting,
      correct,
      options: shuffle([correct].concat(distractors)),
    };
  }

  // --- ekrany ------------------------------------------------------------

  function show(screen) {
    ["start", "quiz", "result"].forEach((name) => {
      el[`screen_${name}`].hidden = name !== screen;
    });
    el.btnHome.hidden = screen === "start";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderBest() {
    const best = loadBest();
    const entries = Object.keys(best);
    if (!entries.length) {
      el.bestInfo.hidden = true;
      return;
    }
    el.bestInfo.hidden = false;
    el.bestInfo.innerHTML =
      "<h3>Twoje rekordy</h3>" +
      entries
        .sort()
        .map((key) => {
          const [mode, size] = key.split("-");
          const name = MODES[mode] ? MODES[mode].short : mode;
          return `<span class="record"><b>${best[key]}%</b> ${name} · ${size} pytań</span>`;
        })
        .join("");
  }

  // --- rozgrywka ---------------------------------------------------------

  function start(paintings, isRetry) {
    state.isRetry = Boolean(isRetry);
    state.queue = paintings.map((p) => buildQuestion(p, state.mode));
    state.index = 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.log = [];
    show("quiz");
    renderQuestion();
  }

  function startNew() {
    const pool = sample(PAINTINGS, Math.min(state.size, PAINTINGS.length));
    start(pool);
  }

  function renderQuestion() {
    const q = state.queue[state.index];
    state.current = q;
    state.answered = false;

    const total = state.queue.length;
    el.counter.textContent = `Pytanie ${state.index + 1} / ${total}`;
    el.score.textContent = `Punkty: ${state.score}`;
    el.streak.textContent = `Seria: ${state.streak}`;
    el.progress.style.width = `${(state.index / total) * 100}%`;
    el.questionText.textContent = MODES[state.mode].question;

    el.feedback.hidden = true;
    el.figure.classList.remove("revealed");
    el.options.innerHTML = "";

    q.options.forEach((option, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.innerHTML = `<span class="letter">${LETTERS[i]}</span><span class="answer">${option}</span>`;
      btn.addEventListener("click", () => answer(i));
      el.options.appendChild(btn);
    });

    showImage(q.painting);

    // Reprodukcja kolejnego pytania laduje sie w tle.
    const next = state.queue[state.index + 1];
    if (next) ImageService.preload(next.painting);
  }

  function showImage(painting) {
    el.figure.classList.add("loading");
    el.image.removeAttribute("src");
    el.image.hidden = true;
    el.noimage.hidden = true;

    ImageService.resolve(painting).then((url) => {
      if (state.current.painting.id !== painting.id) return; // pytanie zmienilo sie w miedzyczasie
      if (!url) return failImage(painting);

      el.image.onload = () => {
        if (state.current.painting.id !== painting.id) return;
        el.figure.classList.remove("loading");
        el.image.hidden = false;
      };
      el.image.onerror = () => failImage(painting);
      el.image.alt = "Obraz do rozpoznania";
      el.image.src = url;
    });
  }

  function failImage(painting) {
    if (state.current.painting.id !== painting.id) return;
    el.figure.classList.remove("loading");
    el.image.hidden = true;
    el.noimage.hidden = false;
    el.noimage.innerHTML =
      `<p class="noimage-title">${painting.pl}</p>` +
      `<p class="noimage-hint">Nie udało się pobrać reprodukcji (sprawdź połączenie z internetem).<br>` +
      `Odpowiedz na podstawie tytułu.</p>`;
  }

  function answer(chosenIndex) {
    if (state.answered) return;
    state.answered = true;

    const q = state.current;
    const chosen = q.options[chosenIndex];
    const correct = chosen === q.correct;

    if (correct) {
      state.score++;
      state.streak++;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
    } else {
      state.streak = 0;
    }

    state.log.push({ painting: q.painting, chosen, correct });

    Array.from(el.options.children).forEach((btn, i) => {
      btn.disabled = true;
      if (q.options[i] === q.correct) btn.classList.add("correct");
      else if (i === chosenIndex) btn.classList.add("wrong");
    });

    el.score.textContent = `Punkty: ${state.score}`;
    el.streak.textContent = `Seria: ${state.streak}`;
    el.figure.classList.add("revealed");

    renderFeedback(q, correct);
  }

  function renderFeedback(q, correct) {
    const p = q.painting;
    const isLast = state.index === state.queue.length - 1;

    el.feedback.className = `feedback ${correct ? "ok" : "bad"}`;
    el.feedback.hidden = false;
    el.feedback.innerHTML = `
      <p class="verdict">${correct ? "Dobrze!" : `Niestety nie. Poprawnie: <b>${q.correct}</b>`}</p>
      <div class="card">
        <p class="card-title">${p.pl}${p.orig && p.orig !== p.pl ? ` <span class="orig">(${p.orig})</span>` : ""}</p>
        <p class="card-meta"><b>${p.artist}</b> · ${p.year}</p>
        <p class="card-meta">${p.style} · ${p.place}</p>
        ${p.note ? `<p class="card-note">${p.note}</p>` : ""}
      </div>
      <button type="button" class="btn primary" id="btn-next">${isLast ? "Zobacz wynik" : "Dalej"} →</button>
    `;
    el.feedback.querySelector("#btn-next").addEventListener("click", next);
  }

  function next() {
    if (state.index >= state.queue.length - 1) return finish();
    state.index++;
    renderQuestion();
  }

  function finish() {
    const total = state.queue.length;
    const percent = Math.round((state.score / total) * 100);
    // Rundy powtorkowe maja dowolna dlugosc, wiec nie zasmiecaja tabeli rekordow.
    const record = state.isRetry ? false : saveBest(state.mode, total, percent);

    el.progress.style.width = "100%";
    el.resultScore.textContent = `${state.score} / ${total}`;
    el.resultPercent.textContent = `${percent}%`;

    let comment;
    if (percent === 100) comment = "Komplet! Możesz oprowadzać po muzeum.";
    else if (percent >= 80) comment = "Świetnie — masz solidne oko do sztuki.";
    else if (percent >= 60) comment = "Nieźle. Jeszcze kilka rund i będzie bardzo dobrze.";
    else if (percent >= 40) comment = "Dobry początek. Powtórz błędy, to najszybsza droga.";
    else comment = "Na start zawsze jest trudno — powtórka zrobi różnicę.";

    el.resultComment.textContent = comment;
    el.resultExtra.textContent =
      `Tryb: ${MODES[state.mode].short}${state.isRetry ? " (powtórka błędów)" : ""}` +
      ` · najdłuższa seria: ${state.bestStreak}${record ? " · nowy rekord!" : ""}`;

    const mistakes = state.log.filter((entry) => !entry.correct);
    el.btnMistakes.hidden = mistakes.length === 0;
    el.btnMistakes.textContent = `Powtórz błędy (${mistakes.length})`;

    if (!mistakes.length) {
      el.review.innerHTML = "<p class='review-empty'>Ani jednej pomyłki — nie ma czego powtarzać.</p>";
    } else {
      el.review.innerHTML =
        "<h3>Do powtórki</h3>" +
        mistakes
          .map((entry) => {
            const p = entry.painting;
            const good = state.mode === "artist" ? p.artist : p.style;
            return `
              <div class="review-item">
                <div class="review-text">
                  <p class="review-title">${p.pl}</p>
                  <p class="review-meta"><span class="bad-answer">${entry.chosen}</span> → <span class="good-answer">${good}</span></p>
                  <p class="review-sub">${p.artist} · ${p.year} · ${p.style}</p>
                </div>
              </div>`;
          })
          .join("");
    }

    show("result");
    renderBest();
  }

  function repeatMistakes() {
    const mistakes = state.log.filter((entry) => !entry.correct).map((entry) => entry.painting);
    if (!mistakes.length) return;
    start(shuffle(mistakes), true);
  }

  // --- start / menu ------------------------------------------------------

  function selectMode(mode) {
    state.mode = mode;
    Array.from(el.modeButtons).forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.mode === mode);
      btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
    });
    el.btnStart.disabled = false;
  }

  function selectSize(size) {
    state.size = size;
    Array.from(el.sizeButtons).forEach((btn) => {
      const on = Number(btn.dataset.size) === size;
      btn.classList.toggle("selected", on);
      btn.setAttribute("aria-pressed", String(on));
    });
  }

  function onKey(event) {
    if (!el.screen_quiz.hidden) {
      if (state.answered && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        return next();
      }
      const keys = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
      const idx = keys[event.key.toLowerCase()];
      if (idx !== undefined && !state.answered) answer(idx);
    }
    if (event.key === "Escape" && el.screen_start.hidden) show("start");
  }

  function init() {
    el.screen_start = document.getElementById("screen-start");
    el.screen_quiz = document.getElementById("screen-quiz");
    el.screen_result = document.getElementById("screen-result");
    el.btnHome = document.getElementById("btn-home");
    el.modeButtons = document.querySelectorAll("[data-mode]");
    el.sizeButtons = document.querySelectorAll("[data-size]");
    el.btnStart = document.getElementById("btn-start");
    el.bestInfo = document.getElementById("best-info");
    el.counter = document.getElementById("q-counter");
    el.score = document.getElementById("q-score");
    el.streak = document.getElementById("q-streak");
    el.progress = document.getElementById("progress-fill");
    el.figure = document.getElementById("art-figure");
    el.image = document.getElementById("art-image");
    el.noimage = document.getElementById("art-noimage");
    el.questionText = document.getElementById("question-text");
    el.options = document.getElementById("options");
    el.feedback = document.getElementById("feedback");
    el.resultScore = document.getElementById("result-score");
    el.resultPercent = document.getElementById("result-percent");
    el.resultComment = document.getElementById("result-comment");
    el.resultExtra = document.getElementById("result-extra");
    el.review = document.getElementById("result-review");
    el.btnAgain = document.getElementById("btn-again");
    el.btnMistakes = document.getElementById("btn-mistakes");
    el.btnMenu = document.getElementById("btn-menu");

    Array.from(el.modeButtons).forEach((btn) =>
      btn.addEventListener("click", () => selectMode(btn.dataset.mode))
    );
    Array.from(el.sizeButtons).forEach((btn) =>
      btn.addEventListener("click", () => selectSize(Number(btn.dataset.size)))
    );

    el.btnStart.addEventListener("click", startNew);
    el.btnAgain.addEventListener("click", startNew);
    el.btnMistakes.addEventListener("click", repeatMistakes);
    el.btnMenu.addEventListener("click", () => show("start"));
    el.btnHome.addEventListener("click", () => show("start"));
    document.addEventListener("keydown", onKey);

    document.getElementById("total-count").textContent = PAINTINGS.length;
    selectSize(state.size);
    renderBest();
    show("start");
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", App.init);
