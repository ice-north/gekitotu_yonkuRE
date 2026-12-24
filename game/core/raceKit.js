// game/core/raceKit.js - RCレースの効果音。細かい破片の音・樹脂や金属の響き・部屋の反響を重ねて、その場で波形を作る（音のファイルなし）
//   3つの味つけ：rc＝本物のRC風  arcade＝ド派手  soft＝ひかえめ。同じ音でも毎回ちがう波形を選び、左右の位置も付ける
(function (G) {
  const STYLE = {
    rc: { low: 0.7, metal: 0.8, crunch: 1, room: 0.13, drive: 1.5, len: 1, gain: 1, hit: 2.2, motor: { base: 118, k: 23, saw: 0.5, gear: 0.6, hiss: 0.34, lp: 2.6, g: 0.15 } },
    arcade: { low: 1.8, metal: 1.4, crunch: 1.3, room: 0.3, drive: 3.2, len: 1.45, gain: 1.15, hit: 2.2, motor: { base: 66, k: 13.5, saw: 1, gear: 0.3, hiss: 0.3, lp: 5, g: 0.17 } },
    soft: { low: 0.5, metal: 0.4, crunch: 0.7, room: 0.08, drive: 1, len: 0.8, gain: 0.6, hit: 5, motor: { base: 104, k: 20, saw: 0.3, gear: 0.5, hiss: 0.42, lp: 2, g: 0.13 } },
  };
  let R = 44100, sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
  // ----- 部品。x＝波形、t＝始まり（秒）、tau＝消えるまでの速さ（秒） -----
  // 雑音のかたまり：lo〜hi Hz
  function burst(x, t, g, lo, hi, tau, at) { let a = 0, b = 0, c = 0; const i0 = t * R | 0, n = Math.min(x.length - i0, tau * 7 * R | 0), kl = 1 - Math.exp(-6.283 * hi / R), kh = 1 - Math.exp(-6.283 * lo / R), A = (at || 0.0008) * R, s = g * Math.sqrt(9000 / Math.max(300, hi - lo)) * 0.8; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; a += (w - a) * kl; b += (a - b) * kl; c += (b - c) * kh; x[i0 + i] += (b - c) * s * Math.min(1, i / A) * Math.exp(-i / (tau * R)); } }
  // 響き：[Hz, 強さ, tau] の集まり
  function modes(x, t, g, list) { const i0 = t * R | 0; for (const [f, a, tau] of list) { if (f > R * 0.45) continue; const n = Math.min(x.length - i0, tau * 7 * R | 0), w = 6.28318 * f / R, p = rnd() * 6.28, d = Math.exp(-1 / (tau * R)); let e = a * g; for (let i = 0; i < n; i++) { x[i0 + i] += Math.sin(p + w * i) * e * Math.min(1, i / 24); e *= d; } } }
  // 破片：ごく短い当たりを、はじめに多く、だんだんまばらに
  function bits(x, t, g, n, dur, lo, hi) { for (let k = 0; k < n; k++) { const u = rnd(), at = t + dur * u * u, f = lo * Math.pow(hi / lo, rnd()), tau = rr(0.0012, 0.005), i0 = at * R | 0, m = Math.min(x.length - i0, tau * 6 * R | 0), w = 6.28318 * f / R, a = g * rr(0.3, 1) * (1 - u * 0.75), q = rr(0.4, 1); for (let i = 0; i < m; i++) x[i0 + i] += (Math.sin(w * i) * q + (rnd() * 2 - 1) * (1 - q)) * a * Math.exp(-i / (tau * R)); } }
  // 高さの動く風切り音
  function sweep(x, t, g, dur, f0, f1, q, pow) { let l = 0, b = 0; const i0 = t * R | 0, n = Math.min(x.length - i0, dur * R | 0); for (let i = 0; i < n; i++) { const u = i / n, f = 2 * Math.sin(3.1416 * Math.min(0.22, f0 * Math.pow(f1 / f0, u) / R)), w = rnd() * 2 - 1, h = w - l - q * b; b += f * h; l += f * b; x[i0 + i] += b * g * q * Math.pow(Math.sin(3.1416 * Math.pow(u, pow || 0.6)), 1.5); } }
  // タイヤの鳴き：ゆれる高い音をいくつも重ねる
  function squeal(x, t, g, dur, f) { const i0 = t * R | 0, n = Math.min(x.length - i0, dur * R | 0); for (const [k, a] of [[1, 1], [1.503, 0.6], [2.27, 0.4], [3.1, 0.25]]) { let p = rnd() * 6, j = 0; for (let i = 0; i < n; i++) { const u = i / n; j += ((rnd() * 2 - 1) - j) * 0.02; p += 6.28318 * f * k * (1 + j * 0.9 + 0.05 * Math.sin(u * 40) - u * 0.12) / R; x[i0 + i] += Math.sin(p) * a * g * Math.min(1, u * 12) * Math.pow(1 - u, 0.8) * (0.55 + 0.45 * Math.abs(j) * 6); } } }
  const plastic = (n, lo, hi, tau) => Array.from({ length: n }, () => [lo * Math.pow(hi / lo, rnd()), rr(0.4, 1) / Math.sqrt(n), tau * rr(0.6, 1.5)]), metal = (f, n, tau) => [1, 1.483, 1.932, 2.546, 2.988, 3.61, 4.53, 5.87, 7.31].slice(0, n).map((k, i) => [f * k * rr(0.98, 1.02), rr(0.5, 1) / (1 + i * 0.28), tau * rr(0.7, 1.2) / (1 + i * 0.22)]), pipe = (f, tau) => [1, 2.757, 5.404, 8.933].map((k, i) => [f * k * rr(0.99, 1.01), [0.5, 1, 0.7, 0.4][i], tau / (1 + i * 0.5)]);
  function room(x, g) { if (!g) return; const o = new Float32Array(x.length); for (const [ms, fb] of [[13.7, 0.62], [17.9, 0.58], [23.3, 0.54], [29.1, 0.5]]) { const d = ms / 1000 * R | 0, y = new Float32Array(x.length); let l = 0; for (let i = 0; i < x.length; i++) { const p = i >= d ? y[i - d] : 0; l += (p - l) * 0.45; y[i] = x[i] + l * fb; if (i >= d) o[i] += y[i - d]; } } for (let i = 0; i < x.length; i++) x[i] += o[i] * g * 0.4; }
  // ----- 音の作り方：[長さ（秒）, 仕上がりの大きさ, 作る手順, 種類の数]。s＝味つけ -----
  const MAKE = {
    bump: [0.42, 0.42, (x, s) => { burst(x, 0, 0.6, 500, 5200, 0.03); burst(x, 0.002, 0.5 * s.low, 55, 210, 0.045); modes(x, 0, 0.22, plastic(9, 520, 3100, 0.018)); bits(x, 0, 0.5 * s.crunch, 26, 0.2, 1100, 5200); bits(x, 0.06, 0.25 * s.crunch, 10, 0.2, 700, 2600); }, 5],
    wall: [0.6, 0.42, (x, s) => { burst(x, 0, 0.5, 700, 6000, 0.028); burst(x, 0, 0.5 * s.low, 60, 190, 0.05); modes(x, 0, 0.3 * s.metal, pipe(rr(330, 420), 0.13)); bits(x, 0, 0.45 * s.crunch, 24, 0.24, 1500, 6000); }, 4],
    strike: [0.95, 0.72, (x, s) => { burst(x, 0, 1, 250, 7500, 0.055); burst(x, 0, 1.2 * s.low, 42, 170, 0.12); modes(x, 0, 0.3, plastic(12, 380, 2600, 0.03)); modes(x, 0.004, 0.16 * s.metal, metal(rr(700, 900), 7, 0.16)); bits(x, 0, 0.75 * s.crunch, 70, 0.55, 900, 5200); burst(x, 0.05, 0.35, 900, 4200, 0.09); }, 4],
    parry: [1.15, 0.66, (x, s) => { burst(x, 0, 0.8, 1800, 11000, 0.022); burst(x, 0, 0.6 * s.low, 60, 220, 0.06); modes(x, 0, 0.3 * s.metal + 0.08, metal(rr(1050, 1250), 9, 0.34)); modes(x, 0.012, 0.18 * s.metal, metal(rr(1650, 1900), 8, 0.24)); bits(x, 0.02, 0.4, 70, 0.7, 4200, 11000); }, 3],
    boom: [2.1, 0.95, (x, s) => { burst(x, 0, 1.1, 180, 7000, 0.09); burst(x, 0, 1.7 * s.low + 0.4, 32, 150, 0.36, 0.004); burst(x, 0.03, 0.9, 90, 900, 0.3, 0.02); bits(x, 0.02, 0.9 * s.crunch, 150, 1.3, 700, 6500); modes(x, 0.05, 0.12 * s.metal, metal(rr(520, 680), 8, 0.3)); for (const a of [0.34, 0.52, 0.78]) { burst(x, a + rr(0, 0.08), 0.16, 1400, 6000, 0.02); modes(x, a, 0.06 * s.metal, metal(rr(1200, 2200), 5, 0.08)); } }, 3],
    land: [0.5, 0.36, (x, s) => { burst(x, 0, 0.75, 180, 2400, 0.05, 0.006); burst(x, 0, 0.7 * s.low, 40, 140, 0.075, 0.005); burst(x, 0.045, 0.35, 1600, 6000, 0.06, 0.02); bits(x, 0.02, 0.3 * s.crunch, 18, 0.25, 1500, 5200); }, 4],
    brake: [0.42, 0.24, (x) => { squeal(x, 0, 0.16, 0.36, rr(980, 1180)); burst(x, 0, 0.6, 900, 4200, 0.13, 0.03); }, 4], spin: [0.95, 0.36, (x) => { squeal(x, 0, 0.2, 0.85, rr(820, 940)); burst(x, 0, 0.6, 700, 3600, 0.3, 0.05); }, 2],
    tackle: [0.4, 0.34, (x) => { sweep(x, 0, 1.6, 0.34, 420, 3200, 0.5); bits(x, 0.16, 0.18, 8, 0.1, 1800, 5000); }, 3], jump: [0.45, 0.2, (x) => sweep(x, 0, 1.2, 0.42, 500, 1700, 0.7), 3], pad: [0.85, 0.42, (x, s) => { sweep(x, 0, 1.7, 0.75, 350, 5200, 0.4, 0.5); burst(x, 0.02, 0.4 * s.low, 45, 180, 0.2, 0.03); squeal(x, 0, 0.025, 0.7, 620); }, 2],
    use: [0.4, 0.34, (x) => { bits(x, 0, 0.7, 5, 0.02, 1800, 4200); sweep(x, 0.02, 1.5, 0.32, 3800, 1200, 0.5, 0.4); }, 3], charge: [0.3, 0.2, (x) => { bits(x, 0, 0.4, 34, 0.2, 3000, 9000); modes(x, 0, 0.1, [[1760, 1, 0.05], [2640, 0.6, 0.05]]); }, 3], noise: [1, 0.4, (x) => { for (let i = 0; i < 26; i++) burst(x, i * 0.026 + rr(0, 0.012), rr(0.2, 0.8), rr(300, 2500), rr(3500, 9000), rr(0.004, 0.02)); sweep(x, 0, 1, 0.8, 4200, 500, 0.25, 0.4); }, 2],
    cash: [1.1, 0.36, (x) => { for (const a of [0, 0.03, 0.07, 0.1]) bits(x, a, 0.7, 5, 0.007, 2200, 6000); modes(x, 0.13, 0.75, [[2093, 1, 0.34], [2637, 0.7, 0.3], [4186, 0.3, 0.16]]); modes(x, 0.24, 0.7, [[2637, 0.8, 0.34], [3136, 0.6, 0.28], [5274, 0.2, 0.12]]); for (const a of [0.34, 0.4, 0.47, 0.52]) bits(x, a, 0.35, 3, 0.006, 3000, 7000); }, 1],
    item: [0.7, 0.34, (x) => { for (const a of [0, 0.045, 0.085]) bits(x, a, 0.8, 4, 0.008, 1600, 4800); modes(x, 0.12, 0.3, [[1318, 1, 0.13], [2637, 0.4, 0.09], [3955, 0.2, 0.05]]); modes(x, 0.2, 0.34, [[1976, 1, 0.16], [3951, 0.35, 0.1]]); }, 1], lap: [0.9, 0.34, (x) => { modes(x, 0, 0.4, [[1568, 1, 0.09], [3136, 0.35, 0.06], [4704, 0.15, 0.04]]); modes(x, 0.13, 0.46, [[2093, 1, 0.24], [4186, 0.35, 0.14], [6279, 0.12, 0.08]]); }, 1],
    respawn: [0.7, 0.3, (x) => { sweep(x, 0, 1.1, 0.5, 500, 2600, 0.45); bits(x, 0.42, 0.5, 5, 0.02, 1500, 3800); }, 1], down: [1, 0.36, (x) => { burst(x, 0, 0.9, 900, 9000, 0.008); sweep(x, 0.01, 1.5, 0.9, 5200, 1700, 0.5, 0.3); }, 2],
    smash: [0.7, 0.46, (x, s) => { burst(x, 0, 0.8, 350, 4200, 0.035); modes(x, 0, 0.2, plastic(8, 380, 1900, 0.02)); bits(x, 0, 0.8 * s.crunch, 55, 0.42, 600, 3600); }, 4], glass: [0.85, 0.36, (x) => { burst(x, 0, 0.7, 3000, 12000, 0.012); modes(x, 0, 0.16, plastic(10, 2900, 8800, 0.07)); bits(x, 0.01, 0.55, 60, 0.6, 3200, 10500); }, 3],
    can: [0.6, 0.36, (x) => { for (const [a, g] of [[0, 1], [0.13, 0.45], [0.23, 0.25]]) { burst(x, a, 0.5 * g, 1200, 7000, 0.012); modes(x, a, 0.2 * g, metal(rr(1150, 1500), 8, 0.045)); } bits(x, 0, 0.3, 14, 0.2, 2500, 7000); }, 3], paper: [0.45, 0.34, (x) => { burst(x, 0, 0.7, 260, 2400, 0.04, 0.003); bits(x, 0, 0.35, 45, 0.3, 700, 3200); }, 3],
    wood: [0.55, 0.36, (x) => { for (const [a, g] of [[0, 1], [rr(0.07, 0.1), 0.6], [rr(0.16, 0.2), 0.35]]) { burst(x, a, 0.55 * g, 700, 4200, 0.012); modes(x, a, 0.13 * g, plastic(7, 850, 3000, 0.012)); } bits(x, 0, 0.4, 16, 0.25, 1200, 4200); }, 4], pop: [0.4, 0.44, (x) => { burst(x, 0, 1.3, 500, 11000, 0.009, 0.0003); burst(x, 0.004, 0.4, 200, 1500, 0.03); }, 2],
    splash: [0.7, 0.42, (x) => { burst(x, 0, 0.9, 400, 5200, 0.07, 0.012); sweep(x, 0.02, 1.1, 0.5, 2600, 900, 0.8, 0.4); bits(x, 0.06, 0.18, 46, 0.45, 1400, 5200); }, 3], thunder: [3.4, 0.75, (x) => { burst(x, 0.5, 0.35, 700, 5000, 0.05); for (let i = 0; i < 9; i++) burst(x, 0.5 + i * 0.22 + rr(0, 0.16), rr(0.5, 1) * (1 - i * 0.08), 28, rr(110, 320), rr(0.16, 0.34), 0.05); }, 2],
    snow: [0.45, 0.34, (x) => { burst(x, 0, 0.9, 160, 1700, 0.07, 0.006); bits(x, 0, 0.22, 40, 0.3, 1200, 4000); }, 3], soft: [0.35, 0.26, (x) => { burst(x, 0, 0.8, 260, 1500, 0.028, 0.002); bits(x, 0.01, 0.2, 8, 0.14, 900, 2600); }, 3],
    taiko: [1, 0.6, (x) => { modes(x, 0, 0.55, [[74, 1, 0.24], [118, 0.6, 0.16], [159, 0.4, 0.11], [205, 0.25, 0.08]]); burst(x, 0, 0.5, 200, 1600, 0.018); }, 2], rim: [0.2, 0.2, (x) => { burst(x, 0, 0.6, 1500, 6500, 0.006); modes(x, 0, 0.2, plastic(6, 1600, 3800, 0.01)); }, 2],
  };
  // モーターの部品ごとの声。STYLE の motor に掛ける（1＝標準と同じ）
  // base=回り始めの高さ k=速さでの伸び saw=うなり gear=ギア hiss=風切り lp=明るさ am=ざらつき g=大きさ lag=回転の上がり方
  // beat=うなり2つのずれ r=ギアの音の倍率 wave=うなりの波形 punch=踏んだ瞬間の力み turbo=ブーストの笛
  const V0 = { base: 1, k: 1, saw: 1, gear: 1, hiss: 1, lp: 1, am: 1, g: 1, lag: 1, beat: 1.007, r: [2.96, 4.41], wave: "sawtooth", punch: 0, turbo: 0 }, VOICE = {
    m1: { base: 0.62, k: 0.6, saw: 1.35, gear: 0.5, hiss: 0.6, lp: 1.15, g: 1.35, lag: 1.5, beat: 1.012, punch: 1 },
    m5: { base: 0.95, k: 0.78, saw: 0.4, gear: 0.45, hiss: 0.7, lp: 0.75, am: 0.4, g: 1.2, wave: "triangle" },
    m2: { base: 1.15, k: 1.62, saw: 0.8, gear: 1.25, hiss: 1.6, lp: 1.1, g: 0.86, lag: 0.45, beat: 1.004 },
    m6: { base: 0.92, k: 0.95, gear: 0.8, hiss: 1.3, turbo: 1 },
    m3: { base: 1.7, k: 1.12, saw: 0.62, gear: 0.9, hiss: 0.3, lp: 0.9, am: 0, g: 0.85, lag: 1.3, beat: 1, r: [2, 3], wave: "triangle" },
    m4: { base: 0.8, k: 1.22, saw: 1.4, gear: 1.42, hiss: 1.2, lp: 1.5, am: 2.2, g: 0.46, lag: 1.4, beat: 1.021, r: [3.53, 6.18], punch: 0.6 },
  };
  G.RACE_SOUND = Object.keys(STYLE); G.MOTOR_VOICE = VOICE;
  // sound.js の S.kit に入れる。io()＝{ C, bus, nbuf }（まだ鳴らせないときは null）
  G.makeRaceKit = function (name) {
    const s = STYLE[name] || STYLE.rc, bank = {}, last = {}; let ctx = null, E = null;
    function make(C, n) {
      const [dur, peak, fn, kinds] = MAKE[n], L = dur * (0.6 + 0.4 * s.len) + s.room * 0.5; R = C.sampleRate; bank[n] = [];
      for (let k = 0; k < kinds; k++) { sd = 1 + k * 7919 + n.split("").reduce((a, c) => a * 31 + c.charCodeAt(0) & 0xffffff, 7); const b = C.createBuffer(1, Math.ceil(L * R), R), x = b.getChannelData(0); fn(x, s); room(x, s.room); let p = 0; for (let i = 0; i < x.length; i++) { x[i] = Math.tanh(x[i] * s.drive); p = Math.max(p, Math.abs(x[i])); } const m = x.length, f = 0.03 * R | 0, g = peak * s.gain / (p || 1); for (let i = 0; i < m; i++) x[i] *= g * Math.min(1, (m - i) / f); bank[n].push(b); }
      return bank[n];
    }
    // 起動してから、少しずつ作っておく（最初の1回で引っかからないように）
    const warm = (C) => { const l = Object.keys(MAKE); const go = () => { const n = l.shift(); if (!n || C !== ctx || C.state === "closed") return; if (!bank[n]) make(C, n); setTimeout(go, 12); }; go(); };
    const bind = (io) => { if (ctx !== io.C) { ctx = io.C; for (const n in bank) delete bank[n]; E = null; warm(ctx); } };
    return {
      name, hit: s.hit, has: (n) => !!MAKE[n],
      play(io, n, v, pan) { bind(io); const C = io.C, l = bank[n] || make(C, n); let k = Math.floor(Math.random() * l.length); if (l.length > 1 && k === last[n]) k = (k + 1) % l.length; last[n] = k; const q = C.createBufferSource(), g = C.createGain(); q.buffer = l[k]; q.playbackRate.value = 0.94 + Math.random() * 0.12; g.gain.value = v * 1.5; q.connect(g); if (C.createStereoPanner && pan) { const p = C.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(p); p.connect(io.bus); } else g.connect(io.bus); q.start(); },
      // モーター・ギア・路面・すべり・こすれ・近くの相手。鳴り続ける音
      engine(io, q) {
        if (!io) { if (E) E.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05); return; } bind(io); const C = io.C, M = s.motor;
        if (!E) {
          const g = (v) => { const a = C.createGain(); a.gain.value = v; return a; }, bus = g(0); bus.connect(io.bus); const mix = g(0), lp = C.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.8; lp.connect(mix); mix.connect(bus);
          const os = (w, v) => { const o = C.createOscillator(), a = g(v); o.type = w; o.connect(a); a.connect(lp); o.start(); o.vol = a.gain; o.v0 = v; return o; }, nz = (type, f, Q, rate) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), v = g(0); n.buffer = io.nbuf; n.loop = true; n.playbackRate.value = rate || 1; b.type = type; b.frequency.value = f; b.Q.value = Q; n.connect(b); b.connect(v); v.connect(bus); n.start(0, Math.random()); return { b, v }; };
          const o = [os("sawtooth", 0.3 * M.saw), os("sawtooth", 0.24 * M.saw), os("triangle", 0.4 * M.gear), os("sine", 0.3 * M.gear)], am = C.createOscillator(), ag = g(0.06); am.frequency.value = 31; am.connect(ag); ag.connect(mix.gain); am.start();      // ギアのざらつき
          const on = C.createOscillator(), og = g(0), ol = C.createBiquadFilter(); on.type = "sawtooth"; ol.type = "lowpass"; ol.frequency.value = 1100; on.connect(ol); ol.connect(og); og.connect(bus); on.start(); const wh = C.createOscillator(), wg = g(0); wh.type = "sine"; wh.connect(wg); wg.connect(bus); wh.start();
          E = { bus, mix, lp, o, am, air: nz("bandpass", 2400, 1.6), road: nz("lowpass", 700, 0.5, 0.8), skid: nz("bandpass", 1500, 5), scr: nz("bandpass", 2300, 1.2), scr2: nz("bandpass", 5200, 2.5), on, og, wh, wg, ag, rpm: 0, j: 0, id: "", thr: false, pu: 0, w: 0, psh: 0 };
        }
        const t = C.currentTime, S = (p, v, k) => p.setTargetAtTime(v, t, k || 0.045); const V = Object.assign({}, V0, VOICE[q.motor]);
        if (E.id !== (q.motor || "")) { E.id = q.motor || ""; E.o.forEach((o, i) => { S(o.vol, o.v0 * (i < 2 ? V.saw : V.gear)); if (i < 2) o.type = V.wave; }); S(E.ag.gain, 0.06 * V.am); E.w = E.pu = E.psh = 0; }
        E.rpm += ((q.v * (q.air ? 1.25 : 1) * (q.boost ? 1.14 : 1) + (q.thr ? 2.5 : 0)) - E.rpm) * 0.22 * V.lag; E.j += (Math.random() - 0.5 - E.j) * 0.3;
        if (V.punch) { if (q.thr && !E.thr) E.pu = V.punch; E.pu *= 0.955; } E.thr = !!q.thr;
        if (V.turbo) { const b = E.w; E.w += ((q.boost ? 1 : 0) - E.w) * (q.boost ? 0.035 : 0.2); if (!q.boost && E.bo && b > 0.25) E.psh = 1; E.bo = !!q.boost; E.psh *= 0.93; }      // 笛が立ち上がり、終わりに「プシュッ」
        S(E.wg.gain, V.turbo ? M.g * 0.27 * E.w : 0, 0.03); if (V.turbo) S(E.wh.frequency, 900 + 2300 * E.w, 0.03);
        const f = (M.base * V.base + E.rpm * M.k * V.k) * (1 + E.j * 0.012) * (1 - E.pu * 0.12), load = q.thr ? 1 : 0.5; S(E.bus.gain, 1); S(E.o[0].frequency, f); S(E.o[1].frequency, f * V.beat); S(E.o[2].frequency, f * V.r[0]); S(E.o[3].frequency, f * V.r[1]); S(E.am.frequency, 18 + E.rpm * 1.6);
        S(E.lp.frequency, Math.min(9000, 380 + f * M.lp * V.lp * (0.55 + 0.45 * load) + (q.boost ? 900 : 0))); S(E.mix.gain, M.g * V.g * (0.45 + 0.55 * load) * (q.boost ? 1.2 : 1) * (1 + E.pu * 0.35)); S(E.air.b.frequency, E.psh > 0.05 ? 4200 : 1500 + f * 2.4); S(E.air.v.gain, M.hiss * V.hiss * 0.12 * Math.min(1, E.rpm / 14) * load + E.psh * 0.5 * s.gain);
        const hard = /asphalt|wood|concrete|steel|stone|carpet|tatami/.test(q.surf), rough = { grass: 1.3, sand: 1.3, mud: 1.5, deep: 1.1, snow: 0.8, dirt: 1.05, stone: 1.15, steel: 0.8, wood: 0.7, carpet: 0.4, tatami: 0.45, ice: 0.3, puddle: 2 }[q.surf] || 0.7;
        S(E.road.v.gain, q.air ? 0 : Math.min(1, q.v / 20) * 0.2 * rough); S(E.road.b.frequency, 300 + q.v * 55); S(E.skid.v.gain, q.air ? 0 : q.slip * (hard ? 0.34 : 0.2)); S(E.skid.b.frequency, (hard ? 1750 : 850) * (1 + E.j * 0.16)); S(E.skid.b.Q, hard ? 6 : 1.2);
        const r = q.grind * (0.35 + Math.random() * 0.9); S(E.scr.v.gain, r * 0.34 * s.gain, 0.018); S(E.scr2.v.gain, r * 0.2 * s.metal, 0.012); S(E.scr.b.frequency, 1700 + Math.random() * 1500, 0.03); S(E.og.gain, q.near ? q.near.k * 0.035 : 0, 0.1); if (q.near) S(E.on.frequency, (M.base + q.near.v * M.k) * 0.94);
      },
    };
  };
})(window.GAME);
