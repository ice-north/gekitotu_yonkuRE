// src/race/car.js - 車の状態と物理
// 人間もCPUも同じ ctrl（accel / brake / steer(-1〜1) / item / special）で動かす
(function (G) {
  let nextId = 0;

  // 路面ごとの [加速・最高速の倍率, 旋回の倍率, 慣性の効き（小さいほど滑る）]
  function surfaceParams(c, surface) {
    switch (surface) {
      case "offroad": return [0.5 + c.offroadRate * 0.5, 0.85, 0.11];
      case "ice":     return [0.92, 0.75, 0.07];
      case "grass":   return [0.45, 0.7, 0.08];
      case "air":     return [1.0, 0.35, 0.02];
      default:        return [1.0, 1.0, 0.16];
    }
  }

  G.createCar = function (carIdx, colorIdx, opts) {
    const d = G.CARS[carIdx];
    return {
      id: nextId++, carIdx, colorIdx, name: d.name,
      human: !!opts.human, player: opts.human ? opts.player : -1,
      x: 0, y: 0, vx: 0, vy: 0, angle: 0, speed: 0,
      spin: 0, kbx: 0, kby: 0,
      hp: G.RULES.maxHp, crashed: 0, invincible: G.RULES.startInvincible,
      trackIdx: 0, trackDist: 0, prog: 0,
      finished: false, finishTime: 0, rank: 0,
      air: 0, airMax: 1, jumpCd: 0,
      item: null, special: 0, specialTime: 0, turbo: 0, star: 0,
      kos: 0, crashes: 0, lastHitBy: null, lastHitTime: -9999, hitCd: {},
      // 性能
      maxSpeed: 1.6 + d.speed * 0.42,
      accelRate: 0.035 + d.accel * 0.016,
      brakeRate: 0.05 + d.brake * 0.015,
      offroadRate: 0.3 + d.offroad * 0.07,
      handleRate: 0.022 + d.handling * 0.0045,
      attack: d.attack, durability: d.durability,
      rubber: 1,
      ctrl: { accel: false, brake: false, steer: 0, item: false, special: false },
      ai: null,
    };
  };

  // 1フレームぶんの移動
  G.stepCar = function (c, race) {
    if (c.finished || c.crashed > 0) return;
    const track = race.track, ctrl = c.ctrl;
    const [fric, turnMul, inertia] = surfaceParams(c, track.surface(c));

    let boost = 1;
    if (c.turbo > 0) boost *= 1.4;
    if (c.specialTime > 0) boost *= 1.3;
    const maxS = c.maxSpeed * fric * boost * c.rubber;

    if (race.countdown > 0) {
      c.speed = 0;
    } else if (ctrl.accel) {
      c.speed += c.accelRate * fric * (c.turbo > 0 || c.specialTime > 0 ? 1.8 : 1);
    } else if (ctrl.brake) {
      c.speed = Math.max(c.speed - c.brakeRate, -c.maxSpeed * 0.35);
    } else {
      c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 0.025);
    }
    if (c.speed > maxS) c.speed = Math.max(maxS, c.speed - 0.08);

    // ハンドル（バックでは逆）
    if (Math.abs(c.speed) > 0.05) c.angle += ctrl.steer * c.handleRate * turnMul * Math.sign(c.speed);

    // スピン（オイル・衝突）
    if (Math.abs(c.spin) > 0.002) {
      c.angle += c.spin;
      c.spin *= 0.92;
    } else c.spin = 0;

    // 慣性：速度ベクトルを向きへ徐々に合わせる
    c.vx += (Math.cos(c.angle) * c.speed - c.vx) * inertia;
    c.vy += (Math.sin(c.angle) * c.speed - c.vy) * inertia;
    c.vx += c.kbx; c.vy += c.kby;
    c.kbx *= 0.82; c.kby *= 0.82;
    if (Math.abs(c.kbx) < 0.01) c.kbx = 0;
    if (Math.abs(c.kby) < 0.01) c.kby = 0;
    c.x += c.vx;
    c.y += c.vy;
    // 横すべり量（進行方向と向きのずれ × 速さ）→ タイヤ痕・煙の強さに使う
    c.slip = Math.abs(Math.sin(Math.atan2(c.vy, c.vx) - c.angle)) * Math.hypot(c.vx, c.vy);

    const p = track.locate(c);

    // ジャンプ台：速いほど長く飛ぶ。空中は壁・車・設置物と当たらない
    if (c.air > 0) {
      c.air--;
      if (c.air === 0) { c.speed *= 0.9; G.fx.dust(c.x, c.y); }
    } else {
      if (c.jumpCd > 0) c.jumpCd--;
      if (p.jump && c.jumpCd <= 0 && c.speed > 1.2) {
        c.airMax = c.air = Math.round(16 + c.speed * 5);
        c.jumpCd = 60;
      }
    }

    track.resolveWall(c);

    if (c.invincible > 0) c.invincible--;
    if (c.turbo > 0) c.turbo--;
    if (c.star > 0) c.star--;
    if (c.specialTime > 0) c.specialTime--;
    else if (race.countdown <= 0) c.special = Math.min(G.RULES.specialMax, c.special + 0.05);
  };

  // 人間の入力 → ctrl
  G.readHumanCtrl = function (c) {
    const p = c.player, I = G.input;
    c.ctrl.accel = I.held(p, "accel");
    c.ctrl.brake = I.held(p, "brake");
    c.ctrl.steer = (I.held(p, "right") ? 1 : 0) - (I.held(p, "left") ? 1 : 0);
    c.ctrl.item = I.pressed(p, "item");
    c.ctrl.special = I.pressed(p, "special");
  };

  // スペシャル（バトルダッシュ）：ゲージ満タンで発動。加速＋体当たり2倍
  G.trySpecial = function (c) {
    if (c.ctrl.special && c.special >= G.RULES.specialMax && c.specialTime <= 0) {
      c.special = 0;
      c.specialTime = G.RULES.specialDuration;
      G.fx.text(c.x, c.y - 30, "BATTLE DASH!", G.FC.YELLOW);
    }
  };
})(window.GAME);
