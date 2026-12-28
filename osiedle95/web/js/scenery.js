/*
 * Tlo: niebo i trzy plany osiedla w paralaksie.
 *
 * Pora dnia to liczba 0..3 (popoludnie -> zmierzch). Bitmapy planow rysowane
 * sa raz, a wieczor zapada wylacznie przez podmiane palety - lacznie z oknami,
 * ktore zapalaja sie w trzech turach. Motyw (jesien, zima) ma wlasne niebo,
 * wlasne kolory i pare dodatkow: snieg na dachach, swierki, ksiezyc.
 */

const Scenery = (() => {
  const { Bmp, BAYER, toRgb } = Gfx;

  // Kolory w czterech porach dnia; miedzy nimi interpolujemy.
  const SKY = {
    jesien: [
      ["#3f74c8", "#5c92da", "#87b3e6", "#b8cfe8", "#ecd9cf", "#ffdcae", "#ffe5a8", "#fff2cc"],
      ["#3b3390", "#6b42a4", "#a34ea4", "#da5f8c", "#f67f66", "#ffa656", "#ffcc6e", "#ffe89c"],
      ["#1d1754", "#352273", "#5d2e8c", "#923d92", "#c84d82", "#ec6d64", "#ff9a58", "#ffc576"],
      ["#0c0b34", "#16134c", "#261c66", "#3f277d", "#60318b", "#8b3d90", "#b94e86", "#e06f78"],
    ],
    zima: [
      ["#5b86c8", "#7ba3da", "#a0c0e8", "#c5d8f0", "#e6e2ee", "#fbdfd8", "#ffe3c0", "#fff2d6"],
      ["#3d4fa0", "#5d6ab8", "#8b86ca", "#bb9dd0", "#e4abc6", "#fab8ac", "#ffcc9e", "#ffe2b2"],
      ["#1f2a6e", "#2f3e8a", "#4b56a4", "#7269b4", "#a07dbc", "#cc91b8", "#ecb0ae", "#f9c8aa"],
      ["#0a1238", "#101d4e", "#182b68", "#233c80", "#345292", "#4b68a0", "#6780ae", "#879bba"],
    ],
  };
  const T = {}; // nazwa -> indeks w palecie tla
  const KEYS = { jesien: [], zima: [] };
  /** Kolor o czterech porach dnia, osobno dla obu motywow. */
  const def = (name, jesien, zima) => {
    T[name] = KEYS.jesien.length;
    KEYS.jesien.push(jesien.split(" ").map(toRgb));
    KEYS.zima.push(zima.split(" ").map(toRgb));
  };
  def("none", "#000000 #000000 #000000 #000000", "#000000 #000000 #000000 #000000");
  def("far", "#a9a9cf #a4528f #5b2b7c #2b1c60", "#aebfe0 #9089c0 #51539a #263274");
  def("farD", "#9596c2 #8b4488 #4a2370 #221652", "#9bafd4 #7b76b0 #434486 #1e285f");
  def("farL", "#c9c3da #c96a8c #7c3a88 #3a2672", "#d3dcf0 #b9a2cb #726cb0 #35427f");
  def("lit", "#efc9a6 #dd7f70 #8f4384 #48327e", "#dccfda #bb93b5 #7060a2 #3a4380");
  def("shade", "#ab97bd #8c4889 #572b71 #2d2163", "#a0a7cc #7d6da6 #474284 #252d66");
  def("trim", "#fbe3c6 #f3a07a #ad538d #5d4190", "#f1ecf2 #e0b8c9 #9182bd #4d589b");
  def("glass", "#7c93c4 #5d387c #391f5d #1d154a", "#7f94c4 #555291 #323779 #1a2254");
  def("accA", "#7fbfae #b0608a #6d3a86 #3a2f7c", "#8dbac2 #8a82b3 #4f5b99 #2b3b78");
  def("accB", "#e59a80 #e0686a #9a3f7c #4c2c76", "#dca8a2 #c2819e #755692 #3b3976");
  def("win1", "#7c93c4 #ffd97a #ffe08a #ffe08a", "#ffe7a0 #ffdc86 #ffe08a #ffe08a");
  def("win2", "#7c93c4 #5d387c #ffcf6e #ffd67a", "#7f94c4 #ffd27c #ffcf6e #ffd67a");
  def("win3", "#7c93c4 #5d387c #391f5d #ffc766", "#7f94c4 #555291 #ffc766 #ffc766");
  def("tv", "#7c93c4 #5d387c #6fd0ff #7fdcff", "#7f94c4 #6fd0ff #6fd0ff #7fdcff");
  def("near", "#4d8f63 #53407c #2b1d55 #170f3b", "#4f7d86 #454f86 #26306a #111b48");
  def("nearL", "#83b968 #8a5590 #48306f #291c58", "#74a3a6 #6a70a8 #3b4685 #1d2b60");
  def("nearD", "#35705c #3d2e68 #1f1544 #0f0a2c", "#3b6276 #323b72 #1b2356 #0b133a");
  def("cloudL", "#ffffff #ffd3a0 #f08a7a #7a3f8e", "#ffffff #ffdccb #cda0c6 #4d589a");
  def("cloud", "#e6ebf5 #f29c88 #b04f8a #4f2c7e", "#e6edf8 #e8afbd #8e70b2 #364487");
  def("cloudD", "#c0cde8 #bf6494 #6f348a #33206c", "#c1cfea #ad84b3 #595298 #242e6a");
  def("sun", "#fffbe2 #fff3b8 #ffd98a #ff9e7a", "#fffbe8 #ffefc4 #ffd9a0 #ffb98a");
  def("sunGlow", "#fff0c0 #ffd37a #ff9e62 #c85a80", "#ffeccb #ffd2a4 #f7a596 #a86a9a");
  def("red", "#e05a5a #ee3f5a #ff4460 #ff4460", "#e06a70 #dd5470 #ff4460 #ff4460");
  def("white", "#f4f0ee #ffd9c0 #c98aa8 #6a4a90", "#f6f3f6 #f3d3da #a897c8 #5a67a6");
  def("snow", "#ffffff #ffffff #ffffff #ffffff", "#fbfdff #ffe9e2 #bcbcec #8398da");
  def("snowB", "#ffffff #ffffff #ffffff #ffffff", "#cfdff5 #dcbbd6 #898aca #5568b4");
  def("moon", "#ffffff #ffffff #ffffff #ffffff", "#f3f6ff #f6f0ff #fdf6e4 #fff8e0");
  def("moonD", "#ffffff #ffffff #ffffff #ffffff", "#dfe7f6 #e2d6ea #e5d9d2 #e3dcd0");

  let theme = "jesien";
  const winter = () => theme === "zima";

  const lerp3 = (a, b, k) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k));
  function key(colors, t) {
    const i = Math.min(2, Math.floor(t));
    return lerp3(colors[i], colors[i + 1], t - i);
  }
  /** Okna nie sciemniaja sie plynnie - zapalaja sie nagle. */
  const SNAP = new Set(["win1", "win2", "win3", "tv"]);
  function paletteAt(t) {
    return KEYS[theme].map((colors, i) => {
      const name = Object.keys(T)[i];
      if (SNAP.has(name)) return colors[Math.min(3, Math.round(t + 0.15))];
      return key(colors, t);
    });
  }

  // --- rysowanie planow ----------------------------------------------------

  /** Snieg na dachu w tle: falista kreska z cieniem od spodu. */
  function drift(b, x, y, w, t) {
    for (let i = 0; i < w; i++) {
      const k = Math.max(1, t + Math.round(Math.sin((x + i) * 0.4) * 0.7) - (i === 0 || i === w - 1 ? 1 : 0));
      b.rect(x + i, y - k + 1, 1, k + 1, T.snow).px(x + i, y + 1, T.snowB);
    }
  }

  function block(b, x, y, w, h, r, big) {
    const ground = b.h;
    const side = big ? 10 : 5;
    b.rect(x, y, w, ground - y, T.lit).rect(x + w, y + 2, side, ground - y, T.shade);
    b.rect(x - 1, y, w + 2, 2, T.trim).rect(x + w + 1, y + 1, side, 2, T.shade);
    if (winter()) drift(b, x - 1, y, w + 2 + (side >> 1), big ? 4 : 2);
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
    if (winter()) drift(b, x + Math.floor(w * 0.3), y - 6, 12, 2);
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
      if (winter()) b.rect(x, 119 - h, w, 2, T.snow).rect(x + w, 121 - h, 4, 1, T.snowB);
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

  /** Bliski plan zima: swierki po pas w sniegu i pagorki. */
  function buildNearWinter() {
    const r = Props.rand(77);
    const b = new Bmp(720, 84);
    const spruce = (cx, h) => {
      const tiers = Math.max(3, Math.round(h / 11));
      const step = (h - 3) / (tiers + 0.4);
      for (let i = tiers - 1; i >= 0; i--) {
        const y0 = Math.round(78 - h + i * step);
        const y1 = Math.round(y0 + step * 1.4);
        const half = h * 0.3 * (0.35 + (0.65 * (i + 1)) / tiers);
        for (let y = y0; y <= y1; y++) {
          const x = Math.round((half * (y - y0)) / (y1 - y0));
          b.rect(cx - x, y, x * 2 + 1, 1, T.near).rect(cx + Math.ceil(x / 2), y, Math.floor(x / 2) + 1, 1, T.nearD);
          if (r() < 0.62) b.rect(cx - x, y, 1 + Math.floor(r() * 3), 1, T.snow);
          if (r() < 0.4) b.rect(cx + x - 1, y, 2, 1, T.snowB);
          if (x > 2 && r() < 0.5) b.rect(cx - x + 2, y, 2, 1, T.nearL);
        }
      }
      b.rect(cx - 1, 76, 3, 8, T.nearD);
    };
    for (let x = 60; x < 720; x += 180) b.rect(x, 20, 2, 64, T.nearD).rect(x, 20, 10, 2, T.nearD).rect(x, 19, 10, 1, T.snow).rect(x + 6, 22, 5, 2, T.win1);
    for (let x = 18; x < 706; x += 20 + Math.floor(r() * 52)) spruce(x, 34 + Math.floor(r() * 34));
    for (let x = 0; x < 720; x++) {
      // okres 720, zeby pas dalo sie zawinac bez szwu
      const a = (x / 720) * Math.PI * 2;
      const top = 71 + Math.round(3.2 * Math.sin(a * 5) + 1.8 * Math.sin(a * 13));
      b.rect(x, top, 1, 84 - top, T.snow).rect(x, top + 5, 1, 84, T.snowB);
      if ((x + top) % 2) b.px(x, top + 4, T.snowB);
      if (r() < 0.05) b.rect(x, top + 7, 5, 1, T.snow);
    }
    return b;
  }

  function moonBmp() {
    const b = new Bmp(26, 26);
    b.disc(13, 13, 11, T.moon).disc(9, 9, 2, T.moonD).disc(16, 15, 3, T.moonD).disc(10, 18, 1, T.moonD).rect(17, 6, 2, 2, T.moonD);
    return b;
  }

  function buildNear() {
    if (winter()) return buildNearWinter();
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

  const built = {};
  /** Przelacza motyw; plany kazdego rysuja sie tylko raz. */
  function init(name = "jesien") {
    theme = name;
    if (!built[name]) {
      built[name] = {
        far: buildFar(), mid: buildMid(), near: buildNear(), sun: sunBmp(), moon: moonBmp(),
        clouds: [[11, 96], [23, 64], [37, 120], [51, 80]].map(([s, w]) => buildCloud(s, w)),
      };
    }
    layers = built[name];
    since = null;
  }

  function paintSky(h, t) {
    const can = document.createElement("canvas");
    can.width = 8;
    can.height = h;
    const ctx = can.getContext("2d");
    const img = ctx.createImageData(8, h);
    const stops = SKY[theme][0].map((_, i) => key(SKY[theme].map((row) => toRgb(row[i])), t));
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
        if (winter()) paint("moon")();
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
    if (winter()) winterSky(ctx, w, h, camX, lift, floor, frame, t);
    else {
      if (t > 1.9) {
        ctx.fillStyle = "#fff6dc";
        STARS.forEach(([sx, sy, ph]) => {
          if ((frame + ph) % 120 > 12 && sy < (t - 1.7) * 0.6) ctx.fillRect(Math.floor(sx * w), Math.floor(sy * h), 1, 1);
        });
      }
      const sunY = Math.floor(floor - 126 + t * 26 + lift * 0.06);
      ctx.drawImage(now.sun, Math.floor(w * 0.68 - camX * 0.012), sunY);
    }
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
    ctx.fillStyle = rgb(winter() ? T.snowB : T.near);
    if (nearY + 84 < h) ctx.fillRect(0, nearY + 84, w, h);
  }

  // --- wigilijne niebo -----------------------------------------------------

  let since = null; // klatka, w ktorej zapalila sie pierwsza gwiazdka
  const star = (frame) => { since = frame; };
  const starAt = (w, h) => ({ x: Math.round(w * 0.5), y: Math.round(h * 0.24) });

  /** Pierwsza gwiazdka: rozblyska w pol sekundy, potem lekko pulsuje. */
  function drawStar(ctx, x, y, age) {
    const grow = Math.min(1, age / 26);
    const beat = Math.sin(age * 0.09) * 1.6;
    const long = Math.round(grow * (15 + beat));
    const wide = Math.round(grow * (10 + beat));
    if (grow <= 0) return;
    ctx.fillStyle = "#8fb4ff";
    for (let i = 0; i <= 5; i++) { const k = Math.round(grow * (6 - i)); ctx.fillRect(x - k, y - i, k * 2 + 1, 1); ctx.fillRect(x - k, y + i, k * 2 + 1, 1); }
    ctx.fillStyle = "#fff0a0";
    ctx.fillRect(x, y - long, 1, long * 2 + 1);
    ctx.fillRect(x - wide, y, wide * 2 + 1, 1);
    for (let i = 1; i < Math.round(grow * 6); i++) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => ctx.fillRect(x + a * i, y + b * i, 1, 1));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 2, y - 1, 5, 3);
    ctx.fillRect(x - 1, y - 2, 3, 5);
    ctx.fillRect(x, y - Math.round(long * 0.6), 1, Math.round(long * 1.2));
  }

  /** Niskie slonce, potem ksiezyc. Gwiazd nie ma ani jednej - az do finalu. */
  function winterSky(ctx, w, h, camX, lift, floor, frame, t) {
    if (t < 2.3) ctx.drawImage(now.sun, Math.floor(w * 0.68 - camX * 0.01), Math.floor(floor - 112 + t * 34 + lift * 0.06));
    if (t > 1.5) ctx.drawImage(now.moon, Math.floor(w * 0.2 - camX * 0.004), Math.floor(18 + Math.max(0, 2.3 - t) * 70 + lift * 0.04));
    if (since === null) return;
    const age = frame - since;
    const p = starAt(w, h);
    // reszta gwiazd dolacza kolejno, od pierwszej na zewnatrz
    STARS.forEach(([sx, sy, ph], i) => {
      const x = Math.floor(sx * w);
      const y = Math.floor(sy * h);
      if (age < 70 + Math.hypot(x - p.x, y - p.y) * 0.9 || (frame + ph) % 120 < 12) return;
      ctx.fillStyle = i % 5 ? "#dfe9ff" : "#fff6dc";
      ctx.fillRect(x, y, 1, 1);
      if (i % 7 === 0) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
    });
    drawStar(ctx, p.x, p.y, age);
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

  return { init, jobs, show, draw, star, starAt, drawStar };
})();
