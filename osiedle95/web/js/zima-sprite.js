/*
 * Zimowa obsada: Kuba w kurtce i czapce z pomponem, karp w woreczku, dres
 * w ortalionie, chlopaki od sniezek, gawrony i reszta. Postacie skladaja sie
 * z tych samych czesci co w sprites.js, tylko przebranych.
 */

(() => {
  const { Bmp, ascii, C } = Gfx;
  const { sheet, only, add, addHero, addDres, heroFrame, dresFrame, HERO_FRAMES, PIGEON, HERO_FOOT } = Sprites;
  const K = C.ink;
  only("zima");

  // ======================= KUBA ============================================

  const TORSO = {
    side: `
.tttttt.
ytttttyy
yyyTtyyY
yyyytyyY
.YYYYYY.`,
    front: `
.tttttt.
yyttttyy
yyyTtyyY
yyyttyyY
.YYYYYY.`,
    back: `
.tttttt.
yttttttY
yyyyyyyY
yyyyyyyY
.YYYYYY.`,
  };

  const KUBA = {
    lift: 3,
    torso: TORSO,
    legsMap: { b: "p", B: "P", w: "H", W: "h", r: "h" },
    armMap: { m: "y", M: "Y", s: "r" },
    backMap: { m: "Y", M: "O", s: "R" },
    top: `
.....0000.....
....0wwwW0....
....0wwWW0....
..000WWWW000..
.0rrrrrrrrrR0.
0rrrwrrrwrrrR0
0rrwrwrwrwrrR0
0rwrrrwrrrwrR0
0rrrrrrrrrrRR0
0wWwWwWwWwWwW0
0WwWwWwWwWwWW0`,
    fall: `
...0000.......
..0wwwW0......
..0wwWW0......
...0WWW0000...
..00rrrrrrR0..
.0rrrrrrrrrR0.
0rrrwrrrwrrrR0
0rrwrwrwrwrrR0
0rwrrrwrrrwrR0
0wWwWwWwWwWwW0
0WwWwWwWwWwWW0
.0hsSssssssss0
.0hSss0sss0ss0
.00sss0sss0s0.
..0SmsssssmS0.
..00SssRRss0..
....000000....`,
    back: `
.....0000.....
....0wwwW0....
....0wwWW0....
..000WWWW000..
.0rrrrrrrrrR0.
0rrrwrrrwrrrR0
0rrwrwrwrwrrR0
0rwrrrwrrrwrR0
0rrrrrrrrrrRR0
0rrrrrrrrrrRR0
0wWwWwWwWwWwW0
0WwWwWwWwWwWW0
0HHHHHHHHHHhh0
.0HHHHHHHHhh0.
.00hhhhhhhhh0.
...0SssssS00..
....000000....`,
  };

  addHero("zima.", KUBA, {
    ...HERO_FRAMES,
    slizg1: { legs: "slide", arm: ["out", 2, -1], arm2: ["back", -7, -1], hx: -1, face: "happy" },
    slizg2: { legs: "slide", arm: ["out", 2, 0], arm2: ["back", -7, 0], hx: -1, hy: 1, face: "happy" },
    brr: { legs: "idle", torso: "front", face: "hurt" },
  });

  // ======================= SANKI ===========================================

  const SLED = `
...........................00...
..........................0HH0..
.0000000000000000000000000HH0...
0jjjjjjjjjjjjjjjjjjjjjjjjHH0....
0HHhHHHHHhHHHHHhHHHHHhHHHh0.....
.000g00000000g0000000g0000g0....
...0g0......0g0.....0g0..0g0....
...0g0......0g0.....0g0..0g0....
..0gWWWWWWWWWWWWWWWWWWWWWg0.....
...0000000000000000000000000....`;

  const SIT = `
..pppppp.......
.ppppppppp.....
.PPPPPpppppHH..
.......PPPpHHh.
...........hhh.`;

  /** Kolumny obrazka zjezdzaja o `slope` px na px - sprite kladzie sie na stoku. */
  function shear(src, slope, cx, out, dx, dy) {
    for (let x = 0; x < src.w; x++) {
      const off = Math.round((x + dx - cx) * slope);
      for (let y = 0; y < src.h; y++) if (src.at(x, y)) out.px(x + dx, y + dy + off, src.at(x, y));
    }
  }

  const SLOPES = { u2: -0.34, u1: -0.17, 0: 0, d1: 0.17, d2: 0.34, d3: 0.5 };

  function sledFrame(slope, face, up) {
    const f = new Bmp(40, 52);
    const foot = 42; // wiersz, ktory lezy na sniegu
    const cx = 19;
    const at = (x) => Math.round((x - cx) * slope);
    const sled = ascii(SLED);
    if (face) {
      const body = new Bmp(40, 52);
      const lift = up ? 1 : 0;
      const hip = foot - 8 - lift + at(15);
      body.blit(ascii(`
YYy...
.Yyyy.
...yrr`), 17, hip - 2);
      body.blit(ascii(TORSO.side), 11, hip - 4);
      body.outline(K);
      const legs = new Bmp(40, 52);
      shear(ascii(SIT), slope, cx, legs, 12, foot - 12 - lift);
      legs.outline(K);
      shear(sled, slope, cx, f, 3, foot - 9);
      f.blit(legs, 0, 0);
      f.blit(body, 0, 0);
      const head = heroFrame({ legs: "idle", torso: "front", face }, KUBA);
      // sama glowa z gotowej klatki: 17 wierszy od gory czapki
      for (let y = 0; y < 17; y++) for (let x = 0; x < 14; x++) if (head.at(6 + x, 8 + y)) f.px(8 + x - (slope > 0.3 ? 1 : 0), hip - 20 + y, head.at(6 + x, 8 + y));
      // sznurek od rak do dzioba sanek
      f.line(24, hip + 1, 31, foot - 7 + at(31), C.hairD);
    } else shear(sled, slope, cx, f, 3, foot - 9);
    return f;
  }
  Object.entries(SLOPES).forEach(([k, slope]) => {
    add("sanki." + k, sledFrame(slope, "happy"), 19, 43);
    add("sanki." + k + ".hop", sledFrame(slope, "effort", true), 19, 43);
    add("sanki." + k + ".au", sledFrame(slope, "hurt", true), 19, 43);
  });
  add("sanki", sledFrame(0, null), 19, 43);
  add("sanki.wbite", sledFrame(0.34, null), 19, 43);

  // ======================= KARP ============================================

  const KARP = {
    a: `
...0.0...
...0w0...
..0ccc0..
.0cwccc0.
0cwcccYz0
0cYYYYcz0
0cY0YYYz0
0ccYYccz0
.0zzzzz0.
..00000..`,
    b: `
...0.0...
...0w0...
..0ccc0..
.0cwcwc0.
0cwccccz0
0cYYYYYz0
0cY0YYcz0
0ccYYcYz0
.0zzzzz0.
..00000..`,
  };
  Object.keys(KARP).forEach((k) => add("karp." + k, ascii(KARP[k]), 4, 1));

  // ======================= DRES W ORTALIONIE ===============================

  const BEANIE = `
......000......
.....0www0.....
...000wW000....
..0tttttttt0...
.0ttTttTttTT0..
.0tTtTtTtTtT0..
0ttttttttttTT0.
0wWwWwWwWwWwW0.
.000000000000..`;
  addDres("dresZ.", { map: { b: "M", B: "R", y: "Y" }, hat: BEANIE, hatY: -2 });

  // ======================= LOBUZ OD SNIEZEK ================================

  const LOBUZ = {
    lift: 0,
    torso: {
      side: `
.nnnnnn.
nnnnnnnN
nnnNnnnN
nnnnnnnN
.NNNNNN.`,
      front: `
.nnnnnn.
nnnnnnnN
nnnwnnnN
nnnwnnnN
.NNNNNN.`,
    },
    legsMap: { b: "Z", B: "Q", w: "2", W: "2", r: "1" },
    armMap: { m: "n", M: "N", s: "o" },
    backMap: { m: "N", M: "F", s: "O" },
    faceMap: { H: "G", h: "G" },
    top: `
...00000000...
.00gggggggg00.
0gggggggggggg0
0ggGgggGgggGg0
0WgWgWgWgWgWg0
0gWgWgWgWgWgW0
0WgWgWgWgWgWg0
0GG00000000GG0`,
  };
  const ball = (b, x, y) => b.disc(x, y, 3, K).disc(x, y, 2, C.snow).px(x + 1, y + 1, C.snowB);
  add("lobuz.czeka1", heroFrame({ legs: "idle", torso: "front", face: "normal" }, LOBUZ), 13, HERO_FOOT + 1);
  add("lobuz.czeka2", heroFrame({ legs: "idle", torso: "front", face: "blink", hy: 1 }, LOBUZ), 13, HERO_FOOT + 1);
  add("lobuz.mierzy", ball(heroFrame({ legs: "skid", torso: "side", arm: ["up", -8, -6], arm2: ["fwd", 0, -1], hx: 1, face: "effort" }, LOBUZ), 6, 15), 13, HERO_FOOT + 1);
  add("lobuz.rzut", heroFrame({ legs: "run4", torso: "side", arm: ["out", 2, -1], arm2: ["back", -6, 0], hx: 2, face: "happy" }, LOBUZ), 13, HERO_FOOT + 1);
  {
    // siada w zaspie
    const f = new Bmp(28, 28);
    f.blit(ascii(SIT, { p: "Z", P: "Q", H: "2", h: "1" }), 9, 21);
    f.blit(ascii(LOBUZ.torso.side), 7, 18);
    f.outline(K);
    const h = heroFrame({ legs: "idle", torso: "front", face: "hurt" }, LOBUZ);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) if (h.at(6 + x, 11 + y)) f.px(4 + x, 5 + y, h.at(6 + x, 11 + y));
    add("lobuz.padl", f, 13, 26);
  }

  // ======================= PTAKI, KOT, LUDZIE ==============================

  // Gawron w czerwonym szaliku - inaczej zniknalby na nocnym niebie.
  const ROOK = { g: "3", G: "2", W: "4", w: "5", t: "r", p: "R", r: "w", Y: "W", m: "g" };
  add("gawron.a", ascii(PIGEON.fly1, ROOK), 9, 8);
  add("gawron.b", ascii(PIGEON.fly2, ROOK), 9, 8);
  add("gawron.hit", ascii(PIGEON.hit, ROOK), 9, 8);

  const KOT = {
    a: `
.00......00...
.0H0....0H0...
.0HH0000HH0...
.0HjHHHHjH0...
.0Hl0HHl0H0.00
.0HHHmmHHH00H0
..0HHwwHH00HH0
..0HwwwwHH0H0.
..0HwwwwHHhH0.
..0HHwwHHHHh0.
..0H0HH0HHH0..
..0000000000..`,
    b: `
.00......00...
.0H0....0H0...
.0HH0000HH0...
.0HjHHHHjH0...
.0H00HH00H0...
.0HHHmmHHH0.00
..0HHwwHH000H0
..0HwwwwHH0HH0
..0HwwwwHHhH0.
..0HHwwHHHHh0.
..0H0HH0HHH0..
..0000000000..`,
  };
  Object.keys(KOT).forEach((k) => add("kot." + k, ascii(KOT[k]), 7, 12));

  // Jamnik w sweterku od babci: paski na grzbiecie zamiast siersci.
  ["a", "b"].forEach((k) => {
    const src = sheet["jamnik." + k];
    const b = new Bmp(src.bmp.w, src.bmp.h);
    b.blit(src.bmp, 0, 0);
    for (let y = 0; y < b.h; y++) for (let x = 5; x < 13; x++) if ([C.hair, C.hairL, C.hairD].includes(b.at(x, y))) b.px(x, y, x % 4 < 2 ? C.red : C.white);
    add("jamnikZ." + k, b, src.ox, src.oy);
  });

  const SANTA_HEAD = `
...000000...
..0ssssss0..
.0sSssssss0.
.0ssssssss0.
.0ss0ss0ss0.
.0mssSSssm0.
.0wwwwwwwW0.
0wwwwRRwwwW0
0wwwwwwwwwW0
.0wwwwwwWW0.
..00wwWW00..`;
  const SANTA_HAT = `
.....000000....
...00rrrrrr00..
..0rrrrrrrrRR0.
.0rrrrrrrrRR0R0
.0rrrrrrrrR0ww0
0wwwwwwwwwww0W0
0wwwwwwwwwwWW0.
.000000000000..`;
  const SANTA = { map: { b: "r", B: "R", y: "Y", w: "w" }, hat: SANTA_HAT, hatY: -4, cap: true, head: SANTA_HEAD };
  add("mikolaj.a", dresFrame({ legs: "a", ...SANTA }), 13, 34);
  add("mikolaj.b", dresFrame({ legs: "a", bob: 1, ...SANTA }), 13, 34);

  const KARPIARZ = `
......00000000......
....00GGGGGGGG00....
...0GGGGGGGGGGGG0...
..0gWgWgWgWgWgWgG0..
..0WgWgWgWgWgWgWG0..
..0Gg0000000000GG0..
..0GssssssssssSGG0..
..0GsG0ssG0sssSG0...
...0ss0sss0sssS0....
...0mssSSSssmsS0....
....0hhhhhhhhS0.....
....0hh0000hhS0.....
.....0ssRRssS0......
...000SSssSS0000....
..0FFFwwwwwwwFFF00..
.0FFFFwwwwwwwFFFFF0.
0FFFFFwwwwwwwFFFFFF0
0FFFFFwwbbbwwFFFFFF0
0FFF0FwwwwwwwFF0FFF0
0FFF0FwwwwwwwFF0FFF0`;
  const KARPIARZ_B = KARPIARZ.replace("..0GsG0ssG0sssSG0...", "..0Gs00ss00sssSG0...").replace("...0ss0sss0sssS0....", "...0sssssssssssS0...");
  add("karpiarz.a", ascii(KARPIARZ), 10, 20);
  add("karpiarz.b", ascii(KARPIARZ_B), 10, 20);

  const RYBA = {
    a: `
.....000....
..000YYY000.
.0YYYYYYYYO0
0Y0YYYOYYYO0
0YYYOYYYOO00
.0oYYYYoo0..
..000ooo00..
.....000....`,
    b: `
....000.....
.000YYY00.0.
0YYYYYYYO0O0
0Y0YYOYYYOO0
0YYYYYYOO0O0
.0ooYYoo0.0.
..000000....
............`,
  };
  Object.keys(RYBA).forEach((k) => add("ryba." + k, ascii(RYBA[k]), 6, 4));

  // ======================= PRZEDMIOTY ======================================

  // Pierniki zamiast kapsli: gwiazdka z lukrem, obraca sie jak moneta.
  const PIERNIK = {
    a: `
....00....
...0HH0...
...0jj0...
000jwwj000
0HjwHHwjH0
.0jwHHwj0.
..0jwwj0..
.0HjjjjH0.
.0HH00HH0.
..00..00..`,
    b: `
....00....
...0HH0...
...0jj0...
.00jwwj00.
.0HwHHwH0.
..0wHHw0..
..0jwwj0..
..0HjjH0..
..0H00H0..
...0..0...`,
    c: `
....00....
...0H0....
...0jh0...
...0jh0...
...0jh0...
...0jh0...
...0jh0...
...0jh0...
....0h0...
....00....`,
    d: `
....00....
...0HH0...
...0HH0...
.00HHHH00.
.0HHHHHH0.
..0HHHH0..
..0HHHH0..
..0HhhH0..
..0h00h0..
...0..0...`,
  };
  Object.keys(PIERNIK).forEach((k) => add("piernik." + k, ascii(PIERNIK[k]), 5, 5));

  add("barszcz", ascii(`
....w...w.....
...w...w......
....w...w.....
..000000000...
.0rrrrrrrrr0..
.0RrrrrrrrR000
.0wwwwwwwww0g0
.0wrwwrwwrw0g0
.0wwwwwwwww0g0
.0wwrwwrwwW000
.0wwwwwwwwW0..
.0wwwwwwwWW0..
..0WWWWWWW0...
...0000000....`), 6, 14);

  add("prezent", ascii(`
....00....00....
...0yy0..0yy0...
...0yyy00yyy0...
0000000yy0000000
0rrrrr0yy0rrrrR0
0rrwrr0yy0rwrrR0
0rwrwr0yY0wrwrR0
0rrwrr0yY0rwrrR0
0rrrrr0yY0rrrrR0
0000000yY0000000
0yyyyyyyYyyyyyY0
0000000yY0000000
0rrwrr0yY0rwrrR0
0rwrwr0yY0wrwrR0
0RRRRR0YY0RRRRR0
0000000000000000`), 0, 0);

  add("jajka", ascii(`
.00000000000000.
0WWWWWWWWWWWWWW0
0WrW00000000WrW0
0WWW0kkkkkk0WWW0
0WrW0k0kk0k0WrW0
0WWW0kk00kk0WWW0
0WrW0kkkwkk0WrW0
0WWW00000000WWW0
0WrWWWWWWWWWWrW0
0gWWrrrrrrrrWWg0
0gggggggggggggg0
.00000000000000.`), 8, 6);
  add("vhs", ascii(`
.00000000000000.
0222222222222220
02wwwwwwwwwwww20
02wmmmmmmmmmmw20
02wwwwwwwwwwww20
0222000220002220
0220ww0220ww0220
0220w00220w00220
0222000220002220
0233333333333320
0222222222222220
.00000000000000.`), 8, 6);
  add("walkman", ascii(`
....00000000....
..00gggggggg00..
.0gg00000000gg0.
0oo0000000000oo0
0oo0yyyyyyyy0oo0
0oo0y000000y0oo0
.000ywwwwwwy000.
...0yw0ww0wy0...
...0ywwwwwwy0...
...0y000000y0...
...0yyyyyyyy0...
...0yrYnYYYY0...
...0YYYYYYYY0...
...0000000000...`), 8, 7);

  add("sniezka", ascii(`
..000..
.06660.
0666670
0666770
0667780
.07780.
..000..`), 3, 3);

  const SOPEL = [`
0000000
0c999c0
0w99980
.0w980.
.0w980.
.0w980.
.0w880.
..0980.
..0980.
..0980.
...080.
...080.
...00..
...0...`, `
000000000
0c99c99c0
0w9999980
0w9999880
.0w99980.
.0w99980.
.0w99880.
..0w980..
..0w980..
..0w980..
..0w880..
...0980..
...0980..
...0980..
...0980..
....080..
....080..
....080..
....00...
....0....`];
  SOPEL.forEach((s, i) => { const b = ascii(s); add("sopel." + i, b, b.w >> 1, 0); });
  only(null);
})();
