// game/core/ghost.js - タイムアタックのゴースト：走りの記録・保存・再生
//   1秒に15回、位置・向き・進んだ道のりを整数にして覚える。前の値との差だけを書くので、1コース3周で数十KB
(function (G) {
  const KEY = "gekitotu_re2_ghosts", HZ = 15, W = 7, SC = [100, 100, 100, 1000, 200, 200, 20];      // x y z yaw pitch roll prog
  let S = null; const load = () => { if (!S) { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (!S || typeof S !== "object" || Array.isArray(S)) S = {}; } return S; };
  const pack = (a) => { const p = Array(W).fill(0); let s = ""; for (let i = 0; i < a.length; i++) { const k = i % W, d = a[i] - p[k]; p[k] = a[i]; s += (i ? "," : "") + (d ? d.toString(36) : ""); } return s; };
  const unpack = (s) => { const p = Array(W).fill(0), q = s.split(","); if (q.length % W || q.length < W * 30) return null; const a = new Array(q.length); for (let i = 0; i < q.length; i++) { const k = i % W, d = q[i] ? parseInt(q[i], 36) : 0; if (!Number.isFinite(d) || Math.abs(p[k] + d) > 1e8) return null; a[i] = p[k] += d; } return a; };
  const G2 = G.ghost = {
    HZ,
    recorder() { const a = []; let y = null; return { data: a, add(c) { y = y == null ? c.yaw : y + G.wrapPi(c.yaw - y); [c.x, c.y, c.z, y, c.pitch, c.roll, c.prog].forEach((v, i) => a.push(Math.round(v * SC[i]))); } }; },
    // t 秒の姿勢。終わったあとは最後の場所
    at(a, t, o) { const n = a.length / W, q = Math.max(0, Math.min(n - 1.0001, t * HZ)), i = Math.floor(q), k = q - i; o = o || {}; ["x", "y", "z", "yaw", "pitch", "roll", "prog"].forEach((m, j) => { const v = a[i * W + j]; o[m] = (v + (a[(i + 1) * W + j] - v) * k) / SC[j]; }); const v = (a[(i + 1) * W + 6] - a[i * W + 6]) / SC[6] * HZ; o.speed = o.u = t * HZ >= n - 1 || t < 0 ? 0 : v; return o; },
    // ゴーストが、その道のりを通った時刻（差の表示に使う）
    when(a, prog) { const p = prog * SC[6]; let lo = 0, hi = a.length / W - 1; if (p <= a[6]) return 0; if (p >= a[hi * W + 6]) return null; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m * W + 6] < p) lo = m; else hi = m; } const u = a[lo * W + 6], v = a[hi * W + 6]; return (lo + (v > u ? (p - u) / (v - u) : 0)) / HZ; },
    get(id) { const g = load()[id]; if (!g || !(g.t > 5 && g.t < 3600) || !(Number.isInteger(g.car) && g.car >= 0 && g.car < 26) || typeof g.d !== "string") return null; const a = unpack(g.d); return a && { t: g.t, car: g.car, color: /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : null, start: g.start, data: a }; },
    put(id, q) { load()[id] = { t: Math.round(q.t * 1000) / 1000, car: q.car, color: q.color || "", start: q.start, d: pack(q.data) }; try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } },
    // まだ記録がないときの相手：コンピューターが同じ条件で走った見本
    sample(tr, laps) { const R = new G.Race3({ track: tr, laps, seed: 5, noItems: true, cars: [{ id: 18, spec: G.specOf(18), name: "見本" }] }), c = R.cars[0], r = G2.recorder(), DT = 1 / 120; let n = 0; while (!c.fin && n < 120 * 400) { const a = R.t < 0 ? { thr: 0, brk: 0, steer: 0 } : G.autoDrive(c, tr, 0.86); a.boost = false; const t0 = R.t; R.step({ 0: a }, DT); R.ev.length = 0; if (t0 >= 0 && n++ % 8 === 0) r.add(c); } r.add(c); return { t: c.fin, car: 18, color: null, data: r.data, sample: true, start: tr.def.start || 0 }; },
    view(scene, id, color) {
      const v = G.makeCarView(scene, id, color), done = new Map(); v.root.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; let m = done.get(o.material); if (!m) { const s = o.material; m = s.clone(); m.onBeforeCompile = s.onBeforeCompile; m.customProgramCacheKey = s.customProgramCacheKey; m.transparent = true; m.opacity = 0.42; m.color = new THREE.Color(0.72, 0.92, 1.15); done.set(s, m); } o.material = m; o.renderOrder = 2; }); const off = v.dispose; v.dispose = () => { off(); done.forEach(m => m.dispose()); }; return v;
    },
  };
})(window.GAME);
