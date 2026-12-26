// src/core/songs.js - オリジナルの曲。旋律と和音を書いた譜面と、それを音の波形にする合成器
//   旋律：1文字が8分音符。1〜7＝調の中の音の番号、'＝1オクターブ上、,＝下、#＝半音上、-＝のばす、.＝休み
//   ch：1小節ごとの和音（音の番号。M＝長三和音にする）   form：部品を並べる順
(function (G) {
  const S = {
    // ----- 入口・メニュー -----
    title: { bpm: 160, key: 57, m: "min", kit: "nes", form: "AABA", A: { ch: "1 1 6 7 1 1 6 5M", bs: "gallop", dr: "rock", mel: "1.13--5- 5-4-3-1- 6--53-4- 2---7,--- 1.13--5- 1'---5-3- 6-1'-3'--2' 2'---#7---" }, B: { ch: "6 7 1 1 4 7 3 5M", bs: "oct", dr: "drive", mel: "1'---6-1'- 2'---7-2'- 3'--2'1'-7- 5---1'--- 4'--3'1'-6- 2'--1'7-5- 3'-2'-7-5- 5-#7-2'---" } },
    select: { bpm: 124, key: 60, m: "maj", kit: "nes", form: "AABA", A: { ch: "1 6 4 5 1 6 4 5", bs: "walk", dr: "soft", mel: "5-3-5.35 6-1'-6.53 4-6-1'-6- 5-7-2'--. 3'-1'-5.1'3' 1'-6-3-6- 4-6-1'-2'- 7-5-2--." }, B: { ch: "4 5 3 6 4 5 1 1", bs: "walk", dr: "soft", mel: "6--1'6-4- 7--2'7-5- 5-3-7-5- 1'-7-6-3- 4-5-6-1'- 2'-1'-7-5- 3'--2'1'-5- 1'---...." } },
    // ----- バトル -----
    st1: { bpm: 150, key: 57, m: "min", kit: "nes", form: "AABA", A: { ch: "1 7 6 7 1 7 6 5M", bs: "oct", dr: "rock", mel: "1--21-5,- 7,--12-4- 6,-1-3-1- 2-4-7-4- 5--43-1- 4--32-7,- 3-1-6,-1- #7,-2-5---" }, B: { ch: "4 1 4 1 6 7 1 5M", bs: "gallop", dr: "drive", mel: "6-4-1'-6- 5-3-1'-5- 6-4-1'-4'- 3'--1'5--- 6-1'-3'-1'- 7-2'-4'-2'- 5'--4'3'-1'- 2'-#7-5---" } },
    st2: { bpm: 144, key: 55, m: "maj", kit: "nes", form: "AABA", A: { ch: "1 5 6 4 1 5 4 5", bs: "walk", dr: "rock", mel: "1-3-5-3- 2-5-7-5- 1'-7-6-3- 4-5-6-1'- 3'-2'-1'-5- 7-6-5-2- 4-6-1'-6- 7-1'-2'---" }, B: { ch: "6 3 4 1 2 5 1 1", bs: "oct", dr: "drive", mel: "1'-6-3'-1'- 7-5-3-5- 6-1'-4'-1'- 3'-1'-5--- 4'-2'-6-2'- 2'-1'-7-5- 1'-5-3-5- 1'---...." } },
    st3: { bpm: 132, key: 52, m: "min", kit: "nes", form: "AABA", A: { ch: "1 3 7 4 1 3 7 5M", bs: "walk", dr: "soft", mel: "5-1'-3'-1'- 7-5-3-5- 4-7-2'-7- 1'-6-4-6- 5-1'-5'-3'- 7-3'-5'-3'- 4'-2'-7-2'- #7-2'-5---" }, B: { ch: "6 7 1 1 6 7 5M 5M", bs: "oct", dr: "rock", mel: "3'---1'-6- 4'---2'-7- 5'-3'-1'-3'- 5---..5- 6-1'-3'-6'- 4'-2'-7-4'- 2'-#7-5-#7- 2'---...." } },
    st4: { bpm: 138, key: 50, m: "min", kit: "nes", form: "AABA", A: { ch: "1 1 4 5M 1 1 6 5M", bs: "gallop", dr: "march", mel: "1.1.3.1. 5.4.3.1. 4.4.6.4. 5.2.#7,--. 1.1.3.5. 1'.7.5.3. 6.3.1.6,. #7,.2.5--." }, B: { ch: "6 3 4 1 6 3 4 5M", bs: "oct", dr: "drive", mel: "3'-1'-6-1'- 5-7-3'-7- 4-6-1'-6- 5-3-1--- 6-1'-3'-1'- 7-5-3-5- 4-6-1'-4'- 2'-#7-5---" } },
    muteki: { bpm: 186, key: 60, m: "maj", kit: "nes", form: "A", A: { ch: "1 1 4 4 5 5 1 5", bs: "oct", dr: "drive", mel: "5-1'-3'-1'- 5'-3'-1'-5- 6-1'-4'-1'- 6'-4'-1'-6- 7-2'-5'-2'- 4'-3'-2'-7- 1'-3'-5'-3'- 2'-7-5---" } },
    bonus: { bpm: 132, key: 58, m: "maj", kit: "nes", form: "AA", A: { ch: "1 4 1 5 6 4 5 1", bs: "walk", dr: "rock", mel: "3-5-1'--- 1'-6-4-6- 5-3-1'-3'- 2'---7--- 1'-6-3'-1'- 1'-6-4'--- 2'-7-5-7- 1'---...." } },
    ending: { bpm: 100, key: 55, m: "maj", kit: "nes", form: "AABA", A: { ch: "1 5 6 3 4 1 4 5", bs: "walk", dr: "soft", mel: "3--45--- 5--42--- 1'--76--- 7--53--- 6--54--6 5--31--- 4--56-1'- 2'---7---" }, B: { ch: "4 5 3 6 2 5 1 1", bs: "walk", dr: "rock", mel: "1'--76-4- 2'--1'7-5- 7-1'-7-5- 1'-7-6-3- 4-5-6-1'- 7-6-5-2- 3---5-3- 1---...." } },
    clear: { bpm: 168, key: 60, m: "maj", kit: "nes", form: "A", once: 1, A: { ch: "1 1", bs: "hit", dr: "none", mel: "1'.1'.5-1'- 3'-5'-----" } },
    over: { bpm: 120, key: 57, m: "min", kit: "nes", form: "A", once: 1, A: { ch: "1 1", bs: "hit", dr: "none", mel: "5-4-3-2- 1-----.." } },
    // ----- レース -----
    town: { bpm: 96, key: 55, m: "maj", kit: "rock", form: "AABA", A: { ch: "1 5 6 4 1 5 4 5", bs: "walk", dr: "soft", mel: "3-5-1'---- 7-5-2---- 6-1'-3'-1'- 6---5--- 3-5-1'-2'- 7---5--- 6-5-4-3- 2-------" }, B: { ch: "4 5 3 6 4 5 1 5", bs: "walk", dr: "soft", mel: "6---1'--- 7---2'--- 5-7-3'--- 1'---6--- 4-6-1'-6- 5-7-2'--- 1'------- 5-------" } },
    hub: { bpm: 112, key: 53, m: "maj", kit: "rock", form: "AA", A: { ch: "1 6 4 5 1 6 4 5", bs: "walk", dr: "soft", mel: "5---3-5- 6---1'--- 6-5-4-6- 5---2--- 3-5-1'-5- 6-1'-3'--- 1'-6-4-6- 7---5---" } },
    garden: { bpm: 152, key: 55, m: "maj", kit: "rock", form: "AABA", A: { ch: "1 4 6 5 1 4 5 5", bs: "pump", dr: "rock", mel: "1-1-5--3 4-4-6--1' 3'-1'-6--1' 2'-7-5--- 5-1'-3'--1' 6-1'-4'--1' 7-2'-5'-4'- 2'---...." }, B: { ch: "6 4 1 5 6 4 5 5", bs: "gallop", dr: "drive", mel: "3'--2'1'-6- 4'--3'1'-6- 5'-3'-1'-5- 2'--1'7-5- 3'--2'1'-3'- 4'-6'-4'-1'- 2'-5'-4'-2'- 7---...." } },
    gym: { bpm: 160, key: 52, m: "min", kit: "rock", form: "AABA", A: { ch: "1 1 6 7 1 1 6 7", bs: "pump", dr: "dance", mel: "1..1..3- 5..4..3- 6..6..1'- 7..5..4- 1'..1'..3'- 5'..4'..3'- 1'..6..3'- 2'..7..4'-" }, B: { ch: "4 1 6 5M 4 1 6 5M", bs: "oct", dr: "drive", mel: "4'---1'-6- 5'---3'-1'- 3'---1'-6- 2'---#7-5- 6'---4'-1'- 5'---3'-1'- 6-1'-3'-6'- 5'-2'-#7---" } },
    beach: { bpm: 144, key: 57, m: "maj", kit: "rock", form: "AABA", A: { ch: "4 5 3 6 4 5 1 1", bs: "oct", dr: "rock", mel: "6--1'6-5- 7--2'7-5- 5--73'-2'- 1'-7-6--- 6-1'-4'-3'- 2'-7-5'-4'- 3'--1'5-1'- 1'---..5-" }, B: { ch: "2 5 1 6 2 5 1 1", bs: "pump", dr: "dance", mel: "4'--2'6-2'- 5'--2'7-2'- 3'-5'-3'-1'- 6---3'-1'- 2'-4'-6'-4'- 5'-4'-2'-7- 1'-5-3'-5- 1'---...." } },
    snow: { bpm: 154, key: 54, m: "min", kit: "rock", form: "AABA", A: { ch: "1 6 3 7 1 6 4 5M", bs: "gallop", dr: "rock", mel: "5--1'3'--- 3'--1'6--- 7--3'5'--- 4'-3'-2'--- 5'--3'1'--- 6'--3'1'--- 4'-1'-6-4- 5-#7-2'---" }, B: { ch: "6 7 3 1 6 7 1 1", bs: "pump", dr: "drive", mel: "1'-1'-6-3'- 2'-2'-7-4'- 3'-3'-5'-7- 1'-5-3'-1'- 6-1'-3'-6'- 4'-2'-7-2'- 1'-3'-5'-3'- 1'---...." } },
    room: { bpm: 138, key: 60, m: "maj", kit: "rock", form: "AABA", A: { ch: "1 5 4 5 1 6 2 5", bs: "walk", dr: "dance", mel: "5.3.5.1'- 7.5.2--- 6.4.6.1'- 2'.7.5--- 5.3.5.1'- 3'.1'.6--- 4'.2'.6.2'- 7.6.5---" }, B: { ch: "4 1 5 1 4 6 2 5", bs: "oct", dr: "rock", mel: "6--1'4'-1'- 5--1'3'-1'- 7-5-2'-7- 1'---5--- 6--1'4'-6'- 3'--1'6--- 2'-4'-2'-6- 7---5---" } },
    site: { bpm: 146, key: 50, m: "min", kit: "rock", form: "AABA", A: { ch: "1 1 7 7 6 6 4 5M", bs: "gallop", dr: "march", mel: "1.1.5--. 4.3.1--. 7,.2.4--. 3.2.7,--. 1.3.6--. 5.4.3--. 4.6.1'-6- 5-#7-2'---" }, B: { ch: "6 7 1 1 4 7 3 5M", bs: "pump", dr: "drive", mel: "1'---6-1'- 2'---7-2'- 3'-2'-1'-5- 1'---..1'- 4'---1'-4'- 4'--2'7--- 5'-3'-7-3'- 2'-#7-5---" } },
    roof: { bpm: 164, key: 57, m: "min", kit: "rock", form: "AABA", A: { ch: "1 6 7 1 1 6 7 5M", bs: "pump", dr: "dance", mel: "1'..5..3'- 1'..6..3'- 2'..7..4'- 3'-2'-1'-5- 1'..5..3'- 6'..3'..1'- 4'..2'..7- 2'-#7-5---" }, B: { ch: "6 7 3 1 6 7 1 1", bs: "oct", dr: "drive", mel: "3'---1'-3'- 4'---2'-4'- 5'---3'-7- 1'-3'-5'--- 6'-3'-1'-3'- 4'-2'-7-2'- 3'-5'-3'-1'- 5---...." } },
    festival: { bpm: 142, key: 55, m: "maj", kit: "rock", form: "AABA", A: { ch: "1 1 6 5 1 1 2 5", bs: "gallop", dr: "march", mel: "5.5.6.5. 1'.6.5--. 6.6.1'.6. 5.3.2--. 5.5.6.1'. 2'.1'.6--. 2'.1'.6.5. 6.5.2---" }, B: { ch: "6 2 5 1 6 2 5 5", bs: "walk", dr: "rock", mel: "3'--2'1'-6- 2'--1'6-5- 5-6-1'-2'- 3'---1'--- 3'--5'3'-2'- 1'--2'6--- 5-6-1'-6- 2'---..5-" } },
    mountain: { bpm: 148, key: 53, m: "maj", kit: "rock", form: "AABA", A: { ch: "1 5 6 4 1 5 4 5", bs: "gallop", dr: "rock", mel: "1.3.5.1'. 7--5--2- 6.1'.3'.1'. 6--4---- 5.1'.3'.5'. 4'--2'--7- 6-1'-4'-3'- 2'---5---" }, B: { ch: "6 3 4 1 2 6 4 5", bs: "pump", dr: "drive", mel: "3'---1'-6- 5---7-3'- 4'-3'-1'-6- 5---3-5- 6-4-2'-1'- 1'-3'-6'--- 6'-4'-1'-4'- 5'-2'-7---" } },
    stadium: { bpm: 170, key: 52, m: "min", kit: "rock", form: "AABA", A: { ch: "1 1 3 7 1 1 6 7", bs: "pump", dr: "drive", mel: "1'.1'.5.1'. 3'--2'1'--- 3'.3'.7.3'. 4'--2'7--- 1'.1'.5.1'. 5'--4'3'--- 6'-3'-1'-6- 7-2'-4'---" }, B: { ch: "6 7 1 3 4 6 7 5M", bs: "oct", dr: "rock", mel: "6--1'3'-1'- 7--2'4'-2'- 5'---3'-1'- 5'--4'3'--- 4'-6'-4'-1'- 3'-1'-6-3'- 4'-2'-7-4'- 5'-2'-#7---" } },
    win: { bpm: 150, key: 60, m: "maj", kit: "rock", form: "A", once: 1, A: { ch: "1 4 5 1", bs: "hit", dr: "rock", mel: "5.5.1'-3'- 4'-1'-6'--- 5'-4'-2'-5'- 5'----..." } },
    goal: { bpm: 140, key: 57, m: "maj", kit: "rock", form: "A", once: 1, A: { ch: "4 1", bs: "hit", dr: "none", mel: "6-4-1'-6- 5---1'---" } },
  };
  const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] }, hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const BS = { oct: "r.r.o.r.r.r.o.r.", gallop: "r.rrr.rrr.rrf.rr", walk: "r...f...o...f...", pump: "r.r.r.r.r.r.r.o.", hit: "r......." + "........" };
  const DR = { rock: ["x.....x.x.x.....", "....x.......x...", "x.x.x.x.x.x.x.x."], drive: ["x...x...x...x...", "....x.......x.x.", "x.xxx.xxx.xxx.xx"], soft: ["x.......x.......", "....x.......x...", "..x...x...x...x."], march: ["x..x..x.x..x..x.", "....x..x....x.xx", "x...x...x...x..."], dance: ["x...x...x...x...", "....x.......x...", "..x...x...x...x."], none: ["", "", ""] }, FILL = ["x...x...x.......", "..x...x.x.xxxxxx", "x...x..........."];

  // 譜面 → 音符の並び [{ t, d, n }]（t,d は16分音符の数）
  G.score = function (name) {
    const s = S[name], sc = SC[s.m], out = { bpm: s.bpm, kit: s.kit, once: !!s.once, lead: [], arp: [], bass: [], pad: [], kick: [], snare: [], hat: [], bars: 0, name }; let bar = 0;
    const deg = (d, oct) => s.key + sc[(d - 1) % 7] + 12 * (Math.floor((d - 1) / 7) + oct);
    [...s.form].forEach((f, fi) => {
      const P = s[f], ch = P.ch.split(" "), mel = P.mel.split(" ");
      ch.forEach((c, b) => {
        const T0 = bar * 16, r = parseInt(c), tri = [deg(r, 0), deg(r + 2, 0) + 0, deg(r + 4, 0)]; if (/M/.test(c)) tri[1] = tri[0] + 4;
        const tk = mel[b].match(/#?\d[',]*|-|\./g); if (tk.length !== 8 || mel.length !== ch.length) throw new Error("譜面の長さ " + name + f + (b + 1)); let last = null;
        tk.forEach((k, i) => { if (k === "-") { if (last) last.d += 2; } else if (k === ".") last = null; else { const m = k.match(/(#?)(\d)([',]*)/); last = { t: T0 + i * 2, d: 2, n: deg(+m[2], 1) + (m[1] ? 1 : 0) + 12 * [...m[3]].reduce((a, q) => a + (q === "'" ? 1 : -1), 0) }; out.lead.push(last); } });
        const lo = tri[0] - 24 < 33 ? tri[0] - 12 : tri[0] - 24; for (let i = 0; i < 16; i++) { const k = BS[P.bs][i]; if (k !== ".") out.bass.push({ t: T0 + i, d: P.bs === "walk" ? 3.4 : P.bs === "hit" ? 12 : 1.6, n: lo + (k === "o" ? 12 : k === "f" ? tri[2] - tri[0] : 0) }); }
        if (P.dr === "none") { if (b % 2 === 0) tri.forEach((n, i) => out.arp.push({ t: T0 + i * 0.5, d: 14, n: n + 12 })); } else if (f === "B" || fi === 1) for (let i = 0; i < 16; i++) out.arp.push({ t: T0 + i, d: 0.9, n: tri[[0, 1, 2, 1][i % 4]] + 12 }); else for (const i of [2, 6, 10, 14]) out.arp.push({ t: T0 + i, d: 1.2, n: tri[i % 4 === 2 && i > 8 ? 2 : 1] + 12 });
        out.pad.push({ t: T0, d: 15.6, n: tri }); const D = b === ch.length - 1 && P.dr !== "none" && P.dr !== "soft" ? FILL : DR[P.dr]; [out.kick, out.snare, out.hat].forEach((l, k) => { for (let i = 0; i < 16; i++) if (D[k][i] === "x") l.push({ t: T0 + i }); }); bar++;
      });
    });
    out.bars = bar; return out;
  };
  G.SONGS = Object.keys(S);

  // 音符 → 波形（裏で計算するので、ゲームは止まらない）。くり返す曲は、余韻を頭に重ねて、つなぎ目をなくす
  G.renderSong = async function (name) {
    const q = G.score(name), rate = 32000, s16 = 60 / q.bpm / 4, len = q.bars * 16 * s16, tail = 1.2, C = new OfflineAudioContext(1, Math.ceil((len + tail) * rate), rate), rock = q.kit === "rock";
    const out = C.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.attack.value = 0.004; out.release.value = 0.12; const mst = C.createGain(); mst.gain.value = 0.62; mst.connect(out); out.connect(C.destination);
    const pulse = (d) => { const n = 40, a = new Float32Array(n), b = new Float32Array(n); for (let k = 1; k < n; k++) { a[k] = Math.sin(2 * Math.PI * k * d) / (Math.PI * k); b[k] = (1 - Math.cos(2 * Math.PI * k * d)) / (Math.PI * k); } return C.createPeriodicWave(a, b); };
    // 1つの声：発振器を鳴らし続け、高さと音量だけを譜面どおりに動かす
    const voice = (notes, type, vol, o) => { const v = C.createOscillator(), g = C.createGain(); if (typeof type === "string") v.type = type; else v.setPeriodicWave(type); g.gain.value = 0; v.detune.value = o.det || 0; let end = v; if (o.lp) { const f = C.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; f.Q.value = 0.8; v.connect(f); end = f; } end.connect(g); g.connect(o.to || mst);
      if (o.vib) { const l = C.createOscillator(), k = C.createGain(); l.frequency.value = 5.6; k.gain.value = o.vib; l.connect(k); k.connect(v.detune); l.start(); }
      notes.forEach((n, i) => { const t = n.t * s16, d = Math.min(n.d, notes[i + 1] ? notes[i + 1].t - n.t : 99) * s16, e = t + Math.max(0.03, d * (o.gate || 0.92)), p = o.dec == null ? 0.12 : o.dec; v.frequency.setValueAtTime(hz(n.n), t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setTargetAtTime(vol * (o.sus == null ? 0.6 : o.sus), t + 0.004, p); g.gain.setTargetAtTime(0, e, 0.012); }); v.start(); return g; };
    const echo = C.createDelay(1), eg = C.createGain(), ef = C.createGain(); echo.delayTime.value = s16 * 3; eg.gain.value = rock ? 0.24 : 0.2; ef.gain.value = 0.3; echo.connect(eg); eg.connect(mst); echo.connect(ef); ef.connect(echo); const bus = C.createGain(); bus.connect(mst); bus.connect(echo);
    if (rock) { voice(q.lead, "sawtooth", 0.13, { to: bus, lp: 3400, det: -7, vib: 7 }); voice(q.lead, "sawtooth", 0.13, { to: bus, lp: 3400, det: 8, vib: 7 }); voice(q.lead, pulse(0.5), 0.07, { to: bus }); voice(q.arp, pulse(0.25), 0.07, { lp: 2600, gate: 0.8, sus: 0.3, dec: 0.05 }); for (const k of [0, 1, 2]) voice(q.pad.map(p => ({ t: p.t, d: p.d, n: p.n[k] })), "sawtooth", 0.05, { lp: 900, det: k * 5 - 5, sus: 0.9 }); voice(q.bass, "sawtooth", 0.24, { lp: 520, sus: 0.55, dec: 0.08 }); voice(q.bass, "triangle", 0.2, { sus: 0.8 }); }
    else { voice(q.lead, pulse(0.25), 0.2, { to: bus, vib: 6 }); voice(q.arp, pulse(0.125), 0.1, { gate: 0.75, sus: 0.35, dec: 0.05 }); voice(q.bass, "triangle", 0.34, { sus: 0.95, gate: 0.85 }); }
    // 太鼓：低い音の落ちこみと、雑音
    { const k = C.createOscillator(), g = C.createGain(); g.gain.value = 0; k.connect(g); g.connect(mst); for (const n of q.kick) { const t = n.t * s16; k.frequency.setValueAtTime(rock ? 150 : 180, t); k.frequency.exponentialRampToValueAtTime(44, t + 0.09); g.gain.setValueAtTime(rock ? 0.62 : 0.42, t); g.gain.setTargetAtTime(0, t + 0.02, 0.04); } k.start(); }
    let sd = 7; const nb = C.createBuffer(1, rate, rate), nd = nb.getChannelData(0); for (let i = 0; i < rate; i++) { sd = sd * 16807 % 2147483647; nd[i] = sd / 1073741823.5 - 1; }
    const noise = (l, type, f, vol, dec) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); n.buffer = nb; n.loop = true; b.type = type; b.frequency.value = f; g.gain.value = 0; n.connect(b); b.connect(g); g.connect(mst); l.forEach(x => { const t = x.t * s16; g.gain.setValueAtTime(vol * (x.t % 4 ? 0.7 : 1), t); g.gain.setTargetAtTime(0, t + 0.004, dec); }); n.start(); };
    noise(q.snare, "bandpass", rock ? 1900 : 2600, rock ? 0.6 : 0.42, 0.045); noise(q.hat, "highpass", 7500, rock ? 0.12 : 0.09, 0.016);
    const buf = await C.startRendering(); if (q.once) return buf;
    const L = Math.round(len * rate), a = buf.getChannelData(0), r = new AudioBuffer({ length: L, sampleRate: rate, numberOfChannels: 1 }), b = r.getChannelData(0); b.set(a.subarray(0, L)); for (let i = L; i < a.length; i++) b[i - L] += a[i]; return r;
  };
})(window.GAME = window.GAME || {});
