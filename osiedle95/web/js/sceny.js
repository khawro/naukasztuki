/*
 * Sceny przed plansza i po niej. Rezyseria to lista [klatka, co zrobic]:
 * kto przewinie scene, temu wszystko ustawia sie od razu, tylko bez halasu.
 *
 * Kazda scena dostaje od Game uchwyt g: swiat, plansze, numer klatki, poze
 * bohatera i pare drobiazgow do zapamietania na czas finalu.
 */

const Scenes = (() => {
  const { C } = Gfx;

  /** Odtwarza liste wskazowek; late = klatka juz dawno minela (przewijanie). */
  function director(list) {
    let i = 0;
    return (g) => {
      while (i < list.length && g.t >= list[i][0]) {
        const [at, fn] = list[i++];
        fn(g, g.t - at > 3);
      }
    };
  }
  const snd = (late, name, data) => { if (!late) Sound.play(name, data); };
  const say = (late, ...args) => { if (!late) Fx.say(...args); };
  const hero = (g) => () => ({ x: g.w.player.x + 5, y: g.w.player.y - 10 });

  // ======================= WSPOLNY FINAL ===================================

  /** Radosc pod klatka, a potem do srodka. */
  function goInside(g) {
    const { t, w, lv } = g;
    const p = w.player;
    g.gone = t > 118;
    if (t < 74) {
      g.pose = (t >> 3) % 2 ? "win1" : "win2";
      if (t % 18 === 0) Fx.confetti(p.x + 5 + (t % 36 ? 30 : -30), p.y - 30, 8);
    } else if (t < 88) {
      g.pose = "back1";
      p.x += (lv.door.x - 5 - p.x) * 0.3;
    } else g.pose = (t >> 3) % 2 ? "back1" : "back2";
  }

  const STAIRS = [
    [86, (g, late) => snd(late, "door")],
    [118, (g, late) => snd(late, "door")],
    [142, (g, late) => { g.stairs = true; snd(late, "light", { i: 0 }); }],
    [160, (g, late) => { g.w.ents.forEach((e) => { if (e.type === "mum") e.away = true; }); snd(late, "light", { i: 1 }); }],
    [178, (g, late) => { g.beside = true; snd(late, "light", { i: 2 }); }],
  ];

  /** Kolejnosc, w jakiej zapalaja sie okna: falami od okna mamy. */
  function windows(lv, taken) {
    const { cols, mum } = lv.home;
    const list = [];
    for (let row = 0; row < 4; row++) for (let c = 0; c < cols; c++) {
      if (taken(c, row)) continue;
      const d = Math.hypot(c - mum[0] + 1, (row - 3) * 1.4);
      list.push({ row, c, at: 236 + Math.round(d * 20) + ((c * 7 + row * 3) % 9), on: false });
    }
    return list;
  }

  function lightUp(g) {
    let rang = false;
    g.windows.forEach((o) => {
      if (o.on || g.t < o.at) return;
      o.on = true;
      if (!rang) Sound.play("blip");
      rang = true;
    });
  }

  function pane(g, ctx, cx, cy, name, c, row) {
    const [x, y] = g.lv.home.pane(c, row);
    View.sprite(ctx, name, x - cx, y - cy, false, "ui.0");
  }

  // ======================= PLANSZA 1 =======================================

  const mumFar = () => ({ x: View.cam.dx + Stage.w - 20, y: View.cam.dy + 64 });

  const dobranocka = {
    introEnd: 250,
    intro: [
      [24, (g) => { Fx.say("mum", mumFar, "KUBAAA!", 70, { loud: true, lean: 0.9, pin: true }); Sound.play("ej"); g.buzz("light"); }],
      [78, () => { Fx.say("mum", mumFar, "DO DOMU! O 19:00\nDOBRANOCKA!", 130, { lean: 0.9, pin: true }); Sound.play("granny"); }],
      [176, (g) => { Fx.say("kuba", hero(g), "JUŻ LECĘ, MAMO!", 76); Sound.play("cap"); }],
    ],

    finalEnd: 440,
    begin(g) {
      const { mum, stairs } = g.lv.home;
      g.windows = windows(g.lv, (c, row) => row === 3 && (c === stairs || c === mum[0]));
    },
    final: [
      ...STAIRS,
      [186, (g, late) => {
        const [mx, my] = g.lv.home.pane(...g.lv.home.mum);
        say(late, "mum", () => ({ x: mx + 11, y: my }), "UMYJ RĘCE!", 92);
        Sound.music(g.lv.info.music.final);
      }],
      [214, (g) => { const h = g.lv.home; View.cam.to = { x: h.x + h.w / 2 - Stage.w / 2, y: h.roof - 42, k: 0.018 }; }],
    ],
    step(g) { goInside(g); },
    after: lightUp,

    /** Caly blok oglada dobranocke: telewizory migocza w oknach. */
    overlay(g, ctx, cx, cy) {
      if (!g.windows) return;
      const f = [0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1][Math.floor(View.frame / 7) % 12];
      const put = (name, c, row) => pane(g, ctx, cx, cy, name, c, row);
      if (g.stairs) put("tv.2", g.lv.home.stairs, 3);
      if (g.beside) put("tv." + f, g.lv.home.mum[0] - 1, 3);
      g.windows.forEach((o) => { if (o.on) put("tv." + f, o.c, o.row); });
    },
  };

  // ======================= PLANSZA 2 =======================================

  const vendor = () => ({ x: 82, y: Level.G - 52 });
  const TOSS = 92;
  const CATCH = 126;

  const gwiazdka = {
    introEnd: 334,
    title() { ZimaView.hands(false); },
    start(g) {
      ZimaView.hands(false);
      g.w.player.face = -1;
      View.cam.to = { x: 8, y: View.streetY(), k: 0.08 };
    },
    intro: [
      [20, (g) => { Fx.say("karpiarz", vendor, "PROSZĘ, KARPIK\nDLA MAMY!", 78); Sound.play("vendor"); g.buzz("light"); }],
      [TOSS, () => Sound.play("toss")],
      [CATCH, (g) => {
        ZimaView.hands(true);
        Sound.play("bul");
        Fx.drops(g.w.player.x + 12, g.w.player.y + 10, [C.cyan, C.white, C.blue]);
        g.buzz("medium");
      }],
      [140, () => { Fx.say("karpiarz", vendor, "TYLKO SZYBKO! O 16:00\nPIERWSZA GWIAZDKA!", 116); Sound.play("vendor"); }],
      [216, (g) => { Fx.say("karp", () => ({ x: g.w.player.x + 13, y: g.w.player.y + 4 }), "BUL?", 44, { small: true }); Sound.play("bul"); }],
      [262, (g) => { g.w.player.face = 1; View.cam.to = null; Fx.say("kuba", hero(g), "LECIMY, KARPIU!", 70); Sound.play("cap"); }],
    ],

    finalEnd: 620,
    begin(g) {
      const { mum, stairs } = g.lv.home;
      g.windows = windows(g.lv, (c, row) => row === 3 && (c === stairs || c === mum[0] || c === mum[0] - 1));
      Fx.say("karp", () => (g.gone ? null : { x: g.w.player.x + 18, y: g.w.player.y - 20 }), "BUL!!!", 66, { small: true, loud: true });
    },
    final: [
      ...STAIRS,
      [190, (g, late) => {
        const [mx, my] = g.lv.home.pane(...g.lv.home.mum);
        say(late, "mum", () => ({ x: mx + 11, y: my }), "KARP DO WANNY,\nTY DO STOŁU!", 112);
        snd(late, "splash");
      }],
      [250, (g) => { const h = g.lv.home; View.cam.to = { x: h.x + h.w / 2 - Stage.w / 2, y: h.roof - Math.round(Stage.h * 0.6), k: 0.017 }; }],
      [366, (g, late) => { Scenery.star(View.frame); snd(late, "star"); if (!late) g.buzz("success"); }],
      [400, (g) => Sound.music(g.lv.info.music.final)],
      [448, (g, late) => { if (!late) g.shout("WESOŁYCH ŚWIĄT!", 150, { y: 0.44 }); }],
    ],
    step(g) { goInside(g); },
    after: lightUp,

    overlay(g, ctx, cx, cy) {
      if (g.mode === "intro" && g.t >= TOSS && g.t < CATCH) {
        // karp leci od okienka Zuka prosto w rece
        const k = (g.t - TOSS) / (CATCH - TOSS);
        const x = 92 + (g.w.player.x + 13 - 92) * k;
        const y = Level.G - 34 + 22 * k - Math.sin(k * Math.PI) * 34;
        View.sprite(ctx, g.t % 8 < 4 ? "karp.a" : "karp.b", x - cx, y - cy, false, "ui.0");
      }
      if (!g.windows) return;
      const put = (name, c, row) => pane(g, ctx, cx, cy, name, c, row);
      const beat = Math.floor(View.frame / 24);
      if (g.stairs) put("tv.2", g.lv.home.stairs, 3);
      if (g.beside) put((View.frame >> 4) % 4 < 2 ? "okno.karp.0" : "okno.karp.1", g.lv.home.mum[0] - 1, 3);
      g.windows.forEach((o) => { if (o.on) put(`okno.${(o.c * 2 + o.row) % 3}.${(beat + o.c) % 2}`, o.c, o.row); });
    },
  };

  const list = { dobranocka, gwiazdka };
  return { of: (id) => list[id], director };
})();
