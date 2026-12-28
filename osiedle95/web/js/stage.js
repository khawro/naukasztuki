/*
 * Scena: plotno w niskiej rozdzielczosci rozciagniete calkowita skala, zeby
 * kazdy piksel gry mial na ekranie dokladnie tyle samo pikseli telefonu.
 *
 * Gra jest pozioma. Jesli telefon trzyma pion (blokada obrotu, podglad
 * w innej aplikacji), scena obraca sie o 90 stopni sama - wystarczy
 * przekrecic telefon w dloni.
 */

const Stage = (() => {
  const MIN_H = 176;
  const MIN_W = 320;

  const root = document.getElementById("root");
  const box = document.getElementById("stage");
  const canvas = document.getElementById("game");
  const probe = document.getElementById("insets");
  const lines = document.getElementById("lines");
  const ctx = canvas.getContext("2d", { alpha: false });

  const s = {
    canvas, ctx, root, w: MIN_W, h: MIN_H, scale: 1, css: 1, rotated: false,
    // marginesy bezpieczne (wyspa, zaokraglenia, pasek domowy) w pikselach gry
    inset: { l: 0, r: 0, t: 0, b: 0 },
    ox: 0, oy: 0, onresize: null,
  };
  let physW = 0;

  const isTouch = () => window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;

  function measure() {
    const r = root.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.max(1, r.width);
    const ph = Math.max(1, r.height);
    const rotated = isTouch() && ph > pw * 1.05;
    const devW = Math.round((rotated ? ph : pw) * dpr);
    const devH = Math.round((rotated ? pw : ph) * dpr);
    const scale = Math.max(1, Math.min(Math.floor(devH / MIN_H), Math.floor(devW / MIN_W)));
    // na waskim oknie komputera zostaja czarne pasy zamiast wysokiego nieba
    const h = Math.min(Math.ceil(devH / scale), 250);
    const w = Math.min(Math.ceil(devW / scale), 560);
    const css = scale / dpr;

    physW = pw;
    s.rotated = rotated;
    s.scale = scale;
    s.css = css;
    s.ox = Math.max(0, Math.round((devW - w * scale) / 2) / dpr);
    s.oy = Math.max(0, Math.round((devH - h * scale) / 2) / dpr);

    if (rotated) {
      box.style.transform = `translate(${pw}px, 0) rotate(90deg)`;
      box.style.width = ph + "px";
      box.style.height = pw + "px";
    } else {
      box.style.transform = "none";
      box.style.width = pw + "px";
      box.style.height = ph + "px";
    }
    [canvas, lines].forEach((el) => {
      el.style.left = s.ox + "px";
      el.style.top = s.oy + "px";
      el.style.width = w * css + "px";
      el.style.height = h * css + "px";
    });
    lines.style.backgroundSize = `100% ${2 * css}px`;

    const cs = getComputedStyle(probe);
    const px = (v) => Math.ceil((parseFloat(cs[v]) || 0) / css);
    const phys = { t: px("paddingTop"), r: px("paddingRight"), b: px("paddingBottom"), l: px("paddingLeft") };
    s.inset = rotated ? { l: phys.t, r: phys.b, t: phys.r, b: phys.l } : { l: phys.l, r: phys.r, t: phys.t, b: phys.b };

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      s.w = w;
      s.h = h;
    }
    ctx.imageSmoothingEnabled = false;
    if (s.onresize) s.onresize();
  }

  /** Punkt dotyku (px strony) -> piksel gry. */
  function toGame(clientX, clientY) {
    const x = s.rotated ? clientY : clientX;
    const y = s.rotated ? physW - clientX : clientY;
    return { x: (x - s.ox) / s.css, y: (y - s.oy) / s.css };
  }

  let queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; measure(); });
  }

  function init() {
    measure();
    window.addEventListener("resize", queue);
    // iOS podaje nowe wymiary dopiero chwile po obrocie
    window.addEventListener("orientationchange", () => { queue(); setTimeout(measure, 250); setTimeout(measure, 700); });
    if (window.ResizeObserver) new ResizeObserver(queue).observe(root);
  }

  s.init = init;
  s.toGame = toGame;
  s.isTouch = isTouch;
  s.setLines = (on) => { lines.style.display = on ? "block" : "none"; };
  return s;
})();
