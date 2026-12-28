/*
 * Klej: petla 60 Hz, ekrany (tytul, wstep, gra, final), a przede wszystkim
 * tlumaczenie zdarzen ze swiata na dzwieki, efekty i wibracje.
 */

const Game = (() => {
  const { C } = Gfx;
  const STEP = 1000 / 60;
  const HALF = 1000 / 120;
  const T0 = 0.55;           // pora dnia na starcie; koniec planszy to 3
  const IRIS = 26;

  let lv = null;
  let w = null;
  let mode = "title";        // title | intro | play | win | report | timeout
  let t = 0;                 // klatki od wejscia w ekran
  let freeze = 0;            // zatrzymanie obrazu po mocnym trafieniu
  let paused = false;
  let shout = null;          // { text, t, life, color }
  let banner = null;         // { icon, line1, line2, t }
  let iris = null;           // { t, dir, then }
  let flash = 0;
  let result = null;
  let far = 0;               // najdalszy punkt trasy - od niego zalezy zmierzch
  let tv = null;             // okna w scenie koncowej
  let introSeen = false;

  // ======================= ZAPIS ===========================================

  const KEY = "osiedle95";
  const save = { best: null, muted: false, lines: false };
  function load() {
    try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (err) { /* tryb prywatny */ }
  }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (err) { /* tryb prywatny */ }
  }

  /** Wibracja: w aplikacji przez natywna obudowe, na Androidzie wprost. */
  function buzz(kind) {
    try {
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ haptic: kind }));
      else if (navigator.vibrate) navigator.vibrate({ light: 8, medium: 18, heavy: 32, success: [12, 40, 12], error: [30, 40, 30] }[kind] || 10);
    } catch (err) { /* bez wibracji tez sie da */ }
  }

  // ======================= TEKSTY ==========================================

  const DRES = ["EJ, TY!", "DAWAJ KAPSLE!", "STÓJ, MAŁY!", "MASZ PROBLEM?", "A TY DOKĄD?"];
  const GRANNY = ["CHULIGANI!", "WSZYSTKO WIDZĘ!", "POWIEM MAMIE!", "ZŁAŹ STAMTĄD!"];
  const PHONE = ["HALO, MAMO?\nJUŻ IDĘ!", "MAMO, JESZCZE\nPIĘĆ MINUT!"];
  const LOOT = {
    tape: "SKŁADANKA DISCO POLO", cart: "KARTRIDŻ 99 W 1", floppy: "DYSKIETKA Z GRĄ",
  };

  // ======================= EKRANY ==========================================

  function go(next) {
    mode = next;
    t = 0;
    Input.capture = next === "play";
  }

  function newWorld() {
    w = World.create(lv, (Date.now() & 0xffff) || 1995);
    View.reset();
    Fx.reset();
    far = 0;
    shout = null;
    banner = null;
    tv = null;
    result = null;
    freeze = 0;
    flash = 0;
    lv.ents.forEach((e, i) => { if (e.type === "mum") w.ents[i].away = false; });
  }

  function toTitle() {
    newWorld();
    View.time = 1;
    View.snap(w);
    View.cam.x = 8;
    View.cam.to = { x: 8, y: View.streetY() };
    go("title");
    Sound.music("title");
    Sound.setRate(1);
  }

  function toIntro() {
    w.clock = World.SECONDS * 60;
    w.player.yo = null;
    View.cam.to = null;
    go("intro");
    Sound.play("start");
    buzz("medium");
    Sound.music(null);
  }

  function toPlay() {
    Fx.hush("mum");
    Fx.hush("kuba");
    introSeen = true;
    go("play");
    w.clock = World.SECONDS * 60;
    shout = { text: "START!", t: 0, life: 54 };
    Sound.music("level");
  }

  function restart() {
    paused = false;
    iris = { t: 0, dir: -1, then: () => {
      newWorld();
      View.time = T0;
      View.snap(w);
      toPlay();
    } };
  }

  // ======================= KROK ============================================

  function tick() {
    Input.pollPad();
    Ui.update();
    if (paused) return;
    t++;
    if (iris) {
      iris.t++;
      if (iris.t >= IRIS) {
        const { dir, then } = iris;
        iris = dir < 0 ? { t: 0, dir: 1 } : null;
        if (then) then();
      }
    }
    if (shout && ++shout.t > shout.life) shout = null;
    if (banner && ++banner.t > 130) banner = null;
    if (flash > 0) flash--;
    if (freeze > 0) { freeze--; return; }

    if (mode === "title") tickTitle();
    else if (mode === "intro") tickIntro();
    else if (mode === "play") tickPlay();
    else if (mode === "win") tickWin();
    else if (mode === "timeout") stepWorld(IDLE);
    else if (mode === "report") tickReport();
    Fx.update();
  }

  const IDLE = { left: false, right: false, jump: false, jumpPressed: false, yoPressed: false };

  function stepWorld(inp) {
    World.step(w, inp);
    w.events.forEach(onEvent);
    View.update(w, true);
  }

  function tickTitle() {
    w.clock = World.SECONDS * 60;
    View.cam.to = { x: 8 + (1 - Math.cos(t * 0.004)) * 9, y: View.streetY(), k: 0.05 };
    World.step(w, { ...IDLE, yoPressed: t % 220 === 180 });
    View.update(w, true);
  }

  function tickIntro() {
    w.clock = World.SECONDS * 60;
    View.time += (T0 - View.time) * 0.03;
    World.step(w, IDLE);
    View.update(w, true);
    const mum = () => ({ x: View.cam.dx + Stage.w - 20, y: View.cam.dy + 64 });
    const kuba = () => ({ x: w.player.x + 5, y: w.player.y - 10 });
    if (t === 24) { Fx.say("mum", mum, "KUBAAA!", 70, { loud: true, lean: 0.9, pin: true }); Sound.play("ej"); buzz("light"); }
    if (t === 78) { Fx.say("mum", mum, "DO DOMU! O 19:00\nDOBRANOCKA!", 130, { lean: 0.9, pin: true }); Sound.play("granny"); }
    if (t === 176) { Fx.say("kuba", kuba, "JUŻ LECĘ, MAMO!", 76); Sound.play("cap"); }
    if (t === 250) toPlay();
  }

  function tickPlay() {
    if (w.state === "dead") tickDead();
    const inp = iris && iris.dir < 0 ? (Input.poll(), IDLE) : Input.poll();
    stepWorld(inp);
    const p = w.player;
    far = Math.max(far, p.x);
    const goal = T0 + (3 - T0) * Math.max(0, Math.min(1, (far - 260) / (lv.door.x - 700)));
    View.time += (goal - View.time) * 0.02;
    if (p.ground && Math.abs(p.vx) > 1.7 && w.frame % 9 === 0) Fx.dust(p.x + 5 - p.face * 5, p.y + 20, 1, -p.face * 0.3);
    if (w.state === "win") beginWin();
    if (w.state === "timeout") go("timeout");
  }

  function tickDead() {
    if (w.stateT === 58 && !iris) {
      iris = { t: 0, dir: -1, then: () => {
        World.respawn(w);
        Fx.reset();
        View.snap(w);
        Sound.music("level");
        Sound.setRate(w.warned ? 1.2 : 1);
      } };
    }
  }

  // ======================= FINAL ===========================================

  function beginWin() {
    go("win");
    Sound.music(null);
    Sound.play("fanfare");
    buzz("success");
    Fx.confetti(w.player.x + 5, w.player.y - 10, 44);
    shout = { text: "ZDĄŻYŁ!", t: 0, life: 84 };
    result = grade();
    // kolejnosc, w jakiej blok wlacza telewizory
    tv = [];
    for (let row = 0; row < 4; row++) for (let c = 0; c < lv.home.cols; c++) {
      if (row === lv.home.mum[1] && Math.abs(c - lv.home.mum[0]) < 1) continue;
      if (row === 3 && c === lv.home.stairs) continue;
      const d = Math.hypot(c - lv.home.mum[0] + 1, (row - 3) * 1.4);
      tv.push({ row, c, at: 236 + Math.round(d * 20) + ((c * 7 + row * 3) % 9), on: false });
    }
  }

  function grade() {
    const s = w.stats;
    const left = Math.max(0, w.clock) / 60;
    const caps = s.caps / lv.capTotal;
    const loot = s.treasures.filter(Boolean).length;
    const pct = 44 * Math.min(1, caps / 0.95) + 26 * (loot / 3) + 15 * Math.min(1, left / 90) + 15 * Math.max(0, 1 - s.deaths / 4);
    const g = pct >= 90 ? 6 : pct >= 74 ? 5 : pct >= 56 ? 4 : pct >= 38 ? 3 : 2;
    const score = s.score + Math.round(left) * 20 + (s.deaths === 0 ? 1000 : 0);
    const res = { caps: s.caps, capTotal: lv.capTotal, treasures: s.treasures.slice(), clock: w.clock, deaths: s.deaths, score, grade: g, pct };
    const b = save.best;
    res.record = !b || g > b.grade || (g === b.grade && score > b.score);
    if (res.record) { save.best = { grade: g, score }; store(); }
    return res;
  }

  let winPose = "win1";
  let heroGone = false;
  function tickWin() {
    const p = w.player;
    World.step(w, IDLE);
    View.update(w, true);
    heroGone = t > 118;
    if (t < 74) {
      winPose = (t >> 3) % 2 ? "win1" : "win2";
      if (t % 18 === 0) Fx.confetti(p.x + 5 + (t % 36 ? 30 : -30), p.y - 30, 8);
    } else if (t < 88) {
      winPose = "back1";
      p.x += (lv.door.x - 5 - p.x) * 0.3;
    } else winPose = (t >> 3) % 2 ? "back1" : "back2";
    if (t === 86) Sound.play("door");
    if (t === 118) Sound.play("door");
    if (t === 142) Sound.play("light", { i: 0 });
    if (t === 160) { w.ents.forEach((e) => { if (e.type === "mum") e.away = true; }); Sound.play("light", { i: 1 }); }
    if (t === 178) Sound.play("light", { i: 2 });
    if (t === 186) {
      const [mx, my] = lv.home.pane(...lv.home.mum);
      Fx.say("mum", () => ({ x: mx + 11, y: my }), "UMYJ RĘCE!", 92);
      Sound.music("lullaby");
    }
    if (t === 214) View.cam.to = { x: lv.home.x + lv.home.w / 2 - Stage.w / 2, y: lv.home.roof - 42, k: 0.018 };
    let rang = false;
    tv.forEach((o) => {
      if (!o.on && t >= o.at) { o.on = true; if (!rang) Sound.play("blip"); rang = true; }
    });
    if (t > 440) { go("report"); }
  }

  function tickReport() {
    World.step(w, IDLE);
    View.update(w, true);
    const n = (t - 24) / 20;
    if (n >= 0 && n < 5 && Number.isInteger(n)) Sound.play("select");
    if (((t > 24 && t < 42) || (t > 104 && t < 122)) && t % 3 === 0) Sound.play("count");
    if (t === Ui.STAMP_AT) { Sound.play("stamp"); Fx.shake(4, 12); buzz("heavy"); }
    if (t === Ui.STAMP_AT + 16 && result.grade >= 5) { Sound.play("treasure"); }
  }

  /** Swiatla w bloku podczas sceny koncowej. */
  function overlay(ctx, cx, cy) {
    if (!tv) return;
    const f = [0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1][Math.floor(View.frame / 7) % 12];
    const put = (name, c, row) => {
      const [x, y] = lv.home.pane(c, row);
      View.sprite(ctx, name, x - cx, y - cy, false, "ui.0");
    };
    const late = mode === "report" ? 9999 : t;
    if (late >= 142) put("tv.2", lv.home.stairs, 3);
    if (late >= 178) put("tv." + f, lv.home.mum[0] - 1, 3);
    tv.forEach((o) => { if (o.on) put("tv." + f, o.c, o.row); });
  }

  // ======================= ZDARZENIA =======================================

  function hit(stop, shake, haptic) {
    freeze = Math.max(freeze, stop);
    if (shake) Fx.shake(shake);
    if (haptic) buzz(haptic);
  }

  const stompColors = [C.white, C.yellow, C.cyan];

  function onEvent(e) {
    const p = w.player;
    const near = e.x === undefined || Math.abs(e.x - p.x) < Stage.w * 0.75;
    const snd = (name, data) => { if (near) Sound.play(name, data); };
    switch (e.name) {
      case "jump": snd("jump"); Fx.dust(e.x, e.y, 3); break;
      case "land":
        snd("land", e);
        Fx.dust(e.x - 4, e.y, e.hard ? 4 : 2, -0.6);
        Fx.dust(e.x + 4, e.y, e.hard ? 4 : 2, 0.6);
        break;
      case "skid": snd("skid"); Fx.dust(e.x, e.y, 5, -e.dir); break;
      case "bonk": snd("bonk"); break;
      case "yoyo": snd("yoyo"); break;
      case "cap":
        snd("cap");
        Fx.spark(e.x, e.y, C.yellow);
        Fx.spark(e.x + 5, e.y - 4, C.white);
        Ui.bump("caps");
        buzz("light");
        break;
      case "points": Fx.pop(e.x, e.y, String(e.pts), e.pts >= 1000 ? C.yellow : e.pts >= 400 ? C.pink : C.white); break;
      case "crate": snd("crate"); Fx.splinters(e.x, e.y); hit(3, 2, "medium"); break;
      case "spring":
        snd("spring");
        Fx.dust(e.x, e.y + 2, 5, 0, [C.white, C.pink, C.yellow]);
        Fx.ring(e.x, e.y, C.white, 18, 12);
        buzz("medium");
        break;
      case "pigeonHit": snd("stomp", e); snd("flap"); Fx.feathers(e.x, e.y, 7); Fx.hitStar(e.x, e.y - 4); hit(4, 2, "medium"); break;
      case "waspHit": snd("stomp", e); Fx.burst(e.x, e.y, 8, [C.yellow, C.ink, C.white], 1.8); Fx.hitStar(e.x, e.y); hit(4, 2, "medium"); break;
      case "dresAlert": {
        snd("ej");
        const who = w.ents.find((q) => q.type === "dres" && q.state === "alert" && Math.abs(q.x - e.x) < 2);
        if (who) Fx.say("dres" + who.id, () => (who.alive && who.state !== "stun" ? { x: who.x, y: who.y - 44 } : null), DRES[who.id % DRES.length], 64);
        break;
      }
      case "dresHit": snd("stomp", { combo: 1 }); Fx.hitStar(e.x, e.y); Fx.burst(e.x, e.y, 7, stompColors, 2); capFlies(e); hit(5, 3, "medium"); break;
      case "dresDown": snd("stomp", { combo: 3 }); snd("hit"); Fx.hitStar(e.x, e.y); Fx.burst(e.x, e.y, 10, stompColors, 2.4); hit(7, 4, "heavy"); break;
      case "grannyAlert": {
        const g = w.ents[e.id];
        snd("granny");
        Fx.say("granny" + e.id, () => ({ x: g.x, y: g.y - 18 }), GRANNY[e.id % GRANNY.length], 66, { small: true });
        break;
      }
      case "potDrop": snd("whistle"); break;
      case "potSmash": snd("smash"); Fx.shards(e.x, e.y); if (near) Fx.shake(1, 5); break;
      case "alarm": snd("alarm"); Fx.say("auto", () => ({ x: e.x, y: e.y - 8 }), "IU! IU! IU!", 110, { small: true }); break;
      case "soda":
        snd("soda");
        Fx.drops(e.x, e.y);
        Fx.ring(e.x, e.y, C.orange, 22, 16);
        Ui.bump("hp");
        Fx.pop(p.x + 5, p.y - 14, e.full ? "ORANŻADA!" : "+1 ♥", C.orange);
        buzz("success");
        break;
      case "treasure":
        snd("treasure");
        banner = { icon: e.kind, line1: LOOT[e.kind], line2: `SKARB ${w.stats.treasures.filter(Boolean).length} Z 3`, t: 0 };
        Fx.ring(e.x, e.y, C.yellow, 40, 26);
        Fx.ring(e.x, e.y, C.white, 26, 20);
        Fx.burst(e.x, e.y, 16, [C.yellow, C.white, C.pink, C.cyan], 2.8);
        Ui.bump("tr");
        flash = 6;
        hit(16, 0, "success");
        break;
      case "checkpoint": {
        const b = w.ents.find((q) => q.type === "checkpoint" && q.x === e.x);
        b.ringT = 70;
        snd("phone");
        const nr = w.ents.filter((q) => q.type === "checkpoint" && q.x < e.x).length;
        Fx.say("tel", () => ({ x: e.x, y: e.y - 50 }), PHONE[nr % PHONE.length], 120);
        Fx.ring(e.x, e.y - 24, C.yellow, 34, 24);
        buzz("success");
        break;
      }
      case "hurt":
        snd("hurt");
        Fx.hitStar(e.x, e.y);
        Fx.burst(e.x, e.y, 8, e.how === "nettle" ? [C.green, C.lime, C.white] : [C.red, C.white, C.pink], 2);
        Ui.bump("hp");
        hit(7, 4, "error");
        break;
      case "die":
        Sound.music(null);
        snd("die");
        Ui.bump("hp");
        hit(e.how === "pit" ? 4 : 12, 5, "error");
        break;
      case "hurry":
        Sound.play("hurry");
        Sound.setRate(1.2);
        shout = { text: "SZYBCIEJ!", t: 0, life: 90, color: C.red };
        buzz("error");
        break;
      case "tick": Sound.play("tick"); Ui.bump("clock"); buzz("light"); break;
      case "timeout": Sound.music(null); Sound.play("timeout"); buzz("error"); break;
      default:
    }
  }

  /** Po pierwszym trafieniu dresowi spada czapka. */
  function capFlies(e) {
    const id = "czapka" + e.x;
    caps.push({ id, x: e.x, y: e.y - 6, vx: e.dir * 1.3, vy: -3, t: 0 });
  }
  const caps = [];
  function drawCaps(ctx, cx, cy) {
    for (let i = caps.length - 1; i >= 0; i--) {
      const c = caps[i];
      if (!paused && freeze <= 0) { c.t++; c.vy += 0.18; c.x += c.vx; c.y += c.vy; }
      if (c.t > 70) { caps.splice(i, 1); continue; }
      View.sprite(ctx, "dres.czapka", c.x - cx, c.y - cy, (c.t >> 3) % 2 === 1);
    }
  }

  // ======================= MENU I GESTY ====================================

  function items() {
    return [
      ["resume", "GRAJ DALEJ", true],
      ["sound", save.muted ? "DŹWIĘK: NIE" : "DŹWIĘK: TAK"],
      ["lines", save.lines ? "STARY TELEWIZOR: TAK" : "STARY TELEWIZOR: NIE"],
      ["restart", "OD NOWA"],
    ];
  }

  function pause(on, quiet) {
    if (on === paused || (on && mode !== "play")) return;
    paused = on;
    Input.capture = !on && mode === "play";
    if (!quiet) Sound.play("pause");
    Sound.duck(on);
  }

  function choose(id) {
    if (id === "resume") pause(false);
    else if (id === "sound") { save.muted = !save.muted; Sound.setMuted(save.muted); store(); Sound.play("select"); }
    else if (id === "lines") { save.lines = !save.lines; Stage.setLines(save.lines); store(); Sound.play("select"); }
    else if (id === "restart") { pause(false, true); Input.capture = false; Sound.play("start"); restart(); }
  }

  function advance() {
    if (iris) return;
    if (mode === "title" && t > 40) { if (introSeen) { Sound.play("start"); restart(); } else toIntro(); }
    else if (mode === "intro" && t > 20) toPlay();
    else if (mode === "timeout" && t > 70) { Sound.play("start"); restart(); }
    else if (mode === "win" && t > 100 && t < 430) t = 430;
    else if (mode === "report" && t > Ui.STAMP_AT + 40) { Sound.play("select"); iris = { t: 0, dir: -1, then: toTitle }; }
    else if (mode === "report" && t < Ui.STAMP_AT) t = Ui.STAMP_AT - 1;
  }

  function onTap(p) {
    if (paused) { const id = Ui.hit(p); if (id) choose(id); return; }
    if (mode === "play") { if (Input.inPause(p)) pause(true); return; }
    advance();
  }

  function onKey(code) {
    if (code === "Escape" || code === "KeyP") {
      if (mode === "play") pause(!paused);
      return;
    }
    if (code === "KeyM") { choose("sound"); return; }
    if (paused) { if (code === "Enter" || code === "Space" || code === "PadA") pause(false); return; }
    if (code === "Enter" || code === "Space" || code === "PadA" || code === "KeyZ") advance();
  }

  // ======================= RYSOWANIE =======================================

  function render() {
    const { ctx } = Stage;
    const frame = View.frame;
    const win = mode === "win";
    View.draw(ctx, w, {
      overlay: (c, cx, cy) => { overlay(c, cx, cy); drawCaps(c, cx, cy); },
      hints: mode === "play" && !shout && !paused,
      hideHero: (win && heroGone) || mode === "report",
      pose: win ? winPose : null,
    });
    if (mode === "title") Ui.title(ctx, t, save.best, installHint());
    if (mode === "play" || win) {
      if (mode === "play") Ui.controls(ctx, (View.hintAt(w) || {}).btn, frame);
      if (!win || t < 210) Ui.hud(ctx, w, frame);
    }
    if (mode === "intro" && t % 40 < 26) Font.draw(ctx, Input.touchUi ? "DOTKNIJ, ABY POMINĄĆ" : "SPACJA: POMIŃ", Stage.w / 2, Stage.h - 14, { align: 0.5, kind: "micro", color: C.lilacL });
    if (shout) Ui.shout(ctx, shout.text, shout.t, shout.life, shout.color);
    if (banner) Ui.banner(ctx, banner.icon, banner.line1, banner.line2, banner.t, 130);
    if (mode === "timeout") Ui.timeout(ctx, t);
    if (mode === "report") {
      const o = Fx.offset();
      ctx.save();
      ctx.translate(o.x, o.y);
      Ui.report(ctx, t, result);
      ctx.restore();
    }
    if (flash > 0) Ui.flash(ctx, flash / 9);
    if (iris) {
      const p = View.playerPx(w.player);
      const x = mode === "play" ? p.x - View.cam.dx : Stage.w / 2;
      const y = mode === "play" ? Math.min(Stage.h - 50, p.y - 10 - View.cam.dy) : Stage.h / 2;
      const max = Math.hypot(Math.max(x, Stage.w - x), Math.max(y, Stage.h - y)) + 4;
      const k = iris.dir < 0 ? 1 - iris.t / IRIS : iris.t / IRIS;
      Ui.iris(ctx, Math.round(x), Math.round(y), max * k * k);
    }
    if (paused) Ui.menu(ctx, "PAUZA", items(), frame);
  }

  /** Podpowiedz dla Safari: z ekranu poczatkowego gra jest pelnoekranowa. */
  function installHint() {
    if (!Input.touchUi || window.self !== window.top || window.ReactNativeWebView) return "";
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (!ios || navigator.standalone) return "";
    return "PEŁNY EKRAN: UDOSTĘPNIJ + DO EKRANU POCZĄTKOWEGO";
  }

  // ======================= PETLA ===========================================

  let last = 0;
  let acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = now - last;
    last = now;
    if (dt > 200 || dt < 0) dt = STEP; // powrot z tla
    // zegar przegladarki drga; przyciagamy do rownych klatek 60/120 Hz
    const k = Math.max(1, Math.round(dt / HALF));
    if (Math.abs(dt - k * HALF) < 1.3) dt = k * HALF;
    acc += dt;
    let n = 0;
    while (acc >= STEP - 0.4 && n < 5) { tick(); acc -= STEP; n++; }
    if (n === 5) acc = 0;
    if (n) render();
  }

  function relayout() {
    Input.layout(Stage.w, Stage.h, Stage.inset);
    if (w) {
      const to = View.cam.to;
      View.snap(w);
      View.cam.to = to;
    }
  }

  function boot() {
    load();
    Stage.onresize = relayout;
    Stage.init();
    Stage.setLines(save.lines);
    Input.init();
    Scenery.init();
    lv = Level.define();
    View.init(lv);
    Sound.setMuted(save.muted);
    Input.onTap = onTap;
    Input.onKey = onKey;
    Input.onGesture = () => Sound.unlock();
    // telefon, powiadomienie, zmiana karty: gra czeka w pauzie (pagehide wysyla
    // tez natywna obudowa, gdy ktos wysunie centrum sterowania)
    const sleep = () => { pause(true, true); Sound.suspend(); Input.release(); };
    document.addEventListener("visibilitychange", () => (document.hidden ? sleep() : Sound.resume()));
    window.addEventListener("pagehide", sleep);
    window.addEventListener("pageshow", () => Sound.resume());
    toTitle();
    relayout();
    last = performance.now();
    requestAnimationFrame(loop);
  }

  return {
    boot,
    // dla testow: podglad stanu, reczne krecenie petla i wejscie z nagrania
    test: { tick, render, restart, get state() { return { w, lv, mode, t, paused, result }; } },
  };
})();
