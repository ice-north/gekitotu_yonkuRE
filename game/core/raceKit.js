// game/core/raceKit.js - RCレースの効果音。細かい破片の音・樹脂や金属の響き・部屋の反響を重ねて、その場で波形を作る（音のファイルなし）
//   3つの味つけ：rc＝本物のRC風  arcade＝ド派手  soft＝ひかえめ。同じ音でも毎回ちがう波形を選び、左右の位置も付ける
(function (G) {
  const STYLE = {
    rc: { road: 1, low: 0.7, metal: 0.8, crunch: 1, room: 0.13, drive: 1.5, len: 1, gain: 1, hit: 2.2, motor: { base: 118, k: 23, saw: 0.5, gear: 0.6, hiss: 0.34, lp: 2.6, g: 0.15 } },
    arcade: { road: 1.1, low: 1.8, metal: 1.4, crunch: 1.3, room: 0.3, drive: 3.2, len: 1.45, gain: 1.15, hit: 2.2, motor: { base: 66, k: 13.5, saw: 1, gear: 0.3, hiss: 0.3, lp: 5, g: 0.17 } },
    soft: { road: 0.7, low: 0.5, metal: 0.4, crunch: 0.7, room: 0.08, drive: 1, len: 0.8, gain: 0.6, hit: 5, motor: { base: 104, k: 20, saw: 0.3, gear: 0.5, hiss: 0.42, lp: 2, g: 0.13 } },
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
    plash: [0.55, 0.36, (x) => { burst(x, 0, 0.9, 500, 5600, 0.045, 0.006); sweep(x, 0.01, 0.4, 0.4, 3000, 1100, 0.8, 0.25); bits(x, 0.04, 0.09, 16, 0.4, 1600, 5600); }, 4], splash: [0.7, 0.42, (x) => { burst(x, 0, 0.9, 400, 5200, 0.07, 0.012); sweep(x, 0.02, 1.1, 0.5, 2600, 900, 0.8, 0.4); bits(x, 0.06, 0.18, 46, 0.45, 1400, 5200); }, 3], thunder: [3.4, 0.75, (x) => { burst(x, 0.5, 0.35, 700, 5000, 0.05); for (let i = 0; i < 9; i++) burst(x, 0.5 + i * 0.22 + rr(0, 0.16), rr(0.5, 1) * (1 - i * 0.08), 28, rr(110, 320), rr(0.16, 0.34), 0.05); }, 2],
    snow: [0.45, 0.34, (x) => { burst(x, 0, 0.9, 160, 1700, 0.07, 0.006); bits(x, 0, 0.22, 40, 0.3, 1200, 4000); }, 3], soft: [0.35, 0.26, (x) => { burst(x, 0, 0.8, 260, 1500, 0.028, 0.002); bits(x, 0.01, 0.2, 8, 0.14, 900, 2600); }, 3],
    taiko: [1, 0.6, (x) => { modes(x, 0, 0.55, [[74, 1, 0.24], [118, 0.6, 0.16], [159, 0.4, 0.11], [205, 0.25, 0.08]]); burst(x, 0, 0.5, 200, 1600, 0.018); }, 2], rim: [0.2, 0.2, (x) => { burst(x, 0, 0.6, 1500, 6500, 0.006); modes(x, 0, 0.2, plastic(6, 1600, 3800, 0.01)); }, 2],
  };
  // 町の仕事：落とし物を拾う音。1つ拾うごとに高くなる
  [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 28].forEach((n, i) => { const f = 660 * Math.pow(2, n / 12); MAKE["pick" + i] = [0.6, 0.34, (x) => { bits(x, 0, 0.5, 4, 0.008, 2400, 6000); modes(x, 0, 0.36, [[f, 1, 0.14], [f * 2, 0.35, 0.09]]); modes(x, 0.07, 0.34, [[f * 1.5, 1, 0.18], [f * 3, 0.25, 0.08]]); }, 1]; });
  // モーターの部品ごとの声。STYLE の motor に掛ける（1＝標準と同じ）
  // base=回り始めの高さ k=速さでの伸び saw=うなり gear=ギア hiss=風切り lp=明るさ am=ざらつき g=大きさ lag=回転の上がり方
  // beat=うなり2つのずれ r=ギアの音の倍率 wave=うなりの波形 punch=踏んだ瞬間の力み turbo=ブーストの笛
  const V0 = { base: 1, k: 1, saw: 1, gear: 1, hiss: 1, lp: 1, am: 1, g: 1, lag: 1, beat: 1.007, r: [2.96, 4.41], wave: "sawtooth", punch: 0, turbo: 0 }, VOICE = {
    m1: { base: 0.62, k: 0.6, saw: 1.35, gear: 0.5, hiss: 0.6, lp: 1.15, g: 1.35, lag: 1.5, beat: 1.012, punch: 1 },
    m5: { base: 0.95, k: 0.78, saw: 0.4, gear: 0.45, hiss: 0.7, lp: 0.75, am: 0.4, g: 1.2, wave: "triangle" },
    m2: { base: 1.15, k: 1.62, saw: 0.8, gear: 1.25, hiss: 1.6, lp: 1.1, g: 0.86, lag: 0.45, beat: 1.004 },
    m8: { base: 1.08, k: 1.3, saw: 0.9, gear: 0.7, hiss: 1.15, lp: 1.2, am: 0.6, g: 0.92, lag: 0.8, beat: 1.005, r: [2.5, 4] },
    m6: { base: 0.92, k: 0.95, gear: 0.8, hiss: 1.3, turbo: 1 },
    m3: { base: 1.7, k: 1.12, saw: 0.62, gear: 0.9, hiss: 0.3, lp: 0.9, am: 0, g: 0.85, lag: 1.3, beat: 1, r: [2, 3], wave: "triangle" },
    rm: { base: 0.7, k: 1.05, saw: 1.15, gear: 1.7, hiss: 0.6, lp: 0.9, am: 1.3, g: 1.05, lag: 0.5, beat: 1.012, r: [3, 5], wave: "square" },      // ゴリゴリと、歯ぎしりのような音
    m7: { base: 0.86, k: 1.28, saw: 0.7, gear: 1.1, hiss: 0.9, lp: 1.2, am: 0.7, g: 0.9, lag: 0.8, beat: 1.003, r: [2, 4], wave: "triangle" },
    m4: { base: 0.8, k: 1.22, saw: 1.4, gear: 1.42, hiss: 1.2, lp: 1.5, am: 2.2, g: 0.46, lag: 1.4, beat: 1.021, r: [3.53, 6.18], punch: 0.6 },
  };
  // 走行音：路面ごと。low=地ひびき lf=その低さ grain=粒（ザラザラ）gf=粒の高さ hiss=こすれ（サー）hf=その高さ
  // tick=継ぎ目（gap メートルごと、tf=高さ）hard=固さhard=固さ（タイヤのブロックやびょうの音が出る）smooth=なめらかさ（ゴムが吸いつく音が出る）sf=びょうの当たる高さ
  const ROAD = {
    dirt: { low: 0.2, lf: 640, grain: 0.34, gf: 1500, hard: 0.35 }, mud: { low: 0.27, lf: 380, grain: 0.42, gf: 620, hiss: 0.08, hf: 1300 }, sand: { low: 0.12, lf: 520, grain: 0.4, gf: 2300, hiss: 0.09, hf: 2300 }, grass: { low: 0.13, lf: 460, grain: 0.26, gf: 1700, hiss: 0.09, hf: 3300 },
    asphalt: { low: 0.17, lf: 760, hiss: 0.09, hf: 1900, hard: 1, smooth: 0.6, sf: 4200 }, concrete: { low: 0.16, lf: 700, hiss: 0.07, hf: 1700, tick: 0.3, gap: 6, tf: 520, hard: 1, smooth: 0.9, sf: 3600 }, stone: { low: 0.2, lf: 620, tick: 0.42, gap: 1.7, tf: 480, hard: 0.9, smooth: 0.3, sf: 3100 }, steel: { low: 0.15, lf: 900, hiss: 0.05, hf: 3000, tick: 0.4, gap: 4, tf: 1250, hard: 1, smooth: 0.9, sf: 5600 },
    wood: { low: 0.17, lf: 420, tick: 0.34, gap: 2.6, tf: 360, hard: 0.7, smooth: 1, sf: 2100 }, carpet: { low: 0.1, lf: 300, hiss: 0.05, hf: 1100, hard: 0.15, sf: 1200 }, tatami: { low: 0.11, lf: 340, hiss: 0.07, hf: 2100, tick: 0.26, gap: 5, tf: 260, hard: 0.35, smooth: 0.6, sf: 1500 },
    snow: { low: 0.13, lf: 420, grain: 0.42, gf: 850 }, deep: { low: 0.17, lf: 330, grain: 0.55, gf: 560 }, ice: { low: 0.05, lf: 800, hiss: 0.13, hf: 4600, hard: 0.7, smooth: 0.5, sf: 5000 }, puddle: { low: 0.2, lf: 500, hiss: 0.2, hf: 2500, grain: 0.24, gf: 1200 },
  }, R0 = { low: 0.15, lf: 600, grain: 0, gf: 1500, hiss: 0, hf: 2500, tick: 0, gap: 3, tf: 500, hard: 0, smooth: 0, sf: 4200 };
  // タイヤごと（掛ける数）。dig=路面を掻く強さ tread=固い道でのブロックのうなり spike=びょう spray=ぬれた道の水しぶき
  // gfx=粒の高さ pat=ブロックの間隔の細かさ stick=ゴムの吸いつき（kf=高さ）sq=すべったときの鳴きの高さ rough=鳴きのざらつき
  const T0 = { low: 1, lf: 1, grain: 1, hiss: 1, tick: 1, tread: 0.35, spike: 0, spray: 1, dig: 1, gfx: 1, pat: 1, stick: 0, kf: 1200, sq: 1, rough: 0 }, TREAD = {
    t1: { low: 1.35, lf: 0.8, grain: 1.45, hiss: 0.6, tread: 1, dig: 1.7, gfx: 0.48, pat: 0.55, sq: 0.7, rough: 0.6 },                          // 大きなブロック：ガッガッ・ゴロゴロ
    t2: { low: 0.55, lf: 0.8, grain: 0.55, hiss: 0.8, tick: 0.55, tread: 0, dig: 0.4, gfx: 0.8, stick: 0.8, kf: 850, sq: 1.35, spray: 1.2 },      // つるつる：スー、すべるとキュー
    t3: { low: 0.8, grain: 0.95, tread: 0.3, spike: 1.25, dig: 1.25, gfx: 1.9, pat: 2.6, sq: 2.3, rough: 1 },                        // びょう：チリチリ・カリカリ
    t5: { low: 0.42, lf: 1.9, grain: 0.5, hiss: 1.1, tick: 0.75, tread: 0.12, dig: 0.65, gfx: 1.4, pat: 1.5, stick: 0.12, kf: 2600, sq: 1.6 },      // 細い：シャー
    t9: { low: 0.5, lf: 1.5, grain: 0.65, hiss: 1.3, tick: 0.6, tread: 0.2, dig: 0.75, gfx: 1.25, pat: 1.7, stick: 0.25, kf: 2000, sq: 1.45 },      // 細身：サー
    t6: { low: 2.1, lf: 0.52, grain: 0.75, hiss: 0.8, tick: 1.25, tread: 0.4, dig: 1, gfx: 0.85, pat: 0.8, sq: 0.6 },                // 幅広：ゴー
    t4: { low: 0.8, lf: 0.55, grain: 0.75, hiss: 0.7, tick: 0.5, tread: 0.04, dig: 0.6, gfx: 0.45, stick: 1.35, kf: 1500, sq: 0.9, rough: 0.25 },    // やわらかい：モソモソ、固い道ではペタッと吸いつく
    rt: { low: 1.35, lf: 0.8, grain: 1.7, hiss: 0.7, tread: 1.2, dig: 1.7, gfx: 0.5, pat: 0.5, sq: 0.7, rough: 0.9, spray: 1.3 },
    t8: { low: 1.6, lf: 0.6, grain: 1.5, hiss: 0.8, tread: 1.35, dig: 2, gfx: 0.42, pat: 0.36, sq: 0.55, rough: 0.8, spray: 1.8 },      // 大きな羽根：バタバタ、ザバザバ
    t7: { low: 0.62, lf: 1.6, grain: 1.2, hiss: 1.5, tread: 0.8, dig: 0.9, gfx: 1.65, pat: 1.9, stick: 0.45, kf: 2300, sq: 1.15, rough: 0.3, spray: 1.7 },    // 細かい溝：ザラララ・ビィー
  };
  G.ROAD_VOICE = ROAD; G.TREAD_VOICE = TREAD; G.RACE_SOUND = Object.keys(STYLE); G.MOTOR_VOICE = VOICE;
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
      name, rate: 1, hit: s.hit, has: (n) => !!MAKE[n],
      play(io, n, v, pan) { bind(io); const C = io.C, l = bank[n] || make(C, n); let k = Math.floor(Math.random() * l.length); if (l.length > 1 && k === last[n]) k = (k + 1) % l.length; last[n] = k; const q = C.createBufferSource(), g = C.createGain(); q.buffer = l[k]; q.playbackRate.value = (0.94 + Math.random() * 0.12) * (this.rate || 1); g.gain.value = v * 1.5; q.connect(g); if (C.createStereoPanner && pan) { const p = C.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(p); p.connect(io.bus); } else g.connect(io.bus); q.start(); },
      // モーター・ギア・路面・すべり・こすれ・近くの相手。鳴り続ける音
      engine(io, q) {
        if (!io) { if (E) E.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05); return; } bind(io); const C = io.C, M = s.motor;
        if (!E) {
          const g = (v) => { const a = C.createGain(); a.gain.value = v; return a; }, bus = g(0); bus.connect(io.bus); const mix = g(0), lp = C.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.8; lp.connect(mix); mix.connect(bus);
          const os = (w, v) => { const o = C.createOscillator(), a = g(v); o.type = w; o.connect(a); a.connect(lp); o.start(); o.vol = a.gain; o.v0 = v; return o; }, nz = (type, f, Q, rate, buf) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), v = g(0); n.buffer = buf || io.nbuf; n.loop = true; n.playbackRate.value = rate || 1; b.type = type; b.frequency.value = f; b.Q.value = Q; n.connect(b); b.connect(v); v.connect(bus); n.start(0, Math.random()); return { b, v, n }; };
          const gb = C.createBuffer(1, C.sampleRate * 1.4 | 0, C.sampleRate), gx = gb.getChannelData(0); for (let i = 0; i < 520; i++) { const p = Math.random() * gx.length | 0, a = 0.25 + Math.random() ** 3 * 0.9, l = C.sampleRate * (0.0012 + Math.random() * 0.0035); for (let k = 0; k < l * 5; k++) gx[(p + k) % gx.length] += (Math.random() * 2 - 1) * a * Math.exp(-k / l); }      // 砂や土の粒
          const o = [os("sawtooth", 0.3 * M.saw), os("sawtooth", 0.24 * M.saw), os("triangle", 0.4 * M.gear), os("sine", 0.3 * M.gear)], am = C.createOscillator(), ag = g(0.06); am.frequency.value = 31; am.connect(ag); ag.connect(mix.gain); am.start();      // ギアのざらつき
          const on = C.createOscillator(), og = g(0), ol = C.createBiquadFilter(); on.type = "sawtooth"; ol.type = "lowpass"; ol.frequency.value = 1100; on.connect(ol); ol.connect(og); og.connect(bus); on.start(); const wh = C.createOscillator(), wg = g(0); wh.type = "sine"; wh.connect(wg); wg.connect(bus); wh.start(); const tr = C.createOscillator(), tg = g(0); tr.type = "triangle"; tr.connect(tg); tr.start(); const dg = g(0); tr.connect(dg);
          E = { bus, mix, lp, o, am, air: nz("bandpass", 2400, 1.6), road: nz("lowpass", 700, 0.5, 0.8), grain: nz("bandpass", 1500, 0.8, 1, gb), hiss: nz("bandpass", 2500, 0.7, 0.9), tick: nz("bandpass", 500, 2.2, 0.7), spike: nz("bandpass", 4200, 1.1, 1.6, gb), stick: nz("bandpass", 1200, 1.4, 0.8), od: 0, next: 1, at: 0, skid: nz("bandpass", 1500, 5), scr: nz("bandpass", 2300, 1.2), scr2: nz("bandpass", 5200, 2.5), tr, tg, dg, dig: 0, on, og, wh, wg, ag, rpm: 0, j: 0, id: "", thr: false, pu: 0, w: 0, psh: 0 }; E.tg.connect(E.road.v.gain); E.dg.connect(E.grain.v.gain);
        }
        const t = C.currentTime, S = (p, v, k) => p.setTargetAtTime(v, t, k || 0.045); const V = Object.assign({}, V0, VOICE[q.motor]);
        if (E.id !== (q.motor || "")) { E.id = q.motor || ""; E.o.forEach((o, i) => { S(o.vol, o.v0 * (i < 2 ? V.saw : V.gear)); if (i < 2) o.type = V.wave; }); S(E.ag.gain, 0.06 * V.am); E.w = E.pu = E.psh = 0; }
        E.rpm += ((q.v * (q.ratio || 1) * (q.air ? 1.25 : 1) * (q.boost ? 1.14 : 1) + (q.thr ? 2.5 : 0)) - E.rpm) * 0.22 * V.lag; E.j += (Math.random() - 0.5 - E.j) * 0.3;
        if (V.punch) { if (q.thr && !E.thr) E.pu = V.punch; E.pu *= 0.955; } E.thr = !!q.thr;
        if (V.turbo) { const b = E.w; E.w += ((q.boost ? 1 : 0) - E.w) * (q.boost ? 0.035 : 0.2); if (!q.boost && E.bo && b > 0.25) E.psh = 1; E.bo = !!q.boost; E.psh *= 0.93; }      // 笛が立ち上がり、終わりに「プシュッ」
        S(E.wg.gain, V.turbo ? M.g * 0.27 * E.w : 0, 0.03); if (V.turbo) S(E.wh.frequency, 900 + 2300 * E.w, 0.03);
        const f = (this.rate || 1) * (M.base * V.base + E.rpm * M.k * V.k) * (1 + E.j * 0.012) * (1 - E.pu * 0.12), load = q.thr ? 1 : 0.5; S(E.bus.gain, 1); S(E.o[0].frequency, f); S(E.o[1].frequency, f * V.beat); S(E.o[2].frequency, f * V.r[0]); S(E.o[3].frequency, f * V.r[1]); S(E.am.frequency, 18 + E.rpm * 1.6);
        S(E.lp.frequency, Math.min(9000, 380 + f * M.lp * V.lp * (0.55 + 0.45 * load) + (q.boost ? 900 : 0))); S(E.mix.gain, M.g * V.g * (0.45 + 0.55 * load) * (q.boost ? 1.2 : 1) * (1 + E.pu * 0.35)); S(E.air.b.frequency, E.psh > 0.05 ? 4200 : 1500 + f * 2.4); S(E.air.v.gain, M.hiss * V.hiss * 0.12 * Math.min(1, E.rpm / 14) * load + E.psh * 0.5 * s.gain);
        const hard = /asphalt|wood|concrete|steel|stone|carpet|tatami/.test(q.surf);
        // 走行音：地ひびき・粒・こすれ・継ぎ目・ブロック・びょう・水しぶき。速いほど大きく、浮いている間は消える
        const P = Object.assign({}, R0, ROAD[q.surf]), Y = Object.assign({}, T0, TREAD[q.tyre]), sp = q.air ? 0 : Math.min(1, q.v / 20), sq = Math.sqrt(sp) * sp, rd = s.road, wet = q.wet ? 1 : 0, aq = q.air ? 0 : q.aq || 0, low = rd * 1.05 * P.low * Y.low * sp * (1 - 0.8 * aq);      /* aq＝水に浮いている量：地面の音が消え、水の音だけになる */
        S(E.road.v.gain, low); S(E.road.b.frequency, P.lf * Y.lf * (0.5 + 0.75 * sp)); 
        // 掻く音：出だし・踏み込み・ブースト・ドリフトで、タイヤが車より速く回って土をはね出す。ブロックの間隔で「ザザザッ」と途切れる
        const dig = q.air ? 0 : Math.min(1.3, (q.thr ? Math.max(0.18, 1 - q.v / 14) : 0) + (q.boost ? 0.35 : 0) + (q.v > 2 ? q.slip * 0.7 : 0)) * Y.dig; E.dig += (dig - E.dig) * (dig > E.dig ? 0.35 : 0.1); S(E.tr.frequency, (13 + (q.v + E.dig * 7) * 2.6) * Y.pat); S(E.tg.gain, low * 0.8 * Y.tread * P.hard);
        const gr = rd * (1 - 0.7 * aq) * P.grain * (0.4 * Y.grain * sp + 1.05 * E.dig); S(E.grain.v.gain, gr); S(E.dg.gain, gr * Math.min(0.85, 0.75 * E.dig * (0.4 + Y.tread))); S(E.grain.b.frequency, P.gf * Y.gfx * (0.75 + 0.45 * sp)); S(E.grain.n.playbackRate, 0.55 + 0.55 * sp + 0.25 * E.dig, 0.1); S(E.spike.v.gain, rd * 0.3 * Y.spike * P.hard * sp); S(E.spike.b.frequency, P.sf); S(E.stick.v.gain, rd * 0.13 * Y.stick * (P.smooth || (P.hiss ? 0.25 : 0)) * sq); S(E.stick.b.frequency, Y.kf * (0.8 + 0.4 * sp)); S(E.spike.n.playbackRate, 0.6 + 1.3 * sp, 0.1);
        S(E.hiss.v.gain, rd * (P.hiss * 0.85 * Y.hiss * sq + wet * 0.04 * Y.spray * sq + aq * 0.26 * sq)); S(E.hiss.b.frequency, aq > 0.1 ? 3000 : wet ? 3600 : P.hf);
        E.od += q.v * Math.min(0.1, Math.max(0, t - E.at)); E.at = t; if (P.tick && !q.air && q.v > 2) { if (E.od >= E.next) { E.next = E.od + P.gap * (0.92 + Math.random() * 0.16); const v = E.tick.v.gain, a = rd * 0.55 * P.tick * Y.tick * (0.35 + 0.65 * sp); E.tick.b.frequency.setValueAtTime(P.tf * (0.94 + Math.random() * 0.12), t); v.cancelScheduledValues(t); v.setTargetAtTime(a, t, 0.003); v.setTargetAtTime(0, t + 0.012, 0.016); const d = Math.min(0.07, 0.26 / q.v * 2); v.setTargetAtTime(a * 0.7, t + 0.045 + d, 0.003); v.setTargetAtTime(0, t + 0.057 + d, 0.018); } } else E.next = E.od;      // 前輪と後輪で「タタン」
        S(E.skid.v.gain, q.air ? 0 : q.slip * (hard ? 0.34 : 0.2)); S(E.skid.b.frequency, (hard ? 1750 : 850) * Y.sq * (1 + E.j * (0.16 + Y.rough * 0.5))); S(E.skid.b.Q, hard ? 6 - Y.rough * 4.4 : 1.2);
        const r = q.grind * (0.35 + Math.random() * 0.9); S(E.scr.v.gain, r * 0.34 * s.gain, 0.018); S(E.scr2.v.gain, r * 0.2 * s.metal, 0.012); S(E.scr.b.frequency, 1700 + Math.random() * 1500, 0.03); S(E.og.gain, q.near ? q.near.k * 0.035 : 0, 0.1); if (q.near) S(E.on.frequency, (M.base + q.near.v * M.k) * 0.94);
      },
    };
  };
})(window.GAME);
