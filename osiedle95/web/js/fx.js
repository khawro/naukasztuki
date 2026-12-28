/*
 * Efekty: kurz, piora, drzazgi, iskry, punkty, dymki i trzesienie ekranu.
 * Nic z tego nie wplywa na symulacje - mozna wyrzucic caly plik i gra
 * dalej bedzie ta sama, tylko martwa.
 */

const Fx = (() => {
  const { C } = Gfx;
  const css = (c) => Gfx.HEX[c];

  let parts = [];
  let pops = [];
  let bubbles = [];
  let shakeT = 0;
  let shakeMag = 0;
  let frame = 0;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  function reset() {
    parts = [];
    pops = [];
    bubbles = [];
    shakeT = 0;
  }

  const add = (p) => {
    if (parts.length > 260) parts.shift();
    parts.push({ t: 0, life: 30, vx: 0, vy: 0, g: 0, drag: 1, size: 2, kind: "sq", ...p });
  };

  // ======================= CZASTECZKI ======================================

  function dust(x, y, n = 4, dir = 0, colors = [C.white, C.grayL, C.lilacL]) {
    for (let i = 0; i < n; i++) {
      add({ x: x + rnd(-4, 4), y: y - rnd(0, 2), vx: dir * rnd(0.2, 1) + rnd(-0.5, 0.5), vy: -rnd(0.1, 0.6), drag: 0.92, life: rnd(12, 22), size: pick([2, 3, 3]), c: pick(colors), kind: "puff" });
    }
  }

  /** Oddech na mrozie. */
  function breath(x, y, dir) {
    for (let i = 0; i < 4; i++) add({ x: x + dir * i * 1.5, y: y - rnd(0, 2), vx: dir * rnd(0.15, 0.45), vy: -rnd(0.04, 0.14), drag: 0.97, life: rnd(26, 44), size: pick([2, 3]), c: pick([C.white, C.snowB]), kind: "puff" });
  }

  function burst(x, y, n, colors, speed = 2.2, opt = {}) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.25, 0.25);
      const v = speed * rnd(0.55, 1);
      add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, g: 0.1, drag: 0.97, life: rnd(16, 28), size: 2, c: pick(colors), ...opt });
    }
  }

  function splinters(x, y) {
    for (let i = 0; i < 9; i++) {
      add({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-2.2, 2.2), vy: rnd(-3.4, -0.6), g: 0.2, life: rnd(26, 44), kind: "chip", c: pick([C.orange, C.amber, C.rust, C.hairL]), size: pick([3, 4, 5]), spin: rnd(0, 8) });
    }
  }

  function shards(x, y) {
    for (let i = 0; i < 8; i++) add({ x, y: y - 2, vx: rnd(-2, 2), vy: rnd(-2.8, -0.8), g: 0.2, life: rnd(22, 36), kind: "chip", c: pick([C.orange, C.rust, C.hairD]), size: pick([2, 3, 4]), spin: rnd(0, 8) });
    for (let i = 0; i < 5; i++) add({ x, y: y - 3, vx: rnd(-1.4, 1.4), vy: rnd(-2.2, -0.6), g: 0.16, life: rnd(22, 34), c: pick([C.green, C.greenD, C.red, C.pink]), size: 2 });
  }

  function feathers(x, y, n = 6) {
    for (let i = 0; i < n; i++) add({ x: x + rnd(-5, 5), y: y + rnd(-5, 4), vx: rnd(-1.2, 1.2), vy: rnd(-1.8, -0.4), g: 0.035, drag: 0.95, life: rnd(50, 90), kind: "feather", spin: rnd(0, 6) });
  }

  function spark(x, y, c = C.yellow) {
    add({ x, y, life: 14, kind: "star", c });
  }

  function ring(x, y, c = C.white, max = 26, life = 18) {
    add({ x, y, life, kind: "ring", c, size: max });
  }

  function hitStar(x, y) {
    add({ x, y, life: 9, kind: "bang", c: C.white });
  }

  function confetti(x, y, n = 30) {
    for (let i = 0; i < n; i++) add({ x: x + rnd(-10, 10), y: y + rnd(-6, 6), vx: rnd(-2.6, 2.6), vy: rnd(-4, -1), g: 0.07, drag: 0.98, life: rnd(60, 120), kind: "chip", c: pick([C.yellow, C.pink, C.teal, C.blue, C.red, C.lime]), size: pick([2, 3]), spin: rnd(0, 8) });
  }

  function drops(x, y, colors = [C.orange, C.yellow, C.white]) {
    for (let i = 0; i < 10; i++) add({ x: x + rnd(-3, 3), y, vx: rnd(-1.3, 1.3), vy: rnd(-2.4, -0.8), g: 0.14, life: rnd(18, 30), c: pick(colors), size: pick([1, 2, 2]) });
  }

  /** Kawalki, ktore lataja i spadaja: lod, snieg, deski. */
  function chunks(x, y, n, colors, speed = 2.2) {
    for (let i = 0; i < n; i++) add({ x: x + rnd(-5, 5), y: y + rnd(-6, 3), vx: rnd(-speed, speed), vy: rnd(-speed * 1.5, -0.4), g: 0.2, life: rnd(22, 42), kind: "chip", c: pick(colors), size: pick([2, 3, 4]), spin: rnd(0, 8) });
  }

  function leaf(x, y, wind) {
    add({ x, y, vx: wind, vy: rnd(0.2, 0.45), life: 420, kind: "leaf", c: pick([C.amber, C.orange, C.yellow, C.rust]), spin: rnd(0, 60), size: 2 });
  }

  function sweat(x, y, dir) {
    add({ x, y, vx: dir * rnd(0.5, 1.1), vy: rnd(-1.4, -0.7), g: 0.1, life: 18, c: C.cyan, size: 2 });
  }

  // ======================= NAPISY ==========================================

  function pop(x, y, text, color = C.white) {
    pops.push({ x, y, text, color, t: 0 });
  }

  /** Dymek. at() zwraca punkt w swiecie, nad ktorym wisi ogonek. */
  function say(id, at, text, life = 90, opt = {}) {
    bubbles = bubbles.filter((b) => b.id !== id);
    bubbles.push({ id, at, lines: text.split("\n"), life, t: 0, ...opt });
  }
  const hush = (id) => { bubbles = bubbles.filter((b) => b.id !== id); };

  function shake(mag, t = 10) {
    if (mag >= shakeMag || shakeT <= 0) shakeMag = mag;
    shakeT = Math.max(shakeT, t);
  }

  function offset() {
    if (shakeT <= 0) return { x: 0, y: 0 };
    const m = shakeMag * Math.min(1, shakeT / 8);
    return { x: Math.round((frame % 2 ? 1 : -1) * m * 0.6), y: Math.round(Math.sin(frame * 2.1) * m) };
  }

  // ======================= KROK ============================================

  function update() {
    frame++;
    if (shakeT > 0) shakeT--;
    parts.forEach((p) => {
      p.t++;
      p.vy += p.g;
      p.vx *= p.drag;
      if (p.kind === "leaf") {
        p.x += p.vx + Math.sin((p.t + p.spin) * 0.06) * 0.5;
        p.y += p.vy + Math.cos((p.t + p.spin) * 0.06) * 0.15;
      } else {
        p.x += p.vx + (p.kind === "feather" ? Math.sin((p.t + p.spin) * 0.16) * 0.5 : 0);
        p.y += p.vy;
        if (p.kind === "feather") p.vy = Math.min(0.55, p.vy);
      }
    });
    parts = parts.filter((p) => p.t < p.life);
    pops.forEach((p) => { p.t++; p.y -= p.t < 14 ? 1 : 0.2; });
    pops = pops.filter((p) => p.t < 44);
    bubbles.forEach((b) => { b.t++; });
    bubbles = bubbles.filter((b) => b.t < b.life);
  }

  // ======================= RYSOWANIE =======================================

  const BANG = [[0, -9, 2, 5], [0, 5, 2, 5], [-9, 0, 5, 2], [5, 0, 5, 2], [-7, -7, 3, 3], [5, -7, 3, 3], [-7, 5, 3, 3], [5, 5, 3, 3]];

  function drawPart(ctx, p, cx, cy) {
    const x = Math.round(p.x - cx);
    const y = Math.round(p.y - cy);
    if (x < -40 || x > ctx.canvas.width + 40) return;
    const k = p.t / p.life;
    ctx.fillStyle = p.c === undefined ? "#fff" : css(p.c);
    switch (p.kind) {
      case "puff": {
        const s = Math.max(1, Math.round(p.size * (1 - k * 0.7)));
        ctx.fillRect(x - (s >> 1), y - s, s, s);
        break;
      }
      case "chip": {
        if (k > 0.75 && p.t % 4 < 2) break;
        const wide = Math.floor((p.t + p.spin) / 4) % 2;
        ctx.fillRect(x, y, wide ? p.size : 2, wide ? 2 : p.size);
        break;
      }
      case "feather": {
        if (k > 0.8 && p.t % 4 < 2) break;
        const s = Sprites.sheet.feather;
        View.sprite(ctx, "feather", x + s.ox, y + s.oy, Math.sin((p.t + p.spin) * 0.16) > 0);
        break;
      }
      case "leaf":
        ctx.fillRect(x, y, Math.floor((p.t + p.spin) / 14) % 2 ? 3 : 2, Math.floor((p.t + p.spin) / 14) % 2 ? 1 : 2);
        break;
      case "star": {
        const r = [1, 2, 3, 4, 3, 2, 1][Math.min(6, Math.floor(k * 7))];
        ctx.fillRect(x - r, y, r * 2 + 1, 1);
        ctx.fillRect(x, y - r, 1, r * 2 + 1);
        ctx.fillStyle = "#fff";
        ctx.fillRect(x, y, 1, 1);
        break;
      }
      case "ring": {
        const r = p.size * (1 - (1 - k) * (1 - k));
        const n = Math.max(12, Math.round(r * 2.2));
        for (let i = 0; i < n; i++) {
          if (k > 0.6 && i % 2) continue;
          const a = (i / n) * Math.PI * 2;
          ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), k < 0.4 ? 2 : 1, k < 0.4 ? 2 : 1);
        }
        break;
      }
      case "bang": {
        const push = Math.round(k * 5);
        BANG.forEach(([bx, by, bw, bh]) => ctx.fillRect(x + bx + Math.sign(bx) * push, y + by + Math.sign(by) * push, bw, bh));
        break;
      }
      default:
        ctx.fillRect(x, y, p.size, p.size);
    }
  }

  function draw(ctx, cx, cy) {
    parts.forEach((p) => drawPart(ctx, p, cx, cy));
  }

  /** Dymki i punkty - nad wszystkim, ale pod HUD-em. */
  function drawText(ctx, cx, cy, w, inset) {
    pops.forEach((p) => {
      if (p.t > 34 && p.t % 4 < 2) return;
      Font.draw(ctx, p.text, p.x - cx, p.y - cy, { color: p.color, align: 0.5, kind: "micro" });
    });
    bubbles.forEach((b) => bubble(ctx, b, cx, cy, w, inset));
  }

  function bubble(ctx, b, cx, cy, w, inset) {
    const at = b.at();
    if (!at) return;
    const big = !b.small;
    const kind = big ? "big" : "micro";
    const lh = big ? 11 : 8;
    const tw = Math.max(...b.lines.map((l) => Font.width(l, kind)));
    const bw = tw + 12;
    const bh = b.lines.length * lh + (big ? 8 : 6);
    const ax = Math.round(at.x - cx);
    const ay = Math.round(at.y - cy);
    // kto zniknal z ekranu, ten milknie (chyba ze wola spoza kadru jak mama)
    if (!b.pin && (ax < 4 || ax > w - 4 || ay < 14 || ay > ctx.canvas.height + 6)) return;
    const lo = 3 + inset.l;
    const hi = w - bw - 3 - inset.r;
    const x = Math.round(Math.max(lo, Math.min(hi, ax - bw * (b.lean === undefined ? 0.5 : b.lean))));
    const grow = b.t < 4 ? (4 - b.t) * 2 : 0;
    const jig = b.loud && b.t < 26 ? (b.t % 4 < 2 ? 1 : -1) : 0;
    const y = Math.max(20, ay - bh - 6) + grow;
    const tailX = Math.max(x + 6, Math.min(x + bw - 10, ax - 2));
    const K = css(C.ink);
    const fill = css(b.fill || C.white);
    ctx.fillStyle = K;
    ctx.fillRect(x + 2 + jig, y, bw - 4, bh);
    ctx.fillRect(x + jig, y + 2, bw, bh - 4);
    ctx.fillRect(x + 1 + jig, y + 1, bw - 2, bh - 2);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 2 + jig, y + 1, bw - 4, bh - 2);
    ctx.fillRect(x + 1 + jig, y + 2, bw - 2, bh - 4);
    if (y + bh <= ay + 4 && Math.abs(tailX - ax) < 40) {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = K;
        ctx.fillRect(tailX + jig, y + bh - 1 + i, 7 - i, 1);
        ctx.fillStyle = fill;
        if (i < 4) ctx.fillRect(tailX + 1 + jig, y + bh - 1 + i, Math.max(0, 5 - i), 1);
      }
    }
    b.lines.forEach((l, i) => Font.draw(ctx, l, x + 6 + jig + Math.round((tw - Font.width(l, kind)) / 2), y + (big ? 6 : 4) + i * lh, { color: b.color || C.ink, outline: 0, kind }));
  }

  return { reset, update, draw, drawText, dust, breath, chunks, burst, splinters, shards, feathers, spark, ring, hitStar, confetti, drops, leaf, sweat, pop, say, hush, shake, offset, get shaking() { return shakeT > 0; } };
})();
