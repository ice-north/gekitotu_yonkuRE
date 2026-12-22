// game/sim/track.js - コースの形。中心線・高さ・仕掛け・路面と、「いまどこを走っているか」の計算
// 描画には依存しない。高さは道のり s と横ずれ lat だけで決まるので、立体交差（同じ場所に2段の道）でも混ざらない
(function (G) {
  const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const wrapPi = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  G.wrapPi = wrapPi; G.smooth01 = smooth;

  function Track3(def) {
    this.def = def; this.laps = def.laps; this.runoff = def.runoff;
    const k0 = def.scale || 1, P = def.pts.map(p => [p[0] * k0, p[1] * k0, p[2], p[3]]), n = P.length, fine = [];
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) {
      const t = k / 40, q = [-1, 0, 1, 2].map(o => P[(i + o + n) % n]);
      fine.push([0, 1, 2, 3].map(j => cr(q[0][j], q[1][j], q[2][j], q[3][j], t)).concat(i + t));
    }
    // 等間隔に並べ直す
    const cum = [0]; for (let i = 0; i < fine.length; i++) { const a = fine[i], b = fine[(i + 1) % fine.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const N = this.N = Math.round(cum[fine.length]), len = this.len = cum[fine.length], ds = this.ds = len / N;
    this.x = new Float64Array(N); this.z = new Float64Array(N); this.y = new Float64Array(N); this.half = new Float64Array(N); this.cp = new Float64Array(N);
    for (let i = 0, j = 0; i < N; i++) {
      const s = i * ds; while (cum[j + 1] < s) j++;
      const t = (s - cum[j]) / (cum[j + 1] - cum[j]), a = fine[j], b = fine[(j + 1) % fine.length], m = (k) => a[k] + (b[k] - a[k]) * t;
      this.x[i] = m(0); this.z[i] = m(1); this.y[i] = m(2); this.half[i] = m(3) / 2; this.cp[i] = a[4] + (t > 0 && b[4] > a[4] ? (b[4] - a[4]) * t : 0);
    }
    this.tx = new Float64Array(N); this.tz = new Float64Array(N); this.dir = new Float64Array(N); this.curv = new Float64Array(N);
    const I = this.I = (i) => ((i % N) + N) % N;
    for (let i = 0; i < N; i++) { const dx = this.x[I(i + 1)] - this.x[I(i - 1)], dz = this.z[I(i + 1)] - this.z[I(i - 1)], l = Math.hypot(dx, dz); this.tx[i] = dx / l; this.tz[i] = dz / l; this.dir[i] = Math.atan2(dx, dz); }
    // 曲がり具合（右カーブが正）。前後でならす
    const raw = Array.from({ length: N }, (_, i) => -wrapPi(this.dir[I(i + 2)] - this.dir[I(i - 2)]) / (4 * ds));
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += raw[I(i + k)]; this.curv[i] = s / 9; }
    // 仕掛け：始まりの道のり s0 を求めておく
    this.sAt = (at) => { let b = 0, md = 1e9; for (let i = 0; i < N; i++) { const d = Math.abs(this.cp[i] - at); if (d < md) { md = d; b = i; } } return b * ds; };
    this.features = (def.features || []).map(f => Object.assign({}, f, { s0: this.sAt(f.at), len: f.type === "table" ? f.up + f.flat + f.down : f.type === "kicker" ? f.up : f.len }));
  }
  const T = Track3.prototype;

  T.lerpAt = function (arr, s) { const q = ((s / this.ds) % this.N + this.N) % this.N, i = Math.floor(q), t = q - i; return arr[i] + (arr[(i + 1) % this.N] - arr[i]) * t; };
  T.into = function (f, s) { let d = (s - f.s0) % this.len; if (d < 0) d += this.len; return d < f.len ? d : -1; };

  // 路面の高さ。lat は右が正
  T.height = function (s, lat) {
    let y = this.lerpAt(this.y, s);
    const half = this.lerpAt(this.half, s), k = this.lerpAt(this.curv, s);
    // カーブの外側は土手（バンク）になる
    const out = -Math.sign(k) * lat / half, b = Math.min(1, Math.abs(k) * 14);
    if (out > 0) y += b * 0.75 * Math.min(1.4, out) ** 2;
    const edge = Math.abs(lat) / (half + this.runoff * 0.5), side = 1 - smooth((edge - 0.86) / 0.2);   // 仕掛けは道のはしで低くなる
    for (const f of this.features) {
      const d = this.into(f, s); if (d < 0) continue;
      if (f.type === "table") y += side * f.h * (d < f.up ? (d / f.up) ** 1.35 : d < f.up + f.flat ? 1 : 1 - smooth((d - f.up - f.flat) / f.down));
      else if (f.type === "kicker") y += side * f.h * (d / f.up) ** 1.35;
      else if (f.type === "bumps") y += f.h * 0.5 * (1 - Math.cos(d / f.wave * Math.PI * 2)) * Math.min(1, d, f.len - d);
    }
    return y;
  };
  T.surface = function (s, lat) {
    if (Math.abs(lat) > this.lerpAt(this.half, s)) return "grass";
    for (const f of this.features) if (f.type === "surf" && this.into(f, s) >= 0) return f.to;
    return this.def.surf;
  };
  // いちばん近い中心線の位置。hint（前回の番号）の近くだけを探す
  T.locate = function (x, z, hint, out) {
    const N = this.N; let b = 0, md = 1e18;
    if (hint == null) { for (let i = 0; i < N; i++) { const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < md) { md = d; b = i; } } }
    else for (let k = -8; k <= 8; k++) { const i = this.I(hint + k), d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < md) { md = d; b = i; } }
    const dx = x - this.x[b], dz = z - this.z[b], al = dx * this.tx[b] + dz * this.tz[b];
    out = out || {};
    out.i = b; out.s = b * this.ds + Math.max(-1, Math.min(1, al)); if (out.s < 0) out.s += this.len;
    const tx = this.lerpAt(this.tx, out.s), tz = this.lerpAt(this.tz, out.s), cx = this.lerpAt(this.x, out.s), cz = this.lerpAt(this.z, out.s);
    out.lat = -(x - cx) * tz + (z - cz) * tx;                       // 進行方向の右が正
    out.tx = tx; out.tz = tz; out.half = this.lerpAt(this.half, out.s);
    return out;
  };
  // 道のり s・横ずれ lat の地点（描画・配置用）
  T.at = function (s, lat) {
    const tx = this.lerpAt(this.tx, s), tz = this.lerpAt(this.tz, s), l = Math.hypot(tx, tz);
    return { x: this.lerpAt(this.x, s) - tz / l * lat, z: this.lerpAt(this.z, s) + tx / l * lat, y: this.height(s, lat), dir: Math.atan2(tx, tz) };
  };
  G.Track3 = Track3;
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
