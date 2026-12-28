/*
 * Widok: kamera i rysowanie swiata.
 *
 * Statyczna plansza trzymana jest w pionowych kawalkach po 240 px, a sprite'y
 * w jednym atlasie. Gdy zapada wieczor, jedno i drugie przelicza sie z nowa
 * paleta - nigdy nie rysujemy polprzezroczystej "ciemnosci" na wierzchu.
 */

const View = (() => {
  const { Bmp, C } = Gfx;
  const T = Level.T;
  const G = Level.G;
  const CHUNK = 240;
  const STEPS = 15;
  /** Tyle pikseli pod ulica zostaje na kciuki; nad paskiem domowym troche wiecej. */
  const floorH = () => 46 + Math.max(0, Math.min(7, Stage.inset.b - 5));

  let lv = null;
  let theme = "jesien";
  let bulbs = [];
  const LAYERS = ["back", "front"];
  let layers = null;
  let chunks = null; // warstwa -> numer kawalka -> plotna w roznych krokach zmierzchu
  let atlas = null;
  let sparrows = [];
  let lamps = [];
  let glow = null;
  let time = 1;     // pora dnia 0..3, jak w Scenery
  let frame = 0;
  let runDist = 0;
  let idleT = 0;

  const cam = { x: 0, y: 0, dx: 0, dy: 0, off: 0, look: 0, foot: G, to: null, tilt: 0 };

  // Te same role, inne kostiumy.
  const LOOKS = {
    jesien: { hero: "hero.", dres: "dres.", coin: "cap", crate: "crate", drink: "soda" },
    zima: { hero: "zima.", dres: "dresZ.", coin: "piernik", crate: "prezent", drink: "barszcz" },
  };
  let look = LOOKS.jesien;
  const winter = () => theme === "zima";

  // ======================= PALETY ==========================================

  const AMBIENT = {
    jesien: [
      { mul: [1, 1, 1], mix: [255, 200, 150], k: 0.02 },
      { mul: [1, 0.91, 0.9], mix: [255, 150, 110], k: 0.06 },
      { mul: [0.85, 0.75, 0.93], mix: [90, 40, 130], k: 0.08 },
      { mul: [0.68, 0.62, 0.91], mix: [40, 25, 100], k: 0.12 },
    ],
    zima: [
      { mul: [1, 1, 1], mix: [220, 230, 255], k: 0.03 },
      { mul: [0.98, 0.92, 0.98], mix: [245, 175, 195], k: 0.08 },
      { mul: [0.8, 0.78, 0.98], mix: [95, 90, 190], k: 0.1 },
      { mul: [0.6, 0.66, 0.96], mix: [24, 38, 125], k: 0.13 },
    ],
  };

  const palCache = {};
  /** soft = 0 dla swiata, ok. 0.5 dla postaci, zeby nie ginely w mroku. */
  function paletteFor(step, soft) {
    const key = theme + step + "|" + soft;
    if (!palCache[key]) {
      const AMB = AMBIENT[theme];
      const t = (step / STEPS) * 3;
      const i = Math.min(2, Math.floor(t));
      const f = t - i;
      const mix = (a, b) => a + (b - a) * f;
      const mul = [0, 1, 2].map((k) => mix(AMB[i].mul[k], AMB[i + 1].mul[k])).map((v) => v + (1 - v) * soft);
      const tint = [0, 1, 2].map((k) => mix(AMB[i].mix[k], AMB[i + 1].mix[k]));
      const pal = Gfx.ambient(mul, tint, mix(AMB[i].k, AMB[i + 1].k) * (1 - soft));
      // swiatla nie gasna razem ze sloncem
      pal[C.lampL] = Gfx.BASE[C.lampL];
      palCache[key] = pal;
    }
    return palCache[key];
  }
  const stepOf = (t) => Math.round((Math.max(0, Math.min(3, t)) / 3) * STEPS);

  // ======================= ATLAS ===========================================

  function buildAtlas() {
    const list = [];
    const put = (key, bmp, ox = 0, oy = 0, flip = false) => {
      list.push({ key, bmp, ox, oy });
      if (flip) list.push({ key: key + "<", bmp: bmp.flipped(), ox: bmp.w - ox, oy });
    };
    Object.entries(Sprites.sheet).forEach(([k, s]) => { if (!s.theme || s.theme === theme) put(k, s.bmp, s.ox, s.oy, true); });
    [0, 1].forEach((i) => {
      put("lamp." + i, Props.lamp(i));
      put("barrier." + i, Props.barrier(i));
      put("booth." + i, Props.phoneBooth(i));
      put("nettle." + i, Props.nettle(i));
    });
    [0, 1, 2].forEach((i) => put("tv." + i, Props.tvPane(i)));
    [0, 1, 2, 3].forEach((i) => put("van." + i, Props.van(i)));
    put("crate", Props.crate());
    put("slab", Props.craneSlab(56));
    put("gondola", Props.gondola());
    lv.ents.forEach((e) => {
      if (e.type === "tire") [[0, "n"], [1, "s"], [-1, "p"]].forEach(([q, n]) => put(`tire.${e.color}.${n}`, Props.tire(q, e.color)));
      if (e.type === "maluch") put("maluch", Props.maluch(e.lit, e.dark));
      if (e.type === "awning") [0, 2, 4, 6, -2].forEach((q) => put(`awning.${e.c1}.${q}`, Props.awning(e.w, e.c1, e.c2, q)));
    });
    if (winter()) ZimaView.atlas(put, lv);
    // pakowanie na polki, od najwyzszych
    const uniq = [...new Map(list.map((s) => [s.key, s])).values()].sort((a, b) => b.bmp.h - a.bmp.h);
    const W = 512;
    let x = 0;
    let y = 0;
    let row = 0;
    uniq.forEach((s) => {
      if (x + s.bmp.w > W) { x = 0; y += row + 1; row = 0; }
      s.x = x;
      s.y = y;
      x += s.bmp.w + 1;
      row = Math.max(row, s.bmp.h);
    });
    const bmp = new Bmp(W, y + row + 1);
    const map = {};
    uniq.forEach((s) => {
      bmp.blit(s.bmp, s.x, s.y);
      map[s.key] = { x: s.x, y: s.y, w: s.bmp.w, h: s.bmp.h, ox: s.ox, oy: s.oy };
    });
    atlas = { bmp, map, cv: {} };
  }

  function sheetFor(mode) {
    if (!atlas.cv[mode]) {
      let pal;
      if (mode === "flash") pal = Gfx.palette((c, i) => (i ? [255, 255, 255] : c));
      else {
        const [kind, step] = mode.split(".");
        pal = paletteFor(Number(step), kind === "actor" ? 0.55 : kind === "ui" ? 1 : 0);
      }
      atlas.cv[mode] = atlas.bmp.canvas(pal);
    }
    return atlas.cv[mode];
  }

  let actorMode = "actor.5";
  let worldMode = "world.5";

  /** Sprite z atlasu; x, y to punkt zaczepienia na ekranie. */
  function sprite(ctx, name, x, y, flip = false, mode = actorMode) {
    const s = atlas.map[flip ? name + "<" : name] || atlas.map[name];
    if (!s) throw new Error("Brak sprite'a: " + name);
    ctx.drawImage(sheetFor(mode), s.x, s.y, s.w, s.h, Math.round(x) - s.ox, Math.round(y) - s.oy, s.w, s.h);
  }

  /** Sprite bez pierwszych `from` wierszy - tak odrasta sopel. */
  function part(ctx, name, x, y, from) {
    const s = atlas.map[name];
    const h = s.h - from;
    if (h > 0) ctx.drawImage(sheetFor(actorMode), s.x, s.y + from, s.w, h, Math.round(x) - s.ox, Math.round(y) - s.oy, s.w, h);
  }

  // ======================= PLANSZA W KAWALKACH =============================

  function paintChunk(cv, bmp, i, step) {
    const w = Math.min(CHUNK, bmp.w - i * CHUNK);
    if (cv.width !== w) cv.width = w;
    if (cv.height !== bmp.h) cv.height = bmp.h;
    const ctx = cv.getContext("2d");
    const img = ctx.createImageData(w, bmp.h);
    const out = new Uint32Array(img.data.buffer);
    const lut = Gfx.packed(paletteFor(step, 0));
    for (let y = 0, o = 0; y < bmp.h; y++) {
      let k = y * bmp.w + i * CHUNK;
      for (let x = 0; x < w; x++) out[o++] = lut[bmp.d[k++]];
    }
    ctx.putImageData(img, 0, 0);
  }

  const hasChunk = (name, i, step) => !!chunks[name][i] && chunks[name][i].some((c) => c.step === step);

  /** Plotno kawalka; malowane w razie potrzeby na takim, ktore juz niepotrzebne. */
  function chunk(name, i, step) {
    const list = chunks[name][i] || (chunks[name][i] = []);
    let c = list.find((q) => q.step === step);
    if (!c) {
      c = list.find((q) => q.step !== shown && q.step !== coming);
      if (!c) { c = { cv: document.createElement("canvas") }; list.push(c); }
      c.step = step;
      paintChunk(c.cv, layers[name], i, step);
    }
    return c.cv;
  }

  /** Numery kawalkow na ekranie, z zapasem po bokach. */
  function chunksInView(cx, margin) {
    const n = Math.ceil(lv.w / CHUNK);
    return [Math.max(0, Math.floor(cx / CHUNK) - margin), Math.min(n - 1, Math.floor((cx + Stage.w) / CHUNK) + margin)];
  }

  function drawLayer(ctx, name, cx, cy) {
    const [a, b] = chunksInView(cx, 0);
    for (let i = a; i <= b; i++) ctx.drawImage(chunk(name, i, shown), i * CHUNK - cx, -cy);
  }

  // ======================= ZMIERZCH NA RATY ================================
  // Nowy odcien to milion pikseli do przeliczenia. Dzielimy to na porcje po
  // jednej na klatke, a na ekran zmiana trafia dopiero, gdy wszystko gotowe.

  let shown = -1;       // krok widoczny na ekranie
  let coming = -1;      // krok w przygotowaniu
  let jobs = [];
  let atOnce = true;    // po skoku kamery (nowa gra, obrot telefonu) bez czekania

  const actorStep = (step) => Math.round(step / 3) * 3;

  function toneJobs(step) {
    const list = Scenery.jobs((step / STEPS) * 3, Stage.h);
    list.push(() => sheetFor("world." + step), () => sheetFor("actor." + actorStep(step)));
    const [a, b] = chunksInView(cam.dx, 1);
    for (let i = a; i <= b; i++) LAYERS.forEach((name) => list.push(() => chunk(name, i, step)));
    return list;
  }

  function tone() {
    const want = stepOf(time);
    if (atOnce) {
      atOnce = false;
      coming = want;
      jobs = toneJobs(want);
      while (jobs.length) jobs.shift()();
    } else if (jobs.length) jobs.shift()();
    else if (want !== shown) { coming = want; jobs = toneJobs(want); return; }
    else { ahead(); return; }
    if (!jobs.length) {
      if (shown !== coming) delete atlas.cv["world." + shown];
      shown = coming;
      worldMode = "world." + shown;
      actorMode = "actor." + actorStep(shown);
      Scenery.show();
    }
  }

  /** W wolnej chwili maluje sasiedni kawalek, zanim kamera do niego dojedzie. */
  function ahead() {
    const [a, b] = chunksInView(cam.dx, 1);
    for (let i = a; i <= b; i++) for (const name of LAYERS) {
      if (!hasChunk(name, i, shown)) { chunk(name, i, shown); return; }
    }
  }

  // ======================= SWIATLO LATARNI =================================

  /** Stozek swiatla rastrowany w czterech poziomach. */
  function buildGlow() {
    const w = 96;
    const h = 92;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const half = 6 + (y / h) * 40;
        const d = Math.abs(x - w / 2) / half;
        let v = d < 1 ? (1 - y / h) * 0.75 * (1 - d * d) + 0.12 * (1 - d) : 0;
        const pool = 1 - Math.hypot((x - w / 2) / 44, (y - (h - 2)) / 7);
        v = Math.max(v, pool > 0 ? 0.25 + pool * 0.4 : 0);
        const q = v * 5;
        const lvl = Math.floor(q) + (q % 1 > Gfx.BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0);
        const o = (y * w + x) * 4;
        img.data[o] = 255; img.data[o + 1] = 214; img.data[o + 2] = 130; img.data[o + 3] = Math.min(255, lvl * 26);
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  // ======================= START ===========================================

  function init(level) {
    release();
    lv = level;
    theme = lv.info.theme;
    look = LOOKS[theme];
    Scenery.init(theme);
    layers = Level.paintAll(lv);
    bulbs = layers.lights;
    chunks = { back: [], front: [] };
    shown = -1;
    coming = -1;
    jobs = [];
    atOnce = true;
    buildAtlas();
    ["ui.0", "flash"].forEach(sheetFor);
    if (!glow) glow = buildGlow();
    reset();
  }

  /** Telefon ma malo pamieci na plotna, wiec poprzednia plansza oddaje swoje. */
  function release() {
    if (!chunks) return;
    const drop = (cv) => { cv.width = 0; cv.height = 0; };
    LAYERS.forEach((name) => chunks[name].forEach((list) => list && list.forEach((c) => drop(c.cv))));
    Object.values(atlas.cv).forEach(drop);
    chunks = null;
    atlas = null;
  }

  function reset() {
    sparrows = lv.sparrows.map(([x, y], i) => ({ x: x * T, y, home: x * T, t: i * 23, fly: 0, vx: 0, vy: 0, dir: i % 2 ? 1 : -1 }));
    lamps = lv.lamps.map((l) => ({ ...l, on: 0 }));
    runDist = 0;
    idleT = 0;
    cam.tilt = 0;
    ZimaView.reset();
    Scenery.star(null);
  }

  // ======================= KAMERA ==========================================

  const streetY = () => G - (Stage.h - floorH());
  const maxX = () => lv.w - 12 - Stage.w;

  /** Pozycja gracza na siatce pikseli; na plycie liczona wzgledem plyty. */
  function playerPx(p) {
    const s = p.ground;
    const x = s && s.period ? Math.round(s.x) + Math.round(p.x - s.x) : Math.round(p.x);
    return { x: x + 5, y: Math.round(p.y + p.h) };
  }

  function snap(w) {
    const p = w.player;
    cam.look = p.face * 24;
    cam.foot = p.y + p.h;
    cam.x = clampX(p.x + 5 + cam.look - Stage.w * 0.46);
    cam.y = targetY(p);
    cam.to = null;
    cam.off = Math.round(p.x + 5 - cam.x);
    place(w);
    atOnce = true;
  }

  const clampX = (x) => Math.max(8, Math.min(maxX(), x));

  function targetY(p) {
    // na sankach patrzymy w dol stoku, wiec Kuba jedzie wyzej na ekranie
    const base = Math.min(streetY(), cam.foot - Math.round(Stage.h * (0.67 - 0.2 * cam.tilt)));
    const top = p.y - Stage.h * 0.24;          // wysoki skok ciagnie kamere w gore
    const bottom = p.y + p.h - Stage.h * 0.78; // a spadanie w dol
    return Math.min(streetY(), Math.max(bottom, Math.min(base, top)));
  }

  function follow(w) {
    const p = w.player;
    if (cam.to) {
      cam.x += (clampX(cam.to.x) - cam.x) * (cam.to.k || 0.05);
      cam.y += (cam.to.y - cam.y) * (cam.to.k || 0.05);
    } else if (w.state !== "dead") {
      const want = p.face * 26 + p.vx * 14;
      cam.look += (want - cam.look) * 0.045;
      const tx = clampX(p.x + 5 + cam.look - Stage.w * 0.46);
      cam.x += (tx - cam.x) * 0.16;
      if (p.ground) cam.foot = p.y + p.h;
      cam.tilt += ((p.ride ? 1 : 0) - cam.tilt) * 0.05;
      const ty = targetY(p);
      const gap = ty - cam.y;
      const falling = p.vy > 3 && gap > 0;
      cam.y += gap * (falling ? 0.2 : 0.09);
    }
    place(w);
  }

  /**
   * Zaokraglanie z histereza: kamera i postac przesuwaja sie w tych samych
   * klatkach, wiec bohater nie drzy o piksel w te i z powrotem.
   */
  function place(w) {
    const px = playerPx(w.player).x;
    const off = px - cam.x;
    if (cam.to) cam.off = Math.round(off);
    else if (Math.abs(off - cam.off) > 0.8) cam.off = Math.round(off);
    cam.dx = px - cam.off;
    cam.dy = Math.round(cam.y);
  }

  // ======================= KROK ANIMACJI ===================================

  function update(w, moving) {
    frame++;
    const p = w.player;
    if (moving) follow(w);
    if (p.ground && Math.abs(p.vx) > 0.2) { runDist += Math.abs(p.vx); idleT = 0; } else if (p.ground) idleT++;
    const px = p.x + 5;
    sparrows.forEach((s) => {
      s.t++;
      if (s.fly) {
        s.fly++;
        s.x += s.vx;
        s.y += s.vy;
        s.vy = Math.max(-1.9, s.vy - 0.02);
      } else if (w.state === "play" && Math.abs(s.x - px) < 46 && Math.abs(s.y - p.y - 20) < 60) {
        s.fly = 1;
        s.dir = s.x > px ? 1 : -1;
        s.vx = s.dir * (1.1 + (s.t % 7) * 0.12);
        s.vy = -1 - (s.t % 5) * 0.12;
        if (s.t % 2) Sound.play("chirp");
      } else if (s.t % 97 === 0) { s.dir = -s.dir; } else if (s.t % 41 < 6) s.x = Math.max(s.home - 14, Math.min(s.home + 14, s.x + s.dir * 0.7));
    });
    lamps.forEach((l, i) => {
      if (l.on) l.on++;
      else if (time > (winter() ? 0.95 : 1.28) + (i % 3) * 0.12) l.on = 1;
    });
    if (winter()) ZimaView.update(w);
    else if (frame % 46 === 0) Fx.leaf(cam.dx + Math.random() * (Stage.w + 80), cam.dy - 6, -0.35 - Math.random() * 0.4);
  }

  // ======================= RYSOWANIE =======================================

  function draw(ctx, w, opt = {}) {
    const W = Stage.w;
    const H = Stage.h;
    tone();
    const sh = Fx.offset();
    const cx = cam.dx + sh.x;
    const cy = cam.dy + sh.y;
    Scenery.draw(ctx, W, H, cam.dx, streetY() - cam.dy, H - floorH(), frame, time);
    if (winter()) ZimaView.snowfall(ctx, false);
    drawLayer(ctx, "back", cx, cy);

    const seen = (x, m = 90) => x > cx - m && x < cx + W + m;
    lamps.forEach((l) => { if (seen(l.x)) sprite(ctx, lampLit(l) ? "lamp.1" : "lamp.0", l.x - cx, l.y - 92 - cy, false, worldMode); });
    sparrows.forEach((s) => { if (seen(s.x, 20) && s.y > cy - 20) sprite(ctx, s.fly ? "sparrow.fly" + (1 + ((s.t >> 2) % 2)) : s.t % 60 < 14 ? "sparrow.peck" : "sparrow.sit", s.x - cx, s.y - cy, s.dir < 0); });
    w.plats.forEach((p) => { if (seen(p.x, 120)) drawPlat(ctx, p, cx, cy); });
    w.ents.forEach((e) => { if (seen(e.x, 130)) drawFixture(ctx, w, e, cx, cy); });
    w.crates.forEach((c) => { if (!c.broken && seen(c.x)) sprite(ctx, look.crate, c.x - cx, c.y - cy, false, worldMode); });
    const hint = opt.hints && hintAt(w);
    if (hint) drawHint(ctx, hint, cx, cy);
    w.caps.forEach((c) => { if (!c.got && seen(c.x, 10)) sprite(ctx, capFrame(c.x), c.x - cx, c.y - cy + (Math.floor(frame / 16 + c.x / 24) % 2)); });
    w.items.forEach((it) => {
      if (it.t > 400 && it.t % 8 < 4) return;
      if (it.type === "cap") sprite(ctx, capFrame(it.t * 3), it.x - cx, it.y - 5 - cy);
      else sprite(ctx, look.drink, it.x - cx, it.y - cy + (it.vy === 0 ? Math.round(Math.sin(frame * 0.1)) - 1 : 0));
    });
    w.ents.forEach((e) => { if (seen(e.x)) drawActor(ctx, w, e, cx, cy); });
    if (opt.overlay) opt.overlay(ctx, cx, cy);
    if (!opt.hideHero) drawHero(ctx, w, cx, cy, opt.pose);
    if (winter()) {
      w.balls.forEach((b) => ZimaView.ball(ctx, b, cx, cy));
      w.ents.forEach((e) => { if (e.type === "para" && seen(e.x)) ZimaView.steam(ctx, e, Math.round(e.x) - cx, e.y - cy, true); });
      ZimaView.water(ctx, lv, cx, cy);
    }
    w.pots.forEach((q) => {
      sprite(ctx, "pot", q.x - cx, q.y - cy);
      if (q.vy > 1.5) { ctx.fillStyle = "rgba(255,248,236,.5)"; ctx.fillRect(Math.round(q.x - cx - 4), Math.round(q.y - cy - 16), 1, 7); ctx.fillRect(Math.round(q.x - cx + 3), Math.round(q.y - cy - 19), 1, 9); }
    });
    Fx.draw(ctx, cx, cy);
    drawLayer(ctx, "front", cx, cy);
    if (bulbs.length) ZimaView.lights(ctx, bulbs, cx, cy);
    lights(ctx, w, cx, cy);
    if (winter()) ZimaView.snowfall(ctx, true);
    Fx.drawText(ctx, cx, cy, W, Stage.inset);
  }

  const lampLit = (l) => l.on > 34 || (l.on > 0 && [1, 0, 0, 1, 0, 1, 1, 0][(l.on >> 2) % 8] === 1);
  const COIN_SEQ = ["a", "a", "a", "b", "c", "d", "d", "c", "b"];
  const capFrame = (seed) => look.coin + "." + COIN_SEQ[Math.floor(frame / 6 + seed / 40) % COIN_SEQ.length];

  function lights(ctx, w, cx, cy) {
    ctx.globalCompositeOperation = "lighter";
    const night = Math.max(0, Math.min(1, (time - 1.1) / 1.4));
    lamps.forEach((l) => {
      if (!lampLit(l) || l.x < cx - 90 || l.x > cx + Stage.w + 60) return;
      ctx.globalAlpha = 0.3 + night * 0.45;
      ctx.drawImage(glow, Math.round(l.x + 18 - 48 - cx), l.y - 86 - cy);
    });
    w.ents.forEach((e) => {
      if (e.type !== "checkpoint" || !e.on) return;
      ctx.globalAlpha = 0.12 + night * 0.2;
      ctx.drawImage(glow, 0, 20, 96, 72, Math.round(e.x - 48 - cx), e.y - 60 - cy, 96, 62);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function drawPlat(ctx, p, cx, cy) {
    const x = Math.round(p.x) - cx;
    const y = Math.round(p.y) - cy;
    const pal = paletteFor(shown, 0);
    if (p.kind === "kra") ZimaView.plat(ctx, p, x, y);
    else if (p.kind === "slab") {
      // zawiesia i lina zurawia
      const mid = x + (p.w >> 1);
      ctx.fillStyle = Gfx.css(pal, C.ink);
      for (let i = 0; i < 34; i++) {
        const k = i / 34;
        ctx.fillRect(Math.round(mid + (x + 7 - mid) * k), y - 36 + i, 1, 1);
        ctx.fillRect(Math.round(mid + (x + p.w - 7 - mid) * k), y - 36 + i, 1, 1);
      }
      ctx.fillRect(mid - 1, -1, 1, y - 44);
      ctx.fillRect(mid + 1, -1, 1, y - 44);
      ctx.fillRect(mid - 4, y - 46, 9, 10);
      ctx.fillStyle = Gfx.css(pal, C.yellow);
      ctx.fillRect(mid - 3, y - 45, 7, 8);
      ctx.fillStyle = Gfx.css(pal, C.ink);
      ctx.fillRect(mid - 1, y - 43, 3, 4);
      sprite(ctx, "slab", x, y - 2, false, worldMode);
    } else {
      ctx.fillStyle = Gfx.css(pal, C.ink);
      const top = p.top - cy;
      [4, 43].forEach((dx) => ctx.fillRect(x + dx, top, 1, y - top));
      ctx.fillRect(x + 1, top - 3, 6, 4);
      ctx.fillRect(x + 41, top - 3, 6, 4);
      sprite(ctx, "gondola", x, y, false, worldMode);
    }
  }

  /** Rzeczy, ktore naleza do otoczenia. */
  function drawFixture(ctx, w, e, cx, cy) {
    const x = Math.round(e.x) - cx;
    const y = Math.round(e.y) - cy;
    switch (e.type) {
      case "barrier":
        sprite(ctx, (frame + e.id * 11) % 44 < 22 ? "barrier.1" : "barrier.0", x, y - 26, false, worldMode);
        break;
      case "tire":
        sprite(ctx, `tire.${e.color}.${e.spring > 10 ? "s" : e.spring > 4 ? "p" : "n"}`, x - 16, y - 21, false, worldMode);
        break;
      case "awning": {
        const s = e.spring;
        sprite(ctx, `awning.${e.c1}.${s > 12 ? 4 : s > 9 ? 6 : s > 7 ? 2 : s > 3 ? -2 : 0}`, x, y, false, worldMode);
        break;
      }
      case "van": {
        const s = e.spring;
        sprite(ctx, `van.${s > 11 ? 2 : s > 7 ? 3 : s > 3 ? 1 : 0}`, x, y - 56, false, worldMode);
        break;
      }
      case "maluch": {
        sprite(ctx, "maluch", x, y - 27 + (e.squash > 3 ? 1 : 0), false, worldMode);
        if (e.alarm > 1 && frame % 20 < 10) {
          ctx.fillStyle = Gfx.HEX[C.lampL];
          ctx.fillRect(x + 48, y - 16, 4, 4);
          ctx.fillRect(x - 1, y - 16, 3, 4);
        }
        break;
      }
      case "nettle":
        sprite(ctx, (frame + e.id * 9) % 60 < 30 ? "nettle.0" : "nettle.1", x - 1, y - 20, false, worldMode);
        break;
      case "checkpoint": {
        const ring = e.on && e.ringT > 0 && e.ringT % 4 < 2 ? 1 : 0;
        if (e.ringT > 0) e.ringT--;
        sprite(ctx, e.on ? "booth.1" : "booth.0", x - 12 + ring, y - 48, false, worldMode);
        break;
      }
      case "para":
        ZimaView.steam(ctx, e, x, y, false);
        break;
      default:
    }
  }

  function drawActor(ctx, w, e, cx, cy) {
    const x = Math.round(e.x) - cx;
    const y = Math.round(e.y) - cy;
    switch (e.type) {
      case "pigeon":
        if (e.state === "flee") {
          if (e.gone < 200) sprite(ctx, e.gone < 14 ? "pigeon.hit" : (e.gone >> 2) % 2 ? "pigeon.fly1" : "pigeon.fly2", x, y, e.vx < 0);
        } else sprite(ctx, e.state === "peck" ? ((e.t >> 3) % 2 ? "pigeon.peck" : "pigeon.walk1") : (e.t >> 3) % 2 ? "pigeon.walk1" : "pigeon.walk2", x, y, e.dir < 0);
        break;
      case "wasp":
        if (e.skin) {
          if (e.alive || e.gone < 60) sprite(ctx, `${e.skin}.${e.alive ? (frame % 16 < 8 ? "a" : "b") : "hit"}`, x, y, e.dir < 0);
        } else if (e.alive || e.gone < 60) sprite(ctx, e.alive && frame % 4 < 2 ? "wasp.a" : "wasp.b", x, y, e.dir < 0);
        break;
      case "dres":
        drawDres(ctx, e, x, y);
        break;
      case "granny": {
        const up = e.state === "raise";
        const look = w.player.x > e.x;
        sprite(ctx, up ? "granny.raise" : "granny.look", x, y, look);
        if (up) sprite(ctx, "pot", x + (e.t % 6 < 3 ? 0 : 1), y - 20 + Math.max(0, 6 - e.t));
        break;
      }
      case "mum":
        if (!e.away) sprite(ctx, (frame >> 3) % 2 ? "mum.a" : "mum.b", x, y);
        break;
      case "jamnik":
        sprite(ctx, (e.skin || "jamnik") + ((frame >> (e.happy ? 2 : 4)) % 2 ? ".a" : ".b"), x, y, w.player.x < e.x);
        break;
      case "treasure":
        if (!e.alive) break;
        {
          const bob = Math.round(Math.sin(frame * 0.07) * 2);
          for (let i = 0; i < 6; i++) {
            const a = frame * 0.03 + (i / 6) * Math.PI * 2;
            const r = 15 + Math.round(Math.sin(frame * 0.09 + i) * 1.5);
            ctx.fillStyle = Gfx.HEX[i % 2 ? C.yellow : C.white];
            const q = (frame + i * 9) % 30 < 15 ? 2 : 1;
            ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + bob + Math.sin(a) * r * 0.8), q, q);
          }
          sprite(ctx, e.kind, x, y + bob, false, "ui.0");
        }
        break;
      default:
        if (winter()) ZimaView.actor(ctx, w, e, x, y);
    }
  }

  function stars(ctx, x, y) {
    for (let i = 0; i < 3; i++) {
      const a = frame * 0.12 + (i / 3) * Math.PI * 2;
      const sx = Math.round(x + Math.cos(a) * 10);
      const sy = Math.round(y + Math.sin(a) * 3);
      ctx.fillStyle = Gfx.HEX[C.ink];
      ctx.fillRect(sx - 2, sy - 1, 5, 3);
      ctx.fillRect(sx - 1, sy - 2, 3, 5);
      ctx.fillStyle = Gfx.HEX[C.yellow];
      ctx.fillRect(sx - 1, sy, 3, 1);
      ctx.fillRect(sx, sy - 1, 1, 3);
    }
  }

  function drawDres(ctx, e, x, y) {
    const flip = e.dir < 0;
    if (e.state === "down") {
      if (e.gone > 150 || (e.gone > 100 && e.gone % 8 < 4)) return;
      sprite(ctx, look.dres + "down", x, y, flip);
      stars(ctx, x + (flip ? -9 : 9), y - 18);
      return;
    }
    const hat = e.hp > 1;
    const calm = look.dres + (hat ? "cap." : "bare.");
    const mad = look.dres + (hat ? "madcap." : "mad.");
    if (e.state === "stun") {
      sprite(ctx, calm + "a", x, y, flip, e.t < 5 ? "flash" : actorMode);
      if (e.t > 5) stars(ctx, x, y - 32);
    } else if (e.state === "alert") {
      sprite(ctx, mad + "a", x + (e.t % 4 < 2 ? 1 : 0), y - (e.t < 6 ? 2 : 0), flip);
      Font.draw(ctx, "!", x - 3, y - 46 - Math.min(4, e.t), { color: C.red, outline: C.white });
    } else if (e.state === "charge") sprite(ctx, mad + ((e.t >> 2) % 2 ? "r1" : "r2"), x, y, flip);
    else if (e.state === "pant") sprite(ctx, mad + ((e.t >> 3) % 2 ? "a" : "b"), x, y, flip);
    else sprite(ctx, calm + ((e.t >> 3) % 2 ? "a" : "b"), x, y, flip);
  }

  function heroPose(w) {
    const p = w.player;
    if (w.state === "dead" || p.hurt > 0) return "hurt";
    if (p.yo && p.yo.t < 18) return p.ground ? "throw" : "throwAir";
    if (!p.ground) return p.vy < 0.6 ? "jump" : "fall";
    if (p.skid > 0) return "skid";
    if (winter() && ZimaView.pose()) return ZimaView.pose();
    if (Math.abs(p.vx) > 0.25) return "run" + (1 + (Math.floor(runDist / 7.5) % 6));
    if (p.landT < 6) return "idle2";
    if (idleT % 170 > 160) return "blink";
    return (idleT >> 5) % 2 ? "idle2" : "idle1";
  }

  function drawHero(ctx, w, cx, cy, pose) {
    const p = w.player;
    if (w.state === "play" && p.inv > 0 && (p.inv >> 2) % 2 && !pose) return;
    const at = playerPx(p);
    const x = at.x - cx;
    let y = at.y - cy;
    if (w.state === "dead" && w.how === "woda") {
      // wpadl do stawu: wystaje do pasa i szczeka zebami
      y = G + 22 - Math.min(9, w.stateT) + Math.round(Math.sin(frame * 0.12)) - cy;
      pose = "brr";
    }
    if (p.yo) {
      // sznurek jojo ma lekki zwis
      const hx = x + p.yo.dir * 9;
      const hy = y - 9;
      const yx = Math.round(p.yo.x) - cx;
      const yy = Math.round(p.yo.y) - cy;
      const n = Math.abs(yx - hx);
      ctx.fillStyle = Gfx.HEX[C.white];
      for (let i = 0; i < n; i++) {
        const k = i / Math.max(1, n);
        ctx.fillRect(hx + i * p.yo.dir, Math.round(hy + (yy - hy) * k + Math.sin(k * Math.PI) * 1.4), 1, 1);
      }
      sprite(ctx, "yoyo", yx, yy, frame % 6 < 3, "ui.0");
    }
    const mode = w.state === "play" && (p.hurt > 14 || (p.ride && p.inv > 96)) ? "flash" : actorMode;
    if (winter()) ZimaView.carp(ctx, w, x, y, pose);
    if (p.ride) ZimaView.sled(ctx, p, x, y, mode);
    else sprite(ctx, look.hero + (pose || heroPose(w)), x, y, p.face < 0, mode);
  }

  /** Podpowiedz obowiazujaca w tym miejscu planszy (albo nic). */
  function hintAt(w) {
    if (w.state !== "play") return null;
    const px = w.player.x + 5;
    return lv.hints.find((h) => px > h.x0 - 30 && px < h.x1 + 10) || null;
  }

  function drawHint(ctx, h, cx, cy) {
    const x = (h.x0 + h.x1) / 2 - cx;
    // gdy kamera zjezdza w dol, napis zostaje pod zegarem
    const y = Math.max(32, h.y - cy) + Math.round(Math.sin(frame * 0.08) * 1.5);
    Font.draw(ctx, h.text, x, y, { align: 0.5, color: C.yellow });
    const key = Input.touchUi ? { move: "▶" }[h.btn] : { move: "◀ ▶", jump: "SPACJA", yo: "X" }[h.btn];
    if (key) Font.draw(ctx, key, x, y + 12, { align: 0.5 });
  }

  ZimaView.init({
    sprite, part, stars, cam,
    css: (c) => Gfx.css(paletteFor(shown, 0), c),
    get frame() { return frame; },
    get time() { return time; },
    get world() { return worldMode; },
  });

  return {
    init, reset, snap, update, draw, sprite, cam, streetY, playerPx, hintAt,
    get look() { return look; },
    get time() { return time; },
    set time(v) { time = v; },
    get frame() { return frame; },
    get lamps() { return lamps; },
  };
})();
