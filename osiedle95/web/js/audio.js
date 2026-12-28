/*
 * Dzwiek jak z ukladu 8-bitowej konsoli: dwa kanaly prostokatne, schodkowy
 * trojkat i szum z rejestru przesuwnego. Zero plikow audio - melodie zapisane
 * sa nutami, efekty to krotkie programy na oscylatorach.
 */

const Sound = (() => {
  let ac = null;
  let master, musicBus, sfxBus, echoIn, bellMusic, bellSfx;
  let waves = null;
  let noiseLong, noiseShort;
  let muted = false;

  // ======================= UKLAD DZWIEKOWY =================================

  function pulse(duty) {
    const n = 48;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      re[k] = (2 / (k * Math.PI)) * Math.sin(2 * Math.PI * k * duty);
      im[k] = (2 / (k * Math.PI)) * (1 - Math.cos(2 * Math.PI * k * duty));
    }
    return ac.createPeriodicWave(re, im);
  }

  /** Trojkat z 32 schodkow - stad charakterystyczne brzeczenie basu. */
  function steppedTriangle() {
    const n = 40;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      for (let i = 0; i < 32; i++) {
        const v = (i < 16 ? 15 - i : i - 16) / 7.5 - 1;
        const a0 = (2 * Math.PI * k * i) / 32;
        const a1 = (2 * Math.PI * k * (i + 1)) / 32;
        re[k] += (v * (Math.sin(a1) - Math.sin(a0))) / (Math.PI * k);
        im[k] += (v * (Math.cos(a0) - Math.cos(a1))) / (Math.PI * k);
      }
    }
    return ac.createPeriodicWave(re, im);
  }

  function lfsr(short) {
    const len = short ? 93 * 60 : 32767;
    const hold = 2;
    const buf = ac.createBuffer(1, len * hold, ac.sampleRate);
    const out = buf.getChannelData(0);
    let reg = 1;
    for (let i = 0; i < len; i++) {
      const bit = (reg ^ (reg >> (short ? 6 : 1))) & 1;
      reg = (reg >> 1) | (bit << 14);
      for (let h = 0; h < hold; h++) out[i * hold + h] = reg & 1 ? 0.8 : -0.8;
    }
    return buf;
  }

  function build(context) {
    ac = context;
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 10;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(limiter);
    limiter.connect(ac.destination);
    musicBus = ac.createGain();
    musicBus.gain.value = 0.5;
    musicBus.connect(master);
    sfxBus = ac.createGain();
    sfxBus.gain.value = 0.75;
    sfxBus.connect(master);
    // echo dla prowadzacego glosu
    echoIn = ac.createGain();
    echoIn.gain.value = 0.26;
    const d = ac.createDelay(1);
    d.delayTime.value = 0.304;
    const fb = ac.createGain();
    fb.gain.value = 0.32;
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    echoIn.connect(d);
    d.connect(lp);
    lp.connect(fb);
    fb.connect(d);
    lp.connect(musicBus);
    // dzwoneczki przy sankach: z szumu zostaje sam metaliczny czubek pasma
    [bellMusic, bellSfx] = [musicBus, sfxBus].map((bus) => {
      const hp = ac.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 5200;
      hp.connect(bus);
      return hp;
    });
    waves = { p12: pulse(0.125), p25: pulse(0.25), p50: pulse(0.5), tri: steppedTriangle() };
    noiseLong = lfsr(false);
    noiseShort = lfsr(true);
  }

  /** Wolane z gestu uzytkownika - inaczej iOS nie pusci dzwieku. */
  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        build(new AC({ latencyHint: "interactive" }));
      } catch (err) {
        ac = null;
        return;
      }
      if (pending) music(pending);
    }
    if (ac.state !== "running") ac.resume().catch(() => {});
  }

  // --- cegielki --------------------------------------------------------------

  const midi = (name) => {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    return base + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) + 1) * 12;
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /**
   * Ton: steps to lista [czestotliwosc, czas] - wysokosc skacze schodkami,
   * jak przy zapisie do rejestru co klatke.
   */
  function tone(wave, steps, vol, { at = 0, attack = 0.002, decay = 0.06, bus = null, glide = false } = {}) {
    if (!ac) return;
    const t0 = ac.currentTime + 0.004 + at;
    const osc = ac.createOscillator();
    osc.setPeriodicWave(waves[wave]);
    const g = ac.createGain();
    let t = t0;
    steps.forEach(([f, d], i) => {
      if (glide && i > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f), t + d);
      else osc.frequency.setValueAtTime(f, t);
      t += d;
    });
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.setValueAtTime(vol, Math.max(t0 + attack, t - decay));
    g.gain.linearRampToValueAtTime(0.0001, t);
    osc.connect(g);
    g.connect(bus || sfxBus);
    osc.start(t0);
    osc.stop(t + 0.02);
  }

  /** Przeciag od f0 do f1 w n schodkach. */
  const sweep = (f0, f1, dur, n = 10) => Array.from({ length: n }, (_, i) => [f0 * Math.pow(f1 / f0, i / (n - 1)), dur / n]);

  function noise(dur, vol, { at = 0, rate = 1, rateEnd = null, short = false, attack = 0.001, bus = null } = {}) {
    if (!ac) return;
    const t0 = ac.currentTime + 0.004 + at;
    const src = ac.createBufferSource();
    src.buffer = short ? noiseShort : noiseLong;
    src.loop = true;
    src.playbackRate.setValueAtTime(rate, t0);
    if (rateEnd) src.playbackRate.linearRampToValueAtTime(rateEnd, t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(g);
    g.connect(bus || sfxBus);
    src.start(t0, Math.random() * 0.4);
    src.stop(t0 + dur + 0.02);
  }

  /** Jeden brzek pasa z dzwoneczkami. */
  function jingle(at, vol, bus) {
    noise(0.07, vol, { at, rate: 4.3, short: true, bus });
    noise(0.035, vol * 0.7, { at, rate: 2, bus });
  }

  // ======================= EFEKTY ==========================================

  const PENTA = ["E6", "G6", "A6", "C7", "D7", "E7", "G7", "A7"].map((n) => hz(midi(n)));
  let chain = 0;
  let lastCap = 0;

  const n = (name) => hz(midi(name));
  const SFX = {
    jump: () => tone("p50", sweep(270, 640, 0.13, 9), 0.2),
    // on = zimowe podloze; na osiedlu latem laduje sie tak samo na wszystkim
    land: ({ hard, on }) => {
      if (on === "lod") { noise(0.03, 0.16, { rate: 1.5 }); tone("p12", [[2100, 0.012], [1500, 0.018]], 0.06); }
      else if (on === "kra") { noise(0.08, 0.2, { rate: 0.8, rateEnd: 0.3 }); tone("tri", sweep(190, 400, 0.07, 5), 0.34, { at: 0.02 }); }
      else if (on === "rura") { noise(0.03, 0.16, { rate: 0.6 }); tone("tri", [[392, 0.025], [294, 0.08]], 0.32, { decay: 0.07 }); }
      else if (on) noise(hard ? 0.11 : 0.08, hard ? 0.34 : 0.2, { rate: 0.55, rateEnd: 0.24 });
      else noise(hard ? 0.09 : 0.05, hard ? 0.3 : 0.14, { rate: 0.22 });
    },
    skid: () => noise(0.09, 0.13, { rate: 0.9, rateEnd: 0.5 }),
    bonk: () => tone("tri", sweep(210, 90, 0.08, 5), 0.5),
    cap: () => {
      const now = ac ? ac.currentTime : 0;
      chain = now - lastCap < 0.7 ? Math.min(chain + 1, PENTA.length - 2) : 0;
      lastCap = now;
      tone("p25", [[PENTA[chain], 0.05], [PENTA[chain + 1], 0.17]], 0.15, { decay: 0.13 });
    },
    stomp: ({ combo = 1 }) => {
      const up = Math.pow(2, Math.min(combo - 1, 7) / 6);
      tone("p25", sweep(620 * up, 170 * up, 0.12, 8), 0.24);
      noise(0.07, 0.34, { rate: 0.5 });
    },
    flap: () => [0, 0.07, 0.14, 0.21, 0.28].forEach((at, i) => noise(0.04, 0.16 - i * 0.02, { at, rate: 0.7 + i * 0.06 })),
    buzz: () => tone("p12", sweep(420, 90, 0.26, 14), 0.2),
    spring: () => {
      const s = [];
      for (let i = 0; i < 20; i++) s.push([190 + i * 30 + (i % 2 ? 60 : 0), 0.015]);
      tone("p50", s, 0.24, { decay: 0.12 });
    },
    yoyo: () => tone("p12", [...sweep(520, 980, 0.14, 8), ...sweep(980, 560, 0.14, 8)], 0.1),
    hit: () => { noise(0.08, 0.38, { rate: 0.42 }); tone("p25", sweep(340, 140, 0.1, 6), 0.22); },
    crate: () => {
      noise(0.16, 0.42, { rate: 0.35, rateEnd: 0.18 });
      noise(0.06, 0.26, { at: 0.05, rate: 0.8 });
      tone("tri", sweep(320, 110, 0.12, 6), 0.4);
    },
    hurt: () => tone("p25", [[n("A5"), 0.05], [n("E5"), 0.05], [n("C5"), 0.05], [n("A4"), 0.05], [n("E4"), 0.12]], 0.28),
    die: () => {
      [["B4", 0], ["F5", 0.1], ["F5", 0.26], ["E5", 0.36], ["D5", 0.47], ["C5", 0.6], ["G4", 0.74], ["E4", 0.88], ["C4", 1.02]].forEach(([nn, at]) => {
        tone("p50", [[n(nn), 0.11]], 0.24, { at });
        tone("tri", [[n(nn) / 2, 0.11]], 0.4, { at });
      });
    },
    treasure: () => {
      ["C5", "E5", "G5", "C6", "E6", "G6"].forEach((nn, i) => tone("p25", [[n(nn), 0.07]], 0.2, { at: i * 0.06, decay: 0.02 }));
      tone("p50", [[n("C6"), 0.5]], 0.17, { at: 0.38, decay: 0.4 });
      tone("p25", [[n("E6"), 0.5]], 0.15, { at: 0.38, decay: 0.4 });
      tone("tri", [[n("C4"), 0.5]], 0.4, { at: 0.38, decay: 0.3 });
    },
    phone: () => {
      [0, 0.52].forEach((at) => {
        const s = [];
        for (let i = 0; i < 18; i++) s.push([i % 2 ? 1480 : 1180, 0.02]);
        tone("p25", s, 0.17, { at, decay: 0.03 });
      });
    },
    soda: () => [0, 0.06, 0.12, 0.2, 0.26].forEach((at, i) => tone("tri", sweep(380 + i * 130, 760 + i * 170, 0.055, 4), 0.45, { at })),
    ej: () => tone("p12", [[196, 0.05], [262, 0.05], [330, 0.1], [247, 0.07]], 0.26),
    granny: () => tone("p25", [[830, 0.05], [622, 0.05], [830, 0.05], [622, 0.05], [932, 0.1]], 0.16),
    whistle: () => tone("tri", sweep(1500, 520, 0.62, 28), 0.26, { decay: 0.2 }),
    smash: () => {
      noise(0.14, 0.42, { rate: 1, rateEnd: 0.6 });
      [2300, 1720, 2780, 1980].forEach((f, i) => tone("p12", [[f, 0.035]], 0.11, { at: 0.02 + i * 0.035 }));
    },
    alarm: () => { for (let i = 0; i < 8; i++) tone("p25", [...sweep(620, 1050, 0.13, 6), ...sweep(1050, 620, 0.13, 6)], 0.075, { at: i * 0.28 }); },
    hurry: () => [0, 1, 2, 3, 4, 5].forEach((i) => tone("p25", [[n(i % 2 ? "A5" : "E6"), 0.09]], 0.24, { at: i * 0.1 })),
    tick: () => { tone("p12", [[1980, 0.02]], 0.16); noise(0.02, 0.1, { rate: 1 }); },
    select: () => tone("p25", [[n("E5"), 0.05], [n("B5"), 0.09]], 0.2),
    blip: () => tone("p50", [[n("A5"), 0.03]], 0.13),
    pause: () => tone("p50", [[n("E6"), 0.05], [n("C6"), 0.05], [n("E6"), 0.05], [n("C6"), 0.08]], 0.18),
    start: () => ["A4", "C5", "E5", "A5", "C6", "E6", "A6"].forEach((nn, i) => tone("p25", [[n(nn), 0.06]], 0.2, { at: i * 0.05 })),
    light: ({ i = 0 }) => tone("p25", [[n(["C5", "E5", "G5", "C6", "E6"][i % 5]), 0.14]], 0.18, { decay: 0.12 }),
    door: () => { noise(0.05, 0.2, { rate: 0.3 }); tone("tri", [[150, 0.05], [110, 0.08]], 0.5, { at: 0.05 }); },
    stamp: () => { noise(0.07, 0.5, { rate: 0.24 }); tone("tri", sweep(240, 70, 0.12, 6), 0.7); },
    count: () => tone("p12", [[1240, 0.02]], 0.09),
    chirp: () => [0, 0.08].forEach((at) => tone("p12", sweep(2500, 3300, 0.045, 4), 0.045, { at })),
    bark: () => [0, 0.16].forEach((at) => { tone("p12", sweep(520, 330, 0.07, 4), 0.14, { at }); noise(0.05, 0.08, { at, rate: 0.5 }); }),
    // --- zima
    vendor: () => tone("p12", [[147, 0.06], [175, 0.05], [131, 0.06], [196, 0.08], [165, 0.05], [123, 0.1]], 0.28),
    toss: () => tone("tri", [...sweep(260, 720, 0.26, 10), ...sweep(720, 300, 0.3, 10)], 0.36),
    bul: () => [0, 0.07, 0.17].forEach((at, i) => tone("tri", sweep(240 + i * 90, 620 + i * 160, 0.05, 5), 0.5, { at })),
    splash: () => {
      noise(0.32, 0.42, { rate: 0.9, rateEnd: 0.22 });
      noise(0.5, 0.16, { at: 0.08, rate: 0.5, rateEnd: 0.15 });
      tone("tri", sweep(420, 70, 0.22, 9), 0.5);
      [0.34, 0.42, 0.53].forEach((at, i) => tone("tri", sweep(260 + i * 80, 560 + i * 120, 0.05, 4), 0.34, { at }));
    },
    star: () => {
      ["G5", "C6", "E6", "G6", "C7", "E7"].forEach((nn, i) => [sfxBus, echoIn].forEach((bus) => tone("p12", [[n(nn), 0.3]], 0.15 - i * 0.008, { at: i * 0.085, decay: 0.27, bus })));
      const shine = Array.from({ length: 22 }, (_, i) => [n(i % 2 ? "G7" : "E7"), 0.045]);
      tone("p50", shine, 0.055, { at: 0.56, attack: 0.1, decay: 0.8 });
      tone("tri", [[n("C5"), 1.1]], 0.3, { at: 0.5, decay: 1 });
    },
    gift: () => {
      noise(0.11, 0.32, { rate: 1.5, rateEnd: 0.45 });
      tone("tri", sweep(300, 120, 0.09, 5), 0.36);
      ["G5", "C6", "E6", "G6"].forEach((nn, i) => tone("p25", [[n(nn), 0.05]], 0.14, { at: 0.05 + i * 0.04, decay: 0.03 }));
    },
    caw: () => [0, 0.17].forEach((at) => {
      tone("p12", Array.from({ length: 10 }, (_, i) => [(i % 2 ? 430 : 560) - i * 9, 0.013]), 0.2, { at });
      noise(0.1, 0.1, { at, rate: 0.7 });
    }),
    sled: () => {
      noise(0.5, 0.22, { rate: 0.35, rateEnd: 1.2, attack: 0.12 });
      tone("p50", sweep(300, 900, 0.34, 14), 0.13);
      [0, 0.09, 0.18, 0.27, 0.36].forEach((at) => jingle(at, 0.5, bellSfx));
    },
    glide: () => noise(0.2, 0.05, { rate: 0.52, rateEnd: 0.4, attack: 0.06 }),
    drift: () => {
      noise(0.3, 0.55, { rate: 0.34, rateEnd: 0.08 });
      noise(0.5, 0.2, { at: 0.08, rate: 0.16, rateEnd: 0.06 });
      tone("tri", sweep(190, 50, 0.26, 10), 0.7);
    },
    crack: () => {
      noise(0.02, 0.3, { rate: 1.9 });
      noise(0.02, 0.22, { at: 0.05, rate: 1.5 });
      tone("p12", [[3100, 0.012], [2500, 0.012], [3700, 0.015]], 0.1);
    },
    shatter: () => {
      noise(0.1, 0.26, { rate: 2, rateEnd: 1.2 });
      [3100, 3900, 2600, 4400, 3500].forEach((f, i) => tone("p12", [[f, 0.025]], 0.08, { at: 0.01 + i * 0.028, decay: 0.02 }));
    },
    throw: () => { noise(0.17, 0.15, { rate: 0.35, rateEnd: 1.2, attack: 0.05 }); tone("p50", sweep(420, 760, 0.11, 7), 0.08); },
    splat: () => { noise(0.08, 0.38, { rate: 0.4, rateEnd: 0.16 }); tone("tri", sweep(230, 90, 0.07, 5), 0.42); },
    snowman: () => {
      noise(0.2, 0.46, { rate: 0.42, rateEnd: 0.12 });
      tone("p25", sweep(560, 150, 0.15, 9), 0.2);
      tone("p50", [[n("E5"), 0.04], [n("B5"), 0.06]], 0.1, { at: 0.17 });
    },
    steam: () => { noise(0.55, 0.17, { rate: 1.1, rateEnd: 2, attack: 0.06 }); tone("tri", sweep(180, 520, 0.4, 16), 0.16); },
    purr: () => [0, 0.36].forEach((at) => tone("p25", Array.from({ length: 13 }, (_, i) => [i % 2 ? 98 : 131, 0.022]), 0.15, { at, attack: 0.05, decay: 0.12 })),
    hoho: () => [0, 0.21, 0.44].forEach((at, i) => {
      const f = n(i < 2 ? "G3" : "E3");
      tone("p25", [[f * 1.07, 0.04], [f, 0.1]], 0.26, { at, decay: 0.05 });
      jingle(at, 0.24, bellSfx);
    }),
    timeout: () => {
      [["E5", 0], ["D#5", 0.24], ["D5", 0.48], ["C#5", 0.72]].forEach(([nn, at], i) => {
        tone("p50", [[n(nn), i === 3 ? 0.8 : 0.2]], 0.2, { at, decay: i === 3 ? 0.6 : 0.06 });
        tone("tri", [[n(nn) / 2, i === 3 ? 0.8 : 0.2]], 0.4, { at, decay: i === 3 ? 0.6 : 0.06 });
      });
    },
    fanfare: () => {
      const lead = [["C5", 0, 0.1], ["C5", 0.12, 0.1], ["C5", 0.24, 0.1], ["E5", 0.36, 0.2], ["C5", 0.6, 0.1], ["E5", 0.72, 0.2], ["G5", 0.96, 0.8]];
      lead.forEach(([nn, at, d]) => {
        tone("p25", [[n(nn), d]], 0.22, { at });
        tone("p50", [[n(nn) * 0.75, d]], 0.13, { at });
        tone("tri", [[n(nn) / 2, d]], 0.4, { at });
      });
    },
  };

  function play(name, data = {}) {
    if (!ac || muted || ac.state !== "running" || !SFX[name]) return;
    SFX[name](data);
  }

  // ======================= MUZYKA ==========================================
  // Zapis: "nuta:dlugosc" w szesnastkach, "-" to pauza.

  const THEME = {
    A: `E5:3 E5:1 D5:2 C5:2 A4:4 -:2 C5:2 | D5:3 C5:1 A4:2 C5:2 F5:4 -:2 E5:2
        G5:3 G5:1 E5:2 D5:2 C5:4 -:2 D5:2 | B4:2 D5:2 G5:3 F5:1 E5:4 D5:4
        E5:3 E5:1 D5:2 C5:2 A4:4 -:2 C5:2 | A5:3 G5:1 F5:2 E5:2 F5:4 -:2 A5:2
        G5:3 F5:1 D5:2 B4:2 G5:4 F5:2 E5:2 | E5:2 E5:2 G#5:2 E5:2 B5:6 -:2`,
    B: `A5:6 G5:2 F5:4 C5:4 | B5:6 A5:2 G5:4 D5:4
        C6:4 B5:2 A5:2 E5:4 A5:4 | A5:2 B5:2 C6:2 B5:2 A5:6 -:2
        A5:6 G5:2 F5:4 A5:4 | G5:6 F5:2 E5:4 D5:4
        E5:3 F5:1 G5:4 C6:6 -:2 | B5:4 G#5:4 E5:6 -:2`,
    C: `D5:2 F5:2 A5:2 F5:2 D5:2 F5:2 A5:4 | C5:2 E5:2 A5:2 E5:2 C5:2 E5:2 A5:4
        D5:2 F5:2 A5:2 D6:2 C6:4 A5:4 | E5:2 A5:2 C6:2 B5:2 A5:8
        F5:3 F5:1 A5:2 C6:2 A5:4 F5:4 | E5:3 E5:1 G5:2 C6:2 G5:4 E5:4
        D5:3 D5:1 G5:2 B5:2 D6:4 B5:4 | G#5:2 B5:2 E6:4 D6:2 B5:2 G#5:4`,
    REST8: "-:16 | -:16 | -:16 | -:16 | -:16 | -:16 | -:16 | -:16",
  };
  // Zima ma wlasny temat w e-moll, a na zjazd i final sa dwie melodie, ktore
  // znaja wszyscy: "Jingle Bells" (1857) i "Cicha noc" (1818).
  const ZIMA = {
    A: `E5:3 B5:3 A5:2 G5:2 F#5:2 G5:4 | A5:3 C6:3 B5:2 A5:2 G5:2 A5:4
        D5:3 A5:3 G5:2 F#5:2 E5:2 F#5:4 | G5:3 B5:3 D6:2 B5:6 -:2
        C5:3 G5:3 F#5:2 E5:2 D5:2 E5:4 | A5:3 C6:3 B5:2 A5:2 G5:2 E5:4
        D#5:2 F#5:2 B5:4 A5:2 F#5:2 D#5:2 F#5:2 | E5:6 -:2 E5:2 F#5:2 G5:2 A5:2`,
    B: `E5:2 G5:2 C6:4 C6:2 B5:2 G5:4 | F#5:2 A5:2 D6:4 D6:2 C6:2 A5:4
        B5:3 D6:3 B5:2 G5:4 A5:2 B5:2 | B5:6 G5:2 E5:6 -:2
        E5:2 G5:2 C6:4 E6:4 C6:4 | D6:3 C6:1 A5:4 F#5:4 A5:4
        G5:2 B5:2 D6:4 B5:2 A5:2 G5:4 | F#5:2 B5:2 D#6:4 F#5:2 A5:2 B5:4`,
    C: `C6:6 B5:2 A5:4 E5:4 | B5:6 A5:2 G5:4 E5:4
        C6:3 B5:3 A5:2 E6:4 C6:4 | B5:12 -:4
        G5:3 C6:3 D6:2 E6:4 C6:4 | D6:3 B5:3 A5:2 G5:4 B5:4
        A5:2 C6:2 E6:4 C6:2 A5:2 E5:4 | D#5:2 F#5:2 B5:4 D#6:2 B5:2 F#5:2 D#5:2`,
  };
  const SANKI = `B5:2 B5:2 B5:4 | B5:2 B5:2 B5:4 | B5:2 D6:2 G5:3 A5:1 | B5:8
        C6:2 C6:2 C6:3 C6:1 | C6:2 B5:2 B5:2 B5:1 B5:1 | B5:2 A5:2 A5:2 B5:2 | A5:4 D6:4
        B5:2 B5:2 B5:4 | B5:2 B5:2 B5:4 | B5:2 D6:2 G5:3 A5:1 | B5:8
        C6:2 C6:2 C6:3 C6:1 | C6:2 B5:2 B5:2 B5:1 B5:1 | D6:2 D6:2 C6:2 A5:2 | G5:8`;
  const KOLEDA = `G5:6 A5:2 G5:4 | E5:12 | G5:6 A5:2 G5:4 | E5:12
        D6:8 D6:4 | B5:12 | C6:8 C6:4 | G5:12
        A5:8 A5:4 | C6:6 B5:2 A5:4 | G5:6 A5:2 G5:4 | E5:12
        A5:8 A5:4 | C6:6 B5:2 A5:4 | G5:6 A5:2 G5:4 | E5:12
        D6:8 D6:4 | F6:6 D6:2 B5:4 | C6:12 | E6:12
        C6:4 G5:4 E5:4 | G5:6 F5:2 D5:4 | C5:12 | -:12`;
  const CHORDS = {
    zimaA: ["Em", "Am", "D", "G", "C", "Am", "B", "Em"],
    zimaB: ["C", "D", "G", "Em", "C", "D", "G", "B"],
    zimaC: ["Am", "Em", "Am", "Em", "C", "G", "Am", "B"],
    sanki: ["G", "G", "G", "G", "C", "G", "A", "D", "G", "G", "G", "G", "C", "G", "D", "G"],
    koleda: ["C", "C", "C", "C", "G", "G", "C", "C", "F", "F", "C", "C", "F", "F", "C", "C", "G", "G", "C", "C", "C", "G", "C", "C"],
    A: ["Am", "F", "C", "G", "Am", "F", "G", "E"],
    B: ["F", "G", "Am", "Am", "F", "G", "C", "E"],
    C: ["Dm", "Am", "Dm", "Am", "F", "C", "G", "E"],
    L: ["C", "G", "Am", "F", "C", "F", "G", "C"],
  };
  const TRIAD = {
    Am: ["A", "C", "E"], F: ["F", "A", "C"], C: ["C", "E", "G"], G: ["G", "B", "D"], E: ["E", "G#", "B"], Dm: ["D", "F", "A"],
    Em: ["E", "G", "B"], D: ["D", "F#", "A"], A: ["A", "C#", "E"], B: ["B", "D#", "F#"],
  };
  const LULLABY = `E5:4 G5:4 C6:6 B5:2 | B5:4 G5:4 D5:8 | C5:4 E5:4 A5:6 G5:2 | A5:4 F5:4 C5:8
        E5:4 G5:4 C6:6 D6:2 | C6:4 A5:4 F5:6 A5:2 | G5:4 B5:4 D6:4 B5:4 | C6:12 -:4`;

  function parse(text) {
    const out = [];
    let step = 0;
    text.split(/[\s|]+/).filter(Boolean).forEach((tok) => {
      const [name, len] = tok.split(":");
      if (name !== "-") out.push({ step, m: midi(name), len: Number(len) });
      step += Number(len);
    });
    return { notes: out, steps: step };
  }

  /** Trojdzwiek w ukladzie rosnacym od danej oktawy. */
  function voicing(chord, oct) {
    const out = [];
    let last = -1;
    TRIAD[chord].forEach((nn) => {
      let m = midi(nn + oct);
      while (m <= last) m += 12;
      out.push(m);
      last = m;
    });
    return out;
  }

  /**
   * Sklada z sekcji pelna partyture: lista zdarzen na kazda szesnastke.
   * size = dlugosc taktu: 16 to zwykle 4/4, 12 to walc, 8 to polka.
   */
  function arrange(sections, size = 16) {
    const steps = [];
    const at = (i) => steps[i] || (steps[i] = []);
    let base = 0;
    sections.forEach((sec) => {
      const lead = parse(sec.lead);
      lead.notes.forEach((nt) => {
        at(base + nt.step).push({ ch: "lead", m: nt.m, len: nt.len, wave: sec.wave || "p25", vol: sec.leadVol === undefined ? 0.26 : sec.leadVol });
        if (sec.harmony) {
          const tri = voicing(sec.chords[Math.floor(nt.step / size)], 4);
          const below = tri.concat(tri.map((x) => x - 12), tri.map((x) => x + 12)).filter((x) => x < nt.m - 2).sort((a, b) => b - a)[0];
          if (below) at(base + nt.step).push({ ch: "harm", m: below, len: nt.len, wave: "p50", vol: 0.1 });
        }
      });
      sec.chords.forEach((chord, bar) => {
        const b0 = base + bar * size;
        const deep = chord === "B"; // najwyzszy akord schodzi o oktawe, zeby nie wchodzic w melodie
        const tri = voicing(chord, deep ? 3 : 4);
        const root = midi(TRIAD[chord][0] + (deep ? "1" : "2"));
        if (sec.arp) {
          const pat = sec.arp !== "slow" ? [0, 1, 2, 3, 2, 1, 2, 3] : size === 12 ? [0, 1, 2, 3, 2, 1] : [0, 1, 2, 1];
          const stride = sec.arp === "slow" ? 2 : 1;
          for (let i = 0; i < size; i += stride) {
            const k = pat[(i / stride) % pat.length];
            at(b0 + i).push({ ch: "arp", m: k === 3 ? tri[0] + 12 : tri[k], len: stride * 0.8, wave: "p12", vol: sec.arpVol || 0.085 });
          }
        }
        if (sec.bass === "disco") {
          for (let i = 0; i < size; i += 2) at(b0 + i).push({ ch: "bass", m: root + (i % 4 ? 24 : 12), len: 1.7, wave: "tri", vol: 0.5 });
        } else if (sec.bass === "sync") {
          [[0, 3, 12], [3, 3, 12], [6, 2, 24], [8, 3, 12], [11, 3, 19], [14, 2, 24]].forEach(([i, len, up]) => at(b0 + i).push({ ch: "bass", m: root + up, len: len * 0.85, wave: "tri", vol: 0.5 }));
        } else if (sec.bass === "long") {
          at(b0).push({ ch: "bass", m: root + 12, len: 7.5, wave: "tri", vol: 0.42 });
          at(b0 + 8).push({ ch: "bass", m: root + 19, len: size - 8.5, wave: "tri", vol: 0.36 });
        }
        if (sec.drums) {
          for (let i = 0; i < size; i++) {
            const last = bar === sec.chords.length - 1 && sec.fill;
            if (sec.drums === "full" && i % 4 === 0) at(b0 + i).push({ ch: "kick" });
            if (sec.drums !== "hat" && i % 8 === 4) at(b0 + i).push({ ch: "snare", vol: 0.3 });
            if (i % 4 === 2) at(b0 + i).push({ ch: "hat", vol: sec.drums === "hat" ? 0.07 : 0.15, len: 0.07 });
            else if (i % 2 === 1 && sec.drums === "full") at(b0 + i).push({ ch: "hat", vol: 0.045, len: 0.03 });
            if (last && i >= size - 4) at(b0 + i).push({ ch: "snare", vol: 0.16 + (i - size + 4) * 0.05 });
          }
        }
        // bells = co ile szesnastek brzecza dzwoneczki; mocniej na raz
        if (sec.bells) for (let i = 0; i < size; i += sec.bells) at(b0 + i).push({ ch: "bell", vol: i % (sec.bells * 2) ? 0.17 : 0.32 });
      });
      base += sec.chords.length * size;
    });
    for (let i = 0; i < base; i++) at(i);
    return { steps, length: base };
  }

  const SONGS = {
    level: () => ({
      bpm: 148,
      loopFrom: 32,
      ...arrange([
        { lead: "-:16 | -:8 E5:2 G#5:2 B5:4", chords: ["Am", "E"], arp: "fast", bass: "disco", drums: "full" },
        { lead: THEME.A, chords: CHORDS.A, arp: "fast", bass: "disco", drums: "full", fill: true },
        { lead: THEME.B, chords: CHORDS.B, arp: "slow", bass: "sync", drums: "full", fill: true, harmony: true },
        { lead: THEME.A, chords: CHORDS.A, arp: "fast", bass: "disco", drums: "full", fill: true, harmony: true },
        { lead: THEME.C, chords: CHORDS.C, arp: null, bass: "sync", drums: "full", fill: true, wave: "p50", leadVol: 0.2, harmony: true },
      ]),
    }),
    title: () => ({
      bpm: 104,
      loopFrom: 0,
      ...arrange([
        { lead: THEME.A, chords: CHORDS.A, arp: "slow", arpVol: 0.1, bass: "long", drums: "hat", leadVol: 0.17, wave: "p50" },
        { lead: THEME.B, chords: CHORDS.B, arp: "slow", arpVol: 0.1, bass: "long", drums: "half", leadVol: 0.18, wave: "p25" },
      ]),
    }),
    lullaby: () => ({
      bpm: 92,
      loopFrom: 0,
      ...arrange([{ lead: LULLABY, chords: CHORDS.L, arp: "slow", arpVol: 0.075, bass: "long", drums: null, leadVol: 0.17, wave: "p12" }]),
    }),
    zima: () => ({
      bpm: 152,
      loopFrom: 32,
      ...arrange([
        { lead: "-:16 | -:8 B4:2 D#5:2 F#5:4", chords: ["Em", "B"], arp: "fast", bass: "disco", drums: "full", bells: 2 },
        { lead: ZIMA.A, chords: CHORDS.zimaA, arp: "fast", bass: "disco", drums: "full", fill: true, bells: 2 },
        { lead: ZIMA.B, chords: CHORDS.zimaB, arp: "slow", bass: "sync", drums: "full", fill: true, harmony: true, bells: 2 },
        { lead: ZIMA.A, chords: CHORDS.zimaA, arp: "fast", bass: "disco", drums: "full", fill: true, harmony: true, bells: 2 },
        { lead: ZIMA.C, chords: CHORDS.zimaC, arp: "slow", bass: "sync", drums: "half", fill: true, wave: "p50", leadVol: 0.2, harmony: true, bells: 4 },
      ]),
    }),
    sanki: () => ({
      bpm: 108,
      loopFrom: 0,
      ...arrange([
        { lead: SANKI, chords: CHORDS.sanki, arp: null, bass: "disco", drums: "full", fill: true, bells: 1, harmony: true },
        { lead: SANKI, chords: CHORDS.sanki, arp: "fast", arpVol: 0.06, bass: "disco", drums: "full", fill: true, bells: 1, harmony: true, wave: "p50", leadVol: 0.2 },
      ], 8),
    }),
    koleda: () => ({
      bpm: 92,
      loopFrom: 0,
      ...arrange([{ lead: KOLEDA, chords: CHORDS.koleda, arp: "slow", arpVol: 0.075, bass: "long", drums: null, leadVol: 0.17, wave: "p12", harmony: true, bells: 4 }], 12),
    }),
  };

  const built = {};
  let song = null;
  let pos = 0;
  let nextAt = 0;
  let rate = 1;
  let pending = null;
  let timer = null;

  function schedule(ev, when, stepDur) {
    const delta = when - ac.currentTime - 0.004;
    if (ev.ch === "kick") {
      tone("tri", sweep(190, 48, 0.11, 8), 0.85, { at: delta, bus: musicBus, decay: 0.05 });
      noise(0.02, 0.16, { at: delta, rate: 0.3, bus: musicBus });
    } else if (ev.ch === "snare") {
      noise(0.12, ev.vol, { at: delta, rate: 0.62, bus: musicBus });
      tone("tri", sweep(260, 130, 0.06, 4), 0.3, { at: delta, bus: musicBus });
    } else if (ev.ch === "hat") {
      noise(ev.len, ev.vol, { at: delta, rate: 1.9, bus: musicBus });
    } else if (ev.ch === "bell") {
      jingle(delta, ev.vol, bellMusic);
    } else {
      voice(ev, when, ev.len * stepDur);
    }
  }

  function voice(ev, when, dur) {
    const osc = ac.createOscillator();
    osc.setPeriodicWave(waves[ev.wave]);
    const f = hz(ev.m);
    osc.frequency.setValueAtTime(f, when);
    // dlugie nuty lekko faluja
    if (ev.ch === "lead" && dur > 0.32) {
      for (let t = 0.16, i = 0; t < dur; t += 0.045, i++) osc.frequency.setValueAtTime(f * (i % 2 ? 1.008 : 0.994), when + t);
    }
    const g = ac.createGain();
    const end = when + dur * 0.94;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(ev.vol, when + 0.004);
    if (ev.ch === "bass") g.gain.setValueAtTime(ev.vol, Math.max(when + 0.005, end - 0.02));
    else g.gain.linearRampToValueAtTime(ev.vol * (ev.ch === "lead" ? 0.55 : 0.3), end - 0.015);
    g.gain.linearRampToValueAtTime(0.0001, end);
    osc.connect(g);
    g.connect(musicBus);
    if (ev.ch === "lead") g.connect(echoIn);
    osc.start(when);
    osc.stop(end + 0.02);
  }

  function pump(horizon = 0.14) {
    if (!song || !ac) return;
    if (nextAt < ac.currentTime - 0.3) nextAt = ac.currentTime + 0.05;
    while (nextAt < ac.currentTime + horizon) {
      const stepDur = 60 / (song.bpm * rate) / 4;
      song.steps[pos].forEach((ev) => schedule(ev, nextAt, stepDur));
      nextAt += stepDur;
      pos++;
      if (pos >= song.length) pos = song.loopFrom;
    }
  }

  function music(name) {
    pending = name;
    if (!ac) return;
    if (!name) { song = null; return; }
    if (!built[name]) built[name] = SONGS[name]();
    song = built[name];
    pos = 0;
    rate = 1;
    nextAt = ac.currentTime + 0.06;
    if (!timer) timer = setInterval(() => { if (ac.state === "running") pump(); }, 30);
  }

  function setMuted(on) {
    muted = on;
    if (ac) master.gain.setTargetAtTime(on ? 0 : 0.8, ac.currentTime, 0.02);
  }

  /** Pauza: muzyka cichnie, ale nie znika. */
  function duck(on) {
    if (ac) musicBus.gain.setTargetAtTime(on ? 0.14 : 0.5, ac.currentTime, 0.05);
  }

  function suspend() { if (ac && ac.state === "running") ac.suspend().catch(() => {}); }
  function resume() { if (ac && ac.state !== "running") ac.resume().catch(() => {}); }

  /** Render do bufora - uzywany przez testy do sprawdzenia poziomow. */
  async function renderTest(what, seconds) {
    const off = new OfflineAudioContext(1, Math.ceil(seconds * 44100), 44100);
    const keep = [ac, song, pos, nextAt, muted];
    muted = false;
    build(off);
    if (SONGS[what]) {
      song = SONGS[what]();
      pos = 0;
      nextAt = 0.02;
      pump(seconds);
    } else SFX[what]({});
    const buf = await off.startRendering();
    [ac, song, pos, nextAt, muted] = keep;
    return buf.getChannelData(0);
  }

  return {
    unlock, play, music, setMuted, duck, suspend, resume, renderTest,
    setRate: (r) => { rate = r; },
    get muted() { return muted; },
    get ready() { return !!ac && ac.state === "running"; },
    names: Object.keys(SFX),
  };
})();
