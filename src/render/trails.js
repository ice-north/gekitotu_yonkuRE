// src/render/trails.js - 走った跡（タイヤ痕）と、後ろに舞う粉・土煙
// ・タイヤ痕：車ごとに後輪の軌跡を一定の長さだけ持ち、しっぽほど薄く消える。
//   路面で質感が変わる（ダート＝溝と盛り上がりの轍、氷＝白い傷と青いにじみ、舗装＝にじんだゴム跡）。
//   すべるほど濃く、ダートとスキールはタイヤの溝の模様（トレッド）も付く
// ・粉：高さを持った1ドットの粒が放物線を描いて舞い上がり、落ちると地面に少し残る（影付き）。
//   柔らかい土煙（雲）も重ねる。氷の粉はキラキラ瞬く
(function (G) {
  const TRAIL_LEN = 70;          // タイヤ痕の長さ（フレーム数ぶんの点）
  const MAX_GRAINS = 2600, MAX_PUFFS = 260;
  let grains = [], puffs = [], time = 0;

  // タイヤ痕の描き方（下から順に重ねる線：[太さ, "r,g,b", 濃さの倍率]）。base=普段の濃さ
  const MARK = {
    road:    { base: 0.22, passes: [[4, "0,0,0", 0.3], [2, "18,18,24", 1]], ticks: false },
    offroad: { base: 0.55, passes: [[6, "214,184,132", 0.45], [4, "70,46,20", 0.6], [2, "48,30,12", 1]], ticks: true },
    ice:     { base: 0.45, passes: [[4, "160,210,255", 0.35], [1.5, "255,255,255", 1]], ticks: false },
    grass:   { base: 0.2, passes: [[3, "30,30,30", 1]], ticks: false },
  };
  // 粉の色（明るい・暗いを混ぜて立体的に）と土煙の色
  const DUST = {
    road:    { grains: ["#c8c8d0", "#a8a8b4", "#e0e0e8", "#8c8c98"], cloud: "200,200,210" },
    offroad: { grains: ["#e4c894", "#c8a874", "#a88452", "#7c5a30", "#f0dcb0"], cloud: "196,164,112" },
    ice:     { grains: ["#ffffff", "#ffffff", "#e8f6ff", "#c8e8ff", "#a8d8ff"], cloud: "220,240,255" },
    grass:   { grains: ["#a0a0a0", "#808080"], cloud: "160,160,160" },
  };

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const count = (rate) => Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0);

  // 土煙の丸（中心が濃く外へ薄くなる）を色ごとに1回だけ作って使い回す
  const puffCache = {};
  function puffSprite(rgb) {
    if (puffCache[rgb]) return puffCache[rgb];
    const cv = document.createElement("canvas");
    cv.width = cv.height = 32;
    const c = cv.getContext("2d"), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.5, `rgba(${rgb},0.5)`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    return (puffCache[rgb] = cv);
  }

  function rearWheels(c) {
    const fx = Math.cos(c.angle), fy = Math.sin(c.angle), sx = -fy, sy = fx;
    const S = G.BODY.scale, bx = c.x - fx * 13 * S, by = c.y - fy * 13 * S, w = 9 * S;
    return [bx + sx * w, by + sy * w, bx - sx * w, by - sy * w];
  }
  // 舞い上がる粒（z=高さ）
  function grain(x, y, level, o) {
    if (grains.length >= MAX_GRAINS) grains.shift();
    grains.push(Object.assign({ x, y, z: 0, vx: 0, vy: 0, vz: 0, g: 0.05, level, life: 80, max: 80, size: 1,
      color: "#fff", twinkle: false, settled: false, id: Math.random() * 16 | 0 }, o));
  }
  // 柔らかい土煙・煙
  function puff(x, y, level, o) {
    if (puffs.length >= MAX_PUFFS) puffs.shift();
    puffs.push(Object.assign({ x, y, level, vx: 0, vy: 0, r: 4, grow: 0.25, life: 50, max: 50, alpha: 0.2, rgb: "200,200,200" }, o));
  }

  G.trails = {
    init() { grains = []; puffs = []; },

    update(race) {
      const t = race.track;
      time = race.time;
      for (const c of race.cars) {
        if (!c.trail) c.trail = [];
        const moving = !c.finished && c.crashed <= 0 && c.air <= 0 && Math.abs(c.speed) > 0.4;
        const surface = moving ? t.surface(c) : null, level = moving ? t.level(c) : 0;
        const skid = moving && (c.slip > 0.9 || (c.ctrl.brake && c.speed > 2) || (c.wobble > 0));

        // --- タイヤ痕：すべるほど濃い。止まると縮んで消える
        if (moving) {
          const m = MARK[surface] || MARK.road;
          const str = Math.min(1, m.base + (skid ? 0.45 : 0) + Math.min(0.3, c.slip * 0.15));
          c.trail.push({ w: rearWheels(c), level, surf: MARK[surface] ? surface : "road", str, skid });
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

        // --- 粉：後輪から放物線を描いて舞い上がる。すべるほど多く高く
        if (moving) {
          const s = Math.abs(c.speed), fx = Math.cos(c.angle), fy = Math.sin(c.angle);
          const w = rearWheels(c), d = DUST[surface] || DUST.road;
          const rate = (s * (surface === "road" ? 0.35 : 0.6) + c.slip * 1.0) * 1.8;
          for (let i = count(rate); i--;) {
            const k = Math.random() < 0.5 ? 0 : 2, sp = Math.min(2, s / 2);
            grain(w[k] + rnd(-2, 2), w[k + 1] + rnd(-2, 2), level, {
              vx: -fx * rnd(0.2, 1.1) * sp + rnd(-0.55, 0.55),
              vy: -fy * rnd(0.2, 1.1) * sp + rnd(-0.55, 0.55),
              vz: rnd(0.3, 1.1) * (0.6 + sp * 0.4) * (skid ? 1.5 : 1),
              life: rnd(70, 130), size: surface === "offroad" && Math.random() < 0.15 ? 2 : 1,   // ダートは時々小石
              color: pick(d.grains), twinkle: surface === "ice",
            });
          }
          // 土煙（ダートは常に、ほかの路面はすべった時）
          const cloudRate = surface === "offroad" ? s * 0.12 + c.slip * 0.25 : skid ? 0.25 + c.slip * 0.15 : 0;
          for (let i = count(cloudRate); i--;) {
            const k = Math.random() < 0.5 ? 0 : 2;
            puff(w[k] + rnd(-3, 3), w[k + 1] + rnd(-3, 3), level, {
              vx: -fx * rnd(0.2, 0.6) + rnd(-0.2, 0.2), vy: -fy * rnd(0.2, 0.6) + rnd(-0.2, 0.2),
              r: rnd(3, 5), grow: rnd(0.18, 0.32), life: rnd(40, 70), max: 70,
              alpha: surface === "ice" ? 0.16 : 0.22, rgb: d.cloud,
            });
          }
          // ターボ・バトルダッシュの排気（炎色の煙）
          if (c.turbo > 0 || c.specialTime > 0) {
            puff(c.x - fx * 20, c.y - fy * 20, level, { vx: -fx + rnd(-0.3, 0.3), vy: -fy + rnd(-0.3, 0.3),
              r: 3, grow: 0.35, life: rnd(18, 30), max: 30, alpha: 0.45, rgb: pick(["255,224,96", "255,144,48", "200,200,200"]) });
          }
        }
        // 傷ついた車・残骸の黒煙（立ちのぼってふくらむ）
        const hurt = c.crashed > 0 || (!c.finished && c.hp < G.RULES.maxHp * 0.3);
        if (hurt && Math.random() < (c.crashed > 0 ? 0.5 : 0.25)) {
          const x = c.crashed > 0 ? c.wreckX : c.x, y = c.crashed > 0 ? c.wreckY : c.y;
          puff(x + rnd(-4, 4), y + rnd(-4, 4), c.crashed > 0 ? 0 : t.level(c), {
            vx: rnd(-0.15, 0.15), vy: rnd(-0.7, -0.3), r: 4, grow: 0.3, life: rnd(45, 75), max: 75,
            alpha: 0.5, rgb: pick(["40,40,40", "60,60,60", "30,28,26"]) });
        }
      }

      // 粒：空気抵抗で減速し、重力で落ちる。落ちたら地面に少し残って消える
      for (const p of grains) {
        p.life--;
        if (!p.settled) {
          p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vz -= p.g;
          p.vx *= 0.975; p.vy *= 0.975;
          if (p.z <= 0 && p.vz < 0) { p.z = 0; p.settled = true; p.life = Math.min(p.life, 40); p.max = Math.max(p.life, 1); }
        }
      }
      grains = grains.filter(p => p.life > 0);
      for (const p of puffs) { p.life--; p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96; p.r += p.grow; }
      puffs = puffs.filter(p => p.life > 0);
    },

    // その高さのタイヤ痕・土煙・粉を描く（車より下）
    draw(ctx, level, cars) {
      // --- タイヤ痕：路面×濃さごとに線をまとめて、重ねる線（passes）ごとに一度に描く
      const groups = new Map();
      for (const c of cars) {
        const tr = c.trail;
        if (!tr || tr.length < 2) continue;
        for (let i = 1; i < tr.length; i++) {
          const a = tr[i - 1], b = tr[i];
          if (b.level !== level || a.level !== level) continue;
          if (Math.abs(a.w[0] - b.w[0]) + Math.abs(a.w[1] - b.w[1]) > 30) continue; // ワープ（復帰など）はつながない
          const alpha = (i / tr.length) * b.str;                // しっぽほど薄い
          if (alpha < 0.03) continue;
          const bucket = Math.min(5, Math.floor(alpha * 6));
          const key = b.surf + bucket;
          let gp = groups.get(key);
          if (!gp) groups.set(key, gp = { surf: b.surf, alpha: (bucket + 0.5) / 6, path: new Path2D(), ticks: new Path2D() });
          gp.path.moveTo(a.w[0], a.w[1]); gp.path.lineTo(b.w[0], b.w[1]);
          gp.path.moveTo(a.w[2], a.w[3]); gp.path.lineTo(b.w[2], b.w[3]);
          // トレッド模様：進行方向に直角の短い刻み
          if (i % 3 === 0 && (MARK[b.surf].ticks || b.skid)) {
            const dx = b.w[0] - a.w[0], dy = b.w[1] - a.w[1], L = Math.hypot(dx, dy) || 1, px = -dy / L * 1.6, py = dx / L * 1.6;
            for (const k of [0, 2]) { gp.ticks.moveTo(b.w[k] - px, b.w[k + 1] - py); gp.ticks.lineTo(b.w[k] + px, b.w[k + 1] + py); }
          }
        }
      }
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const gp of groups.values()) {
        for (const [width, rgb, k] of MARK[gp.surf].passes) {
          ctx.lineWidth = width;
          ctx.strokeStyle = `rgba(${rgb},${(gp.alpha * k).toFixed(3)})`;
          ctx.stroke(gp.path);
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(0,0,0,${(gp.alpha * 0.5).toFixed(3)})`;
        ctx.stroke(gp.ticks);
      }

      // --- 土煙（柔らかい丸）
      for (const p of puffs) {
        if (p.level !== level) continue;
        ctx.globalAlpha = p.alpha * Math.min(1, (p.life / p.max) * 1.6);
        const r = p.r;
        ctx.drawImage(puffSprite(p.rgb), p.x - r, p.y - r, r * 2, r * 2);
      }

      // --- 粉：浮いている粒は地面に小さな影、本体は高さぶん上に
      for (const p of grains) {
        if (p.level !== level) continue;
        const k = Math.min(1, (p.life / p.max) * 1.8);
        if (p.z > 1.5) {
          ctx.globalAlpha = 0.22 * k;
          ctx.fillStyle = "#000";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        }
        ctx.globalAlpha = k * (p.settled ? 0.6 : 0.95);
        ctx.fillStyle = p.twinkle && (time + p.id) % 10 < 2 ? "#ffffff" : p.color;
        const s = p.size;
        ctx.fillRect(Math.round(p.x) - (s >> 1), Math.round(p.y - p.z) - (s >> 1), s, s);
        if (p.twinkle && (time + p.id) % 10 === 0) {          // 氷のキラッ（小さな十字）
          ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y - p.z), 3, 1);
          ctx.fillRect(Math.round(p.x), Math.round(p.y - p.z) - 1, 1, 3);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
})(window.GAME);
