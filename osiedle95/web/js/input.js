/*
 * Sterowanie: dotyk, klawiatura, mysz i pad.
 *
 * Przyciski dotykowe sa duze "na slepo": liczy sie cala lewa i cala prawa
 * strona ekranu, a narysowane guziki tylko pokazuja, gdzie przebiega granica.
 * Kciuk moze sie slizgac miedzy przyciskami bez odrywania.
 */

const Input = (() => {
  const held = { left: false, right: false, jump: false, yo: false };
  const keys = { left: false, right: false, jump: false, yo: false };
  const pad = { left: false, right: false, jump: false, yo: false, start: false, prev: false, next: false, any: false };
  const touches = new Map(); // id -> { x, y, zone }
  let jumpEdge = false;
  let yoEdge = false;
  let touchUi = false;
  let onTap = null;
  let onKey = null;
  let onGesture = null; // kazdy gest uzytkownika: okazja, by odblokowac dzwiek
  let capture = false; // true = dotyki steruja postacia, false = obsluguja menu

  // Ustawiane przez layout(); r to promien narysowanego guzika.
  const btn = {
    left: { x: 30, y: 150, r: 19 }, right: { x: 78, y: 150, r: 19 },
    yo: { x: 240, y: 156, r: 17 }, jump: { x: 286, y: 150, r: 21 },
    pause: { x: 300, y: 12, r: 12 },
  };

  function layout(w, h, inset) {
    const y = h - Math.max(23, inset.b + 18);
    const l = Math.max(inset.l, 4);
    const r = Math.max(inset.r, 4);
    Object.assign(btn.left, { x: l + 24, y });
    Object.assign(btn.right, { x: l + 70, y });
    Object.assign(btn.jump, { x: w - r - 26, y: y - 2 });
    Object.assign(btn.yo, { x: w - r - 74, y: y + 2 });
    Object.assign(btn.pause, { x: w - Math.max(inset.r, 4) - 11, y: 13 + inset.t });
  }

  function zoneAt(x, y, w) {
    if (x < w * 0.45) return x < (btn.left.x + btn.right.x) / 2 ? "left" : "right";
    const d = (b) => Math.hypot(x - b.x, (y - b.y) * 0.8) - b.r;
    return d(btn.yo) < d(btn.jump) ? "yo" : "jump";
  }

  const inPause = (p) => Math.abs(p.x - btn.pause.x) < 20 && p.y < btn.pause.y + 18;

  function recompute() {
    ["left", "right", "jump", "yo"].forEach((k) => {
      let on = keys[k] || pad[k];
      touches.forEach((t) => { if (t.zone === k) on = true; });
      held[k] = on;
    });
  }

  function enter(t, zone) {
    if (t.zone === zone) return;
    t.zone = zone;
    if (zone === "jump") jumpEdge = true;
    if (zone === "yo") yoEdge = true;
  }

  // ======================= DOTYK ===========================================

  function onTouch(ev) {
    ev.preventDefault();
    touchUi = true;
    // najpierw dzwiek, zeby juz pierwsze dotkniecie bylo slychac
    if (ev.type === "touchend" && onGesture) onGesture();
    const live = new Set();
    for (const raw of ev.touches) {
      live.add(raw.identifier);
      const p = Stage.toGame(raw.clientX, raw.clientY);
      let t = touches.get(raw.identifier);
      if (!t) {
        t = { zone: null, x0: p.x, y0: p.y, menu: !capture };
        touches.set(raw.identifier, t);
        if (capture && inPause(p)) { t.menu = true; t.pause = true; }
      }
      t.x = p.x;
      t.y = p.y;
      if (!t.menu && capture) enter(t, zoneAt(p.x, p.y, Stage.w));
    }
    for (const [id, t] of [...touches]) {
      if (live.has(id)) continue;
      touches.delete(id);
      if (ev.type === "touchend" && t.menu) tap(t.x, t.y);
    }
    recompute();
  }

  function tap(x, y) {
    if (onTap) onTap({ x, y });
  }

  // ======================= KLAWIATURA, MYSZ, PAD ===========================

  const MAP = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    Space: "jump", ArrowUp: "jump", KeyW: "jump", KeyZ: "jump", KeyK: "jump",
    KeyX: "yo", KeyJ: "yo", ShiftLeft: "yo", ShiftRight: "yo", ControlLeft: "yo",
  };

  function onKeyEv(ev, down) {
    const k = MAP[ev.code];
    if (k || ev.code === "Enter" || ev.code === "Escape") ev.preventDefault();
    if (down && ev.repeat) return;
    if (down) {
      touchUi = false;
      if (onGesture) onGesture();
    }
    if (k) {
      if (down && !keys[k]) {
        if (k === "jump") jumpEdge = true;
        if (k === "yo") yoEdge = true;
      }
      keys[k] = down;
      recompute();
    }
    if (down && onKey) onKey(ev.code);
  }

  /** Pady nie wysylaja zdarzen - trzeba je odpytywac co klatke. */
  function pollPad() {
    if (!navigator.getGamepads) return;
    let g = null;
    try { g = [...navigator.getGamepads()].find((x) => x && x.connected); } catch (err) { return; }
    if (!g) {
      if (pad.any) { Object.keys(pad).forEach((k) => { pad[k] = false; }); recompute(); }
      return;
    }
    const b = (i) => !!(g.buttons[i] && g.buttons[i].pressed);
    const ax = g.axes[0] || 0;
    const ay = g.axes[1] || 0;
    const next = { left: ax < -0.35 || b(14), right: ax > 0.35 || b(15), jump: b(0) || b(3), yo: b(1) || b(2), start: b(9) };
    // galka albo krzyzak w dowolna strone chodzi tez po guzikach menu
    next.prev = next.left || ay < -0.5 || b(12);
    next.next = next.right || ay > 0.5 || b(13);
    if (next.prev && !pad.prev && onKey) onKey("ArrowLeft");
    if (next.next && !pad.next && onKey) onKey("ArrowRight");
    if (next.jump && !pad.jump) { jumpEdge = true; if (onKey) onKey("PadA"); }
    if (next.yo && !pad.yo) yoEdge = true;
    if (next.start && !pad.start && onKey) onKey("Escape");
    if (Object.values(next).some(Boolean)) { touchUi = false; pad.any = true; }
    Object.assign(pad, next);
    recompute();
  }

  // ======================= API ============================================

  function release() {
    touches.clear();
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    jumpEdge = false;
    yoEdge = false;
    recompute();
  }

  /** Stan na jeden krok symulacji; zbocza zuzywaja sie przy odczycie. */
  function poll() {
    const out = { left: held.left && !held.right, right: held.right && !held.left, jump: held.jump, jumpPressed: jumpEdge, yoPressed: yoEdge };
    jumpEdge = false;
    yoEdge = false;
    return out;
  }

  function init() {
    touchUi = Stage.isTouch();
    const el = Stage.root;
    ["touchstart", "touchmove", "touchend", "touchcancel"].forEach((n) => el.addEventListener(n, onTouch, { passive: false }));
    // gest szczypania i menu po przytrzymaniu tylko przeszkadzaja
    ["gesturestart", "contextmenu", "selectstart", "dragstart"].forEach((n) => document.addEventListener(n, (e) => e.preventDefault(), { passive: false }));
    el.addEventListener("mousedown", (ev) => {
      if (ev.button !== 0) return;
      if (onGesture) onGesture();
      const p = Stage.toGame(ev.clientX, ev.clientY);
      if (!capture || inPause(p)) tap(p.x, p.y);
    });
    window.addEventListener("keydown", (e) => onKeyEv(e, true));
    window.addEventListener("keyup", (e) => onKeyEv(e, false));
    window.addEventListener("blur", release);
  }

  return {
    init, poll, pollPad, layout, release, held, btn, inPause,
    set onTap(fn) { onTap = fn; },
    set onKey(fn) { onKey = fn; },
    set onGesture(fn) { onGesture = fn; },
    /**
     * Wlaczenie sterowania postacia. Kciuk, ktory juz czeka na strzalce, dziala
     * od razu; dotkniecie, ktorym zamknieto menu, nie zamieni sie w skok.
     */
    set capture(on) {
      if (capture === on) return;
      capture = on;
      if (!on) { release(); return; }
      touches.forEach((t) => {
        const zone = zoneAt(t.x, t.y, Stage.w);
        if (zone === "left" || zone === "right") { t.menu = false; t.zone = zone; }
      });
      recompute();
    },
    get capture() { return capture; },
    get touchUi() { return touchUi; },
  };
})();
