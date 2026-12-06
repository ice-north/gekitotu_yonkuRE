// src/render/trails.js - 走った跡（タイヤ痕）と、後ろに舞う粉・煙
// ・タイヤ痕：車ごとに後輪の軌跡を一定の長さだけ持ち、古い方（しっぽ）ほど薄くして消す
// ・粉：走っている間ずっと後輪から舞い上がる（ダート＝土、氷＝白い粉、舗装＝砂ぼこり）。
//        すべると多く、ゆっくり漂って長く残る
(function (G) {
  const TRAIL_LEN = 70;     // タイヤ痕の長さ（フレーム数ぶんの点）
  let puffs = [];

  // 路面ごとのタイヤ痕の色 [r,g,b, 濃さ]
  const MARK = {
    road:    [24, 24, 30, 0.35],
    offroad: [60, 38, 16, 0.45],
    ice:     [255, 255, 255, 0.45],
    grass:   [40, 40, 40, 0.3],
  };
  // 路面ごとの粉の色
  const DUST = {
    road:    ["#b8b8c4", "#9c9ca8", "#d0d0d8"],
    offroad: ["#d8bc88", "#c8a874", "#a88452", "#8c6a3c"],
    ice:     ["#ffffff", "#ffffff", "#e8f6ff", "#c8e8ff"],
    grass:   ["#a0a0a0", "#808080"],
  };

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const count = (rate) => Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0);

  function rearWheels(c) {
    const fx = Math.cos(c.angle), fy = Math.sin(c.angle), sx = -fy, sy = fx;
    const S = G.BODY.scale, bx = c.x - fx * 13 * S, by = c.y - fy * 13 * S, w = 9 * S;
    return [bx + sx * w, by + sy * w, bx - sx * w, by - sy * w];
  }
  function emit(x, y, level, o) {
    puffs.push(Object.assign({ x, y, level, vx: 0, vy: 0, life: 60, max: 60, size: 2, grow: 0, color: "#fff" }, o));
  }

  G.trails = {
    init() { puffs = []; },

    update(race) {
      const t = race.track;
      for (const c of race.cars) {
        if (!c.trail) c.trail = [];
        const moving = !c.finished && c.crashed <= 0 && c.air <= 0 && Math.abs(c.speed) > 0.4;

        // --- タイヤ痕：走っている間は先頭に点を足し、長さを超えた分は捨てる。止まると縮んで消える
        if (moving) {
          const surface = t.surface(c), skid = c.slip > 0.9 || (c.ctrl.brake && c.speed > 2.2);
          const [r, g, b, a] = MARK[surface] || MARK.road;
          c.trail.push({ w: rearWheels(c), level: t.level(c), rgb: `${r},${g},${b}`, a: skid ? Math.min(0.8, a * 1.7) : a });
        } else if (c.trail.length) {
          c.trail.shift();
        }
        if (c.trail.length > TRAIL_LEN) c.trail.splice(0, c.trail.length - TRAIL_LEN);
        if (c.crashed > 0 && c.trail.length) c.trail.shift();

        // --- 残像（タックル・スター・ターボ・スペシャル中）とスピード線
        for (const g of c.ghosts) g.life--;
        c.ghosts = c.ghosts.filter(g => g.life > 0);
        const fast = c.dashTime > 0 || c.star > 0 || c.turbo > 0 || c.specialTime > 0;
        if (moving && fast && race.time % 2 === 0) {
          c.ghosts.push({ x: c.x, y: c.y, angle: c.angle, z: c.body.z, life: 12, star: c.star > 0, hue: race.time * 12 });
        }
        if (moving && (c.dashTime > 0 || Math.abs(c.speed) > c.maxSpeed * 0.95) && Math.random() < 0.5) {
          const o = (Math.random() - 0.5) * 20, ang = c.angle;
          G.fx.speedLine(c.x - Math.cos(ang) * 16 - Math.sin(ang) * o, c.y - Math.sin(ang) * 16 + Math.cos(ang) * o, ang);
        }

        // --- 粉：走っている間ずっと
        if (moving) {
          const s = Math.abs(c.speed), surface = t.surface(c), level = t.level(c);
          const fx = Math.cos(c.angle), fy = Math.sin(c.angle);
          const w = rearWheels(c), cols = DUST[surface] || DUST.road;
          const rate = (s * (surface === "road" ? 0.35 : 0.6) + c.slip * 1.0) * 1.8; // 1ドットなので数を多めに
          for (let i = count(rate); i--;) {
            const k = Math.random() < 0.5 ? 0 : 2;
            emit(w[k] + rnd(-2, 2), w[k + 1] + rnd(-2, 2), level, {
              vx: -fx * rnd(0.3, 1.2) * Math.min(2, s / 2) + rnd(-0.5, 0.5),
              vy: -fy * rnd(0.3, 1.2) * Math.min(2, s / 2) + rnd(-0.5, 0.5),
              life: rnd(70, 130), size: 1, grow: 0,   // 1ドットの細かい飛沫
              color: pick(cols),
            });
          }
          // ターボ・バトルダッシュの排気
          if (c.turbo > 0 || c.specialTime > 0) {
            emit(c.x - fx * 20, c.y - fy * 20, level, { vx: -fx + rnd(-0.3, 0.3), vy: -fy + rnd(-0.3, 0.3),
              life: rnd(20, 35), size: 3, grow: 0.1, color: pick(["#ffe060", "#ff9030", "#c0c0c0"]) });
          }
        }
        // 傷ついた車・残骸の黒煙
        const hurt = c.crashed > 0 || (!c.finished && c.hp < G.RULES.maxHp * 0.3);
        if (hurt && Math.random() < (c.crashed > 0 ? 0.5 : 0.25)) {
          const x = c.crashed > 0 ? c.wreckX : c.x, y = c.crashed > 0 ? c.wreckY : c.y;
          emit(x + rnd(-4, 4), y + rnd(-4, 4), c.crashed > 0 ? 0 : t.level(c), {
            vx: rnd(-0.15, 0.15), vy: rnd(-0.6, -0.25), life: rnd(40, 70), size: 4, grow: 0.12,
            color: pick(["#303030", "#484848", "#202020"]) });
        }
      }

      // 粉はゆっくり減速して漂い、長く残る
      for (const p of puffs) {
        p.life--; p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.vy *= 0.975; p.size += p.grow;
      }
      puffs = puffs.filter(p => p.life > 0);
      if (puffs.length > 2500) puffs.splice(0, puffs.length - 2500);
    },

    // その高さのタイヤ痕と粉を描く（車より下）
    draw(ctx, level, cars) {
      ctx.lineCap = "round";
      ctx.lineWidth = 3;
      for (const c of cars) {
        const tr = c.trail;
        if (!tr || tr.length < 2) continue;
        for (let i = 1; i < tr.length; i++) {
          const a = tr[i - 1], b = tr[i];
          if (b.level !== level || a.level !== level) continue;
          if (Math.abs(a.w[0] - b.w[0]) + Math.abs(a.w[1] - b.w[1]) > 30) continue; // ワープ（復帰など）はつながない
          const fade = i / tr.length;                     // 0=しっぽ … 1=車のすぐ後ろ
          ctx.strokeStyle = `rgba(${b.rgb},${(b.a * fade).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.w[0], a.w[1]); ctx.lineTo(b.w[0], b.w[1]);
          ctx.moveTo(a.w[2], a.w[3]); ctx.lineTo(b.w[2], b.w[3]);
          ctx.stroke();
        }
      }
      for (const p of puffs) {
        if (p.level !== level) continue;
        ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.8) * 0.85;
        ctx.fillStyle = p.color;
        const s = Math.round(p.size);
        ctx.fillRect(Math.round(p.x) - (s >> 1), Math.round(p.y) - (s >> 1), s, s);
      }
      ctx.globalAlpha = 1;
    },
  };
})(window.GAME);
