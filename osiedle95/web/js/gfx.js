/*
 * Grafika indeksowana, jak na 8-bitowcu.
 *
 * Kazdy obrazek to tablica numerow kolorow z jednej wspolnej palety (Bmp),
 * a nie gotowe RGB. Dzieki temu zmierzch na osiedlu, blysk trafionego wroga
 * czy sciemnienie ekranu to zwykla podmiana palety - tak samo robily to
 * prawdziwe konsole z lat 90.
 */

const Gfx = (() => {
  // znak uzywany w sprite'ach -> [nazwa, kolor]
  const TABLE = [
    [".", "none", "#000000"],
    ["0", "ink", "#130a24"],
    ["1", "ink2", "#2b1a47"],
    ["2", "violetD", "#4a2f72"],
    ["3", "violet", "#704a98"],
    ["4", "lilac", "#a27bba"],
    ["5", "lilacL", "#cfb2da"],
    ["w", "white", "#fff8ec"],
    ["W", "grayL", "#d9cfe1"],
    ["g", "gray", "#9a8fb0"],
    ["G", "grayD", "#5d5478"],
    ["s", "skin", "#ffc896"],
    ["S", "skinD", "#e0875c"],
    ["j", "hairL", "#f2a65a"],
    ["H", "hair", "#c0622d"],
    ["h", "hairD", "#7a331f"],
    ["y", "yellow", "#ffd63d"],
    ["Y", "amber", "#f09a20"],
    ["o", "orange", "#ff7a2e"],
    ["O", "rust", "#b8431f"],
    ["r", "red", "#ee3350"],
    ["R", "redD", "#9c1c48"],
    ["m", "pink", "#ff66a8"],
    ["M", "magenta", "#c4307f"],
    ["p", "purple", "#8d4be0"],
    ["P", "purpleD", "#54289c"],
    ["b", "blue", "#3d7dff"],
    ["B", "blueD", "#2340a8"],
    ["t", "teal", "#1fc0ae"],
    ["T", "tealD", "#0c7a80"],
    ["c", "cyan", "#9beeff"],
    ["n", "green", "#67d04b"],
    ["N", "greenD", "#1f8a4c"],
    ["F", "forest", "#0f5548"],
    ["l", "lime", "#c6ec4e"],
    ["d", "dirt", "#7d4560"],
    ["D", "dirtD", "#4c2750"],
    ["e", "earth", "#2e163a"],
    ["u", "sand", "#ffdca8"],
    ["U", "sandD", "#c48e74"],
    ["a", "slab", "#d8aca6"],
    ["A", "slabD", "#a27796"],
    ["q", "slabX", "#74538a"],
    ["i", "cream", "#ffeccc"],
    ["I", "brick", "#c9584a"],
    ["J", "brickD", "#8d3550"],
    ["k", "olive", "#7f9a3c"],
    ["v", "wallL", "#f0b890"],
    ["V", "wall", "#cf8f8c"],
    ["x", "wallD", "#8f5f8a"],
    ["X", "wallX", "#61407c"],
    ["z", "glass", "#6fb4d8"],
    ["Z", "glassD", "#3a5f9c"],
    ["L", "lampL", "#fff0a0"],
    ["Q", "navy", "#1c1550"],
    // zima: snieg w swietle, w polcieniu i w cieniu, na koncu lod
    ["6", "snow", "#f2f7ff"],
    ["7", "snowB", "#c2d8f6"],
    ["8", "snowD", "#86a9dc"],
    ["9", "ice", "#aee6ff"],
  ];

  const C = {};
  const CHAR = {};
  const HEX = [];
  TABLE.forEach(([ch, name, hex], i) => {
    C[name] = i;
    CHAR[ch] = i;
    HEX.push(hex);
  });

  const toRgb = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  const BASE = HEX.map(toRgb);

  /** Nowa paleta: bazowa przepuszczona przez funkcje (rgb, indeks) -> rgb. */
  function palette(fn) {
    return BASE.map((rgb, i) => (fn ? fn(rgb, i) : rgb));
  }

  /** Paleta przyciemniona swiatlem otoczenia: mnozenie i domieszka koloru. */
  function ambient(mul, mixRgb, amount) {
    return palette((rgb) =>
      rgb.map((v, k) => {
        const lit = v * mul[k];
        return Math.max(0, Math.min(255, Math.round(lit + (mixRgb[k] - lit) * amount)));
      })
    );
  }

  // --- bitmapa indeksowana -------------------------------------------------

  class Bmp {
    constructor(w, h, fill = 0) {
      this.w = w;
      this.h = h;
      this.d = new Uint8Array(w * h);
      if (fill) this.d.fill(fill);
    }

    px(x, y, c) {
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
      return this;
    }

    at(x, y) {
      return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0;
    }

    rect(x, y, w, h, c) {
      const x0 = Math.max(0, x);
      const x1 = Math.min(this.w, x + w);
      const y0 = Math.max(0, y);
      const y1 = Math.min(this.h, y + h);
      for (let j = y0; j < y1; j++) this.d.fill(c, j * this.w + x0, j * this.w + Math.max(x0, x1));
      return this;
    }

    /** Prostokat z obrysem; opcjonalnie sciete narozniki. */
    box(x, y, w, h, fill, edge, cut = 0) {
      this.rect(x, y, w, h, edge);
      this.rect(x + 1, y + 1, w - 2, h - 2, fill);
      if (cut) {
        [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]].forEach(([a, b]) => this.px(a, b, 0));
      }
      return this;
    }

    line(x0, y0, x1, y1, c) {
      const dx = Math.abs(x1 - x0);
      const dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        this.px(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
      return this;
    }

    disc(cx, cy, r, c) {
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.px(cx + x, cy + y, c);
      }
      return this;
    }

    /** Rastrowanie Bayera 4x4: level 0..1 mowi, ile pikseli dostaje kolor c. */
    dither(x, y, w, h, c, level) {
      for (let j = y; j < y + h; j++) {
        for (let i = x; i < x + w; i++) if (level > BAYER[(j & 3) * 4 + (i & 3)]) this.px(i, j, c);
      }
      return this;
    }

    blit(src, x, y, flip = false, map = null) {
      for (let j = 0; j < src.h; j++) {
        for (let i = 0; i < src.w; i++) {
          const c = src.d[j * src.w + (flip ? src.w - 1 - i : i)];
          if (c) this.px(x + i, y + j, map ? map[c] || c : c);
        }
      }
      return this;
    }

    /** Obrys w kolorze c dookola wszystkiego, co nieprzezroczyste. */
    outline(c) {
      const src = this.d.slice();
      const get = (x, y) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? src[y * this.w + x] : 0);
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          if (!get(x, y) && (get(x - 1, y) || get(x + 1, y) || get(x, y - 1) || get(x, y + 1))) this.px(x, y, c);
        }
      }
      return this;
    }

    flipped() {
      const out = new Bmp(this.w, this.h);
      out.blit(this, 0, 0, true);
      return out;
    }

    /** Gotowe plotno w danej palecie; stare mozna podac do ponownego uzycia. */
    canvas(pal, cv = document.createElement("canvas")) {
      if (cv.width !== this.w) cv.width = this.w;
      if (cv.height !== this.h) cv.height = this.h;
      const ctx = cv.getContext("2d");
      const img = ctx.createImageData(this.w, this.h);
      const out = new Uint32Array(img.data.buffer);
      const lut = packed(pal);
      for (let i = 0; i < this.d.length; i++) out[i] = lut[this.d[i]];
      ctx.putImageData(img, 0, 0);
      return cv;
    }
  }

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

  const packedCache = new WeakMap();
  /** Paleta jako liczby ABGR gotowe do wpisania w ImageData. */
  function packed(pal) {
    if (!packedCache.has(pal)) {
      const lut = new Uint32Array(pal.length);
      pal.forEach(([r, g, b], i) => {
        lut[i] = i === 0 ? 0 : (0xff << 24) | (b << 16) | (g << 8) | r;
      });
      packedCache.set(pal, lut);
    }
    return packedCache.get(pal);
  }

  /** Sprite z rysunku znakowego: jeden znak = jeden piksel. */
  function ascii(rows, map = null) {
    const list = Array.isArray(rows) ? rows : rows.split("\n").filter((r) => r.trim().length);
    const w = Math.max(...list.map((r) => r.length));
    const bmp = new Bmp(w, list.length);
    list.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        let ch = row[x];
        if (map && map[ch] !== undefined) ch = map[ch];
        const c = CHAR[ch];
        if (c === undefined) throw new Error(`Nieznany kolor "${row[x]}" w wierszu ${y}: ${row}`);
        if (c) bmp.px(x, y, c);
      }
    });
    return bmp;
  }

  const css = (pal, c) => `rgb(${pal[c][0]},${pal[c][1]},${pal[c][2]})`;

  return { C, CHAR, HEX, BASE, BAYER, Bmp, palette, ambient, ascii, css, toRgb, packed };
})();
