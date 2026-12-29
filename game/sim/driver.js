// game/sim/driver.js - CPUの走り。コースごとに走行ラインを1回だけ計算し、曲がり具合から出してよい速さを決める
//   性格： run=逃げ（きれいに速く走る） hunt=差し（後ろについて直線で抜く） smash=壊し屋（体当たりを狙う） solid=堅実（無理をしない）
//   分岐の島があるコースでは、ラインを2本つくる（0＝安全な側、1＝近道の側）。c.route でどちらを走るか決める
(function (G) {
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  // その場所で走ってよい横位置の範囲。島の前後では、選んだ側だけにせばめる
  function lanes(tr, i, route) {
    let lo = -(tr.half[i] - 1.15), hi = -lo; const q = tr.isles.length ? tr.isleAt(i * tr.ds, 4) : null;
    if (q) { const sd = route ? q.f.short || 1 : -(q.f.short || 1), w = Math.max(q.w, q.d < 0 || q.d > q.f.len ? 0.2 : 0.6) + 1.05; if (sd > 0) lo = Math.max(lo, Math.min(hi, q.c + w)); else hi = Math.min(hi, Math.max(lo, q.c - w)); }
    return [lo, hi];
  }
  // 走行ライン：道幅の中で曲がりがゆるくなるように、横位置を少しずつならす
  G.racingLine = function (tr, route) {
    route = tr.isles.length && route ? 1 : 0; tr.lines = tr.lines || []; if (tr.lines[route]) return tr.lines[route];
    const N = tr.N, lat = new Float64Array(N), I = tr.I, X = (i) => tr.x[i] - tr.tz[i] * lat[i], Z = (i) => tr.z[i] + tr.tx[i] * lat[i], lo = new Float64Array(N), hi = new Float64Array(N);
    for (let i = 0; i < N; i++) { const q = lanes(tr, i, route); lo[i] = q[0]; hi[i] = q[1]; lat[i] = (q[0] + q[1]) / 2; }
    for (const st of [16, 8, 4, 2]) for (let it = 0; it < 220; it++) for (let i = 0; i < N; i++) {
      const a = I(i - st), b = I(i + st), mx = (X(a) + X(b)) / 2 - tr.x[i], mz = (Z(a) + Z(b)) / 2 - tr.z[i], want = -mx * tr.tz[i] + mz * tr.tx[i];
      lat[i] = cl(lat[i] + (want - lat[i]) * 0.55, lo[i], hi[i]);
    }
    const curv = new Float64Array(N);
    for (let i = 0; i < N; i++) { const a = I(i - 3), b = I(i + 3), d1 = Math.atan2(X(i) - X(a), Z(i) - Z(a)), d2 = Math.atan2(X(b) - X(i), Z(b) - Z(i)), l = (Math.hypot(X(i) - X(a), Z(i) - Z(a)) + Math.hypot(X(b) - X(i), Z(b) - Z(i))) / 2 || 1; curv[i] = -G.wrapPi(d2 - d1) / l; }
    const sm = curv.map((_, i) => { let s = 0; for (let k = -2; k <= 2; k++) s += curv[I(i + k)]; return s / 5; });
    const g = new Float64Array(N); for (let i = 0; i < N; i++) g[i] = tr.surf(tr.surface(i * tr.ds, lat[i])).g;      // ライン上の路面のすべりやすさ
    return tr.lines[route] = { lat, curv: sm, lo, hi, g, sf: Array.from({ length: N }, (_, i) => tr.surface(i * tr.ds, lat[i])) };
  };
  // skill＝速さの余裕（1で限界近く）  off＝ラインからずらす量（よける・狙う）
  G.autoDrive = function (c, tr, skill, off) {
    const v = Math.max(3, c.speed || 0), S = c.spec, k = skill || 1, L = c.loc, H = G.heft(S), lag = v * H.lag;      /* 重い車ほど、早めに曲がり、早めに止める */
    if (tr.isles.length) { const q = tr.isleAt(L.s, 9); if (q && (!c.ai || q.w > 0.3)) c.route = Math.sign(L.lat - q.c) === (q.f.short || 1) ? 1 : 0; }         // 島の横まで来たら、いまいる側を走る
    const ln = G.racingLine(tr, c.route), ahead = 2.6 + v * 0.3 + lag, sA = L.s + ahead;
    let lane = tr.lerpAt(ln.lat, sA);
    // デコボコ：うまい選手はこぶの列のまん中へ、堅実な選手は列の間へ寄る（人の手助けでは動かさない）
    if (c.ai && tr.moguls.length) { const f = tr.mogulAt(L.s + ahead + 7) || tr.mogulAt(sA); if (f) { const h = tr.lerpAt(tr.half, sA), n = f.rows || 3, u = (L.lat / h + 1) / 2 * n, calm = c.ai.type === "solid"; lane = ((calm ? cl(Math.round(u), 1, n - 1) : cl(Math.floor(u), 0, n - 1) + 0.5) / n * 2 - 1) * h; } }
    const p = tr.at(sA, cl(lane + (off || 0), tr.lerpAt(ln.lo, sA) - 0.4, tr.lerpAt(ln.hi, sA) + 0.4));
    const err = G.wrapPi(c.yaw - Math.atan2(p.x - c.x, p.z - c.z)) + (c.drift ? c.drift * c.B : 0), rg = (g) => g >= 1 ? g : g + (1 - g) * (S.rough - 0.35) * 0.9;
    let vt = 99, tight = 0;
    for (let d = 1; d < 30; d += 1.5) { const kk = Math.abs(tr.lerpAt(ln.curv, L.s + d)); if (d < 9) tight = Math.max(tight, kk); if (kk < 0.015) continue; const g = rg(tr.lerpAt(ln.g, L.s + d)) * (S.tyre ? S.tyre[ln.sf[Math.floor((L.s + d) / tr.ds) % tr.N]] || 1 : 1) * (tr.wet ? S.wet || 1 : 1), q0 = S.grip * G.susG(S, ln.sf[Math.floor((L.s + d) / tr.ds) % tr.N]) * g * 0.97 / kk * (tr.tilts.length ? 1 + tr.tiltAt(L.s + d) * 1.05 : 1); let vc = Math.sqrt(S.df ? Math.min(q0 * (1 + S.df * 1.5), q0 / Math.max(0.4, 1 - q0 * S.df / 324)) : q0) * k; if (tr.water.length && !c.bold) { const s2 = L.s + d; if (tr.surface(s2, tr.lerpAt(ln.lat, s2), tr.now) === "puddle") while (vc > 8 && vc * vc > q0 * G.aquaGrip(S, vc) * k * k) vc -= 0.5; } vt = Math.min(vt, Math.sqrt(vc * vc + 2 * 15 * H.stop * (S.airbrk || 1) * Math.min(1, g + 0.1) * Math.max(0, d - 2 - lag))); }
    const now = tr.lerpAt(ln.curv, L.s + 3.5); let steer = cl(err * 2.6, -1, 1), brk = v > vt + 1.3 ? 1 : 0, thr = v < vt ? 1 : 0;
    if (c.drift) { steer = cl(c.drift * 0.12 + err * 1.6, -1, 1); thr = 1; brk = v > vt + 5 ? 1 : 0; }
    else if (k > 0.9 && !S.regen && Math.abs(now) > 0.078 && v > 10.5 && v < 17.5 && Math.sign(err) === Math.sign(now) && Math.abs(err) > 0.1 && c.battery < 92 && !(tr.isles.length && tr.isleAt(L.s, 6))) { steer = Math.sign(now); brk = 1; thr = 1; }     // きついカーブはドリフトで充電
    return { vt, err, tight, steer, thr, brk, boost: tight < 0.03 && Math.abs(err) < 0.16 };
  };

  // 人の操作の手助け：道の向きに車の向きをそろえるだけで、横の位置は動かさない（手をはなしたら、向いている方へまっすぐ走る）
  //   lv 1＝弱：カーブの中だけ少し曲げる。直線では、道とのずれが3度以内のときだけゆっくりそろえる
  //   lv 2＝強：いつも道の向きにそろえ、柵や島に近いときだけ内側へ戻す
  G.laneAssist = function (c, tr, lv) {
    const v = Math.max(3, c.speed || 0), s = c.loc.s, d = 1.5 + v * 0.16, e = G.wrapPi(c.yaw - Math.atan2(tr.lerpAt(tr.tx, s + d), tr.lerpAt(tr.tz, s + d)));
    if (lv === 2) { const ln = G.racingLine(tr, c.route), q = s + d * 2, lo = tr.lerpAt(ln.lo, q), hi = tr.lerpAt(ln.hi, q), out = c.loc.lat < lo ? lo - c.loc.lat : c.loc.lat > hi ? hi - c.loc.lat : 0; return cl(e * 2.4 + cl(out * 0.3, -0.45, 0.45), -1, 1) * 0.85; }
    const bend = G.smooth01((Math.abs(tr.lerpAt(tr.curv, s + d)) - 0.012) / 0.02), near = 1 - G.smooth01((Math.abs(e) * 57.3 - 3) / 1.5);
    return cl(e * 2.6, -1, 1) * Math.max(bend * 0.34, near * 0.8);
  };

  //  risk … 近道を選ぶ割合
  const TYPES = {
    run: { boostAt: 24, avoid: 1.25, tack: 0.12, aim: 0, keep: 18, push: 0.25, hit: 0.012, parry: 0.1, risk: 0.7 }, hunt: { boostAt: 46, avoid: 0.8, tack: 0.4, aim: 0.35, keep: 20, push: 0.75, hit: 0.045, parry: 0.2, risk: 0.5 },
    smash: { boostAt: 58, avoid: 0.15, tack: 1, aim: 1, keep: 16, push: 1, hit: 0.05, parry: 0.22, risk: 0.45 }, solid: { boostAt: 38, avoid: 1.4, tack: 0.06, aim: 0, keep: 40, push: 0.6, hit: 0.018, parry: 0.3, risk: 0.2 },
  };
  G.AI_TYPES = TYPES;
  // その選手のクセ：もとの性格に、選手ごとの上書きを重ねる（data/drivers.js）
  const mix = {}; G.aiTraits = (A) => { const D = A.drv && G.DRIVERS && G.DRIVERS[A.drv]; return D ? mix[A.drv] || (mix[A.drv] = Object.assign({}, TYPES[D.type], D.T)) : TYPES[A.type]; };
  // 直線レース：前にあるパネルと悪い路面を見て、次に走る横の位置を決める。電池が少ない人は充電、多い人は加速を選びやすい
  //   混んでいるパネルはさけ、横へ動く時間が足りないものは選ばない。A.lane＝選んだ位置 A.laneTo＝そこを通りすぎる道のり
  function dragLane(c, race, T) {
    const tr = race.tr, A = c.ai, L = c.loc, s = L.s, H = L.half; if (A.lane == null) { A.lane = L.lat; A.laneTo = 0; }
    if (s < A.laneTo) return A.lane; if (s > tr.goal - 6) return L.lat;
    let row = 1e9; for (const f of tr.pads) if (f.s0 > s + 4 && f.s0 < s + 46) row = Math.min(row, f.s0); if (row === 1e9) { A.lane = L.lat; return A.lane; }
    let best = null; for (const f of tr.pads) {
      if (Math.abs(f.s0 - row) > 4) continue; const m = (f.l0 + f.l1) / 2 * H, w = (f.l1 - f.l0) / 2 * H - 0.5, lat = cl(L.lat, m - w, m + w), mv = Math.abs(lat - L.lat), t = (row - s) / Math.max(6, c.speed); if (mv > t * 4.6 + 0.4) continue;
      let v = f.cell ? 1.5 - c.battery / 62 * (T.boostAt < 30 ? 0.8 : 1) : 1; v -= mv * 0.075; for (const o of race.cars) if (o !== c && o.loc !== L && o.dead <= 0 && Math.abs(o.loc.lat - m) < 1.6 && o.prog > c.prog - 1.5 && o.prog < c.prog + 7) v -= T.aim > 0.5 ? -0.12 : 0.22 * T.avoid; v += (race.rnd() - 0.5) * (0.35 + (1 - A.skill) * 2.4);
      if (!best || v > best[0]) best = [v, lat];
    }
    A.lane = best && best[0] > -0.4 ? best[1] : L.lat; A.laneTo = row + 3;
    // 通り道の悪い路面は、近ければよける
    for (const f of tr.surfs) if (f.l0 != null && f.s0 > s && f.s0 < row && race.rnd() < A.skill) { const a = f.l0 * H - 0.6, b = f.l1 * H + 0.6; if (A.lane > a && A.lane < b && tr.surf(f.to).v < 0.9) { const p = b < H - 1 && (a < -H + 1 || b - A.lane < A.lane - a) ? b : a; if (Math.abs(p - A.lane) < 3) A.lane = p; } }
    return A.lane;
  }
  G.dragLane = dragLane;
  // 1台ぶんの判断。race から周りの車・置き物を見て、操作を返す
  G.aiThink = function (c, race) {
    const tr = race.tr, A = c.ai, T = A.T || (A.T = G.aiTraits(A)), L = c.loc, ally = (o) => T.pal && T.pal === o.drv || c.team >= 0 && c.team === o.team, end = race.last ? race.t > race.last * 4 : c.prog > (race.laps - 1) * tr.len;      // end＝最終周
    // 分岐の手前で、どちらへ行くか決める
    if (tr.isles.length) { const q = tr.isleAt(L.s, 34); if (q && q.d < -10 && A.isle !== q.f) { A.isle = q.f; c.route = race.rnd() < T.risk ? 1 : 0; } else if (!q) A.isle = null; }
    const ln = G.racingLine(tr, c.route), line = tr.lerpAt(ln.lat, L.s + 5), nearIsle = tr.isles.length && tr.isleAt(L.s, 10);
    // せり合い中：性格ごとに、押す・決めにいく・合わせる・抜ける
    if (c.cl) {
      const L0 = c.loc, k = c.cl, me = k.a === c, o = me ? k.b : k.a, adv = me ? k.p : -k.p, pin = k.pin === o, hurt = k.pin === c || (c.hp < 26 && adv < 0), a = G.autoDrive(c, tr, Math.min(0.88, A.skill), 0), os = me ? k.sb : k.sa;
      const flee = T.pal && T.pal === o.drv || T.calm && c.hp < 50 || (A.type === "run" && k.t > 0.8 && adv < 0.1) || (hurt && k.t > 0.5 && A.type !== "smash"), rich = c.battery > G.TUNING.tackCost, m = 0.55 + 0.45 * A.mood;
      let hit = T.hit * m * (adv > 0.12 ? 1.7 : adv > -0.2 ? 0.6 : 0.2) * (pin ? 2.4 : 1) * (A.type === "hunt" && o.battery < 16 ? 2.5 : 1) * (k.t < 0.45 ? 0 : 1); if (os > 0 && race.t - os < 0.12) hit = T.parry * m * 0.55; if (T.pal && T.pal === o.drv) hit = 0; if (T.hurt) hit *= 1 + (1 - c.hp / 100) * 1.6;
      return { steer: a.steer, thr: 1, brk: c.speed > a.vt + 3 ? 0.5 : 0, boost: c.battery > 45 && a.tight < 0.05 && T.push > 0.7, tackle: rich && race.rnd() < hit, tackSteer: 0, push: flee ? -1 : T.push * m * (Math.sign(o.loc.lat - L0.lat) * o.loc.lat > 0 ? 1.15 : 0.75) * (0.8 + 0.4 * Math.sin(c.clock * 2.1 + c.id)), item: false };
    }
    let off = tr.goal ? dragLane(c, race, T) - line : 0, target = null, tackle = 0, tail = null, slip = null, copy = null; const ang = T.hurt ? 1 - Math.max(0, c.hp) / 100 : 0, soft = T.calm && c.hp < 50 ? 1 : 0;      // ang＝傷ついた分の強気 soft＝引いている
    // 仕返し：強く当てた相手を、しばらくねらう
    if (T.grudge) { if (c.hp < (A.hp || 100) - 4 && c.hitBy >= 0) { A.foe = c.hitBy; A.foeT = race.t + 16; } A.hp = c.hp; }
    if (T.pal) { const p = race.cars.find(o => o.drv === T.pal); if (p && p.dead > 0 && p.hitBy >= 0 && p.hitBy !== c.id) { A.foe = p.hitBy; A.foeT = race.t + 16; } } const foe = race.t < A.foeT && !ally(race.cars[A.foe]) ? A.foe : -1;
    for (const o of race.cars) {
      if (o === c || o.dead > 0 || Math.abs(o.y - c.y) > 2.2) continue; let d = o.prog - c.prog; d -= Math.round(d / tr.len) * tr.len; if (Math.abs(d) > 11) continue;
      const side = o.loc.lat - L.lat, rel = c.speed - o.speed, pal = ally(o), mark = foe === o.id || T.focus && o.human || T.lead && o.rank === 0, aim = pal || soft ? 0 : mark ? T.lead ? 0.75 : 1 : T.focus || T.lead ? 0.15 : T.aim + ang * 0.9, tk = pal || soft ? 0 : mark ? T.lead ? 0.6 : 1.1 : T.focus || T.lead ? 0.12 : T.tack + ang * 1.1, shy = Math.max(T.shy || 0, pal ? 0.8 : 0, soft);
      if (T.mimic && o.human && Math.abs(d) < 11) copy = o;
      if (shy && Math.abs(d) < 2.6 && Math.abs(side) < 3.2) off -= (Math.sign(side) || 1) * shy * (3.2 - Math.abs(side)) * 0.75;                  // 並ばれたら離れる
      if (T.block && d < -0.8 && d > -10 && Math.abs(side) < 5.5 && (!tail || d > tail.d)) tail = { d, o };
      if (T.draft && !end && d > 1.6 && d < 10 && Math.abs(side) < 4 && (!slip || d < slip.d)) slip = { d, o };
      if (d > 0.6 && d < 3 + Math.max(0, rel) * 1.1 + 2.5 && Math.abs(side) < 1.5) off += (side > 0 || (side === 0 && c.id % 2) ? -1 : 1) * (1.7 - Math.abs(side)) * T.avoid * (1 - d / 14);      // 前の車をよけて抜く
      if (Math.abs(d) < 1.3 && Math.abs(side) < 3.4 && c.battery > T.keep + 16 && o.inv <= 0 && !nearIsle) {                         // 並んだら横タックル
        const good = d > -0.2 && d < 1.2 ? 1 : 0.45, wall = Math.abs(o.loc.lat) > o.loc.half - 1.6 && Math.sign(o.loc.lat) === Math.sign(side) ? 1.5 : 1;
        if (race.rnd() < tk * good * wall * 0.12 * A.mood) tackle = Math.sign(side);
        if (aim && Math.abs(side) > 0.8) off += Math.sign(side) * 1.5 * aim;                                                // 並んだら自分から寄せていく
      }
      if (aim && d > -2.5 && d < 7 && Math.abs(side) < 5 && (!target || Math.abs(d) < target.d || mark)) target = { d: mark ? 0 : Math.abs(d), o, dd: d, aim };
    }
    if (target && c.battery > 28 && !nearIsle && Math.abs(tr.lerpAt(tr.curv, L.s + 6)) < 0.06) off += cl(target.o.loc.lat - line, -3, 3) * target.aim * (target.dd > 2 ? 0.8 : 0.45);
    const bend = tr.lerpAt(tr.curv, L.s + 6), half = L.half;
    if (tail && !nearIsle && Math.abs(bend) < 0.07) off = cl(tail.o.loc.lat - line, -3.4, 3.4) * T.block;                                     // 後ろの車の前に入る
    if (slip && !nearIsle) off = cl(slip.o.loc.lat - line, -3, 3) * T.draft;                                                                // 前の車の真後ろにつく
    if (copy && !nearIsle && Math.abs(bend) < 0.07) off = cl(copy.loc.lat - line, -3.4, 3.4) * T.mimic;                                       // 人の走る線をまねる
    if (T.wob && !nearIsle) off += Math.sin(c.clock * 1.5 + c.id * 2) * T.wob;
    if (T.wide && !nearIsle && Math.abs(bend) > 0.018) off += cl(-Math.sign(bend) * half * (tr.tilts.length && tr.tiltAt(L.s + 6) > 0.1 ? 0.62 : 0.3) - line, -5, 5) * T.wide * 0.8;
    // 片側だけの水たまり：慎重な選手は、空いている側へよける
    if (tr.water.length && T.avoid > 1 && !nearIsle) for (const e of [16, 11, 7]) { const s2 = L.s + e, w = tr.waterAt(s2, line + off, tr.now); if (!w || w.l0 == null) continue; const h = tr.lerpAt(tr.half, s2), a = w.l0 * h - 0.9, b = w.l1 * h + 0.9, m = h - 1.1; if (a > -m && (b > m || line + off - a < b - line - off)) off = a - line; else if (b < m) off = b - line; break; }
    c.bold = A.type === "smash" ? 1 : 0;
    for (const h of race.traps) { let d = h.prog0 - (c.prog % tr.len + tr.len) % tr.len; if (d < 0) d += tr.len; if (d < 12 && Math.abs(h.lat - (line + off)) < 1.6 && h.lat !== undefined) off += h.lat > line + off ? -1.8 : 1.8; }
    if (!c.item) for (const b of race.crates) { if (b.t > 0) continue; let d = b.s - L.s; if (d < 0) d += tr.len; if (d < 15 && d > 1 && Math.abs(b.lat - L.lat) < (T.crate ? 5 : 2.6)) { off += cl(b.lat - (line + off), -2, 2) * 0.9; break; } }
    if (A.err && !nearIsle) off += Math.sin(c.clock * 1.1 + c.id * 3) * 1.6 * A.err;      // err＝運転の荒さ（0〜1）：ふらつき、アクセルをゆるめ、ブーストを使い残す
    A.off += (tr.goal ? cl(off, -7, 7) - A.off : cl(off, -4, 4) - A.off) * 0.16;
    const lap = tr.goal ? Math.floor(c.prog / tr.goal * 3) : Math.floor(c.prog / tr.len), a = G.autoDrive(c, tr, A.skill + (T.late ? (lap < 1 ? -0.13 : lap > 1 ? 0.06 : 0) : 0), A.off), gapAhead = c.rank > 0 ? race.order[c.rank - 1].prog - c.prog : 99;
    const at = T.late && lap < 1 ? 96 : T.last ? end ? 9 : T.last : T.first ? c.prog < (tr.goal ? tr.goal / 2 : tr.len) ? 7 : T.boostAt : A.type === "hunt" && gapAhead < 9 ? 14 : T.boostAt;
    if (A.err) { const w = c.clock * 0.35 + c.id * 0.37; if (a.tight > 0.02) a.thr = Math.min(a.thr, 1 - 0.55 * A.err); if (w - Math.floor(w) < A.err * 0.32) { a.thr = 0; a.boost = false; } }      // ときどきアクセルを離してしまう
    const use = c.battery > at + (A.err || 0) * 30 || (c.boosting && c.battery > (T.late && lap < 1 ? 80 : T.last && !end ? T.last - 22 : T.first && c.prog > tr.len ? 34 : T.keep * 0.6));
    // ドリフト好き：ゆるめのカーブでも、すべらせて曲がる
    if (T.slide && !c.drift && c.ground && !nearIsle && c.battery < 94 && c.speed > 10 && c.speed < 18) { const w = tr.lerpAt(ln.curv, L.s + 3.5); if (Math.abs(w) > 0.055 && Math.sign(a.err) === Math.sign(w) && Math.abs(a.err) > 0.06) { a.steer = Math.sign(w); a.brk = 1; a.thr = 1; } }
    let item = false;
    if (c.item) {
      A.hold += 1 / 30; const n = (lo, hi, w) => race.cars.some(o => { if (o === c || o.dead > 0) return false; const d = o.prog - c.prog; return d > lo && d < hi && Math.abs(o.loc.lat - L.lat) < w; });
      item = A.hold > 0.7 && (c.item === "screws" ? n(-7, -1, 2.2) : c.item === "band" ? n(2, 13, 1.6) && a.tight < 0.05 : c.item === "shield" ? n(-4, 4, 3) : c.item === "cell" ? c.battery < 45 && a.tight < 0.03 : c.item === "noise" ? n(0, 12, 9) : c.hp < 62);
      if (A.hold > (T.quick ? 0.9 : 9)) item = true; if (T.hoard && !end) item = c.item === "tape" && c.hp < 30; if (item) A.hold = 0;
    }
    return { steer: a.steer, thr: a.thr, brk: a.brk, boost: a.boost && use && c.speed < a.vt - 1, tackle: tackle !== 0, tackSteer: tackle, item };
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
