// src/race/items.js - アイテムボックス・アイテム効果・設置物（オイル／爆弾）
(function (G) {
  const R = G.RULES;

  G.ITEMS = {
    turbo: { name: "TURBO", jp: "ターボ",  color: "#40c0ff", sprite: "turbo" },
    oil:   { name: "OIL",   jp: "オイル",  color: "#a0a0a0", sprite: "oil" },
    bomb:  { name: "BOMB",  jp: "ばくだん", color: "#ff6040", sprite: null },   // 手描き
    star:  { name: "STAR",  jp: "スター",  color: "#f8d800", sprite: "star" },
    sus:   { name: "REPAIR", jp: "しゅうり", color: "#40e080", sprite: "sus" },
    gas:   { name: "GAS",   jp: "ガソリン", color: "#ff80c0", sprite: "gas" },
  };

  // 順位で出やすさを変える（後ろほど逆転アイテム）
  const WEIGHTS = [
    { oil: 3, bomb: 3, sus: 2, turbo: 1, gas: 1, star: 0 },   // 1〜2位
    { oil: 2, bomb: 3, sus: 2, turbo: 2, gas: 1, star: 1 },   // 3〜4位
    { oil: 1, bomb: 2, sus: 1, turbo: 3, gas: 2, star: 2 },   // 5〜6位
  ];
  function roll(c) {
    const w = Object.assign({}, WEIGHTS[Math.min(2, Math.floor(c.rank / 2))]);
    if (c.hp < 40) w.sus += 3;
    let total = 0;
    for (const k in w) total += w[k];
    let r = Math.random() * total;
    for (const k in w) { r -= w[k]; if (r < 0) return k; }
    return "turbo";
  }

  function explode(race, b) {
    G.fx.explosion(b.x, b.y);
    if (G.cam && race.cars.some(c => c.human && Math.hypot(c.x - b.x, c.y - b.y) < 260)) G.cam.shake(6);
    // 爆風は岩も壊す（近いほど強く）
    for (const r of race.track.rocks) {
      const d = Math.hypot(r.x - b.x, r.y - b.y);
      if (r.level === b.level && d < 110) G.battle.hitRock(race, r, 3.5 * (1 - d / 160), b.owner);
    }
    for (const c of race.cars) {
      if (c.finished || c.crashed > 0 || c.air > 0 || race.track.level(c) !== b.level) continue;
      const dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy);
      if (d > 95) continue;
      const nx = d > 0.1 ? dx / d : 1, ny = d > 0.1 ? dy / d : 0;
      const an = c.perks.anchor || 1, tg = c.perks.tough || 1;   // 吹き飛ばない／打たれ強いパーツは爆風にも効く
      c.kbx += nx * 5 * an; c.kby += ny * 5 * an;
      G.shakeBody(c, nx, ny, 6);
      G.bump(c, 0, 0, 5);                     // 爆風で浮き上がる
      c.spin += (Math.random() < 0.5 ? -1 : 1) * 0.3 * tg;
      c.speed *= 0.4;
      G.battle.damage(race, c, 32 * (1 - d / 190), b.owner);
    }
  }

  G.items = {
    roll,
    // アイテムボックスを取る
    pickups(race) {
      for (const box of race.track.boxes) {
        if (box.respawn > race.time) continue;
        for (const c of race.cars) {
          if (c.finished || c.crashed > 0 || c.air > 0 || race.track.level(c) !== box.level) continue;
          if (Math.hypot(c.x - box.x, c.y - box.y) > 26 * (c.perks.magnet || 1)) continue;   // アイテムマグネット
          box.respawn = race.time + R.itemBoxRespawn;
          G.fx.boxBreak(box.x, box.y, `hsl(${(race.time * 4 + box.x) % 360},80%,55%)`);
          G.fx.sparkle(box.x, box.y, "#fff080");
          if (!c.item) {
            c.item = roll(c);
            if (c.human) G.fx.text(c.x, c.y - 34, G.ITEMS[c.item].name, G.ITEMS[c.item].color);
          }
          break;
        }
      }
    },

    // 所持アイテムを使う
    use(race, c) {
      if (!c.ctrl.item || c.crashed > 0 || c.finished) return;
      if (!c.item && c.carry && c.carry.length) c.item = c.carry.shift();   // 持ち込みアイテムを取り出す
      if (!c.item) return;
      const it = c.item, lv = race.track.level(c);
      const fx = Math.cos(c.angle), fy = Math.sin(c.angle);
      c.item = null;
      c.itemsUsed = (c.itemsUsed || 0) + 1;
      switch (it) {
        case "turbo": c.turbo = 120; break;
        case "star": c.star = 300; break;
        case "sus": c.hp = Math.min(R.maxHp, c.hp + 50); G.fx.text(c.x, c.y - 30, "+50", "#40e080"); break;
        case "gas": c.special = R.specialMax; break;
        case "oil":
          race.oils.push({ x: c.x - fx * 30, y: c.y - fy * 30, level: lv, owner: c, ttl: 900, safeUntil: race.time + 40 });
          break;
        case "bomb": {
          const v = Math.max(c.speed, 2) + 5;
          race.bombs.push({ x: c.x + fx * 20, y: c.y + fy * 20, vx: fx * v, vy: fy * v, level: lv, owner: c,
            fly: 28, fuse: 50, armedAt: race.time + 8 });
          break;
        }
      }
    },

    // オイル・爆弾の更新
    update(race) {
      // オイル：踏むとスピン
      for (const o of race.oils) {
        o.ttl--;
        for (const c of race.cars) {
          if (c.finished || c.crashed > 0 || c.air > 0 || c.star > 0 || c.perks.grip) continue;   // グリップタイヤ：オイルで滑らない
          if (c === o.owner && race.time < o.safeUntil) continue;
          if (race.track.level(c) !== o.level || (c.oilCd || 0) > race.time) continue;
          if (Math.hypot(c.x - o.x, c.y - o.y) > 24) continue;
          c.oilCd = race.time + 60;
          c.spin += (Math.random() < 0.5 ? -1 : 1) * 0.45;
          c.speed *= 0.45;
          G.bump(c, (Math.random() < 0.5 ? -1 : 1) * 5, -2, 1);
          G.fx.text(c.x, c.y - 30, "SPIN!", "#c0c0c0");
          if (o.owner !== c) { c.lastHitBy = o.owner; c.lastHitTime = race.time; }
        }
      }
      race.oils = race.oils.filter(o => o.ttl > 0);

      // 爆弾：前に投げて転がり、相手に触れるか導火線が尽きると爆発
      for (const b of race.bombs) {
        if (b.fly > 0) {
          b.x += b.vx; b.y += b.vy; b.vx *= 0.96; b.vy *= 0.96; b.fly--;
        } else b.fuse--;
        let hit = b.fuse <= 0;
        if (!hit && race.time >= b.armedAt) {
          for (const c of race.cars) {
            if (c.finished || c.crashed > 0 || c.air > 0 || race.track.level(c) !== b.level) continue;
            if (c === b.owner && b.fly > 0) continue;
            if (Math.hypot(c.x - b.x, c.y - b.y) < 26) { hit = true; break; }
          }
        }
        if (hit) { explode(race, b); b.dead = true; }
      }
      race.bombs = race.bombs.filter(b => !b.dead);
    },
  };
})(window.GAME);
