/*
 * Bot, ktory sprawdza, czy plansze da sie przejsc.
 *
 * Nie zna trikow - przeszukuje wiazka (beam search) mozliwe sekwencje
 * przyciskow, korzystajac z dokladnie tej samej symulacji co gra. Trasa to
 * lista punktow posrednich; miedzy nimi bot musi sam znalezc droge.
 *
 *   node tools/bot.js              wszystkie trasy rownolegle
 *   node tools/bot.js skarb-1      jedna trasa
 *   node tools/bot.js --zapis x.json   dodatkowo zapisz nacisniete przyciski
 */

const { load } = require("./symulacja");
const { fork } = require("child_process");
const fs = require("fs");

const T = 16;
const G = 368;
const HOLD = 8; // tyle klatek trwa jedna decyzja

// from: 0 = start, 1 i 2 = budka telefoniczna; albo wprost start: [x, y]
// Punkty: kafelek x, y stop, tolerancja w poziomie i w pionie
const at = (x, y, rx = 14, ry = 10) => ({ x: x * T, y, rx, ry });
const loot = (nr, x, y) => ({ x: x * T, y, loot: nr });
const DOOR = { x: 230.2 * T + 21, y: G, door: true };

const ROUTES = {
  "start-budka1": { from: 0, goals: [at(20, G), at(35, G, 30, 60), at(48.5, G - 20, 40, 60), at(58, G - 48, 16), at(70.5, G - 48, 18), at(77, G - 6, 40, 40), at(83, G, 30, 60), at(95.4, G, 20, 60)] },
  "skarb-1": { from: 0, goals: [at(20, G), at(35.2, G - 20, 14, 30), at(40, G - 71, 20, 6), loot(0, 46.4, G - 112)] },
  "budka1-budka2": { from: 1, goals: [at(104, G, 30, 90), at(116, G, 20, 60), at(122, G, 40, 60), at(134, G, 40, 70), at(145, G, 20, 60)] },
  "skarb-2": { from: 1, goals: [at(103, G - 49, 40, 40), at(111.5, G - 60, 30, 30), at(115, G - 152, 20, 8), loot(1, 115.3, G - 152)] },
  "budka2-dach": { from: 2, goals: [at(154, G - 44, 24, 6), at(161, G - 74, 24, 6), at(154.4, G - 112, 24, 6), at(161.6, G - 150, 24, 6), at(165, 160, 40, 6), at(176, 170, 30, 60), at(186, 192, 40, 6), at(197.4, G - 60, 40, 40), at(205, G, 40, 60), DOOR] },
  "budka2-dol": { from: 2, goals: [at(167.5, G - 22, 18, 6), at(167.5, 200, 30, 20), at(172, 160, 40, 6), at(176, 170, 30, 60), at(186, 192, 40, 6), at(202, G, 40, 60), DOOR] },
  // cala plansza za jednym podejsciem, ze wszystkimi skarbami
  "calosc": { from: 0, goals: [
    at(20, G), at(35.2, G - 20, 14, 30), at(40, G - 71, 20, 6), loot(0, 46.4, G - 112), at(52, G, 40, 60), at(58, G - 48, 16), at(70.5, G - 48, 18), at(77, G - 6, 40, 40), at(83, G, 30, 60), at(95.4, G, 20, 60),
    at(103, G - 49, 40, 40), at(111.5, G - 60, 30, 30), at(115, G - 152, 20, 8), loot(1, 115.3, G - 152), at(122, G, 40, 80), at(134, G, 40, 70), at(145, G, 20, 60),
    at(154, G - 44, 24, 6), at(161, G - 74, 24, 6), at(154.4, G - 112, 24, 6), at(161.6, G - 150, 24, 6), at(161, 160, 40, 6), at(155.6, 160, 20, 60), loot(2, 151.4, 112),
    at(165, 160, 40, 60), at(176, 170, 30, 60), at(186, 192, 40, 6), at(197.4, G - 60, 40, 40), at(205, G, 40, 60), DOOR,
  ] },
  // kto spadnie miedzy bloki, tez musi miec ktoredy wrocic
  "miedzy-blokami": { start: [174, G], goals: [at(181, G, 30, 60), at(187, G, 30, 60), at(192, G, 30, 70), at(203, G, 40, 60), DOOR] },
  "skarb-3": { from: 2, goals: [at(167.5, G - 22, 18, 6), at(167.5, 200, 30, 20), at(164, 160, 30, 6), at(155.6, 160, 20, 60), loot(2, 151.4, 112)] },
};

// kierunek, skok, jojo; "nowy" skok puszcza przycisk na jedna klatke
const MOVES = [
  { d: 1 }, { d: 1, j: 1 }, { d: 1, j: 2 }, { d: 0 }, { d: 0, j: 1 }, { d: -1 }, { d: -1, j: 1 }, { d: -1, j: 2 }, { d: 1, y: 1 },
];

function clone(w) {
  const c = { ...w, events: [] };
  // kapsle i skrzynki zmieniaja sie tylko przy graczu - reszte mozna wspoldzielic
  const near = (o) => (Math.abs(o.x - w.player.x) < 220 ? { ...o } : o);
  c.caps = w.caps.map(near);
  c.crates = w.crates.map(near);
  c.plats = w.plats.map((o) => ({ ...o }));
  c.items = w.items.map((o) => ({ ...o }));
  c.pots = w.pots.map((o) => ({ ...o }));
  c.ents = w.ents.map((o) => ({ ...o }));
  c.stats = { ...w.stats, treasures: w.stats.treasures.slice() };
  c.cp = { ...w.cp };
  const p = { ...w.player };
  if (p.yo) p.yo = { ...p.yo, hit: new Set(p.yo.hit) };
  if (p.ground) {
    const a = w.plats.indexOf(p.ground);
    const b = w.crates.indexOf(p.ground);
    if (a >= 0) p.ground = c.plats[a];
    else if (b >= 0) p.ground = c.crates[b];
  }
  c.player = p;
  return c;
}

