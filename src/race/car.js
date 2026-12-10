// src/race/car.js - 車の状態と物理
// 人間もCPUも同じ ctrl（accel / brake / steer(-1〜1) / item / special）で動かす
(function (G) {
  let nextId = 0;

  // 路面ごとの [加速・最高速の倍率, 旋回の倍率, 慣性の効き（小さいほど滑る）]
  //   氷に強い（iceGrip）・泥に強い（mudGrip）パーツは、その路面の値を舗装（1, 1, 0.16）へ近づける（0〜1の割合）
  const ROAD = [1.0, 1.0, 0.16];
  const toward = (v, k) => k ? v.map((x, i) => x + (ROAD[i] - x) * k) : v;
  function surfaceParams(c, surface) {
    const pk = c.perks || {};
    switch (surface) {
      case "offroad": return toward([0.5 + c.offroadRate * 0.5, 0.85, 0.11], pk.mudGrip);
      case "ice":     return toward([0.92, 0.75, 0.07], pk.iceGrip);
      case "grass":   return toward([0.45, 0.7, 0.08], pk.mudGrip);
      case "air":     return [1.0, 0.35, 0.02];
      default:        return ROAD.slice();
    }
  }

  G.createCar = function (carIdx, colorIdx, opts) {
    // 性能：ふだんは車データのまま。キャリアモードではパワーアップ込みの値（opts.stats）を使う
    const d = Object.assign({}, G.CARS[carIdx], opts.stats || {});
    const car = {
      stats: d,
      perks: opts.perks || {},          // パーツの特殊能力（キャリア）。CPUや他のモードでは空
      carry: (opts.carry || []).slice(), // 持ち込みアイテム（キャリア）：拾ったアイテムがないとき、アイテムボタンで順に使う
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
      attack: d.attack, durability: d.durability,
      rubber: 1,
      bumpDist: 0,                      // でこぼこ道で次に跳ねるまでの距離
      jumpSkew: 0, rebound: false, wobble: 0, // ジャンプの斜め度・2回目のバウンド中・着地後の不安定時間
      dashTime: 0, dashCd: 0, dashSide: 0, // タックル（体当たりダッシュ）：残り時間・再使用まで・横方向
      dashCharges: (opts.perks && opts.perks.dashMax) || 1,   // ためておけるタックルの回数（ダッシュ回数アップのパーツで2〜3）
      ghosts: [],                       // 残像（タックル・スター・ターボ中）
      slip: 0,                          // 横すべり量（毎フレーム計算。描画が先に来ても困らないよう初期値）
      // 見た目用のサスペンション（ロール＝左右、ピッチ＝前後、ヒーブ＝上下、z＝ジャンプの高さ）
      body: { roll: 0, vRoll: 0, pitch: 0, vPitch: 0, heave: 0, vHeave: 0, z: 0 },
      ctrl: { accel: false, brake: false, steer: 0, item: false, special: false, dash: false },
      ai: null,
    };
    G.applyStats(car);
    if (opts.startSpecial) car.special = G.RULES.specialMax;   // SPドリンク：SPゲージ満タンでスタート
    return car;
  };

  // 性能を車データ＋全体のスピード倍率から計算（フリーランで倍率を変えたときにも呼ぶ）
  G.applyStats = function (c) {
    const d = c.stats || G.CARS[c.carIdx];
    // 最高速の差は控えめ（speed5→9で約11%）。加速の差は広め（低速車の取り柄）
    c.maxSpeed = (3.7 + d.speed * 0.12) * G.SPEED_SCALE;
    c.accelRate = (0.014 + d.accel * 0.02) * G.SPEED_SCALE;
    c.brakeRate = 0.04 + d.brake * 0.02;
    // ブレーキが良いほど、スピンやノックバックから早く立て直せる
    c.spinDecay = 0.93 - (d.brake - 5) * 0.01;
    c.kbDecay = 0.82 - (d.brake - 5) * 0.015;
    if (c.perks && c.perks.stable) { c.spinDecay -= 0.03; c.kbDecay -= 0.08; }   // 安定パーツ：立ち直りが速い
    c.offroadRate = 0.3 + d.offroad * 0.07;
    c.handleRate = 0.022 + d.handling * 0.0045;
  };

  // ===== 見た目用サスペンション（ルールには影響しない） =====
  const clamp = (v, m) => Math.max(-m, Math.min(m, v));

  // 衝撃を加える（roll=右へ、pitch=ノーズアップ、heave=持ち上げ が正）
  G.bump = function (c, roll, pitch, heave) {
    const b = c.body, k = (c.perks && c.perks.bodyRoll) || 1;   // サスペンション：柔らかいほど大きく揺れる（見た目だけ）
    b.vRoll += roll * k; b.vPitch += pitch * k; b.vHeave += heave * k;
  };

  // 着地：サスが沈んで数回バウンド、砂煙、人間なら画面ゆれ
  // 着地。まっすぐ入ったジャンプはきれいに着地、斜めに入ったジャンプは跳ねて乱れる
  function landing(c) {
    const k = c.airMax / 40, s = c.jumpSkew || 0, a = Math.abs(s);
    G.fx.landRing(c.x, c.y, Math.min(1.5, k));
    if (a < 0.15) {
      // きれいな着地：減速が少ない（まっすぐ飛べたご褒美）
      c.speed *= a < 0.08 ? 0.97 : 0.92;
      G.bump(c, (Math.random() - 0.5) * 3 * k, -3 * k, -6 * k);
      if (c.human && G.cam) G.cam.shake(2 + 3 * k);
      c.jumpSkew = 0;
      return;
    }
    // 乱れた着地：斜めの向きへ大きく傾いて弾み、横へ流れて減速、しばらくハンドルが効きにくい
    const fx = Math.cos(c.angle), fy = Math.sin(c.angle);
    const js = c.perks.jumpStable;                  // ジャンプ安定：減速が半分、2回目のバウンドなし
    c.speed *= 1 - 0.35 * a * (js ? 0.5 : 1);
    c.spin += s * 0.12;
    c.kbx += -fy * s * 2.2; c.kby += fx * s * 2.2;
    c.wobble = Math.round((25 + 45 * a) * (c.perks.damper ? 0.35 : 1));   // マスダンパー：グラつきが短い
    G.bump(c, s * 14, -4, -8 * k);
    G.fx.dust(c.x, c.y); G.fx.dust(c.x, c.y);
    if (c.human) { G.fx.text(c.x, c.y - 34, "グラッ!", "#ffb040"); if (G.cam) G.cam.shake(3 + 4 * a); }
    // もう一度小さく跳ねる（2回目のバウンド）。その着地はきれい扱いにならないよう斜め度を残す
    if (!c.rebound && !js) {
      c.rebound = true;
      c.airMax = c.air = Math.round(6 + 10 * a);
      c.jumpSkew = s * 0.4;
    } else { c.rebound = false; c.jumpSkew = 0; }
  }

  function updateBody(c, track, prevAngle) {
    const B = G.BODY, b = c.body;
    let yaw = c.angle - prevAngle;
    while (yaw > Math.PI) yaw -= Math.PI * 2;
    while (yaw < -Math.PI) yaw += Math.PI * 2;
    const speed = Math.abs(c.speed);

    let tRoll, tPitch;
    if (c.air > 0) {
      // 空中：上りはノーズアップ、下りはノーズダウン
      const phase = 1 - c.air / c.airMax;
      b.z = Math.sin(Math.PI * phase) * c.airMax * B.jumpHeight;
      tRoll = (c.jumpSkew || 0) * B.maxRoll * 1.4;   // 斜めに入ると傾いたまま飛ぶ
      tPitch = Math.cos(Math.PI * phase) * 3.5;
    } else {
      b.z = 0;
      // 横G（旋回の速さ×速度）で外側へ傾く。曲がる向きと反対側へ
      tRoll = -yaw * speed * B.roll * (1 + Math.min(c.slip, 3) * 0.25) * ((c.perks && c.perks.bodyRoll) || 1);   // サスで傾き方が変わる
      // 前後G：アクセルでノーズアップ、ブレーキでダイブ（壁・衝突の減速は bump で別に揺らす）
      const ctl = c.ctrl;
      tPitch = ctl.brake && c.speed > 0.5 ? -B.pitch * Math.min(1, c.speed / 2)
        : ctl.accel && c.speed < c.maxSpeed * 0.9 ? B.pitch * 0.6 : 0;
      // 路面の凸凹
      const r = B.rough[track.surface(c)] || 0;
      if (r && speed > 0.5) {
        b.vHeave += (Math.random() - 0.5) * r * speed * 0.5;
        b.vRoll += (Math.random() - 0.5) * r * speed * 0.3;
      }
    }

    b.vRoll += (tRoll - b.roll) * B.stiff - b.vRoll * B.damp;
    b.vPitch += (tPitch - b.pitch) * B.stiff - b.vPitch * B.damp;
    b.vHeave += (0 - b.heave) * B.stiff - b.vHeave * B.damp;
    const sk = Math.max(1, Math.min(1.4, (c.perks && c.perks.bodyRoll) || 1));   // 柔らかいサスは傾きの上限も少し大きい
    b.roll = clamp(b.roll + b.vRoll, B.maxRoll * sk);
    b.pitch = clamp(b.pitch + b.vPitch, B.maxPitch * sk);
    b.heave = clamp(b.heave + b.vHeave, B.maxHeave * sk);
  }

  // 1フレームぶんの移動
  G.stepCar = function (c, race) {
    if (c.finished || c.crashed > 0) return;
    const track = race.track, ctrl = c.ctrl;
    let [fric, turnMul, inertia] = surfaceParams(c, track.surface(c));
    // 乱れた着地の直後：ハンドルが効きにくく、滑りやすい（車体もグラグラ揺れる）
    // リペアキット：HPがじわじわ回復
    if (c.perks.regen && c.crashed <= 0 && c.hp < G.RULES.maxHp) c.hp = Math.min(G.RULES.maxHp, c.hp + c.perks.regen);
    if (c.wobble > 0) {
      const w = Math.min(1, c.wobble / 30);
      turnMul *= 1 - 0.55 * w; inertia *= 1 - 0.5 * w;
      if (c.wobble % 6 === 0) G.bump(c, (Math.random() - 0.5) * 4 * w, 0, 0.8 * w);
      c.wobble--;
    }

    let boost = 1;
    if (c.turbo > 0) boost *= 1.4;
    if (c.specialTime > 0) boost *= 1.3;
    if (c.dashTime > 0) boost *= 1.6;
    const maxS = c.maxSpeed * fric * boost * c.rubber;

    const prevAngle = c.angle;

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
      c.spin *= c.spinDecay;
    } else c.spin = 0;

    // 慣性：速度ベクトルを向きへ徐々に合わせる
    c.vx += (Math.cos(c.angle) * c.speed - c.vx) * inertia;
    c.vy += (Math.sin(c.angle) * c.speed - c.vy) * inertia;
    c.vx += c.kbx; c.vy += c.kby;
    c.kbx *= c.kbDecay; c.kby *= c.kbDecay;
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
      if (c.air === 0) landing(c);
    } else {
      if (c.jumpCd > 0) c.jumpCd--;
      if (p.jump && c.jumpCd <= 0 && c.speed > 1.2) {
        // 速いほど・台が強いほど長く飛ぶ（小0.6〜大1.6）
        // 斜め度：車の向きと台（コース）の向きのずれ。sin で -1〜1（0＝まっすぐ）
        let skew = c.angle - track.dir(c.trackIdx);
        while (skew > Math.PI) skew -= Math.PI * 2;
        while (skew < -Math.PI) skew += Math.PI * 2;
        // ジャンプ安定パーツ：踏み切りの斜めを小さく受け流す
        const s = Math.sin(skew) * (c.perks.jumpStable ? 0.35 : 1), a = Math.abs(s);
        c.jumpSkew = s; c.rebound = false;
        c.airMax = c.air = Math.round((10 + c.speed * 3.5) * p.jumpPower * (1 - a * 0.35)); // 斜めは飛距離が短い
        c.jumpCd = 12;                       // 同じ台での二重発動だけ防ぐ（着地後の短い時間）
        G.bump(c, s * 10, 3 + p.jumpPower * 2, 2);  // 踏み切りでノーズアップ（斜めなら傾く）
        if (a > 0.15) {                      // 斜めに踏み切ると空中で回りながら横へ流れる
          c.spin += s * 0.05 * p.jumpPower;
          c.kbx += -Math.sin(c.angle) * s * 1.5; c.kby += Math.cos(c.angle) * s * 1.5;
        }
      }
      // でこぼこ道（洗濯板）：段差を越えるたびに車体が跳ね、少し減速
      if (p.bumps && Math.abs(c.speed) > 0.3) {
        c.bumpDist -= Math.abs(c.speed);
        if (c.bumpDist <= 0) {
          c.bumpDist = 9 + Math.random() * 4;
          const k = Math.min(1.5, Math.abs(c.speed) / 3);
          const mk = 1 - (c.perks.mudGrip || 0) * 0.7;   // 泥に強いパーツ：でこぼこの跳ねも小さい
          G.bump(c, (Math.random() - 0.5) * 2.4 * k * mk, (Math.random() - 0.5) * 1.6 * k * mk, (1.6 + 1.8 * k) * mk);
          c.speed *= 1 - 0.008 * mk;
          if (c.human && G.cam) G.cam.shake(0.8 * k);
        }
      }
    }

    const wallHit = track.resolveWall(c);
    if (wallHit > 0.8) G.bump(c, (Math.random() < 0.5 ? -1 : 1) * wallHit * 1.2, -wallHit * 0.6, -wallHit * 0.8);
    // 枠をこすっている間は火花が散る（当たった枠側に）
    if (wallHit > 0.12 && Math.abs(c.speed) > 1) {
      const p2 = track.pts[c.trackIdx], d = c.trackDist || 1;
      G.fx.wallSparks(c.x + (c.x - p2.x) / d * 8, c.y + (c.y - p2.y) / d * 8);
    }

    updateBody(c, track, prevAngle);

    if (c.invincible > 0) c.invincible--;
    if (c.turbo > 0) c.turbo--;
    if (c.star > 0) c.star--;
    if (c.specialTime > 0) c.specialTime--;
    else if (race.countdown <= 0) c.special = Math.min(G.RULES.specialMax, c.special + 0.05);
    if (c.dashTime > 0) c.dashTime--;
    // タックルの回復：再使用時間ごとに1回ずつ（ためられる回数まで）
    const dashMax = c.perks.dashMax || 1;
    if (c.dashCd > 0 && --c.dashCd === 0 && c.dashCharges < dashMax) {
      c.dashCharges++;
      if (c.dashCharges < dashMax) c.dashCd = Math.round(G.RULES.dashCooldown * (c.perks.dashCd || 1));
    }
  };

  // タックル（体当たりダッシュ）：ゲージ不要・短いクールダウンでいつでも使える
  //  ハンドルを切りながら → 横へ跳ねて体当たり（サイドアタック）／まっすぐ → 前へ突進
  G.tryDash = function (c) {
    if (!c.ctrl.dash || c.dashCharges <= 0 || c.dashTime > 0 || c.air > 0) return;
    c.dashCharges--;                                   // ためた回数を1つ使う（ダッシュ回数アップのパーツで連続OK）
    if (c.dashCd <= 0) c.dashCd = Math.round(G.RULES.dashCooldown * (c.perks.dashCd || 1));   // ダッシュブースター：再使用が早い
    c.dashTime = G.RULES.dashDuration;
    const fx = Math.cos(c.angle), fy = Math.sin(c.angle);
    if (c.ctrl.steer) {
      c.dashSide = Math.sign(c.ctrl.steer);
      c.kbx += -fy * c.dashSide * 3.4; c.kby += fx * c.dashSide * 3.4;
      G.bump(c, -c.dashSide * 5, 0, 1.5);
    } else {
      c.dashSide = 0;
      c.speed = Math.max(c.speed, c.maxSpeed * 0.9) + c.maxSpeed * 0.5;
      G.bump(c, 0, 4, 1.5);
    }
    G.fx.dashBurst(c);
  };

  // 人間の入力 → ctrl
  G.readHumanCtrl = function (c) {
    const p = c.player, I = G.input;
    c.ctrl.accel = I.held(p, "accel");
    c.ctrl.brake = I.held(p, "brake");
    c.ctrl.steer = (I.held(p, "right") ? 1 : 0) - (I.held(p, "left") ? 1 : 0);
    c.ctrl.item = I.pressed(p, "item");
    c.ctrl.special = I.pressed(p, "special");
    c.ctrl.dash = I.pressed(p, "dash");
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
