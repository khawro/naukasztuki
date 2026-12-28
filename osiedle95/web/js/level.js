/*
 * Plansze: rejestr i wspolne klocki, z ktorych sa zbudowane.
 *
 * Kazda plansza to osobny plik (plansza1.js, plansza2.js), ktory dopisuje sie
 * przez Level.add(). Pozycje podaje sie w kafelkach (16 px), chyba ze zaznaczono
 * inaczej. Klocek opisuje naraz ksztalt kolizji i wyglad - dzieki temu nie da
 * sie ich rozjechac.
 */

const Level = (() => {
  const { Bmp, C } = Gfx;
  const T = 16;
  const H = 432;
  const G = 368; // poziom ulicy

  const list = [];
  const add = (info) => { info.nr = list.length; list.push(info); };

  function define(nr = 0) {
    const info = list[nr];
    const lv = {
      nr, info, w: info.tiles * T, h: H, groundY: G, left: 62,
      solids: [], art: [], front: [], ents: [], caps: [], plats: [], hints: [], crates: [],
      lamps: [], sparrows: [], garlands: [], water: [], kill: [],
    };
    info.build(lv, kit(lv));
    lv.capTotal = lv.caps.length + lv.crates.reduce((n, c) => n + (c.item.caps || 0), 0)
      + lv.ents.reduce((n, e) => n + (e.caps || 0), 0);
    return lv;
  }

  /** Klocki piszace do podanej planszy. */
  function kit(lv) {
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
      const W = lv.w / T;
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
    /** Okno bloku { x, w, roof } (kolumna, pietro) -> srodek parapetu. */
    const sill = (blk, col, row) => [blk.x * T + ((blk.w * T - Math.floor((blk.w * T) / 32) * 32) >> 1) + col * 32 + 16, blk.roof + Props.FLOOR_TOP + row * 40 + 21];
    /** Blok, w ktorym konczy sie plansza: scena finalu zapala w nim okna. */
    const home = (blk, extra) => ({
      x: blk.x * T, roof: blk.roof, w: blk.w * T, ...extra,
      pane: (col, row) => { const [sx, sy] = sill(blk, col, row); return [sx - 11, sy - 22]; },
    });

    return {
      T, G, C, Bmp, paint, stand, front, solid, oneway, ent, cap, capLine, capArc, hint, ground, pitSigns, pit, garage, rings,
      carton, stall, crates, lamp, nettles, balcony, sill, home, entrance,
    };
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

  /**
   * Sklada cala statyczna plansze do dwoch wielkich bitmap: za i przed
   * postaciami. Rekwizyt moze niesc swiatelka (bmp.lights) - zbieramy je
   * osobno, bo mrugaja.
   */
  function paintAll(lv) {
    const lights = [];
    const run = (items) => {
      const b = new Bmp(lv.w, lv.h);
      items.forEach(([make, x, y, mode]) => {
        const bmp = make();
        const top = mode === "stand" ? y - bmp.h : y - (bmp.pad || 0);
        b.blit(bmp, x, top);
        (bmp.lights || []).forEach(([lx, ly, c, small]) => lights.push({ x: x + lx, y: top + ly, c, small }));
      });
      return b;
    };
    const back = run(lv.art);
    (lv.poles || []).forEach(([x, y, h]) => {
      const p = new Bmp(5, h, C.ink);
      p.rect(1, 0, 3, h, C.gray).rect(1, 0, 1, h, C.grayL);
      back.blit(p, Math.round(x), y);
    });
    return { back, front: run(lv.front), lights };
  }

  return { add, define, paintAll, list, T, G };
})();
