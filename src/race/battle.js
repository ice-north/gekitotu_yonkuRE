// src/race/battle.js - 体当たり・ダメージ・クラッシュ→復帰
// HPが0になるとクラッシュ。3秒後に最後のチェックポイントから復帰（リタイヤではなく順位を失う）
// 直前に当てた相手には KO が記録され、グランプリの得点になる
(function (G) {
  const R = G.RULES;
  // 車の当たり半径（マシンの大きさに合わせる。フリーランでその場で変えられるよう毎回計算）
  const radius = () => 14 * G.BODY.scale;

  // 攻撃側の倍率（スター＞スペシャル＞ターボ）
  function powerMul(c) {
    if (c.star > 0) return 3;
    if (c.specialTime > 0) return 2;
    if (c.turbo > 0) return 1.3;
    return 1;
  }
  // 押された向き(px,py)を車の左右・前後に分けて、車体を揺らす（見た目だけ）
  function shakeBody(c, px, py, mag) {
    const fx = Math.cos(c.angle), fy = Math.sin(c.angle);
    const lat = px * -fy + py * fx, lon = px * fx + py * fy;
    G.bump(c, lat * mag, lon * mag * 0.8, mag * 0.3);
  }
  G.shakeBody = shakeBody;

  function canTouch(a, b, track) {
    return !a.finished && !b.finished && a.crashed <= 0 && b.crashed <= 0 &&
      a.air <= 0 && b.air <= 0 && track.level(a) === track.level(b);
  }

  G.battle = {
    // 車同士の衝突
    collide(race) {
      const cars = race.cars, track = race.track;
      for (let i = 0; i < cars.length; i++) {
        for (let j = i + 1; j < cars.length; j++) {
          const a = cars[i], b = cars[j];
          if (!canTouch(a, b, track)) continue;
          const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
          const R2 = radius() * 2;
          if (dist >= R2 || dist < 0.001) continue;
          const nx = dx / dist, ny = dy / dist, overlap = R2 - dist;

          // 重いほど押し負けない（耐久力を重さとして扱う）
          const ma = 4 + a.durability, mb = 4 + b.durability;
          a.x -= nx * overlap * mb / (ma + mb); a.y -= ny * overlap * mb / (ma + mb);
          b.x += nx * overlap * ma / (ma + mb); b.y += ny * overlap * ma / (ma + mb);

          const aIn = Math.max(0, a.vx * nx + a.vy * ny);     // aが相手に向かう速さ
          const bIn = Math.max(0, -(b.vx * nx + b.vy * ny));  // bが相手に向かう速さ
          const closing = aIn + bIn;
          if (closing < 0.4) continue;

          // はじき合い
          const imp = closing * 0.55 + 0.4;
          a.kbx -= nx * imp * mb / (ma + mb) * 2; a.kby -= ny * imp * mb / (ma + mb) * 2;
          b.kbx += nx * imp * ma / (ma + mb) * 2; b.kby += ny * imp * ma / (ma + mb) * 2;
          a.speed *= 0.85; b.speed *= 0.85;
          G.fx.sparks((a.x + b.x) / 2, (a.y + b.y) / 2, Math.min(2, closing / 2));
          // 車体を押された向きへ揺さぶる（見た目）
          shakeBody(a, -nx, -ny, closing * 1.3);
          shakeBody(b, nx, ny, closing * 1.3);
          if ((a.human || b.human) && closing > 3 && G.cam) G.cam.shake(Math.min(5, closing));

          // ダメージ：ぶつけた側の割合が大きいほど相手に入る
          const key = Math.min(a.id, b.id) + "_" + Math.max(a.id, b.id);
          if ((race.hitCd[key] || 0) > race.time) continue;
          race.hitCd[key] = race.time + R.hitCooldown;
          const shareA = aIn / (closing + 0.01), shareB = bIn / (closing + 0.01);
          // マシンを小さくして当たる回数が減った分、1回を重く。スピードを落としても威力は変わらないよう補正
          const base = closing * 7 / G.SPEED_SCALE;
          const toB = base * shareA * powerMul(a) * (0.6 + a.attack * 0.08) / (0.6 + b.durability * 0.08);
          const toA = base * shareB * powerMul(b) * (0.6 + b.attack * 0.08) / (0.6 + a.durability * 0.08);
          // 横・後ろから当てられた側はスピン
          if (toB > 6) b.spin += (Math.random() < 0.5 ? -1 : 1) * Math.min(0.35, toB * 0.012);
          if (toA > 6) a.spin += (Math.random() < 0.5 ? -1 : 1) * Math.min(0.35, toA * 0.012);
          if (toB > 0.5) this.damage(race, b, toB, a);
          if (toA > 0.5) this.damage(race, a, toA, b);
        }
      }
    },

    // 岩をけずる（amount=削る量）。0になったら壊れて破片が飛び散る。壊したら true
    hitRock(race, r, amount, by) {
      if (r.broken) return false;
      r.hp -= amount;
      r.hitAt = race.time;
      G.fx.sparks(r.x, r.y, 0.6);
      if (r.hp > 0) return false;
      r.broken = true;
      r.respawnAt = race.time + R.rockRespawn;
      G.fx.rubble(r.x, r.y);
      if (by) {
        by.special = Math.min(R.specialMax, by.special + 10);
        G.fx.text(r.x, r.y - 24, "BREAK!", "#e0c080");
      }
      return true;
    },

    // 岩（障害物）：ぶつかると弾かれる。強く当てると削れて、壊せる
    hazards(race) {
      // 壊れた岩の復活（車が上にいる間は待つ）と、出現アニメ
      for (const r of race.track.rocks) {
        if (r.appear < 1) r.appear = Math.min(1, r.appear + 1 / 30);
        if (!r.broken || race.time < r.respawnAt) continue;
        if (race.cars.some(c => !c.finished && Math.hypot(c.x - r.x, c.y - r.y) < r.r + 24)) continue;
        Object.assign(r, { broken: false, hp: r.maxHp, appear: 0 });
      }
      for (const c of race.cars) {
        if (c.finished || c.crashed > 0 || c.air > 0) continue;
        const lv = race.track.level(c);
        for (const r of race.track.rocks) {
          if (r.level !== lv || r.broken) continue;
          const dx = c.x - r.x, dy = c.y - r.y, d = Math.hypot(dx, dy), min = r.r + radius() - 2;
          if (d >= min || d < 0.001) continue;
          const nx = dx / d, ny = dy / d;
          const vd = -(c.vx * nx + c.vy * ny);             // 岩へ向かう速さ
          // スター・バトルダッシュ中は一撃で粉砕して、そのまま走り抜ける
          if (c.star > 0 || c.specialTime > 0) { this.hitRock(race, r, 99, c); continue; }
          // 強く当てると削れる（速いほど・攻撃力が高いほど）。壊れたら弾かれずに突き抜ける
          if (vd > 0.8) {
            const dmg = vd * (0.5 + c.attack * 0.06) / G.SPEED_SCALE * 0.6;
            if (this.hitRock(race, r, dmg, c)) { c.speed *= 0.8; shakeBody(c, nx, ny, vd * 2); continue; }
          }
          c.x = r.x + nx * min; c.y = r.y + ny * min;
          if (vd > 0) { c.vx += nx * vd * 1.4; c.vy += ny * vd * 1.4; }
          if (vd > 0.5) shakeBody(c, nx, ny, vd * 1.5);
          if (vd > 1.5) {
            this.damage(race, c, vd * 2.5, null);
            c.spin += (Math.random() < 0.5 ? -1 : 1) * 0.15;
            G.fx.sparks(r.x + nx * r.r, r.y + ny * r.r, 1);
          }
          c.speed *= 0.6;
        }
      }
    },

    damage(race, victim, dmg, attacker) {
      if (victim.crashed > 0 || victim.finished || victim.invincible > 0 || victim.star > 0) return;
      victim.hp -= dmg;
      victim.special = Math.min(R.specialMax, victim.special + dmg * 0.4);
      if (attacker && attacker !== victim) {
        victim.lastHitBy = attacker;
        victim.lastHitTime = race.time;
        attacker.special = Math.min(R.specialMax, attacker.special + dmg * 0.8);
        attacker.damageDealt = (attacker.damageDealt || 0) + dmg;
      }
      if (victim.hp <= 0) this.crash(race, victim);
    },

    crash(race, c) {
      c.hp = 0;
      c.crashed = R.respawnDelay;
      c.crashes++;
      c.speed = 0; c.vx = c.vy = 0; c.spin = 0; c.turbo = 0; c.specialTime = 0;
      c.wreckX = c.x; c.wreckY = c.y;
      G.fx.explosion(c.x, c.y);
      const by = c.lastHitBy;
      if (by && by !== c && race.time - c.lastHitTime <= R.koCreditTime) {
        by.kos++;
        G.fx.text(by.x, by.y - 34, "KO!", G.FC.RED);
        race.log(by, c);
      } else {
        G.fx.text(c.x, c.y - 30, "CRASH!", G.FC.ORANGE);
      }
    },

    // クラッシュ中のカウントと復帰
    updateCrashed(race) {
      for (const c of race.cars) {
        if (c.crashed <= 0 || c.finished) continue;
        if (--c.crashed > 0) continue;
        const s = race.track.respawnSlot(c);
        c.x = s.x; c.y = s.y; c.angle = s.angle;
        c.trackIdx = s.idx; c.prog = s.prog; c.trackDist = 0;
        c.vx = c.vy = c.speed = c.kbx = c.kby = 0;
        c.hp = R.maxHp;
        c.invincible = R.respawnInvincible;
        c.lastHitBy = null;
        if (c.ai) c.ai.reset = true;
      }
    },
  };
})(window.GAME);
