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

  // dmg … ダメージの倍率  noItems … 部品箱なし
  // last … 勝ち残り（その秒数ごとに、いちばん後ろの1台がぬける）  cars[].team … 組の番号。同じ組どうしは、ぶつかっても傷つけ合わない
  // opts: { course, laps, seed, cars: [{ id（マシン番号）, spec, color, name, ai? { type, skill } }] }
  function Race3(o) {
    this.tr = o.track || new G.Track3(o.course); this.laps = this.tr.goal ? 1 : o.laps || this.tr.laps; this.t = -START; this.tick = 0; this.ev = []; this.over = false; this.done = 0; this.dmg = o.dmg || 1; this.last = o.last || 0; this.cutAt = this.last * 1.25;
    this.sd = (o.seed || 1) % 2147483647 || 1; this.uid = 0; this.rnd = () => (this.sd = this.sd * 16807 % 2147483647) / 2147483647;      /* sd と uid（置き物の通し番号）は、オンライン対戦で状態を写すときにも使う */
    const tr = this.tr; G.racingLine(tr);
    this.cars = o.cars.map((d, i) => {
      const c = G.newCar(d.spec); Object.assign(c, { id: i, model: d.id, color: d.color, name: d.name, drv: d.drv || null, parts: d.parts || null, team: d.team == null ? -1 : d.team, human: !d.ai, item: !o.noItems && d.item || null, kos: 0, outs: 0, rank: i, fin: 0, best: 0, lapT: 0, laps: [], stuck: 0, cl: null, push: 0, scar: 0, hitBy: -1, hitAt: -9, top: 0, ctl: { steer: 0, thr: 0, brk: 0 } });
      if (d.ai) c.ai = Object.assign({ off: 0, hold: 0, mood: 1, foe: -1, foeT: -9 }, d.ai, { T: null });
      if (tr.goal) { const v0 = G.specOf && G.CARS[d.id] ? G.specOf(d.id).vmax : 17.2, s = G.DRAG.line - 2.6; G.placeCar(c, tr, s, (i - (o.cars.length - 1) / 2) * Math.min(2.2, (tr.lerpAt(tr.half, s) * 2 - 2) / Math.max(1, o.cars.length - 1))); c.prog = s; c.battery = G.DRAG.start; c.even = 1 + 0.62 * (17.2 / v0 - 1); return c; }      /* 直線レースは、横一列でスタート。最高速だけで決まらないよう、車種ごとの生まれつきの差（even）を縮める。部品の効果はそのまま */
      const s = -3 - i * 2.1; G.placeCar(c, tr, (s + tr.len) % tr.len, i % 2 ? 1.9 : -1.9); c.prog = s; c.battery = 35; return c;
    });
    this.order = this.cars.slice(); this.traps = []; this.shots = []; this.pair = {}; this.rest = {}; this.clashes = []; this.chipSum = 0;
    this.props = props(tr); this.crates = []; for (const r of o.noItems ? [] : tr.def.crates || []) { const s = tr.sAt(r.at), h = tr.lerpAt(tr.half, s); for (let i = 0; i < r.n; i++) { const a = r.l0 == null ? -1 : r.l0, b = r.l1 == null ? 1 : r.l1, lat = (r.n > 1 ? a + (b - a) * i / (r.n - 1) : (a + b) / 2) * (h - 1.5), p = tr.at(s, lat); this.crates.push({ s, lat, x: p.x, y: p.y, z: p.z, t: s > tr.len - Math.max(17, 4 + o.cars.length * 2.1) || s < 4 ? 8 : 0 }); } }      // スタートの列に重なる箱は、全車が出たあとに現れる
  }
  // 壊せる小物（コーン・空き缶・雪だるまなど）：当たると飛んでいき、しばらくすると戻る
  const props = (tr) => { const o = []; for (const q of tr.def.props || []) for (let i = 0; i < (q.n || 1); i++) { const s = (tr.sAt(q.at) + i * (q.gap || 3) + tr.len) % tr.len, lat = q.lat * tr.lerpAt(tr.half, s) * (q.zig && i % 2 ? -1 : 1), p = tr.at(s, lat); o.push({ kind: q.kind, s, lat, x: p.x, y: p.y, z: p.z, dir: p.dir, t: 0 }); } return o; };
  const P = Race3.prototype;
  const send = (R, ...a) => R.ev.push(a);

  // inputs[i]：人間の操作 { steer, thr, brk, boost, tackle, item }（tackle と item は押した瞬間だけ true）
  P.step = function (inputs, dt) {
    const tr = this.tr; this.t += dt; this.tick++; tr.now = Math.max(0, this.t);
    const go = this.t >= 0; if (go && this.t - dt < 0) { send(this, "go"); for (const c of this.cars) { const early = c.ai ? this.rnd() < (G.aiTraits(c.ai).first ? 1 : G.aiTraits(c.ai).late ? 0 : 0.3) : c.thrAt > -0.5 && c.thrAt < -0.02; if (early || c.spec.cata) { c.free = c.spec.cata ? 1.35 : 0.75; send(this, "launch", c.id); } } }
    if (this.tick % 30 === 1) this.rubber();
    for (const c of this.cars) {
      if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) this.respawn(c); continue; }
      if (c.ai && this.tick % 4 === c.id % 4) c.ctl = Object.assign(G.aiThink(c, this), {}); else if (c.ai) c.ctl.tackle = c.ctl.item = false;
      let q = c.ai ? c.ctl : inputs[c.id] || c.ctl; if (!c.ai) c.ctl = q;
      if (!go) { if (q.thr > 0.5 && !(c.thrP > 0.5)) c.thrAt = this.t; c.thrP = q.thr; if (q.thr < 0.5) c.thrAt = null; c.ev.length = 0; c.speed = 0; continue; }
      if (c.fin) { q = Object.assign({}, G.autoDrive(c, tr, 0.8), { boost: false }); if (tr.goal) { const left = tr.goal + G.DRAG.tail - 12 - (c.place || 0) * 3 - c.prog; if (left < c.speed * c.speed / 26 + 2) { q.thr = 0; q.brk = c.speed > 0.6 ? 1 : 0; } else q.thr = Math.min(q.thr, 0.4); } }
      else { if (q.tackle && c.cl) this.strike(c); else if (q.tackle && G.tackle(c, q.tackSteer != null ? q.tackSteer : q.steer)) send(this, "tackle", c.id, c.tackDir); if (q.item && c.item && c.spinT <= 0) this.useItem(c); }
      if (c.cl) q = this.clashInput(c, q); else c.push = 0;
      const lapOf = (p) => tr.goal ? p >= tr.goal ? 1 : 0 : Math.floor(p / tr.len), lap0 = lapOf(c.prog);
      G.stepCar3(c, q, tr, dt);
      for (const e of c.ev) {
        if (e[0] === "wall") { const by = this.cars[c.hitBy], pushed = by && this.t - c.hitAt < 1; if (pushed && !c.cl && e[1] > 3) { this.damage(c, Math.min(16, e[1] * 1.7), by, "slam"); c.hitAt = -9; } else if (e[1] > 8.5) this.damage(c, (e[1] - 8.5) * (c.spec.slide ? 0.7 : 1.4), null, "crash"); }
        send(this, "car", c.id, e);
      }
      c.ev.length = 0; c.run = cl(c.prog / (this.tr.len * this.laps), 0, 1);
      if (!c.fin) { c.lapT += dt; if (c.speed > c.top) c.top = c.speed; const lap = lapOf(c.prog); if (lap > lap0 && lap > c.laps.length) { c.laps.push(c.lapT); c.best = c.best ? Math.min(c.best, c.lapT) : c.lapT; send(this, "lap", c.id, lap, c.lapT); c.lapT = 0; if (lap >= this.laps) { c.fin = this.t; c.place = this.done++; send(this, "finish", c.id, c.place); } } }
      c.stuck = (c.speed < 0.9 || (c.ai && c.speed < 5 && Math.abs(G.wrapPi(c.yaw - Math.atan2(c.loc.tx, c.loc.tz))) > 1.9)) && !c.fin ? c.stuck + dt : 0; if (c.stuck > 2.6 && c.dead <= 0) { c.stuck = 0; this.respawn(c, true); }
    }
    if (!go) return;
    this.clashStep(dt); this.contacts(dt); this.drafts(dt); this.things(dt);
    if (this.last) this.lastStep(); else this.order = this.cars.slice().sort((a, b) => (a.fin && b.fin ? a.place - b.place : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog)); this.order.forEach((c, i) => { c.rank = i; });
    if (this.cars.every(c => c.fin) || (this.endAt && this.t > this.endAt)) this.over = true;
    if (!this.last && !this.endAt && this.done && this.cars.every(c => !c.human || c.fin)) this.endAt = this.t + 25;
  };
  // 勝ち残り：時間がくるたびに、残っている中でいちばん後ろの1台がぬける。最後の1台が優勝
  P.lastStep = function () {
    const live = this.cars.filter(c => !c.fin).sort((a, b) => b.prog - a.prog), off = (c, pl) => { c.fin = this.t; c.place = pl; send(this, "finish", c.id, pl); };
    if (this.t >= this.cutAt && live.length > 1) { const c = live.pop(); if (c.cl) this.endClash(c.cl, "lost", 1); off(c, live.length); c.dead = 1e9; c.boosting = false; c.drift = 0; send(this, "drop", c.id); this.cutAt += this.last; if (live.length === 1) { off(live[0], 0); this.done++; } }
    this.order = live.concat(this.cars.filter(c => c.fin && !live.includes(c)).sort((a, b) => a.place - b.place));
  };
  const mates = (a, b) => a !== b && a.team >= 0 && a.team === b.team; G.mates = mates;
  // 差のつき方をほんの少しだけならす（最高速で±2.5%まで）
  P.rubber = function () { const h = this.cars.filter(c => c.human && !c.fin), ref = h.length ? h.reduce((s, c) => s + c.prog, 0) / h.length : this.order[2] ? this.order[2].prog : 0; const k = 0.025; for (const c of this.cars) c.rubber = c.ai ? cl(1 + (ref - c.prog) * (this.tr.goal ? 0.0016 : 0.0006), 1 - k, 1 + k) : 1; if (this.tr.goal) for (const c of this.cars) c.rubber *= c.even; };
  P.respawn = function (c, stuck) {
    const s = c.loc.s, p = c.prog, b = c.battery, il = this.tr.isles.length ? this.tr.isleAt(s, 6) : null; if (il && !c.ai) c.route = Math.sign(c.loc.lat - il.c) === (il.f.short || 1) ? 1 : 0;      /* 人の車は、島の、いまいる側へもどす */
    G.placeCar(c, this.tr, s, il ? this.tr.lerpAt(G.racingLine(this.tr, c.route).lat, s) : cl(this.tr.lerpAt(G.racingLine(this.tr).lat, s), -2.5, 2.5)); c.prog = p; c.battery = Math.max(b, 25); c.vx = Math.sin(c.yaw) * 7; c.vz = Math.cos(c.yaw) * 7; c.speed = 7;
    if (c.cl) this.endClash(c.cl, "lost", 1);
    if (!stuck) { c.hp = 100; c.scar = 0; } c.dead = 0; c.inv = 1.8; for (const k of ["shove", "spinT", "jam", "flat", "tackT", "free"]) c[k] = 0; if (c.spec.cata) c.free = 1.2; send(this, "respawn", c.id);
  };

  // ===== ダメージと撃破 =====
  P.damage = function (v, d, by, why) {
    if (v.inv > 0 || v.dead > 0 || v.fin || d <= 0 || by && mates(v, by)) return;
    if (v.shield > 0 && by) { v.shield = 0; v.inv = 0.4; send(this, "block", v.id); return; }
    d *= this.dmg / v.spec.tough; v.hp -= d; send(this, "hurt", v.id, d, by ? by.id : -1, why);
    if (by && by !== v) { by.battery = Math.min(100, by.battery + d * 0.55); v.hitBy = by.id; if (by.spec.sap) { const q = Math.min(v.battery, d * 0.8); v.battery -= q; by.battery = Math.min(100, by.battery + q); } }      /* sap＝相手の電池を吸い取る */
    if (v.hp <= 0) { v.hp = 0; v.dead = 2; v.outs++; v.drift = 0; v.boosting = false; v.item = null; if (by && by !== v) { by.kos++; by.battery = Math.min(100, by.battery + 30); } send(this, "ko", v.id, by && by !== v ? by.id : -1); }
  };
  P.spin = function (v, dir, by) { if (v.spinT > 0 || v.noSpin > this.t || v.inv > 0 || v.shield > 0 || by && mates(v, by)) return false; v.spinT = G.TUNING.spinTime; v.spinDir = dir || 1; v.noSpin = this.t + 2.2; v.drift = 0; send(this, "spin", v.id, by ? by.id : -1); return true; };

  // ===== 接触 =====
  //   跳ね返さず、触れたまま走れるようにする。横に並んで触れると「せり合い」が始まる。真後ろからは「押し込み」
  P.contacts = function (dt) {
    const C = this.cars, R = 0.46, D = 0.36;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
      const a = C[i], b = C[j]; if (a.dead > 0 || b.dead > 0 || Math.abs(a.y - b.y) > 0.85 || (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 3.4) continue;
      const fa = [Math.sin(a.yaw), Math.cos(a.yaw)], fb = [Math.sin(b.yaw), Math.cos(b.yaw)]; let m = null, cw = 0, cx = 0, cz = 0;
      for (const p of [D, -D]) for (const q of [D, -D]) { const dx = b.x + fb[0] * q - a.x - fa[0] * p, dz = b.z + fb[1] * q - a.z - fa[1] * p, d = Math.hypot(dx, dz) || 0.001; if (d < 2 * R) { const w = 2 * R - d + 0.002; cw += w; cx += w * (a.x + fa[0] * p + b.x + fb[0] * q) / 2; cz += w * (a.z + fa[1] * p + b.z + fb[1] * q) / 2; } if (d < 2 * R && (!m || d < m.d)) m = { d, nx: dx / d, nz: dz / d }; }
      if (!m) continue; cx /= cw; cz /= cw;                       // cx,cz＝触れている所の中心
      const { nx, nz } = m, ma = a.spec.weight, mb = b.spec.weight, sum = ma + mb, ov = 2 * R - m.d;
      a.x -= nx * ov * mb / sum; a.z -= nz * ov * mb / sum; b.x += nx * ov * ma / sum; b.z += nz * ov * ma / sum;
      const pa = a.vx * nx + a.vz * nz, pb = -(b.vx * nx + b.vz * nz), vn = pa + pb, key = i * 8 + j;
      const lon = Math.abs(nx * fa[0] + nz * fa[1] + nx * fb[0] + nz * fb[1]) / 2, sideOn = lon < 0.74;
      if (vn > 0) { const J = (sideOn ? 1 : 1.12) * vn / (1 / ma + 1 / mb); a.vx -= nx * J / ma; a.vz -= nz * J / ma; b.vx += nx * J / mb; b.vz += nz * J / mb; }     // はずまない
      a.hitBy = b.id; b.hitBy = a.id; a.hitAt = b.hitAt = this.t;
      const tk = a.tackT > 0 ? a : b.tackT > 0 ? b : null, vi = tk === a ? b : a;
      if (vn > 1 && !(this.pair[key] > this.t)) {
        this.pair[key] = this.t + 0.4; send(this, "bump", a.id, b.id, vn, cx, (a.y + b.y) / 2 + 0.35, cz);
        if (tk) this.damage(vi, Math.min(14, (3 + vn * 0.9) * tk.spec.power * tk.spec.weight / vi.spec.weight), tk, "tackle");
        else if (vn > 3.5) for (const [p, q, w] of [[a, b, mb], [b, a, ma]]) this.damage(p, Math.min(7, (vn - 3) * 1.1 * w / sum * 2), q, "bump");
        if (tk && !sideOn) { const f = tk === a ? fb : fa; vi.vx += f[0] * 1.6; vi.vz += f[1] * 1.6; }
      }
      if (!sideOn) { if (this.tick % 12 === 0 && vn > 0.05) { const back = (nx * fa[0] + nz * fa[1]) > 0 ? a : b, front = back === a ? b : a; this.chip(front, 0.35 * back.spec.power, back); send(this, "rub", a.id, b.id, cx, (a.y + b.y) / 2 + 0.3, cz); } continue; }      // 押し込み
      if (!a.cl && !b.cl && this.canClash(a, b) && !(this.rest[key] > this.t)) this.startClash(a, b, key, tk);
    }
  };

  // ===== せり合い：並んだ2台が離れずに押し合い、削り合う =====
  //   p … 押し合いのゆくえ（-1〜1。正なら a が優勢）  押す力＝相手の方へ切る量×重さ×攻撃力×ブースト
  P.canClash = function (a, b) { return !mates(a, b) && a.ground && b.ground && !a.fin && !b.fin && a.inv <= 0 && b.inv <= 0 && a.spinT <= 0 && b.spinT <= 0 && a.speed > 6 && b.speed > 6 && Math.abs(G.wrapPi(a.yaw - b.yaw)) < 0.7 && Math.abs(a.u - b.u) < 7; };
  P.startClash = function (a, b, key, tk) {
    const k = { a, b, key, t: 0, p: tk === a ? 0.3 : tk === b ? -0.3 : 0, away: 0, pin: null, sa: -9, sb: -9 }; a.cl = b.cl = k; a.drift = b.drift = 0; a.tackT = b.tackT = 0; this.clashes.push(k); send(this, "clash", a.id, b.id);
  };
  P.endClash = function (k, why, rest) { k.a.cl = k.b.cl = null; k.over = true; this.rest[k.key] = this.t + rest; send(this, "part", k.a.id, k.b.id, why, k.t); };
  // 静かに削る（数字は出さない）
  P.chip = function (v, d, by) { if (v.inv > 0 || v.dead > 0 || v.fin || v.shield > 0 || mates(v, by)) return; d *= this.dmg / v.spec.tough; v.hp -= d; v.scar = Math.min(1, (v.scar || 0) + d * 0.02); this.chipSum += d; v.hitBy = by.id; if (v.hp <= 0) { v.hp = 0.01; this.damage(v, 1, by, "grind"); } };
  // せり合い中の操作：相手へ切った分は「押す力」になり、向きは道に沿って保たれる
  P.clashInput = function (c, q) {
    const k = c.cl, o = k.a === c ? k.b : k.a, side = Math.sign((o.x - c.x) * -Math.cos(c.yaw) + (o.z - c.z) * Math.sin(c.yaw)) || 1, own = q.tackSteer != null && !c.ai ? q.tackSteer : c.ai ? (q.push || 0) * side : q.steer;
    c.push = own * side; const s = c.loc.s + 2 + c.speed * 0.2, road = Math.atan2(this.tr.lerpAt(this.tr.tx, s), this.tr.lerpAt(this.tr.tz, s)), err = G.wrapPi(c.yaw - road);
    return Object.assign({}, q, { steer: cl(own * (c.push > 0 ? 0.12 : 0.75) + err * 1.9, -1, 1), brk: q.brk > 0.3 && c.speed > 9 ? q.brk * 0.6 : 0 });
  };
  const force = (c) => (0.3 + Math.max(0, c.push || 0)) * c.spec.weight * (0.6 + 0.4 * c.spec.power) * (c.boosting ? 1.4 : 1) * c.spec.push * (c.flat > 0 ? 0.6 : 1);
  P.clashStep = function (dt) {
    for (const k of this.clashes) {
      const { a, b } = k; k.t += dt;
      const d = G.wrapPi(b.yaw - a.yaw), yaw = a.yaw + d / 2, f = [Math.sin(yaw), Math.cos(yaw)], r = [-f[1], f[0]], dx = b.x - a.x, dz = b.z - a.z, gap = dx * f[0] + dz * f[1], lat = dx * r[0] + dz * r[1], sd = Math.sign(lat) || 1;
      if (a.dead > 0 || b.dead > 0 || a.fin || b.fin || a.spinT > 0 || b.spinT > 0) { this.endClash(k, "lost", 1); continue; }
      if (a.air > 0.1 && !a.ground || b.air > 0.1 && !b.ground || Math.abs(gap) > 1.5 || Math.abs(lat) > 1.55 || Math.abs(d) > 0.9 || Math.min(a.speed, b.speed) < 4.5) { this.endClash(k, "gap", 0.5); continue; }
      k.away = Math.min(a.push, b.push) < -0.35 || Math.max(a.ctl.brk || 0, b.ctl.brk || 0) > 0.6 ? k.away + dt : 0;
      if (k.away > 0.2 || k.t > 2.8) { const s = k.t > 2.8 ? 1.6 : 2.4; for (const [c, q] of [[a, -1], [b, 1]]) { c.vx += r[0] * sd * q * s; c.vz += r[1] * sd * q * s; c.shove = Math.max(c.shove, 0.25); } this.endClash(k, "leave", k.t > 2.8 ? 1.1 : 0.9); continue; }
      k.sd = sd;                                                    // 1＝b が a の右
      // 向きと速さをゆるくそろえる。2台とも遅くならない
      const al = Math.min(1, 6 * dt); a.yaw += d * 0.5 * al; b.yaw -= d * 0.5 * al;
      const ua = a.vx * f[0] + a.vz * f[1], ub = b.vx * f[0] + b.vz * f[1], um = Math.max((ua + ub) / 2, Math.max(ua, ub) - 0.6), g = 5 * dt; for (const [c, u, e] of [[a, ua, 1], [b, ub, -1]]) { const add = (um - u) * g + gap * e * 2.6 * dt; c.vx += f[0] * add; c.vz += f[1] * add; }
      // 離れないように引き寄せ、押し勝っている方へ2台ごと動く
      const pull = cl((Math.abs(lat) - 0.9) * 5, -1.2, 1.8) * dt / 2, Fa = force(a), Fb = force(b); k.p += (cl((Fa - Fb) / (Fa + Fb) * 1.9, -1, 1) - k.p) * Math.min(1, 2.2 * dt);
      const mv = k.p * sd * 3.3 * dt; a.x += r[0] * (mv + sd * pull); a.z += r[1] * (mv + sd * pull); b.x += r[0] * (mv - sd * pull); b.z += r[1] * (mv - sd * pull);
      // 柵との間にはさまれているか
      k.pin = null; for (const [c, q, w] of [[a, -1, -k.p], [b, 1, k.p]]) { const L = c.loc; if (w > 0.05 && Math.abs(L.lat) > L.half + this.tr.runoff - 0.75 && Math.sign(L.lat) === sd * q * (r[0] * -L.tz + r[1] * L.tx > 0 ? 1 : -1)) k.pin = c; }
      this.chip(a, (3.4 * (1 - 0.6 * k.p) * b.spec.power + (k.pin === a ? 13 : 0)) * dt, b); this.chip(b, (3.4 * (1 + 0.6 * k.p) * a.spec.power + (k.pin === b ? 13 : 0)) * dt, a);
      const wn = k.p > 0 ? a : b; wn.battery = Math.min(100, wn.battery + (3 + 10 * Math.abs(k.p)) * wn.spec.charge * dt);
      if (this.tick % 5 === 0) send(this, "grind", a.id, b.id, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.32, (a.z + b.z) / 2, k.p, k.pin ? k.pin.id : -1, sd);
      this.strikes(k, r, sd, f);
    }
    this.clashes = this.clashes.filter(k => !k.over);
  };
  // せり合い中のタックル：優勢で決めれば「押し切り」、ほぼ同時なら「相打ち」
  P.strikes = function (k, r, sd, f) {
    const { a, b } = k, T = 0.13; if (k.sa < 0 && k.sb < 0) return;
    if (k.sa > 0 && k.sb > 0 && Math.abs(k.sa - k.sb) < 0.24) { k.sa = k.sb = -9; k.p *= 0.2; k.t = Math.max(0, k.t - 0.9); for (const [v, o] of [[a, b], [b, a]]) { this.damage(v, 5, o, "parry"); v.battery = Math.min(100, v.battery + 6); } send(this, "parry", a.id, b.id, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.4, (a.z + b.z) / 2); return; }
    for (const [c, o, n, q] of [["sa", "sb", a, 1], ["sb", "sa", b, -1]]) {
      if (k[c] < 0 || this.t - k[c] < T) continue; const v = q > 0 ? b : a; k[c] = -9;
      const adv = k.p * q + 0.42 * n.spec.weight / v.spec.weight + (k.pin === v ? 0.25 : 0) - (v.shield > 0 ? 9 : 0);
      if (adv > 0.5) {
        const s = sd * q; v.vx += r[0] * s * 5.6 - f[0] * v.speed * 0.1; v.vz += r[1] * s * 5.6 - f[1] * v.speed * 0.1; v.shove = Math.max(v.shove, 0.34); v.soft = 1; n.vx += f[0] * 0.8 - r[0] * s * 0.8; n.vz += f[1] * 0.8 - r[1] * s * 0.8; n.battery = Math.min(100, n.battery + 10);
        send(this, "win", n.id, v.id, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.4, (a.z + b.z) / 2, k.pin === v); this.endClash(k, "win", 1.2); this.damage(v, (k.pin === v ? 24 : 14) * n.spec.power, n, "win"); return;
      }
      k.p = cl(k.p + q * 0.4, -1, 1); this.damage(v, 6 * n.spec.power, n, "strike"); send(this, "strike", n.id, v.id, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.4, (a.z + b.z) / 2);
    }
  };
  P.strike = function (c) { const k = c.cl, T = G.TUNING; if (c.battery < T.tackCost || c.tackCd > 0) return; c.battery -= T.tackCost; c.tackCd = 0.5; k[k.a === c ? "sa" : "sb"] = this.t; };

  // スリップストリーム：前の車のすぐ後ろは速く、バッテリーもたまる
  P.drafts = function (dt) {
    for (const c of this.cars) { let on = 0; if (c.dead <= 0 && c.speed > 9 && c.ground) for (const o of this.cars) { if (o === c || o.dead > 0 || o.spec.flash || o.speed < 8 || Math.abs(o.y - c.y) > 2) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), l = Math.abs(-dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw)); if (f > 1 && f < 6.5 && l < 1.3 && o.surf === "puddle" && o.ground && o.speed > 9) { if (c.spray <= 0) send(this, "spray", c.id); c.spray = 0.7; } if (f > 1.3 && f < 7.5 && l < 0.95) on = Math.max(on, 1 - (f - 1.3) / 9); } if (c.spray > 0) on = 0; c.draft += (on - c.draft) * Math.min(1, (c.spray > 0 ? 12 : 4) * dt);      /* 前の車のしぶきをかぶると、スリップストリームが切れる */ if (c.draft > 0.2 && !c.boosting) c.battery = Math.min(100, c.battery + 9 * c.draft * c.spec.charge * dt); }
  };

  // ===== アイテム =====
  P.useItem = function (c) {
    const it = c.item, f = [Math.sin(c.yaw), Math.cos(c.yaw)]; c.item = null; send(this, "use", c.id, it);
    if (it === "screws") { const x = c.x - f[0] * 1.5, z = c.z - f[1] * 1.5, L = this.tr.locate(x, z, c.loc.i, {}); this.traps.push({ n: ++this.uid, x, z, y: this.tr.height(L.s, L.lat), s: L.s, prog0: L.s, lat: L.lat, by: c.id, t: 22, arm: 0.5 }); if (this.traps.length > 14) this.traps.shift(); }
    else if (it === "band") this.shots.push({ n: ++this.uid, x: c.x + f[0], z: c.z + f[1], y: c.y + 0.35, dir: c.yaw, v: Math.max(24, c.speed + 11), by: c.id, t: 2.6, i: c.loc.i, hop: 0, L: {} });
    else if (it === "shield") c.shield = 9;
    else if (it === "cell") { c.battery = Math.min(100, c.battery + 55); c.free = 0.9; }
    else if (it === "tape") { c.hp = Math.min(100, c.hp + 50); c.flat = 0; c.scar = 0; }
    else if (it === "noise") for (const o of this.cars) if (o !== c && !mates(o, c) && o.dead <= 0 && o.inv <= 0 && !o.fin && Math.hypot(o.x - c.x, o.z - c.z) < 15 && Math.abs(o.y - c.y) < 2.2) { if (o.shield > 0) { o.shield = 0; send(this, "block", o.id); } else { o.jam = 2.3; send(this, "jam", o.id, c.id); } }
  };
  P.things = function (dt) {
    const tr = this.tr;
    for (const o of this.props) { if (o.t > 0) { o.t -= dt; continue; } for (const c of this.cars) if (c.dead <= 0 && Math.abs(c.y - o.y) < 0.8 && (c.x - o.x) ** 2 + (c.z - o.z) ** 2 < 0.62) { o.t = 12; const k = 1 - 0.04 * G.heft(c.spec).wind; c.vx *= k; c.vz *= k; c.battery = Math.min(100, c.battery + 1.5); send(this, "prop", c.id, o); break; } }
    for (const b of this.crates) { if (b.t > 0) { b.t -= dt; continue; } for (const c of this.cars) if (c.dead <= 0 && !c.fin && Math.abs(c.y - b.y) < 1 && (c.x - b.x) ** 2 + (c.z - b.z) ** 2 < 1.15) {
      b.t = 6; if (c.item) { c.battery = Math.min(100, c.battery + 12); send(this, "crate", c.id, null, b); break; }
      let k = KEYS[this.rnd() * KEYS.length | 0]; if (k === "tape" && c.hp > 75) k = KEYS[this.rnd() * KEYS.length | 0]; if (k === c.lastItem) k = KEYS[this.rnd() * KEYS.length | 0]; c.item = c.lastItem = k; send(this, "crate", c.id, k, b); break; } }
    for (const h of this.traps) { h.t -= dt; h.arm -= dt; for (const c of this.cars) if (c.dead <= 0 && c.ground && c.inv <= 0 && !c.fin && (h.by !== c.id || h.arm < 0) && !mates(c, this.cars[h.by]) && Math.abs(c.y - h.y) < 1 && (c.x - h.x) ** 2 + (c.z - h.z) ** 2 < 1.5) { h.t = 0; if (c.shield > 0) { c.shield = 0; send(this, "block", c.id); break; } c.flat = 1.7; c.vx *= 0.82; c.vz *= 0.82; c.drift = 0; send(this, "trap", c.id); this.damage(c, 9, h.by === c.id ? null : this.cars[h.by], "trap"); break; } }
    this.traps = this.traps.filter(h => h.t > 0);
    for (const q of this.shots) {
      q.t -= dt; const L = tr.locate(q.x, q.z, q.i, q.L); q.i = L.i; q.dir += cl(G.wrapPi(Math.atan2(L.tx, L.tz) - q.dir), -1.5 * dt, 1.5 * dt); q.x += Math.sin(q.dir) * q.v * dt; q.z += Math.cos(q.dir) * q.v * dt; q.y = Math.max(tr.height(L.s, L.lat) + 0.35, q.y - 6 * dt);
      const isl = tr.isles.length ? tr.isleAt(L.s) : null; if (isl && Math.abs(L.lat - isl.c) < isl.w) { q.t = 0; send(this, "pop", q.x, q.y, q.z); continue; }
      const lim = L.half + tr.runoff - 0.2; if (Math.abs(L.lat) > lim) { const sd = Math.sign(L.lat), nx = -L.tz * sd, nz = L.tx * sd, vx = Math.sin(q.dir), vz = Math.cos(q.dir), n = vx * nx + vz * nz; if (n > 0) { q.dir = Math.atan2(vx - 2 * n * nx, vz - 2 * n * nz); if (++q.hop > 3) q.t = 0; send(this, "hop", q.x, q.y, q.z); } }
      for (const c of this.cars) if (c.id !== q.by && !mates(c, this.cars[q.by]) && c.dead <= 0 && c.inv <= 0 && !c.fin && Math.abs(c.y + 0.35 - q.y) < 1 && (c.x - q.x) ** 2 + (c.z - q.z) ** 2 < 0.8) { q.t = 0; const by = this.cars[q.by]; send(this, "pop", q.x, q.y, q.z); if (c.shield > 0) { c.shield = 0; send(this, "block", c.id); } else { this.spin(c, -Math.sign(G.wrapPi(q.dir - c.yaw)) || 1, by); this.damage(c, 17, by, "band"); } break; }
    }
    this.shots = this.shots.filter(q => q.t > 0);
  };
  P.results = function () { return this.order.map((c, i) => ({ id: c.id, name: c.name, drv: c.drv, team: c.team, model: c.model, human: c.human, rank: i, time: c.fin, best: c.best, kos: c.kos, outs: c.outs, top: c.top })); };
  G.Race3 = Race3; G.RACE_START = START;

  // CPUの顔ぶれ：性格と車を散らす。level 0〜2（やさしい・ふつう・つよい）
  G.makeRivals = function (n, level, seed, exclude, ok) {
    let sd = (seed || 1) * 7919 % 2147483647 || 1; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, T = ["run", "hunt", "smash", "solid"], used = [exclude], out = [], base = [0.77, 0.9, 0.98][level];
    // 車を選び、その車の乗り手から1人選ぶ。同じ人は1回だけ、同じ世代は2人まで。なかよしの2人は、ときどきいっしょに出る
    const D = G.DRIVERS, OF = G.DRIVER_OF, free = (k) => !out.some(o => o.drv === k) && out.filter(o => D[o.drv].gen === D[k].gen).length < 2; let pal = null;
    const can = (c) => !ok || ok(c), left = () => G.CARS.some((_, c) => can(c) && !used.includes(c));      // ok(車)＝出てよい車。足りなければ、同じ車が色ちがいで2台出る
    for (let i = 0; i < n; i++) {
      let m, drv = null, t; const q = pal && free(pal) ? D[pal].car.filter(c => !used.includes(c) && can(c)) : []; if (q.length) { drv = pal; m = q[r() * q.length | 0]; }
      else for (let g = 0; ; g++) { m = r() * G.CARS.length | 0; if (!can(m) || used.includes(m) && left()) continue; if (!OF) break; const w = OF[m].filter(k => g > 200 ? !out.some(o => o.drv === k) : free(k)); if (w.length) { drv = w[r() * w.length | 0]; break; } }
      const twin = used.includes(m); used.push(m); t = drv ? D[drv].type : T[(i + (seed || 0)) % 4]; pal = drv && D[drv].T.pal && r() < 0.6 ? D[drv].T.pal : null;
      out.push({ id: m, drv, color: twin ? ["#c30f18", "#1f3d9a", "#1c8a45", "#e8b81e", "#7a3cae", "#e87a1c"][i % 6] : null, name: drv ? D[drv].jp : G.CAR_JP ? G.CAR_JP[m] : "", spec: G.specOf ? G.specOf(m) : G.carSpec(G.CARS[m]), ai: { type: t, drv, skill: base + (r() - 0.5) * 0.05 + (drv ? D[drv].sk || 0 : t === "run" ? 0.015 : t === "solid" ? -0.015 : 0), mood: [0.6, 1, 1.35][level] } });
    }
    return out;
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
