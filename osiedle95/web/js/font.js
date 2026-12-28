/*
 * Dwa fonty bitmapowe z polskimi znakami:
 *  - BIG   7x7 (komorka 8 px)  - HUD, dialogi, menu,
 *  - MICRO 3x5 (komorka 4 px)  - szyldy i napisy na murach.
 * Ogonki i kreski doklejane sa do liter bazowych, wiec nie trzeba ich
 * rysowac osobno dla kazdej wielkosci.
 */

const Font = (() => {
  const { Bmp, C } = Gfx;

  const BIG = {
    A: "1C3663637F6363", B: "7E63637E63637E", C: "1E33606060331E", D: "7C66636363667C",
    E: "7F60607E60607F", F: "7F60607E606060", G: "1F30606763331F", H: "6363637F636363",
    I: "3F0C0C0C0C0C3F", J: "0303030303633E", K: "63666C787C6E67", L: "6060606060607F",
    M: "63777F7F6B6363", N: "63737B7F6F6763", O: "3E63636363633E", P: "7E6363637E6060",
    Q: "3E6363636F663D", R: "7E6363677C6E67", S: "3C66603E03633E", T: "3F0C0C0C0C0C0C",
    U: "6363636363633E", V: "636363773E1C08", W: "63636B7F7F7763", X: "63773E1C3E7763",
    Y: "3333331E0C0C0C", Z: "7F070E1C38707F",
    0: "3E63676F7B733E", 1: "0C1C0C0C0C0C3F", 2: "3E63071E3C707F", 3: "3F060C1E03633E",
    4: "0E1E36667F0606", 5: "7E607E0303633E", 6: "1E30607E63633E", 7: "7F63060C181818",
    8: "3E63633E63633E", 9: "3E63633F03063C",
    " ": "00000000000000", ".": "00000000001818", ",": "00000000181830", "!": "18181818180018",
    "?": "3E63030E180018", ":": "00181800181800", "-": "0000003E000000", "+": "0018187E181800",
    "/": "03060C18306040", "'": "18183000000000", "%": "63660C18336300", "(": "0C18303030180C",
    ")": "30180C0C0C1830", "*": "00663CFF3C6600", "=": "00007E007E0000", "&": "386C38706F663B",
    "\"": "6C6C4800000000", "<": "060C1830180C06", ">": "30180C060C1830", "#": "36367F367F3636",
    "\u25c0": "030F3F7F3F0F03", "\u25b6": "60787E7F7E7860", "\u25b2": "081C1C3E3E7F7F", "\u00d7": "0063361C366300",
    "\u2605": "08081C7F3E3663", "\u2665": "367F7F7F3E1C08", "\u2013": "0000007F000000",
  };

  const MICRO = {
    A: "010 101 111 101 101", B: "110 101 110 101 110", C: "011 100 100 100 011", D: "110 101 101 101 110",
    E: "111 100 110 100 111", F: "111 100 110 100 100", G: "011 100 101 101 011", H: "101 101 111 101 101",
    I: "1 1 1 1 1", J: "001 001 001 101 010", K: "101 101 110 101 101", L: "100 100 100 100 111",
    M: "10001 11011 10101 10001 10001", N: "1001 1101 1011 1001 1001", O: "010 101 101 101 010",
    P: "110 101 110 100 100", Q: "010 101 101 011 001", R: "110 101 110 101 101", S: "011 100 010 001 110",
    T: "111 010 010 010 010", U: "101 101 101 101 111", V: "101 101 101 101 010", W: "10001 10001 10101 11011 10001",
    X: "101 101 010 101 101", Y: "101 101 010 010 010", Z: "111 001 010 100 111",
    0: "111 101 101 101 111", 1: "01 11 01 01 01", 2: "110 001 010 100 111", 3: "110 001 010 001 110",
    4: "101 101 111 001 001", 5: "111 100 110 001 110", 6: "011 100 110 101 010", 7: "111 001 010 010 010",
    8: "111 101 111 101 111", 9: "010 101 011 001 110",
    " ": "00 00 00 00 00", ".": "0 0 0 0 1", ",": "0 0 0 1 1", "!": "1 1 1 0 1", "?": "110 001 010 000 010",
    "-": "000 000 111 000 000", "+": "000 010 111 010 000", "/": "001 001 010 100 100", "'": "1 1 0 0 0",
    ":": "0 1 0 1 0", "%": "101 001 010 100 101", "\u2665": "01010 11111 11111 01110 00100",
    "=": "000 111 000 111 000", "&": "010 101 010 101 011", "\u2192": "00100 00010 11111 00010 00100",
    "\u25c0": "001 011 111 011 001", "\u25b6": "100 110 111 110 100",
  };

  // litera -> [baza, dodatek]
  const PL = {
    "\u0104": ["A", "tail"], "\u0118": ["E", "tail"], "\u0106": ["C", "acute"], "\u0143": ["N", "acute"],
    "\u00d3": ["O", "acute"], "\u015a": ["S", "acute"], "\u0179": ["Z", "acute"], "\u017b": ["Z", "dot"],
    "\u0141": ["L", "slash"],
  };

  // Kazdy glif to lista [x, y] wzgledem linii bazowej (gora litery = 0).
  function bigGlyph(ch) {
    const pl = PL[ch];
    const hex = BIG[pl ? pl[0] : ch];
    if (!hex) return { w: 8, pts: [] };
    const pts = [];
    for (let y = 0; y < 7; y++) {
      const row = parseInt(hex.substr(y * 2, 2), 16);
      for (let x = 0; x < 8; x++) if (row & (0x80 >> x)) pts.push([x - 1, y]);
    }
    if (pl) {
      const extra = {
        acute: [[3, -2], [4, -2], [4, -3], [5, -3]],
        dot: [[3, -3], [4, -3], [3, -2], [4, -2]],
        tail: [[5, 7], [5, 8], [6, 8]],
        slash: [[2, 3], [3, 3], [2, 2], [3, 2], [4, 2], [-1, 4], [0, 4], [-1, 5], [3, 1], [4, 1]],
      }[pl[1]];
      pts.push(...extra);
    }
    return { w: 8, pts };
  }

  function microGlyph(ch) {
    const pl = PL[ch];
    const def = MICRO[pl ? pl[0] : ch];
    if (!def) return { w: 4, pts: [] };
    const rows = def.split(" ");
    const pts = [];
    rows.forEach((r, y) => [...r].forEach((b, x) => b === "1" && pts.push([x, y])));
    if (pl) {
      const extra = { acute: [[1, -2], [2, -2]], dot: [[1, -2]], tail: [[2, 5]], slash: [[1, 1], [1, 2]] }[pl[1]];
      pts.push(...extra);
    }
    return { w: rows[0].length + 1, pts };
  }

  const cache = { big: {}, micro: {} };
  function glyph(kind, ch) {
    const store = cache[kind];
    if (!store[ch]) store[ch] = kind === "big" ? bigGlyph(ch) : microGlyph(ch);
    return store[ch];
  }

  const norm = (text) => String(text).toUpperCase();

  function width(text, kind = "big") {
    let w = 0;
    for (const ch of norm(text)) w += glyph(kind, ch).w;
    return w - 1;
  }

  /** Napis wprost do bitmapy indeksowanej (szyldy, logo). */
  function stamp(bmp, text, x, y, c, kind = "micro", shadow = 0) {
    let cx = x;
    for (const ch of norm(text)) {
      const g = glyph(kind, ch);
      if (shadow) g.pts.forEach(([px, py]) => bmp.px(cx + px + 1, y + py + 1, shadow));
      cx += g.w;
    }
    cx = x;
    for (const ch of norm(text)) {
      const g = glyph(kind, ch);
      g.pts.forEach(([px, py]) => bmp.px(cx + px, y + py, c));
      cx += g.w;
    }
    return cx - x - 1;
  }

  // Napisy na ekranie rysowane sa co klatke, wiec trzymamy gotowe plotna.
  const textCache = new Map();
  function render(text, color, outline, kind) {
    const key = kind + "|" + color + "|" + outline + "|" + text;
    let hit = textCache.get(key);
    if (!hit) {
      const w = width(text, kind) + 4;
      const h = kind === "big" ? 16 : 11;
      const bmp = new Bmp(w, h);
      stamp(bmp, text, 2, 4, color, kind);
      if (outline) bmp.outline(outline);
      if (outline) {
        // cien pod obrysem - czytelnosc na jasnym niebie
        const copy = new Bmp(w, h);
        copy.blit(bmp, 0, 0);
        for (let y = h - 1; y > 0; y--) for (let x = 0; x < w; x++) if (!bmp.at(x, y) && copy.at(x, y - 1) === outline) bmp.px(x, y, outline);
      }
      hit = bmp.canvas(Gfx.BASE);
      if (textCache.size > 400) textCache.clear();
      textCache.set(key, hit);
    }
    return hit;
  }

  /** Napis na ekranie. align: 0 = lewo, 0.5 = srodek, 1 = prawo. */
  function draw(ctx, text, x, y, { color = C.white, outline = C.ink, align = 0, kind = "big" } = {}) {
    const cv = render(norm(text), color, outline, kind);
    ctx.drawImage(cv, Math.round(x - (cv.width - 4) * align) - 2, Math.round(y) - 4);
    return cv.width - 4;
  }

  return { draw, stamp, width };
})();
