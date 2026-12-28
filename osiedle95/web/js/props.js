/*
 * Osiedle: kafelki i rekwizyty rysowane kodem do bitmap indeksowanych.
 * Kazda funkcja zwraca Bmp; ksztalty kolizji sa osobno, w level.js.
 */

const Props = (() => {
  const { Bmp, ascii, C } = Gfx;
  const K = C.ink;

  /** Powtarzalna losowosc - osiedle ma wygladac tak samo przy kazdym starcie. */
  function rand(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  // ======================= KAFELKI TERENU ==================================

  /** Pas gruntu w px: gora wg typu, pod spodem ziemia z dodatkami. */
  function ground(wTiles, depth, type, seed, edgeL, edgeR, plain = 2) {
    const w = wTiles * 16;
    const h = depth * 16;
    const b = new Bmp(w, h, C.dirt);
    const r = rand(seed * 7919 + 13);
    b.rect(0, 22, w, h, C.dirtD);
    b.dither(0, 16, w, 6, C.dirtD, 0.5);
    b.rect(0, 46, w, h, C.earth);
    b.dither(0, 38, w, 8, C.earth, 0.5);
    // kamyki i grudki
    for (let i = 0; i < wTiles * 3; i++) {
      const x = Math.floor(r() * w);
      const y = 10 + Math.floor(r() * (h - 12));
      const c = y < 22 ? C.dirtD : y < 44 ? C.earth : C.dirtD;
      b.rect(x, y, 2 + Math.floor(r() * 3), 2, c);
      if (r() < 0.3) b.rect(x + 1, y, 5, 5, C.ink2).rect(x, y + 1, 7, 3, C.ink2).rect(x + 1, y + 1, 5, 3, C.slabX).rect(x + 2, y + 1, 2, 1, C.slabD);
    }
    // osiedlowa archeologia (pierwsze `plain` kratek zostaje puste)
    for (let t = 2; t < wTiles - 2; t++) {
      const roll = r();
      const x = t * 16 + 2;
      const y = 26 + Math.floor(r() * 12);
      if (t < plain) continue;
      if (roll < 0.05) buriedTape(b, x, y);
      else if (roll < 0.1) buriedBone(b, x, y);
      else if (roll < 0.14) buriedBottle(b, x, y);
      else if (roll < 0.17) buriedBoot(b, x, y);
    }
    if (type === "trawa") {
      b.rect(0, 0, w, 1, K).rect(0, 1, w, 2, C.lime).rect(0, 3, w, 4, C.green).rect(0, 7, w, 2, C.greenD);
      for (let x = 0; x < w; x++) {
        const n = Math.floor(r() * 4);
        b.rect(x, 9, 1, n, C.greenD);
        if (r() < 0.2) b.px(x, 4 + Math.floor(r() * 3), C.greenD);
        if (r() < 0.12) b.px(x, 3, C.lime);
      }
    } else if (type === "asfalt") {
      b.rect(0, 0, w, 1, K).rect(0, 1, w, 1, C.lilac).rect(0, 2, w, 5, C.grayD).rect(0, 7, w, 1, C.violetD).rect(0, 8, w, 1, K);
      for (let i = 0; i < w / 5; i++) b.px(Math.floor(r() * w), 3 + Math.floor(r() * 4), r() < 0.5 ? C.gray : C.violetD);
      for (let x = 20; x < w - 20; x += 40 + Math.floor(r() * 30)) b.line(x, 2, x + 3, 6, C.violetD);
    } else if (type === "kostka") {
      b.rect(0, 0, w, 1, K).rect(0, 1, w, 1, C.sand).rect(0, 2, w, 5, C.brick).rect(0, 7, w, 1, C.brickD).rect(0, 8, w, 1, K);
      for (let x = 0; x < w; x += 8) b.rect(x, 2, 1, 5, C.brickD).rect(x + 1, 2, 3, 1, C.wall);
    } else {
      b.rect(0, 0, w, 1, K).rect(0, 1, w, 1, C.sand).rect(0, 2, w, 4, C.slab).rect(0, 6, w, 2, C.slabD).rect(0, 8, w, 1, K);
      for (let x = 0; x < w; x += 16) b.rect(x, 1, 1, 7, C.slabX).rect(x + 1, 2, 1, 3, C.sand);
      for (let i = 0; i < wTiles / 3; i++) {
        const x = Math.floor(r() * (w - 10));
        b.line(x, 2, x + 2, 4, C.slabX).line(x + 2, 4, x + 1, 6, C.slabX);
      }
    }
    if (edgeL) b.rect(0, 0, 1, h, K).rect(1, 9, 2, h, C.dirtD).rect(1, 9, 1, h, C.dirt);
    if (edgeR) b.rect(w - 1, 0, 1, h, K).rect(w - 3, 9, 2, h, C.earth);
    return b;
  }

  /** Sciana wykopu w glebi: ziemia ginie w cieniu, a w poprzek biegnie rura. */
  function pit(wTiles, depth) {
    const w = wTiles * 16;
    const h = depth * 16;
    const b = new Bmp(w, h, C.earth);
    b.rect(0, 0, w, 5, C.dirtD).dither(0, 5, w, 6, C.dirtD, 0.5).dither(0, 26, w, 10, K, 0.4).dither(0, 34, w, 8, K, 0.75).rect(0, 42, w, h, K);
    b.rect(0, 16, w, 9, K).rect(0, 17, w, 7, C.ink2).rect(0, 18, w, 2, C.violetD).rect(0, 18, w, 1, C.violet);
    for (let x = 10; x < w; x += 30) b.rect(x, 15, 4, 11, K).rect(x + 1, 16, 2, 9, C.violetD);
    return b;
  }

  function buriedTape(b, x, y) {
    b.box(x, y, 13, 9, C.violetD, C.ink2).rect(x + 2, y + 2, 9, 3, C.violet);
    b.px(x + 3, y + 3, C.ink2).px(x + 9, y + 3, C.ink2);
    b.line(x + 13, y + 7, x + 17, y + 10, C.ink2).line(x + 17, y + 10, x + 15, y + 13, C.ink2);
  }
  function buriedBone(b, x, y) {
    b.rect(x + 2, y + 2, 8, 2, C.slab).rect(x, y, 3, 3, C.slab).rect(x, y + 3, 3, 3, C.slab)
      .rect(x + 9, y, 3, 3, C.slab).rect(x + 9, y + 3, 3, 3, C.slab).px(x, y + 2, C.slabD).px(x + 11, y + 3, C.slabD);
  }
  function buriedBottle(b, x, y) {
    b.rect(x, y + 1, 9, 5, C.forest).rect(x + 9, y + 2, 4, 3, C.forest).rect(x + 13, y + 2, 1, 3, C.greenD).rect(x + 1, y + 2, 6, 1, C.greenD);
  }
  function buriedBoot(b, x, y) {
    b.rect(x, y, 5, 8, C.violetD).rect(x, y + 5, 11, 4, C.violetD).rect(x, y + 8, 11, 1, C.ink2).rect(x + 1, y + 1, 2, 1, C.violet);
  }

  // ======================= ROSLINY =========================================

  // Pokrzywa: zabkowane liscie parami, jadowicie jasne krawedzie.
  const NETTLE = [`
.......l........
......lnl.......
..l...nNn...l...
..ln..lNl..nl...
..lnnl.N.lnnl...
...lnNnNnNnl....
.....lnNnl......
l......N......l.
lnl...lNl...lnl.
lnnnl.nNn.lnnnl.
.lnnNnnNnnNnnl..
..llnnNNNnnll...
.....lnNnl......
.l.....N.....l..
.lnnl.lNl.lnnl..
..lnnNnNnNnnl...
...llnnNnnll....
.......N........
.......N........`, `
........l.......
.......lnl......
...l..nNn...l...
...ln.lNl..nl...
...lnnlN.lnnl...
....lnNNnNnl....
.....lnNnl......
.l.....N.....l..
.lnl..lNl..lnl..
.lnnnlnNnlnnnl..
.lnnNnnNnnNnnl..
..llnnNNNnnll...
.....lnNnl......
.l.....N.....l..
.lnnl.lNl.lnnl..
..lnnNnNnNnnl...
...llnnNnnll....
.......N........
.......N........`];
  const nettle = (phase) => {
    const b = new Bmp(18, 21);
    b.blit(ascii(NETTLE[phase]), 1, 1);
    b.px(4, 6, C.white).px(12, 11, C.white).px(6, 16, C.white);
    return b.outline(K);
  };

  function grassTuft(seed) {
    const r = rand(seed + 5);
    const b = new Bmp(12, 7);
    for (let i = 1; i < 11; i++) {
      const h = 1 + Math.floor(r() * 5);
      b.rect(i, 7 - h, 1, h, r() < 0.4 ? C.lime : C.green);
    }
    return b;
  }

  function flower(c) {
    const b = new Bmp(7, 9);
    b.rect(3, 4, 1, 5, C.greenD).px(2, 6, C.green).px(4, 7, C.green);
    b.rect(2, 1, 3, 3, c).rect(3, 0, 1, 5, c).rect(1, 2, 5, 1, c).px(3, 2, C.yellow);
    return b;
  }

  function bush(w, h, seed) {
    const r = rand(seed + 77);
    const b = new Bmp(w, h);
    const n = Math.ceil(w / 9);
    for (let i = 0; i <= n; i++) b.disc(5 + Math.round((i * (w - 11)) / n), h - 7 - Math.floor(r() * (h - 16)), 6, C.greenD);
    b.rect(3, h - 8, w - 6, 8, C.greenD);
    for (let i = 0; i < w * 1.3; i++) {
      const x = Math.floor(r() * w);
      const y = Math.floor(r() * h);
      if (b.at(x, y) && b.at(x, y - 2)) b.rect(x, y, 2, 1, y < h * 0.5 ? C.green : C.forest);
      if (b.at(x, y) && !b.at(x, y - 1)) b.px(x, y, C.lime);
    }
    return b.outline(K);
  }

  function poplar(h, seed) {
    const r = rand(seed + 31);
    const b = new Bmp(26, h);
    b.rect(12, h - 18, 3, 18, C.hairD).rect(12, h - 18, 1, 18, C.hair);
    for (let y = 2; y < h - 10; y++) {
      const t = y / (h - 10);
      const half = Math.round(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.82) * 11 + (r() * 2 - 1));
      if (half > 0) b.rect(13 - half, y, half * 2, 1, C.greenD);
    }
    for (let i = 0; i < h * 2.4; i++) {
      const x = Math.floor(r() * 26);
      const y = Math.floor(r() * (h - 14));
      if (b.at(x, y) === C.greenD) b.rect(x, y, 1, 3, x < 12 ? C.green : C.forest);
    }
    return b.outline(K);
  }

  // ======================= REKWIZYTY SOLIDNE ===============================

  const GARAGE_COLORS = {
    zielony: [C.teal, C.tealD],
    rdza: [C.orange, C.rust],
    niebieski: [C.blue, C.blueD],
    szary: [C.gray, C.grayD],
  };
  function garage(kolor, nr) {
    const [lit, dark] = GARAGE_COLORS[kolor];
    const b = new Bmp(48, 48);
    b.rect(0, 0, 48, 48, K);
    b.rect(1, 1, 46, 1, C.white).rect(1, 2, 46, 4, C.grayL).rect(1, 6, 46, 1, C.gray).rect(0, 7, 48, 1, K);
    b.rect(1, 8, 46, 40, dark);
    for (let x = 2; x < 46; x += 4) b.rect(x, 8, 2, 40, lit);
    // brama
    b.rect(6, 13, 36, 35, K).rect(7, 14, 34, 34, dark);
    for (let y = 15; y < 48; y += 5) b.rect(8, y, 32, 3, lit).rect(8, y + 3, 32, 1, K);
    b.rect(23, 14, 2, 34, K);
    b.rect(20, 32, 8, 5, K).rect(21, 33, 6, 3, C.yellow);
    const r = rand(nr * 97 + 3);
    for (let i = 0; i < 9; i++) {
      const x = 2 + Math.floor(r() * 42);
      const y = 10 + Math.floor(r() * 30);
      if (kolor !== "rdza") b.rect(x, y, 1 + Math.floor(r() * 3), 2, C.rust).px(x + 1, y + 2, C.hairD);
    }
    b.rect(9, 17, 11, 7, C.white);
    Font.stamp(b, String(nr), 11, 18, K, "micro");
    return b;
  }

  function maluch(lit, dark) {
    const b = new Bmp(52, 27);
    const art = `
...............0000000000000000000..................
.............00LLLLLLLLLLLLLLLLLLL00................
............0LLLLLLLLLLLLLLLLLLLLLLL0...............
...........0L000000000L0000000000LLL0...............
..........0L0zzzzzzzz0L0zzzzzzzzz0LLL0..............
.........0L0zzzzzzzzz0L0zzzzzzzzzz0LLL0.............
........0L0zzwzzzzzzz0L0zzwzzzzzzzz0LLL0............
.......0L0zzwzzzzzzzz0L0zwzzzzzzzzzz0LLL0...........
..00000LL0000000000000L0000000000000000LL000000000..
.0LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL0.
0LLLLLLLLLLLLLLLLLLLLL0LLLLLLLLLLLLLLLL0LLLLLLLLLLL0
0rLLLLLLLLLLLLLLLLLLLL0LLLLLLLLLLLLLLLL0LLLLLLLLLyy0
0rDLLLLLLLLLLLLLLLLLLL0LLLLLLLLLLL000LL0LLLLLLLLLyy0
0DDDDDDDDDDDDDDDDDDDDD0DDDDDDDDDDDDDDDD0DDDDDDDDDDD0
0DDDDD0000000DDDDDDDDD0DDDDDDDDDDDDDDDD0D0000000DDD0
0WWWW000000000DDDDDDDD0DDDDDDDDDDDDDDDD0000000000WW0
0gggg000gWg000DDDDDDDD0DDDDDDDDDDDDDDDD000gWg000ggg0
.0000000WgW000000000000000000000000000000WgW0000000.
.....000gWg000........................000gWg000.....
.....000000000........................000000000.....
......0000000..........................0000000......
........000..............................000........`;
    const rows = art.split("\n").filter((x) => x.trim());
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        const c = ch === "L" ? lit : ch === "D" ? dark : Gfx.CHAR[ch];
        b.px(x, y + 5, c);
      });
    });
    // bagaznik dachowy, bez niego nie ma wakacji
    b.rect(16, 3, 18, 1, C.gray).rect(17, 4, 1, 2, C.gray).rect(32, 4, 1, 2, C.gray).rect(15, 2, 20, 1, K);
    return b;
  }

  /** Krag betonowy - osiedlowa rura, stos po n sztuk. */
  function ring(n) {
    const h = n * 16;
    const b = new Bmp(36, h);
    for (let i = 0; i < n; i++) {
      const y = i * 16;
      b.rect(0, y, 36, 16, K);
      b.rect(1, y + 1, 34, 5, C.slab).rect(1, y + 1, 34, 1, C.sand).rect(1, y + 5, 34, 1, C.slabD);
      b.rect(2, y + 7, 32, 9, C.slab).rect(20, y + 7, 14, 9, C.slabD).rect(28, y + 7, 6, 9, C.slabX);
      b.rect(5, y + 7, 3, 9, C.sand).rect(0, y + 7, 2, 9, 0).rect(34, y + 7, 2, 9, 0).rect(1, y + 7, 1, 9, K).rect(34, y + 7, 1, 9, K);
      b.dither(16, y + 7, 4, 9, C.slabD, 0.5).dither(25, y + 7, 3, 9, C.slabX, 0.5);
    }
    return b;
  }

  /** Karton po bananach albo telewizorze. */
  function box(w, h, seed, label) {
    const r = rand(seed * 31 + 7);
    const b = new Bmp(w, h);
    b.box(0, 0, w, h, C.sandD, K);
    b.rect(1, 1, w - 2, 1, C.sand).rect(1, 2, 1, h - 3, C.sand).rect(w - 3, 2, 2, h - 3, C.hair).rect(1, h - 2, w - 2, 1, C.hair);
    b.rect((w >> 1) - 2, 1, 4, h >> 1, C.sand).rect((w >> 1) - 2, h >> 1, 4, 1, C.hair);
    if (label) {
      const tw = Font.width(label, "micro");
      Font.stamp(b, label, (w - tw) >> 1, h - 8, C.hairD, "micro");
    }
    for (let i = 0; i < 4; i++) b.px(3 + Math.floor(r() * (w - 6)), 3 + Math.floor(r() * (h - 6)), C.hair);
    return b;
  }

  /** Skrzynka po oranzadzie - do rozbicia glowa albo jojem. */
  const CRATE = `
0000000000000000
0ooooooooooooooO
0o00000000000oO0
0o0yyYyyYyyY0oO0
0o00000000000oO0
0ooooooooooooOO0
0oo0ooo0ooo0oOO0
0oo0ooo0ooo0oOO0
0ooooooooooooOO0
0ooo000000oooOO0
0oo0wwwwww0ooOO0
0oo0w0ww0w0ooOO0
0oo0wwwwww0ooOO0
0ooo000000oooOO0
0OOOOOOOOOOOOOO0
0000000000000000`;
  const crate = () => {
    const b = ascii(CRATE);
    b.px(15, 1, K);
    // kapselek na froncie
    b.rect(3, 9, 9, 5, C.orange).disc(7, 11, 3, C.white).disc(7, 11, 2, C.red).px(6, 10, C.white);
    return b;
  };

  function concreteFence(hTiles) {
    const h = hTiles * 16;
    const b = new Bmp(48, h);
    b.rect(0, 0, 48, h, K);
    for (let y = 0; y < h; y += 16) {
      b.rect(1, y + 1, 46, 15, C.slabD).rect(1, y + 1, 46, 1, C.slab).rect(1, y + 14, 46, 1, C.slabX);
      for (let x = 6; x < 44; x += 10) {
        b.box(x, y + 4, 8, 8, C.slab, C.slabX).line(x + 2, y + 6, x + 5, y + 9, C.slabD).line(x + 5, y + 6, x + 2, y + 9, C.slabD);
      }
    }
    b.rect(0, 0, 4, h, K).rect(1, 1, 2, h - 1, C.slab);
    return b;
  }

  function transformer() {
    const b = new Bmp(64, 80);
    b.rect(2, 10, 60, 70, K).rect(3, 11, 58, 69, C.brick);
    for (let y = 11; y < 80; y += 4) {
      b.rect(3, y, 58, 1, C.brickD);
      for (let x = (y >> 2) % 2 ? 3 : 8; x < 60; x += 10) b.rect(x, y, 1, 4, C.brickD);
    }
    b.rect(3, 11, 58, 6, C.wallX).rect(0, 4, 64, 7, K).rect(1, 5, 62, 5, C.gray).rect(1, 5, 62, 1, C.grayL);
    b.rect(12, 36, 26, 44, K).rect(13, 37, 24, 43, C.grayD).rect(13, 37, 1, 43, C.gray).rect(25, 37, 1, 43, K);
    for (let y = 40; y < 50; y += 3) b.rect(15, y, 8, 1, K).rect(28, y, 8, 1, K);
    // tabliczka
    b.box(42, 40, 17, 21, C.yellow, K);
    b.rect(48, 43, 5, 4, K).rect(47, 44, 7, 2, K).px(49, 45, C.yellow).px(51, 45, C.yellow).rect(49, 47, 3, 1, K);
    b.line(47, 50, 53, 54, K).line(53, 50, 47, 54, K);
    b.rect(44, 57, 13, 1, K);
    Font.stamp(b, "MZK", 45, 24, C.sand, "micro");
    return b;
  }

  // ======================= SPREZYNY, STRAGANY, POJAZDY =====================

  const TIRE_COLORS = [C.pink, C.yellow, C.teal];
  /** Opona wkopana w ziemie; squash 0 = spoczynek, 1 = dobita, -1 = wystrzelona. */
  function tire(squash, color) {
    const c = TIRE_COLORS[color % 3];
    const b = new Bmp(32, 22);
    const top = squash === 1 ? 14 : squash === -1 ? 4 : 9;
    for (let y = top; y < 22; y++) {
      const t = (y - top) / (22 - top);
      const half = Math.round(15 * Math.sqrt(1 - (1 - t) * (1 - t)) + 0.4);
      b.rect(16 - half, y, half * 2, 1, c);
      const inner = Math.round(half - 6);
      if (y > top + 5 && inner > 0) b.rect(16 - inner, y, inner * 2, 1, K);
    }
    for (let x = 1; x < 31; x += 3) for (let y = top; y < 22; y++) if (b.at(x, y) === c && b.at(x, y - 2) !== c) b.px(x, y, C.white);
    b.outline(K);
    return b;
  }

  /** Stragan "szczeka": daszek w paski sprezynuje. */
  function awning(w, c1, c2, sag) {
    const b = new Bmp(w, 20);
    const dip = (x) => (sag ? Math.round(sag * Math.sin((x / w) * Math.PI)) : 0);
    for (let x = 0; x < w; x++) {
      const stripe = Math.floor(x / 8) % 2 ? c1 : c2;
      const d = dip(x);
      b.rect(x, d, 1, 1, K).rect(x, d + 1, 1, 8, stripe);
      b.px(x, d + 1, stripe === c2 ? C.white : C.sand);
      const scal = [2, 4, 5, 5, 5, 5, 4, 2][x % 8];
      b.rect(x, d + 9, 1, scal, stripe === c1 ? c1 : C.grayL).px(x, d + 9 + scal, K);
      if (x % 8 === 7) b.rect(x, d + 9, 1, scal, K);
    }
    b.rect(0, 0, 1, 11, K).rect(w - 1, 0, 1, 11, K);
    return b;
  }

  const GOODS = {
    kasety(b, x, y, w) {
      const cols = [C.red, C.yellow, C.teal, C.blue, C.pink, C.white, C.orange];
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i * 7 < w - 6; i++) {
          const c = cols[(i * 3 + row * 2) % cols.length];
          b.box(x + i * 7, y + row * 6, 7, 6, c, K).px(x + i * 7 + 2, y + row * 6 + 3, K).px(x + i * 7 + 4, y + row * 6 + 3, K);
        }
      }
    },
    owoce(b, x, y, w) {
      [[C.red, C.redD], [C.orange, C.rust], [C.lime, C.green]].forEach(([c, d], k) => {
        const cw = Math.floor(w / 3) - 1;
        const cx = x + k * (cw + 1);
        b.box(cx, y + 8, cw, 9, C.hair, K).rect(cx + 1, y + 11, cw - 2, 1, C.hairD);
        for (let i = 0; i < cw - 3; i += 4) b.disc(cx + 3 + i, y + 6, 2, c).px(cx + 2 + i, y + 5, C.white).disc(cx + 5 + i, y + 3, 1, d);
      });
    },
    buty(b, x, y, w) {
      const cols = [C.white, C.pink, C.teal, C.yellow];
      for (let i = 0; i * 14 < w - 12; i++) {
        const sx = x + i * 14 + 1;
        const c = cols[i % 4];
        b.box(sx, y + 9, 13, 8, C.wallD, K);
        b.rect(sx + 1, y + 3, 5, 5, c).rect(sx + 1, y + 5, 10, 3, c).rect(sx + 1, y + 7, 11, 1, C.red).px(sx + 5, y + 5, K).px(sx + 7, y + 5, K);
      }
    },
  };

  function stall(w, goods, c1, title) {
    const h = 48;
    const b = new Bmp(w, h);
    b.rect(3, 0, 3, h, K).rect(4, 0, 1, h, C.gray).rect(w - 6, 0, 3, h, K).rect(w - 5, 0, 1, h, C.gray);
    b.rect(6, 6, w - 12, 20, C.violetD).dither(6, 6, w - 12, 6, C.ink2, 0.6);
    if (title) {
      const tw = Font.width(title, "micro") + 6;
      b.box((w - tw) >> 1, 13, tw, 9, C.yellow, K);
      Font.stamp(b, title, ((w - tw) >> 1) + 3, 15, C.redD, "micro");
    }
    GOODS[goods](b, 7, h - 25, w - 14);
    b.rect(2, h - 9, w - 4, 9, K).rect(3, h - 8, w - 6, 8, c1).rect(3, h - 8, w - 6, 1, C.white);
    for (let x = 6; x < w - 4; x += 6) b.rect(x, h - 7, 1, 7, K);
    return b;
  }

  function kiosk() {
    const b = new Bmp(64, 56);
    b.rect(0, 0, 64, 9, K).rect(1, 1, 62, 7, C.teal).rect(1, 1, 62, 1, C.cyan).rect(1, 7, 62, 1, C.tealD);
    Font.stamp(b, "KIOSK", 21, 2, C.white, "micro", K);
    b.rect(2, 9, 60, 47, K).rect(3, 9, 58, 46, C.sand).rect(55, 9, 6, 46, C.sandD);
    b.rect(5, 12, 54, 25, K).rect(6, 13, 52, 23, C.glassD);
    const cols = [C.red, C.yellow, C.pink, C.white, C.lime, C.orange, C.blue, C.cyan];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 8; i++) {
        if (row === 1 && i > 2 && i < 5) continue;
        const c = cols[(i * 5 + row * 3) % cols.length];
        b.box(7 + i * 6, 13 + row * 8, 6, 8, c, K).rect(9 + i * 6, 15 + row * 8, 2, 2, C.skin);
      }
    }
    b.rect(26, 21, 11, 8, K).rect(27, 22, 9, 6, C.lampL).disc(31, 25, 2, C.skin).rect(29, 22, 5, 2, C.grayL);
    b.rect(5, 38, 54, 3, K).rect(6, 38, 52, 2, C.white);
    b.box(8, 44, 20, 9, C.teal, K);
    Font.stamp(b, "LODY", 11, 46, C.white, "micro");
    b.box(33, 43, 18, 11, C.pink, K).rect(35, 45, 5, 5, C.white).rect(42, 45, 7, 1, C.white).rect(42, 48, 6, 1, C.white);
    return b;
  }

  function phoneBooth(lit) {
    const b = new Bmp(24, 48);
    b.rect(1, 0, 22, 9, K).rect(2, 1, 20, 7, lit ? C.yellow : C.blue).rect(2, 1, 20, 1, lit ? C.white : C.cyan);
    Font.stamp(b, "TEL", 7, 2, lit ? K : C.white, "micro");
    b.rect(2, 9, 2, 39, K).rect(20, 9, 2, 39, K).rect(3, 9, 1, 39, C.blue).rect(20, 9, 1, 39, C.blueD);
    b.rect(4, 9, 16, 37, lit ? C.lampL : C.glassD).dither(4, 9, 16, 37, lit ? C.sand : C.violetD, 0.35);
    b.box(7, 16, 10, 13, C.gray, K).rect(8, 17, 8, 1, C.white).rect(8, 19, 3, 7, K).rect(12, 20, 3, 5, K);
    [[12, 20], [14, 20], [12, 22], [14, 22], [12, 24], [14, 24]].forEach(([x, y]) => b.px(x, y, C.white));
    b.line(9, 26, 11, 32, K).line(11, 32, 14, 29, K);
    b.rect(2, 45, 20, 3, K).rect(3, 46, 18, 1, C.blueD);
    return b;
  }

  /** Dostawczak z plandeka - miekkie ladowanie po skoku z dachu. */
  function van(sag) {
    const b = new Bmp(84, 56);
    // plandeka
    for (let x = 0; x < 54; x++) {
      const d = 3 + (sag ? Math.round(sag * Math.sin((x / 53) * Math.PI)) : 0) + (x < 2 || x > 51 ? 2 : 0);
      b.rect(x, d, 1, 42 - d, C.greenD).px(x, d, K).px(x, d + 1, C.lime).px(x, d + 2, C.green);
      if (x % 13 === 6) b.rect(x, d + 3, 1, 34, C.forest).rect(x + 1, d + 3, 1, 34, C.green);
    }
    b.rect(0, 5, 1, 37, K).rect(53, 5, 1, 37, K);
    b.rect(8, 17, 38, 13, C.white).rect(8, 17, 38, 1, C.grayL);
    Font.stamp(b, "MEBLE", 14, 21, C.greenD, "micro");
    // szoferka
    b.rect(54, 12, 22, 34, K).rect(55, 13, 20, 32, C.cream).rect(76, 24, 7, 22, K).rect(75, 25, 7, 20, C.cream);
    b.rect(58, 16, 17, 13, K).rect(59, 17, 15, 11, C.glass).line(61, 26, 67, 18, C.white).line(63, 26, 69, 18, C.white);
    b.rect(55, 38, 27, 7, C.sandD).rect(56, 32, 1, 12, K).rect(71, 32, 1, 12, K).rect(68, 33, 2, 1, K);
    b.box(77, 32, 5, 5, C.yellow, K);
    b.rect(0, 42, 83, 5, K).rect(1, 43, 81, 2, C.gray);
    [[14, 47], [66, 47]].forEach(([x, y]) => b.disc(x, y, 8, K).disc(x, y, 4, C.grayL).disc(x, y, 2, C.grayD));
    return b;
  }

  // ======================= RUCHOME PLATFORMY ===============================

  /** Plyta "wielka plyta" niesiona przez zuraw. */
  function craneSlab(w) {
    const b = new Bmp(w, 16);
    b.box(0, 2, w, 14, C.slab, K).rect(1, 3, w - 2, 1, C.sand).rect(1, 12, w - 2, 3, C.slabD);
    b.box((w >> 1) - 8, 6, 16, 6, C.violetD, C.slabX);
    [6, w - 8].forEach((x) => b.rect(x, 0, 3, 3, K).px(x + 1, 1, C.yellow));
    return b;
  }

  /** Kosz malarski do ocieplania blokow. */
  function gondola() {
    const b = new Bmp(48, 20);
    b.rect(0, 0, 48, 4, K).rect(1, 1, 46, 1, C.yellow).rect(1, 2, 46, 1, C.amber);
    for (let x = 0; x < 48; x += 15) b.rect(x, 0, 3, 18, K).rect(x + 1, 3, 1, 14, C.yellow);
    b.rect(3, 9, 42, 1, K);
    b.rect(0, 14, 48, 6, K).rect(1, 15, 46, 3, C.amber).rect(1, 15, 46, 1, C.yellow);
    b.box(20, 7, 8, 8, C.white, K).rect(21, 8, 6, 2, C.pink).px(22, 10, C.pink).px(22, 11, C.pink);
    return b;
  }

  /** Balkon: gorna porecz to polka, na ktorej sie staje. */
  function balcony(w, color, extra) {
    const pairs = { zolty: [C.yellow, C.amber], morski: [C.teal, C.tealD], roz: [C.pink, C.magenta], bialy: [C.white, C.grayL] };
    const [lit, dark] = pairs[color];
    const b = new Bmp(w, 24);
    b.rect(0, 0, w, 4, K).rect(1, 1, w - 2, 2, C.sand).rect(1, 2, w - 2, 1, C.slab);
    b.rect(2, 4, w - 4, 15, K).rect(3, 4, w - 6, 14, dark);
    for (let x = 4; x < w - 4; x += 6) b.rect(x, 5, 4, 12, lit);
    b.rect(0, 18, w, 6, K).rect(1, 19, w - 2, 4, C.slabD).rect(1, 19, w - 2, 1, C.slab);
    if (extra === "kwiaty") {
      b.rect(5, 11, w - 10, 6, K).rect(6, 12, w - 12, 4, C.hair).rect(6, 12, w - 12, 1, C.hairL);
      for (let x = 6; x < w - 8; x += 5) {
        const up = (x * 7) % 3;
        b.rect(x - 1, 7 - (up >> 1), 5, 5 + (up >> 1), K).rect(x, 8 - (up >> 1), 3, 4 + (up >> 1), C.green).rect(x, 6 - (up >> 1), 3, 3, [C.red, C.pink, C.white][up]).px(x + 1, 7 - (up >> 1), C.yellow);
      }
    } else if (extra === "talerz") {
      b.blit(dish(), w - 20, 1);
    }
    return b;
  }

  function dish() {
    const b = new Bmp(18, 18);
    b.disc(9, 8, 7, K).disc(9, 8, 6, C.grayL).disc(8, 7, 4, C.white).line(9, 8, 14, 3, K).rect(13, 2, 3, 3, C.red);
    b.rect(8, 15, 3, 3, K);
    return b;
  }

  // ======================= DACH ============================================

  function roofEdge(w) {
    const b = new Bmp(w, 16);
    b.rect(0, 0, w, 16, K).rect(0, 1, w, 1, C.white).rect(0, 2, w, 3, C.grayL).rect(0, 5, w, 2, C.gray).rect(0, 7, w, 1, K);
    b.rect(0, 8, w, 7, C.slabX).rect(0, 8, w, 2, C.ink2);
    for (let x = 0; x < w; x += 24) b.rect(x, 1, 1, 6, C.grayD);
    return b;
  }

  function vent() {
    const b = new Bmp(32, 32);
    b.box(2, 6, 28, 26, C.brick, K);
    for (let y = 7; y < 31; y += 4) {
      b.rect(3, y + 3, 26, 1, C.brickD);
      for (let x = (y >> 2) % 2 ? 6 : 11; x < 29; x += 9) b.rect(x, y, 1, 3, C.brickD);
    }
    b.box(0, 0, 32, 7, C.slab, K).rect(1, 1, 30, 1, C.sand).rect(1, 5, 30, 1, C.slabD);
    b.box(9, 13, 14, 8, K, C.brickD).rect(10, 15, 12, 1, C.gray).rect(10, 18, 12, 1, C.gray);
    return b;
  }

  function liftHouse() {
    const b = new Bmp(80, 48);
    b.rect(2, 6, 76, 42, K).rect(3, 7, 74, 41, C.wall).rect(60, 7, 17, 41, C.wallD).rect(3, 7, 2, 41, C.wallL);
    b.rect(0, 0, 80, 7, K).rect(1, 1, 78, 1, C.white).rect(1, 2, 78, 3, C.grayL).rect(1, 5, 78, 1, C.gray);
    b.rect(12, 18, 20, 30, K).rect(13, 19, 18, 29, C.tealD).rect(13, 19, 2, 29, C.teal).rect(27, 32, 2, 4, C.yellow);
    b.rect(40, 16, 26, 12, K).rect(41, 17, 24, 10, C.ink2);
    for (let y = 18; y < 27; y += 3) b.rect(41, y, 24, 1, C.gray);
    Font.stamp(b, "TECHNO", 40, 34, C.magenta, "micro");
    Font.stamp(b, "\u2665", 66, 34, C.red, "micro");
    return b;
  }

  function antenna(kind) {
    const b = new Bmp(30, 46);
    b.rect(14, 4, 2, 42, C.gray).rect(15, 4, 1, 42, C.grayD);
    if (kind === 0) {
      b.rect(2, 8, 26, 1, C.grayL);
      for (let x = 3; x < 28; x += 4) b.rect(x, 5 + ((x >> 2) % 2), 1, 7, C.grayL);
      b.rect(6, 18, 18, 1, C.grayL);
      for (let x = 7; x < 24; x += 5) b.rect(x, 16, 1, 5, C.grayL);
    } else {
      b.line(14, 6, 4, 1, C.grayL).line(15, 6, 26, 1, C.grayL).line(14, 14, 6, 9, C.grayL).line(15, 14, 24, 9, C.grayL);
      b.line(14, 40, 4, 45, C.grayD).line(15, 40, 26, 45, C.grayD);
    }
    return b.outline(K);
  }

  function laundry(w, seed) {
    const r = rand(seed + 9);
    const b = new Bmp(w, 26);
    for (let x = 0; x < w; x++) b.px(x, 1 + Math.round(2 * Math.sin((x / w) * Math.PI)), K);
    const cols = [[C.white, C.grayL], [C.pink, C.magenta], [C.teal, C.tealD], [C.yellow, C.amber], [C.cyan, C.glass]];
    let x = 5;
    while (x < w - 14) {
      const [c, d] = cols[Math.floor(r() * cols.length)];
      const kind = Math.floor(r() * 3);
      if (kind === 0) {
        b.box(x, 3, 14, 13, c, K).rect(x + 10, 4, 3, 11, d).rect(x - 3, 3, 4, 5, K).rect(x - 2, 4, 3, 3, c).rect(x + 13, 3, 4, 5, K).rect(x + 13, 4, 3, 3, c);
        x += 20;
      } else if (kind === 1) {
        b.box(x, 3, 12, 6, c, K).box(x, 8, 5, 13, c, K).box(x + 7, 8, 5, 13, c, K).rect(x + 1, 7, 10, 2, c).rect(x + 9, 9, 2, 11, d);
        x += 16;
      } else {
        b.box(x, 3, 18, 18, c, K).rect(x + 14, 4, 3, 16, d);
        for (let y = 6; y < 20; y += 4) b.rect(x + 1, y, 16, 1, d);
        x += 22;
      }
    }
    return b;
  }

  // ======================= DEKORACJE PODWORKA ==============================

  function trzepak() {
    const b = new Bmp(68, 46);
    const bar = (x, y, w, h) => b.rect(x, y, w, h, K).rect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2), C.red);
    bar(3, 0, 4, 46);
    bar(61, 0, 4, 46);
    bar(3, 0, 62, 4);
    bar(3, 18, 62, 4);
    // dywan
    b.rect(16, 0, 34, 32, K).rect(17, 1, 32, 30, C.redD).rect(19, 3, 28, 26, C.amber).rect(20, 4, 26, 24, C.redD);
    for (let y = 8; y < 26; y += 8) for (let x = 25; x < 44; x += 8) b.disc(x, y, 2, C.sand).px(x, y, C.tealD);
    for (let x = 17; x < 49; x += 2) b.px(x, 32, C.sand).px(x, 33, C.sand);
    return b;
  }

  function sandbox() {
    const b = new Bmp(76, 22);
    b.disc(22, 11, 7, C.sand).disc(50, 12, 6, C.sand).rect(4, 10, 68, 7, C.sand).dither(4, 11, 68, 5, C.sandD, 0.3).outline(K);
    b.rect(0, 14, 76, 8, K).rect(1, 15, 74, 6, C.hair).rect(1, 15, 74, 1, C.hairL).rect(1, 20, 74, 1, C.hairD);
    b.rect(24, 15, 1, 6, C.hairD).rect(51, 15, 1, 6, C.hairD);
    b.rect(35, 6, 9, 8, K).rect(36, 7, 7, 6, C.red).rect(36, 7, 7, 1, C.pink).line(35, 6, 39, 2, C.yellow).line(43, 6, 39, 2, C.yellow);
    b.line(56, 12, 61, 4, C.teal).line(57, 12, 62, 4, C.teal).rect(53, 10, 5, 4, C.tealD);
    return b;
  }

  function rocketClimber() {
    const b = new Bmp(48, 92);
    const seg = (y0, y1, half0, half1, c) => {
      for (let k = -2; k <= 2; k++) b.line(24 + Math.round((half0 * k) / 2), y0, 24 + Math.round((half1 * k) / 2), y1, c);
    };
    seg(2, 22, 0, 12, C.red);
    seg(22, 66, 12, 14, C.yellow);
    seg(66, 91, 14, 21, C.blue);
    for (let y = 12; y < 88; y += 11) {
      const half = y < 22 ? Math.round((y - 2) * 0.6) : y < 66 ? 13 : 14 + Math.round((y - 66) * 0.28);
      b.rect(24 - half, y, half * 2 + 1, 2, y < 22 ? C.red : y < 66 ? C.teal : C.blue);
    }
    return b.outline(K);
  }

  function slide() {
    const b = new Bmp(72, 50);
    b.rect(6, 8, 3, 42, C.yellow).rect(16, 8, 3, 42, C.yellow);
    for (let y = 14; y < 48; y += 7) b.rect(6, y, 13, 2, C.amber);
    b.rect(5, 0, 2, 12, C.red).rect(18, 0, 2, 8, C.red).rect(5, 0, 15, 2, C.red).rect(5, 11, 16, 3, C.grayL);
    for (let i = 0; i < 46; i++) {
      const y = 11 + Math.round(Math.min(35, i * 0.86));
      b.rect(20 + i, y, 1, 3, C.white).px(20 + i, y + 3, C.gray).px(20 + i, y - 2, C.cyan);
    }
    b.rect(64, 45, 7, 3, C.white).rect(56, 40, 2, 10, C.gray);
    return b.outline(K);
  }

  function bench() {
    const b = new Bmp(40, 20);
    b.rect(3, 6, 3, 14, C.grayD).rect(34, 6, 3, 14, C.grayD);
    [[0, 1], [0, 5], [0, 11]].forEach(([x, y]) => b.rect(x, y, 40, 3, C.hair).rect(x, y, 40, 1, C.hairL));
    return b.outline(K);
  }

  function bin() {
    const b = new Bmp(16, 20);
    b.box(1, 3, 14, 16, C.greenD, K).rect(2, 4, 3, 14, C.green).rect(12, 4, 2, 14, C.forest);
    b.box(0, 0, 16, 4, C.green, K);
    b.rect(5, 8, 6, 5, C.white).rect(7, 9, 2, 3, C.greenD);
    return b;
  }

  function lamp(lit) {
    const b = new Bmp(26, 92);
    b.rect(5, 8, 3, 84, C.grayD).rect(5, 8, 1, 84, C.gray).rect(3, 86, 7, 6, C.grayD);
    b.line(6, 8, 12, 3, C.grayD).line(6, 9, 12, 4, C.grayD).rect(12, 2, 12, 4, C.grayD).rect(12, 2, 12, 1, C.gray);
    b.rect(13, 6, 10, 2, lit ? C.lampL : C.violet);
    return b.outline(K);
  }

  function sign(lines, bg, fg, pole) {
    const w = Math.max(...lines.map((l) => Font.width(l, "micro"))) + 8;
    const hBoard = lines.length * 9 + 4;
    const b = new Bmp(w, hBoard + (pole ? 20 : 0));
    if (pole) b.rect((w >> 1) - 1, hBoard - 1, 3, 21, K).rect(w >> 1, hBoard, 1, 20, C.gray);
    b.box(0, 0, w, hBoard, bg, K);
    lines.forEach((l, i) => Font.stamp(b, l, (w - Font.width(l, "micro")) >> 1, 5 + i * 9, fg, "micro"));
    return b;
  }

  function barrier(lit) {
    const b = new Bmp(30, 26);
    b.rect(4, 6, 3, 20, K).rect(23, 6, 3, 20, K).rect(5, 7, 1, 19, C.gray).rect(24, 7, 1, 19, C.gray);
    [8, 16].forEach((y) => {
      b.rect(0, y, 30, 7, K).rect(1, y + 1, 28, 5, C.white);
      for (let x = -4; x < 30; x += 10) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
        const px = x + i + (4 - j);
        if (px > 0 && px < 29) b.px(px, y + 1 + j, C.red);
      }
    });
    b.rect(12, 1, 7, 7, K).rect(13, 2, 5, 5, lit ? C.yellow : C.rust).px(14, 3, lit ? C.white : C.orange);
    return b;
  }

  function pavilion() {
    const w = 160;
    const h = 72;
    const b = new Bmp(w, h);
    b.rect(3, 12, w - 6, h - 12, K).rect(4, 13, w - 8, h - 13, C.wall).rect(4, 13, w - 8, 3, C.wallX);
    // wypozyczalnia
    b.box(8, 17, 68, 11, C.purpleD, K);
    Font.stamp(b, "VIDEO", 14, 20, C.yellow, "micro");
    Font.stamp(b, "KASETY", 42, 20, C.pink, "micro");
    b.rect(8, 30, 44, 34, K).rect(9, 31, 42, 32, C.glassD);
    const cols = [C.red, C.yellow, C.teal, C.pink, C.white, C.orange, C.blue];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) b.box(10 + i * 7, 32 + row * 10, 6, 9, cols[(i * 2 + row * 3) % 7], K).rect(11 + i * 7, 34 + row * 10, 4, 2, K);
    b.line(12, 60, 40, 33, C.glass).line(13, 60, 41, 33, C.glass);
    b.rect(56, 30, 20, 42, K).rect(57, 31, 18, 41, C.redD).rect(59, 33, 14, 20, C.glass).line(61, 50, 70, 35, C.white).rect(71, 55, 2, 4, C.yellow);
    // spozywczy
    b.box(84, 17, 68, 11, C.white, K);
    Font.stamp(b, "SPO\u017bYWCZY", 101, 20, C.red, "micro");
    b.rect(84, 30, 20, 42, K).rect(85, 31, 18, 41, C.greenD).rect(87, 33, 14, 20, C.glass).line(89, 50, 98, 35, C.white).rect(87, 55, 2, 4, C.yellow);
    b.rect(108, 30, 44, 34, K).rect(109, 31, 42, 32, C.lampL);
    for (let i = 0; i < 6; i++) b.rect(111 + i * 7, 44, 4, 8, [C.white, C.orange, C.greenD][i % 3]).rect(112 + i * 7, 41, 2, 3, C.grayD);
    b.rect(109, 52, 42, 2, C.hair);
    for (let i = 0; i < 5; i++) b.disc(114 + i * 8, 59, 2, i % 2 ? C.red : C.lime);
    b.box(118, 32, 26, 9, C.red, K);
    Font.stamp(b, "LODY", 124, 34, C.white, "micro");
    // cokol i dach
    b.rect(4, h - 8, 50, 8, C.wallX).rect(106, h - 8, w - 110, 8, C.wallX);
    b.rect(0, 0, w, 13, K).rect(1, 1, w - 2, 1, C.white).rect(1, 2, w - 2, 4, C.grayL).rect(1, 6, w - 2, 2, C.gray).rect(1, 8, w - 2, 4, C.slabX);
    return b;
  }

  /**
   * Blok z wielkiej plyty na planie gry. Okna wypelniaja siatke 32x40 px;
   * `open` to okna pan z doniczkami (rysowane puste, postac dokladamy w grze).
   */
  const FLOOR_TOP = 22;
  function facade(wPx, hPx, { seed = 1, accent = C.teal, open = [], lit = 0.35 } = {}) {
    const r = rand(seed * 101 + 11);
    const b = new Bmp(wPx, hPx, C.wallD);
    const cols = Math.floor(wPx / 32);
    const pad = (wPx - cols * 32) >> 1;
    // plyty: spoina i rozjasniona krawedz
    for (let y = FLOOR_TOP - 8; y < hPx; y += 40) b.rect(0, y, wPx, 1, C.wallX).rect(0, y + 1, wPx, 1, C.wall);
    for (let x = pad; x <= wPx; x += 64) b.rect(x, 0, 1, hPx, C.wallX).rect(x + 1, 0, 1, hPx, C.wall);
    // pasy koloru z ocieplenia
    for (let c = 0; c < cols; c++) {
      if (c % 5 !== 2) continue;
      const x = pad + c * 32;
      b.rect(x + 2, 0, 28, hPx, accent[1]);
      for (let y = FLOOR_TOP - 8; y < hPx; y += 40) b.rect(x + 2, y, 28, 2, C.wallX).rect(x + 2, y + 2, 28, 2, accent[0]);
    }
    // zacieki
    for (let i = 0; i < wPx / 12; i++) {
      const x = Math.floor(r() * wPx);
      const y = Math.floor((r() * hPx) / 40) * 40 + 2;
      b.dither(x, y, 2, 6 + Math.floor(r() * 18), C.wallX, 0.5);
    }
    for (let row = 0; row * 40 + FLOOR_TOP < hPx; row++) {
      for (let c = 0; c < cols; c++) {
        const x = pad + c * 32 + 6;
        const y = row * 40 + FLOOR_TOP;
        if (y + 34 > hPx) {
          b.rect(x + 1, hPx - 14, 16, 8, K).rect(x + 2, hPx - 13, 14, 6, C.ink2);
          for (let i = 0; i < 14; i += 3) b.px(x + 2 + i, hPx - 12, C.gray).rect(x + 2 + i, hPx - 13, 1, 6, C.grayD);
          continue;
        }
        if (open.some(([ox, oy]) => ox === c && oy === row)) openWindow(b, x - 2, y - 2);
        else windowPane(b, x, y, r, lit);
      }
    }
    return b;
  }

  function windowPane(b, x, y, r, lit) {
    const on = r() < lit;
    const kind = Math.floor(r() * 5);
    b.rect(x - 1, y - 1, 22, 21, K).rect(x, y, 20, 19, C.white).rect(x + 1, y + 1, 18, 17, on ? C.lampL : C.glassD);
    if (on) {
      if (kind === 0) b.rect(x + 1, y + 1, 5, 17, C.pink).rect(x + 14, y + 1, 5, 17, C.pink).rect(x + 5, y + 1, 1, 17, C.magenta).rect(x + 14, y + 1, 1, 17, C.magenta);
      else if (kind === 1) b.rect(x + 1, y + 1, 18, 6, C.cream).rect(x + 1, y + 7, 18, 1, C.amber);
      else if (kind === 2) b.rect(x + 4, y + 11, 6, 7, C.greenD).rect(x + 5, y + 8, 1, 4, C.greenD).rect(x + 8, y + 7, 1, 5, C.greenD);
      else if (kind === 3) b.rect(x + 1, y + 1, 18, 17, C.sand).rect(x + 9, y + 1, 2, 5, C.hair).rect(x + 6, y + 6, 8, 3, C.orange);
      else b.rect(x + 1, y + 1, 4, 17, C.white).rect(x + 15, y + 1, 4, 17, C.white);
    } else {
      b.line(x + 3, y + 14, x + 13, y + 3, C.glass).line(x + 4, y + 14, x + 14, y + 3, C.glass);
      if (kind === 0) b.rect(x + 1, y + 1, 5, 17, C.lilac).rect(x + 14, y + 1, 5, 17, C.lilac);
      else if (kind === 1) b.rect(x + 1, y + 1, 18, 7, C.lilac).rect(x + 1, y + 8, 18, 1, C.violet);
      else if (kind === 2) {
        // kot na parapecie
        b.rect(x + 11, y + 11, 6, 7, K).rect(x + 12, y + 8, 5, 4, K).px(x + 12, y + 7, K).px(x + 16, y + 7, K).px(x + 13, y + 9, C.yellow).px(x + 15, y + 9, C.yellow).rect(x + 9, y + 16, 3, 1, K);
      }
    }
    b.rect(x + 9, y, 2, 19, C.white).rect(x + 11, y + 1, 1, 17, C.gray);
    b.rect(x - 2, y + 20, 24, 3, K).rect(x - 1, y + 20, 22, 1, C.grayL);
  }

  /** Okno, za ktorym leci dobranocka: 0 i 1 to migotanie, 2 to zwykla lampa. */
  function tvPane(phase) {
    const b = new Bmp(22, 21);
    if (phase === 2) return b.rect(0, 0, 22, 21, K).rect(1, 1, 20, 19, C.white).rect(2, 2, 18, 17, C.lampL).rect(10, 1, 2, 19, C.white).rect(12, 2, 1, 17, C.gray);
    b.rect(0, 0, 22, 21, K).rect(1, 1, 20, 19, C.white).rect(2, 2, 18, 17, phase ? C.cyan : C.glass);
    b.rect(2, 2, 18, 4, phase ? C.glass : C.glassD).dither(2, 6, 18, 3, phase ? C.glass : C.glassD, 0.5);
    b.rect(5, 13, 6, 6, K).rect(6, 14, 4, 3, phase ? C.white : C.cyan);
    b.rect(10, 1, 2, 19, C.white).rect(12, 2, 1, 17, C.gray);
    return b;
  }

  function openWindow(b, x, y) {
    b.rect(x - 1, y - 1, 26, 25, K).rect(x, y, 24, 23, C.white).rect(x + 2, y + 2, 20, 21, C.hairD);
    b.rect(x + 2, y + 2, 20, 9, C.rust).rect(x + 10, y + 2, 4, 3, C.lampL);
    b.rect(x + 2, y + 2, 3, 21, C.cream).rect(x + 19, y + 2, 3, 21, C.cream).rect(x + 4, y + 2, 1, 21, C.sandD).rect(x + 19, y + 2, 1, 21, C.sandD);
    b.rect(x - 3, y + 23, 30, 3, K).rect(x - 2, y + 23, 28, 1, C.grayL);
  }

  return {
    rand, FLOOR_TOP, ground, pit, nettle, grassTuft, flower, bush, poplar, garage, maluch, ring, box, crate, concreteFence, transformer,
    tire, awning, stall, kiosk, phoneBooth, van, craneSlab, gondola, balcony, dish, roofEdge, vent, liftHouse, antenna,
    laundry, trzepak, sandbox, rocketClimber, slide, bench, bin, lamp, sign, barrier, pavilion, facade, tvPane,
  };
})();