function reached(w, g) {
  const p = w.player;
  if (g.door) return w.state === "win";
  if (g.loot !== undefined) return w.stats.treasures[g.loot];
  return Math.abs(p.x + 5 - g.x) <= g.rx && Math.abs(p.y + 20 - g.y) <= g.ry && (g.ry > 8 || !!p.ground);
}

/** Najpierw waska wiazka (szybko), szersza dopiero gdy ta utknie. */
function solve(name) {
  let r = null;
  for (const width of [26, 60, 130]) {
    r = search(name, width, name === "calosc" ? 900 : 420);
    if (r.ok) break;
  }
  return r;
}

function search(name, width, maxSteps) {
  const { Level, World } = load();
  const route = ROUTES[name];
  const lv = Level.define();
  const w0 = World.create(lv);
  if (route.start) {
    w0.player.x = route.start[0] * T - 5;
    w0.player.y = route.start[1] - 20;
  } else if (route.from > 0) {
    const booths = w0.ents.filter((e) => e.type === "checkpoint").sort((a, b) => a.x - b.x);
    const b = booths[route.from - 1];
    w0.cp = { x: b.x, y: b.y, id: b.id };
    World.respawn(w0);
  }
  const inputs = (node) => {
    const out = [];
    for (let n = node; n.from; n = n.from) out.push(n.move);
    return out.reverse();
  };
  const value = (n) => {
    const p = n.w.player;
    const g = route.goals[n.goal];
    if (!g) return 1e9 - n.depth;
    const dx = Math.abs(p.x + 5 - g.x);
    const dy = Math.abs(p.y + 20 - g.y);
    return n.goal * 5000 - dx - dy * 0.8 + p.hp * 14 - n.depth * 0.2;
  };
  let beam = [{ w: w0, goal: 0, depth: 0, held: 0, from: null }];
  let steps = 0;
  let best = beam[0];
  for (let depth = 1; depth <= maxSteps; depth++) {
    const next = [];
    for (const node of beam) {
      for (const m of MOVES) {
        const w = clone(node.w);
        let ok = true;
        let goal = node.goal;
        for (let i = 0; i < HOLD; i++) {
          const jump = m.j === 1 || (m.j === 2 && i > 0);
          const was = i === 0 ? node.held : m.j === 1 || (m.j === 2 && i > 1);
          World.step(w, { left: m.d < 0, right: m.d > 0, jump, jumpPressed: jump && !was, yoPressed: !!m.y && i === 0 });
          steps++;
          if (goal < route.goals.length && reached(w, route.goals[goal])) goal++;
          if (goal === route.goals.length) break;
          if (w.state !== "play") { ok = w.state === "win"; break; }
        }
        if (!ok) continue;
        const n = { w, goal, depth, held: m.j ? 1 : 0, move: m, from: node };
        if (goal === route.goals.length) return { name, ok: true, moves: inputs(n), hp: w.player.hp, frames: w.frame, caps: w.stats.caps, steps };
        n.v = value(n);
        next.push(n);
      }
    }
    if (!next.length) break;
    // zachowujemy roznorodnosc: jeden najlepszy stan na komorke
    const cells = new Map();
    for (const n of next) {
      const p = n.w.player;
      const key = [n.goal, Math.round(p.x / 10), Math.round(p.y / 10), Math.round(p.vy / 2.5), p.ground ? 1 : 0, p.hp].join();
      const old = cells.get(key);
      if (!old || n.v > old.v) cells.set(key, n);
    }
    beam = [...cells.values()].sort((a, b) => b.v - a.v).slice(0, width);
    if (!best.v || beam[0].v > best.v) best = beam[0];
  }
  const p = best.w.player;
  return { name, ok: false, goal: best.goal, of: route.goals.length, x: +(p.x / T).toFixed(1), y: Math.round(p.y + 20), steps };
}

/** Rozwija ruchy bota do stanu przyciskow na kazda klatke. */
function expand(moves) {
  const out = [];
  let held = false;
  for (const m of moves) {
    for (let i = 0; i < HOLD; i++) {
      const jump = m.j === 1 || (m.j === 2 && i > 0);
      out.push({ left: m.d < 0, right: m.d > 0, jump, jumpPressed: jump && !held, yoPressed: !!m.y && i === 0 });
      held = jump;
    }
  }
  return out;
}

module.exports = { ROUTES, solve, expand, clone };

if (require.main === module) {
  const args = process.argv.slice(2);
  const save = args.includes("--zapis") ? args.splice(args.indexOf("--zapis"), 2)[1] : null;
  if (process.send) {
    process.send(solve(args[0]));
    process.disconnect();
  } else {
    const names = args.length ? args : Object.keys(ROUTES);
    const t0 = Date.now();
    Promise.all(names.map((n) => new Promise((done) => {
      const child = fork(__filename, [n]);
      child.on("message", (r) => {
        console.log(r.ok ? `OK    ${n}: ${(r.frames / 60).toFixed(1)} s gry, serca ${r.hp}/3, kapsle ${r.caps}` : `BLAD  ${n}: utknal przy punkcie ${r.goal}/${r.of} (x=${r.x}, y=${r.y})`);
        done(r);
      });
    }))).then((all) => {
      if (save) fs.writeFileSync(save, JSON.stringify(Object.fromEntries(all.map((r) => [r.name, r.ok ? expand(r.moves) : null]))));
      const bad = all.filter((r) => !r.ok).length;
      console.log(`${all.length - bad}/${all.length} tras, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      process.exit(bad ? 1 : 0);
    });
  }
}
