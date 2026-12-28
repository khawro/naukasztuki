/*
 * Ikona aplikacji z tych samych sprite'ow co gra: node tools/ikony.js
 * Rysunek 64x64 powiekszany calkowita skala; PNG zapisujemy bez bibliotek.
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const { WEB } = require("./symulacja");

const code = ["gfx", "font", "sprites", "props"].map((n) => fs.readFileSync(path.join(WEB, "js", n + ".js"), "utf8")).join("\n");
const { Gfx, Sprites, Props } = vm.runInContext(code + "\n;({ Gfx, Sprites, Props })", vm.createContext({ Uint8Array, Uint32Array, Math, Map, Set }));
const { Bmp, C } = Gfx;

function art() {
  const S = 64;
  const b = new Bmp(S, S);
  // niebo o zachodzie, pas po pasie
  const sky = [C.purpleD, C.purple, C.magenta, C.pink, C.orange, C.amber, C.yellow];
  const band = 8;
  sky.forEach((c, i) => {
    b.rect(0, i * band, S, S, c);
    if (i) b.dither(0, i * band - 3, S, 3, c, 0.5);
  });
  b.disc(45, 27, 15, C.lampL).disc(45, 27, 13, C.white);
  [30, 34, 38].forEach((y, i) => b.rect(28, y, 36, 1 + (i > 0 ? 1 : 0), i ? C.orange : C.pink));
  // bloki z zapalonymi oknami
  const block = (x, y, w, c, d) => {
    b.rect(x, y, w, S, c).rect(x + w - 3, y, 3, S, d).rect(x - 1, y, w + 2, 2, C.ink);
    for (let wy = y + 5; wy < S; wy += 6) for (let wx = x + 3; wx < x + w - 5; wx += 6) b.rect(wx, wy, 3, 3, (wx * 7 + wy * 3) % 5 < 2 ? C.lampL : C.ink2);
  };
  block(-2, 20, 25, C.violet, C.violetD);
  block(43, 33, 24, C.violetD, C.ink2);
  // Kuba w powiekszeniu x3, kadr od pasa w gore
  const hero = Sprites.sheet["hero.idle1"].bmp;
  const k = 3;
  const ox = 32 - 13 * k + 1;
  const oy = 12 - 11 * k; // glowa zaczyna sie w 11. wierszu klatki
  const big = new Bmp(hero.w * k, hero.h * k);
  for (let y = 0; y < hero.h; y++) for (let x = 0; x < hero.w; x++) if (hero.at(x, y)) big.rect(x * k, y * k, k, k, hero.at(x, y));
  b.blit(big, ox, oy);
  return b;
}

/** Minimalny koder PNG: RGB, bez przezroczystosci (tak chce App Store). */
function png(bmp, size) {
  const src = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, bl] = Gfx.BASE[bmp.at(Math.floor((x * bmp.w) / size), Math.floor((y * bmp.h) / size)) || C.ink];
    src.set([r, g, bl], (y * size + x) * 3);
  }
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) Buffer.from(src.buffer, y * size * 3, size * 3).copy(raw, y * (size * 3 + 1) + 1);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

function crc(buf) {
  let c = ~0;
  for (const v of buf) {
    c ^= v;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return ~c >>> 0;
}

/** Ekran startowy aplikacji: Kuba na tle w kolorze gry. */
function splash() {
  const hero = Sprites.sheet["hero.win1"].bmp;
  const S = 32;
  const top = hero.d.findIndex(Boolean) / hero.w | 0; // puste wiersze nad glowa
  const b = new Bmp(S, S, C.ink);
  b.blit(hero, Math.round((S - hero.w) / 2), Math.round((S - hero.h - top) / 2));
  return b;
}

const icon = art();
const out = path.join(WEB, "icons");
fs.mkdirSync(out, { recursive: true });
// 180 nie dzieli sie przez 64, wiec probkujemy najblizszym pikselem z 192
[[180, "icon-180.png"], [192, "icon-192.png"], [512, "icon-512.png"]].forEach(([s, name]) => fs.writeFileSync(path.join(out, name), png(icon, s)));
const app = path.join(__dirname, "..", "app", "assets");
fs.mkdirSync(app, { recursive: true });
fs.writeFileSync(path.join(app, "icon.png"), png(icon, 1024));
fs.writeFileSync(path.join(app, "splash.png"), png(splash(), 768));
console.log("ikony gotowe");
