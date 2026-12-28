/*
 * Swiat gry: fizyka, wrogowie, przedmioty. Czysta symulacja w stalym kroku
 * 1/60 s, bez rysowania i bez dzwieku - o wszystkim, co slychac i widac,
 * mowia zdarzenia w `w.events`. Dzieki temu te sama plansze moze przejsc
 * gracz w przegladarce i bot w testach.
 */

const World = (() => {
  // --- strojenie postaci (px na klatke) ------------------------------------
  const RUN = 1.9;          // predkosc biegu
  const ACC = 0.15;
  const ACC_AIR = 0.12;
  const TURN = 0.3;
  const JUMP = 6.0;         // wybicie: ok. 4 kafelki w gore
  const JUMP_CUT = 2.3;     // puszczony przycisk ucina skok
  const G_UP = 0.27;
  const G_DOWN = 0.35;
  const MAX_FALL = 5.2;
  const COYOTE = 7;         // skok tuz po zejsciu z krawedzi
  const BUFFER = 8;         // skok wcisniety tuz przed ladowaniem
  const SPRING = 8.1;
  const AWNING = 6.7;
  const AWNING_HIGH = 7.9;
  const YOYO_TIME = 24;
  const YOYO_LEN = 58;

  const SECONDS = 240;      // od 18:56 do 19:00
  const MAX_HP = 3;

  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function makeRng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function create(lv, seed = 1995) {
    const w = {
      lv, frame: 0, clock: SECONDS * 60, state: "play", stateT: 0, events: [], rng: makeRng(seed),
      caps: lv.caps.map((c) => ({ x: c.x, y: c.y, got: false })),
      crates: lv.crates.map((c) => ({ x: c.x, y: c.y, w: 16, h: 16, item: c.item, broken: false, bump: 0 })),
      plats: lv.plats.map((p) => ({ ...p, dx: 0, dy: 0, kindc: "oneway", riding: false })),
      items: [], pots: [], ents: [],
      grid: buildGrid(lv.solids),
      capCols: columnsOf(lv.caps),
      stats: { caps: 0, treasures: [false, false, false], deaths: 0, stomps: 0, score: 0 },
      cp: { x: lv.start.x, y: lv.start.y, id: -1 },
      warned: false,
    };
    spawnEnts(w);
    w.player = newPlayer(w.cp);
    return w;
  }

  function newPlayer(at) {
    return {
      x: at.x - 5, y: at.y - 20, w: 10, h: 20, vx: 0, vy: 0, face: 1,
      ground: null, coyote: 0, buffer: 0, jumping: false, sprung: 0,
      hp: MAX_HP, inv: 0, hurt: 0, yo: null, yoCool: 0, combo: 0, airT: 0, skid: 0, fallFrom: 0, landT: 99,
    };
  }

  function buildGrid(solids) {
    const grid = new Map();
    solids.forEach((s) => {
      for (let c = Math.floor(s.x / 64); c <= Math.floor((s.x + s.w) / 64); c++) {
        if (!grid.has(c)) grid.set(c, []);
        grid.get(c).push(s);
      }
    });
    return grid;
  }

  /** Numery kapsli w kolumnach po 64 px, zeby co klatke nie ogladac wszystkich. */
  function columnsOf(caps) {
    const cols = new Map();
    caps.forEach((c, i) => {
      const k = Math.floor(c.x / 64);
      if (!cols.has(k)) cols.set(k, []);
      cols.get(k).push(i);
    });
    return cols;
  }

  const NONE = [];
  function eachCap(w, x, fn) {
    const k = Math.floor(x / 64);
    for (let c = k - 1; c <= k + 1; c++) {
      for (const i of w.capCols.get(c) || NONE) if (!w.caps[i].got) fn(w.caps[i]);
    }
  }

  function near(w, x, width) {
    const out = [];
    for (let c = Math.floor((x - 8) / 64); c <= Math.floor((x + width + 8) / 64); c++) {
      (w.grid.get(c) || []).forEach((s) => { if (!out.includes(s)) out.push(s); });
    }
    return out;
  }

  /** Wrogowie i mechanizmy; po smierci stawiani od nowa. */
  function spawnEnts(w) {
    w.ents = w.lv.ents.map((e, id) => {
      const o = { ...e, id, x0: e.x, y0: e.y, t: (id * 37) % 120, alive: true, vx: 0, vy: 0 };
      if (e.type === "dres") { o.hp = 2; o.state = "walk"; }
      if (e.type === "pigeon") o.state = "walk";
      if (e.type === "granny") { o.state = "idle"; o.t = e.delay; }
      if (e.type === "checkpoint") o.on = w.cp.id >= 0 && e.x <= w.cp.x + 4;
      if (e.type === "treasure") o.alive = !w.stats.treasures[e.nr];
      if (e.type === "tire" || e.type === "awning" || e.type === "van") o.spring = 0;
      o.still = e.type === "nettle" || e.type === "barrier" || e.type === "mum" || e.type === "jamnik";
      return o;
    });
  }

  const emit = (w, name, data = {}) => w.events.push({ name, ...data });
  const award = (w, pts, x, y) => {
    w.stats.score += pts;
    if (x !== undefined) emit(w, "points", { pts, x, y });
  };

  // ======================= GLOWNY KROK ====================================

  function step(w, inp) {
    w.events.length = 0;
    w.frame++;
    w.stateT++;
    if (w.state === "play") {
      w.clock--;
      if (w.clock === 60 * 60 && !w.warned) { w.warned = true; emit(w, "hurry"); }
      if (w.clock <= 600 && w.clock > 0 && w.clock % 60 === 0) emit(w, "tick");
      if (w.clock <= 0) {
        w.state = "timeout";
        w.stateT = 0;
        emit(w, "timeout");
      }
    }
    stepPlats(w);
    if (w.state === "play") stepPlayer(w, inp);
    else if (w.state === "dead") stepDead(w);
    stepEnts(w);
    stepItems(w);
    return w;
  }

  function stepPlats(w) {
    w.plats.forEach((p) => {
      const ph = (w.frame % p.period) / p.period;
      // ruch miekki przy koncach, z krotkim postojem
      const tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
      const k = Math.max(0, Math.min(1, (tri - 0.08) / 0.84));
      const e = k * k * (3 - 2 * k);
      const ox = p.x;
      const oy = p.y;
      if (p.axis === "x") p.x = p.x1 + (p.x2 - p.x1) * e;
      else p.y = p.y1 + (p.y2 - p.y1) * e;
      p.dx = p.x - ox;
      p.dy = p.y - oy;
    });
  }

  // ======================= GRACZ ==========================================

  function stepPlayer(w, inp) {
    const p = w.player;
    const dir = p.hurt > 0 ? 0 : (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    const onGround = !!p.ground;

    if (p.inv > 0) p.inv--;
    if (p.hurt > 0) p.hurt--;
    if (p.skid > 0) p.skid--;
    if (p.yoCool > 0) p.yoCool--;
    p.landT++;

    // jazda na ruchomej platformie
    if (onGround && p.ground.period) {
      moveX(w, p, p.ground.dx);
      p.y += p.ground.dy;
    }

    // --- poziomo
    if (dir) {
      const turning = p.vx * dir < -0.2;
      if (turning && onGround && Math.abs(p.vx) > 1.2 && !p.skid) { p.skid = 9; emit(w, "skid", { x: p.x + 5, y: p.y + p.h, dir }); }
      p.vx += dir * (turning ? TURN : onGround ? ACC : ACC_AIR);
      if (Math.abs(p.vx) > RUN) p.vx = Math.sign(p.vx) * Math.max(RUN, Math.abs(p.vx) - 0.2);
      if (!p.yo) p.face = dir;
    } else if (p.hurt <= 0) {
      const f = onGround ? 0.2 : 0.06;
      p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
    }

    // --- skok
    if (inp.jumpPressed) p.buffer = BUFFER;
    else if (p.buffer > 0) p.buffer--;
    if (onGround) p.coyote = COYOTE;
    else if (p.coyote > 0) p.coyote--;
    if (p.buffer > 0 && p.coyote > 0 && p.hurt <= 0) {
      p.vy = -(JUMP + Math.abs(p.vx) * 0.12);
      p.buffer = 0;
      p.coyote = 0;
      p.jumping = true;
      p.sprung = 0;
      p.ground = null;
      emit(w, "jump", { x: p.x + 5, y: p.y + p.h });
    }
    if (p.jumping && !inp.jump && p.vy < -JUMP_CUT) p.vy = -JUMP_CUT;
    if (p.vy >= 0) p.jumping = false;

    // --- grawitacja; przy szczycie trzymany skok chwile "wisi"
    let g = p.vy < 0 ? G_UP : G_DOWN;
    if (inp.jump && Math.abs(p.vy) < 0.8) g *= 0.6;
    p.vy = Math.min(MAX_FALL, p.vy + g);

    // --- jojo
    if (inp.yoPressed && !p.yo && p.yoCool <= 0 && p.hurt <= 0) {
      p.yo = { t: 0, dir: p.face, hit: new Set(), x: p.x, y: p.y };
      emit(w, "yoyo");
    }

    // --- ruch i kolizje
    const wasGround = p.ground;
    moveX(w, p, p.vx, true);
    const fall = p.vy;
    p.ground = null;
    moveY(w, p, inp);
    if (p.ground) {
      if (!wasGround) {
        p.landT = 0;
        emit(w, "land", { x: p.x + 5, y: p.y + p.h, hard: fall > 4.6, tag: p.ground.tag });
      }
      p.combo = 0;
      p.airT = 0;
    } else {
      p.airT++;
    }

    if (p.yo) stepYoyo(w, p);
    touchThings(w, p, inp);

    if (p.y > w.lv.h + 24) die(w, "pit");
    const d = w.lv.door;
    if (w.state === "play" && p.ground && Math.abs(p.x + 5 - d.x) < d.w / 2 - 4) {
      w.state = "win";
      w.stateT = 0;
      p.vx = 0;
      p.yo = null;
      emit(w, "win");
    }
  }

  function solidsFor(w, p) {
    const list = near(w, p.x, p.w);
    w.crates.forEach((c) => { if (!c.broken && Math.abs(c.x - p.x) < 40) list.push(c); });
    return list;
  }

  const isSolid = (s) => s.kind === "solid" || s.item !== undefined;

  function moveX(w, p, dx, assist = false) {
    p.x += dx;
    for (const s of solidsFor(w, p)) {
      if (!isSolid(s) || !overlap(p, s)) continue;
      // potkniecie o krawedz: pare pikseli wybaczamy
      const under = p.y + p.h - s.y;
      if (assist && under > 0 && under <= 5 && p.vy >= -1 && !blocked(w, p, p.x, s.y - p.h)) {
        p.y = s.y - p.h;
        continue;
      }
      if (dx > 0 || (dx === 0 && p.x + p.w / 2 < s.x + s.w / 2)) p.x = s.x - p.w;
      else p.x = s.x + s.w;
      if (assist) p.vx = 0;
    }
    if (p.x < 62) p.x = 62;
  }

  function blocked(w, p, x, y) {
    const r = { x, y, w: p.w, h: p.h };
    return solidsFor(w, p).some((s) => isSolid(s) && overlap(r, s));
  }

  function moveY(w, p) {
    const prevFeet = p.y + p.h;
    p.y += p.vy;
    const list = solidsFor(w, p);
    for (const s of list) {
      if (!isSolid(s) || !overlap(p, s)) continue;
      if (p.vy > 0) {
        p.y = s.y - p.h;
        p.vy = 0;
        p.ground = s;
      } else if (p.vy < 0) {
        // zahaczenie glowa o rog: zsuwamy sie bokiem
        let slid = false;
        for (let k = 1; k <= 6 && !slid; k++) {
          for (const dx of [k, -k]) {
            if (!blocked(w, p, p.x + dx, p.y)) { p.x += dx; slid = true; break; }
          }
        }
        if (slid) continue;
        p.y = s.y + s.h;
        p.vy = 0.4;
        p.sprung = 0;
        if (s.item !== undefined) breakCrate(w, bestCrate(w, p), "head");
        else emit(w, "bonk");
      }
    }
    if (p.vy >= 0) {
      const feet = p.y + p.h;
      const tops = list.filter((s) => s.kind === "oneway").concat(w.plats);
      for (const s of tops) {
        const lift = s.period ? s.dy : 0;
        if (p.x + p.w <= s.x || p.x >= s.x + s.w) continue;
        if (prevFeet <= s.y - lift + 1.5 && feet >= s.y) {
          p.y = s.y - p.h;
          p.vy = 0;
          p.ground = s;
        }
      }
    }
  }

  /** Glowa moze zahaczyc o dwie skrzynki - rozbijamy te bardziej nad glowa. */
  function bestCrate(w, p) {
    let best = null;
    w.crates.forEach((c) => {
      if (c.broken || Math.abs(c.y + 16 - p.y) > 6) return;
      const d = Math.abs(c.x + 8 - (p.x + 5));
      if (d < 16 && (!best || d < Math.abs(best.x + 8 - (p.x + 5)))) best = c;
    });
    return best;
  }

  function breakCrate(w, c, how) {
    if (!c || c.broken) return;
    c.broken = true;
    emit(w, "crate", { x: c.x + 8, y: c.y + 8, how });
    award(w, 50);
    if (c.item.soda) w.items.push({ type: "soda", x: c.x + 8, y: c.y + 14, vx: 0, vy: -3, t: 0 });
    for (let i = 0; i < (c.item.caps || 0); i++) {
      const spread = i - ((c.item.caps || 0) - 1) / 2;
      w.items.push({ type: "cap", x: c.x + 8, y: c.y + 6, vx: spread * 0.55, vy: -3.6 - (i % 2) * 0.7, t: 0 });
    }
    // co stalo na skrzynce, dostaje od spodu
    w.ents.forEach((e) => {
      if (e.alive && (e.type === "pigeon" || e.type === "dres") && Math.abs(e.x - c.x - 8) < 14 && Math.abs(e.y - c.y) < 3) defeat(w, e, "crate");
    });
  }

  function stepYoyo(w, p) {
    const y = p.yo;
    y.t++;
    const reach = Math.sin((y.t / YOYO_TIME) * Math.PI) * YOYO_LEN;
    y.x = p.x + 5 + y.dir * (9 + reach);
    y.y = p.y + 11 + Math.sin(y.t * 0.9) * 1.2;
    const box = { x: y.x - 6, y: y.y - 7, w: 12, h: 14 };
    w.crates.forEach((c) => { if (!c.broken && overlap(box, c)) { breakCrate(w, c, "yoyo"); y.t = Math.max(y.t, YOYO_TIME - y.t); } });
    w.ents.forEach((e) => {
      if (!e.alive || y.hit.has(e.id)) return;
      const hb = hitbox(e);
      if (hb && overlap(box, hb)) {
        y.hit.add(e.id);
        hitEnemy(w, e, "yoyo", y.dir);
        y.t = Math.max(y.t, YOYO_TIME - y.t);
      }
    });
    w.pots.forEach((pot) => { if (overlap(box, { x: pot.x - 6, y: pot.y - 8, w: 12, h: 14 })) { smash(w, pot); award(w, 100, pot.x, pot.y); } });
    eachCap(w, y.x, (c) => { if (overlap(box, { x: c.x - 5, y: c.y - 5, w: 10, h: 10 })) takeCap(w, c); });
    if (y.t >= YOYO_TIME) { p.yo = null; p.yoCool = 5; }
  }

  function takeCap(w, c) {
    c.got = true;
    w.stats.caps++;
    w.stats.score += 10;
    emit(w, "cap", { x: c.x, y: c.y });
  }

  // ======================= KONTAKT ZE SWIATEM =============================

  function hitbox(e) {
    if (e.type === "pigeon") return { x: e.x - 7, y: e.y - 12, w: 14, h: 12 };
    if (e.type === "dres") return e.state === "down" ? null : { x: e.x - 7, y: e.y - 28, w: 14, h: 28 };
    if (e.type === "wasp") return { x: e.x - 6, y: e.y - 5, w: 12, h: 9 };
    return null;
  }

  function touchThings(w, p, inp) {
    const body = { x: p.x + 1, y: p.y + 2, w: p.w - 2, h: p.h - 3 };
    eachCap(w, p.x + 5, (c) => {
      if (Math.abs(c.x - p.x - 5) < 13 && Math.abs(c.y - p.y - 8) < 18) takeCap(w, c);
    });
    for (const e of w.ents) {
      if (w.state !== "play") return;
      if (!e.alive || Math.abs(e.x - p.x) > 110) continue;
      switch (e.type) {
        case "pigeon":
        case "dres":
        case "wasp": {
          const hb = hitbox(e);
          if (!hb || !overlap(body, hb) || (e.stun || 0) > 0) break;
          const feet = p.y + p.h;
          if (p.vy > 0 && feet - p.vy <= hb.y + 8 + (e.type === "wasp" ? 3 : 0)) {
            p.vy = inp.jump ? -6.1 : -4.2;
            p.y = hb.y - p.h;
            p.ground = null;
            p.jumping = false;
            p.combo++;
            w.stats.stomps++;
            hitEnemy(w, e, "stomp", p.face);
          } else hurt(w, e.x);
          break;
        }
        case "nettle":
          if (overlap(body, { x: e.x + 3, y: e.y - 13, w: 10, h: 13 })) hurt(w, e.x + 8, "nettle");
          break;
        case "tire":
          if (p.vy >= 0 && Math.abs(p.x + 5 - e.x) < 17 && p.y + p.h > e.y - 13 && p.y + p.h <= e.y + 1) {
            bounce(w, p, e, SPRING, "tire");
          }
          break;
        case "awning":
          if (p.ground && p.ground.tag === "awning" && Math.abs(p.ground.x - e.x) < 2) {
            bounce(w, p, e, inp.jump ? AWNING_HIGH : AWNING, "awning");
          }
          break;
        case "van":
          if (p.ground && p.ground.tag === "plandeka") bounce(w, p, e, inp.jump ? 6.4 : 4.6, "awning");
          break;
        case "maluch":
          if (p.ground && (p.ground.tag === "auto-dach" || p.ground.tag === "auto") && p.landT === 0 && Math.abs(p.ground.x - e.x) < 60) {
            e.squash = 8;
            if (!e.alarm) { e.alarm = 200; emit(w, "alarm", { x: e.x + 26, y: e.y - 26 }); }
          }
          break;
        case "treasure":
          if (Math.abs(e.x - p.x - 5) < 15 && Math.abs(e.y - p.y - 10) < 19) {
            e.alive = false;
            w.stats.treasures[e.nr] = true;
            award(w, 1000, e.x, e.y);
            emit(w, "treasure", { x: e.x, y: e.y, kind: e.kind, nr: e.nr });
          }
          break;
        case "checkpoint":
          if (!e.on && Math.abs(e.x - p.x - 5) < 14 && Math.abs(e.y - p.y - p.h) < 60) {
            e.on = true;
            w.cp = { x: e.x, y: e.y, id: e.id };
            emit(w, "checkpoint", { x: e.x, y: e.y });
          }
          break;
        default:
      }
    }
    w.items.forEach((it) => {
      if (it.done || it.t < 8 || Math.abs(it.x - p.x - 5) > 13 || Math.abs(it.y - 6 - p.y - 10) > 18) return;
      it.done = true;
      if (it.type === "cap") {
        w.stats.caps++;
        w.stats.score += 10;
        emit(w, "cap", { x: it.x, y: it.y - 5 });
      } else {
        const full = p.hp >= MAX_HP;
        if (!full) p.hp++;
        award(w, full ? 500 : 100, it.x, it.y - 10);
        emit(w, "soda", { x: it.x, y: it.y - 8, full });
      }
    });
    w.pots.forEach((pot) => {
      if (!pot.done && overlap(body, { x: pot.x - 5, y: pot.y - 6, w: 10, h: 11 })) {
        smash(w, pot);
        hurt(w, pot.x);
      }
    });
  }

  function bounce(w, p, e, power, kind) {
    p.vy = -power;
    p.ground = null;
    p.jumping = false;
    p.sprung = 20;
    p.coyote = 0;
    p.combo = 0;
    e.spring = 14;
    emit(w, "spring", { x: e.type === "tire" ? e.x : p.x + 5, y: p.y + p.h, kind });
  }

  function hitEnemy(w, e, how, dir) {
    if (e.type === "dres") {
      e.hp--;
      if (e.hp > 0) {
        e.state = "stun";
        e.t = 34;
        e.stun = 26;
        e.vx = dir * 1.2;
        emit(w, "dresHit", { x: e.x, y: e.y - 30, dir, how });
        award(w, 100, e.x, e.y - 34);
        return;
      }
    }
    defeat(w, e, how, dir);
  }

  const COMBO = [100, 200, 400, 800, 1000];
  function defeat(w, e, how, dir = 1) {
    const pts = how === "stomp" ? COMBO[Math.min(COMBO.length - 1, Math.max(0, w.player.combo - 1))] : 100;
    award(w, pts, e.x, e.y - 18);
    if (e.type === "pigeon") {
      // golab sie obraza i odlatuje, nikomu nic sie nie stalo
      e.state = "flee";
      e.alive = false;
      e.gone = 0;
      e.vx = dir * 1.3;
      e.vy = -2;
      emit(w, "pigeonHit", { x: e.x, y: e.y - 8, how, combo: w.player.combo });
    } else if (e.type === "dres") {
      e.state = "down";
      e.alive = false;
      e.gone = 0;
      e.dir = dir;
      emit(w, "dresDown", { x: e.x, y: e.y - 16, how, combo: w.player.combo });
      for (let i = 0; i < 3; i++) w.items.push({ type: "cap", x: e.x, y: e.y - 20, vx: (i - 1) * 0.7, vy: -3.4 - (i % 2), t: 0, bonus: true });
    } else {
      e.alive = false;
      e.state = "dead";
      e.gone = 0;
      e.vy = -1;
      emit(w, "waspHit", { x: e.x, y: e.y, how, combo: w.player.combo });
    }
  }

  function hurt(w, fromX, how = "enemy") {
    const p = w.player;
    if (p.inv > 0 || w.state !== "play") return;
    p.hp--;
    p.yo = null;
    if (p.hp <= 0) { die(w, how); return; }
    p.inv = 100;
    p.hurt = 18;
    p.vx = (p.x + 5 < fromX ? -1 : 1) * 1.7;
    p.vy = -3.2;
    p.ground = null;
    p.jumping = false;
    emit(w, "hurt", { x: p.x + 5, y: p.y + 8, how });
  }

  function die(w, how) {
    const p = w.player;
    if (w.state !== "play") return;
    w.state = "dead";
    w.stateT = 0;
    w.stats.deaths++;
    p.hp = 0;
    p.yo = null;
    p.vx = 0;
    p.vy = how === "pit" ? 0 : -5.4;
    p.ground = null;
    emit(w, "die", { x: p.x + 5, y: p.y + 8, how });
  }

  function stepDead(w) {
    const p = w.player;
    if (w.stateT > 18) {
      p.vy = Math.min(5, p.vy + 0.25);
      p.y += p.vy;
    }
  }

  /** Wznowienie od budki telefonicznej. Kapsle i skarby zostaja. */
  function respawn(w) {
    w.player = newPlayer(w.cp);
    w.player.inv = 70;
    w.pots = [];
    w.items = [];
    spawnEnts(w);
    w.state = "play";
    w.stateT = 0;
  }

  // ======================= WROGOWIE =======================================

  function floorAhead(w, x, y) {
    return near(w, x, 1).some((s) => x >= s.x && x < s.x + s.w && Math.abs(s.y - y) < 3);
  }
  function wallAhead(w, x, y, h) {
    const r = { x: x - 1, y: y - h, w: 2, h: h - 3 };
    return near(w, x, 1).some((s) => s.kind === "solid" && overlap(r, s));
  }

  function patrol(w, e, speed, half, h) {
    const nx = e.x + e.dir * speed;
    const edge = nx + e.dir * half;
    if (!floorAhead(w, edge, e.y) || wallAhead(w, edge, e.y, h) || (e.min !== undefined && (nx < e.min || nx > e.max))) {
      e.dir = -e.dir;
      return false;
    }
    e.x = nx;
    return true;
  }

  function stepEnts(w) {
    const p = w.player;
    const px = p.x + 5;
    const py = p.y + p.h;
    for (const e of w.ents) {
      if (e.still) continue;
      if (e.spring > 0) e.spring--;
      if (e.squash > 0) e.squash--;
      if (e.alarm > 1) e.alarm--;
      if (!e.alive) {
        if (e.gone !== undefined) stepGone(e);
        continue;
      }
      const far = Math.abs(e.x - px) > 330;
      if (far && (e.type === "pigeon" || e.type === "dres")) continue;
      e.t++;
      if (e.type === "pigeon") {
        if (e.state === "walk") {
          patrol(w, e, 0.42, 8, 12);
          if (e.t > 150 + (e.id % 5) * 20) { e.state = "peck"; e.t = 0; }
        } else if (e.t > 46) { e.state = "walk"; e.t = 0; }
      } else if (e.type === "wasp") {
        e.x = e.x0 + Math.sin(e.t * 0.026) * e.rx;
        e.y = e.y0 + Math.sin(e.t * 0.061) * e.ry;
        e.dir = Math.cos(e.t * 0.026) >= 0 ? 1 : -1;
      } else if (e.type === "dres") stepDres(w, e, px, py);
      else if (e.type === "granny") stepGranny(w, e, px, py);
    }
    for (const pot of w.pots) stepPot(w, pot);
    w.pots = w.pots.filter((q) => !q.done);
  }

  function stepDres(w, e, px, py) {
    if (e.stun > 0) e.stun--;
    const speed = e.hp === 1 ? 0.62 : 0.45;
    if (e.state === "walk") {
      patrol(w, e, speed, 8, 24);
      const ahead = (px - e.x) * e.dir;
      if (w.state === "play" && e.t > 30 && ahead > 0 && ahead < 92 && Math.abs(py - e.y) < 30) {
        e.state = "alert";
        e.t = 0;
        emit(w, "dresAlert", { x: e.x, y: e.y - 40 });
      }
    } else if (e.state === "alert") {
      if (e.t > 24) { e.state = "charge"; e.t = 0; }
    } else if (e.state === "charge") {
      const moved = patrol(w, e, e.hp === 1 ? 1.6 : 1.35, 10, 24);
      if (!moved || e.t > 88) {
        if (!moved) e.dir = -e.dir; // patrol juz obrocil - niech dyszy przodem do gracza
        e.state = "pant";
        e.t = 0;
      }
    } else if (e.state === "pant") {
      if (e.t > 50) {
        e.state = "walk";
        e.t = 0;
        if ((px - e.x) * e.dir < 0) e.dir = -e.dir;
      }
    } else if (e.state === "stun") {
      const nx = e.x + e.vx;
      if (floorAhead(w, nx + Math.sign(e.vx) * 8, e.y) && !wallAhead(w, nx + Math.sign(e.vx) * 8, e.y, 24)) e.x = nx;
      e.vx *= 0.9;
      if (e.t > 34 + 30) {
        e.state = "walk";
        e.t = 0;
        if ((px - e.x) * e.dir < 0) e.dir = -e.dir;
      }
    }
  }

  function stepGranny(w, e, px, py) {
    const below = py > e.y + 6;
    const close = Math.abs(px - e.x) < 74 && py - e.y < 190;
    if (e.state === "idle") {
      if (below && close && e.t > 96 && w.state === "play") { e.state = "raise"; e.t = 0; emit(w, "grannyAlert", { x: e.x, y: e.y - 20, id: e.id }); }
    } else if (e.state === "raise") {
      if (e.t > 36) {
        w.pots.push({ x: e.x, y: e.y - 4, vy: -0.6, t: 0 });
        e.state = "idle";
        e.t = 0;
        emit(w, "potDrop", { x: e.x, y: e.y });
      }
    }
  }

  function stepPot(w, pot) {
    pot.t++;
    pot.vy = Math.min(3.3, pot.vy + 0.14);
    const prev = pot.y + 6;
    pot.y += pot.vy;
    const hit = near(w, pot.x - 5, 10).some((s) => pot.x + 4 > s.x && pot.x - 4 < s.x + s.w && prev <= s.y + 1 && pot.y + 6 >= s.y);
    if (hit) smash(w, pot);
    if (pot.y > w.lv.h + 40) pot.done = true;
  }

  function smash(w, pot) {
    if (pot.done) return;
    pot.done = true;
    emit(w, "potSmash", { x: pot.x, y: pot.y + 2 });
  }

  function stepGone(e) {
    e.gone++;
    if (e.type === "pigeon") {
      e.vy = Math.max(-2.6, e.vy - 0.02);
      e.vx = Math.sign(e.vx) * Math.min(2.6, Math.abs(e.vx) + 0.04);
      if (e.gone > 14) { e.x += e.vx; e.y += e.vy; }
    } else if (e.type === "wasp") {
      e.vy = Math.min(5, e.vy + 0.25);
      e.y += e.vy;
    }
  }

  function stepItems(w) {
    w.items.forEach((it) => {
      it.t++;
      it.vy = Math.min(4, it.vy + 0.18);
      const prev = it.y;
      it.x += it.vx;
      it.y += it.vy;
      if (it.vy > 0) {
        const s = near(w, it.x, 1).find((q) => it.x >= q.x && it.x < q.x + q.w && prev <= q.y + 1 && it.y >= q.y);
        if (s) {
          it.y = s.y;
          it.vy = it.vy > 1.2 ? -it.vy * 0.45 : 0;
          it.vx *= 0.7;
        }
      }
      if (it.t > 480 || it.y > w.lv.h + 40) it.done = true;
    });
    w.items = w.items.filter((it) => !it.done);
  }

  return { create, step, respawn, hitbox, MAX_HP, SECONDS, YOYO_TIME, RUN };
})();
