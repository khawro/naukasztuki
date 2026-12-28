/*
 * Plansza 2: "Pierwsza gwiazdka". Wigilia 1995, godzina 15:56. Kuba ma cztery
 * minuty, zeby doniesc zywego karpia do domu, zanim na niebie zapali sie
 * pierwsza gwiazda.
 *
 *   0-54    rynek: slizgawka i skok z rozpedu nad wykopem
 *  54-98    ulica pod blokiem: sople, a wyzej balkony
 *  98-138   staw: tonace kry i chlopaki od sniezek
 * 138-171   kotlownia: para z kratek niesie na gorke
 * 171-290   zjazd na sankach
 * 290-313   pod klatka III
 */

Level.add({
  id: "gwiazdka",
  tiles: 313,
  theme: "zima",
  name: "PIERWSZA GWIAZDKA",
  goal: "ZDĄŻ PRZED GWIAZDKĄ!",
  clock: { from: 15 * 60 + 56, end: "16:00:00" },
  dusk: [0.3, 3],
  music: { play: "zima", ride: "sanki", final: "koleda" },
  coin: "PIERNIKI",
  loot: [["jajka", "GRA W JAJKA"], ["vhs", "FILM NA ŚWIĘTA"], ["walkman", "WALKMAN"]],
  drink: "BARSZCZYK!",
  dres: ["EJ, TY!", "DAWAJ PIERNIKI!", "CO TAM NIESIESZ?", "TA RYBA JEST MOJA!", "ZIMNO CI?"],
  phone: ["HALO, MAMO?\nMAM KARPIA!", "KARP ŻYJE,\nMAMO!", "TAK, MAM\nCZAPKĘ!", "MAMO, JUŻ\nPRAWIE JESTEM!"],
  boys: ["BITWA NA ŚNIEŻKI!", "CEL, PAL!", "NIE TRAFISZ!"],
  won: "JEST KARP!",
  late: ["16:00", "KOLACJA BEZ KARPIA", "PIERWSZA GWIAZDKA JUŻ ŚWIECI..."],
  notes: {
    6: "KARP PROSI O AUTOGRAF!", 5: "BRAWO! KARP JEST Z CIEBIE DUMNY.", 4: "ŁADNIE. KARP TYLKO TROCHĘ ZIELONY.",
    3: "ZDĄŻYŁ. KARP MA CHOROBĘ MORSKĄ.", 2: "KARP WOLAŁBY TRAMWAJ.",
  },

  build(lv, kit) {
    const { T, G, C } = kit;
    const { paint, stand, front, solid, oneway, ent, cap, capLine, capArc, hint, crates, lamp, sill, entrance, home } = kit;
    const snow = (make, opt) => () => Zima.snow(make(), opt);
    const BOTTOM = lv.h;

    lv.left = 44;
    lv.start = { x: 13.4 * T, y: G };
    lv.door = { x: Math.round(303.2 * T) + 21, y: G, w: 22 };
    lv.snowmen = true;

    // ======================= KLOCKI ZIMOWE =================================

    /** Odcinki plaskiego gruntu [od, do, "snieg" | "lod"]. */
    const ground = (parts) => {
      const x0 = parts[0][0];
      const x1 = parts[parts.length - 1][1];
      parts.forEach(([a, b, type], i) => {
        solid(a * T, G, (b - a) * T, BOTTOM - G + 80, type === "lod" ? "lod" : "snieg");
        paint(() => Zima.ground(b - a, 4, type, a + 5, i === 0 && x0 > 0, i === parts.length - 1 && b < x1 + 1 && b < lv.w / T, a ? 2 : 20), a * T, G);
        if (type === "lod") return;
        for (let x = a; x < b; x++) if ((x * 7919) % 11 < 4) front(() => Zima.mound(12 + ((x * 31) % 9), 3, x), x + ((x * 13) % 10) / 10, G + 1);
      });
    };
    /** Zbocze wedlug profilu; po dziurze dochodzi sciana, w ktora mozna uderzyc. */
    const hill = (x0, x1, at, seed, wall) => {
      const X0 = Math.round(x0 * T);
      const X1 = Math.round(x1 * T);
      let top = 1e9;
      for (let x = X0; x <= X1; x += 4) top = Math.min(top, at(x));
      lv.solids.push({ x: X0, y: top, w: X1 - X0, h: BOTTOM - top + 80, kind: "hill", tag: "stok", at });
      if (wall) solid(X0, at(X0) + 12, 8, BOTTOM - at(X0) + 80, "skarpa");
      const art = Zima.hillside(X0, X1, at, BOTTOM, seed);
      paint(() => art.bmp, X0, art.top);
    };
    /** Zaspa, przez ktora sie przechodzi gora. */
    const bank = (x0, x1, tall, seed) => {
      const w = (x1 - x0) * T;
      const lie = (k) => tall * Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) ** 0.8;
      const at = (x) => G - lie((x - x0 * T) / w);
      lv.solids.push({ x: x0 * T, y: G - tall, w, h: tall + 40, kind: "hill", tag: "zaspa", at });
      stand(() => Zima.drift(w, tall + 2, seed, (k) => lie(k) + 2), x0, G + 2);
    };
    /** Skalna krawedz stoku; side = strona, z ktorej jest powietrze. */
    const cliff = (x, y, side, seed) => paint(() => Zima.cliff(30, BOTTOM - y - 9, seed, side), Math.round(x * T) - (side === "r" ? 30 : 0), y + 9);
    /** Krzywa przez punkty [kafelek, y], gladka takze w wezlach. */
    const curve = (pts) => {
      const n = pts.length;
      const sec = pts.slice(1).map(([x, y], i) => (y - pts[i][1]) / ((x - pts[i][0]) * T));
      const tan = pts.map((_, i) => (i === 0 ? sec[0] : i === n - 1 ? sec[n - 2] : (sec[i - 1] + sec[i]) / 2));
      return (px) => {
        const t = Math.max(pts[0][0], Math.min(pts[n - 1][0], px / T));
        let i = 0;
        while (i < n - 2 && t > pts[i + 1][0]) i++;
        const [a, ya] = pts[i];
        const [b, yb] = pts[i + 1];
        const h = (b - a) * T;
        const k = (t - a) / (b - a);
        const k2 = k * k;
        const k3 = k2 * k;
        return (2 * k3 - 3 * k2 + 1) * ya + (k3 - 2 * k2 + k) * h * tan[i] + (3 * k2 - 2 * k3) * yb + (k3 - k2) * h * tan[i + 1];
      };
    };
    const icicle = (x, y, range, wait = 22, big = 1) => lv.ents.push({ type: "sopel", x: Math.round(x * T), y, len: big ? 19 : 13, big, range, wait });
    const balcony = (x, y, w, color, extra) => {
      paint(snow(() => Props.balcony(w * T, color, extra), { max: 2, to: 3 }), x * T, y);
      paint(() => Zima.garland(w * T - 6, 3, 8), x * T + 3, y + 6);
      paint(() => Zima.fringe(w * T, x), x * T, y + 24);
      oneway(x * T, y, w * T, "balkon");
    };
    const floe = (x, w, weak, x2, period = 300) => lv.plats.push({ kind: "kra", x: x * T, y: G + 1, w, h: 10, weak, x1: x * T, y1: G + 1, period, ...(x2 ? { x2: x2 * T } : {}) });
    const steam = (x, y, h, on, off, delay, onPipe) => {
      paint(() => Zima.grate(onPipe), x * T - 16, y - 1);
      lv.ents.push({ type: "para", x: x * T, y, h, on, off, delay });
    };
    const pipe = (x, y, w, legs = []) => {
      legs.forEach((lx) => paint(() => Zima.pillar(G - y - 14), lx * T, y + 14));
      paint(() => Zima.pipe(Math.round(w * T), x), x * T, y);
      oneway(x * T, y, w * T, "rura");
    };
    const snowman = (x, y, skin, caps) => lv.ents.push({ type: "balwan", x: Math.round(x * T), y: Math.round(y), skin, caps });
    const thrower = (x, y, range, rest) => {
      ent("lobuz", x, y, { range, rest, delay: rest - 20 });
      front(() => Zima.fort(18, 21), x - 1.75, y);
      solid(Math.round((x - 1.75) * T), y - 20, 18, 20, "mur");
    };
    const spruce = (h, x, opt = {}, base = G) => stand(() => Zima.spruce(h, opt), x, base + 1);

    // ======================= 1. RYNEK ======================================

    ground([[0, 33, "snieg"], [33, 38, "lod"], [38, 40, "snieg"], [40, 48, "lod"]]);
    stand(snow(() => Props.concreteFence(7), { to: 4 }), 0);
    solid(0, 0, 40, G, "mur");
    stand(() => Zima.bareTree(104, 3), 6.4);
    stand(snow(Zima.zuk, { to: 13 }), 2.7);
    paint(snow(Zima.zukSign, { max: 2, to: 5 }), 2.7 * T + 2, G - 69);
    ent("karpiarz", 5.1, G - 29);
    stand(() => Props.sign(["KARP 8 Z\u0141", "(80 000)"], C.white, C.redD, true), 10.3);
    stand(Zima.tub, 9.5);
    ent("ryby", 11, G - 20);
    // girlandy nad targiem
    stand(() => Props.lamp(0), 15.6);
    lv.poles = [[0.9 * T, G - 128, 128]];
    paint(() => Zima.garland(15 * T, 12), 1 * T, G - 124);
    lamp(15.8);
    capLine(16.6, G - 12, 3);
    bank(19.2, 22.2, 17, 4);
    capArc(19.4, 22, G - 24, 10, 3);
    stand(snow(Zima.treeLot, { from: 54, max: 2 }), 22.6);
    crates(24, G - 64, [{ caps: 1 }, { caps: 3 }, { caps: 1 }]);
    ent("pigeon", 27.6, G, { dir: -1 });
    snowman(31.2, G, "garnek", 3);
    lamp(29.2);
    capLine(33.8, G - 12, 3, 1.4);
    ent("wasp", 36, G - 66, { rx: 22, ry: 12, skin: "gawron" });
    spruce(84, 34.4, { seed: 3 });
    spruce(60, 38.4, { seed: 6 });
    stand(snow(() => Props.bench(), { max: 2 }), 37.2);
    capLine(41.4, G - 12, 4, 1.6);
    hint(16, 19, "KARP CHCE DO DOMU!", G - 96);
    hint(28.6, 31.4, "ROZBIJ JOJEM", G - 84, "yo");
    hint(33, 38, "\u015aLIZGAWKA!", G - 96);
    hint(40, 48, "ROZP\u0118D\u0179 SI\u0118 I SKACZ!", G - 104, "jump");
    stand(() => Props.sign(["UWAGA", "WYKOPY"], C.yellow, C.ink, true), 38.4);
    paint(() => Props.pit(6, 4), 48 * T, G + 6);
    capArc(47.8, 54.2, G - 28, 40, 5);
    lv.sparrows.push([17.6, G], [18.3, G], [30, G], [37.8, G - 20]);

    // ======================= 2. ULICA POD SOPLAMI ==========================

    ground([[54, 80, "snieg"], [80, 90, "lod"], [90, 99, "snieg"]]);
    ent("checkpoint", 56.4, G);
    lamp(58);
    const A = { x: 59.5, w: 34, roof: 112 };
    paint(() => Zima.facade(A.w * T, G - A.roof, { seed: 14, accent: [C.teal, C.tealD], lit: 0.5 }), A.x * T, A.roof);
    paint(snow(() => Props.roofEdge(A.w * T + 8), { max: 4, to: 1 }), A.x * T - 4, A.roof);
    paint(() => Zima.fringe(A.w * T, 77), A.x * T, A.roof + 15);
    paint(snow(() => entrance("KLATKA V"), { max: 2, to: 9 }), 62.4 * T, G - 60);
    hint(59.6, 64.4, "UWAGA, SOPLE!", G - 128);
    balcony(61, G - 100, 3.5, "bialy");
    icicle(62.8, G - 76, 58, 26);
    capLine(61.6, G - 12, 3);
    ent("maluch", 66, G, { lit: C.red, dark: C.redD, snow: true });
    solid(66 * T, G - 14, 52, 14, "auto");
    solid(66 * T + 13, G - 25, 26, 25, "auto-dach");
    // gora: zygzak po balkonach ze swiatelkami
    balcony(69.4, G - 68, 4, "zolty");
    balcony(75, G - 106, 4, "roz");
    balcony(80.8, G - 142, 4, "morski");
    balcony(86.6, G - 160, 3.6, "zolty");
    balcony(76, G - 214, 3.5, "bialy");
    capLine(70.6, G - 80, 2, 1.4);
    capLine(76.2, G - 118, 2, 1.4);
    capLine(82, G - 154, 2, 1.4);
    icicle(77, G - 190, 50, 24);
    icicle(78.4, G - 190, 74, 16);
    icicle(83, A.roof + 16, 60, 20);
    ent("wasp", 86.4, G - 186, { rx: 16, ry: 10, skin: "gawron" });
    ent("treasure", 92.4, G - 188, { kind: "jajka", nr: 0 });
    // dol: dres, sople i lod, na ktorym nie da sie stanac
    ent("dres", 76, G, { dir: -1, min: 71 * T, max: 78.6 * T });
    icicle(75.8, G - 82, 44, 22);
    icicle(77.8, G - 82, 92, 18);
    capLine(72, G - 12, 4, 1.7);
    icicle(82, G - 118, 96, 20);
    icicle(83.9, G - 118, 60, 22);
    icicle(87.6, G - 136, 110, 20);
    icicle(89.2, G - 136, 60, 24);
    capLine(81.4, G - 12, 5, 1.7);
    crates(91, G - 64, [{ caps: 1 }, { soda: true }]);
    stand(snow(() => Props.bin(), { max: 2, to: 6 }), 79);
    lv.sparrows.push([65, G], [92.6, G], [93.4, G]);

    // ======================= 3. STAW =======================================

    stand(() => Zima.bareTree(92, 8), 92.4);
    ent("checkpoint", 94.6, G);
    stand(snow(() => Props.sign(["ZAKAZ", "WCHODZENIA", "NA L\u00d3D"], C.white, C.red, true), { max: 2, to: 3 }), 95.7);
    front(() => Zima.reeds(2, 2), 98.3, G + 2);
    const pond = [99, 138];
    paint(() => Zima.deepWater((pond[1] - pond[0]) * T, BOTTOM - G), pond[0] * T, G + 4);
    lv.water.push({ x0: pond[0] * T, x1: 118 * T, y: G + 7 }, { x0: 128 * T, x1: pond[1] * T, y: G + 7 });
    lv.kill.push({ x0: pond[0] * T, x1: pond[1] * T, y: G + 30, how: "woda" });
    hint(94, 99.5, "KRA TONIE. NIE ST\u00d3J!", G - 96, "jump");
    // kry szerokie, a przerwy waskie: na nastepna doskoczy i krotki, i dlugi skok
    floe(100.7, 68, 0.2);
    floe(107.2, 68, 0.22);
    floe(113, 56, 0.2, 114.3, 280);
    capArc(98.8, 101.8, G - 24, 26, 3);
    capArc(104.6, 107.6, G - 24, 26, 3);
    capArc(111.2, 114.2, G - 24, 26, 3);
    // skok z murku nad chlopakiem ma sie konczyc na sniegu, a nie w wodzie
    ground([[118, 128, "snieg"]]);
    thrower(122.6, G, 270, 96);
    hint(118, 121.6, "JOJO ZBIJA \u015aNIE\u017bKI!", G - 100, "yo");
    spruce(74, 118.6, { seed: 12, lights: true, star: true });
    capLine(119, G - 12, 2);
    spruce(52, 125.3, { seed: 15 });
    front(() => Zima.reeds(2, 5), 127.3, G + 2);
    floe(130.5, 80, 0.36);
    capArc(127.4, 130.8, G - 24, 26, 3);
    capLine(131.7, G - 12, 3, 1.3);
    capArc(135.2, 138.6, G - 24, 26, 3);

    // ======================= 4. KOTLOWNIA ==================================

    ground([[138, 172, "snieg"]]);
    front(() => Zima.reeds(2, 7), 138.2, G + 2);
    thrower(142.4, G, 240, 96);
    lamp(143.6);
    ent("checkpoint", 145.4, G);
    spruce(118, 147.6, { seed: 21 });
    stand(snow(Zima.boilerHouse, { to: 14 }), 148.6);
    oneway(148.6 * T, G - 79, 128, "dach");
    stand(snow(() => Props.box(32, 24, 5, "BOMBKI"), { max: 2, to: 2 }), 148.8 - 2.1);
    solid(146.7 * T, G - 24, 32, 24, "karton");
    capLine(150.4, G - 91, 3, 1.8);
    crates(154.4, G - 142, [{ caps: 3 }]);
    ent("dres", 153, G, { dir: -1, min: 149.6 * T, max: 157 * T });
    hint(156.4, 161, "STA\u0143 NA KRATCE!", G - 84);
    stand(Zima.valve, 157.2);
    steam(159.8, G, 126, 118, 74, 0);
    const P1 = G - 104;
    pipe(161, P1, 10, [163, 166.6]);
    capLine(159.8, G - 60, 1);
    capLine(159.8, G - 100, 1);
    ent("kot", 163.4, P1);
    ent("kot", 165.2, P1, { delay: 40 });
    steam(168.6, P1, 176, 126, 70, 60, true);
    [[168.6, P1 - 50], [168.6, P1 - 90], [168.6, P1 - 130]].forEach(([x, y]) => cap(x, y));
    // pod rura tez cos lezy
    capLine(163, G - 12, 4, 1.5);
    crates(168, G - 64, [{ soda: true }]);
    // skarb: z pary w lewo, na boczna rure
    pipe(160.6, 128, 4.4);
    lv.poles.push([161.4 * T, 146, P1 - 146], [164 * T, 146, P1 - 146]);
    ent("treasure", 162, 106, { kind: "vhs", nr: 1 });
    ent("wasp", 165.6, 176, { rx: 12, ry: 22, skin: "gawron" });

    // ======================= 5. SANKI ======================================

    const top = curve([[171, 120], [181, 120], [186, 131], [192, 160], [198, 184], [201, 188], [203.5, 178]]);
    const mid = curve([[208, 200], [213, 229], [218, 247], [222, 250], [225, 238]]);
    const low = curve([[229.6, 264], [235, 288], [242, 307], [249, 312], [252, 301]]);
    const end = curve([[256.4, 322], [261, 340], [266, 352], [272, 361], [279, 367], [284, 368], [313, 368]]);
    [[203.5, 208, 210], [225, 229.6, 274], [252, 256.4, 331]].forEach(([a, b, y]) => {
      const x0 = Math.round(a * T) - 4;
      paint(() => Zima.ravine(Math.round((b - a) * T) + 8, BOTTOM - y), x0, y);
      lv.kill.push({ x0: a * T, x1: b * T, y: y + 70, how: "pit" });
    });
    hill(171, 203.5, top, 31, true);
    hill(208, 225, mid, 32, true);
    hill(229.6, 252, low, 33, true);
    hill(256.4, 313, end, 34, true);
    cliff(171, 120, "l", 1);
    [[203.5, top, 208, mid], [225, mid, 229.6, low], [252, low, 256.4, end]].forEach(([a, f, b, g], i) => {
      cliff(a, Math.round(f(a * T)), "r", 3 + i);
      cliff(b, Math.round(g(b * T)), "l", 7 + i);
    });
    solid(288 * T, G, 25 * T, BOTTOM - G + 80, "snieg"); // plaski koniec stoku, po ktorym mozna chodzic
    const on = (f, x) => Math.round(f(x * T));
    const snowmanOn = (f, x, skin, caps) => snowman(x, on(f, x) + 1, skin, caps);

    ent("checkpoint", 173.6, 120);
    spruce(88, 171.4, { seed: 40 }, 121);
    stand(snow(Zima.sledSign, { max: 2, to: 10 }), 176.2, 121);
    hint(174.6, 180.4, "WSIADAJ!", 26);
    hint(181, 188.6, "SKACZ NAD BA\u0141WANAMI!", 40, "jump");
    ent("sanki", 179, 120);
    lv.rideEnd = 287.4 * T;
    const caps = (f, x, n, dx, up = 12) => { for (let i = 0; i < n; i++) cap(x + i * dx, on(f, x + i * dx) - up); };
    // po kazdej przepasci zostaje dluga prosta: nawet najdluzszy skok laduje
    // przed nastepnym balwanem
    caps(top, 182.4, 3, 1.6);
    snowmanOn(top, 191.6, "garnek");
    capArc(189, 194.2, on(top, 191.6) - 30, 26, 3);
    caps(top, 197, 3, 1.6);
    capArc(203.2, 208.4, 172, 32, 4);
    caps(mid, 211, 5, 2);
    // gorna droga: kto wyskoczy z progu, wjedzie na rure
    pipe(230, 190, 6.6);
    pipe(239.8, 190, 6);
    lv.poles.push([231 * T, 208, 60], [235.6 * T, 208, 80], [240.6 * T, 208, 98], [244.8 * T, 208, 98]);
    capArc(225.4, 230, 214, 40, 3);
    capLine(231.4, 178, 3, 1.9);
    ent("treasure", 243.4, 168, { kind: "walkman", nr: 2 });
    snowmanOn(low, 238.6, "cylinder");
    capArc(236, 241.2, on(low, 238.6) - 30, 26, 3);
    capArc(251.6, 256.8, 289, 26, 4);
    snowmanOn(end, 268.4, "wiadro");
    capArc(265.8, 271, on(end, 268.4) - 30, 26, 3);
    caps(end, 273, 2, 1.4);
    snowmanOn(end, 279, "cylinder");
    capArc(276.4, 281.6, on(end, 279) - 30, 26, 3);
    // las przy stoku
    [[top, 184.6, 70, 5], [top, 188.4, 54, 9], [top, 195, 92, 2], [mid, 211.6, 76, 8], [mid, 220, 60, 3], [low, 233, 58, 4], [low, 240.4, 80, 7], [end, 258.4, 90, 6], [end, 263, 66, 11], [end, 271, 84, 1], [end, 274.4, 98, 12], [end, 281.4, 66, 15]]
      .forEach(([f, x, h, seed]) => stand(() => Zima.spruce(h, { seed, white: 0.7 }), x, on(f, x + (h * 0.34) / T) + 3));
    [[top, 200], [mid, 223], [low, 246.6], [end, 262]].forEach(([f, x]) => front(() => Zima.mound(26, 8, x), x, on(f, x + 0.8) + 4));
    // zaspa, w ktora wjezdza sie na koniec: tyl za Kuba, przod przed nim
    const heap = (tall, a, b) => (k) => 2 + tall * Math.sin(k * Math.PI) ** 0.75 * (0.8 + 0.2 * Math.sin(k * a + b));
    stand(() => Zima.drift(104, 40, 9, heap(37, 7, 0.6)), 286.2, G + 2);
    front(() => Zima.drift(74, 20, 5, heap(17, 9, 2), false), 286.6, G + 3);

    // ======================= 6. DOM ========================================

    const D = { x: 294, w: 19, roof: 128 };
    paint(() => Zima.facade(D.w * T, G - D.roof, { seed: 21, accent: [C.pink, C.magenta], open: [[7, 3]], lit: 0.6 }), D.x * T, D.roof);
    paint(snow(() => Props.roofEdge(D.w * T + 4), { max: 4, to: 1 }), D.x * T - 4, D.roof);
    paint(() => Zima.fringe(D.w * T, 31), D.x * T, D.roof + 15);
    paint(snow(() => entrance("KLATKA III", true), { max: 2, to: 9 }), 303.2 * T, G - 60);
    const [mx, my] = sill(D, 7, 3);
    lv.ents.push({ type: "mum", x: mx, y: my });
    lv.home = home(D, { cols: 9, rows: 5, mum: [7, 3], stairs: 5 });
    paint(() => Zima.garland(118, 10), 294.4 * T, G - 104);
    paint(() => Zima.garland(118, 10), 301.8 * T, G - 104);
    spruce(78, 298.2, { seed: 33, lights: true, star: true });
    ent("mikolaj", 297.2, G);
    ent("jamnik", 301.8, G, { skin: "jamnikZ" });
    capLine(291.8, G - 12, 3, 1.5);
    lamp(293);
    stand(snow(() => Props.bench(), { max: 2 }), 307.2);
    stand(snow(() => Props.bush(60, 20, 8), { max: 2 }), 309);
    solid(309 * T, 0, 80, G, "koniec");
    lv.sparrows.push([292.2, G], [306, G], [306.8, G]);
  },
});
