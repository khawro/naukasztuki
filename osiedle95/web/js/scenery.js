/*
 * Tlo: niebo i trzy plany osiedla w paralaksie.
 *
 * Pora dnia to liczba 0..3 (popoludnie -> zmierzch). Bitmapy planow rysowane
 * sa raz, a wieczor zapada wylacznie przez podmiane palety - lacznie z oknami,
 * ktore zapalaja sie w trzech turach.
 */

const Scenery = (() => {
  const { Bmp, BAYER, toRgb } = Gfx;

  // Kolory w czterech porach dnia; miedzy nimi interpolujemy.
  const SKY = [
    ["#3f74c8", "#5c92da", "#87b3e6", "#b8cfe8", "#ecd9cf", "#ffdcae", "#ffe5a8", "#fff2cc"],
    ["#3b3390", "#6b42a4", "#a34ea4", "#da5f8c", "#f67f66", "#ffa656", "#ffcc6e", "#ffe89c"],
    ["#1d1754", "#352273", "#5d2e8c", "#923d92", "#c84d82", "#ec6d64", "#ff9a58", "#ffc576"],
    ["#0c0b34", "#16134c", "#261c66", "#3f277d", "#60318b", "#8b3d90", "#b94e86", "#e06f78"],
  ];
  const T = {}; // nazwa -> indeks w palecie tla
  const KEYS = [];
  const def = (name, ...colors) => {
    T[name] = KEYS.length;
    KEYS.push(colors.map(toRgb));
  };
  def("none", "#000000", "#000000", "#000000", "#000000");
  def("far", "#a9a9cf", "#a4528f", "#5b2b7c", "#2b1c60");
  def("farD", "#9596c2", "#8b4488", "#4a2370", "#221652");
  def("farL", "#c9c3da", "#c96a8c", "#7c3a88", "#3a2672");
  def("lit", "#efc9a6", "#dd7f70", "#8f4384", "#48327e");
  def("shade", "#ab97bd", "#8c4889", "#572b71", "#2d2163");
  def("trim", "#fbe3c6", "#f3a07a", "#ad538d", "#5d4190");
  def("glass", "#7c93c4", "#5d387c", "#391f5d", "#1d154a");
  def("accA", "#7fbfae", "#b0608a", "#6d3a86", "#3a2f7c");
  def("accB", "#e59a80", "#e0686a", "#9a3f7c", "#4c2c76");
  def("win1", "#7c93c4", "#ffd97a", "#ffe08a", "#ffe08a");
  def("win2", "#7c93c4", "#5d387c", "#ffcf6e", "#ffd67a");
  def("win3", "#7c93c4", "#5d387c", "#391f5d", "#ffc766");
  def("tv", "#7c93c4", "#5d387c", "#6fd0ff", "#7fdcff");
  def("near", "#4d8f63", "#53407c", "#2b1d55", "#170f3b");
  def("nearL", "#83b968", "#8a5590", "#48306f", "#291c58");
  def("nearD", "#35705c", "#3d2e68", "#1f1544", "#0f0a2c");
  def("cloudL", "#ffffff", "#ffd3a0", "#f08a7a", "#7a3f8e");
  def("cloud", "#e6ebf5", "#f29c88", "#b04f8a", "#4f2c7e");
  def("cloudD", "#c0cde8", "#bf6494", "#6f348a", "#33206c");
  def("sun", "#fffbe2", "#fff3b8", "#ffd98a", "#ff9e7a");
  def("sunGlow", "#fff0c0", "#ffd37a", "#ff9e62", "#c85a80");
  def("red", "#e05a5a", "#ee3f5a", "#ff4460", "#ff4460");
  def("white", "#f4f0ee", "#ffd9c0", "#c98aa8", "#6a4a90");

  const lerp3 = (a, b, k) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k));
  function key(colors, t) {
    const i = Math.min(2, Math.floor(t));
    return lerp3(colors[i], colors[i + 1], t - i);
  }
  /** Okna nie sciemniaja sie plynnie - zapalaja sie nagle. */
  const SNAP = new Set(["win1", "win2", "win3", "tv"]);
  function paletteAt(t) {
    return KEYS.map((colors, i) => {
      const name = Object.keys(T)[i];
      if (SNAP.has(name)) return colors[Math.min(3, Math.round(t + 0.15))];
      return key(colors, t);
    });
  }

  // --- rysowanie planow ----------------------------------------------------

  function block(b, x, y, w, h, r, big) {
    const ground = b.h;
    const side = big ? 10 : 5;
    b.rect(x, y, w, ground - y, T.lit).rect(x + w, y + 2, side, ground - y, T.shade);
    b.rect(x - 1, y, w + 2, 2, T.trim).rect(x + w + 1, y + 1, side, 2, T.shade);
    const cw = big ? 13 : 9;
    const ch = big ? 13 : 9;
    const accent = r() < 0.5 ? T.accA : T.accB;
    const stairs = 2 + Math.floor(r() * 2);
    for (let cx = x + 3, i = 0; cx + cw - 3 < x + w; cx += cw, i++) {
      const isStair = i % 5 === stairs;
      if (isStair) b.rect(cx - 2, y + 2, cw - 1, ground, accent);
      for (let cy = y + 6; cy < ground - 4; cy += ch) {
        const roll = r();
        const c = roll < 0.16 ? T.win1 : roll < 0.34 ? T.win2 : roll < 0.52 ? T.win3 : roll < 0.57 ? T.tv : T.glass;
        const ww = isStair ? 3 : cw - 6;
        b.rect(cx + (isStair ? 2 : 0), cy, ww, big ? 6 : 4, c);
        if (big && !isStair) b.rect(cx + 3, cy, 1, 6, T.trim);
        if (!isStair && i % 2 === 0) b.rect(cx - 1, cy + (big ? 7 : 5), cw - 3, big ? 4 : 2, T.shade).rect(cx - 1, cy + (big ? 7 : 5), cw - 3, 1, T.trim);
      }
    }
    // dach: anteny i maszynownie
    b.rect(x + Math.floor(w * 0.3), y - 6, 12, 6, T.shade).rect(x + Math.floor(w * 0.3), y - 6, 12, 1, T.trim);
    for (let i = 0; i < w / 26; i++) {
      const ax = x + 4 + Math.floor(r() * (w - 10));
      const ah = 6 + Math.floor(r() * 9);
      b.rect(ax, y - ah, 1, ah, T.shade).rect(ax - 3, y - ah + 1, 7, 1, T.shade).rect(ax - 2, y - ah + 4, 5, 1, T.shade);
    }
  }

  function buildFar() {
    const r = Props.rand(4242);
    const b = new Bmp(640, 120);
    let x = 0;
    while (x < 640) {
      const w = 26 + Math.floor(r() * 46);
      const h = 34 + Math.floor(r() * 44);
      if (x + w > 636) break;
      b.rect(x, 120 - h, w, h, T.far).rect(x + w, 122 - h, 4, h, T.farD).rect(x, 120 - h, w, 1, T.farL);
      for (let cy = 124 - h; cy < 118; cy += 5) for (let cx = x + 2; cx < x + w - 2; cx += 4) {
        const roll = r();
        if (roll < 0.1) b.rect(cx, cy, 2, 2, T.win1);
        else if (roll < 0.24) b.rect(cx, cy, 2, 2, T.win2);
        else if (roll < 0.4) b.rect(cx, cy, 2, 2, T.win3);
        else b.rect(cx, cy, 2, 2, T.farD);
      }
      x += w + 6 + Math.floor(r() * 26);
    }
    // elektrocieplownia: kominy w pasy
    [[172, 104], [192, 96], [470, 108]].forEach(([cx, h]) => {
      for (let y = 120 - h; y < 120; y++) {
        const half = 2 + Math.floor(((y - 120 + h) / h) * 3);
        const stripe = y < 120 - h + 30 && Math.floor((y - 120 + h) / 6) % 2 === 0;
        b.rect(cx - half, y, half * 2, 1, stripe ? T.red : T.farL).rect(cx + half - 1, y, 1, 1, T.farD);
      }
    });
    // zurawie
    [[330, 92], [566, 84]].forEach(([cx, h]) => {
      b.rect(cx, 120 - h, 2, h, T.farD).rect(cx - 16, 120 - h + 4, 62, 2, T.farD).line(cx, 120 - h - 6, cx + 44, 120 - h + 4, T.farD).line(cx, 120 - h - 6, cx - 15, 120 - h + 4, T.farD);
      b.rect(cx - 16, 120 - h + 6, 6, 5, T.farD).rect(cx + 34, 120 - h + 6, 1, 18, T.farD).rect(cx, 120 - h - 6, 2, 8, T.farD);
    });
    return b;
  }

  function buildMid() {
    const r = Props.rand(991);
    const b = new Bmp(880, 190);
    const plan = [[6, 118, 104], [150, 78, 142], [262, 150, 88], [448, 92, 128], [574, 130, 98], [738, 104, 150]];
    plan.forEach(([x, w, h]) => block(b, x, 190 - h, w, h, r, true));
    return b;
  }

  function buildNear() {
    const r = Props.rand(77);
    const b = new Bmp(720, 84);
    const tree = (cx, h, half) => {
      for (let y = 0; y < h; y++) {
        const w = Math.round(Math.sin(Math.min(1, (y / h) * 1.2) * Math.PI * 0.8) * half + (r() * 2 - 1));
        b.rect(cx - w, 84 - 6 - h + y, w * 2, 1, T.near);
        if (w > 2) b.rect(cx - w + 1, 84 - 6 - h + y, 2, 1, r() < 0.6 ? T.nearL : T.near).rect(cx + Math.floor(w / 2), 84 - 6 - h + y, Math.ceil(w / 2), 1, r() < 0.7 ? T.nearD : T.near);
      }
      b.rect(cx - 1, 76, 3, 8, T.nearD);
    };
    // zywoplot
    for (let x = 0; x < 720; x++) {
      const top = 66 + Math.round(3 * Math.sin(x * 0.09) + 2 * Math.sin(x * 0.23));
      b.rect(x, top, 1, 84 - top, T.near).px(x, top, T.nearL);
      if (r() < 0.25) b.rect(x, top + 3 + Math.floor(r() * 8), 2, 1, T.nearL);
    }
    for (let x = 18; x < 700; x += 26 + Math.floor(r() * 60)) tree(x, 40 + Math.floor(r() * 30), 7 + Math.floor(r() * 4));
    // latarnie i plot
    for (let x = 60; x < 720; x += 180) b.rect(x, 20, 2, 64, T.nearD).rect(x, 20, 10, 2, T.nearD).rect(x + 6, 22, 5, 2, T.win2);
    return b;
  }

  function buildCloud(seed, w) {
    const r = Props.rand(seed);
    const b = new Bmp(w, 22);
    const rows = [[0.3, 0.72, 4], [0.12, 0.9, 5], [0, 1, 4], [0.2, 0.8, 3]];
    let y = 3;
    rows.forEach(([a, z, h], i) => {
      const x0 = Math.floor(a * w + r() * 6);
      const x1 = Math.floor(z * w - r() * 6);
      b.rect(x0, y, x1 - x0, h, i < 1 ? T.cloudL : i < 3 ? T.cloud : T.cloudD).rect(x0 + 2, y, x1 - x0 - 8, 1, T.cloudL);
      b.dither(x0, y + h - 1, x1 - x0, 1, T.cloudD, 0.5);
      y += h;
    });
    return b;
  }

  // --- stan ----------------------------------------------------------------

  let layers = null;
  const sets = [{}, {}]; // dwa komplety plocien: jeden na ekranie, drugi w robocie
  let now = null;
  let next = null;

  function init() {
    layers = {
      far: buildFar(), mid: buildMid(), near: buildNear(), sun: sunBmp(),
      clouds: [[11, 96], [23, 64], [37, 120], [51, 80]].map(([s, w]) => buildCloud(s, w)),
    };
  }

  function paintSky(h, t) {
    const can = document.createElement("canvas");
    can.width = 8;
    can.height = h;
    const ctx = can.getContext("2d");
    const img = ctx.createImageData(8, h);
    const stops = SKY[0].map((_, i) => key(SKY.map((row) => toRgb(row[i])), t));
    for (let y = 0; y < h; y++) {
      const f = Math.min(0.9999, y / h) * (stops.length - 1);
      const i = Math.floor(f);
      // schodkowanie: polowa pasa czysta, polowa rastrowana
      const k = Math.max(0, Math.min(1, (f - i - 0.35) / 0.5));
      for (let x = 0; x < 8; x++) {
        const c = k > BAYER[(y & 3) * 4 + (x & 3)] ? stops[i + 1] : stops[i];
        const o = (y * 8 + x) * 4;
        img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return can;
  }

  function sunBmp() {
    const b = new Bmp(56, 56);
    b.disc(27, 27, 25, T.sunGlow).disc(27, 27, 21, T.sun);
    for (let i = 0; i < 5; i++) b.rect(0, 30 + i * 5, 56, 1 + (i >> 1), 0);
    return b;
  }

  /**
   * Nowa pora dnia (0..3) w porcjach: kazda funkcja z listy to praca na jedna
   * klatke. Po wykonaniu wszystkich show() podmienia tlo na ekranie.
   */
  function jobs(t, h) {
    const set = now === sets[0] ? sets[1] : sets[0];
    const pal = paletteAt(t);
    const paint = (name) => () => { set[name] = layers[name].canvas(pal, set[name]); };
    next = set;
    return [
      () => {
        Object.assign(set, { t, pal, sky: paintSky(h, t) });
        set.clouds = layers.clouds.map((b, i) => b.canvas(pal, set.clouds && set.clouds[i]));
        paint("sun")();
      },
      paint("far"), paint("mid"), paint("near"),
    ];
  }

  function show() { now = next; }

  const rgb = (c) => Gfx.css(now.pal, c);

  const STARS = (() => {
    const r = Props.rand(8);
    return Array.from({ length: 46 }, () => [r(), r() * 0.55, Math.floor(r() * 120)]);
  })();

  function strip(ctx, can, offset, y, w) {
    const o = ((Math.floor(offset) % can.width) + can.width) % can.width;
    for (let x = -o; x < w; x += can.width) ctx.drawImage(can, x, y);
  }

  /**
   * camX - przesuniecie swiata, lift - o ile px kamera jest nad poziomem ulicy,
   * floor - gdzie na ekranie wypada ulica, gdy lift = 0, t - pora dnia: slonce
   * zachodzi plynnie, choc kolory zmieniaja sie skokami.
   */
  function draw(ctx, w, h, camX, lift, floor, frame, t) {
    for (let x = 0; x < w; x += 8) ctx.drawImage(now.sky, x, 0);
    if (t > 1.9) {
      ctx.fillStyle = "#fff6dc";
      STARS.forEach(([sx, sy, ph]) => {
        if ((frame + ph) % 120 > 12 && sy < (t - 1.7) * 0.6) ctx.fillRect(Math.floor(sx * w), Math.floor(sy * h), 1, 1);
      });
    }
    const sunY = Math.floor(floor - 126 + t * 26 + lift * 0.06);
    ctx.drawImage(now.sun, Math.floor(w * 0.68 - camX * 0.012), sunY);
    now.clouds.forEach((c, i) => {
      const span = w + 260;
      const px = ((i * 173 - camX * (0.03 + i * 0.012) - frame * (0.03 + i * 0.01)) % span + span) % span - 130;
      ctx.drawImage(c, Math.floor(px), Math.floor(14 + i * 19 + lift * 0.05));
    });
    // plany; kazdy dalszy mniej reaguje na wspinaczke
    const farY = Math.floor(floor - 112 + lift * 0.14);
    strip(ctx, now.far, camX * 0.1, farY, w);
    smoke(ctx, w, camX, farY, frame);
    const midY = Math.floor(floor - 176 + lift * 0.34);
    ctx.fillStyle = rgb(T.farD);
    if (farY + 120 < h) ctx.fillRect(0, farY + 120, w, h);
    strip(ctx, now.mid, camX * 0.26, midY, w);
    const nearY = Math.floor(floor - 74 + lift * 0.62);
    ctx.fillStyle = rgb(T.shade);
    if (midY + 190 < h) ctx.fillRect(0, midY + 190, w, h);
    strip(ctx, now.near, camX * 0.5, nearY, w);
    ctx.fillStyle = rgb(T.near);
    if (nearY + 84 < h) ctx.fillRect(0, nearY + 84, w, h);
  }

  function smoke(ctx, w, camX, farY, frame) {
    ctx.fillStyle = rgb(T.cloud);
    [[172, 104], [470, 108]].forEach(([cx, hh]) => {
      for (let rep = -1; rep < 2; rep++) {
        const base = cx + rep * 640 - (Math.floor(camX * 0.1) % 640);
        for (let i = 0; i < 7; i++) {
          const life = ((frame * 0.25 + i * 13) % 91) / 91;
          const s = 3 + Math.floor(life * 9);
          const x = Math.floor(base - 1 + life * 34);
          if (x > -20 && x < w + 10 && life < 0.92) ctx.fillRect(x, Math.floor(farY + 120 - hh - 4 - life * 22), s, Math.max(2, s - 3));
        }
      }
    });
  }

  return { init, jobs, show, draw };
})();
