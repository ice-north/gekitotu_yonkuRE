// src/render/trails.js - 走った跡（タイヤ痕）と、後ろに残る煙・塵
// ・タイヤ痕：床に描きためるレイヤー（地上／橋の上で別）。少しずつ薄れていく
// ・煙・塵：車の後ろから出る粒。ダートは土ぼこり、氷は白い氷の粉、舗装はスキール時のタイヤ煙
(function (G) {
  let layers = [null, null];
  let puffs = [];

  // 路面ごとのタイヤ痕の色（常に残る路面と、すべった時だけ残る路面）
  const MARK = {
    offroad: { color: "rgba(60,38,16,0.30)", always: true },
    ice:     { color: "rgba(255,255,255,0.22)", always: true },
    road:    { color: "rgba(20,20,24,0.45)", always: false },
  };

  function rearWheels(c) {
    const fx = Math.cos(c.angle), fy = Math.sin(c.angle), sx = -fy, sy = fx;
    const bx = c.x - fx * 13, by = c.y - fy * 13;
    return [[bx + sx * 9, by + sy * 9], [bx - sx * 9, by - sy * 9]];
  }

  function emit(x, y, level, o) {
    puffs.push(Object.assign({ x, y, level, vx: 0, vy: 0, life: 40, max: 40, size: 2, grow: 0, color: "#fff" }, o));
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  // 1フレームの発生数（小数は確率で）
  const count = (rate) => Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0);

  G.trails = {
    init() {
      layers = [0, 1].map(() => {
        const cv = document.createElement("canvas");
        cv.width = G.W; cv.height = G.H;
        return cv;
      });
      puffs = [];
    },

    // 毎フレーム：各車の跡と煙を出す
    update(race) {
      const t = race.track;
      for (const c of race.cars) {
        const moving = !c.finished && c.crashed <= 0 && c.air <= 0 && Math.abs(c.speed) > 0.5;
        const wheels = moving ? rearWheels(c) : null;
        const surface = moving ? t.surface(c) : null;
        const level = moving ? t.level(c) : 0;

        // --- タイヤ痕 ---
        const m = MARK[surface];
        const skid = c.slip > 0.9 || (c.ctrl.brake && c.speed > 2.2) || (c.ctrl.accel && c.speed < 1.2 && c.speed > 0.5);
        if (m && (m.always || skid) && c._wheels && c._wheelsLevel === level) {
          const g = layers[level].getContext("2d");
          g.strokeStyle = m.color;
          g.lineWidth = skid ? 4 : 3;
          g.lineCap = "round";
          for (let k = 0; k < 2; k++) {
            const [x0, y0] = c._wheels[k], [x1, y1] = wheels[k];
            if (Math.hypot(x1 - x0, y1 - y0) > 20) continue; // 復帰などのワープは描かない
            g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
          }
        }
        c._wheels = wheels;
        c._wheelsLevel = level;

        // --- 煙・塵 ---
        if (moving) {
          const s = Math.abs(c.speed), fx = Math.cos(c.angle), fy = Math.sin(c.angle);
          const back = (spread) => ({ vx: -fx * rnd(0.2, 0.8) + rnd(-spread, spread), vy: -fy * rnd(0.2, 0.8) + rnd(-spread, spread) });
          const w = wheels[Math.random() < 0.5 ? 0 : 1];
          if (surface === "offroad") {
            for (let i = count(s * 0.6 + c.slip * 0.8); i--;) emit(w[0], w[1], level, Object.assign(back(0.45), {
              life: rnd(45, 80), size: pick([2, 3, 4, 5]), grow: 0.07, color: pick(["#d8bc88", "#c8a874", "#a88452", "#8c6a3c"]) }));
          } else if (surface === "ice") {
            for (let i = count(s * 0.6 + c.slip * 0.9); i--;) emit(w[0], w[1], level, Object.assign(back(0.6), {
              life: rnd(40, 75), size: pick([2, 2, 3]), color: pick(["#ffffff", "#ffffff", "#e8f6ff", "#c8e8ff"]) }));
          } else if (skid && surface === "road") {
            for (let i = count(1.0 + c.slip * 0.8); i--;) emit(w[0], w[1], level, Object.assign(back(0.4), {
              life: rnd(40, 70), size: pick([3, 4]), grow: 0.12, color: pick(["#e0e0e8", "#c8c8d0", "#a8a8b4"]) }));
          }
          // ターボ・バトルダッシュの排気
          if (c.turbo > 0 || c.specialTime > 0) {
            emit(c.x - fx * 20, c.y - fy * 20, level, Object.assign(back(0.3), {
              life: rnd(15, 28), size: 3, grow: 0.1, color: pick(["#ffe060", "#ff9030", "#c0c0c0"]) }));
          }
        }
        // 傷ついた車は黒煙（クラッシュ中の残骸も）
        const hurt = c.crashed > 0 || (!c.finished && c.hp < G.RULES.maxHp * 0.3);
        if (hurt && Math.random() < (c.crashed > 0 ? 0.5 : 0.25)) {
          const x = c.crashed > 0 ? c.wreckX : c.x, y = c.crashed > 0 ? c.wreckY : c.y;
          emit(x + rnd(-4, 4), y + rnd(-4, 4), c.crashed > 0 ? 0 : t.level(c), {
            vx: rnd(-0.15, 0.15), vy: rnd(-0.6, -0.25), life: rnd(35, 60), size: 4, grow: 0.12,
            color: pick(["#303030", "#484848", "#202020"]) });
        }
      }

      // 粒の更新
      for (const p of puffs) {
        p.life--; p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; p.size += p.grow;
      }
      puffs = puffs.filter(p => p.life > 0);
      if (puffs.length > 1500) puffs.splice(0, puffs.length - 1500);

      // タイヤ痕は少しずつ薄れる
      if (race.time % 30 === 0) {
        for (const cv of layers) {
          const g = cv.getContext("2d");
          g.globalCompositeOperation = "destination-out";
          g.fillStyle = "rgba(0,0,0,0.035)";
          g.fillRect(0, 0, G.W, G.H);
          g.globalCompositeOperation = "source-over";
        }
      }
    },

    // その高さのタイヤ痕と煙を描く（車より下）
    draw(ctx, level) {
      if (layers[level]) ctx.drawImage(layers[level], 0, 0);
      for (const p of puffs) {
        if (p.level !== level) continue;
        ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.6) * 0.85;
        ctx.fillStyle = p.color;
        const s = Math.round(p.size);
        ctx.fillRect(Math.round(p.x) - (s >> 1), Math.round(p.y) - (s >> 1), s, s);
      }
      ctx.globalAlpha = 1;
    },
  };
})(window.GAME);
