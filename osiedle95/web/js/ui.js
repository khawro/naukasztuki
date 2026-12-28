/*
 * Wszystko, co lezy na szybie: licznik, zegarek, guziki dotykowe, tytul,
 * pauza i dzienniczek z ocena. Rysowane tym samym fontem i ta sama paleta
 * co gra, tylko bez zmierzchu.
 */

const Ui = (() => {
  const { Bmp, C } = Gfx;
  const col = (c) => Gfx.HEX[c];
  const K = "#130a24";

  let info = null;            // opis biezacej planszy: teksty, skarby, zegar
  const use = (i) => { info = i; };

  let hits = [];              // aktywne pola menu: { id, x, y, w, h }
  const bumps = { caps: 0, hp: 0, tr: 0, clock: 0 };
  const bump = (k) => { bumps[k] = 10; };

  function update() {
    Object.keys(bumps).forEach((k) => { if (bumps[k] > 0) bumps[k]--; });
  }

  const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = typeof c === "number" ? col(c) : c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  /** Ramka ze scietymi rogami, z jasna gorna krawedzia. */
  function panel(ctx, x, y, w, h, fill, light) {
    rect(ctx, x + 1, y, w - 2, h, K);
    rect(ctx, x, y + 1, w, h - 2, K);
    rect(ctx, x + 1, y + 1, w - 2, h - 2, fill);
    if (light !== undefined) rect(ctx, x + 1, y + 1, w - 2, 1, light);
  }

  const text = (ctx, s, x, y, opt) => Font.draw(ctx, s, x, y, opt);

  // ======================= HUD =============================================

  function clockText(clock) {
    const sec = World.SECONDS - Math.max(0, Math.ceil(clock / 60));
    if (sec >= World.SECONDS) return info.clock.end;
    const m = info.clock.from + Math.floor(sec / 60);
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }

  function hud(ctx, w, frame) {
    const W = Stage.w;
    const { l, r, t } = Stage.inset;
    const y = 5 + t;
    const x = Math.max(6, l);
    for (let i = 0; i < World.MAX_HP; i++) {
      const on = i < w.player.hp;
      const hop = bumps.hp > 0 && i === w.player.hp ? -1 : 0;
      const beat = on && w.player.hp === 1 && frame % 40 < 6 ? -1 : 0;
      View.sprite(ctx, on ? "heart" : "heart.empty", x + i * 11, y + hop + beat, false, "ui.0");
    }
    const cx = x + World.MAX_HP * 11 + 9;
    View.sprite(ctx, View.look.coin + (bumps.caps > 6 ? ".b" : ".a"), cx, y + 4 - (bumps.caps > 5 ? 1 : 0), false, "ui.0");
    text(ctx, "×" + w.stats.caps, cx + 7, y, { color: bumps.caps > 4 ? C.yellow : C.white });

    // zegarek elektroniczny z melodyjka
    const late = w.clock <= 60 * 60;
    const s = clockText(w.clock);
    const cw = 72;
    const jig = late && w.clock % 60 > 52 ? 1 : 0;
    const zx = Math.round(W / 2 - cw / 2);
    panel(ctx, zx, y - 3 + jig, cw, 14, late ? C.redD : C.ink2, late ? C.red : C.violet);
    text(ctx, s, zx + 5, y + jig, { color: late ? (w.clock % 30 < 20 ? C.white : C.yellow) : C.lime, outline: 0 });

    // skarby i pauza
    const px = Input.btn.pause.x;
    const tx = px - 14 - 3 * 18;
    info.loot.forEach(([name], i) => {
      const got = w.stats.treasures[i];
      const sx = tx + i * 18 + 8;
      const sy = y + 4 - (bumps.tr > 5 && got ? 1 : 0);
      if (got) View.sprite(ctx, name, sx, sy, false, "ui.0");
      else {
        // puste miejsce na skarb: ramka widoczna i na dziennym, i na nocnym niebie
        ctx.globalAlpha = 0.85;
        panel(ctx, sx - 7, sy - 6, 15, 13, C.ink2, C.violet);
        ctx.globalAlpha = 1;
        text(ctx, "?", sx - 1, sy - 3, { color: C.lilacL, outline: 0, align: 0.3, kind: "micro" });
      }
    });
    ctx.globalAlpha = 0.85;
    panel(ctx, px - 8, y - 3, 17, 15, C.violetD, C.lilac);
    rect(ctx, px - 4, y + 1, 3, 7, C.white);
    rect(ctx, px + 2, y + 1, 3, 7, C.white);
    ctx.globalAlpha = 1;
  }

  // ======================= GUZIKI DOTYKOWE =================================

  const pads = {};
  /** Okragly guzik w dwoch stanach; rysunek raz, potem z pamieci. */
  function padArt(id, r, down) {
    const key = id + r + (down ? "d" : "u");
    if (pads[key]) return pads[key];
    const s = r * 2 + 3;
    const b = new Bmp(s, s + 3);
    const [top, side, mark] = { left: [C.violet, C.violetD, C.white], right: [C.violet, C.violetD, C.white], jump: [C.teal, C.tealD, C.white], yo: [C.pink, C.magenta, C.white] }[id];
    const dy = down ? 2 : 0;
    b.disc(r + 1, r + 3, r, K0).disc(r + 1, r + 2, r - 1, side);
    b.disc(r + 1, r + 1 + dy, r, K0).disc(r + 1, r + 1 + dy, r - 1, top);
    const c = r + 1;
    const m = r + 1 + dy;
    if (id === "left" || id === "right") {
      const d = id === "left" ? -1 : 1;
      for (let i = 0; i < 9; i++) b.rect(c + d * (5 - i), m - i, 1, i * 2 + 1, mark);
    } else if (id === "jump") {
      for (let i = 0; i < 8; i++) b.rect(c - i, m - 10 + i, i * 2 + 1, 1, mark);
      b.rect(c - 3, m - 2, 7, 5, mark);
      Font.stamp(b, "SKOK", c - 7, m + 6, mark, "micro");
    } else {
      b.disc(c, m - 4, 5, K0).disc(c, m - 4, 4, C.yellow).disc(c, m - 4, 1, C.magenta);
      Font.stamp(b, "JOJO", c - 7, m + 5, mark, "micro");
    }
    pads[key] = b.canvas(Gfx.BASE);
    return pads[key];
  }
  const K0 = C.ink;

  function controls(ctx, hint, frame) {
    if (!Input.touchUi) return;
    ["left", "right", "yo", "jump"].forEach((id) => {
      const b = Input.btn[id];
      const down = Input.held[id];
      const lit = (hint === "move" && id === "right") || hint === id;
      ctx.globalAlpha = down ? 0.95 : lit && frame % 30 < 18 ? 1 : 0.62;
      const art = padArt(id, b.r, down);
      ctx.drawImage(art, Math.round(b.x - b.r - 1), Math.round(b.y - b.r - 1));
      ctx.globalAlpha = 1;
      if (lit) {
        const r = b.r + 3 + Math.floor((frame % 30) / 5);
        ctx.globalAlpha = 1 - (frame % 30) / 34;
        ctx.fillStyle = col(C.yellow);
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          ctx.fillRect(Math.round(b.x + Math.cos(a) * r), Math.round(b.y + Math.sin(a) * r), 2, 2);
        }
        ctx.globalAlpha = 1;
      }
    });
  }

  // ======================= LOGO ============================================

  const BANDS = [C.white, C.lampL, C.yellow, C.yellow, C.amber, C.orange, C.pink, C.magenta];
  const letters = {};
  /** Litera powiekszona 4x, z gradientem w pasy i grubym bokiem 3D. */
  function letter(ch, scale, bands = BANDS) {
    const key = ch + scale + bands[0];
    if (letters[key]) return letters[key];
    const src = new Bmp(12, 12);
    Font.stamp(src, ch, 2, 3, 1, "big");
    const big = new Bmp(12 * scale, 12 * scale);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (src.at(x, y)) big.rect(x * scale, y * scale, scale, scale, bands[Math.max(0, Math.min(bands.length - 1, y - 3))]);
    // podzial pasa na pol: przejscie rastrowe
    for (let y = 0; y < big.h - 1; y++) for (let x = 0; x < big.w; x++) {
      const a = big.at(x, y);
      const row = Math.floor(y / scale) - 3;
      if (a && row >= 0 && row < bands.length - 1 && y % scale === scale - 1 && (x + y) % 2) big.px(x, y, bands[row + 1]);
    }
    const out = new Bmp(big.w + 8, big.h + 8);
    const depth = Math.max(2, scale);
    for (let d = depth; d >= 1; d--) {
      const c = d === depth ? C.purpleD : C.purple;
      for (let y = 0; y < big.h; y++) for (let x = 0; x < big.w; x++) if (big.at(x, y)) out.px(x + 2 + d, y + 2 + d, c);
    }
    const face = new Bmp(out.w, out.h);
    face.blit(big, 2, 2);
    const edge = new Bmp(out.w, out.h);
    edge.blit(face, 0, 0).outline(K0);
    out.outline(K0);
    out.blit(edge, 0, 0);
    letters[key] = { cv: out.canvas(Gfx.BASE), scale };
    return letters[key];
  }

  function bigWord(ctx, word, cx, y, scale, t, wave = 1, bands) {
    const step = 8 * scale;
    const x0 = Math.round(cx - (word.length * step) / 2);
    [...word].forEach((ch, i) => {
      const art = letter(ch, scale, bands);
      const age = t - i * 4;
      let dy = 0;
      if (age < 26) dy = age < 0 ? -200 : -Math.round(Math.abs(Math.cos((age / 26) * Math.PI * 1.5)) * (1 - age / 26) * 70);
      else dy = Math.round(Math.sin(t * 0.05 - i * 0.6) * 1.6 * wave);
      ctx.drawImage(art.cv, x0 + i * step - 2 * scale - 1, Math.round(y + dy) - 3 * scale - 2);
    });
    return { x0, w: word.length * step };
  }

  // Ksztalty w stylu "Memphis", obowiazkowe na kazdym zeszycie z lat 90.
  const SHAPES = [
    ["tri", -148, 10, C.teal], ["zig", -128, 44, C.pink], ["dot", 150, 4, C.yellow], ["zig", 118, 52, C.teal],
    ["plus", -106, -6, C.yellow], ["tri", 132, 28, C.pink], ["dot", -152, 40, C.purple], ["plus", 98, -8, C.cyan],
  ];
  function shapes(ctx, cx, y, t) {
    SHAPES.forEach(([kind, dx, dy, c], i) => {
      const x = Math.round(cx + dx * Math.min(1, Stage.w / 340));
      const yy = Math.round(y + dy + Math.sin(t * 0.03 + i * 1.7) * 3);
      const put = (px, py, w, h) => { rect(ctx, px - 1, py - 1, w + 2, h + 2, K); };
      const cells = [];
      if (kind === "tri") for (let k = 0; k < 9; k++) cells.push([x - k, yy + k, 2, 2], [x + k, yy + k, 2, 2], [x - 8 + k * 2, yy + 8, 2, 2]);
      else if (kind === "zig") for (let k = 0; k < 20; k++) cells.push([x + k, yy + Math.abs((k % 8) - 4), 2, 2]);
      else if (kind === "dot") cells.push([x - 3, yy - 5, 7, 11], [x - 5, yy - 3, 11, 7]);
      else cells.push([x - 5, yy - 1, 11, 3], [x - 1, yy - 5, 3, 11]);
      cells.forEach((q) => put(...q));
      cells.forEach(([a, b, w, h]) => rect(ctx, a, b, w, h, c));
      if (kind === "dot") rect(ctx, x - 3, yy - 3, 3, 2, C.white);
    });
  }

  // ======================= EKRANY ==========================================

  function title(ctx, t, best, hint) {
    const W = Stage.w;
    const H = Stage.h;
    const { l, r } = Stage.inset;
    const cx = Math.round((l + W - r) / 2);
    const y = Math.max(20, Math.round(H * 0.15));
    shapes(ctx, cx, y, t);
    const { x0, w } = bigWord(ctx, "OSIEDLE", cx - 14, y, 4, t);
    // plakietka z rocznikiem
    if (t > 40) {
      const pop = t < 48 ? (48 - t) * 2 : 0;
      const bx = x0 + w + 12;
      const by = y + 15 - pop;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + t * 0.01;
        rect(ctx, bx + Math.cos(a) * 17 - 3, by + Math.sin(a) * 17 - 3, 7, 7, K);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + t * 0.01;
        rect(ctx, bx + Math.cos(a) * 17 - 2, by + Math.sin(a) * 17 - 2, 5, 5, C.pink);
      }
      ctx.fillStyle = col(C.pink);
      for (let yy = -16; yy <= 16; yy++) { const half = Math.floor(Math.sqrt(272 - yy * yy)); ctx.fillRect(bx - half, by + yy, half * 2 + 1, 1); }
      const b = letter("9", 2, YEAR);
      const c = letter("5", 2, YEAR);
      text(ctx, "'", bx - 15, by - 9, { color: C.white });
      ctx.drawImage(b.cv, bx - 17, by - 16);
      ctx.drawImage(c.cv, bx - 1, by - 16);
    }
    if (t > 52) text(ctx, info.goal, cx, y + 39, { align: 0.5, color: C.white });
    if (t > 70) {
      const msg = Input.touchUi ? "DOTKNIJ, ABY ZACZĄĆ" : "NACIŚNIJ SPACJĘ";
      if (t % 60 < 42) text(ctx, msg, cx, H - 34, { align: 0.5, color: C.yellow });
      if (best) text(ctx, `REKORD: OCENA ${best.grade}  PUNKTY ${best.score}`, cx, H - 16, { align: 0.5, kind: "micro", color: C.lilacL });
      else if (hint) text(ctx, hint, cx, H - 16, { align: 0.5, kind: "micro", color: C.lilacL });
    }
  }
  const YEAR = [C.white, C.white, C.lampL, C.yellow, C.yellow, C.amber, C.orange];

  /** Wielki napis na srodku na chwile (START, HURA, SZYBCIEJ). */
  function shout(ctx, s, t, life, color = C.yellow, at = 0.3) {
    const W = Stage.w;
    const scale = s.length * 24 < W - 40 ? 3 : 2;
    const k = t < 8 ? (8 - t) * (W / 9) : t > life - 8 ? -(t - life + 8) * (W / 9) : 0;
    bigWord(ctx, s, W / 2 + k, Math.round(Stage.h * at), scale, 200 + t, 0.6, color === C.red ? [C.white, C.lampL, C.yellow, C.orange, C.red, C.red, C.redD] : undefined);
  }

  /** Pasek z nazwa znalezionego skarbu. */
  function banner(ctx, icon, line1, line2, t, life) {
    const W = Stage.w;
    const w = Math.max(Font.width(line1), Font.width(line2, "micro")) + 46;
    const slide = t < 10 ? (10 - t) * 6 : t > life - 10 ? (t - life + 10) * 6 : 0;
    const x = Math.round((W - w) / 2);
    const y = 24 - slide;
    panel(ctx, x, y, w, 28, C.purpleD, C.purple);
    rect(ctx, x + 1, y + 25, w - 2, 2, C.pink);
    View.sprite(ctx, icon, x + 17, y + 13 + (t % 16 < 8 ? 0 : -1), false, "ui.0");
    text(ctx, line2, x + 34, y + 5, { kind: "micro", color: C.cyan, outline: 0 });
    text(ctx, line1, x + 34, y + 14, { color: C.yellow });
  }

  function dim(ctx, level = 0.55) {
    ctx.fillStyle = `rgba(19,10,36,${level})`;
    ctx.fillRect(0, 0, Stage.w, Stage.h);
  }

  /** Guzik z napisem; zapamietuje swoje pole dla hit(). */
  function button(ctx, id, label, x, y, w, h, hot) {
    panel(ctx, x, y, w, h, hot ? C.magenta : C.violetD, hot ? C.pink : C.violet);
    text(ctx, label, x + w / 2, y + Math.round((h - 6) / 2), { align: 0.5, color: hot ? C.white : C.lilacL });
    hits.push({ id, x: x - 2, y: y - 2, w: w + 4, h: h + 4 });
  }

  function menu(ctx, heading, items, t, sel) {
    const W = Stage.w;
    const H = Stage.h;
    dim(ctx, 0.62);
    const bw = 172;
    const bh = 22;
    const gap = 4;
    const total = items.length * (bh + gap) + 30;
    let y = Math.max(8, Math.round((H - total) / 2) + 2);
    bigWord(ctx, heading, W / 2, y, 2, 200 + t, 1);
    y += 25;
    hits = [];
    items.forEach(([id, label], i) => {
      button(ctx, id, label, Math.round((W - bw) / 2), y, bw, bh, i === sel);
      y += bh + gap;
    });
  }

  function hit(p) {
    const h = hits.find((q) => p.x >= q.x && p.x < q.x + q.w && p.y >= q.y && p.y < q.y + q.h);
    return h ? h.id : null;
  }

  // ======================= WYBOR PLANSZY ===================================

  const PIC = { w: 150, h: 62 };
  const pictures = {};

  /** Niebo w pasach z rastrem na granicach. */
  function bands(b, colors, h) {
    const step = h / colors.length;
    colors.forEach((c, i) => {
      const y = Math.round(i * step);
      b.rect(0, y, b.w, Math.ceil(step) + 1, c);
      if (i) b.dither(0, y - 3, b.w, 3, c, 0.35).dither(0, y, b.w, 3, colors[i - 1], 0.35);
    });
  }
  const put = (b, name, x, y, flip) => { const q = Sprites.sheet[name]; b.blit(q.bmp, flip ? x - (q.bmp.w - q.ox) : x - q.ox, y - q.oy, flip); };

  const PAINT = {
    /** Wrzesniowy wieczor: Kuba, jojo i golab na trawniku. */
    dobranocka(b) {
      bands(b, [C.violetD, C.purple, C.magenta, C.pink, C.orange, C.amber], 48);
      b.disc(112, 34, 11, C.yellow).disc(112, 34, 9, C.lampL);
      const r = Props.rand(12);
      [[2, 22, 34], [40, 30, 26], [70, 18, 40], [128, 24, 30]].forEach(([x, y, w]) => {
        b.rect(x, y, w, 60, C.purpleD).rect(x, y, w, 1, C.lilac).rect(x + w, y + 2, 3, 60, C.ink2);
        for (let j = y + 4; j < 48; j += 6) for (let i = x + 3; i < x + w - 3; i += 6) b.rect(i, j, 3, 3, r() < 0.5 ? C.yellow : C.violetD);
      });
      b.rect(0, 49, PIC.w, 13, C.earth).rect(0, 48, PIC.w, 3, C.green).rect(0, 48, PIC.w, 1, C.lime).rect(0, 51, PIC.w, 1, C.greenD);
      put(b, "hero.throw", 42, 48);
      for (let x = 53; x < 88; x++) b.px(x, 39 + (x % 9 === 0 ? 1 : 0), C.white);
      put(b, "yoyo", 90, 39);
      put(b, "pigeon.walk1", 108, 48, true);
      [[62, 26], [76, 22], [90, 26]].forEach(([x, y]) => put(b, "cap.a", x, y));
    },
    /** Wigilia: sanki, swierki i pierwsza gwiazdka. */
    gwiazdka(b) {
      bands(b, [C.navy, C.blueD, C.violet, C.lilac, C.pink], 58);
      const star = (x, y, n) => { b.rect(x - n, y, n * 2 + 1, 1, C.lampL).rect(x, y - n, 1, n * 2 + 1, C.lampL).rect(x - 1, y - 1, 3, 3, C.white); };
      star(118, 13, 8);
      const r = Props.rand(8);
      [[92, 32, 24], [122, 28, 26]].forEach(([x, y, w]) => {
        b.rect(x, y, w, 40, C.purpleD).rect(x - 1, y - 2, w + 2, 3, C.snow);
        for (let j = y + 5; j < 52; j += 6) for (let i = x + 3; i < x + w - 3; i += 6) b.rect(i, j, 3, 3, r() < 0.6 ? C.yellow : C.violetD);
      });
      const top = (x) => Math.round(38 + 15 * (0.5 - 0.5 * Math.cos((Math.min(150, x + 14) / 150) * Math.PI)));
      const tree = (h, x, seed) => { const s = Zima.spruce(h, { seed, lights: true, star: seed === 3 }); b.blit(s, x, top(x + (s.w >> 1)) - s.h + 3); };
      tree(44, 2, 3);
      tree(30, 62, 6);
      for (let x = 0; x < PIC.w; x++) { const y = top(x); b.rect(x, y, 1, 62, C.snow).rect(x, y + 5, 1, 62, C.snowB).rect(x, y + 11, 1, 62, C.snowD); if (x % 2) b.px(x, y + 4, C.snowB).px(x, y + 10, C.snowD); }
      put(b, "sanki.d1", 48, top(48) + 1);
      put(b, "karp.a", 40, top(48) - 12);
      [[70, 26], [84, 27], [98, 31]].forEach(([x, y]) => put(b, "piernik.a", x, y));
      const m = Zima.snowman("garnek");
      b.blit(m, 112, top(126) - m.h + 1);
      for (let i = 0; i < 34; i++) b.px(Math.floor(r() * PIC.w), Math.floor(r() * 50), C.white);
    },
  };

  function picture(id) {
    if (!pictures[id]) {
      const b = new Bmp(PIC.w, PIC.h);
      PAINT[id](b);
      pictures[id] = b.canvas(Gfx.BASE);
    }
    return pictures[id];
  }

  function select(ctx, t, list, sel) {
    const W = Stage.w;
    const H = Stage.h;
    dim(ctx, Math.min(0.6, t / 20));
    const l = Math.max(6, Stage.inset.l);
    const r = Math.max(6, Stage.inset.r);
    const gap = 10;
    const cw = Math.min(PIC.w + 8, Math.floor((W - l - r - gap) / 2));
    const ch = 104;
    const mid = (l + W - r) / 2;
    const y0 = Math.round((H - ch) / 2) + 8;
    bigWord(ctx, "WYBIERZ PLANSZĘ", mid, Math.max(8, y0 - 27), 2, 200 + t, 0.7);
    hits = [];
    list.forEach(({ info: lvl, best }, i) => {
      const hot = i === sel && !Input.touchUi;
      const rise = Math.max(0, 14 - t + i * 4) * 9;
      const x = Math.round(mid + (i - 1) * (cw + gap) + gap / 2);
      const y = y0 + rise + (hot ? Math.round(Math.sin(t * 0.09)) - 1 : 0);
      rect(ctx, x + 3, y + 3, cw, ch, "rgba(19,10,36,.6)");
      panel(ctx, x, y, cw, ch, hot ? C.magenta : C.violetD, hot ? C.pink : C.violet);
      const pw = cw - 8;
      rect(ctx, x + 3, y + 3, pw + 2, PIC.h + 2, K);
      ctx.drawImage(picture(lvl.id), (PIC.w - pw) >> 1, 0, pw, PIC.h, x + 4, y + 4, pw, PIC.h);
      // numer na okraglej plakietce, jak na kartridzu
      rect(ctx, x + 5, y + 5, 15, 13, K);
      rect(ctx, x + 6, y + 6, 13, 11, C.yellow);
      text(ctx, String(i + 1), x + 12.5, y + 9, { align: 0.5, color: C.ink, outline: 0 });
      text(ctx, lvl.name, x + cw / 2, y + 74, { align: 0.5, color: C.white });
      const line = best ? `REKORD: OCENA ${best.grade}  PUNKTY ${best.score}` : i ? "NOWA PLANSZA!" : "OD TEGO SIĘ ZACZYNA";
      text(ctx, line, x + cw / 2, y + 89, { align: 0.5, kind: "micro", outline: 0, color: best ? C.lilacL : t % 40 < 28 || !i ? C.yellow : C.orange });
      hits.push({ id: "plansza" + i, x: x - 4, y: y - 6, w: cw + 8, h: ch + 12 });
    });
    if (H - (y0 + ch) > 14) text(ctx, Input.touchUi ? "DOTKNIJ PLANSZY, ŻEBY ZAGRAĆ" : "◀ ▶ WYBÓR    SPACJA: GRAJ", mid, Math.min(H - 12, y0 + ch + 9), { align: 0.5, kind: "micro", color: C.lilacL });
  }

  // ======================= DZIENNICZEK =====================================

  const GRADES = { 1: "NIEDOST.", 2: "MIERNY", 3: "DOSTAT.", 4: "DOBRY", 5: "B. DOBRY", 6: "CELUJĄCY" };

  function report(ctx, t, res, buttons, sel) {
    const W = Stage.w;
    const H = Stage.h;
    const { l, r } = Stage.inset;
    const w = Math.min(312, W - Math.max(l, 6) - Math.max(r, 6) - 4);
    const h = Math.min(170, H - 12);
    const slide = t < 16 ? Math.round((1 - Math.sin((t / 16) * Math.PI * 0.5)) * H) : 0;
    const x = Math.round((W - w) / 2);
    const y = Math.round((H - h) / 2) + slide;
    dim(ctx, Math.min(0.5, t / 40));
    rect(ctx, x + 3, y + 3, w, h, "rgba(19,10,36,.6)");
    panel(ctx, x, y, w, h, C.cream);
    ctx.fillStyle = "#dcd6ee";
    for (let gy = y + 26; gy < y + h - 4; gy += 16) ctx.fillRect(x + 1, gy, w - 2, 1);
    rect(ctx, x + 20, y + 1, 1, h - 2, C.pink);
    [0.2, 0.5, 0.8].forEach((k) => { rect(ctx, x + 6, y + h * k, 6, 6, K); rect(ctx, x + 7, y + h * k + 1, 4, 4, C.violetD); });
    text(ctx, "DZIENNICZEK UCZNIA", x + 28, y + 8, { color: C.blueD, outline: 0 });
    text(ctx, "KUBA, KLASA 3B", x + 28, y + 19, { color: C.gray, outline: 0, kind: "micro" });

    const rows = [
      [info.coin, (k) => `${Math.round(res.caps * k)}/${res.capTotal}`],
      ["SKARBY", null],
      ["GODZINA", () => clockText(res.clock)],
      ["WPADKI", () => String(res.deaths)],
      ["PUNKTY", (k) => String(Math.round(res.score * k))],
    ];
    const right = x + w - 96;
    rows.forEach(([label, value], i) => {
      const age = t - 24 - i * 20;
      if (age < 0) return;
      const ry = y + 32 + i * 16;
      const k = Math.min(1, age / 18);
      text(ctx, label, x + 28, ry, { color: C.violetD, outline: 0 });
      if (value) text(ctx, value(k), right - 8, ry, { color: C.redD, outline: 0, align: 1 });
      else info.loot.forEach(([name], n) => {
        const sx = right - 8 - 44 + n * 18;
        if (res.treasures[n]) View.sprite(ctx, name, sx, ry + 4, false, "ui.0");
        else { ctx.globalAlpha = 0.35; rect(ctx, sx - 6, ry - 1, 13, 10, C.lilac); ctx.globalAlpha = 1; text(ctx, "?", sx - 1, ry + 2, { kind: "micro", color: C.white, outline: 0 }); }
      });
    });

    // stempel z ocena
    const st = t - STAMP_AT;
    if (st >= 0) {
      const gx = x + w - 48;
      const gy = y + 62;
      const big = st < 5 ? (5 - st) * 3 : 0;
      ctx.fillStyle = col(C.red);
      const R = 31 + big;
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * Math.PI * 2;
        if (i % 11 === 4) continue; // niedobity tusz
        ctx.fillRect(Math.round(gx + Math.cos(a) * R) - 1, Math.round(gy + Math.sin(a) * R) - 1, 3, 3);
      }
      const g = letter(String(res.grade), 5, [C.pink, C.red, C.red, C.red, C.red, C.redD, C.redD]);
      ctx.drawImage(g.cv, gx - 31, gy - 34 - big);
      text(ctx, GRADES[res.grade], gx, y + 102, { color: C.red, outline: 0, align: 0.5 });
    }
    if (st > 14) {
      text(ctx, info.notes[res.grade], x + 28, y + 114 + (h > 150 ? 4 : 0), { color: C.blueD, outline: 0, kind: "micro" });
      if (res.record) text(ctx, "NOWY REKORD!", x + w - 48, y + 116, { color: C.magenta, outline: 0, align: 0.5, kind: "micro" });
    }
    if (t > BUTTONS_AT) {
      hits = [];
      const bw = Math.floor((w - 28 - 8 - 6) / 2);
      const up = Math.max(0, BUTTONS_AT + 6 - t) * 2;
      buttons.forEach(([id, label], i) => button(ctx, id, label, x + 27 + i * (bw + 6), y + h - 27 + up, bw, 20, Input.touchUi ? i === 1 : i === sel));
    }
  }
  const STAMP_AT = 24 + 5 * 20 + 14;
  const BUTTONS_AT = STAMP_AT + 40;

  // ======================= KONIEC CZASU ====================================

  let noiseCv = null;
  /** Snieg z telewizora, w ktorym wlasnie skonczyla sie dobranocka. */
  function tvNoise(ctx, alpha) {
    const W = Stage.w;
    const H = Stage.h;
    if (!noiseCv) {
      noiseCv = document.createElement("canvas");
      noiseCv.width = 128;
      noiseCv.height = 128;
      const c = noiseCv.getContext("2d");
      const img = c.createImageData(128, 128);
      for (let i = 0; i < 128 * 128; i++) {
        const v = [19, 74, 154, 217][Math.floor(Math.random() * 4)];
        img.data.set([v, v * 0.92, Math.min(255, v * 1.15), 255], i * 4);
      }
      c.putImageData(img, 0, 0);
    }
    ctx.globalAlpha = alpha;
    const ox = Math.floor(Math.random() * 128);
    const oy = Math.floor(Math.random() * 128);
    for (let y = -oy; y < H; y += 128) for (let x = -ox; x < W; x += 128) ctx.drawImage(noiseCv, x, y);
    ctx.globalAlpha = 1;
  }

  function timeout(ctx, t) {
    const W = Stage.w;
    const H = Stage.h;
    const star = info.theme === "zima";
    if (star) {
      dim(ctx, Math.min(0.72, t / 45));
      Scenery.drawStar(ctx, Math.round(W / 2), Math.round(H * 0.2), Math.max(0, t - 14));
    } else tvNoise(ctx, Math.min(0.85, t / 50));
    if (t < 30) return false;
    const w = 236;
    const x = Math.round((W - w) / 2);
    const y = Math.round(H / 2) - (star ? 28 : 48);
    panel(ctx, x, y, w, 92, C.ink2, C.violet);
    text(ctx, info.late[0], W / 2, y + 12, { align: 0.5, color: C.red });
    text(ctx, info.late[1], W / 2, y + 30, { align: 0.5, color: C.yellow });
    text(ctx, info.late[2], W / 2, y + 48, { align: 0.5, color: C.lilacL, kind: "micro", outline: 0 });
    if (t > 70 && t % 60 < 42) text(ctx, Input.touchUi ? "DOTKNIJ: OD NOWA" : "SPACJA: OD NOWA", W / 2, y + 68, { align: 0.5 });
    return t > 70;
  }

  // ======================= PRZEJSCIA =======================================

  /** Kolko z kreskowki: czarno poza okregiem o promieniu r. */
  function iris(ctx, cx, cy, r) {
    const W = Stage.w;
    const H = Stage.h;
    ctx.fillStyle = K;
    if (r <= 0) { ctx.fillRect(0, 0, W, H); return; }
    for (let y = 0; y < H; y += 2) {
      const d = r * r - (y - cy) * (y - cy);
      const half = d > 0 ? Math.round(Math.sqrt(d) / 2) * 2 : 0;
      if (half <= 0) { ctx.fillRect(0, y, W, 2); continue; }
      ctx.fillRect(0, y, Math.max(0, cx - half), 2);
      ctx.fillRect(cx + half, y, W, 2);
    }
  }

  function flash(ctx, alpha, color = "#fff8ec") {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, Stage.w, Stage.h);
    ctx.globalAlpha = 1;
  }

  return { use, update, bump, hud, controls, title, select, shout, banner, menu, hit, report, timeout, iris, flash, dim, clockText, STAMP_AT, BUTTONS_AT, GRADES };
})();
