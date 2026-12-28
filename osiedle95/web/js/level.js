/*
 * Plansza: "Powrot do domu". Jeden odcinek osiedla, od piaskownicy do klatki III.
 *
 * Pozycje w kafelkach (16 px), chyba ze zaznaczono inaczej. Plik opisuje
 * i ksztalty kolizji, i wyglad - dzieki temu nie da sie ich rozjechac.
 *
 *   0-47    podworko: nauka chodzenia, skoku, joja; pawilon z wideo
 *  50-98    wykopki i garaze: przepasc, ruchoma plyta z zurawia
 *  98-146   bazar: sprezynujace daszki straganow
 * 148-193   blok: wspinaczka po balkonach, panorama z dachu
 * 193-240   zeskok na plandeke i sprint do domu
 */

const Level = (() => {
  const { Bmp, C } = Gfx;
  const T = 16;
  const W = 240;
  const H = 432;
  const G = 368; // poziom ulicy

  function define() {
    const lv = {
      w: W * T, h: H, groundY: G,
      solids: [], art: [], front: [], ents: [], caps: [], plats: [], hints: [], crates: [],
      windows: [], lamps: [], sparrows: [],
      start: { x: 6.5 * T, y: G },
      door: { x: Math.round(230.2 * T) + 21, y: G, w: 22 },
    };

    // --- pomocnicy ---------------------------------------------------------
    const paint = (make, x, y) => lv.art.push([make, Math.round(x), Math.round(y)]);
    /** Rekwizyt stojacy na poziomie base (domyslnie na ulicy). */
    const stand = (make, x, base = G) => lv.art.push([make, Math.round(x * T), base, "stand"]);
    const front = (make, x, base = G) => lv.front.push([make, Math.round(x * T), base, "stand"]);
    const solid = (x, y, w, h, tag) => lv.solids.push({ x, y, w, h, kind: "solid", tag });
    const oneway = (x, y, w, tag, extra) => lv.solids.push({ x, y, w, h: 8, kind: "oneway", tag, ...extra });
    const ent = (type, x, y, extra) => lv.ents.push({ type, x: x * T, y, ...extra });
    const cap = (x, y) => lv.caps.push({ x: Math.round(x * T), y: Math.round(y) });
    const capLine = (x, y, n, dx = 1) => { for (let i = 0; i < n; i++) cap(x + i * dx, y); };
    /** Luk kapsli podpowiadajacy tor skoku. */
    const capArc = (x0, x1, base, height, n) => {
      for (let i = 0; i < n; i++) {
        const k = n === 1 ? 0.5 : i / (n - 1);
        cap(x0 + (x1 - x0) * k, base - Math.sin(k * Math.PI) * height);
      }
    };
    /** Podpowiedz w swiecie; btn mowi, ktory przycisk ma w tym czasie pulsowac. */
    const hint = (x0, x1, text, y, btn) => lv.hints.push({ x0: x0 * T, x1: x1 * T, text, y, btn });

    /** Ciagly odcinek gruntu zlozony z nawierzchni [od, do, typ]. */
    const ground = (parts) => {
      const x0 = parts[0][0];
      const x1 = parts[parts.length - 1][1];
      solid(x0 * T, G, (x1 - x0) * T, H - G + 80, "ground");
      parts.forEach(([a, b, type], i) => {
        paint(() => Props.ground(b - a, 4, type, a + 3, i === 0 && a > 0, i === parts.length - 1 && b < W, a ? 2 : 20), a * T, G);
        for (let x = a; x < b; x++) {
          const roll = (x * 7919) % 11;
          if (type === "trawa" && roll < 6) front(() => Props.grassTuft(x), x + 0.2, G + 1);
          else if (type !== "trawa" && roll < 1) front(() => Props.grassTuft(x), x + 0.4, G + 1);
        }
      });
    };
    /** Zapory przy wykopie; null = z tej strony cos juz stoi. */
    const pitSigns = (a, b) => {
      if (a !== null) lv.ents.push({ type: "barrier", x: a * T - 34, y: G });
      if (b !== null) lv.ents.push({ type: "barrier", x: b * T + 4, y: G });
    };
    const pit = (a, b) => paint(() => Props.pit(b - a, 4), a * T, G + 6);
    const garage = (x, kolor, nr) => {
      stand(() => Props.garage(kolor, nr), x);
      solid(x * T, G - 48, 48, 48, "metal");
    };
    const rings = (x, n) => {
      stand(() => Props.ring(n), x);
      solid(x * T, G - n * 16, 36, n * 16, "beton");
    };
    const carton = (x, w, h, label, base = G) => {
      stand(() => Props.box(w, h, x, label), x, base);
      solid(x * T, base - h, w, h, "karton");
    };
    const stall = (x, goods, c1, c2, title) => {
      stand(() => Props.stall(64, goods, c1, title), x);
      lv.ents.push({ type: "awning", x: x * T, y: G - 50, w: 64, c1, c2 });
      oneway(x * T, G - 49, 64, "awning");
    };
    const crates = (x, y, items) => items.forEach((item, i) => lv.crates.push({ x: (x + i) * T, y, item }));
    const lamp = (x, base = G) => lv.lamps.push({ x: x * T, y: base });
    const nettles = (x, n, base = G) => {
      for (let i = 0; i < n; i++) lv.ents.push({ type: "nettle", x: (x + i) * T, y: base });
    };
    const balcony = (x, y, w, color, extra) => {
      paint(() => Props.balcony(w * T, color, extra), x * T, y);
      oneway(x * T, y, w * T, "balkon");
    };

    // ======================= 1. PODWORKO ===================================

    ground([[0, 18, "trawa"], [18, 47, "chodnik"]]);
    stand(() => Props.poplar(96, 3), 4.6);
    stand(() => Props.transformer(), 0);
    solid(0, 0, 62, G, "mur");
    stand(() => Props.rocketClimber(), 7.2);
    stand(() => Props.sandbox(), 10.6);
    front(() => Props.bush(40, 16, 2), 2.6, G + 2);
    stand(() => Props.sign(["ZAKAZ GRY", "W PI\u0141K\u0118"], C.white, C.red, true), 17.2);
    stand(() => Props.bench(), 19.9);
    stand(() => Props.bin(), 22.6);
    stand(() => Props.poplar(110, 7), 23.5);
    stand(() => Props.trzepak(), 25.2);
    oneway(25.2 * T + 3, G - 46, 62, "trzepak");
    lamp(29.8);
    capLine(8.5, G - 12, 4);
    capArc(13.2, 16.8, G - 22, 40, 5);
    crates(20, G - 64, [{ caps: 1 }, { caps: 5 }, { caps: 1 }]);
    capLine(26.2, G - 60, 3);
    nettles(32, 2);
    capArc(31.2, 34.8, G - 26, 38, 5);
    ent("pigeon", 23.5, G, { dir: -1 });
    ent("pigeon", 28.6, G, { dir: -1 });
    hint(3.5, 9.5, "BIEGNIJ", G - 92, "move");
    hint(12, 17, "SKACZ", G - 96, "jump");
    hint(17.4, 22.6, "ROZBIJ SKRZYNKI", G - 104, "jump");
    hint(24.6, 29.6, "RZUĆ JOJO", G - 92, "yo");

    // pawilon z wypozyczalnia; na dach wyrzuca opona
    stand(() => Props.pavilion(), 37.6);
    oneway(37.6 * T, G - 71, 160, "dach");
    ent("tire", 35.2, G, { color: 0 });
    capLine(39, G - 84, 3);
    ent("pigeon", 42.5, G - 71, { dir: 1 });
    capLine(39.4, G - 12, 5, 1.2);
    ent("treasure", 46.4, G - 122, { kind: "tape", nr: 0 });
    stand(() => Props.antenna(0), 44.2, G - 70);
    ent("jamnik", 44.9, G);
    lv.sparrows.push([36.4, G], [37, G], [39.5, G - 71], [30.6, G]);

    // ======================= 2. WYKOPKI I GARAZE ===========================

    pit(47, 50);
    pitSigns(47, 50);
    capArc(46.6, 50.4, G - 24, 40, 5);
    ground([[50, 73, "asfalt"]]);
    lamp(51.5);
    ent("maluch", 53, G, { lit: C.yellow, dark: C.amber });
    solid(53 * T, G - 14, 52, 14, "auto");
    solid(53 * T + 13, G - 25, 26, 25, "auto-dach");
    garage(57.5, "zielony", 12);
    garage(60.5, "rdza", 13);
    garage(63.5, "niebieski", 14);
    ent("dres", 63, G - 48, { dir: -1, min: 58 * T, max: 66 * T });
    capLine(58.6, G - 60, 3);
    crates(61, G - 112, [{ caps: 3 }, { caps: 1 }]);
    nettles(67, 2);
    capArc(66, 69.6, G - 66, 22, 4);
    garage(69.4, "szary", 15);
    stand(() => Props.sign(["UWAGA", "WYKOPY"], C.yellow, C.ink, true), 72.4 - 3.1, G - 48);

    lv.plats.push({ kind: "slab", x: 73.6 * T, y: G - 6, w: 56, h: 14, x1: 73.6 * T, x2: 80.4 * T - 56, period: 250, axis: "x" });
    capLine(75.2, G - 44, 4, 1.2);
    ent("wasp", 77, G - 78, { rx: 26, ry: 12 });

    pit(73, 81);
    ground([[81, 98, "asfalt"], [98, 117, "kostka"]]);
    pitSigns(null, 80.9);
    rings(84, 1);
    rings(87, 2);
    rings(89.25, 3);
    capLine(84.6, G - 30, 2);
    capLine(87.6, G - 46, 2);
    capLine(89.8, G - 62, 2);
    ent("pigeon", 86, G, { dir: -1 });
    ent("wasp", 92.8, G - 40, { rx: 18, ry: 16 });
    lamp(94);
    ent("checkpoint", 95.4, G);

    // ======================= 3. BAZAR ======================================

    stand(() => Props.sign(["BAZAR"], C.red, C.white, true), 98.2);
    stall(100.5, "kasety", C.red, C.white, "KASETY");
    capLine(101.2, G - 92, 3);
    carton(105.4, 16, 16);
    carton(106.4, 32, 24, "BANANY");
    ent("dres", 110.5, G, { dir: -1, min: 108.6 * T, max: 116 * T });
    stall(109.5, "owoce", C.teal, C.white, "OWOCE");
    capArc(105.4, 109.6, G - 74, 40, 4);
    capLine(110.2, G - 98, 3);
    ent("wasp", 107.4, G - 58, { rx: 14, ry: 10 });
    // tablica nad bazarem: tylko z wysokiego odbicia
    paint(() => Props.sign(["DISCO POLO", "SOBOTA 20:00"], C.purpleD, C.yellow, false), 113.6 * T, G - 152);
    oneway(113.6 * T, G - 152, 56, "tablica");
    lv.poles = [[114.2 * T, G - 130, 130], [116.4 * T, G - 130, 130]];
    ent("treasure", 115.3, G - 170, { kind: "cart", nr: 1 });
    pitSigns(117, null);
    capArc(116.6, 120.4, G - 26, 40, 4);

    pit(117, 120);
    ground([[120, 127, "kostka"]]);
    stall(121.6, "buty", C.purple, C.yellow, "ADIBOS");
    capLine(122.3, G - 92, 3);
    pitSigns(null, 132);
    ent("wasp", 129.6, G - 62, { rx: 10, ry: 18 });
    capArc(126.4, 132, G - 80, 26, 5);

    pit(127, 132);
    ground([[132, 146, "kostka"], [146, 200, "chodnik"], [200, 240, "trawa"]]);
    stand(() => Props.kiosk(), 134.4);
    oneway(134.4 * T, G - 56, 64, "kiosk");
    capLine(135.1, G - 68, 3);
    ent("dres", 140.5, G, { dir: -1, min: 138.8 * T, max: 143.6 * T });
    crates(139.5, G - 64, [{ caps: 1 }, { soda: true }, { caps: 1 }]);
    lamp(143.2);
    ent("checkpoint", 145, G);
    lv.sparrows.push([133, G], [133.7, G], [137, G - 56], [138, G - 56]);

    // ======================= 4. BLOK =======================================

    const A = { x: 148, w: 24, roof: 160 };
    const B = { x: 177, w: 17, roof: 192 };
    paint(() => Props.facade(A.w * T, G - A.roof, { seed: 3, accent: [C.teal, C.tealD], open: [[4, 2], [9, 1], [2, 1]] }), A.x * T, A.roof);
    paint(() => Props.facade(B.w * T, G - B.roof, { seed: 9, accent: [C.yellow, C.amber], open: [[3, 1]] }), B.x * T, B.roof);
    paint(() => Props.roofEdge(A.w * T + 8), A.x * T - 4, A.roof);
    paint(() => Props.roofEdge(B.w * T + 8), B.x * T - 4, B.roof);
    oneway(A.x * T - 4, A.roof, A.w * T + 8, "dach");
    oneway(B.x * T - 4, B.roof, B.w * T + 8, "dach");
    paint(() => entrance("KLATKA I"), 149 * T, G - 60);
    // okno (kolumna, pietro) -> srodek parapetu
    const sill = (blk, col, row) => [blk.x * T + ((blk.w * T - Math.floor((blk.w * T) / 32) * 32) >> 1) + col * 32 + 16, blk.roof + Props.FLOOR_TOP + row * 40 + 21];
    const granny = (blk, col, row, delay) => {
      const [gx, gy] = sill(blk, col, row);
      lv.ents.push({ type: "granny", x: gx, y: gy, delay });
    };
    granny(A, 4, 2, 40);
    granny(A, 9, 1, 90);
    granny(A, 2, 1, 20);
    granny(B, 3, 1, 60);

    // droga w gore: zygzak po balkonach albo kosz malarski
    balcony(152.4, G - 44, 4, "zolty", "kwiaty");
    balcony(159.2, G - 74, 4, "roz");
    balcony(152.2, G - 112, 4, "morski", "talerz");
    balcony(159.6, G - 150, 4, "bialy", "kwiaty");
    capLine(153.2, G - 56, 3);
    capLine(160, G - 86, 3);
    capLine(153, G - 124, 3);
    capLine(160.4, G - 162, 3);
    lv.plats.push({ kind: "gondola", x: 166 * T, y: G - 20, w: 48, h: 8, y1: G - 24, y2: A.roof + 34, period: 420, axis: "y", top: A.roof - 14 });
    capLine(166.9, G - 60, 2);
    capLine(166.9, G - 110, 2);
    hint(163.5, 168.5, "W G\u00d3R\u0118 ▲", G - 92);

    stand(() => Props.concreteFence(6), 170.6);
    solid(170.6 * T, G - 96, 48, 96, "mur");
    stand(() => Props.sign(["TEREN", "BUDOWY"], C.yellow, C.ink, false), 171, G - 40);

    // dach A: na lewo maszynownia ze skarbem, na prawo dalej
    stand(() => Props.liftHouse(), 149, A.roof);
    solid(149 * T + 1, A.roof - 48, 78, 48, "maszynownia");
    ent("treasure", 151.4, A.roof - 66, { kind: "floppy", nr: 2 });
    stand(() => Props.vent(), 156.4, A.roof);
    solid(156.4 * T, A.roof - 32, 32, 32, "komin");
    capLine(156.9, A.roof - 44, 2);
    stand(() => Props.antenna(0), 159.2, A.roof);
    stand(() => Props.dish(), 161.2, A.roof);
    stand(() => Props.laundry(158, 4), 160.3, A.roof - 14);
    stand(() => Props.antenna(1), 169.4, A.roof);
    ent("pigeon", 162.5, A.roof, { dir: 1 });
    ent("pigeon", 167.5, A.roof, { dir: -1 });
    capLine(164, A.roof - 12, 4);
    capArc(171.6, 177.6, A.roof - 14, 38, 6);
    lv.sparrows.push([158.9, A.roof], [160.4, A.roof], [168.6, A.roof]);

    // dach B
    stand(() => Props.antenna(1), 178.2, B.roof);
    stand(() => Props.vent(), 181.6, B.roof);
    solid(181.6 * T, B.roof - 32, 32, 32, "komin");
    capLine(182.1, B.roof - 44, 2);
    ent("dres", 187, B.roof, { dir: -1, min: 184.2 * T, max: 190.6 * T });
    stand(() => Props.dish(), 184.6, B.roof);
    stand(() => Props.antenna(0), 189.8, B.roof);
    capLine(185.6, B.roof - 12, 4, 1.2);

    // dolna droga: plac budowy
    carton(174.6, 32, 24, "CEMENT");
    ent("tire", 178, G, { color: 1 });
    rings(180.6, 1);
    nettles(183, 3);
    capArc(182.4, 186.8, G - 24, 36, 5);
    ent("pigeon", 188.5, G, { dir: -1 });
    rings(190, 2);
    capLine(190.6, G - 46, 2);
    paint(() => entrance("KLATKA II"), 186.5 * T, G - 60);

    // zeskok na plandeke
    [[195, 200], [196, 220], [196.8, 244], [197.4, 270]].forEach(([x, y]) => cap(x, y));
    ent("van", 195.8, G);
    oneway(195.8 * T, G - 53, 54, "plandeka");
    solid(195.8 * T + 55, G - 44, 21, 44, "auto");
    solid(195.8 * T + 76, G - 32, 7, 32, "auto");

    // ======================= 5. DO DOMU ====================================

    stand(() => Props.sign(["SZANUJ", "ZIELE\u0143"], C.greenD, C.white, true), 203);
    stand(() => Props.poplar(112, 11), 205.4);
    ent("pigeon", 207.5, G, { dir: -1 });
    capLine(204, G - 12, 4);
    nettles(210.4, 2);
    capArc(209.4, 213.4, G - 26, 38, 5);
    ent("dres", 216, G, { dir: -1, min: 213.4 * T, max: 218.6 * T });
    stand(() => Props.slide(), 213.8);
    lamp(212.6);
    stand(() => Props.poplar(100, 13), 218.8);
    lv.sparrows.push([206.4, G], [219.4, G], [220.4, G]);

    const D = { x: 221, w: 19, roof: 128 };
    paint(() => Props.facade(D.w * T, G - D.roof, { seed: 21, accent: [C.pink, C.magenta], open: [[7, 3]], lit: 0.5 }), D.x * T, D.roof);
    paint(() => Props.roofEdge(D.w * T + 4), D.x * T - 4, D.roof);
    paint(() => entrance("KLATKA III", true), 230.2 * T, G - 60);
    const [mx, my] = sill(D, 7, 3);
    lv.ents.push({ type: "mum", x: mx, y: my });
    lv.home = { x: D.x * T, roof: D.roof, w: D.w * T, cols: 9, rows: 5, mum: [7, 3], stairs: 5, pane: (col, row) => { const [sx, sy] = sill(D, col, row); return [sx - 11, sy - 22]; } };
    capLine(222, G - 12, 7);
    stand(() => Props.bench(), 224.4);
    stand(() => Props.bush(60, 20, 8), 226.9);
    stand(() => Props.bin(), 234);
    lamp(222.2);
    stand(() => Props.bush(76, 34, 9), 235.4);
    solid(236 * T, 0, 80, G, "koniec");

    lv.capTotal = lv.caps.length + lv.crates.reduce((n, c) => n + (c.item.caps || 0), 0);
    return lv;
  }

  /** Wejscie do klatki: daszek, drzwi z siatka, domofon. */
  function entrance(name, home) {
    const b = new Bmp(48, 60);
    const K = C.ink;
    b.rect(6, 12, 36, 48, K).rect(7, 13, 34, 47, C.wallX);
    b.rect(10, 18, 22, 42, K).rect(11, 19, 20, 41, home ? C.redD : C.tealD).rect(11, 19, 2, 41, home ? C.red : C.teal);
    b.rect(14, 22, 14, 19, K).rect(15, 23, 12, 17, home ? C.lampL : C.glass);
    for (let i = 0; i < 3; i++) b.line(15, 26 + i * 5, 26, 23 + i * 5, home ? C.amber : C.glassD);
    b.rect(28, 42, 2, 5, C.yellow);
    b.box(34, 28, 6, 12, C.gray, K).rect(35, 30, 4, 1, K).px(35, 33, C.white).px(37, 33, C.white).px(35, 35, C.white).px(37, 35, C.white).px(36, 37, C.red);
    b.rect(0, 8, 48, 6, K).rect(1, 9, 46, 1, C.white).rect(1, 10, 46, 3, C.gray);
    const w = Font.width(name, "micro") + 6;
    b.box((48 - w) >> 1, 0, w, 9, C.white, K);
    Font.stamp(b, name, ((48 - w) >> 1) + 3, 2, home ? C.red : K, "micro");
    return b;
  }

  /** Sklada cala statyczna plansze do dwoch wielkich bitmap: za i przed postaciami. */
  function paintAll(lv) {
    const run = (list) => {
      const b = new Bmp(lv.w, lv.h);
      list.forEach(([make, x, y, mode]) => {
        const bmp = make();
        b.blit(bmp, x, mode === "stand" ? y - bmp.h : y);
      });
      return b;
    };
    const back = run(lv.art);
    (lv.poles || []).forEach(([x, y, h]) => {
      const p = new Bmp(5, h, C.ink);
      p.rect(1, 0, 3, h, C.gray).rect(1, 0, 1, h, C.grayL);
      back.blit(p, Math.round(x), y);
    });
    return { back, front: run(lv.front) };
  }

  return { define, paintAll, T, G };
})();
