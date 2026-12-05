// src/render/sprites.js - 車・アイテム・設置物・エフェクトの描画
(function (G) {
  const FC = G.FC;
  let parts = [];

  // ===== エフェクト（火花・爆発・砂ぼこり・浮かぶ文字） =====
  G.fx = {
    clear() { parts = []; },
    sparks(x, y, k) {
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3 * k;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 14 + Math.random() * 10, max: 24,
          size: 2 + Math.random() * 3, color: Math.random() < 0.5 ? "#ffff40" : "#ff9020" });
      }
      parts.push({ x, y, life: 12, max: 12, ring: 34, color: "#ffffff" });
    },
    explosion(x, y) {
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 5;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 20 + Math.random() * 25, max: 45,
          size: 3 + Math.random() * 5, color: ["#ffffff", "#ffe040", "#ff8020", "#e02010", "#505050"][i % 5] });
      }
      parts.push({ x, y, life: 18, max: 18, ring: 90, color: "#ffd040" });
      parts.push({ x, y, life: 8, max: 8, flash: 60 });
      parts.push({ x, y, life: 30, max: 30, boom: true });            // 「Bom」の爆発スプライト（2コマ）
    },
    dust(x, y) {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        parts.push({ x, y, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, life: 18, max: 18, size: 4, color: "rgba(200,190,170,0.8)" });
      }
    },
    text(x, y, text, color) { parts.push({ x, y, vy: -0.6, vx: 0, life: 55, max: 55, text, color }); },
    update() {
      for (const p of parts) {
        p.life--;
        if (p.vx != null) { p.x += p.vx; p.y += p.vy; p.vx *= 0.92; if (!p.text) p.vy *= 0.92; }
      }
      parts = parts.filter(p => p.life > 0);
    },
    draw(ctx) {
      for (const p of parts) {
        const t = p.life / p.max;
        ctx.globalAlpha = Math.min(1, t * 1.5);
        if (p.text) {
          G.ui.shadowText(ctx, p.text, p.x, p.y, p.color, 18, "center");
        } else if (p.ring) {
          ctx.strokeStyle = p.color; ctx.lineWidth = 3 * t;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1 - t) + 6, 0, Math.PI * 2); ctx.stroke();
        } else if (p.boom) {
          ctx.globalAlpha = Math.min(1, t * 2);
          sprite(ctx, Math.floor(p.life / 4) % 2 ? "boom" : "boom2", p.x, p.y, 1.4 + (1 - t) * 0.6);
        } else if (p.flash) {
          ctx.fillStyle = "rgba(255,240,200,0.7)";
          ctx.beginPath(); ctx.arc(p.x, p.y, p.flash * t, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
        }
      }
      ctx.globalAlpha = 1;
    },
  };

  // ===== 車 =====
  function frameOf(c, time) {
    const s = Math.abs(c.speed);
    if (s < 0.1) return 0;
    return Math.floor(time / Math.max(2, Math.floor(12 - s * 2))) % 2;
  }
  // プレイヤーの識別色
  G.playerColor = (c) => !c.human ? "#a0a0a0" : c.player === 0 ? FC.RED : "#3070e8";

  // ===== 擬似立体の車 =====
  // 真上から見た1枚スプライトを「暗い側面レイヤー×数枚 ＋ 本体」で積み重ねて厚みを出す。
  // 高い位置ほど画面上へずらし（カメラが少し手前から見下ろしている想定）、影は右下へ。
  // ロール（左右の傾き）・ピッチ（前後の傾き）は上のレイヤーほど大きくずらして表現する。
  function layer(ctx, img, frame, x, y, ang, sx, sy) {
    const fw = img.width / 2, fh = img.height;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + Math.PI / 2);
    ctx.scale(sx, sy);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, frame * fw, 0, fw, fh, -fw / 2, -fh / 2, fw, fh);
    ctx.restore();
  }

  // 車体の姿勢（クラッシュ中は少し傾いた残骸）
  function pose(c) {
    const B = G.BODY, b = c.body, H = B.layers * B.layerStep * B.scale;
    if (c.crashed > 0) return { x: c.wreckX, y: c.wreckY, z: 0, h: H * 0.6, roll: 3, pitch: -2, n: B.layers - 2 };
    return {
      x: c.x, y: c.y, z: b.z,
      h: Math.max(1, H + b.heave * 0.6),  // サスの伸び縮みで車体の厚みが変わる
      roll: b.roll, pitch: b.pitch, n: B.layers,
    };
  }

  // 影（車より先に、同じ高さの全車ぶんまとめて描く）
  G.drawCarShadow = function (ctx, c) {
    if (c.finished) return;
    const img = G.assets.carShade(c.carIdx, c.colorIdx, "shadow");
    if (!img) return;
    // 地面にいるときは車の真下（わずかに右下）に濃く。ジャンプで高いほど右下へ離れて薄く小さく
    const S = G.BODY.scale, p = pose(c), s = S * (1.04 - Math.min(0.25, p.z * 0.006));
    ctx.globalAlpha = 0.42 * Math.max(0.35, 1 - p.z / 50);
    layer(ctx, img, 0, p.x + 1 + p.z * 0.45, p.y + 2 + p.z * 0.7, c.angle, s, s);
    ctx.globalAlpha = 1;
  };

  const SIDE_TONES = ["side0", "side1", "side2"];   // 下ほど暗く、上ほど明るい側面

  G.drawCar = function (ctx, c, race) {
    if (c.finished) return;
    const img = G.assets.car(c.carIdx, c.colorIdx);
    const sides = SIDE_TONES.map(k => G.assets.carShade(c.carIdx, c.colorIdx, k));
    const rim = G.assets.carShade(c.carIdx, c.colorIdx, "rim");
    if (!img || sides.some(s => !s) || !rim) return;
    const S = G.BODY.scale, p = pose(c), crashed = c.crashed > 0;
    const fx = Math.cos(c.angle), fy = Math.sin(c.angle), rx = -fy, ry = fx;
    const zs = S * (1 + p.z * 0.01);  // 高く飛ぶほど手前（大きく）

    // ターボの噴射（車体の後ろ・車体の高さ）
    if (!crashed && (c.turbo > 0 || c.specialTime > 0)) {
      ctx.fillStyle = race.time % 4 < 2 ? "#ffe040" : "#ff6020";
      ctx.beginPath();
      ctx.arc(p.x - fx * 20 * S, p.y - fy * 20 * S - p.z - p.h * 0.5, (6 + Math.random() * 4) * S, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    if (crashed) ctx.globalAlpha = 0.55;
    else if (c.invincible > 0 && Math.floor(c.invincible / 4) % 2) ctx.globalAlpha = 0.35;
    else if (c.hp < G.RULES.maxHp * 0.25) ctx.globalAlpha = 0.65 + Math.sin(race.time * 0.4) * 0.35;
    const at = (t) => {                           // 高さ割合 t（0=下 … 1=天面）での描画位置
      const h = p.z + p.h * t;
      return [p.x + (rx * p.roll - fx * p.pitch) * t, p.y + (ry * p.roll - fy * p.pitch) * t - h,
        zs * (1 - Math.abs(p.roll) * 0.015 * t)];
    };
    for (let i = 0; i < p.n; i++) {               // 側面（下ほど暗い）
      const t = i / p.n, [x, y, sx] = at(t);
      layer(ctx, sides[Math.min(2, Math.floor(t * 3))], 0, x, y, c.angle, sx, zs);
    }
    // 天面のフチのハイライト（左上から光が当たる想定で、本体の1px左上に明るい版）
    {
      const [x, y, sx] = at(1);
      layer(ctx, rim, 0, x - 1, y - 1, c.angle, sx, zs);
      if (c.star > 0) { ctx.shadowColor = `hsl(${(race.time * 12) % 360},100%,60%)`; ctx.shadowBlur = 18; }
      else if (c.specialTime > 0) { ctx.shadowColor = FC.YELLOW; ctx.shadowBlur = 12; }
      layer(ctx, img, crashed ? 0 : frameOf(c, race.time), x, y, c.angle, sx, zs);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    if (crashed) return;

    // HPバーとタグ（車体の高さに合わせて上下）
    const top = p.y - p.z - p.h + 22 * (1 - S), bw = 36, hpR = c.hp / G.RULES.maxHp;
    ctx.fillStyle = FC.DKGRAY; ctx.fillRect(p.x - bw / 2, top - 26, bw, 4);
    ctx.fillStyle = hpR > 0.5 ? FC.GREEN : hpR > 0.25 ? FC.YELLOW : FC.RED;
    ctx.fillRect(p.x - bw / 2, top - 26, bw * hpR, 4);
    if (c.human) {
      ctx.fillStyle = G.playerColor(c);
      ctx.fillRect(p.x - 13, top - 42, 26, 13);
      G.ui.text(ctx, (c.player + 1) + "P", p.x, top - 32, FC.WHITE, 12, "center");
    }
  };

  // ===== アイテムボックス・設置物・岩 =====
  G.drawBox = function (ctx, box, time) {
    const bob = Math.sin(time * 0.1 + box.x) * 2;
    const x = box.x - 11, y = box.y - 11 + bob;
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(x + 4, box.y - 7, 22, 22);
    ctx.fillStyle = `hsl(${(time * 4 + box.x) % 360},80%,55%)`; ctx.fillRect(x, y, 22, 22);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(x + 2, y + 2, 18, 4);
    ctx.strokeStyle = FC.WHITE; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, 20, 20);
    G.ui.text(ctx, "?", box.x + 1, y + 17, FC.WHITE, 20, "center");
  };
  function sprite(ctx, name, x, y, scale) {
    const img = G.assets.sprite(name);
    if (!img) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, x - img.width * scale / 2, y - img.height * scale / 2, img.width * scale, img.height * scale);
  }
  G.drawSprite = sprite;
  G.drawRock = function (ctx, r) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(r.x + 4, r.y + 6, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
    sprite(ctx, "rock", r.x, r.y, 1.15);
  };
  G.drawOil = function (ctx, o) {
    ctx.globalAlpha = Math.min(1, o.ttl / 60);
    sprite(ctx, "oil", o.x, o.y, 1.3);
    ctx.globalAlpha = 1;
  };
  // 爆弾（手描き）：黒い玉＋導火線。地面で点滅し、導火線が短いほど速く点滅
  G.drawBombIcon = function (ctx, x, y, s, lit) {
    ctx.fillStyle = lit ? "#e02010" : "#202028";
    ctx.beginPath(); ctx.arc(x, y + 2 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(x - 5 * s, y - 3 * s, 3 * s, 3 * s);
    ctx.fillStyle = "#c0a060"; ctx.fillRect(x + 4 * s, y - 10 * s, 3 * s, 6 * s);
    ctx.fillStyle = Math.random() < 0.5 ? "#ffe040" : "#ff6020";
    ctx.fillRect(x + 4 * s, y - 13 * s, 4 * s, 4 * s);
  };
  G.drawBomb = function (ctx, b, time) {
    const h = b.fly > 0 ? Math.sin(Math.PI * b.fly / 28) * 16 : 0;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    const blink = b.fly <= 0 && Math.floor(time / (b.fuse < 20 ? 3 : 8)) % 2 === 1;
    G.drawBombIcon(ctx, b.x, b.y - h, 1, blink);
  };
})(window.GAME);
