/*
 * Zimowe rekwizyty planszy 2. Snieg nie jest dorysowywany recznie: funkcja
 * snow() kladzie go na kazdej krawedzi, ktora patrzy w gore, wiec latem i zima
 * uzywamy tych samych mebli podworkowych.
 */

const Zima = (() => {
  const { Bmp, ascii, C } = Gfx;
  const { rand } = Props;
  const K = C.ink;
  const { BAYER } = Gfx;

  // ======================= SNIEG ===========================================

  /**
   * Kopia bitmapy z czapami sniegu; wyzsza o `pad`, zeby bylo gdzie je polozyc.
   * max - grubosc, over - ile zwisa na lico, from/to - ktore wiersze zasypac.
   */
  function snow(src, { max = 3, over = 1, seed = 7, pad = 5, from = 0, to = src.h } = {}) {
    const r = rand(seed * 131 + 3);
    const b = new Bmp(src.w, src.h + pad);
    b.blit(src, 0, pad);
    b.pad = pad;
    b.lights = (src.lights || []).map(([x, y, ...c]) => [x, y + pad, ...c]);
    const full = (x, y) => x >= 0 && x < src.w && y >= 0 && y < src.h && src.at(x, y) !== 0;
    const edge = (x, y) => full(x, y) && !full(x, y - 1);
    // dlugosc polki w danym kierunku; schodek o piksel jej nie konczy
    const run = (x, y, dir) => {
      let n = 0;
      let yy = y;
      while (n < 6) {
        const nx = x + dir * (n + 1);
        const d = [0, -1, 1].find((k) => edge(nx, yy + k));
        if (d === undefined) break;
        yy += d;
        n++;
      }
      return n;
    };
    const flakes = [];
    for (let y = Math.max(0, from); y < Math.min(src.h, to); y++) {
      for (let x = 0; x < src.w; x++) {
        if (!edge(x, y)) continue;
        const a = run(x, y, -1);
        const z = run(x, y, 1);
        if (a + z < 3) continue;
        const d = Math.min(a, z);
        if (d === 0) continue;
        const bump = Math.sin(x * 0.31 + seed) * 0.8 + (r() - 0.5) * 0.7;
        const t = d === 1 ? Math.max(1, max - 1) : Math.max(1, Math.round(max + bump));
        flakes.push([x, y + pad, t, over + (r() < 0.28 ? 1 : 0) + (r() < 0.08 ? 1 : 0)]);
      }
    }
    flakes.forEach(([x, y, t, o]) => {
      b.rect(x, y - t, 1, t + o - 1, C.snow).px(x, y + o - 1, C.snowB);
      if (t > 2) b.px(x, y - 1, r() < 0.2 ? C.snowB : C.snow);
    });
    // kontur tylko tam, gdzie snieg wystaje na tle nieba
    flakes.forEach(([x, y, t]) => {
      for (let k = 1; k <= t; k++) {
        if (x > 0 && !b.at(x - 1, y - k)) b.px(x - 1, y - k, K);
        if (x < b.w - 1 && !b.at(x + 1, y - k)) b.px(x + 1, y - k, K);
      }
      if (y - t - 1 >= 0 && !b.at(x, y - t - 1)) b.px(x, y - t - 1, K);
    });
    return b;
  }

  /** Grunt: ta sama ziemia co latem, a na wierzchu pierzyna sniegu albo slizgawka. */
  function ground(wTiles, depth, type, seed, edgeL, edgeR, plain) {
    const b = Props.ground(wTiles, depth, type === "lod" ? "chodnik" : "trawa", seed, edgeL, edgeR, plain);
    const w = b.w;
    const r = rand(seed * 977 + 5);
    if (type === "lod") {
      b.rect(0, 0, w, 1, K).rect(0, 1, w, 1, C.white).rect(0, 2, w, 4, C.ice).rect(0, 6, w, 1, C.snowD).rect(0, 7, w, 2, C.blue).rect(0, 9, w, 1, K);
      for (let x = 5; x < w - 9; x += 12 + Math.floor(r() * 20)) {
        b.line(x, 5, x + 3, 2, C.white);
        if (r() < 0.6) b.line(x + 3, 5, x + 6, 2, C.white);
      }
      for (let x = 3; x < w - 4; x += 9 + Math.floor(r() * 26)) b.rect(x, 4 + Math.floor(r() * 2), 4, 1, C.snowD);
      return b;
    }
    for (let x = 0; x < w; x++) blanket(b, x, 0, x + seed * 16, r);
    // odciski butow
    for (let x = 12; x < w - 12; x += 9) if (r() < 0.55) b.rect(x, 1, 3, 1, C.snowD).px(x + 1, 2, C.snowB);
    return b;
  }

  /** Kolumna sniegu od wiersza y w dol: biel, polcien i cien na ziemi. */
  function blanket(b, x, y, wx, r) {
    const deep = 10 + Math.round(1.7 * Math.sin(wx * 0.11) + 1.1 * Math.sin(wx * 0.37)) + (r() < 0.16 ? 1 : 0);
    b.px(x, y, K).rect(x, y + 1, 1, deep - 4, C.snow).rect(x, y + deep - 3, 1, 2, C.snowB).px(x, y + deep - 1, C.snowD);
    if (r() < 0.07) b.px(x, y + 3 + Math.floor(r() * 4), C.snowB);
  }

  /** Kopczyk przed postaciami - buty lekko nikna w sniegu. */
  function mound(w, h, seed = 1) {
    const r = rand(seed * 53 + 11);
    const b = new Bmp(w, h);
    for (let x = 0; x < w; x++) {
      const k = Math.sin(((x + 0.5) / w) * Math.PI);
      const t = Math.max(1, Math.round((h - 1) * Math.pow(k, 0.6) + Math.sin(x * 0.4 + seed) * 0.7));
      b.rect(x, h - t, 1, t, C.snow);
      if (t > 2) b.px(x, h - 1, C.snowB);
      if (t > 5) b.rect(x, h - 3, 1, 2, C.snowB);
      if (x > w * 0.62 && t > 3) b.rect(x, h - t + 1, 1, Math.max(1, t >> 1), C.snowB);
      if (h > 8 && r() < 0.12) b.px(x, h - 2 - Math.floor(r() * t * 0.6), C.snowD);
    }
    return h > 6 ? rim(b) : b;
  }

  /**
   * Zaspa o zadanym profilu: at(0..1) mowi, ile pikseli sniegu lezy w tym
   * miejscu. Swiatlo pada z lewej, wiec prawy stok i podstawa sa w cieniu.
   */
  function drift(w, h, seed, at, edge = true) {
    const b = new Bmp(w, h);
    const r = rand(seed * 41 + 3);
    const t = Array.from({ length: w }, (_, x) => Math.max(1, Math.min(h, Math.round(at((x + 0.5) / w)))));
    for (let x = 0; x < w; x++) {
      const fall = (t[Math.max(0, x - 3)] - t[Math.min(w - 1, x + 3)]) / 6; // >0 = stok opada w prawo
      for (let d = 0; d < t[x]; d++) {
        const y = h - t[x] + d;
        const shade = d / Math.max(10, h) + Math.max(0, fall) * 0.5 - Math.max(0, -fall) * 0.12 + (h > 12 ? (d / t[x]) * 0.25 : 0);
        const grain = BAYER[(y & 3) * 4 + (x & 3)] * 0.16;
        b.px(x, y, shade + grain > 0.92 ? C.snowD : shade + grain > 0.5 ? C.snowB : C.snow);
      }
      if (r() < 0.08 && t[x] > 9) b.rect(x, h - 4 - Math.floor(r() * t[x] * 0.6), 2, 1, C.snowD);
    }
    return edge ? rim(b) : b;
  }

  /** Kontur tylko od gory i z bokow - od spodu bryla zrasta sie z ziemia. */
  function rim(b) {
    const src = new Bmp(b.w, b.h);
    src.blit(b, 0, 0);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      if (!src.at(x, y)) continue;
      const up = y === 0 || !src.at(x, y - 1);
      const side = x === 0 || x === b.w - 1 || !src.at(x - 1, y) || !src.at(x + 1, y);
      if (up || side) b.px(x, y, K);
    }
    return b;
  }

  // ======================= STOK ============================================

  /**
   * Zbocze pod dowolnym profilem: at(x) podaje wysokosc w px swiata.
   * Zwraca bitmape i wiersz, na ktorym ja polozyc.
   */
  function hillside(x0, x1, at, bottom, seed) {
    let top = 1e9;
    for (let x = x0; x < x1; x++) top = Math.min(top, at(x));
    top = Math.floor(top) - 2;
    const w = x1 - x0;
    const b = new Bmp(w, bottom - top);
    const r = rand(seed * 389 + 7);
    const ys = Array.from({ length: w }, (_, x) => Math.round(at(x0 + x)) - top);
    for (let x = 0; x < w; x++) {
      const y = ys[x];
      b.rect(x, y, 1, b.h - y, C.dirt).rect(x, y + 26, 1, b.h, C.dirtD).rect(x, y + 52, 1, b.h, C.earth);
      b.dither(x, y + 18, 1, 8, C.dirtD, 0.5).dither(x, y + 44, 1, 8, C.earth, 0.5);
    }
    for (let i = 0; i < w / 5; i++) {
      const x = 2 + Math.floor(r() * (w - 10));
      const y = ys[x] + 14 + Math.floor(r() * 60);
      if (r() < 0.3) b.rect(x + 1, y, 5, 5, C.ink2).rect(x, y + 1, 7, 3, C.ink2).rect(x + 1, y + 1, 5, 3, C.slabX).rect(x + 2, y + 1, 2, 1, C.slabD);
      else b.rect(x, y, 3 + Math.floor(r() * 3), 2, y - ys[x] < 30 ? C.dirtD : C.earth);
    }
    for (let x = 0; x < w; x++) {
      blanket(b, x, ys[x], x + x0, r);
      // na stromym zboczu kontur bylby dziurawy
      const step = x ? ys[x] - ys[x - 1] : 0;
      if (step > 1) b.rect(x - 1, ys[x - 1], 1, step, K);
      else if (step < -1) b.rect(x, ys[x], 1, -step, K);
    }
    // slady plozy i zmarszczki od wiatru
    for (let x = 20; x < w - 30; x += 24 + Math.floor(r() * 40)) {
      const n = 8 + Math.floor(r() * 12);
      for (let i = 0; i < n; i++) b.px(x + i, ys[x + i] + 4, C.snowB);
    }
    return { bmp: b, top };
  }

  /**
   * Sciana urwiska z polkami skalnymi i sniegiem na wystepach. side mowi,
   * z ktorej strony jest powietrze: "l" albo "r".
   */
  function cliff(w, h, seed, side) {
    const r = rand(seed * 71 + 2);
    const b = new Bmp(w, h);
    let y = 0;
    while (y < h) {
      const step = 11 + Math.floor(r() * 15);
      const end = Math.min(h, y + step);
      const deep = 0.5 + r() * 0.5; // jak daleko w glab siega ta warstwa skaly
      const put = (i, j, n, c) => b.rect(side === "l" ? i : w - i - n, j, n, 1, c);
      for (let j = y; j < end; j++) {
        for (let i = 0; i < w * deep; i++) {
          const x = side === "l" ? i : w - 1 - i;
          const dark = i / (w * deep) + BAYER[(j & 3) * 4 + (x & 3)] * 0.5;
          if (dark < 0.95) b.px(x, j, i === 0 ? K : i < 3 ? C.dirt : dark > 0.5 ? C.earth : C.dirtD);
        }
      }
      // szczelina miedzy warstwami, a na niej troche nawianego sniegu
      const n = 4 + Math.floor(r() * w * 0.45);
      put(0, end - 1, n + 3, K);
      if (r() < 0.75) { put(1, y, n, C.snow); put(1, y + 1, Math.max(2, n - 3), C.snowB); }
      if (step > 15) {
        const s = 5 + Math.floor(r() * 5);
        const at = 4 + Math.floor(r() * (w * deep * 0.5));
        for (let j = 0; j < s - 2; j++) put(at, y + 5 + j, s, j ? C.slabX : C.slabD);
        put(at, y + 3 + s, s, C.ink2);
      }
      y = end;
    }
    return b;
  }

  // ======================= DRZEWA ==========================================

  const BULBS = [C.red, C.yellow, C.cyan, C.pink, C.lime];

  /** Swierk w pietrach; bombki i lampki sa opcjonalne. */
  function spruce(h, { seed = 1, lights = false, star = false, white = 0.55, wide = 0.34 } = {}) {
    const r = rand(seed * 17 + 23);
    const half = Math.round(h * wide);
    const b = new Bmp(half * 2 + 3, h);
    const cx = half + 1;
    const top = star ? 6 : 1;
    b.rect(cx - 2, h - 7, 5, 7, C.hairD).rect(cx - 2, h - 7, 1, 7, C.hair);
    const tiers = Math.max(3, Math.round(h / 15));
    const step = (h - 5 - top) / (tiers + 0.45);
    b.lights = [];
    for (let i = tiers - 1; i >= 0; i--) {
      const y0 = Math.round(top + i * step);
      const y1 = Math.round(y0 + step * 1.45);
      const hw = half * (0.3 + (0.7 * (i + 1)) / tiers);
      for (let y = y0; y <= y1; y++) {
        const k = (y - y0) / (y1 - y0);
        const x = Math.max(0, Math.round(hw * Math.pow(k, 0.85) - ((y + i) % 3 === 0 ? 1 : 0)));
        b.rect(cx - x, y, x * 2 + 1, 1, C.greenD);
        b.rect(cx - x, y, Math.ceil(x * 0.55), 1, C.green).rect(cx + Math.ceil(x * 0.45), y, Math.floor(x * 0.55) + 1, 1, C.forest);
        // snieg na ramionach
        if (x > 1 && r() < white) b.rect(cx - x, y, 1 + Math.floor(r() * 3), 1, C.snow);
        if (x > 1 && r() < white) b.rect(cx + x - 1 - Math.floor(r() * 2), y, 2, 1, C.snowB);
      }
      // fredzle galezi
      const w1 = Math.round(hw);
      for (let x = -w1; x <= w1; x += 2) b.rect(cx + x, y1, 1, 1 + Math.floor(r() * 3), x < 0 ? C.greenD : C.forest);
      if (lights) {
        const n = Math.max(1, Math.floor(hw / 4));
        for (let q = 0; q <= n; q++) {
          const f = q / n - 0.5;
          const lx = Math.round(cx + f * hw * 1.5);
          const ly = Math.round(y1 - 3 - Math.cos(f * Math.PI) * 2 + (q % 2));
          b.rect(lx, ly, 2, 2, BULBS[(q + i * 2) % 5]);
          b.lights.push([lx, ly, BULBS[(q + i * 2) % 5]]);
        }
      }
    }
    b.outline(K);
    if (star) {
      b.blit(ascii(`
...0...
..0y0..
000y000
0yyyyy0
.0yyy0.
0yy0yy0
000.000`), cx - 3, 0);
    }
    return b;
  }

  /** Gole drzewo: rozwidla sie samo, a na kazdej galezi lezy snieg. */
  function bareTree(h, seed) {
    const r = rand(seed * 41 + 9);
    const w = Math.round(h * 0.9);
    const b = new Bmp(w, h);
    const tips = [];
    const limb = (x, y, a, len, t) => {
      const n = Math.round(len);
      let px = x;
      let py = y;
      for (let i = 0; i < n; i++) {
        a += (r() - 0.5) * 0.12;
        px += Math.cos(a);
        py += Math.sin(a);
        b.rect(Math.round(px - t / 2), Math.round(py), Math.max(1, Math.round(t)), Math.max(1, Math.round(t * 0.7)), C.hairD);
        if (t > 1.6) b.px(Math.round(px - t / 2), Math.round(py), C.hair);
        if (Math.abs(Math.cos(a)) > 0.45) tips.push([Math.round(px), Math.round(py - 1)]);
      }
      if (len < 8) return;
      const k = t > 3 ? 3 : 2;
      for (let i = 0; i < k; i++) limb(px, py, a * 0.92 - 0.08 * (Math.PI / 2) + (i - (k - 1) / 2) * (0.7 + r() * 0.4), len * (0.56 + r() * 0.16), Math.max(1, t * 0.6));
    };
    limb(w / 2, h, -Math.PI / 2, h * 0.34, Math.max(3, h / 18));
    b.outline(K);
    tips.forEach(([x, y]) => { if (r() < 0.75 && b.at(x, y + 1)) b.px(x, y, C.snow); });
    return b;
  }

  // ======================= LAMPKI ==========================================

  /** Girlanda z zarowek: przewod zwisa miedzy punktami, zarowki mrugaja w grze. */
  function garland(w, sag, gap = 9) {
    const b = new Bmp(w, sag + 6);
    b.lights = [];
    const at = (x) => Math.round(Math.sin((x / (w - 1)) * Math.PI) * sag);
    for (let x = 0; x < w; x++) b.px(x, at(x), K);
    for (let x = 5, i = 0; x < w - 3; x += gap, i++) {
      const y = at(x) + 1;
      b.rect(x - 1, y, 4, 5, K).rect(x, y + 1, 2, 3, BULBS[i % 5]);
      b.lights.push([x, y + 1, BULBS[i % 5]]);
    }
    return b;
  }

  /** Swiateczna gwiazda, jakie miasto wieszalo na latarniach; swieci razem z lampa. */
  function lampStar(lit) {
    return ascii(`
.......0.......
......0y0......
.....0yLy0.....
.0000yL.Ly0000.
0yyyLL...LLyyy0
.0yL.......Ly0.
..0yL.....Ly0..
..0yL.LL..Ly0..
.0yL.LyyL..Ly0.
.0yLLy00yLLLy0.
0yyy00..00yyyy0
.000......0000.`, lit ? null : { y: "Y", L: "O" });
  }

  // ======================= RYNEK ===========================================

  /** Zuk z karpiami: z boku otwarta lada, sprzedawce doklada gra. */
  function zuk() {
    const w = 108;
    const b = new Bmp(w, 62);
    for (let y = 2; y < 50; y++) {
      const l = y < 5 ? 5 - y : 0;
      const nose = y < 5 ? 17 + (5 - y) * 2 : y < 27 ? Math.round((27 - y) * 0.62) + 3 : y < 31 ? 31 - y - 1 : 0;
      b.rect(l + 1, y, w - 2 - l - nose, 1, y < 29 ? C.cream : C.teal);
    }
    // przetloczenia blachy
    b.rect(2, 5, 80, 1, C.white).rect(2, 28, 100, 1, C.sandD).rect(1, 30, 105, 1, C.cyan).rect(1, 46, 105, 4, C.tealD);
    for (let y = 34; y < 45; y += 4) b.rect(3, y, 66, 1, C.tealD);
    b.outline(K);
    // szoferka
    b.rect(72, 7, 1, 42, K);
    for (let y = 9; y < 26; y++) {
      const x1 = 100 - Math.round((26 - y) * 0.62);
      b.rect(86, y, x1 - 86, 1, C.glass);
      if (y < 24) b.px(88 + ((y * 3) % 7), y, C.white);
    }
    b.rect(75, 9, 9, 17, K).rect(76, 10, 7, 15, C.glass).line(77, 20, 81, 12, C.white).rect(75, 33, 5, 2, K).rect(76, 33, 3, 1, C.grayL);
    b.rect(84, 8, 1, 41, K);
    // okragly reflektor, kierunkowskaz i zderzak
    b.disc(99, 36, 5, K).disc(99, 36, 4, C.lampL).px(98, 34, C.white).rect(104, 31, 3, 3, C.orange);
    b.rect(84, 47, 24, 5, K).rect(85, 48, 22, 2, C.grayL).rect(86, 41, 9, 1, K).rect(86, 43, 9, 1, K);
    // lada
    b.rect(9, 8, 58, 25, K).rect(10, 9, 56, 23, C.hairD).rect(10, 9, 56, 4, C.ink2).dither(10, 13, 56, 4, C.ink2, 0.5);
    b.rect(5, 32, 66, 5, K).rect(6, 33, 64, 2, C.white).rect(6, 35, 64, 1, C.grayL);
    // waga i siatka
    b.rect(14, 23, 13, 9, K).rect(15, 24, 11, 7, C.white).disc(20, 27, 2, C.red).rect(13, 21, 15, 2, C.grayL).rect(13, 20, 15, 1, K);
    b.rect(54, 14, 9, 14, K).rect(55, 15, 7, 12, C.cyan).line(55, 15, 61, 26, C.white).line(61, 15, 55, 26, C.white);
    // podwozie
    [[20, 52], [86, 52]].forEach(([x, y]) => b.disc(x, y, 9, K).disc(x, y, 5, C.grayL).disc(x, y, 3, C.gray).disc(x, y, 1, C.grayD));
    b.rect(30, 50, 46, 4, K);
    return b;
  }

  /** Klapa nad lada z szyldem. */
  function zukSign() {
    const b = new Bmp(72, 14);
    for (let x = 0; x < 72; x++) b.rect(x, 1, 1, 9, Math.floor(x / 8) % 2 ? C.red : C.white).rect(x, 10, 1, [1, 2, 3, 3, 3, 3, 2, 1][x % 8], Math.floor(x / 8) % 2 ? C.redD : C.grayL);
    b.outline(K);
    b.box(15, 0, 42, 11, C.yellow, K);
    Font.stamp(b, "KARPIE", 24, 3, C.redD, "micro");
    return b;
  }

  /** Balia z woda; karpie skacza osobno. */
  function tub() {
    const b = new Bmp(50, 24);
    b.rect(2, 5, 46, 19, K).rect(3, 6, 44, 17, C.blue).rect(3, 6, 4, 17, C.cyan).rect(40, 6, 7, 17, C.blueD);
    b.rect(0, 2, 50, 7, K).rect(1, 3, 48, 5, C.cyan).rect(2, 3, 46, 1, C.white).rect(4, 4, 42, 3, C.glassD).rect(6, 4, 14, 1, C.glass).rect(28, 5, 12, 1, C.glass);
    b.rect(3, 14, 44, 2, C.blueD);
    Font.stamp(b, "KARP", 17, 17, C.white, "micro");
    return b;
  }

  /** Plotek z choinkami na sprzedaz. */
  function treeLot() {
    const b = new Bmp(104, 74);
    [[2, 58, 3], [30, 66, 5], [60, 52, 8], [78, 60, 9]].forEach(([x, h, seed]) => {
      const t = spruce(h, { seed, white: 0.3, wide: 0.26 });
      b.blit(t, x - 4, 74 - h);
    });
    for (let x = 0; x < 104; x += 8) b.rect(x, 56, 6, 18, K).rect(x + 1, 57, 4, 17, C.hair).rect(x + 1, 57, 1, 17, C.hairL);
    b.rect(0, 60, 104, 4, K).rect(1, 61, 102, 2, C.hairL);
    b.box(28, 48, 46, 13, C.greenD, K);
    Font.stamp(b, "CHOINKI", 34, 52, C.white, "micro");
    return b;
  }

  // ======================= BALWANY I FORTY =================================

  function snowman(kind) {
    const b = new Bmp(28, 38);
    const ball = (x, y, r) => {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (i * i + j * j > r * r + r * 0.6) continue;
        const k = (i + j) / r;
        b.px(x + i, y + j, k > 0.95 ? C.snowD : k > 0.35 ? C.snowB : C.snow);
      }
    };
    ball(13, 29, 8);
    ball(13, 17, 6);
    b.outline(K);
    // patyki, guziki, marchewka
    b.line(5, 20, 1, 15, C.hairD).line(1, 15, 0, 17, C.hairD).line(21, 20, 25, 14, C.hairD).line(25, 14, 27, 15, C.hairD);
    b.rect(12, 26, 2, 2, K).rect(12, 31, 2, 2, K);
    b.rect(10, 14, 2, 2, K).rect(15, 14, 2, 2, K);
    b.rect(13, 17, 7, 3, K).rect(13, 17, 5, 2, C.orange).px(18, 17, C.orange).px(13, 18, C.rust);
    b.px(9, 19, K).px(10, 20, K).px(11, 21, K).px(12, 21, K);
    if (kind === "garnek") {
      b.rect(8, 5, 11, 6, K).rect(9, 6, 9, 5, C.red).rect(9, 6, 2, 5, C.pink).rect(16, 6, 2, 5, C.redD).rect(5, 7, 3, 2, K).rect(19, 7, 3, 2, K).rect(6, 11, 15, 1, K);
    } else if (kind === "cylinder") {
      b.rect(8, 1, 11, 9, K).rect(9, 2, 9, 8, C.violetD).rect(9, 2, 2, 8, C.violet).rect(9, 7, 9, 2, C.pink).rect(5, 10, 17, 2, K);
    } else {
      b.rect(9, 3, 9, 8, K).rect(10, 4, 7, 7, C.teal).rect(10, 4, 2, 7, C.cyan).rect(8, 10, 11, 2, K).rect(9, 9, 9, 1, C.tealD);
    }
    // szalik
    const s = { garnek: [C.teal, C.tealD], cylinder: [C.red, C.redD], wiadro: [C.yellow, C.amber] }[kind];
    b.rect(8, 22, 11, 3, K).rect(8, 22, 11, 2, s[0]).rect(17, 23, 4, 7, K).rect(18, 24, 2, 5, s[0]).px(18, 28, s[1]).rect(12, 22, 1, 2, s[1]).rect(15, 22, 1, 2, s[1]);
    return b;
  }

  /** Mur ze sniegowych cegiel, zza ktorego leca sniezki. */
  function fort(w, h) {
    const b = new Bmp(w, h);
    for (let y = h - 1, row = 0; y > 0; y -= 6, row++) {
      const top = Math.max(0, y - 5);
      for (let x = row % 2 ? -5 : 0; x < w; x += 10) {
        const last = top <= 1;
        if (last && (Math.floor(x / 10) & 1)) continue;
        b.rect(x, top, 10, 6, K).rect(x + 1, top + 1, 9, 5, C.snow).rect(x + 1, top + 4, 9, 2, C.snowB).rect(x + 9, top + 1, 1, 5, C.snowD);
      }
    }
    b.rect(0, 6, 1, h, K).rect(w - 1, 6, 1, h, K);
    return b;
  }

  // ======================= STAW ============================================

  /** Kra: na wierzchu snieg, pod spodem lita bryla lodu. */
  function floe(w) {
    const b = new Bmp(w, 26);
    const r = rand(w * 7 + 3);
    for (let y = 0; y < 26; y++) {
      const cut = y < 6 ? (y === 0 ? 2 : 0) : Math.round(((y - 5) / 21) * (w * 0.32) + (r() * 2 - 1));
      if (w - cut * 2 < 4) break;
      b.rect(cut, y, w - cut * 2, 1, y < 4 ? C.snow : y < 6 ? C.snowB : y < 13 ? C.ice : C.snowD);
    }
    for (let i = 0; i < w / 9; i++) {
      const x = 5 + Math.floor(r() * (w - 14));
      if (b.at(x, 9) && b.at(x + 3, 6)) b.line(x, 10, x + 3, 7, C.white);
    }
    for (let x = 6; x < w - 6; x += 7 + Math.floor(r() * 9)) b.rect(x, 5, 3, 1 + Math.floor(r() * 2), C.snow);
    b.outline(K);
    return b;
  }

  /** Brzeg stawu: trzciny wystajace ze sniegu. */
  function reeds(n, seed) {
    const r = rand(seed * 29 + 4);
    const b = new Bmp(n * 6 + 8, 34);
    for (let i = 0; i < n; i++) {
      const x = 4 + i * 6 + Math.floor(r() * 3);
      const h = 16 + Math.floor(r() * 14);
      b.line(x, 34, x + Math.round(r() * 3 - 1), 34 - h, C.hair).rect(x - 1, 34 - h - 2, 3, 7, C.hairD).px(x, 34 - h - 3, C.hairL).rect(x - 1, 34 - h - 3, 3, 1, C.snow);
    }
    b.outline(K);
    return b;
  }

  /** Woda w glebi, za krami. */
  function deepWater(w, h) {
    const b = new Bmp(w, h, C.navy);
    b.rect(0, 0, w, 16, C.blueD).dither(0, 16, w, 14, C.blueD, 0.5);
    for (let y = 5; y < 30; y += 6) for (let x = (y * 13) % 31; x < w; x += 37) b.rect(x, y, 9, 1, C.blue);
    return b;
  }

  // ======================= CIEPLOWNIA ======================================

  /** Rura cieplownicza w otulinie; snieg na niej topnieje, wiec jej nie zasypujemy. */
  function pipe(w, seed = 1) {
    const r = rand(seed * 61 + 5);
    const b = new Bmp(w, 18);
    b.rect(0, 0, w, 18, K).rect(0, 1, w, 3, C.white).rect(0, 4, w, 6, C.grayL).rect(0, 10, w, 4, C.gray).rect(0, 14, w, 3, C.grayD);
    for (let x = 10; x < w; x += 26) b.rect(x, 0, 4, 18, K).rect(x + 1, 1, 2, 16, C.slab).rect(x + 1, 12, 2, 5, C.slabD);
    for (let x = 20; x < w - 16; x += 30 + Math.floor(r() * 50)) {
      // rozdarta otulina: wata i rdza
      const n = 8 + Math.floor(r() * 7);
      b.rect(x, 5, n, 8, K).rect(x + 1, 6, n - 2, 6, C.rust).rect(x + 1, 6, n - 2, 2, C.orange);
      for (let i = 0; i < n; i += 2) b.rect(x + i, 12 + (i % 4 ? 1 : 0), 2, 3, C.yellow).px(x + i, 5, C.sand);
    }
    return b;
  }

  /** Betonowa podpora pod rura. */
  function pillar(h) {
    const b = new Bmp(16, h);
    b.rect(3, 0, 10, h, K).rect(4, 0, 8, h, C.slabD).rect(4, 0, 2, h, C.slab).rect(10, 0, 2, h, C.slabX);
    b.rect(0, 0, 16, 5, K).rect(1, 1, 14, 3, C.slab).rect(0, h - 6, 16, 6, K).rect(1, h - 5, 14, 5, C.slabD);
    return b;
  }

  /** Kratka, z ktorej bucha para: na ziemi albo na dziurawej rurze. */
  function grate(onPipe) {
    const b = new Bmp(32, 7);
    b.rect(0, 1, 32, 6, K).rect(1, 2, 30, 4, onPipe ? C.rust : C.gray).rect(1, 2, 30, 1, onPipe ? C.orange : C.white);
    for (let x = 4; x < 28; x += 4) b.rect(x, 2, 2, 4, K);
    if (onPipe) for (let x = 0; x < 32; x += 5) b.rect(x, 0, 3, 2, C.yellow).px(x + 1, 0, C.sand);
    return b;
  }

  /** Zawor z czerwonym kolkiem obok kratki. */
  function valve() {
    const b = new Bmp(30, 22);
    b.rect(8, 8, 14, 14, K).rect(9, 9, 12, 13, C.grayL).rect(17, 9, 4, 13, C.gray).rect(9, 9, 2, 13, C.white);
    b.rect(5, 5, 20, 5, K).rect(6, 6, 18, 3, C.gray).rect(6, 6, 18, 1, C.white).rect(9, 5, 12, 2, C.ink2);
    b.disc(15, 16, 5, K).disc(15, 16, 4, C.red).disc(15, 16, 2, K).rect(14, 12, 2, 9, C.red).rect(11, 15, 9, 2, C.red).rect(14, 15, 2, 2, C.white);
    return b;
  }

  /** Budynek wezla cieplnego przy podnozu gorki. */
  function boilerHouse() {
    const w = 128;
    const h = 92;
    const b = new Bmp(w, h);
    b.rect(2, 18, w - 4, h - 18, K).rect(3, 19, w - 6, h - 19, C.brick);
    for (let y = 19; y < h; y += 4) {
      b.rect(3, y, w - 6, 1, C.brickD);
      for (let x = (y >> 2) % 2 ? 3 : 8; x < w - 4; x += 10) b.rect(x, y, 1, 4, C.brickD);
    }
    b.rect(3, 19, w - 6, 7, C.wallX).rect(0, 12, w, 7, K).rect(1, 13, w - 2, 5, C.slab).rect(1, 13, w - 2, 1, C.sand);
    // okna fabryczne: w srodku goraco
    [[14, 40], [46, 40]].forEach(([x, y]) => {
      b.rect(x, y, 24, 22, K).rect(x + 1, y + 1, 22, 20, C.orange).rect(x + 1, y + 1, 22, 7, C.lampL).dither(x + 1, y + 8, 22, 5, C.lampL, 0.5);
      for (let i = 6; i < 24; i += 6) b.rect(x + i, y, 1, 22, K);
      for (let i = 7; i < 22; i += 7) b.rect(x, y + i, 24, 1, K);
    });
    b.rect(82, 42, 28, 50, K).rect(83, 43, 26, 49, C.grayD).rect(83, 43, 2, 49, C.gray).rect(96, 43, 1, 49, K).rect(92, 66, 2, 5, C.yellow).rect(99, 66, 2, 5, C.yellow);
    b.box(76, 28, 42, 11, C.yellow, K);
    Font.stamp(b, "KOTŁOWNIA", 79, 31, C.ink, "micro");
    // kominek na dachu
    b.rect(20, 0, 14, 13, K).rect(21, 1, 12, 12, C.brick).rect(21, 1, 3, 12, C.wall).rect(18, 0, 18, 4, K).rect(19, 1, 16, 2, C.slabD);
    return b;
  }

  // ======================= RESZTA PODWORKA =================================

  /** Sztachetki: na stoku robia za przeszkode. */
  function picket(n = 3) {
    const b = new Bmp(n * 8 + 2, 22);
    for (let i = 0; i < n; i++) b.rect(1 + i * 8, 2, 7, 20, K).rect(2 + i * 8, 3, 5, 19, C.hair).rect(2 + i * 8, 3, 2, 19, C.hairL).px(1 + i * 8, 2, 0).px(7 + i * 8, 2, 0);
    b.rect(0, 7, b.w, 5, K).rect(1, 8, b.w - 2, 3, C.hair).rect(1, 8, b.w - 2, 1, C.hairL);
    return b;
  }

  /** Karmnik dla ptakow. */
  function feeder() {
    const b = new Bmp(26, 40);
    b.rect(11, 18, 4, 22, K).rect(12, 18, 2, 22, C.hair);
    b.rect(3, 14, 20, 5, K).rect(4, 15, 18, 3, C.hair).rect(4, 15, 18, 1, C.hairL).rect(5, 13, 6, 1, C.yellow).rect(14, 13, 5, 1, C.sand);
    b.rect(5, 6, 2, 8, K).rect(19, 6, 2, 8, K);
    for (let i = 0; i < 6; i++) b.rect(7 - i, 1 + i, 12 + i * 2, 1, i % 2 ? C.redD : C.red);
    return b.outline(K);
  }

  /** Drogowskaz przy sankach. */
  function sledSign() {
    const b = new Bmp(48, 34);
    b.rect(22, 18, 4, 16, K).rect(23, 18, 2, 16, C.hair);
    b.rect(0, 0, 40, 19, K).rect(1, 1, 38, 17, C.hairL).rect(1, 16, 38, 2, C.hair);
    for (let i = 0; i < 9; i++) b.rect(39 + i, 0 + i, 1, 19 - i * 2, K);
    for (let i = 0; i < 8; i++) b.rect(39 + i, 1 + i, 1, 17 - i * 2, C.hairL);
    Font.stamp(b, "SANKI", 8, 7, C.redD, "micro");
    return b;
  }

  /** Drobne sople pod parapetem - tylko ozdoba, te nie spadaja. */
  function fringe(w, seed) {
    const r = rand(seed * 83 + 1);
    const b = new Bmp(w, 10);
    for (let x = 1; x < w - 2; x += 3 + Math.floor(r() * 5)) {
      const h = 2 + Math.floor(r() * 6);
      b.rect(x, 0, 2, h, C.ice).px(x, 0, C.white).rect(x, h, 1, 2, C.snowD).px(x + 1, h - 1, C.snowD);
    }
    return b;
  }

  /** Mala choinka na parapecie. */
  function windowTree(seed) {
    const b = new Bmp(12, 14);
    b.lights = [];
    for (let y = 0; y < 11; y++) {
      const x = Math.floor(((y % 4) + 1 + Math.floor(y / 4) * 1.5));
      b.rect(6 - x, y + 1, x * 2, 1, C.greenD);
    }
    b.rect(5, 12, 2, 2, C.hairD).rect(5, 0, 2, 2, C.yellow);
    [[4, 4], [7, 6], [3, 8], [6, 9], [9, 10]].forEach(([x, y], i) => { const c = BULBS[(i + seed) % 5]; b.px(x, y, c); b.lights.push([x, y, c, 1]); });
    return b;
  }

  /** Blok na swieta: snieg na parapetach, w zapalonych oknach choinki. */
  function facade(wPx, hPx, opt = {}) {
    const b = Props.facade(wPx, hPx, opt);
    const r = rand((opt.seed || 1) * 47 + 3);
    const cols = Math.floor(wPx / 32);
    const pad = (wPx - cols * 32) >> 1;
    b.lights = [];
    for (let row = 0; row * 40 + Props.FLOOR_TOP + 34 <= hPx; row++) {
      for (let c = 0; c < cols; c++) {
        const x = pad + c * 32 + 6;
        const y = row * 40 + Props.FLOOR_TOP;
        const open = (opt.open || []).some(([ox, oy]) => ox === c && oy === row);
        if (!open && b.at(x + 6, y + 16) !== C.glassD && b.at(x + 3, y + 3) !== C.glassD && r() < 0.6) {
          const t = windowTree(c + row);
          b.blit(t, x + 3, y + 5);
          t.lights.forEach(([lx, ly, col]) => b.lights.push([x + 3 + lx, y + 5 + ly, col, 1]));
          b.rect(x + 9, y, 2, 19, C.white);
        }
        const sill = open ? y + 21 : y + 20;
        for (let i = -2; i < 22; i++) b.rect(x + i, sill - 1 - ((i + c) % 7 < 4 ? 1 : 0), 1, 2, C.snow);
        for (let i = 0; i < 20; i += 3 + Math.floor(r() * 7)) b.rect(x + i, sill + 3, 1, 1 + Math.floor(r() * 4), C.ice);
      }
    }
    return b;
  }

  /** Okno zapalone w finale: choinka z zarowkami, ktore mrugaja na zmiane. */
  function pane(seed, phase) {
    const b = new Bmp(22, 20);
    const tint = [C.lampL, C.amber, C.sand][seed % 3];
    b.rect(0, 0, 22, 20, K).rect(1, 1, 20, 19, C.white).rect(2, 2, 18, 17, tint).dither(2, 2, 18, 5, C.lampL, 0.5);
    const t = windowTree(seed);
    b.blit(t, 4, 5);
    t.lights.forEach(([x, y], i) => b.px(4 + x, 5 + y, (i + phase) % 2 ? C.white : BULBS[(i + seed) % 5]));
    b.rect(10, 1, 2, 19, C.white);
    return b;
  }

  /** Okno lazienki: karp juz w wannie i chlapie po kafelkach. */
  function bathroom(phase) {
    const b = new Bmp(22, 20);
    b.rect(0, 0, 22, 20, K).rect(1, 1, 20, 19, C.white).rect(2, 2, 18, 17, C.cyan);
    for (let i = 4; i < 20; i += 5) b.rect(i, 2, 1, 12, C.glass);
    for (let i = 5; i < 14; i += 4) b.rect(2, i, 18, 1, C.glass);
    const y = phase ? 4 : 7;
    b.rect(7, y + 1, 8, 4, C.tealD).rect(8, y, 6, 6, C.tealD).rect(4, y, 2, 2, C.tealD).rect(4, y + 4, 2, 2, C.tealD).rect(5, y + 2, 3, 2, C.tealD).px(13, y + 2, C.white);
    if (phase) [[3, 10], [6, 8], [16, 9], [18, 11]].forEach(([x, yy]) => b.px(x, yy, C.white));
    b.rect(2, 13, 18, 1, K).rect(2, 14, 18, 5, C.white).rect(2, 17, 18, 2, C.grayL);
    return b;
  }

  /** Stroma dziura w stoku: dno ginie w mroku. */
  function ravine(w, h) {
    const b = new Bmp(w, h, C.earth);
    const r = rand(w * 3 + h);
    for (let i = 0; i < (w * h) / 160; i++) b.rect(Math.floor(r() * w), Math.floor(r() * h * 0.6), 4 + Math.floor(r() * 5), 2, C.dirtD);
    b.rect(0, 0, w, 3, C.dirtD).dither(0, 3, w, 5, C.dirtD, 0.5).dither(0, 24, w, 14, K, 0.4).dither(0, 38, w, 12, K, 0.75).rect(0, 50, w, h, K);
    return b;
  }

  return {
    facade, pane, bathroom, ravine, grate, snow, ground, mound, drift, rim, hillside, cliff, spruce, bareTree, garland, lampStar, zuk, zukSign, tub, treeLot, snowman, fort, floe,
    reeds, deepWater, pipe, pillar, valve, boilerHouse, picket, feeder, sledSign, fringe, windowTree, BULBS,
  };
})();
