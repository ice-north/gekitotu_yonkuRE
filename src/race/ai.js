// src/race/ai.js - CPUの頭脳（人間と同じ ctrl を作るだけ）
// ・走り：先読みした走路上の目標点へハンドル、コーナー手前で減速
// ・バトル：性格（攻撃力＋耐久力から決まる攻撃性）で、前の車に体当たり or 大回りで抜く
// ・回避：オイル・岩・爆弾・スター状態の車を避ける
// ・アイテム：状況に応じて使う
(function (G) {
  const R = G.RULES;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function lateralOf(t, x, y, idx) {
    const p = t.point(idx), a = t.dir(idx);
    return ((x - p.x) * -Math.sin(a) + (y - p.y) * Math.cos(a)) / Math.max(10, p.w / 2 - 22);
  }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  // 走路の路面に応じた最高速の目安（stepCar と同じ係数）
  function surfaceFric(c, s) {
    const pk = c.perks || {}, k = s === "ice" ? (pk.iceGrip || 0) : (s === "offroad" || s === "grass") ? (pk.mudGrip || 0) : 0;
    const f = s === "offroad" ? 0.5 + c.offroadRate * 0.5 : s === "ice" ? 0.92 : s === "grass" ? 0.45 : 1;
    return f + (1 - f) * k;                        // 氷・泥に強いパーツの分も見込む
  }

  function decideItem(c, race, ctx) {
    if (!c.item) return false;
    const ai = c.ai;
    ai.holdItem = (ai.holdItem || 0) + 1;
    if (ai.holdItem > 600) return true;
    switch (c.item) {
      case "turbo": return ctx.straight > 0.75;
      case "star": return ctx.nearestAhead < 260 || ai.holdItem > 120;
      case "sus": return c.hp < 55;
      case "gas": return c.special < 40;
      case "oil": return ctx.behindDist < 160;
      case "bomb": return ctx.target && ctx.targetDist < 260 && Math.abs(ctx.targetLat) < 0.6;
    }
    return false;
  }

  G.ai = {
    init(c) {
      c.ai = {
        lane: rnd(-0.5, 0.5), laneTarget: 0, laneTimer: 0,
        aggr: clamp((c.attack + c.durability) / 20 + rnd(-0.2, 0.2), 0.1, 1),
        skill: rnd(0.93, 1.0),
        stuck: 0, reverse: 0, holdItem: 0, reset: false, tackleThink: 0,
      };
    },

    think(c, race) {
      const ai = c.ai, ctrl = c.ctrl, t = race.track;
      ctrl.accel = ctrl.brake = ctrl.item = ctrl.special = ctrl.dash = false;
      ctrl.steer = 0;
      if (c.finished || c.crashed > 0) return;
      if (ai.reset) { ai.reset = false; ai.lane = 0; ai.reverse = 0; ai.stuck = 0; }

      const lv = t.level(c), fx = Math.cos(c.angle), fy = Math.sin(c.angle);
      const curv = t.curveAhead(c.trackIdx, 14);
      const straight = 1 - Math.min(curv / 0.9, 1);

      // 走行ラインをときどき変える（並走・追い抜きのばらつき）
      if (--ai.laneTimer <= 0) { ai.laneTarget = rnd(-0.6, 0.6); ai.laneTimer = rnd(120, 300); }
      let laneGoal = ai.laneTarget, ramming = false;

      // 周りの車を見る
      let target = null, targetDist = Infinity, nearestAhead = Infinity, behindDist = Infinity, beside = null;
      for (const o of race.cars) {
        if (o === c || o.finished || o.crashed > 0 || o.air > 0 || t.level(o) !== lv) continue;
        const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy);
        const ahead = dx * fx + dy * fy;
        const side = -dx * fy + dy * fx;                     // 右が正
        // 横に並んだ相手（サイドアタックの的）
        if (Math.abs(ahead) < 18 && Math.abs(side) < 46 && o.invincible <= 0 && o.star <= 0) beside = { o, side };
        if (ahead < -10 && d < behindDist) behindDist = d;
        if (ahead <= 10 || d > 240) continue;
        nearestAhead = Math.min(nearestAhead, d);
        const oLat = lateralOf(t, o.x, o.y, c.trackIdx);
        if (o.star > 0) { laneGoal = oLat > 0 ? -0.75 : 0.75; continue; }   // スターの車は避ける
        if (o.invincible > 0) continue;
        if (d < targetDist) { target = o; targetDist = d; }
      }
      const targetLat = target ? lateralOf(t, target.x, target.y, c.trackIdx) : 0;
      const myLat = lateralOf(t, c.x, c.y, c.trackIdx);
      if (target) {
        const strong = c.star > 0 || c.specialTime > 0 || c.turbo > 0;
        if (strong || ai.aggr > 0.35) { laneGoal = targetLat; ramming = true; }       // 潰しにいく
        else laneGoal = targetLat > myLat ? targetLat - 0.9 : targetLat + 0.9;      // 大回りで抜く
      }

      // 前方の障害物（オイル・岩・爆弾）を避ける
      const avoid = (x, y, level) => {
        if (level !== lv) return;
        const dx = x - c.x, dy = y - c.y, ahead = dx * fx + dy * fy;
        if (ahead < 0 || ahead > 140) return;
        const lat = lateralOf(t, x, y, c.trackIdx);
        if (Math.abs(lat - laneGoal) < 0.45) laneGoal = lat > 0 ? lat - 0.7 : lat + 0.7;
      };
      race.oils.forEach(o => { if (o.owner !== c) avoid(o.x, o.y, o.level); });
      // 岩：自分が強い状態（スター・バトルダッシュ）なら避けずに砕く
      if (!(c.star > 0 || c.specialTime > 0)) t.rocks.forEach(r => { if (!r.broken) avoid(r.x, r.y, r.level); });
      race.bombs.forEach(b => { if (b.owner !== c) avoid(b.x, b.y, b.level); });

      ai.lane += (clamp(laneGoal, -0.85, 0.85) - ai.lane) * (ramming ? 0.12 : 0.06);

      // 目標点へハンドル（急カーブでは中央寄り）
      const look = Math.round(6 + Math.max(0, c.speed) * 1.6);
      const lat = ramming ? ai.lane : ai.lane * (0.35 + 0.65 * straight);
      const tp = t.offsetPoint(c.trackIdx + look, lat);
      const diff = wrapAngle(Math.atan2(tp.y - c.y, tp.x - c.x) - c.angle);
      ctrl.steer = clamp(diff * 3, -1, 1);

      // 速度：先のカーブがきついほど手前で減速。滑る路面ほど早めに
      const s = t.surface(c);
      const curv2 = t.curveAhead(c.trackIdx + 4, Math.round(12 + Math.max(0, c.speed) * 2 * (1.15 - c.stats.brake * 0.03)));
      const pk = c.perks || {};
      let grip = s === "ice" ? 0.7 : s === "offroad" ? 0.85 : 1;
      if (s === "ice") grip += (1 - grip) * (pk.iceGrip || 0);
      else if (s === "offroad") grip += (1 - grip) * (pk.mudGrip || 0);
      const cornerF = 1 - Math.min(curv2 / 1.6, 1) * (1 - 0.45 * grip);
      let boost = 1;
      if (c.turbo > 0) boost *= 1.4;
      if (c.specialTime > 0) boost *= 1.3;
      const want = c.maxSpeed * surfaceFric(c, s) * boost * c.rubber * cornerF * ai.skill;
      ctrl.accel = c.speed < want;
      ctrl.brake = c.speed > want + 0.5 || (Math.abs(diff) > 1.3 && c.speed > 2);

      // 引っかかったらバックして立て直す
      if (race.countdown <= 0 && Math.abs(c.speed) < 0.4 && c.air <= 0) ai.stuck++;
      else ai.stuck = 0;
      if (ai.stuck > 60) { ai.reverse = 40; ai.stuck = 0; }
      if (ai.reverse > 0) {
        ai.reverse--;
        ctrl.accel = false; ctrl.brake = true; ctrl.steer = -ctrl.steer;
      }

      // アイテム・スペシャル
      ctrl.item = decideItem(c, race, { straight, nearestAhead, behindDist, target, targetDist, targetLat });
      if (ctrl.item) ai.holdItem = 0;
      ctrl.special = c.special >= R.specialMax && (targetDist < 200 || straight > 0.8);

      // タックル：横に並んだら横跳ね、前の相手に迫ったら突進、長い直線ではたまに加速に使う
      //   （判断は0.5〜1秒に1回だけ。毎フレーム抽選すると使いすぎるため）
      if (--ai.tackleThink <= 0) {
        ai.tackleThink = 30 + Math.random() * 30;
        if (c.dashCharges > 0 && c.dashTime <= 0 && race.countdown <= 0 && ai.reverse <= 0) {
          if (beside && Math.random() < ai.aggr * 0.6) {
            ctrl.steer = Math.sign(beside.side); ctrl.dash = true;
          } else if (target && ramming && targetDist < 80 && Math.abs(targetLat - myLat) < 0.35 && Math.random() < 0.5) {
            ctrl.steer = 0; ctrl.dash = true;
          } else if (!target && straight > 0.9 && Math.random() < 0.08) {
            ctrl.steer = 0; ctrl.dash = true;
          }
        }
      }
    },
  };
})(window.GAME);
