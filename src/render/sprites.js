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

  G.drawCar = function (ctx, c, race) {
    if (c.finished) return;
    if (c.crashed > 0) {
      // 残骸と煙
      ctx.globalAlpha = 0.45;
      G.ui.carSprite(ctx, c.carIdx, c.colorIdx, c.wreckX, c.wreckY, 1, 0, c.angle + Math.PI / 2);
      ctx.globalAlpha = 1;
      if (race.time % 6 === 0) G.fx.dust(c.wreckX, c.wreckY);
      return;
    }
    const airH = c.air > 0 ? Math.sin(Math.PI * (1 - c.air / c.airMax)) : 0;
    if (airH > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(c.x + airH * 14, c.y + airH * 22, 14 - airH * 4, 9 - airH * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // ターボの噴射
    if (c.turbo > 0 || c.specialTime > 0) {
      const bx = c.x - Math.cos(c.angle) * 20, by = c.y - Math.sin(c.angle) * 20;
      ctx.fillStyle = race.time % 4 < 2 ? "#ffe040" : "#ff6020";
      ctx.beginPath(); ctx.arc(bx, by, 6 + Math.random() * 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save();
    if (c.invincible > 0 && Math.floor(c.invincible / 4) % 2) ctx.globalAlpha = 0.35;
    else if (c.hp < G.RULES.maxHp * 0.25) ctx.globalAlpha = 0.65 + Math.sin(race.time * 0.4) * 0.35;
    if (c.star > 0) {
      ctx.shadowColor = `hsl(${(race.time * 12) % 360},100%,60%)`;
      ctx.shadowBlur = 18;
    } else if (c.specialTime > 0) {
      ctx.shadowColor = FC.YELLOW; ctx.shadowBlur = 12;
    }
    G.ui.carSprite(ctx, c.carIdx, c.colorIdx, c.x, c.y, 1 + airH * 0.45, frameOf(c, race.time), c.angle + Math.PI / 2);
    ctx.restore();
    ctx.globalAlpha = 1;

    // HPバーとタグ（1P/2P/CPU）
    const bw = 36, hpR = c.hp / G.RULES.maxHp;
    ctx.fillStyle = FC.DKGRAY; ctx.fillRect(c.x - bw / 2, c.y - 26, bw, 4);
    ctx.fillStyle = hpR > 0.5 ? FC.GREEN : hpR > 0.25 ? FC.YELLOW : FC.RED;
    ctx.fillRect(c.x - bw / 2, c.y - 26, bw * hpR, 4);
    if (c.human) {
      ctx.fillStyle = G.playerColor(c);
      ctx.fillRect(c.x - 13, c.y - 42, 26, 13);
      G.ui.text(ctx, (c.player + 1) + "P", c.x, c.y - 32, FC.WHITE, 12, "center");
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
