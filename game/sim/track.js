// game/sim/track.js - コースの形。中心線・高さ・仕掛け・路面と、「いまどこを走っているか」の計算
// 描画には依存しない。高さは道のり s と横ずれ lat だけで決まるので、立体交差（同じ場所に2段の道）でも混ざらない
//   over[i] … 1 なら橋（下をほかの道が通っている区間）
(function (G) {
  const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const wrapPi = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  G.wrapPi = wrapPi; G.smooth01 = smooth;

  function Track3(def) {
    const sc = {}; this.wx = def.wx || ""; this.wet = def.wx === "rain"; this.sun = !G.VENUE_TIME || G.INDOOR[def.venue] || /rain|snow/.test(this.wx) ? 0 : ({ day: 1, dusk: 0.5, night: 0 }[def.tm || G.VENUE_TIME[def.venue]] || 0) * (def.wx === "fog" ? 0.4 : 1); /* moon＝月あかり。月が見えない所でも、ためておいた光で少しはたらく */ this.moon = !G.VENUE_TIME || G.INDOOR[def.venue] || /rain|snow|fog/.test(this.wx) ? 0.35 : { night: 1, dusk: 0.65 }[def.tm || G.VENUE_TIME[def.venue]] || 0.35;      /* sun＝日ざしの強さ */ this.surf = (n) => sc[n] || (sc[n] = G.weatherSurf(n, this.wx));      // 天気を入れた路面の性質
    this.def = def; this.laps = def.laps; this.runoff = def.runoff;
    this.goal = def.drag ? G.DRAG.line + def.drag : 0;      // goal＝直線レースのゴール（道の始まりからの長さ。輪のコースでは0）
    const k0 = def.scale || 1, P = def.pts.map(p => [p[0] * k0, p[1] * k0, p[2], p[3]]), n = P.length, fine = [];
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) {
      const t = k / 40, q = [-1, 0, 1, 2].map(o => P[(i + o + n) % n]);
      fine.push([0, 1, 2, 3].map(j => cr(q[0][j], q[1][j], q[2][j], q[3][j], t)).concat(i + t));
    }
    // 等間隔に並べ直す
    if (def.drag) fine.push([0, 0, 0, 0, 0], [1, 0, 0, 0, 0]); const cum = [0]; for (let i = 0; i < fine.length; i++) { const a = fine[i], b = fine[(i + 1) % fine.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const len = this.len = def.drag ? this.goal + G.DRAG.tail + 34 : cum[fine.length], N = this.N = Math.max(8, Math.round(len)), ds = this.ds = len / N, start = (((def.rev ? cum[(n - 1) * 40] - (def.start || 0) - 2 : def.start || 0)) % len + len) % len;      // start … スタート線を、最初の点からどれだけ先に置くか
    this.x = new Float64Array(N); this.z = new Float64Array(N); this.y = new Float64Array(N); this.half = new Float64Array(N); this.cp = new Float64Array(N);
    if (!def.drag) for (let i = 0, j = 0; i < N; i++) {
      const s = (i * ds + start) % len; if (s < cum[j]) j = 0; while (cum[j + 1] < s) j++;
      const t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), a = fine[j], b = fine[(j + 1) % fine.length], m = (k) => a[k] + (b[k] - a[k]) * t;
      this.x[i] = m(0); this.z[i] = m(1); this.y[i] = m(2); this.half[i] = Math.max(2.4, m(3) / 2); this.cp[i] = a[4] + (t > 0 && b[4] > a[4] ? (b[4] - a[4]) * t : 0);
    }
    if (def.drag) this.straight(def);
    this.tx = new Float64Array(N); this.tz = new Float64Array(N); this.dir = new Float64Array(N); this.curv = new Float64Array(N);
    const I = this.I = (i) => ((i % N) + N) % N;
    for (let i = 0; i < N; i++) { const dx = this.x[I(i + 1)] - this.x[I(i - 1)], dz = this.z[I(i + 1)] - this.z[I(i - 1)], l = Math.hypot(dx, dz) || 1; this.tx[i] = dx / l; this.tz[i] = dz / l; this.dir[i] = Math.atan2(dx, dz); }
    if (def.drag) { this.tx.fill(1); this.tz.fill(0); this.dir.fill(Math.PI / 2); }
    // 曲がり具合（右カーブが正）。前後でならす
    const raw = Array.from({ length: N }, (_, i) => -wrapPi(this.dir[I(i + 2)] - this.dir[I(i - 2)]) / (4 * ds));
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += raw[I(i + k)]; this.curv[i] = s / 9; }
    // 仕掛け：始まりの道のり s0 を求めておく
    // 逆走では、点の番号も後ろから数える
    this.sAt = (at) => { if (def.drag) return at; if (def.rev) at = (n * 2 - 1 - at) % n; let b = 0, md = 1e9; for (let i = 0; i < N; i++) { const d = Math.abs(this.cp[i] - at); if (d < md) { md = d; b = i; } } return b * ds; };
    // 川：通り道をなめらかにして、道と出会う場所を順に求める（逆走でも同じ川を指す）
    if (def.river) { const Q = def.river.pts, m = Q.length, R = this.river = []; for (let i = 0; i < m - 1; i++) for (let k = 0; k < 16; k++) { const t = k / 16, q = [-1, 0, 1, 2].map(o => Q[Math.max(0, Math.min(m - 1, i + o))]); R.push([cr(q[0][0], q[1][0], q[2][0], q[3][0], t) * k0, cr(q[0][1], q[1][1], q[2][1], q[3][1], t) * k0]); } this.riverW = def.river.w * k0; }
    this.riverD = (x, z) => { let md = 1e9; const R = this.river; for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz))); md = Math.min(md, Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t)); } return md; };
    const wet = []; if (def.river) { let on = false, best = 0, bd = 9; for (let i = 0; i < N; i++) { const d = this.riverD(this.x[i], this.z[i]); if (d < 3) { if (!on || d < bd) { best = i; bd = d; } on = true; } else if (on) { wet.push(best * ds); on = false; } } if (def.rev) wet.reverse(); }
    this.features = (def.features || []).map(f => { if (f.river) { const l = f.up + f.span + f.down; return Object.assign({}, f, { s0: (wet[f.river - 1] - l / 2 + len) % len, len: l }); } const l = f.type === "table" ? f.up + f.flat + f.down : f.type === "kicker" ? f.up : f.type === "gap" ? f.up + f.span + f.down : f.len, s = this.sAt(f.at); return Object.assign({}, f, { s0: def.rev ? (s - l + len) % len : s, len: l }); });
    const of = (...t) => this.features.filter(f => t.includes(f.type));
    this.shapes = of("table", "kicker", "bumps", "gap", "mogul"); this.moguls = of("mogul"); this.gaps = of("gap"); this.tilts = of("tilt"); this.surfs = of("surf"); this.now = 0; this.isles = of("isle"); this.pads = of("pad"); this.winds = of("wind"); this.bowls = of("bowl");
    // 水たまり。雨の日に自動で置いた水（rain）は、川のジャンプや元からある水に重なれば置かない
    const own = this.surfs.filter(f => f.to === "puddle" && !f.rain), hits = (f, q) => { for (let d = -8; d < f.len + 4; d += 2) if (this.into(q, f.s0 + d + len) >= 0) return true; return false; };
    this.water = own.concat(this.surfs.filter(f => f.rain && !this.gaps.concat(own).some(q => hits(f, q)))); this.surfs = this.water.concat(this.surfs.filter(f => f.to !== "puddle"));
    for (const f of this.isles) f.c = f.lat || 0;
    for (const f of this.tilts) { let k = 0; for (let d = 0; d < f.len; d += 2) k += this.curv[I(Math.round((f.s0 + d) / ds))]; f.sd = Math.sign(k) || 1; }      // 傾いたカーブ：どちらが内側か
    // 橋：下をほかの道が通る区間（前後に少し広げる）
    this.over = new Uint8Array(N); this.cross = [];
    if (!def.drag) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const ring = Math.min(Math.abs(i - j), N - Math.abs(i - j)); if (ring < 26 || this.y[i] - this.y[j] < 2.2) continue;
      if (Math.hypot(this.x[i] - this.x[j], this.z[i] - this.z[j]) < this.half[i] + this.half[j] + this.runoff * 2) { this.cross.push(i); break; }
    }
    for (const i of this.cross) for (let k = -4; k <= 4; k++) this.over[I(i + k)] = 1;
  }
  const T = Track3.prototype;
  // 直線レースの道：左から右へ、まっすぐな1本。輪ではないので、終わりと始まりはつながっていない（車はゴールの先で止まるので、そこまで行かない）
  T.straight = function (def) { const h = def.hill || [[0, 0]], up = (m) => { if (m <= h[0][0]) return h[0][1]; for (let i = 1; i < h.length; i++) if (m < h[i][0]) return h[i - 1][1] + (h[i][1] - h[i - 1][1]) * smooth((m - h[i - 1][0]) / (h[i][0] - h[i - 1][0])); return h[h.length - 1][1]; }; for (let i = 0; i < this.N; i++) { this.x[i] = i - this.N / 2; this.z[i] = 0; this.y[i] = up(i - G.DRAG.line); this.half[i] = def.width / 2; this.cp[i] = i; } };

  T.lerpAt = function (arr, s) { const q = ((s / this.ds) % this.N + this.N) % this.N, i = Math.floor(q), t = q - i; return arr[i] + (arr[(i + 1) % this.N] - arr[i]) * t; };
  T.into = function (f, s) { let d = (s - f.s0) % this.len; if (d < 0) d += this.len; return d < f.len ? d : -1; };
  // 仕掛けが道の片側だけにあるとき（l0〜l1 は道幅に対する -1〜1）、その中なら1、外なら0
  const band = (f, lat, half) => { if (f.l0 == null) return 1; const a = f.l0 * half, b = f.l1 * half; return smooth(Math.min(lat - a, b - lat) / 0.35 + 0.5); };

  // デコボコの形（0〜1）。x は横位置（-1〜1）。列のまん中が高く、列の間と道のはしは平ら。となりの列とは半分ずれる
  T.mogul = function (f, d, x) {
    const n = f.rows || 3, u = (x + 1) / 2 * n; if (u <= 0 || u >= n) return 0; const r = Math.floor(u), a = Math.sin((u - r) * Math.PI);
    return a * a * 0.5 * (1 - Math.cos((d / f.wave + (r % 2) * 0.5) * Math.PI * 2)) * smooth(Math.min(d, f.len - d) / 2.4);
  };
  T.mogulAt = function (s) { for (const f of this.moguls) if (this.into(f, s) >= 0) return f; return null; };
  // 路面の高さ。lat は右が正
  T.height = function (s, lat) {
    let y = this.lerpAt(this.y, s);
    const half = this.lerpAt(this.half, s), k = this.lerpAt(this.curv, s);
    // カーブの外側は土手（バンク）になる。bowl（すり鉢）ではもっと高い
    const out = -Math.sign(k) * lat / half, b = Math.min(1, Math.abs(k) * 14);
    if (out > 0) { let m = this.def.bank == null ? 0.75 : this.def.bank; for (const f of this.bowls) { const d = this.into(f, s); if (d >= 0) m += (f.k || 1.4) * smooth(Math.min(d, f.len - d) / 5); } y += b * m * Math.min(1.4, out) ** 2; }
    // 傾いたカーブ（オーバル）：内側のはしは低いまま、外側へ向かってまっすぐ高くなる
    for (const f of this.tilts) { const d = this.into(f, s); if (d >= 0) y += f.h * smooth(Math.min(d, f.len - d) / 18) * Math.max(0, Math.min(1.25, -f.sd * lat / half) + 1) / 2; }
    const edge = Math.abs(lat) / (half + this.runoff * 0.5), side = 1 - smooth((edge - 0.86) / 0.2);   // 仕掛けは道のはしで低くなる
    for (const f of this.shapes) {
      const d = this.into(f, s); if (d < 0) continue; const w = f.l0 == null ? side : Math.min(side, band(f, lat, half));
      if (f.type === "table") y += w * f.h * (d < f.up ? (d / f.up) ** 1.35 : d < f.up + f.flat ? 1 : 1 - smooth((d - f.up - f.flat) / f.down));
      // 川：踏み切り台、川の上（板はない。車の計算では gapAt で落ちる）、着地の坂
      else if (f.type === "gap") y += w * f.h * (d < f.up ? (d / f.up) ** 1.35 : d < f.up + f.span ? 1 - 0.3 * (d - f.up) / f.span : 0.7 * (1 - smooth((d - f.up - f.span) / f.down)));
      else if (f.type === "kicker") y += w * f.h * (d / f.up) ** 1.35;
      else if (f.type === "mogul") y += f.h * this.mogul(f, d, lat / half);
      else y += (f.l0 == null ? 1 : w) * f.h * 0.5 * (1 - Math.cos(d / f.wave * Math.PI * 2)) * Math.min(1, d, f.len - d);
    }
    return y;
  };
  // 川の上なら、その仕掛け。道がないので、飛んでいなければ落ちる
  T.gapAt = function (s) { for (const f of this.gaps) { const d = this.into(f, s); if (d > f.up && d < f.up + f.span) return f; } return null; };
  // 傾いたカーブの、横の傾き（0〜）
  T.tiltAt = function (s) { for (const f of this.tilts) { const d = this.into(f, s); if (d >= 0) return f.h * smooth(Math.min(d, f.len - d) / 18) / (2 * this.lerpAt(this.half, s)); } return 0; };
  // t＝レースの時刻。寄せては引く波（tide）は、時刻を渡したときだけ路面を水にする。dry＝水たまりを数えない
  T.surface = function (s, lat, t, dry) {
    const half = this.lerpAt(this.half, s); if (Math.abs(lat) > half) return this.def.edge || "grass";
    for (const f of this.surfs) { const d = this.into(f, s); if (d < 0 || (f.l0 != null && (lat < f.l0 * half || lat > f.l1 * half)) || dry && f.to === "puddle") continue; if (f.tide && (t == null || lat * f.sea < half * this.wash(f, d, t))) continue; return f.to; }
    return this.def.surf;
  };
  // 波の先が、道幅（-1〜1、海の側が 1）のどこまで来ているか。区間の両はしでは浅い
  T.wash = (f, d, t) => 1.05 - 2.15 * tide(f, t) * smooth(Math.min(d, f.len - d) / 7);
  // 波がとどく割合（0＝引ききった 〜 1＝いちばん奥まで）。tide 秒でひとまわり
  const tide = (f, t) => Math.max(0, Math.min(1, 0.3 + 0.8 * Math.sin(t / f.tide * Math.PI * 2))); G.tide = tide;
  // その場所の水（なければ null）
  T.waterAt = function (s, lat, t) { if (!this.water.length || this.surface(s, lat, t) !== "puddle") return null; const half = this.lerpAt(this.half, s); return this.water.find(f => this.into(f, s) >= 0 && (f.l0 == null || lat >= f.l0 * half && lat <= f.l1 * half)) || null; };
  // 分岐の島：道のり s での、島の中心と半幅。島がなければ null。先と後ろはくさび形に細くなる
  T.isleAt = function (s, pad) {
    for (const f of this.isles) { const p = pad || 0; let d = (s - f.s0 + p) % this.len; if (d < 0) d += this.len; d -= p; if (d > f.len + p) continue; const t = Math.min(d, f.len - d); return { f, c: f.c, w: t < 0 ? 0 : f.w * Math.min(1, t / 6.5), d }; }
    return null;
  };
  T.padAt = function (s, lat) { const half = this.lerpAt(this.half, s); for (const f of this.pads) if (this.into(f, s) >= 0 && (f.l0 == null || (lat >= f.l0 * half && lat <= f.l1 * half))) return f; return null; };
  T.windAt = function (s) { for (const f of this.winds) { const d = this.into(f, s); if (d >= 0) return [f.x || 0, f.z || 0, smooth(Math.min(d, f.len - d) / 5)]; } return null; };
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
    const tx = this.lerpAt(this.tx, s), tz = this.lerpAt(this.tz, s), l = Math.hypot(tx, tz) || 1;
    return { x: this.lerpAt(this.x, s) - tz / l * lat, z: this.lerpAt(this.z, s) + tx / l * lat, y: this.height(s, lat), dir: Math.atan2(tx, tz) };
  };
  G.Track3 = Track3;
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
