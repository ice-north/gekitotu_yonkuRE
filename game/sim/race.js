// game/sim/race.js - レースの進行：順位・周回・体当たり・撃破と復帰・アイテム
// 描画に依存しない。乱数も種つきなので、同じ操作なら同じレースになる。起きたことは ev に積み、画面側が読んで演出する
(function (G) {
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  G.ITEMS3 = {
    screws: { jp: "ばらまきネジ", d: "後ろに置く。踏むとパンク", c: "#b9c0cc" }, band: { jp: "輪ゴム弾", d: "前へ飛ばす。当たるとスピン", c: "#f0a04a" },
    shield: { jp: "段ボールの盾", d: "次の攻撃を1回防ぐ", c: "#c99a5b" }, cell: { jp: "予備バッテリー", d: "充電＋すぐブースト", c: "#4fd3ff" },
    noise: { jp: "混信ノイズ", d: "近くの相手のハンドルを乱す", c: "#c07bff" }, tape: { jp: "応急テープ", d: "ボディを直す", c: "#7be07b" },
  };
  const KEYS = Object.keys(G.ITEMS3), START = 3.4;

  // opts: { course, laps, seed, cars: [{ id（マシン番号）, spec, color, name, ai? { type, skill } }] }
  function Race3(o) {
    this.tr = o.track || new G.Track3(o.course); this.laps = o.laps || this.tr.laps; this.t = -START; this.tick = 0; this.ev = []; this.over = false; this.done = 0;
    let sd = (o.seed || 1) % 2147483647 || 1; this.rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const tr = this.tr; G.racingLine(tr);
    this.cars = o.cars.map((d, i) => {
      const c = G.newCar(d.spec); Object.assign(c, { id: i, model: d.id, color: d.color, name: d.name, human: !d.ai, item: null, kos: 0, outs: 0, rank: i, fin: 0, best: 0, lapT: 0, laps: [], stuck: 0, hitBy: -1, hitAt: -9, ctl: { steer: 0, thr: 0, brk: 0 } });
      if (d.ai) c.ai = Object.assign({ off: 0, hold: 0, mood: 1 }, d.ai);
      const s = -3 - i * 2.1; G.placeCar(c, tr, (s + tr.len) % tr.len, i % 2 ? 1.9 : -1.9); c.prog = s; c.battery = 35; return c;
    });
    this.order = this.cars.slice(); this.traps = []; this.shots = []; this.pair = {};
    this.crates = []; for (const r of tr.def.crates || []) { const s = tr.sAt(r.at), h = tr.lerpAt(tr.half, s); for (let i = 0; i < r.n; i++) { const lat = r.n > 1 ? (i / (r.n - 1) * 2 - 1) * (h - 1.5) : 0, p = tr.at(s, lat); this.crates.push({ s, lat, x: p.x, y: p.y, z: p.z, t: 0 }); } }
  }
  const P = Race3.prototype;
  const send = (R, ...a) => R.ev.push(a);

  // inputs[i]：人間の操作 { steer, thr, brk, boost, tackle, item }（tackle と item は押した瞬間だけ true）
  P.step = function (inputs, dt) {
    const tr = this.tr; this.t += dt; this.tick++;
    const go = this.t >= 0; if (go && this.t - dt < 0) { send(this, "go"); for (const c of this.cars) { const early = c.ai ? this.rnd() < 0.3 : c.thrAt > -0.5 && c.thrAt < -0.02; if (early) { c.free = 0.75; send(this, "launch", c.id); } } }
    if (this.tick % 30 === 1) this.rubber();
    for (const c of this.cars) {
      if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) this.respawn(c); continue; }
      if (c.ai && this.tick % 4 === c.id % 4) c.ctl = Object.assign(G.aiThink(c, this), {}); else if (c.ai) c.ctl.tackle = c.ctl.item = false;
      let q = c.ai ? c.ctl : inputs[c.id] || c.ctl; if (!c.ai) c.ctl = q;
      if (!go) { if (q.thr > 0.5 && !(c.thrP > 0.5)) c.thrAt = this.t; c.thrP = q.thr; if (q.thr < 0.5) c.thrAt = null; c.ev.length = 0; c.speed = 0; continue; }
      if (c.fin) q = Object.assign({}, G.autoDrive(c, tr, 0.8), { boost: false });
      else { if (q.tackle && G.tackle(c, q.tackSteer != null ? q.tackSteer : q.steer)) send(this, "tackle", c.id, c.tackDir); if (q.item && c.item && c.spinT <= 0) this.useItem(c); }
      const lap0 = Math.floor(c.prog / tr.len);
      G.stepCar3(c, q, tr, dt);
      for (const e of c.ev) {
        if (e[0] === "wall") { const by = this.cars[c.hitBy], pushed = by && this.t - c.hitAt < 1; if (pushed && e[1] > 3.4) { this.damage(c, Math.min(22, e[1] * 1.7), by, "slam"); c.hitAt = -9; } else if (e[1] > 8.5) this.damage(c, (e[1] - 8.5) * 1.4, null, "crash"); }
        send(this, "car", c.id, e);
      }
      c.ev.length = 0;
      if (!c.fin) { c.lapT += dt; const lap = Math.floor(c.prog / tr.len); if (lap > lap0 && lap > c.laps.length) { c.laps.push(c.lapT); c.best = c.best ? Math.min(c.best, c.lapT) : c.lapT; send(this, "lap", c.id, lap, c.lapT); c.lapT = 0; if (lap >= this.laps) { c.fin = this.t; c.place = this.done++; send(this, "finish", c.id, c.place); } } }
      c.stuck = (c.speed < 0.9 || (c.ai && c.speed < 5 && Math.abs(G.wrapPi(c.yaw - Math.atan2(c.loc.tx, c.loc.tz))) > 1.9)) && !c.fin ? c.stuck + dt : 0; if (c.stuck > 2.6 && c.dead <= 0) { c.stuck = 0; this.respawn(c, true); }
    }
    if (!go) return;
    this.contacts(dt); this.drafts(dt); this.things(dt);
    this.order = this.cars.slice().sort((a, b) => (a.fin && b.fin ? a.place - b.place : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog)); this.order.forEach((c, i) => { c.rank = i; });
    if (this.cars.every(c => c.fin) || (this.endAt && this.t > this.endAt)) this.over = true;
    if (!this.endAt && this.done && this.cars.every(c => !c.human || c.fin)) this.endAt = this.t + 25;
  };
  // 差のつき方をほんの少しだけならす（最高速で±2.5%まで）
  P.rubber = function () { const h = this.cars.filter(c => c.human && !c.fin), ref = h.length ? h.reduce((s, c) => s + c.prog, 0) / h.length : this.order[2] ? this.order[2].prog : 0; for (const c of this.cars) c.rubber = c.ai ? cl(1 + (ref - c.prog) * 0.0006, 0.975, 1.025) : 1; };
  P.respawn = function (c, stuck) {
    const s = c.loc.s, p = c.prog, b = c.battery; G.placeCar(c, this.tr, s, cl(this.tr.lerpAt(G.racingLine(this.tr).lat, s), -2.5, 2.5)); c.prog = p; c.battery = Math.max(b, 25); c.vx = Math.sin(c.yaw) * 7; c.vz = Math.cos(c.yaw) * 7; c.speed = 7;
    if (!stuck) c.hp = 100; c.dead = 0; c.inv = 1.8; for (const k of ["shove", "spinT", "jam", "flat", "tackT", "free"]) c[k] = 0; send(this, "respawn", c.id);
  };

  // ===== ダメージと撃破 =====
  P.damage = function (v, d, by, why) {
    if (v.inv > 0 || v.dead > 0 || v.fin || d <= 0) return;
    if (v.shield > 0 && by) { v.shield = 0; v.inv = 0.4; send(this, "block", v.id); return; }
    v.hp -= d; send(this, "hurt", v.id, d, by ? by.id : -1, why);
    if (by && by !== v) { by.battery = Math.min(100, by.battery + d * 0.55); v.hitBy = by.id; }
    if (v.hp <= 0) { v.hp = 0; v.dead = 2; v.outs++; v.drift = 0; v.boosting = false; v.item = null; if (by && by !== v) { by.kos++; by.battery = Math.min(100, by.battery + 30); } send(this, "ko", v.id, by && by !== v ? by.id : -1); }
  };
  P.spin = function (v, dir, by) { if (v.spinT > 0 || v.noSpin > this.t || v.inv > 0 || v.shield > 0) return false; v.spinT = G.TUNING.spinTime; v.spinDir = dir || 1; v.noSpin = this.t + 2.2; v.drift = 0; send(this, "spin", v.id, by ? by.id : -1); return true; };

  // ===== 体当たり：どこに、どちらから当たったかで結果が決まる（乱数なし） =====
  //   横から後ろ寄り … スピン   横から真ん中・前 … 横へ押し出す（柵に当たるとさらにダメージ）   真後ろ … 突き飛ばす
  P.contacts = function () {
    const C = this.cars, R = 0.46, D = 0.36;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
      const a = C[i], b = C[j]; if (a.dead > 0 || b.dead > 0 || Math.abs(a.y - b.y) > 0.85 || (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 3.4) continue;
      const fa = [Math.sin(a.yaw), Math.cos(a.yaw)], fb = [Math.sin(b.yaw), Math.cos(b.yaw)]; let m = null, cw = 0, cx = 0, cz = 0;
      for (const p of [D, -D]) for (const q of [D, -D]) { const dx = b.x + fb[0] * q - a.x - fa[0] * p, dz = b.z + fb[1] * q - a.z - fa[1] * p, d = Math.hypot(dx, dz) || 0.001; if (d < 2 * R) { const w = 2 * R - d + 0.002; cw += w; cx += w * (a.x + fa[0] * p + b.x + fb[0] * q) / 2; cz += w * (a.z + fa[1] * p + b.z + fb[1] * q) / 2; } if (d < 2 * R && (!m || d < m.d)) m = { d, nx: dx / d, nz: dz / d, p, q }; }
      if (!m) continue; cx /= cw; cz /= cw;                       // cx,cz＝触れている所の中心
      const { nx, nz } = m, ma = a.spec.weight * (a.tackT > 0 ? 1.7 : 1), mb = b.spec.weight * (b.tackT > 0 ? 1.7 : 1), sum = ma + mb, ov = 2 * R - m.d;
      a.x -= nx * ov * mb / sum; a.z -= nz * ov * mb / sum; b.x += nx * ov * ma / sum; b.z += nz * ov * ma / sum;
      const pa = a.vx * nx + a.vz * nz, pb = -(b.vx * nx + b.vz * nz), vn = pa + pb; if (vn <= 0) continue;
      const v0a = [a.vx, a.vz], v0b = [b.vx, b.vz], J = 1.35 * vn / (1 / ma + 1 / mb); a.vx -= nx * J / ma; a.vz -= nz * J / ma; b.vx += nx * J / mb; b.vz += nz * J / mb;
      if (vn < 1) continue;
      const key = i * 8 + j; if (this.pair[key] > this.t) continue; this.pair[key] = this.t + 0.32;
      // どちらが当てたか：2台がそろって前へ進む速さを除いて、相手へ向かっていた分で比べる
      let hx = fa[0] + fb[0], hz = fa[1] + fb[1]; const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
      const cm = hl > 1 ? Math.max(0, Math.min(v0a[0] * hx + v0a[1] * hz, v0b[0] * hx + v0b[1] * hz)) * (hx * nx + hz * nz) : 0;
      const A = Math.max(0, pa - cm) * (a.tackT > 0 ? 1.8 : 1), B = Math.max(0, pb + cm) * (b.tackT > 0 ? 1.8 : 1), sa = A / (A + B || 1);
      send(this, "bump", a.id, b.id, vn, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.35, (a.z + b.z) / 2);
      for (const [at, vi, sh, f, s] of [[a, b, sa, fb, 1], [b, a, 1 - sa, fa, -1]]) {
        const at0 = (cx - vi.x) * f[0] + (cz - vi.z) * f[1];                                          // 当たった場所（前が正）
        if (sh < 0.3) continue;
        const tk = at.tackT > 0, pw = vn * sh * (tk ? 1.55 : 1) * at.spec.weight / vi.spec.weight, side = s * (-nx * f[1] + nz * f[0]), lon = s * (nx * f[0] + nz * f[1]);       // side＝右へ押されるのが正
        vi.hitBy = at.id; vi.hitAt = this.t;
        if (Math.abs(lon) > 0.78) { if (lon > 0 && tk) { vi.vx += f[0] * 3; vi.vz += f[1] * 3; vi.shove = Math.max(vi.shove, 0.4); } }
        else if (at0 < -0.1 && pw > 4.2) this.spin(vi, Math.sign(side), at);
        else if (pw > 2) { vi.shove = Math.max(vi.shove, Math.min(0.75, 0.16 + pw * 0.06)); vi.drift = 0; }
        this.damage(vi, Math.min(30, (pw - 0.8) * at.spec.power * (tk ? 2.3 : 1.15)), at, tk ? "tackle" : "bump");
      }
    }
  };
  // スリップストリーム：前の車のすぐ後ろは速く、バッテリーもたまる
  P.drafts = function (dt) {
    for (const c of this.cars) { let on = 0; if (c.dead <= 0 && c.speed > 9 && c.ground) for (const o of this.cars) { if (o === c || o.dead > 0 || o.speed < 8) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), l = Math.abs(-dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw)); if (f > 1.3 && f < 7.5 && l < 0.95) on = Math.max(on, 1 - (f - 1.3) / 9); } c.draft += (on - c.draft) * Math.min(1, 4 * dt); if (c.draft > 0.2 && !c.boosting) c.battery = Math.min(100, c.battery + 9 * c.draft * dt); }
  };

  // ===== アイテム =====
  P.useItem = function (c) {
    const it = c.item, f = [Math.sin(c.yaw), Math.cos(c.yaw)]; c.item = null; send(this, "use", c.id, it);
    if (it === "screws") { const x = c.x - f[0] * 1.5, z = c.z - f[1] * 1.5, L = this.tr.locate(x, z, c.loc.i, {}); this.traps.push({ x, z, y: this.tr.height(L.s, L.lat), s: L.s, prog0: L.s, lat: L.lat, by: c.id, t: 22, arm: 0.5 }); if (this.traps.length > 14) this.traps.shift(); }
    else if (it === "band") this.shots.push({ x: c.x + f[0], z: c.z + f[1], y: c.y + 0.35, dir: c.yaw, v: Math.max(24, c.speed + 11), by: c.id, t: 2.6, i: c.loc.i, hop: 0, L: {} });
    else if (it === "shield") c.shield = 9;
    else if (it === "cell") { c.battery = Math.min(100, c.battery + 55); c.free = 0.9; }
    else if (it === "tape") { c.hp = Math.min(100, c.hp + 50); c.flat = 0; }
    else if (it === "noise") for (const o of this.cars) if (o !== c && o.dead <= 0 && o.inv <= 0 && !o.fin && Math.hypot(o.x - c.x, o.z - c.z) < 15) { if (o.shield > 0) { o.shield = 0; send(this, "block", o.id); } else { o.jam = 2.3; send(this, "jam", o.id, c.id); } }
  };
  P.things = function (dt) {
    const tr = this.tr;
    for (const b of this.crates) { if (b.t > 0) { b.t -= dt; continue; } for (const c of this.cars) if (c.dead <= 0 && !c.fin && Math.abs(c.y - b.y) < 1 && (c.x - b.x) ** 2 + (c.z - b.z) ** 2 < 1.15) {
      b.t = 6; if (c.item) { c.battery = Math.min(100, c.battery + 12); send(this, "crate", c.id, null, b); break; }
      let k = KEYS[this.rnd() * KEYS.length | 0]; if (k === "tape" && c.hp > 75) k = KEYS[this.rnd() * KEYS.length | 0]; if (k === c.lastItem) k = KEYS[this.rnd() * KEYS.length | 0]; c.item = c.lastItem = k; send(this, "crate", c.id, k, b); break; } }
    for (const h of this.traps) { h.t -= dt; h.arm -= dt; for (const c of this.cars) if (c.dead <= 0 && c.ground && c.inv <= 0 && !c.fin && (h.by !== c.id || h.arm < 0) && (c.x - h.x) ** 2 + (c.z - h.z) ** 2 < 1.5) { h.t = 0; if (c.shield > 0) { c.shield = 0; send(this, "block", c.id); break; } c.flat = 1.7; c.vx *= 0.82; c.vz *= 0.82; c.drift = 0; send(this, "trap", c.id); this.damage(c, 9, h.by === c.id ? null : this.cars[h.by], "trap"); break; } }
    this.traps = this.traps.filter(h => h.t > 0);
    for (const q of this.shots) {
      q.t -= dt; const L = tr.locate(q.x, q.z, q.i, q.L); q.i = L.i; q.dir += cl(G.wrapPi(Math.atan2(L.tx, L.tz) - q.dir), -1.5 * dt, 1.5 * dt); q.x += Math.sin(q.dir) * q.v * dt; q.z += Math.cos(q.dir) * q.v * dt; q.y = Math.max(tr.height(L.s, L.lat) + 0.35, q.y - 6 * dt);
      const lim = L.half + tr.runoff - 0.2; if (Math.abs(L.lat) > lim) { const sd = Math.sign(L.lat), nx = -L.tz * sd, nz = L.tx * sd, vx = Math.sin(q.dir), vz = Math.cos(q.dir), n = vx * nx + vz * nz; if (n > 0) { q.dir = Math.atan2(vx - 2 * n * nx, vz - 2 * n * nz); if (++q.hop > 3) q.t = 0; send(this, "hop", q.x, q.y, q.z); } }
      for (const c of this.cars) if (c.id !== q.by && c.dead <= 0 && c.inv <= 0 && !c.fin && Math.abs(c.y + 0.35 - q.y) < 1 && (c.x - q.x) ** 2 + (c.z - q.z) ** 2 < 0.8) { q.t = 0; const by = this.cars[q.by]; send(this, "pop", q.x, q.y, q.z); if (c.shield > 0) { c.shield = 0; send(this, "block", c.id); } else { this.spin(c, -Math.sign(G.wrapPi(q.dir - c.yaw)) || 1, by); this.damage(c, 17, by, "band"); } break; }
    }
    this.shots = this.shots.filter(q => q.t > 0);
  };
  P.results = function () { return this.order.map((c, i) => ({ id: c.id, name: c.name, model: c.model, human: c.human, rank: i, time: c.fin, best: c.best, kos: c.kos, outs: c.outs })); };
  G.Race3 = Race3; G.RACE_START = START;

  // CPUの顔ぶれ：性格と車を散らす。level 0〜2（やさしい・ふつう・つよい）
  G.makeRivals = function (n, level, seed, exclude) {
    let sd = (seed || 1) * 7919 % 2147483647 || 1; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, T = ["run", "hunt", "smash", "solid"], used = [exclude], out = [], base = [0.79, 0.9, 0.97][level];
    for (let i = 0; i < n; i++) { let m; do { m = r() * G.CARS.length | 0; } while (used.includes(m)); used.push(m); const t = T[(i + (seed || 0)) % 4]; out.push({ id: m, spec: G.carSpec(G.CARS[m]), ai: { type: t, skill: base + (r() - 0.5) * 0.05 + (t === "run" ? 0.015 : t === "solid" ? -0.015 : 0), mood: [0.6, 1, 1.35][level] } }); }
    return out;
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
