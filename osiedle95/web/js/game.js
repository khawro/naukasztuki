/*
 * Klej: petla 60 Hz, ekrany (tytul, wybor planszy, wstep, gra, final), a przede
 * wszystkim tlumaczenie zdarzen ze swiata na dzwieki, efekty i wibracje.
 */

const Game = (() => {
  const { C } = Gfx;
  const STEP = 1000 / 60;
  const HALF = 1000 / 120;
  const IRIS = 26;

  let nr = 0;                // numer planszy
  let lv = null;
  let w = null;
  let scene = null;          // rezyseria wstepu i finalu tej planszy
  let stale = false;         // w tle czeka juz nowsza wersja gry
  let mode = "title";        // title | select | intro | play | win | report | timeout
  let t = 0;                 // klatki od wejscia w ekran
  let freeze = 0;            // zatrzymanie obrazu po mocnym trafieniu
  let paused = false;
  let sel = 0;               // guzik wskazany z klawiatury albo pada
  let shout = null;          // { text, t, life, color, y }
  let banner = null;         // { icon, line1, line2, t }
  let iris = null;           // { t, dir, then }
  let flash = 0;
  let result = null;
  let far = 0;               // najdalszy punkt trasy - od niego zalezy zmierzch
  const introSeen = [];

  // ======================= ZAPIS ===========================================

  const KEY = "osiedle95";
  const save = { best: null, best2: null, last: 0, muted: false, lines: false };
  const bestKey = (i) => (i ? "best" + (i + 1) : "best");
  function restore() {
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

  // ======================= SCENY ===========================================

  /** Uchwyt dla rezysera: co widzi i czym moze ruszac. */
  const g = {
    get t() { return t; },
    get w() { return w; },
    get lv() { return lv; },
    get mode() { return mode; },
    buzz,
    shout: (text, life, opt) => { shout = { text, t: 0, life, ...opt }; },
  };
  let cue = null;            // biezaca lista wskazowek

  function resetScene() {
    Object.assign(g, { pose: null, gone: false, windows: null, stairs: false, beside: false });
    cue = null;
  }

  // ======================= EKRANY ==========================================

  function go(next) {
    mode = next;
    t = 0;
    sel = 0;
    Input.capture = next === "play";
  }

  /** Wczytuje plansze. Trwa chwile, wiec tylko przy zaslonietym ekranie. */
  function load(n) {
    nr = n;
    lv = Level.define(n);
    scene = Scenes.of(lv.info.id);
    View.init(lv);
    Ui.use(lv.info);
  }

  function newWorld() {
    w = World.create(lv, (Date.now() & 0xffff) || 1995);
    View.reset();
    Fx.reset();
    far = 0;
    shout = null;
    banner = null;
    result = null;
    freeze = 0;
    flash = 0;
    hats = [];
    resetScene();
    lv.ents.forEach((e, i) => { if (e.type === "mum") w.ents[i].away = false; });
  }

  function toTitle() {
    if (stale) return location.reload();
    newWorld();
    View.time = 1;
    View.snap(w);
    View.cam.x = 8;
    View.cam.to = { x: 8, y: View.streetY() };
    if (scene.title) scene.title(g);
    go("title");
    Sound.music("title");
    Sound.setRate(1);
  }

  function toSelect() {
    if (mode !== "title") toTitle();
    go("select");
    sel = nr;
  }

  /** Plansza wybrana: ta sama wchodzi plynnie z tytulu, inna zza przeslony. */
  function pick(n) {
    save.last = n;
    store();
    if (n === nr && !introSeen[n] && mode === "select") { toIntro(); return; }
    Sound.play("start");
    iris = { t: 0, dir: -1, then: () => {
      if (n !== nr) load(n);
      newWorld();
      View.time = introSeen[n] ? lv.info.dusk[0] : 1;
      View.snap(w);
      if (introSeen[n]) toPlay();
      else toIntro();
    } };
  }

  function toIntro() {
    w.clock = World.SECONDS * 60;
    w.player.yo = null;
    View.cam.to = null;
    cue = Scenes.director(scene.intro);
    if (scene.start) scene.start(g);
    go("intro");
    Sound.play("start");
    buzz("medium");
    Sound.music(null);
  }

  function toPlay() {
    ["mum", "kuba", "karpiarz", "karp"].forEach(Fx.hush);
    introSeen[nr] = true;
    View.cam.to = null;
    ZimaView.hands(true);
    w.player.face = 1;
    go("play");
    w.clock = World.SECONDS * 60;
    shout = { text: "START!", t: 0, life: 54 };
    Sound.music(lv.info.music.play);
  }

  function restart() {
    paused = false;
    iris = { t: 0, dir: -1, then: () => {
      newWorld();
      View.time = lv.info.dusk[0];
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

    if (mode === "title" || mode === "select") tickTitle();
    else if (mode === "intro") tickIntro();
    else if (mode === "play") tickPlay();
    else if (mode === "win") tickWin();
    else if (mode === "timeout") stepWorld(IDLE);
    else if (mode === "report") tickReport();
    stepHats();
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
    View.time += (lv.info.dusk[0] - View.time) * 0.03;
    World.step(w, IDLE);
    View.update(w, true);
    cue(g);
    if (t === scene.introEnd) toPlay();
  }

  function tickPlay() {
    if (w.state === "dead") tickDead();
    const inp = iris && iris.dir < 0 ? (Input.poll(), IDLE) : Input.poll();
    stepWorld(inp);
    const p = w.player;
    far = Math.max(far, p.x);
    const [dawn, night] = lv.info.dusk;
    const goal = dawn + (night - dawn) * Math.max(0, Math.min(1, (far - 260) / (lv.door.x - 700)));
    View.time += (goal - View.time) * 0.02;
    if (p.ground && Math.abs(p.vx) > 1.7 && w.frame % 9 === 0) {
      Fx.dust(p.x + 5 - p.face * 5, p.y + 20, 1, -p.face * 0.3);
      if (p.ride || p.ground.tag === "lod") Sound.play("glide");
    }
    if (w.state === "win") beginWin();
    if (w.state === "timeout") go("timeout");
  }

  function tickDead() {
    if (w.stateT === 58 && !iris) {
      iris = { t: 0, dir: -1, then: () => {
        World.respawn(w);
        Fx.reset();
        View.snap(w);
        Sound.music(lv.info.music.play);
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
    shout = { text: lv.info.won, t: 0, life: 84 };
    result = grade();
    cue = Scenes.director(scene.final);
    scene.begin(g);
  }

  function grade() {
    const s = w.stats;
    const left = Math.max(0, w.clock) / 60;
    const caps = s.caps / lv.capTotal;
    const loot = s.treasures.filter(Boolean).length;
    const pct = 44 * Math.min(1, caps / 0.95) + 26 * (loot / 3) + 15 * Math.min(1, left / 90) + 15 * Math.max(0, 1 - s.deaths / 4);
    const mark = pct >= 90 ? 6 : pct >= 74 ? 5 : pct >= 56 ? 4 : pct >= 38 ? 3 : 2;
    const score = s.score + Math.round(left) * 20 + (s.deaths === 0 ? 1000 : 0);
    const res = { caps: s.caps, capTotal: lv.capTotal, treasures: s.treasures.slice(), clock: w.clock, deaths: s.deaths, score, grade: mark, pct };
    const b = save[bestKey(nr)];
    res.record = !b || mark > b.grade || (mark === b.grade && score > b.score);
    if (res.record) { save[bestKey(nr)] = { grade: mark, score }; store(); }
    return res;
  }

  function tickWin() {
    World.step(w, IDLE);
    View.update(w, true);
    scene.step(g);
    cue(g);
    scene.after(g);
    if (t > scene.finalEnd) go("report");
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

  // ======================= ZDARZENIA =======================================

  function hit(stop, shake, haptic) {
    freeze = Math.max(freeze, stop);
    if (shake) Fx.shake(shake);
    if (haptic) buzz(haptic);
  }

  const stompColors = [C.white, C.yellow, C.cyan];
  const SNOW = [C.snow, C.snowB, C.white];
  const ICE = [C.ice, C.white, C.cyan];
  const GIFT = [C.red, C.yellow, C.white, C.teal, C.pink];
  const winter = () => lv.info.theme === "zima";

  function onEvent(e) {
    const p = w.player;
    const near = e.x === undefined || Math.abs(e.x - p.x) < Stage.w * 0.75;
    const snd = (name, data) => { if (near) Sound.play(name, data); };
    switch (e.name) {
      case "jump": snd("jump"); Fx.dust(e.x, e.y, 3); break;
      case "land":
        snd("land", { hard: e.hard, on: winter() && (e.tag || "kra") });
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
      case "crate":
        if (winter()) { snd("gift"); Fx.chunks(e.x, e.y, 16, GIFT, 2.4); Fx.spark(e.x, e.y - 6, C.yellow); } else { snd("crate"); Fx.splinters(e.x, e.y); }
        hit(3, 2, "medium");
        break;
      case "spring":
        snd("spring");
        Fx.dust(e.x, e.y + 2, 5, 0, [C.white, C.pink, C.yellow]);
        Fx.ring(e.x, e.y, C.white, 18, 12);
        buzz("medium");
        break;
      case "pigeonHit": snd("stomp", e); snd("flap"); Fx.feathers(e.x, e.y, 7); Fx.hitStar(e.x, e.y - 4); hit(4, 2, "medium"); break;
      case "waspHit":
        snd("stomp", e);
        if (winter()) { snd("caw"); Fx.feathers(e.x, e.y, 5); } else Fx.burst(e.x, e.y, 8, [C.yellow, C.ink, C.white], 1.8);
        Fx.hitStar(e.x, e.y);
        hit(4, 2, "medium");
        break;
      case "dresAlert": {
        snd("ej");
        const who = w.ents.find((q) => q.type === "dres" && q.state === "alert" && Math.abs(q.x - e.x) < 2);
        if (who) Fx.say("dres" + who.id, () => (who.alive && who.state !== "stun" ? { x: who.x, y: who.y - 44 } : null), line(lv.info.dres, who.id), 64);
        break;
      }
      case "dresHit": snd("stomp", { combo: 1 }); Fx.hitStar(e.x, e.y); Fx.burst(e.x, e.y, 7, stompColors, 2); hatFlies(e); hit(5, 3, "medium"); break;
      case "dresDown": snd("stomp", { combo: 3 }); snd("hit"); Fx.hitStar(e.x, e.y); Fx.burst(e.x, e.y, 10, stompColors, 2.4); hit(7, 4, "heavy"); break;
      case "grannyAlert": {
        const who = w.ents[e.id];
        snd("granny");
        Fx.say("granny" + e.id, () => ({ x: who.x, y: who.y - 18 }), line(lv.info.granny, e.id), 66, { small: true });
        break;
      }
      case "potDrop": snd("whistle"); break;
      case "potSmash": snd("smash"); Fx.shards(e.x, e.y); if (near) Fx.shake(1, 5); break;
      case "alarm": snd("alarm"); Fx.say("auto", () => ({ x: e.x, y: e.y - 8 }), "IU! IU! IU!", 110, { small: true }); break;
      case "soda":
        snd("soda");
        if (winter()) Fx.drops(e.x, e.y, [C.red, C.magenta, C.pink]);
        else Fx.drops(e.x, e.y);
        Fx.ring(e.x, e.y, winter() ? C.pink : C.orange, 22, 16);
        Ui.bump("hp");
        Fx.pop(p.x + 5, p.y - 14, e.full ? lv.info.drink : "+1 ♥", winter() ? C.pink : C.orange);
        buzz("success");
        break;
      case "treasure":
        snd("treasure");
        banner = { icon: e.kind, line1: lv.info.loot[e.nr][1], line2: `SKARB ${w.stats.treasures.filter(Boolean).length} Z 3`, t: 0 };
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
        const which = w.ents.filter((q) => q.type === "checkpoint" && q.x < e.x).length;
        Fx.say("tel", () => ({ x: e.x, y: e.y - 50 }), line(lv.info.phone, which), 120);
        Fx.ring(e.x, e.y - 24, C.yellow, 34, 24);
        buzz("success");
        break;
      }
      case "hurt":
        snd("hurt");
        Fx.hitStar(e.x, e.y);
        Fx.burst(e.x, e.y, 8, e.how === "nettle" ? [C.green, C.lime, C.white] : ["sopel", "sniezka", "balwan"].includes(e.how) ? ICE : [C.red, C.white, C.pink], 2);
        Ui.bump("hp");
        hit(7, 4, "error");
        break;
      case "die":
        Sound.music(null);
        snd("die");
        Ui.bump("hp");
        if (e.how === "woda") {
          snd("splash");
          Fx.chunks(e.x, e.y + 8, 18, [C.cyan, C.white, C.blue], 2.6);
          Fx.say("kuba", () => ({ x: e.x, y: Level.G - 12 }), "BRRR!", 60, { loud: true });
        }
        hit(e.how === "pit" || e.how === "woda" ? 4 : 12, 5, "error");
        break;
      case "hurry":
        Sound.play("hurry");
        Sound.setRate(1.2);
        shout = { text: "SZYBCIEJ!", t: 0, life: 90, color: C.red };
        buzz("error");
        break;
      case "tick": Sound.play("tick"); Ui.bump("clock"); buzz("light"); break;
      case "timeout": Sound.music(null); Sound.play("timeout"); buzz("error"); break;
      default: winterEvent(e, snd);
    }
  }

  const line = (list, i) => list[i % list.length];

  function winterEvent(e, snd) {
    const p = w.player;
    switch (e.name) {
      case "sanki":
        snd("sled");
        Fx.chunks(e.x, e.y, 10, SNOW, 2);
        Fx.say("kuba", () => ({ x: p.x + 5, y: p.y - 12 }), "JUHUUU!", 60, { loud: true });
        Sound.music(lv.info.music.ride);
        buzz("medium");
        break;
      case "zaspa":
        snd("drift");
        Fx.chunks(e.x + 8, e.y - 4, 26, SNOW, 3.2);
        Fx.dust(e.x, e.y, 14, 0.6, SNOW);
        Fx.ring(e.x + 6, e.y - 8, C.white, 34, 20);
        Sound.music(lv.info.music.play);
        if (w.warned) Sound.setRate(1.2);
        hit(4, 4, "heavy");
        break;
      case "sopelTrzask": snd("crack"); Fx.chunks(e.x, e.y + 2, 3, ICE, 0.8); break;
      case "sopelPekl": snd("shatter"); Fx.chunks(e.x, e.y - 4, 9, ICE, 2); break;
      case "lobuzAlert": {
        const who = w.ents[e.id];
        snd("ej");
        Fx.say("lobuz" + e.id, () => (who.alive ? { x: who.x, y: who.y - 30 } : null), line(lv.info.boys, e.id), 60);
        break;
      }
      case "sniezkaRzut": snd("throw"); break;
      case "sniezkaPac": snd("splat"); Fx.chunks(e.x, e.y, 7, SNOW, 1.6); break;
      case "lobuzDown": snd("stomp", { combo: 2 }); Fx.hitStar(e.x, e.y); Fx.chunks(e.x, e.y, 10, SNOW, 2); hit(5, 3, "medium"); break;
      case "balwanRozbity":
        snd("snowman");
        Fx.chunks(e.x, e.y - 12, 18, SNOW, 2.6);
        Fx.chunks(e.x, e.y - 20, 2, [C.orange], 1.6);
        Fx.hitStar(e.x, e.y - 14);
        hit(e.how === "sled" ? 6 : 3, e.how === "sled" ? 4 : 2, "medium");
        break;
      case "para": snd("steam"); break;
      case "hej": {
        const who = w.ents[e.id];
        snd(e.who === "kot" ? "purr" : "hoho");
        Fx.say("hej" + e.id, () => ({ x: who.x, y: who.y - (e.who === "kot" ? 14 : 36) }), e.who === "kot" ? "MRRR" : "HO, HO, HO!", 80, { small: e.who === "kot" });
        break;
      }
      default:
    }
  }

  /** Po pierwszym trafieniu dresowi spada czapka. */
  let hats = [];
  function hatFlies(e) {
    hats.push({ x: e.x, y: e.y - 6, vx: e.dir * 1.3, vy: -3, t: 0 });
  }
  function stepHats() {
    hats = hats.filter((h) => ++h.t < 70);
    hats.forEach((h) => { h.vy += 0.18; h.x += h.vx; h.y += h.vy; });
  }
  function drawHats(ctx, cx, cy) {
    hats.forEach((h) => View.sprite(ctx, View.look.dres + "czapka", h.x - cx, h.y - cy, (h.t >> 3) % 2 === 1));
  }

  // ======================= MENU I GESTY ====================================

  function items() {
    return [
      ["resume", "GRAJ DALEJ"],
      ["sound", save.muted ? "DŹWIĘK: NIE" : "DŹWIĘK: TAK"],
      ["lines", save.lines ? "STARY TELEWIZOR: TAK" : "STARY TELEWIZOR: NIE"],
      ["restart", "OD NOWA"],
      ["select", "WYBÓR PLANSZY"],
    ];
  }

  /** Guziki pod ocena; druga plansza jest ostatnia. */
  const after = () => [["again", "JESZCZE RAZ"], nr + 1 < Level.list.length ? ["next", "NASTĘPNA PLANSZA"] : ["select", "WYBÓR PLANSZY"]];

  function pause(on, quiet) {
    if (on === paused || (on && mode !== "play")) return;
    paused = on;
    sel = 0;
    Input.capture = !on && mode === "play";
    if (!quiet) Sound.play("pause");
    Sound.duck(on);
  }

  function choose(id) {
    if (iris) return;
    if (id === "resume") pause(false);
    else if (id === "sound") { save.muted = !save.muted; Sound.setMuted(save.muted); store(); Sound.play("select"); }
    else if (id === "lines") { save.lines = !save.lines; Stage.setLines(save.lines); store(); Sound.play("select"); }
    else if (id === "restart" || id === "again") { pause(false, true); Input.capture = false; Sound.play("start"); restart(); }
    else if (id === "select") { pause(false, true); Input.capture = false; Sound.play("select"); Sound.music(null); iris = { t: 0, dir: -1, then: toSelect }; }
    else if (id === "next") pick(nr + 1);
    else if (id.startsWith("plansza")) pick(Number(id.slice(7)));
  }

  /** Lista guzikow, po ktorej chodzi sie strzalkami. */
  function menu() {
    if (paused) return items().map(([id]) => id);
    if (mode === "select") return Level.list.map((_, i) => "plansza" + i);
    if (mode === "report" && t > Ui.BUTTONS_AT) return after().map(([id]) => id);
    return null;
  }

  function advance() {
    if (iris) return;
    if (mode === "title" && t > 40) { Sound.play("select"); toSelect(); }
    else if (mode === "intro" && t > 20) toPlay();
    else if (mode === "timeout" && t > 70) { Sound.play("start"); restart(); }
    else if (mode === "win" && t > 100 && t < scene.finalEnd - 10) t = scene.finalEnd - 10;
    else if (mode === "report" && t < Ui.STAMP_AT) t = Ui.STAMP_AT - 1;
  }

  function onTap(p) {
    if (menu()) { const id = Ui.hit(p); if (id) choose(id); return; }
    if (mode === "play") { if (Input.inPause(p)) pause(true); return; }
    advance();
  }

  const OK = ["Enter", "Space", "PadA", "KeyZ"];
  const MOVE = { ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1, ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1 };

  function onKey(code) {
    if (code === "Escape" || code === "KeyP") {
      if (mode === "play") pause(!paused);
      else if (mode === "select" && !iris) { Sound.play("pause"); go("title"); }
      return;
    }
    if (code === "KeyM") { choose("sound"); return; }
    const list = menu();
    if (!list) { if (OK.includes(code)) advance(); return; }
    if (MOVE[code]) { sel = (sel + MOVE[code] + list.length) % list.length; Sound.play("blip"); } else if (OK.includes(code)) choose(list[sel]);
  }

  // ======================= RYSOWANIE =======================================

  function render() {
    const { ctx } = Stage;
    const frame = View.frame;
    const win = mode === "win";
    View.draw(ctx, w, {
      overlay: (c, cx, cy) => { scene.overlay(g, c, cx, cy); drawHats(c, cx, cy); },
      hints: mode === "play" && !shout && !paused,
      hideHero: (win && g.gone) || mode === "report",
      pose: win ? g.pose || "win1" : null,
    });
    if (mode === "title") Ui.title(ctx, t, save[bestKey(nr)], installHint());
    if (mode === "select") Ui.select(ctx, t, Level.list.map((info, i) => ({ info, best: save[bestKey(i)] })), sel);
    if (mode === "play" || win) {
      if (mode === "play") Ui.controls(ctx, (View.hintAt(w) || {}).btn, frame);
      if (!win || t < 210) Ui.hud(ctx, w, frame);
    }
    if (mode === "intro" && t % 40 < 26) Font.draw(ctx, Input.touchUi ? "DOTKNIJ, ABY POMINĄĆ" : "SPACJA: POMIŃ", Stage.w / 2, Stage.h - 14, { align: 0.5, kind: "micro", color: C.lilacL });
    if (shout) Ui.shout(ctx, shout.text, shout.t, shout.life, shout.color, shout.y);
    if (banner) Ui.banner(ctx, banner.icon, banner.line1, banner.line2, banner.t, 130);
    if (mode === "timeout") Ui.timeout(ctx, t);
    if (mode === "report") {
      const o = Fx.offset();
      ctx.save();
      ctx.translate(o.x, o.y);
      Ui.report(ctx, t, result, after(), sel);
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
    if (paused) Ui.menu(ctx, "PAUZA", items(), frame, sel);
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
    restore();
    Stage.onresize = relayout;
    Stage.init();
    Stage.setLines(save.lines);
    Input.init();
    load(Level.list[save.last] ? save.last : 0);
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

  /**
   * Gra bez internetu i aktualizacje. Nowa wersja pobiera sie w tle, a my
   * przechodzimy na nia na ekranie tytulowym, nigdy w trakcie biegu.
   */
  function offline(url) {
    const sw = navigator.serviceWorker;
    // bez kontrolera to pierwsza instalacja: gra juz jest najnowsza
    if (sw.controller) sw.addEventListener("controllerchange", () => { stale = true; if (mode === "title") toTitle(); });
    sw.register(url).catch(() => {});
  }

  return {
    boot,
    offline,
    // dla testow: podglad stanu, reczne krecenie petla i wejscie z nagrania
    test: { tick, render, restart, load, go, toTitle, toSelect, toIntro, pick, newWorld, get state() { return { w, lv, nr, mode, t, paused, result, sel }; } },
  };
})();
