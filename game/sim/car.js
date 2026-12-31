// game/sim/car.js - 車の動き（描画に依存しない。同じ入力なら必ず同じ結果になる）
// yaw＝車の向き（前＝[sin,cos]）。右に曲がると yaw は減る
// 走りの考え方
//   グリップ走行 … 速いほど大きくしか曲がれない。ハンドルを切り続けると少し失速する
//   ドリフト     … ブレーキ＋ハンドルで始まる。小さく曲がれてバッテリーがたまるが、速度は落ちていく
//   ブースト     … バッテリーを使って加速・最高速アップ
(function (G) {
  const T = G.TUNING = {
    gravity: 21, brake: 24, coast: 2.6, minRadius: 3.0, steerRate: 9, yawResponse: 13, latDamp: 13,
    driftStartSpeed: 7, driftScrub: 7.5, driftCharge: 5.2, boostUse: 27, boostTop: 1.3, boostAcc: 1.9, cornerScrub: 3.2, airYaw: 1.5,
    tackCost: 16, tackTime: 0.24, tackSide: 8.6, tackPush: 5.5, tackWait: 0.55, spinTime: 0.85,
  };
  // 性能（1〜9）→ 走りの数値
  // サスペンションが路面で効く分。soak=吸い込み（荒れた道で速い） flat=ふんばり（固く平らな道で曲がる） belly=腹をこする（荒れた道で遅い）
  //   どれも0なら1倍。g=曲がる力 v=最高速と加速
  const RUF = { dirt: 0.7, stone: 0.5, snow: 0.8, grass: 1, sand: 1, mud: 1, deep: 1 }, FLT = { asphalt: 1, concrete: 1, carpet: 1, tatami: 1, steel: 0.8, wood: 0.6, stone: 0.3 };
  G.susG = (S, n) => 1 + (S.soak * 0.05 - S.belly * 0.04) * (RUF[n] || 0) + S.flat * (FLT[n] || 0); G.susV = (S, n) => 1 + (S.soak * 0.018 - S.belly * 0.01) * (RUF[n] || 0) + (S.flat * 0.13 - Math.max(0, S.soak) * 0.009) * (FLT[n] || 0);
  // 弾んだときに、ハンドルを取られる強さ（＋で左へ −で右へ、向きが回る速さ）。サスが合わない車（hop）が、斜めに降りたときだけ取られる
  //   slip＝進む向きと車の向きの差。6度までは「まっすぐ」で、まったく取られない。22度でいちばん強い。車が斜めになっている側へ、さらに回る
  //   強く弾むほど、軽いほど大きい。吸い込みのよいサスは小さい
  const STRAIGHT = 0.105, CROOKED = 0.384; G.crook = (slip) => Math.max(0, Math.min(1, (Math.abs(slip) - STRAIGHT) / (CROOKED - STRAIGHT)));
  G.hopKick = (c, S, hit, slip) => S.hop > 0.05 ? Math.sign(slip) * G.crook(slip) * Math.min(1, S.hop / 0.25) * Math.min(1.4, 0.55 + hit * 0.075) * G.heft(S).air * (1 - 0.6 * Math.max(0, Math.min(1, S.soak))) * (c.hops > 1 ? 1.5 : 3.3) : 0;
  // 重さが走りに効く分。中量級（重さ1.1）はすべて1で、軽いと左右の反対側へ動く。部品とおもりで変わった重さも効く
  //   stop=ブレーキと惰性の効き turn=曲がり始めの速さ slip=曲がるときに外へ流れる分 jump=飛び出し air=空中の向き変え wind=横風 rough=悪路の押し切り lag=曲がり始めの遅れ（秒）
  const HF = new WeakMap(), HREF = 1.1; G.heft = function (S) {
    let q = HF.get(S); if (q && q.w === S.weight) return q; const h = Math.max(0.8, Math.min(1.4, (S.weight || HREF) / HREF)), turn = h ** -2.4;
    q = { w: S.weight, h, stop: h ** -0.8, turn, slip: Math.max(0, h - 1) * 1.2, jump: h ** -0.55, air: 1 / h, wind: h ** -1.2, rough: (h - 1) * 0.35, lag: (1 / turn - 1) / T.yawResponse }; HF.set(S, q); return q;
  };
  // 水たまりで、タイヤが水に浮く量（0〜1）。速いほど浮き、浮くと曲がれず止まれない。重い車と、雨に強いタイヤは浮きにくい
  G.aqua = (S, v) => G.smooth01((v - (11.4 + (0.3 - S.skid) * 4.5 + (G.heft(S).h - 1) * 6)) / 5.5); const FLOAT = 0.74; G.aquaGrip = (S, v) => 1 - FLOAT * G.aqua(S, v);
  G.turboT = (c) => Math.min(1.7, 0.42 + c.driftLen / 33);      // ドリフトターボ：いま離すと、何秒飛び出すか
  G.carSpec = function (d) {
    return { vmax: 15.2 + d.speed * 0.26, acc: 9.2 + d.accel * 0.62, brake: 0.8 + d.brake * 0.04, rough: 0.35 + d.offroad * 0.065, grip: 17.5 + d.handling * 0.85, drift: 21.5 + d.handling * 0.7, weight: 0.8 + d.durability * 0.05, power: 0.8 + d.attack * 0.035,
      charge: 1, use: 1, bst: 1, tough: 1, push: 1, tyre: null, hop: 0, hopBy: 1, bog: 0, skid: 0, iceSkid: 0, whee: 0, soak: 0, flat: 0, belly: 0 };   // たまりやすさ・ブーストの減り・ブーストの強さ・頑丈さ・押す力・タイヤ（路面ごとの食いつき）
  };
  G.newCar = function (spec) {
    return { spec, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, om: 0, steer: 0, drift: 0, B: 0, driftT: 0, driftLen: 0, driftBat: 0, cellT: 0, ground: true, air: 0, battery: 40, boosting: false, surf: "dirt",
      hp: 100, inv: 0, shove: 0, spinT: 0, spinDir: 0, jam: 0, flat: 0, tackT: 0, tackDir: 0, tackCd: 0, free: 0, draft: 0, rubber: 1, shield: 0, soft: 0, skidT: 0, skidCd: 0, skidDir: 1, load: 0, sunk: 0, aq: 0, inW: 0, spray: 0, whT: 0, whOk: 1, hops: 0, pops: 0, wade: 0, burn: 0, regen: 0, flap: 0, flapS: 0, wind: 0, run: 0, gearN: 0, shiftT: 0, turCd: 0, res: 1, resLap: -1, over: null, tilt: 0, dead: 0, clock: 0,
      loc: { i: 0, s: 0, lat: 0 }, prog: 0, lap: 0, pitch: 0, roll: 0, slope: 0, side: 0, bank: 0, speed: 0, u: 0, slip: 0, phi: 0, bump: 0, ev: [] };
  };
  G.placeCar = function (c, tr, s, lat) {
    const p = tr.at(s, lat || 0);
    Object.assign(c, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, yaw: p.dir, om: 0, steer: 0, drift: 0, B: 0, ground: true, air: 0 });
    tr.locate(c.x, c.z, null, c.loc);
  };

  // タックル：ハンドルを切っていれば横へ体当たり、まっすぐなら前へ突進。バッテリーを使う
  G.tackle = function (c, steer) {
    if (!c.ground || c.tackT > 0 || c.tackCd > 0 || c.spinT > 0 || c.battery < T.tackCost || c.speed < 3) return false;
    c.battery -= T.tackCost; c.tackT = T.tackTime; c.tackCd = T.tackTime + T.tackWait; c.tackDir = Math.abs(steer) > 0.25 ? Math.sign(steer) : 0; c.drift = 0;
    if (!c.tackDir) { c.vx += Math.sin(c.yaw) * T.tackPush; c.vz += Math.cos(c.yaw) * T.tackPush; }
    c.ev.push(["tackle", c.tackDir]); return true;
  };

  // inp: { thr 0〜1, brk 0〜1, steer -1〜1（右が正）, boost }
  G.stepCar3 = function (c, inp, tr, dt) {
    // 受けた影響の残り時間：shove=押されて踏ん張れない spinT=スピン jam=混信 flat=パンク free=タダのブースト
    // 川に落ちた：しばらく流されて、向こう岸へもどる
    if (c.wade > 0) {
      c.clock += dt; c.wade -= dt; c.vx = c.vy = c.vz = c.speed = 0; c.ground = false; c.air = 0; c.inv = 0.5; c.pitch = 0.25 * Math.sin(c.clock * 5); c.roll = 0.3 * Math.sin(c.clock * 3.7);
      if (c.wade <= 0) { const f = c.over, s0 = c.loc.s, s = (f.s0 + f.up + f.span + f.down * 0.7) % tr.len, b = Math.max(c.battery, 20); let d = s - s0; if (d < -tr.len / 2) d += tr.len; G.placeCar(c, tr, s, Math.max(-2.5, Math.min(2.5, c.loc.lat))); c.prog += d; c.battery = b; c.vx = Math.sin(c.yaw) * 7; c.vz = Math.cos(c.yaw) * 7; c.speed = 7; c.inv = 1.5; c.over = null; c.pitch = c.roll = 0; c.wade = 0; if (c.spec.cata) c.free = 1.2; c.ev.push("refloat"); }
      return;
    }
    c.clock += dt; for (const k of ["inv", "shove", "spinT", "jam", "flat", "tackT", "tackCd", "free", "shield", "soft", "skidT", "skidCd", "whT", "spray", "inW", "shiftT", "turCd", "cellT"]) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt);
    if (c.jam > 0) inp = Object.assign({}, inp, { steer: Math.max(-1, Math.min(1, inp.steer * 0.5 + Math.sin(c.clock * 11) * 0.3)) });
    if (c.spinT > 0) inp = { thr: 0, brk: 0, steer: 0, boost: false };
    const S = c.spec, H = G.heft(S), sf = tr.surf(c.surf), rough = (k) => k >= 1 ? k : k + (1 - k) * (S.rough - 0.35) * 0.9, press = (k) => k >= 1 ? k : Math.min(1, k + (1 - k) * (S.rough + H.rough - 0.35) * 0.9);   // 悪路に強い車は落ち込みが小さい
    // 前輪が浮いているあいだは、ほとんど曲がれない
    if (c.whT > 0) inp = Object.assign({}, inp, { steer: inp.steer * 0.3 });
    c.steer += Math.max(-T.steerRate * dt, Math.min(T.steerRate * dt, inp.steer - c.steer));
    let sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), u = c.vx * sy + c.vz * cy, w = -c.vx * cy + c.vz * sy;   // u=前後 w=右への横すべり
    const v = Math.hypot(c.vx, c.vz);
    // 電子装備の特性：over=電池が空でも、ボディを削ってブーストを続ける（残り12で止まる）
    const was = c.boosting; c.burn = S.over && c.free <= 0 && inp.boost && inp.thr > 0.1 && c.hp > 12 && (c.boosting ? c.battery <= 0 || c.burn && c.battery < 25 : c.battery <= 6) ? 1 : 0; c.boosting = c.burn > 0 || c.free > 0 || (!!inp.boost && c.battery > 0 && (c.boosting || c.battery > 6) && inp.thr > 0.1);
    if (c.burn) c.hp = Math.max(12, c.hp - 8.5 / S.tough * dt); else if (c.boosting && c.free <= 0) c.battery = Math.max(0, c.battery - T.boostUse * S.use * dt);
    // rescue=使い切った瞬間に、電池が3分の1ほどもどる。1周に1回（周が変わると、また使える）
    if (S.rescue) { const lap = Math.max(0, Math.floor(c.prog / tr.len)); if (!c.res && lap > c.resLap) c.res = 1; if (c.res && inp.boost && inp.thr > 0.1 && c.free <= 0 && c.battery <= (c.boosting ? 0 : 6)) { c.battery = 36; c.res = 0; c.resLap = lap; c.ev.push("rescue"); } }
    // 前輪が浮く：出足が強すぎる車が、遅い所からブーストや全開で飛び出したとき
    if (S.whee > 0.04 && c.ground && inp.thr > 0.7) { if (v < 2.5) c.whOk = 1; if (c.whT <= 0 && (c.boosting && !was && v < 14 || c.whOk && v > 3 && v < 7)) { c.whT = 0.3 + S.whee * 0.7; c.whOk = 0; c.drift = 0; c.ev.push(["wheelie", c.whT]); } }
    // 砂・泥・深い雪に足をとられる：走り続けるほど沈む。固い路面に出ればもどる
    const soft = c.ground && (c.surf === "sand" || c.surf === "mud" || c.surf === "deep"), s0 = c.sunk; c.sunk = soft && S.bog > 0.06 ? Math.min(1, c.sunk + dt * (c.boosting ? 0.7 : 1.5)) : Math.max(0, c.sunk - dt * 2.5); if (c.sunk > 0.5 && s0 <= 0.5) c.ev.push(["bog", S.bog]);
    // ぬれた道と氷ですべる：速いまま大きくハンドルを切り続けると、後ろが流れる
    // 水たまり：速いまま入ると浮いて、ハンドルもブレーキも効かなくなる。まっすぐなら、速さはあまり落ちない。出てからも少しのあいだ残る
    const pud = c.ground && c.surf === "puddle", af = pud && !c.wade ? G.aqua(S, v) * (S.gyro ? 0.4 : 1) * (S.paddle ? 0.3 : 1) * (S.lift ? 0.5 : 1) : 0; c.aq += (af - c.aq) * Math.min(1, (af > c.aq ? 12 : 3.4) * dt); if (pud) { if (c.inW <= 0) c.ev.push(["water", v, af]); c.inW = 0.35; } if (c.aq < 0.002) c.aq = 0;
    const icy = c.surf === "ice", sl = c.ground ? Math.max(tr.wet && c.aq < 0.15 ? S.skid : 0, icy ? S.iceSkid : 0) : 0;
    if (sl > 0.2 && !S.gyro && !c.drift && c.skidCd <= 0 && c.shove <= 0 && Math.abs(c.steer) > 0.5 && v > 19.5 * (1.12 - 0.5 * sl)) { c.load += dt; if (c.load > 0.22) { c.load = 0; c.skidT = 0.35 + 0.4 * sl; c.skidCd = c.skidT + 1.3; c.skidDir = Math.sign(c.steer); c.ev.push(["skid", sl]); } } else c.load = Math.max(0, c.load - dt * 2);
    // 動く部品：flap=可変ウイング（止まる・曲がるときに立つ） wind=踏み続けた伸び gearN=いまのギア trickle=自然にたまる電池
    let vK = 1, aK = 1, gK = 1, bK = 1;
    if (S.flap) { const up = inp.brk > 0.1 || Math.abs(c.steer) > 0.4 && v > 8, sd = Math.sign(c.steer); if (up && sd && c.flapS && sd !== c.flapS) c.flap = 0; if (up && sd) c.flapS = sd; c.flap = Math.max(0, Math.min(1, c.flap + (up ? 2.5 : -4) * dt)); vK *= 1 + 0.014 * (1 - c.flap); gK *= 1 + 0.085 * c.flap; bK = 1 + 0.35 * c.flap; }
    if (S.bare) gK *= 1 - 0.26 * G.smooth01((v - 11) / 6);
    if (S.windup) { c.wind = inp.thr > 0.85 && inp.brk < 0.05 && c.spinT <= 0 ? Math.min(1, c.wind + dt / 7) : Math.max(0, c.wind - dt * 3); vK *= 1 + 0.054 * c.wind; aK *= 1 + 0.08 * c.wind; }
    if (S.two) { const n = c.gearN ? v < 9.5 ? 0 : 1 : v > 12.6 ? 1 : 0; if (n !== c.gearN) { c.gearN = n; if (inp.thr > 0.3) { c.shiftT = n ? 0.26 : 0.1; c.ev.push(["shift", n]); } } aK *= c.shiftT > 0 ? 0 : n ? 1 : 1.24; vK *= n ? 1.016 : 1; }
    if (S.moon && tr.moon) c.battery = Math.min(100, c.battery + 2.6 * tr.moon * dt);
    if (S.solar && tr.sun) c.battery = Math.min(100, c.battery + 1.2 * tr.sun * dt);
    if (S.trickle) c.battery = Math.min(100, c.battery + S.trickle * dt);
    const bogK = 1 - S.bog * 0.55 * c.sunk, skK = c.skidT > 0 ? 0.55 : 1;
    /* late=ゴールに近いほど速い（c.run＝レースの進み 0〜1） last=傷つくほど速い（残り70から効きはじめ、15で最大） */ const lk = S.last ? G.smooth01((70 - c.hp) / 55) : 0, sv = G.susV(S, c.surf), vmax = S.vmax * vK * (1 + 0.065 * lk) * (S.late ? 0.985 + 0.045 * c.run : 1) * sv * bogK * c.rubber * (1 + 0.055 * c.draft * (S.slip || 1)) * (c.flat > 0 ? 0.72 : 1) * press(pud ? sf.v + (0.985 - sf.v) * c.aq : S.paddle && soft ? sf.v + (1 - sf.v) * 0.45 : sf.v) * (c.boosting ? 1 + (T.boostTop - 1) * S.bst : 1), ty = (S.tyre && S.tyre[c.surf] || 1) * (tr.wet || pud ? S.wet || 1 : 1), acc = S.acc * aK * (1 + 0.2 * lk) * sv * (1 + 0.2 * c.draft * (S.slip || 1)) * press(pud ? sf.a + (0.94 - sf.a) * c.aq : sf.a) * bogK * skK * (c.boosting ? 1 + (T.boostAcc - 1) * S.bst : 1) * ty, grip = gK * (1 - FLOAT * c.aq) * ty * G.susG(S, c.surf) * rough(sf.g) * (1 + c.bank * 0.35) * (1 + c.tilt * 1.15) * (S.df ? 1 + S.df * Math.min(1.6, (v / 18) ** 2) : 1) * skK * (c.flat > 0 ? 0.6 : 1);
    const push = (sp) => sp < vmax ? inp.thr * acc * (1 - (Math.max(0, sp) / vmax) ** 2) : -Math.min(9, (sp - vmax) * 2.4);

    if (c.ground && c.spinT > 0) {                               // スピン：くるっと1回転しながらすべる
      c.drift = 0; c.yaw += c.spinDir * (Math.PI * 2 / T.spinTime) * dt; c.om = 0;
      const k = Math.max(0, 1 - 0.95 * dt); c.vx *= k; c.vz *= k;
    } else if (c.ground) {
      // ドリフトの開始
      if (!c.drift && !c.cl && c.tackT <= 0 && c.shove <= 0 && inp.brk > 0.3 && Math.abs(c.steer) > 0.35 && u > T.driftStartSpeed) { c.drift = Math.sign(c.steer); c.driftT = 0; c.driftLen = 0; c.driftBat = 0; c.B = 0; c.rel = 0; c.phi = Math.atan2(c.vx, c.vz); c.ev.push("drift"); }
      if (c.drift) {
        const d = c.drift, st = c.steer * d;
        c.driftT += dt;
        const want = Math.max(0.16, 0.4 + 0.3 * st + inp.brk * 0.1) * (S.gyro ? 0.76 : 1);
        c.B += (want - c.B) * Math.min(1, 7.5 * dt);
        let phi = Math.atan2(c.vx, c.vz), A = S.drift * grip * Math.max(0.12, 0.6 + 0.52 * st + inp.brk * 0.12);
        phi -= d * A / Math.max(6, v) * dt;
        const nv = Math.max(0, v + (push(v) * 0.92 - T.driftScrub * c.B * c.B * (S.gyro ? 3.9 : 2.1) - inp.brk * 9) * dt);
        c.vx = Math.sin(phi) * nv; c.vz = Math.cos(phi) * nv;
        const ny = phi - d * c.B; c.om = -G.wrapPi(ny - c.yaw) / dt; c.yaw = ny;
        const gain = Math.max(0, c.B - 0.2) * nv * T.driftCharge * S.charge * (S.regen ? 0.5 : 1) * dt; c.driftLen += gain;
        if (!S.dturbo) { const b0 = c.battery; c.battery = Math.min(100, b0 + gain); c.driftBat += c.battery - b0; }   // driftBat=実際に増えた分（満タンであふれた分は数えない）
        // 終わり：遅くなった・逆にハンドルを切った・しばらくハンドルを戻した（一瞬ゆるめただけでは切れない）
        c.rel = st < 0.12 && inp.brk < 0.3 ? (c.rel || 0) + dt : 0;
        if (nv < 5.5 || c.shove > 0.05 || c.rel > 0.2 || (st < -0.35 && c.driftT > 0.12)) {
          // dturbo=自分で終えたドリフトの長さのぶん、飛び出す（途切れたとき・短いとき・出した直後は出ない）
          if (S.dturbo && c.driftT > 0.45 && c.turCd <= 0 && nv >= 5.5 && c.shove <= 0.05 && !c.cl) { const t = G.turboT(c); c.free = Math.max(c.free, t); c.turCd = t + 0.5; c.ev.push(["dturbo", t]); }
          c.drift = 0; c.ev.push("driftEnd");
        }
      } else {
        let a = push(u);
        if (inp.thr < 0.05 && Math.abs(u) > 0.05) a = -Math.sign(u) * Math.min(Math.abs(u) / dt, T.coast * H.stop * sf.drag);
        if (inp.brk > 0.05) a = u > 0.4 ? -inp.brk * T.brake * S.brake * bK * H.stop * grip : (u > -4.5 ? -inp.brk * 7 : 0);
        // regen=ブレーキと惰性、下り坂の勢いを、電池にもどす
        c.regen = S.regen && u > 3 ? ((inp.brk > 0.05 ? inp.brk * 46 : inp.thr < 0.05 ? 16 : 0) + Math.min(14, Math.max(0, -c.slope - 0.03) * 70)) * Math.min(1, u / 12) : 0; if (c.regen) c.battery = Math.min(100, c.battery + c.regen * S.charge * dt);
        a -= Math.sign(u) * T.cornerScrub * c.steer * c.steer * Math.min(1, Math.abs(u) / 10);
        a -= T.gravity * c.slope * 0.55 * (S.coast ? c.slope > 0 ? 0.3 : 1.5 : 1) * (tr.def.steep ? tr.def.steep * Math.max(0.85, Math.min(1.25, S.weight / 1.1)) : 1);      // 急坂のコースでは、坂がきつく効く。重い車は登りで苦しく、下りで速い
        u += a * dt;
        const A = S.grip * grip, lim = Math.min(Math.abs(u) / T.minRadius, A / Math.max(1, Math.abs(u))), want = c.steer * lim * Math.sign(u || 1);
        c.om += (want - c.om) * Math.min(1, T.yawResponse * H.turn * dt);
        if (c.tackT > 0 && c.tackDir) w = c.tackDir * T.tackSide * (0.45 + 0.55 * c.tackT / T.tackTime);                    // 横タックル中
        else w -= Math.sign(w) * Math.min(Math.abs(w), Math.min(Math.abs(w) * T.latDamp, A * 2.2) * (c.shove > 0 ? S.gyro ? 0.6 : 0.13 : 1) * dt);   // 押された直後は横へすべる
        if (c.skidT > 0 && c.tackT <= 0) { const q = Math.min(1, c.skidT * 4); w += (-c.skidDir * v * 0.24 * q - w) * Math.min(1, 7 * dt); c.om += c.skidDir * 1.5 * q * dt * 6; }      /* 後ろが外へ流れる */
        // 車が回った分、速度の向きも一緒に回る（グリップしている間）
        c.yaw -= c.om * dt; const vy = c.yaw + c.om * dt * H.slip; sy = Math.sin(vy); cy = Math.cos(vy);      // 重い車は、向きを変えても速度の向きが少し遅れる
        c.vx = sy * u - cy * w; c.vz = cy * u + sy * w;
      }
    } else {
      c.air += dt; c.vy -= T.gravity * dt * (S.thrust && c.boosting ? 0.8 : 1); c.regen = 0;
      // thrust=空中のブーストで前へ伸びる gyro=飛んでいる向きへ、車の向きがそろう
      if (S.thrust && c.boosting && v < S.vmax * 1.45) { c.vx += sy * 15 * dt; c.vz += cy * 15 * dt; }
      if (S.gyro && v > 3 && Math.abs(c.steer) < 0.3) c.yaw += G.wrapPi(Math.atan2(c.vx, c.vz) - c.yaw) * Math.min(1, 5 * dt);
      c.om += (c.steer * T.airYaw * H.air - c.om) * Math.min(1, 3 * dt); c.yaw -= c.om * dt;
      if (c.drift) c.drift = 0;
    }
    c.x += c.vx * dt; c.z += c.vz * dt;

    // コース上の位置と周回
    const old = c.loc.s; tr.locate(c.x, c.z, c.loc.i, c.loc);
    let ds = c.loc.s - old; if (ds > tr.len / 2) ds -= tr.len; if (ds < -tr.len / 2) ds += tr.len; c.prog += ds;

    // 柵（パイプ）：外へ向かう速さを消して、すべるように沿わせる
    const L = c.loc, lim = L.half + tr.runoff - 0.55;
    if (Math.abs(L.lat) > lim) {
      const sd = Math.sign(L.lat), nx = -L.tz * sd, nz = L.tx * sd, over = Math.abs(L.lat) - lim;   // n＝外向き
      c.x -= nx * over; c.z -= nz * over; L.lat = lim * sd;
      const vn = c.vx * nx + c.vz * nz;
      if (vn > 0) {
        const wk = S.slide ? 0.12 : 1; c.vx -= nx * vn * (S.slide ? 1.04 : 1.22); c.vz -= nz * vn * (S.slide ? 1.04 : 1.22);
        // せり合い中は柵をこすっても失速しにくい
        const keep = c.cl ? 1 - 0.12 * dt : 1 - (Math.min(0.4, vn * 0.035) * (c.soft > 0 ? 0.35 : 1) + 0.35 * dt) * wk; c.vx *= keep; c.vz *= keep;
        // 車の向きを柵に沿わせる
        const along = Math.atan2(L.tx, L.tz), back = Math.cos(c.yaw - along) < 0, diff = G.wrapPi((back ? along + Math.PI : along) - c.yaw);
        c.yaw += diff * Math.min(1, vn * 0.06) * Math.max(0, Math.min(1, (v - 5) / 5));   // 遅いときは沿わせない（ハンドルで抜け出せるように）
        if (vn > 1.2) c.ev.push(["wall", vn, sd]);
        if (vn > 4) c.drift = 0;
      }
    }

    // 分岐の島：近い側へ押し出し、島に沿ってすべらせる
    const isl = tr.isles.length ? tr.isleAt(L.s) : null;
    if (isl && isl.w > 0 && Math.abs(L.lat - isl.c) < isl.w + 0.5 && c.y < tr.height(L.s, L.lat) + 0.9) {
      const sd = Math.sign(L.lat - isl.c) || 1, want = isl.c + sd * (isl.w + 0.5), mv = want - L.lat, nx = L.tz * sd, nz = -L.tx * sd;   // n＝島へ向かう向き
      c.x += -L.tz * mv; c.z += L.tx * mv; L.lat = want;
      const vn = c.vx * nx + c.vz * nz;
      if (vn > 0) { c.vx -= nx * vn * 1.15; c.vz -= nz * vn * 1.15; const keep = c.cl ? 1 - 0.12 * dt : 1 - Math.min(0.3, vn * 0.03) - 0.3 * dt; c.vx *= keep; c.vz *= keep; if (vn > 1.2) c.ev.push(["wall", vn, -sd]); if (vn > 4) c.drift = 0; }
    }
    // 加速パネルと横風
    if (c.ground && tr.pads.length) { const q = tr.padAt(L.s, L.lat); if (q && q.cell) { if (c.cellT <= 0) { const b0 = c.battery; c.battery = Math.min(100, b0 + q.cell); c.ev.push(["cell", c.battery - b0]); } c.cellT = 0.4; } else if (q) { if (c.free < 0.2) c.ev.push("pad"); c.free = Math.max(c.free, q.t || 0.7); } }
    // 傾いたカーブの高い所（外側）を速く走ると、バッテリーがたまる
    c.high = 0; if (c.tilt > 0.12 && c.ground && c.speed > 12) { const q = tr.tilts.find(f => tr.into(f, L.s) >= 0); if (q && -q.sd * L.lat / L.half > 0.36) { c.high = 1; c.battery = Math.min(100, c.battery + 26 * dt); } }
    if (tr.winds.length) { const q = tr.windAt(L.s); if (q) { const k = q[2] * (c.ground ? 0.55 : 1) * H.wind * dt; c.vx += q[0] * k; c.vz += q[1] * k; if (c.ground) { c.x += q[0] * k * 0.12; c.z += q[1] * k * 0.12; } } }

    // 地面とジャンプ
    const e = 0.5, gap = tr.gaps.length ? tr.gapAt(L.s) : null, gy = tr.height(L.s, L.lat) - (gap ? 5 : 0), fs = L.tx * Math.sin(c.yaw) + L.tz * Math.cos(c.yaw), fl = -L.tz * Math.sin(c.yaw) + L.tx * Math.cos(c.yaw);
    if (gap) { c.over = gap; if (c.ground) { c.ground = false; c.air = 0; c.ev.push("takeoff"); } }
    // 川に落ちた（水面より下）、または向こう岸の壁にぶつかった
    if (c.over && !c.ground && (gap ? c.y < gy + 5 - c.over.h - 0.9 : c.y < gy - 0.8)) { c.wade = 1.35; c.y = tr.lerpAt(tr.y, L.s) - 1.75; c.drift = 0; c.boosting = false; c.ev.push(["splash", c.speed]); return; }
    if (c.ground) {
      const vyG = (gy - c.y) / dt;                                 // 地面に沿ったときの上下の速さ
      const fall = c.vy - T.gravity * dt;
      if (vyG < fall - (tr.moguls.length && tr.mogulAt(L.s) ? 0.1 : 1.2) && c.vy > 0.8) { c.ground = false; c.air = 0; c.vy = fall * (tr.gaps.length ? Math.max(0.98, H.jump) : H.jump); c.y += c.vy * dt; c.ev.push("takeoff"); }
      else { c.vy = Math.max(-12, Math.min(12, vyG)); c.y = gy; }
    } else {
      c.y += c.vy * dt;
      if (c.y <= gy) {
        const g2 = tr.height(L.s + 0.4 * fs, L.lat + 0.4 * fl), slope = (g2 - gy) / 0.4, sp = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw), hit = slope * sp - c.vy;
        const slip = v > 1 ? G.wrapPi(Math.atan2(c.vx, c.vz) - c.yaw) : 0, ang = Math.abs(slip), clean = ang < (S.gyro ? 0.55 : 0.3);
        c.ev.push(["land", hit, c.air, clean]);
        // デコボコ：こぶの下り側や谷へきれいに降りると「ポン！」と前へ出る。続けるほど強い（4連で頭打ち）。上り側では少し失速するだけ
        const mg = tr.moguls.length ? tr.mogulAt(L.s) || tr.mogulAt(L.s - 7) : null; if (mg && c.air > 0.1) {
          if (clean && slope < 0.05 + 0.12 * S.soak) { c.pops = Math.min(9, c.pops + 1); const up = v < vmax * 1.06 ? (0.65 + 0.3 * Math.min(4, c.pops)) * (1 + 0.9 * S.soak) * (1 - 0.7 * S.belly) : 0; if (v > 1) { c.vx *= 1 + up / v; c.vz *= 1 + up / v; } c.battery = Math.min(100, c.battery + 1.5 * S.charge); c.ev.push(["pop", c.pops]); }
          else if (slope > 0.1) { c.pops = 0; const k = 1 - 0.025 * (1 - 0.6 * S.soak) - 0.03 * S.belly; c.vx *= k; c.vz *= k; }
        }
        if (!mg && c.air > 0.3 && clean) c.battery = Math.min(100, c.battery + Math.min(16, c.air * 18) * S.charge * (S.stab ? 1.4 : 1) * (S.spring || 1) * (S.hop > 0.05 ? 0.5 : 1));   // きれいな着地でバッテリー回復
        if (S.stab) { /* ジャンプ用ウイング：失速しない */ } else if (!clean) { const k = mg ? 0.95 : 0.85; c.vx *= k; c.vz *= k; } else if (hit > 9) { c.vx *= 0.95; c.vz *= 0.95; }
        // サスの吸い込み：着地の勢いを前へ逃がす。腹をこする車は、大きな着地で失速する
        if (!mg && c.air > 0.25 && clean && (S.soak || S.belly)) { const k = 1 + (v < vmax * 1.06 ? S.soak * 0.05 * Math.min(1, c.air / 0.7) : 0) - (hit > 3 ? S.belly * 0.035 : 0); c.vx *= k; c.vz *= k; }
        c.y = gy; c.vy = Math.max(0, slope * sp); c.ground = true; c.bump = hit;
        // サスが合わないと、はね返る（浮いているあいだは曲がれず、加速もできない）
        if (hit > 4.2 && S.hop > 0.05 && c.hops < 4) { c.hops++; c.vy = Math.max(0, slope * sp) + Math.min(6.4, hit * S.hop * 1.2 + 1.3); c.y += 0.02; c.ground = false; c.air = 0; c.vx *= 0.985; c.vz *= 0.985; const kick = G.hopKick(c, S, hit, slip) * (S.gyro ? 0.12 : 1); c.om = Math.max(-3.4, Math.min(3.4, c.om + kick)); c.ev.push(["hop", c.hops, S.hopBy, kick]); } else c.hops = 0;
      }
    }
    c.surf = tr.surface(L.s, L.lat, tr.now); if (c.pops && !tr.mogulAt(L.s)) c.pops = 0;
    // 地面の傾き（前後・左右）
    if (c.ground) {
      const f1 = tr.height(L.s + e * fs, L.lat + e * fl), f0 = tr.height(L.s - e * fs, L.lat - e * fl), r1 = tr.height(L.s - 0.4 * fl, L.lat + 0.4 * fs), r0 = tr.height(L.s + 0.4 * fl, L.lat - 0.4 * fs);
      c.slope = (f1 - f0) / (2 * e); c.side = (r1 - r0) / 0.8;
      c.over = null; c.tilt = tr.tilts.length ? tr.tiltAt(L.s) : 0; const k = tr.lerpAt(tr.curv, L.s); c.bank = c.tilt ? 0 : Math.max(0, c.side * -Math.sign(k)) * Math.min(1, Math.abs(k) * 20);
      c.pitch = Math.atan(c.slope) + (c.whT > 0 ? Math.min(1, c.whT * 5) * 0.38 : 0); c.roll = Math.atan(c.side);
    } else { c.pitch += (Math.atan2(c.vy, Math.max(6, v)) * 0.7 - c.pitch) * Math.min(1, 4 * dt); c.roll *= 1 - 2 * dt; c.slope = 0; c.bank = 0; }
    c.speed = Math.hypot(c.vx, c.vz); c.u = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw);
    c.slip = c.speed > 1 ? Math.abs(G.wrapPi(Math.atan2(c.vx, c.vz) - c.yaw)) : 0;
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
