/*
 * Zimowa czesc widoku: para, woda, padajacy snieg, sanki i karp w woreczku.
 * Dostaje od View kilka uchwytow (rysowanie sprite'ow, kolory pory dnia)
 * i nic nie wie o reszcie; w pierwszej planszy w ogole nie jest uzywana.
 */

const ZimaView = (() => {
  const { C } = Gfx;
  const r = Props.rand(1995);

  let v = null;
  const init = (handles) => { v = handles; };

  // Platki: polowa leci za planem gry, polowa przed nim, szybciej i wieksze.
  const FLAKES = Array.from({ length: 96 }, (_, i) => {
    const front = i % 5 < 2;
    return { x: r(), y: r(), front, size: front ? (i % 3 ? 2 : 1) : 1, depth: front ? 1.15 : 0.35 + r() * 0.3, fall: front ? 0.75 + r() * 0.5 : 0.3 + r() * 0.3, wind: 0.12 + r() * 0.25, sway: 0.012 + r() * 0.02, phase: r() * 7 };
  });

  const bag = { a: 0, v: 0, vx: 0 }; // woreczek z karpiem: kat, predkosc, poprzednia predkosc Kuby
  let slide = 0;
  let full = true;                   // czy Kuba ma juz karpia w rece
  const hands = (on) => { full = on; };

  function reset() {
    bag.a = 0;
    bag.v = 0;
    bag.vx = 0;
    slide = 0;
    full = true;
  }

  // ======================= ATLAS ===========================================

  /** Zimowe wersje rekwizytow trafiaja pod te same nazwy co letnie. */
  function atlas(put, lv) {
    [0, 1].forEach((i) => {
      const lamp = new Gfx.Bmp(32, 92);
      lamp.blit(Props.lamp(i), 4, 0).blit(Zima.lampStar(i), 2, 26);
      put("lamp." + i, Zima.snow(lamp, { max: 1, to: 20 }), 4, 5);
      put("booth." + i, Zima.snow(Props.phoneBooth(i), { max: 3, to: 6 }), 0, 5);
    });
    ["garnek", "cylinder", "wiadro"].forEach((k) => { const m = Zima.snowman(k); put("balwan." + k, m, 14, m.h); });
    [0, 1, 2].forEach((i) => [0, 1].forEach((phase) => put(`okno.${i}.${phase}`, Zima.pane(i, phase))));
    [0, 1].forEach((phase) => put("okno.karp." + phase, Zima.bathroom(phase)));
    lv.plats.forEach((p) => { if (p.kind === "kra") put("kra." + p.w, Zima.floe(p.w)); });
    lv.ents.forEach((e) => { if (e.type === "maluch") put("maluch", Zima.snow(Props.maluch(e.lit, e.dark), { max: 3 }), 0, 5); });
  }

  // ======================= KROK ============================================

  function update(w) {
    const p = w.player;
    const push = p.vx - bag.vx;
    bag.vx = p.vx;
    bag.v += -Math.sin(bag.a) * 0.055 - push * 0.13 * Math.cos(bag.a) - (p.ride ? p.vx * 0.004 : 0);
    bag.v *= 0.95;
    bag.a = Math.max(-1.25, Math.min(1.25, bag.a + bag.v));
    const p0 = p.ground;
    slide = p0 && p0.tag === "lod" && Math.abs(p.vx) > 2.05 ? slide + 1 : 0;
    if (w.state !== "play") return;
    if (p0 && !p.ride && Math.abs(p.vx) < 0.2 && v.frame % 74 === 0) Fx.breath(p.x + 5 + p.face * 7, p.y + 5, p.face);
    if (slide && v.frame % 3 === 0) Fx.dust(p.x + 5 - p.face * 8, p.y + 20, 1, -p.face * 0.6, [C.white, C.ice]);
    if (p.ride && p0) {
      if (v.frame % 2 === 0) Fx.dust(p.x + 5 - 14, p.y + 20 - p.slope * 14, 1, -1.1, [C.snow, C.snowB, C.white]);
      if (p.vx > 3.2 && v.frame % 5 === 0) Fx.dust(p.x + 5 + 10, p.y + 20 + p.slope * 10, 1, 0.8, [C.snow, C.white]);
    }
  }

  // ======================= POGODA I WODA ===================================

  const wrap = (a, n) => ((a % n) + n) % n;

  function snowfall(ctx, front) {
    const W = Stage.w + 24;
    const H = Stage.h + 16;
    ctx.fillStyle = v.css(front ? C.snow : C.snowB);
    const n = Math.round(FLAKES.length * Math.min(1, 0.45 + v.time * 0.25));
    for (let i = 0; i < n; i++) {
      const f = FLAKES[i];
      if (f.front !== front) continue;
      const x = wrap(f.x * W * 3 - v.cam.dx * f.depth - v.frame * f.wind + Math.sin(v.frame * f.sway + f.phase) * 8, W) - 12;
      const y = wrap(f.y * H * 3 - v.cam.dy * f.depth + v.frame * f.fall, H) - 8;
      ctx.fillRect(Math.round(x), Math.round(y), f.size, f.size);
    }
  }

  /** Tafla przed krami: gorne piksele przezroczyste, zeby bylo widac lod pod woda. */
  function water(ctx, lv, cx, cy) {
    lv.water.forEach((q) => {
      const a = Math.max(q.x0, cx);
      const b = Math.min(q.x1, cx + Stage.w);
      const top = q.y - cy;
      if (a >= b || top > Stage.h) return;
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = v.css(C.blue);
      ctx.fillRect(a - cx, top + 1, b - a, 11);
      ctx.globalAlpha = 0.86;
      ctx.fillStyle = v.css(C.blueD);
      ctx.fillRect(a - cx, top + 12, b - a, Stage.h - top);
      ctx.globalAlpha = 1;
      const crest = v.css(C.white);
      const under = v.css(C.cyan);
      for (let x = Math.floor(a / 4) * 4; x < b; x += 4) {
        const wy = Math.round(Math.sin(x * 0.045 + v.frame * 0.05) * 1.4 + Math.sin(x * 0.12 - v.frame * 0.034) * 0.8);
        const l = Math.max(x, a);
        const n = Math.min(x + 4, b) - l;
        ctx.fillStyle = crest;
        ctx.fillRect(l - cx, top + wy, n, 1);
        ctx.fillStyle = under;
        ctx.fillRect(l - cx, top + wy + 1, n, 2);
      }
      ctx.fillStyle = under;
      for (let x = Math.floor(a / 46) * 46; x < b; x += 46) {
        const gx = x + 8 + Math.round(Math.sin(v.frame * 0.02 + x) * 7);
        if (gx > a && gx + 9 < b) ctx.fillRect(gx - cx, top + 9 + ((x / 46) % 3) * 7, 5 + (x % 5), 1);
      }
    });
  }

  function puff(ctx, x, y, s) {
    ctx.fillRect(x + 1, y, s - 2, s);
    ctx.fillRect(x, y + 1, s, s - 2);
  }

  /** Slup pary; front - te kleby, ktore przeslaniaja Kube. */
  function steam(ctx, e, x, y, front) {
    const k = e.t % (e.on + e.off);
    const on = k < e.on;
    const warn = k > e.on + e.off - 28;
    const tail = k - e.on; // po zakreceniu ostatnie kleby jeszcze leca w gore
    if (!on && !warn && tail > 34) return;
    const H = on || !warn ? e.h + 16 : 20;
    const reach = on ? Math.min(1, (k * 6) / H) : 1;
    const n = on || !warn ? Math.round(H / 4.5) : 5;
    for (let i = 0; i < n; i++) {
      if ((i % 3 === 0) !== front) continue;
      const life = wrap(v.frame * (warn && !on ? 0.5 : 2.6) + (i * H) / n, H) / H;
      if (life > reach || (!on && !warn && life * H < tail * 5)) continue;
      const s = 6 + Math.floor(life * 11) + (i % 3);
      const sway = Math.sin(i * 2.4 + v.frame * 0.06) * (3 + life * 6);
      ctx.globalAlpha = (front ? 0.42 : 0.8) * (1 - life * 0.7);
      ctx.fillStyle = v.css(i % 2 ? C.snow : C.snowB);
      puff(ctx, Math.round(x + sway - s / 2), Math.round(y - 3 - life * H - s / 2), s);
    }
    ctx.globalAlpha = 1;
  }

  /** Zarowki girland i choinek: zapalona swieci pelnym kolorem mimo zmierzchu. */
  function lights(ctx, list, cx, cy) {
    const on = (i) => (Math.floor(v.frame / 22) + i) % 3 !== 0;
    const lo = cx - 4;
    const hi = cx + Stage.w + 4;
    list.forEach((q, i) => {
      if (q.x < lo || q.x > hi || !on(i)) return;
      ctx.fillStyle = Gfx.HEX[q.c];
      ctx.fillRect(q.x - cx, q.y - cy, q.small ? 1 : 2, q.small ? 1 : 2);
    });
    const night = Math.max(0, Math.min(1, (v.time - 0.6) / 1.6));
    if (night <= 0) return;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.1 + night * 0.24;
    list.forEach((q, i) => {
      if (q.small || q.x < lo || q.x > hi || !on(i)) return;
      ctx.fillStyle = Gfx.HEX[q.c];
      ctx.fillRect(q.x - cx - 2, q.y - cy - 1, 6, 4);
      ctx.fillRect(q.x - cx - 1, q.y - cy - 2, 4, 6);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  // ======================= MECHANIZMY I POSTACIE ===========================

  function plat(ctx, p, x, y) {
    // pod ciezarem kra lekko drzy
    v.sprite(ctx, "kra." + p.w, x + (p.sink > 14 && v.frame % 6 < 3 ? 1 : 0), y, false, v.world);
  }

  function actor(ctx, w, e, x, y) {
    const calm = v.frame + e.id * 31;
    switch (e.type) {
      case "sopel": {
        const name = "sopel." + e.big;
        if (e.state === "brak") return;
        if (e.state === "rosnie") v.part(ctx, name, x, y, Math.round((1 - e.t / 40) * (e.len + 1)));
        else v.sprite(ctx, name, x + (e.state === "drga" ? (e.t % 4 < 2 ? 1 : -1) : 0), y + Math.round(e.dy), false);
        if (e.state === "wisi" && calm % 90 < 8) {
          ctx.fillStyle = "#fff";
          ctx.fillRect(x - 1, y + 3 + (calm % 90), 2, 1);
          ctx.fillRect(x - 2, y + 2 + (calm % 90), 1, 3);
        }
        break;
      }
      case "lobuz":
        if (e.state === "padl") {
          if (e.gone > 150 || (e.gone > 100 && e.gone % 8 < 4)) return;
          v.sprite(ctx, "lobuz.padl", x, y, e.dir < 0);
          v.stars(ctx, x + (e.dir < 0 ? 4 : -4), y - 26);
        } else v.sprite(ctx, e.state === "mierzy" ? "lobuz.mierzy" : e.state === "rzut" ? "lobuz.rzut" : calm % 80 < 40 ? "lobuz.czeka1" : "lobuz.czeka2", x, y, e.dir < 0);
        break;
      case "balwan":
        if (e.alive) v.sprite(ctx, "balwan." + e.skin, x, y, false);
        break;
      case "sanki":
        if (e.state === "stoi") v.sprite(ctx, "sanki", x, y + 1);
        else if (e.state === "koniec") v.sprite(ctx, "sanki.wbite", x, y);
        break;
      case "kot":
        v.sprite(ctx, calm % 130 < 96 ? "kot.b" : "kot.a", x, y, w.player.x < e.x);
        break;
      case "mikolaj":
        v.sprite(ctx, calm % 48 < 24 ? "mikolaj.a" : "mikolaj.b", x, y, w.player.x < e.x);
        break;
      case "karpiarz":
        v.sprite(ctx, calm % 150 < 8 ? "karpiarz.b" : "karpiarz.a", x, y - (calm % 60 < 30 ? 0 : 1), w.player.x < e.x);
        break;
      case "ryby":
        [0, 70, 118].forEach((d, i) => {
          const t = (calm + d) % 170;
          if (t > 34) return;
          const k = t / 34;
          const up = Math.sin(k * Math.PI) * (16 + i * 3);
          if (up > 3) v.sprite(ctx, t % 8 < 4 ? "ryba.a" : "ryba.b", x - 13 + k * 26, y - up, k > 0.5);
        });
        break;
      default:
    }
  }

  const ball = (ctx, b, cx, cy) => v.sprite(ctx, "sniezka", b.x - cx, b.y - cy, b.t % 8 < 4);

  // ======================= KUBA ============================================

  const TILT = [["u2", -0.26], ["u1", -0.09], ["0", 0.09], ["d1", 0.26], ["d2", 0.42], ["d3", 9]];

  /** Poza na lodzie; null = zwykla animacja biegu. */
  const pose = () => (slide ? ((slide >> 3) % 2 ? "slizg1" : "slizg2") : null);

  function sled(ctx, p, x, y, mode) {
    const slope = p.ground ? p.slope : Math.max(-0.3, Math.min(0.5, (p.vy / Math.max(2, p.vx)) * 0.45));
    const name = TILT.find(([, to]) => slope < to)[0];
    v.sprite(ctx, `sanki.${name}${p.inv > 66 ? ".au" : p.ground ? "" : ".hop"}`, x, y + 1, false, mode);
  }

  /** Karp dynda na sznurku z tylu, a po dobiegnieciu do domu - triumfalnie w gorze. */
  function carp(ctx, w, x, y, how) {
    if (!full) return;
    const p = w.player;
    const f = p.face;
    const [hx, hy] = p.ride ? [-7, -17] : how && how.startsWith("win") ? [f * 11, -31] : how && how.startsWith("back") ? [9, -13] : [-f * 8, -14];
    const px = x + hx;
    const py = y + hy + (p.ground && Math.abs(p.vx) > 0.3 && !p.ride ? (v.frame >> 3) % 2 : 0);
    const bx = Math.round(px + Math.sin(bag.a) * 6);
    const by = Math.round(py + Math.cos(bag.a) * 4);
    ctx.fillStyle = Gfx.HEX[C.white];
    ctx.fillRect(Math.round((px + bx) / 2), Math.round((py + by) / 2) - 1, 1, 2);
    v.sprite(ctx, (v.frame >> 4) % 5 < 3 ? "karp.a" : "karp.b", bx, by, false, "ui.0");
  }

  return { init, reset, hands, atlas, update, snowfall, water, steam, lights, plat, actor, ball, pose, sled, carp, get bag() { return bag; } };
})();
