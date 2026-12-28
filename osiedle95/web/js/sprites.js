/*
 * Sprite'y zapisane znakami: jeden znak = jeden piksel, legenda w gfx.js.
 * Bohater skladany jest z czesci (nogi, tulow, reka, glowa), dzieki czemu
 * szesc klatek biegu i wszystkie pozy trzymaja ten sam wyglad.
 */

const Sprites = (() => {
  const { Bmp, ascii, C } = Gfx;

  // ======================= BOHATER: KUBA ===================================

  const HEAD_TOP = `
....000000....
..00jjjjHH00..
.0jjjHHHHHHH0.
.0jjHHHHHHHH0.
0jjHHHHHHHHHH0
0jHHHHHHHHHHH0
0HHHHHHHHHHHh0
0HHhhhhhhhhhh0`;

  const FACES = {
    normal: `
0HhsSssssssss0
0HhSss0sss0ss0
.0hsss0sss0s0.
.00Smsssssms0.
..00SsssRss0..
....000000....`,
    blink: `
0HhsSssssssss0
0HhSssssssssS0
.0hss00ss00s0.
.00Smsssssms0.
..00SsssRss0..
....000000....`,
    effort: `
0HhsSssssssss0
0HhSss0sss0ss0
.0hsss0sss0s0.
.00Smssssssm0.
..00SssRRss0..
....000000....`,
    happy: `
0HhsSssssssss0
0HhSs0ssss0ss0
.0hs0s0ss0s00.
.00SmsRRRRms0.
..00SssRRss0..
....000000....`,
    hurt: `
0Hhs0s0ss0s0s0
0HhSs0sssS0ss0
.0hs0s0s0s0s0.
.00SmssRRsms0.
..00SssRRss0..
....000000....`,
  };

  const HEAD_FALL = `
.....0.00.0...
...00j0jH0H0..
..0jjjHHHHHH0.
.0jjjHHHHHHHH0
.0jjHHHHHHHHH0
0jjHHHHHHHHHH0
0jHHHHHHHHHHh0
0HHhhshhhhshh0
.0hsSssssssss0
.0hSss0sss0ss0
.00sss0sss0s0.
..0SmsssssmS0.
..00SssRRss0..
....000000....`;

  const HEAD_BACK = `
....000000....
..00jjjjHH00..
.0jjjHHHHHHH0.
.0jjHHHHHHHH0.
0jjHHHHHHHHHH0
0jHHHHHHHHHHH0
0HHHHHHHHHHHh0
0HHHHHHHHHHHh0
0HHHHHHHHHHHh0
0HHHHHHHHHHhh0
.0HHHHHHHHhh0.
.00hhhhhhhhh0.
...0SssssS00..
....000000....`;

  const TORSO = {
    side: `
.mmmmmm.
mmtttttt
mtttyttt
ttttYttt
.pppppp.`,
    front: `
.mmttmm.
mmtytymm
mttyyttm
mtttYttm
.pppppp.`,
    back: `
.mmmmmm.
mmttttmm
mttttttm
mttttttm
.pppppp.`,
  };

  const ARM = {
    back: `
...mm
..mmm
.mmM.
ss...`,
    mid: `
mm..
mmm.
.Mmss`,
    fwd: `
mm....
mmmmss
.MMmss`,
    up: `
ss
ss
mm
mm
Mm
Mm`,
    out: `
mmmmss
MMMmss`,
  };

  const LEGS = {
    idle: `
....bbbbbb....
....bb..bb....
....bB..bB....
....ww..ww....
....wwr.wwr...`,
    run1: `
......bbbbbbb.......
.....BBBBbbbbb......
....BBB....bbbb.....
.WWBB........bbww...
.WWr..........wwww..
.W.............rr...`,
    run2: `
......bbbbbbb.......
.....BBBBbbbb.......
.WWBBBB..bbbb.......
.WWr......bbb.......
.W........wwww......
..........wwwrr.....`,
    run3: `
......bbbbbbb.......
......bbbBBBB.......
......bbb.BBBB......
.....bbb...WWW......
.....www...Wr.......
.....wwwrr..........`,
    run4: `
......bbbbbbb.......
.....bbbbBBBBB......
....bbb....BBBB.....
.wwbb........BBWW...
.wwr..........WWWW..
.w.............rr...`,
    run5: `
......bbbbbbb.......
.....bbbbBBBB.......
.wwbbbb..BBBB.......
.wwr......BBB.......
.w........WWWW......
..........WWWrr.....`,
    run6: `
......bbbbbbb.......
......BBBbbbb.......
......BBB.bbbb......
.....BBB...www......
.....WWW...wr.......
.....WWWrr..........`,
    jump: `
......bbbbbbb.......
.....BBBBbbbbb......
....BBB....bbb......
...BBB....wwww......
..WWW.....wwrr......
..Wr................`,
    fall: `
......bbbbbbb.......
.....BBBbbbbbb......
....BBB....bbb......
...WWW......bbb.....
...Wr.......www.....
............wwrr....`,
    slide: `
.......bbbbbb.......
.....bbbbbBBBBB.....
...bbbb......BBBB...
..www..........WWW..
.wwwwr.........WWWWr`,
    skid: `
.......bbbbbbb......
.......BBBbbbbb.....
......BBB...bbbb....
.....BBB......bbww..
....WWW.......wwww..
....WWrr........rr..`,
  };

  const HERO_W = 26;
  const HERO_H = 34;
  const HERO_FOOT = 31; // wiersz podeszwy - tu przypada dolna krawedz hitboxa

  const HERO_FRAMES = {
    idle1: { legs: "idle", torso: "front", face: "normal" },
    idle2: { legs: "idle", torso: "front", face: "normal", hy: 1 },
    blink: { legs: "idle", torso: "front", face: "blink" },
    run1: { legs: "run1", arm: ["back", -6, 0], hx: 1 },
    run2: { legs: "run2", arm: ["back", -5, 0], hx: 1, ty: 1 },
    run3: { legs: "run3", arm: ["mid", -2, 0], hx: 1 },
    run4: { legs: "run4", arm: ["fwd", -1, 0], hx: 1 },
    run5: { legs: "run5", arm: ["fwd", -1, 0], hx: 1, ty: 1 },
    run6: { legs: "run6", arm: ["mid", -2, 0], hx: 1 },
    jump: { legs: "jump", arm: ["up", 6, -8], arm2: ["back", -6, 0], face: "effort" },
    fall: { legs: "fall", arm: ["out", 2, -1], arm2: ["back", -7, -1], head: "fall" },
    skid: { legs: "skid", arm: ["fwd", 0, -1], hx: -1, face: "effort" },
    hurt: { legs: "fall", arm: ["out", 2, -2], arm2: ["back", -7, -2], face: "hurt" },
    throw: { legs: "idle", arm: ["out", 2, 0], face: "effort" },
    throwAir: { legs: "jump", arm: ["out", 2, 0], face: "effort" },
    win1: { legs: "idle", torso: "front", arm: ["up", 6, -7], arm2: ["up", -8, -7], face: "happy" },
    win2: { legs: "idle", torso: "front", arm: ["up", 6, -8], arm2: ["up", -8, -8], face: "happy", hy: -1 },
    back1: { legs: "idle", torso: "back", head: "back" },
    back2: { legs: "run3", torso: "back", head: "back", hy: 1 },
  };

  /**
   * Klatka zlozona z czesci. `skin` przebiera bohatera: podmienia kolory ubrania
   * (mapy znakow), tulow i gore glowy - tak powstaje Kuba w zimowej kurtce
   * i chlopaki od sniezek.
   */
  function heroFrame(def, skin = {}) {
    const f = new Bmp(HERO_W, HERO_H);
    const cx = 13;
    const { legsMap, armMap, backMap = { m: "M" }, torso = TORSO, top: hat = HEAD_TOP, fall = HEAD_FALL, back = HEAD_BACK, faceMap, lift = 0 } = skin;
    const legs = ascii(LEGS[def.legs], legsMap);
    const top = HERO_FOOT - legs.h + 1;
    const ty = def.ty || 0;
    if (def.arm2) f.blit(ascii(ARM[def.arm2[0]], backMap), cx + def.arm2[1], top - 3 + def.arm2[2] + ty);
    if (def.arm && def.arm[0] === "up") f.blit(ascii(ARM.up, armMap), cx + def.arm[1], top - 3 + def.arm[2] + ty);
    f.blit(legs, cx - (legs.w >> 1), top);
    f.blit(ascii(torso[def.torso || "side"]), cx - 4, top - 4 + ty);
    if (def.arm && def.arm[0] !== "up") f.blit(ascii(ARM[def.arm[0]], armMap), cx + def.arm[1], top - 3 + def.arm[2] + ty);
    f.outline(C.ink);
    const head = def.head === "fall" ? ascii(fall, faceMap) : def.head === "back" ? ascii(back, faceMap) : ascii(hat + FACES[def.face || "normal"], faceMap);
    f.blit(head, cx - 7 + (def.hx || 0), top - 16 - lift + ty + (def.hy || 0));
    return f;
  }

  // ======================= WROGOWIE ========================================

  const PIGEON = {
    walk1: `
...........000....
..........0ggg0...
.........0gggr00..
.........0gggggYY0
.........0tpgg000.
..00000..0ptpg0...
.0WWggg00tptgg0...
0GgWWggggggggg0...
.0GGWWgggggggg0...
..00GGGggggggg0...
....00GGgggg00....
......00mm00......
.......0m0m0......
......0mm0mm0.....`,
    walk2: `
..........000.....
.........0ggg0....
........0gggr00...
........0gggggYY0.
.........0tpg000..
..00000..0ptpg0...
.0WWggg00tptgg0...
0GgWWggggggggg0...
.0GGWWgggggggg0...
..00GGGggggggg0...
....00GGgggg00....
......00mm00......
......0m0.0m0.....
.....0mm0.0mm0....`,
    peck: `
..................
..................
..................
..00000..00000....
.0WWggg00tpgg000..
0GgWWgggptpgggr00.
.0GGWWggtptggggg0.
..00GGGgggg0gggYY0
...0GGGggg0.000Y0.
....00Gggg0...00..
.....00gg0........
......0mm0........
......0m0m0.......
.....0mm0mm0......`,
    fly1: `
....00.......000..
...0WW0.....0ggg0.
...0GWW0...0gggr00
....0gWW0..0ggggYY
....0GgWW0.0tpg00.
.000.0ggWW0ptpg0..
0WWg000ggggtptg0..
0GgWgggggggggg0...
.0GGGGgggggg00....
..000GGggg00......
.....00000........`,
    fly2: `
.............000..
............0ggg0.
...........0gggr00
...........0ggggYY
...........0tpg00.
.000..000000ptpg0.
0WWg00ggggggtptg0.
0GgWgggWWgggggg0..
.0GGGgWWWggg00....
..0000GWWg00......
.....0gWW0........
......0W0.........
.......0..........`,
    hit: `
...........000....
..........0ggg0...
.........0g0g000..
.........0ggggwYY0
..0......0tpgg0YY0
.0W000.0.0ptpg00..
0WWggg0W0tptgg0...
0GgWWgggWggggg0...
.0GGWWggGWgggg0...
..00GGGgg0Wggg0...
....00GGgggg00....
......00mm00......
.....0mm00mm0.....
......00..00......`,
  };

  // Dres z bazaru: dresik z dwoma paskami (podrobka), zloty lancuch, czapka.
  const DRES_HEAD = `
...000000...
..0ssssss0..
.0sSssssss0.
.0SsssssssS0
.0Ssss00s000
.0Sssswsws0.
.0SsssssssS0
.0SSssRRRs0.
..0SSssss0..
...000000...`;
  const DRES_HEAD_ANGRY = `
...000000...
..0rrrrrs0..
.0rRrrrrrr0.
.0R00rrr000.
.0Rrr00r0rr0
.0Rrrrwrwr0.
.0RrrrrrrrR0
.0RRr0000r0.
..0RrwwwR0..
...000000...`;
  // Czapka z daszkiem do przodu; o jeden odcien ciemniejsza od dresu.
  const DRES_CAP = `
...0000000.....
..0rrrwwrr0....
.0rrrwRRwrr0...
.0rrrwRRwrR0...
.0rrrrwwrrR0000
.0RRRRRRRRRrrr0
..00000000000R0
...........000.`;
  const DRES_TORSO = `
...bbbbbbbb...
.wbbbyyyybbbw.
wbbbbbyybbbbBw
wbbbbbbbbbbbBw
wbbwbbbbbbwbBw
wbb0bbbbBB0bBw
.ss0bbbbBB0ss.
.ss0bbbBBB0ss.`;
  const DRES_LEGS = {
    a: `
...bbbbbbbb...
...bbbwBBBw...
...bbw.BBBw...
..bbbw..BBw...
..bbw...BBBw..
..www...www...
.wwwww..wwwww.`,
    b: `
...bbbbbbbb...
...bbbwBBBw...
...bbbw.BBw...
...bbbw.BBw...
...bbw.BBBw...
...www.www....
...wwwwwwwww..`,
    run1: `
....bbbbbbbb....
...BBBBwbbbbw...
..BBBw...bbbbw..
.BBBw......bbww.
wwww.......wwwww
ww..........www.`,
    run2: `
....bbbbbbbb....
....BBBwbbbw....
...BBBwbbbbw....
...wwBBw.bbbw...
...www...wwww...
.........wwwww..`,
  };

  function dresFrame({ legs, cap, angry, bob = 0, lean = 0, map = null, hat = DRES_CAP, hatY = 0, head = null }) {
    const f = new Bmp(26, 36);
    const l = ascii(DRES_LEGS[legs], map);
    const foot = 33;
    const top = foot - l.h + 1;
    f.blit(l, 13 - (l.w >> 1), top);
    f.blit(ascii(DRES_TORSO, map), 6 + lean, top - 7 + bob);
    f.outline(C.ink);
    f.blit(ascii(head || (angry ? DRES_HEAD_ANGRY : DRES_HEAD)), 8 + lean, top - 15 + bob);
    if (cap) f.blit(ascii(hat), 7 + lean, top - 17 + bob + hatY);
    return f;
  }

  function dresDown(map = null) {
    const f = new Bmp(30, 18);
    const body = `
..................bbbb....
wwwbbbbbbbbbbbbbbbbbbbbb..
wwwwbbbwwwwwwwbbbbbbbbbbb.
.wwbbbbbbbbbbbbbyybbbbbbb.
wwwbbbbbbbbbbbbbyybbbbbb..
wwwwbbbwwwwwwwbbbbbbbbb...`;
    f.blit(ascii(body, map), 0, 10);
    f.outline(C.ink);
    f.blit(ascii(`
.00000000.
0ssssssss0
0Ss0s0s0ss0
0Sss0sss0s0
0Ss0s0s0s0.
0SsssssssS0
0SSss00ss0.
.0SSssss0..
..000000...`), 18, 5);
    return f;
  }

  const WASP = {
    a: `
...00..00.....
..0cw00cw0....
..0ccw0ccw0...
...0cc00cc0...
..00000000000.
.0yy00yy00yyw0
00yy00yy00yy00
0.0y00yy00yy0.
...000000000..`,
    b: `
..............
..............
..00000000....
.0ccww0ccww0..
..00000000000.
.0yy00yy00yyw0
00yy00yy00yy00
0.0y00yy00yy0.
...000000000..`,
  };

  // Pani z drugiego pietra
  const GRANNY = {
    look: `
......000000......
....00rrrrrr00....
...0rrywrrywrr0...
..0rrrrrrrrrrrr0..
..0rrWWWWWWWWrr0..
..0rWSssssssSWr0..
..0r000ss000ssr0..
..0r0w0000w0ssr0..
..0r000ss000ssr0..
..0rSssSSsssssr0..
...0Sms00smsSr0...
....0SssssSrr0....
...000rrrr0000....
..0PPPP00PPPPP0...
.0PPwPPPPPPwPPP0..
.0PPPPPPPPPPPPP0..`,
    raise: `
......000000......
....00rrrrrr00....
...0rrywrrywrr0...
..0rrrrrrrrrrrr0..
..0rrWWWWWWWWrr0..
..0rW00ssss00Wr0..
..0r0w0000w0ssr0..
..0r000ss000ssr0..
..0rSssSSsssssr0..
..0rSssssssssSr0..
...0SmsRRRmsSr0...
....0SsRRsSrr0....
...000rrrr0000....
..0PPPP00PPPPP0...
.0PPwPPPPPPwPPP0..
.0PPPPPPPPPPPPP0..`,
  };

  // Mama w oknie, macha
  const MUM = {
    a: `
.....000000.......
...00hhhhhh00.....
..0hhhhhhhhhh0....
.0hhhhhhhhhhhh0...
.0hhhssssshhhh0...
.0hhsssssssshh0.00
.0hhs0ss0ssshh00ss
.0hhs0ss0ssshh0sss
.0hhmssssmsshh0ss0
.0hhssRRsssshh0s0.
..0hhsssssshh0yy0.
...00ssss00000yy0.
..0yyyssyyyyyyy0..
.0yyyyyyyyyyyy0...
.0yywyywyywyyy0...`,
    b: `
.....000000.......
...00hhhhhh00.....
..0hhhhhhhhhh0....
.0hhhhhhhhhhhh0...
.0hhhssssshhhh0...
.0hhsssssssshh0...
.0hhs0ss0ssshh0.00
.0hhs0ss0ssshh00ss
.0hhmssssmsshh00ss
.0hhssRRsssshh0ss0
..0hhsRRssshh0yy0.
...00ssss00000yy0.
..0yyyssyyyyyyy0..
.0yyyyyyyyyyyy0...
.0yywyywyywyyy0...`,
  };

  // Jamnik pani Basi spod sklepu - niegrozny, merda ogonem
  const JAMNIK = {
    a: `
..................00....
0...............00Hh00..
0h0............0hHHHH00.
.0h0..........00hH0HHH00
.0hh0000000000H0hHHHHhh0
..0hHHHHHHHHHHHH0hH0000.
..0HHHHHHHHHHHHHrr0.....
..0HHHjjjjjjjHHHyr0.....
..0HH00000000HHH00......
..0h0h0.....0h0h0.......
..0000......0000........`,
    b: `
..................00....
................00Hh00..
..0............0hHHHH00.
.0h0..........00hH0HHH00
.0hh0000000000H0hHHHHhh0
..0hHHHHHHHHHHHH0hH0rr0.
..0HHHHHHHHHHHHHrr0.00..
..0HHHjjjjjjjHHHyr0.....
..0HH00000000HHH00......
..0h0h0.....0h0h0.......
..0000......0000........`,
  };

  // ======================= PRZEDMIOTY ======================================

  const CAP = {
    a: `
...0000...
.00WwwW00.
.0wrrrrw0.
0WrrwwrrW0
0wrwwrrrw0
0wrwrrrRw0
0WrrrrRRW0
.0wrRRRw0.
.00WWWW00.
...0000...`,
    b: `
...000....
..0WwW0...
.0wrrrw0..
.0Wrwrw0..
.0wwrrw0..
.0wwrRw0..
.0WrrRW0..
.0wrRRw0..
..0WWW0...
...000....`,
    c: `
....00....
...0ww0...
...0Wg0...
...0ww0...
...0Wg0...
...0ww0...
...0Wg0...
...0ww0...
...0Wg0...
....00....`,
    d: `
....000...
...0WwW0..
..0wGGgw0.
..0WGggW0.
..0wGggw0.
..0wGggw0.
..0WGggW0.
..0wGGgw0.
...0WWW0..
....000...`,
  };

  const TAPE = `
.00000000000000.
0oooooooooooooo0
0owwwwwwwwwwwwo0
0owmmmmmmmmmmwo0
0owwwwwwwwwwwwo0
0ow000wwww000wo0
0ow0w000000w0wo0
0ow000wwww000wo0
0owwwwwwwwwwwwo0
0oooo000000oooo0
0OOO0gGggGg0OOO0
.00000000000000.`;

  const CART = `
.0000000000000.
0yyyyyyyyyyyyy0
0yYYYYYYYYYYYy0
0y00000000000y0
0y0bbbbbbbbb0y0
0y0bbwbbbyyb0y0
0y0bbbbbbyyb0y0
0y0nnbbnnbbn0y0
0y0nnnnnnnnn0y0
0y00000000000y0
0yYyYyYyYyYyYy0
0YYYYYYYYYYYYY0
.000GgGgGgG000.
...000000000...`;

  const FLOPPY = `
0000000000000.
0bb0WWWWWW0bb0
0bb0WW00WW0bb0
0bb0WW00WW0bb0
0bb0WWWWWW0bb0
0bbb000000bbb0
0bbbbbbbbbbbb0
0bwwwwwwwwwwb0
0bwrrrrrrrrwb0
0bwwwwwwwwwwb0
0bwggggggwwwb0
0bwwwwwwwwwwb0
0BBBBBBBBBBBB0
00000000000000`;

  const SODA = `
......00....
.....0w0....
.....0rw0...
..0000w000..
.0cWoorooWc0
..0c0rw00c0.
..0cooroooc0
.0coooowooo0
0coowoooooYo0
0cooooooooYo0
0cowooooooYo0
0ccoooooooYo0
.0ccYYYYYYc0
..000000000.`;

  const YOYO = `
..00000..
.0wmmmM0.
0wmmmmmM0
0mmyyymM0
0mmywymM0
0mmyyymM0
0mmmmmMM0
.0MMMMM0.
..00000..`;

  const HEART = `
.000.000.
0mrr0rrr0
0mrrrrrr0
0rrrrrrR0
.0rrrrR0.
..0rrR0..
...0R0...
....0....`;
  const HEART_EMPTY = `
.000.000.
022202220
022222220
022222220
.0222220.
..02220..
...020...
....0....`;

  const POT = `
..rr..m.....
.rmmr0mm0m..
0nrr0nmmnm0.
.0nnnrnnn0..
..0nnnnn0...
.0000000000.
.0oooooooO0.
.0000000000.
..0oooooO0..
..0oooooO0..
...0ooOO0...
...000000...`;

  // ======================= CZASTECZKI =====================================

  const FEATHER = `
..0w
.0ww
0wW0
0W0.`;

  const SPARROW = {
    sit: `
..00...
.0HH00.
0HH0HY0
0hHHH0.
0hhuu0.
.0000..`,
    peck: `
.......
.000...
0hHH00.
0hHHHH0
.0uu0H0
..000Y0`,
    fly1: `
00...00
0H0.0H0
.0HHH0.
..0uHY0
..000..`,
    fly2: `
..000..
.0HHH00
0HHHH0Y
0H0u0H0
00.0.00`,
  };

  const sheet = {};
  let theme = null; // sprite z motywem trafia tylko do atlasu plansz w tym motywie
  const only = (name) => { theme = name; };
  const add = (name, bmp, ox = 0, oy = 0) => {
    sheet[name] = { bmp, ox, oy, theme };
  };

  /** Komplet klatek bohatera pod wspolnym przedrostkiem. */
  function addHero(prefix, skin, frames = HERO_FRAMES) {
    Object.keys(frames).forEach((k) => add(prefix + k, heroFrame(frames[k], skin), 13, HERO_FOOT + 1));
  }
  /** Dres w pelnym zestawie: w czapce i bez, spokojny i wsciekly. */
  function addDres(prefix, opt = {}) {
    [["cap", true, false], ["bare", false, false], ["mad", false, true], ["madcap", true, true]].forEach(([n, cap, angry]) => {
      add(`${prefix}${n}.a`, dresFrame({ legs: "a", cap, angry, ...opt }), 13, 34);
      add(`${prefix}${n}.b`, dresFrame({ legs: "b", cap, angry, bob: 1, ...opt }), 13, 34);
      add(`${prefix}${n}.r1`, dresFrame({ legs: "run1", cap, angry, lean: 2, ...opt }), 13, 34);
      add(`${prefix}${n}.r2`, dresFrame({ legs: "run2", cap, angry, lean: 2, bob: 1, ...opt }), 13, 34);
    });
    add(prefix + "down", dresDown(opt.map), 15, 17);
    add(prefix + "czapka", ascii(opt.hat || DRES_CAP), 6, 4);
  }

  addHero("hero.");
  Object.keys(PIGEON).forEach((k) => {
    const b = ascii(PIGEON[k]);
    add("pigeon." + k, b, 9, b.h);
  });
  addDres("dres.");
  add("wasp.a", ascii(WASP.a), 7, 5);
  add("wasp.b", ascii(WASP.b), 7, 5);
  add("granny.look", ascii(GRANNY.look), 9, 16);
  add("granny.raise", ascii(GRANNY.raise), 9, 16);
  add("mum.a", ascii(MUM.a), 9, 15);
  add("mum.b", ascii(MUM.b), 9, 15);
  add("jamnik.a", ascii(JAMNIK.a), 12, 11);
  add("jamnik.b", ascii(JAMNIK.b), 12, 11);
  Object.keys(CAP).forEach((k) => add("cap." + k, ascii(CAP[k]), 5, 5));
  add("tape", ascii(TAPE), 8, 6);
  add("cart", ascii(CART), 7, 7);
  add("floppy", ascii(FLOPPY), 7, 7);
  add("soda", ascii(SODA), 6, 14);
  add("yoyo", ascii(YOYO), 4, 4);
  add("heart", ascii(HEART));
  add("heart.empty", ascii(HEART_EMPTY));
  add("pot", ascii(POT), 6, 6);
  add("feather", ascii(FEATHER), 2, 2);
  Object.keys(SPARROW).forEach((k) => add("sparrow." + k, ascii(SPARROW[k]), 3, 6));

  return { sheet, only, add, addHero, addDres, heroFrame, dresFrame, HERO_FRAMES, PIGEON, HERO_FOOT };
})();
