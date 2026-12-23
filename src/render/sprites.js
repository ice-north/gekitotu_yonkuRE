// src/render/sprites.js - 車・アイテム・設置物・エフェクトの描画
(function (G) {
  const FC = G.FC;
  let parts = [];
  let overlay = { flash: 0, banner: null };   // 画面全体の白フラッシュと、横切る帯（バナー）
  const MAX_PARTS = 2200;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const add = (p) => { if (parts.length < MAX_PARTS) parts.push(p); };
  const burst = (x, y, n, vmin, vmax, o) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(vmin, vmax);
      add(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v }, typeof o === "function" ? o(i) : o));
    }
  };

  // ===== エフェクト（火花・爆発・破片・数字・光・文字） =====
  G.fx = {
    clear() { parts = []; overlay = { flash: 0, banner: null }; },

    // 体当たりの火花：黄色〜橙の粒＋1ドットの細かい火花＋白い輪
    sparks(x, y, k) {
      burst(x, y, Math.round(8 + 8 * k), 1.5, 2 + 3 * k, () => ({ life: rnd(12, 26), max: 26, size: pick([1, 2, 3]),
        color: pick(["#ffff80", "#ffe040", "#ff9020", "#ffffff"]) }));
      burst(x, y, Math.round(10 * k), 2, 5 + 3 * k, () => ({ life: rnd(8, 16), max: 16, size: 1, color: "#fff8c0" }));
      add({ x, y, life: 12, max: 12, ring: 26 + 14 * k, color: "#ffffff" });
    },
    explosion(x, y) {
      burst(x, y, 26, 1, 5, (i) => ({ life: rnd(20, 45), max: 45, size: rnd(3, 8),
        color: ["#ffffff", "#ffe040", "#ff8020", "#e02010", "#505050"][i % 5] }));
      add({ x, y, life: 18, max: 18, ring: 90, color: "#ffd040" });
      add({ x, y, life: 8, max: 8, flash: 60 });
      add({ x, y, life: 30, max: 30, boom: true });            // 「Bom」の爆発スプライト（2コマ）
    },
    // KOの大爆発：爆発＋光の柱＋煙の柱＋車の色の破片とタイヤが飛ぶ
    bigExplosion(x, y, color) {
      this.explosion(x, y);
      add({ x, y, life: 26, max: 26, pillar: 170 });
      add({ x, y, life: 24, max: 24, ring: 150, color: "#ffffff" });
      for (let i = 0; i < 14; i++) add({ x: x + rnd(-10, 10), y: y + rnd(-6, 6), vx: rnd(-0.4, 0.4), vy: rnd(-1.6, -0.6),
        life: rnd(50, 90), max: 90, size: rnd(6, 12), grow: 0.25, color: pick(["#303030", "#484848", "#202020", "#5a4a40"]), smoke: true });
      this.debris(x, y, color, 30);
      burst(x, y, 4, 2, 4, () => ({ life: 60, max: 60, size: 5, g: 0.18, color: "#101010", vy: -4 }));   // タイヤ
    },
    // 車の破片（車の色＋金属の灰色）。放物線で飛んで落ちる
    debris(x, y, color, n) {
      for (let i = 0; i < Math.min(30, Math.round(n)); i++) {
        const a = Math.random() * Math.PI * 2, v = rnd(1, 4.5);
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5, g: 0.16, life: rnd(30, 55), max: 55,
          size: pick([1, 2, 2, 3]), color: i % 3 ? color : pick(["#c0c0c8", "#808088"]) });
      }
    },
    // ダメージ数字（大きいほど大きく・赤く、ポンと弾む）
    damage(x, y, dmg) {
      add({ x: x + rnd(-6, 6), y, vx: rnd(-0.4, 0.4), vy: -1.3, life: 50, max: 50, num: Math.round(dmg) });
    },
    flash(x, y, r) { add({ x, y, life: 7, max: 7, flash: r }); },
    screenFlash(a) { overlay.flash = Math.max(overlay.flash, a); },
    dust(x, y) {
      burst(x, y, 10, 0.6, 1.8, () => ({ life: rnd(14, 24), max: 24, size: pick([1, 2, 3]), color: "rgba(210,200,180,0.85)" }));
    },
    // 着地の衝撃波（大きいジャンプほど大きく）
    landRing(x, y, k) {
      add({ x, y, life: 16, max: 16, ring: 30 + 30 * k, color: "#f0e8d0" });
      this.dust(x, y);
    },
    // タックル発進：白い輪＋後ろへ土煙＋前へスピード線
    dashBurst(c) {
      const fx = Math.cos(c.angle), fy = Math.sin(c.angle);
      add({ x: c.x, y: c.y, life: 12, max: 12, ring: 34, color: "#ffffff" });
      burst(c.x - fx * 12, c.y - fy * 12, 18, 0.5, 2.5, () => ({ life: rnd(16, 30), max: 30, size: pick([1, 1, 2]),
        color: pick(["#e8e0d0", "#c8c0b0", "#ffffff"]) }));
      for (let i = 0; i < 6; i++) {
        const o = rnd(-10, 10);
        add({ x: c.x - fy * o, y: c.y + fx * o, line: rnd(18, 34), ang: c.angle, life: 10, max: 10, color: "#ffffff" });
      }
    },
    // スピード線（最高速付近・タックル中）
    speedLine(x, y, ang, color) { add({ x, y, line: rnd(10, 22), ang, life: 8, max: 8, color: color || "rgba(255,255,255,0.7)" }); },
    // 壁をこする火花
    wallSparks(x, y) {
      burst(x, y, 3, 1, 3, () => ({ life: rnd(6, 14), max: 14, size: 1, color: pick(["#ffff80", "#ffb040", "#ffffff"]) }));
    },
    // アイテムを取ったキラキラ／ボックスの破片
    sparkle(x, y, color) {
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        add({ x, y, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, life: 24, max: 24, star: 3, color: i % 2 ? "#ffffff" : color });
      }
      add({ x, y, life: 14, max: 14, ring: 30, color });
    },
    boxBreak(x, y, color) {
      burst(x, y, 12, 1, 3.5, () => ({ g: 0.12, life: rnd(20, 35), max: 35, size: pick([2, 3, 4]), color: pick([color, "#ffffff", color]) }));
    },
    // 岩が砕けた：小さな石の塊と1ドットの砂粒が飛び散る
    rubble(x, y) {
      const cols = ["#9a6a34", "#c08848", "#6a4a24", "#3a2a18", "#d8b078"];
      burst(x, y, 16, 1, 3, (i) => ({ g: 0.1, vy: -2, life: rnd(30, 55), max: 55, size: 2 + Math.floor(Math.random() * 3), color: cols[i % 5] }));
      burst(x, y, 30, 0.5, 4, (i) => ({ life: rnd(25, 55), max: 55, size: 1, color: cols[i % 5] }));
      add({ x, y, life: 14, max: 14, ring: 40, color: "#d8c0a0" });
    },
    text(x, y, text, color) { add({ x, y, vy: -0.6, vx: 0, life: 55, max: 55, text, color }); },
    // 大きな文字（拡大から縮んで定位置へ）
    bigText(x, y, text, color) { add({ x, y, vy: -0.3, vx: 0, life: 70, max: 70, big: text, color }); },
    // 画面を横切る帯（LAP・FINAL LAP など）
    banner(text, color) { overlay.banner = { text, color, t: 0 }; },

    update() {
      for (const p of parts) {
        p.life--;
        if (p.vx != null) {
          p.x += p.vx; p.y += p.vy;
          p.vx *= 0.92;
          if (p.g) p.vy += p.g; else if (!p.text && !p.num && !p.big) p.vy *= 0.92;
        }
        if (p.grow) p.size += p.grow;
      }
      parts = parts.filter(p => p.life > 0);
      if (overlay.flash > 0) overlay.flash = Math.max(0, overlay.flash - 0.05);
      if (overlay.banner && ++overlay.banner.t > 110) overlay.banner = null;
    },
    // 文字と数字だけを、立体の画面の上に描く。at … 計算側の位置を画面の位置に直す
    drawTexts(ctx, at) {
      for (const p of parts) { if (!p.text && p.num == null && !p.big) continue; const t = p.life / p.max, age = p.max - p.life, [x, y] = at(p.x, p.y); ctx.globalAlpha = Math.min(1, t * 1.5); if (p.text) G.ui.shadowText(ctx, p.text, x, y - 30, p.color, 30, "center"); else if (p.big) G.ui.shadowText(ctx, p.big, x, y, p.color, 60 * (age < 10 ? 1 + (10 - age) / 10 * 1.5 : 1), "center"); else G.ui.shadowText(ctx, String(p.num), x, y, p.num >= 15 ? "#ff3030" : p.num >= 8 ? "#ff9020" : "#ffe040", Math.min(62, 26 + p.num * 1.2) * (age < 6 ? 1 + (6 - age) / 6 * 0.9 : 1), "center"); }
      ctx.globalAlpha = 1;
    },
    draw(ctx) {
      for (const p of parts) {
        const t = p.life / p.max, age = p.max - p.life;
        ctx.globalAlpha = Math.min(1, t * 1.5);
        if (p.text) {
          G.ui.shadowText(ctx, p.text, p.x, p.y, p.color, 18, "center");
        } else if (p.num != null) {
          const pop = age < 6 ? 1 + (6 - age) / 6 * 0.8 : 1;   // 出た瞬間に大きく弾む
          const size = Math.min(34, 14 + p.num * 0.8) * pop;
          const col = p.num >= 15 ? "#ff3030" : p.num >= 8 ? "#ff9020" : "#ffe040";
          G.ui.shadowText(ctx, String(p.num), p.x, p.y, col, size, "center");
        } else if (p.big) {
          const sc = age < 10 ? 1 + (10 - age) / 10 * 1.5 : 1;
          G.ui.shadowText(ctx, p.big, p.x, p.y, p.color, 44 * sc, "center");
        } else if (p.ring) {
          ctx.strokeStyle = p.color; ctx.lineWidth = 3 * t + 1;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1 - t) + 6, 0, Math.PI * 2); ctx.stroke();
        } else if (p.boom) {
          ctx.globalAlpha = Math.min(1, t * 2);
          sprite(ctx, Math.floor(p.life / 4) % 2 ? "boom" : "boom2", p.x, p.y, 1.4 + (1 - t) * 0.6);
        } else if (p.flash) {
          ctx.fillStyle = "rgba(255,245,210,0.75)";
          ctx.beginPath(); ctx.arc(p.x, p.y, p.flash * t, 0, Math.PI * 2); ctx.fill();
        } else if (p.pillar) {
          // 光の柱：上へ伸びて細くなる
          const w = 26 * t + 4, h = p.pillar * (0.4 + 0.6 * (1 - t));
          const g = ctx.createLinearGradient(0, p.y - h, 0, p.y);
          g.addColorStop(0, "rgba(255,240,180,0)"); g.addColorStop(1, "rgba(255,250,220,0.9)");
          ctx.fillStyle = g; ctx.fillRect(p.x - w / 2, p.y - h, w, h);
        } else if (p.line) {
          ctx.strokeStyle = p.color; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - Math.cos(p.ang) * p.line * t, p.y - Math.sin(p.ang) * p.line * t); ctx.stroke();
        } else if (p.star) {
          ctx.fillStyle = p.color; const x = Math.round(p.x), y = Math.round(p.y), r = p.star;
          ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1);
        } else {
          if (p.smoke) ctx.globalAlpha *= 0.7;
          ctx.fillStyle = p.color;
          const s = Math.round(p.size);
          ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
        }
      }
      ctx.globalAlpha = 1;
    },
    // HUDの上に重ねる：画面フラッシュと、横切る帯
    drawOverlay(ctx) {
      if (overlay.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${overlay.flash})`;
        ctx.fillRect(0, 0, G.W, G.H);
      }
      const b = overlay.banner;
      if (b) {
        // リボン：中央から左右へ開き、文字は光りながら定位置へ。消えるときは薄れて上へ
        const open = Math.min(1, b.t / 12), e = 1 - Math.pow(1 - open, 3);
        const fade = b.t > 90 ? (110 - b.t) / 20 : 1, cy = G.H / 2 - 90 - (1 - fade) * 20;
        const half = G.W / 2 * e;
        ctx.save();
        ctx.globalAlpha = fade;
        const g = ctx.createLinearGradient(G.W / 2 - half, 0, G.W / 2 + half, 0);
        g.addColorStop(0, "rgba(6,8,18,0)"); g.addColorStop(0.2, "rgba(6,8,18,0.82)");
        g.addColorStop(0.8, "rgba(6,8,18,0.82)"); g.addColorStop(1, "rgba(6,8,18,0)");
        ctx.fillStyle = g; ctx.fillRect(G.W / 2 - half, cy - 38, half * 2, 76);
        const lg = ctx.createLinearGradient(G.W / 2 - half, 0, G.W / 2 + half, 0);
        lg.addColorStop(0, G.ui.rgba(b.color, 0)); lg.addColorStop(0.5, G.ui.rgba(b.color, 1)); lg.addColorStop(1, G.ui.rgba(b.color, 0));
        ctx.fillStyle = lg; ctx.fillRect(G.W / 2 - half, cy - 38, half * 2, 2); ctx.fillRect(G.W / 2 - half, cy + 36, half * 2, 2);
        // 文字の後ろの光
        const fl = ctx.createRadialGradient(G.W / 2, cy, 0, G.W / 2, cy, 260);
        fl.addColorStop(0, G.ui.rgba(b.color, 0.28 * (b.t < 20 ? 2 - b.t / 20 : 1))); fl.addColorStop(1, G.ui.rgba(b.color, 0));
        ctx.fillStyle = fl; ctx.fillRect(G.W / 2 - 260, cy - 38, 520, 76);
        const sc = 1 + Math.max(0, 1 - b.t / 10) * 0.35;
        ctx.translate(G.W / 2, cy + 16); ctx.scale(sc, sc);
        G.ui.title(ctx, b.text, 0, 0, b.color, 46, "center");
        ctx.restore();
      }
    },
  };

  // ===== 車 =====
  function frameOf(c, time) {
    const s = Math.abs(c.speed);
    if (s < 0.1) return 0;
    return Math.floor(time / Math.max(2, Math.floor(12 - s * 2))) % 2;
  }
  // プレイヤーの識別色
  G.playerColor = (c) => !c.human ? "#a0a0a0" : c.netSlot != null ? G.NET_COLORS[c.netSlot] : c.player === 0 ? FC.RED : "#3070e8";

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

  // HD-2D用：車1台ぶんの下書きキャンバス（ジャンプの高さまで入る大きさ）
  const CAR_BUF = 128;
  const mkBuf = () => { const c = document.createElement("canvas"); c.width = CAR_BUF; c.height = CAR_BUF; return c; };
  const carBuf = mkBuf(), rimBuf = mkBuf();

  // 1枚絵（スライス）用
  function layer1(ctx, img, x, y, ang, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + Math.PI / 2);
    ctx.scale(sx, sy);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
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
    // 接地影：車の真下にぴったり付いた、ふちがぼやけた楕円（ずらさない）。
    // ジャンプ中も影は地面に残り、高いほど小さく薄くなる（車体が上へ離れて高さが伝わる）
    const S = G.BODY.scale, p = pose(c);
    const k = Math.max(0.55, 1 - p.z * 0.02), a = 0.55 * Math.max(0.3, 1 - p.z / 30);
    const len = 22 * S * k, wid = 18 * S * k;   // 前後・左右の半径（車の大きさに合わせる）
    if (G.hd2d.on) {
      // 左上からの光による落ち影：右下へずれる。高く跳ぶほど遠くへ離れて薄くなる
      const ox = 5 + p.z * 0.6, oy = 7 + p.z * 0.8, a2 = 0.26 * Math.max(0.3, 1 - p.z / 40);
      ctx.save();
      ctx.translate(p.x + ox, p.y + oy);
      ctx.rotate(c.angle);
      ctx.scale(len * 1.05, wid * 1.05);
      const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g2.addColorStop(0, `rgba(20,10,40,${a2})`);
      g2.addColorStop(0.7, `rgba(20,10,40,${a2 * 0.7})`);
      g2.addColorStop(1, "rgba(20,10,40,0)");
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(p.x, p.y + 1);
    ctx.rotate(c.angle);
    ctx.scale(len, wid);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(0.65, `rgba(0,0,0,${a * 0.75})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };


  G.drawCar = function (ctx, c, race) {
    if (c.finished) return;
    const img = G.assets.car(c.carIdx, c.colorIdx);
    const vox = G.voxel.get(c.carIdx, c.colorIdx);        // ドット絵から作った立体の断面（スライス）
    if (!img || !vox) return;
    const S = G.BODY.scale, p = pose(c), crashed = c.crashed > 0;
    const fx = Math.cos(c.angle), fy = Math.sin(c.angle), rx = -fy, ry = fx;
    const zs = S * (1 + p.z * 0.01);  // 高く飛ぶほど手前（大きく）

    // 残像（古いほど薄い）。スターは虹色、それ以外は車の色の影絵
    if (!crashed && c.ghosts.length) {
      const silhouette = G.assets.carShade(c.carIdx, c.colorIdx, "side2");
      for (const g of c.ghosts) {
        ctx.globalAlpha = (g.life / 12) * 0.45;
        if (g.star) { ctx.filter = `hue-rotate(${g.hue % 360}deg) saturate(2) brightness(1.4)`; }
        layer(ctx, g.star ? img : silhouette, 0, g.x, g.y - g.z - p.h, g.angle, zs, zs);
        ctx.filter = "none";
      }
      ctx.globalAlpha = 1;
    }

    // ターボの噴射（車体の後ろ・車体の高さ）
    if (!crashed && (c.turbo > 0 || c.specialTime > 0)) {
      ctx.fillStyle = race.time % 4 < 2 ? "#ffe040" : "#ff6020";
      ctx.beginPath();
      ctx.arc(p.x - fx * 20 * S, p.y - fy * 20 * S - p.z - p.h * 0.5, (6 + Math.random() * 4) * S, 0, Math.PI * 2);
      ctx.fill();
    }

    let alpha = 1;
    if (crashed) alpha = 0.55;
    else if (c.invincible > 0 && Math.floor(c.invincible / 4) % 2) alpha = 0.35;
    else if (c.hp < G.RULES.maxHp * 0.25) alpha = 0.65 + Math.sin(race.time * 0.4) * 0.35;
    const at = (t) => {                           // 高さ割合 t（0=下 … 1=天面）での描画位置
      const h = p.z + p.h * t;
      return [p.x + (rx * p.roll - fx * p.pitch) * t, p.y + (ry * p.roll - fy * p.pitch) * t - h,
        zs * (1 - Math.abs(p.roll) * 0.015 * t)];
    };
    // 立体：下の段から順に、その高さにある断面だけを重ねる（天面の色・側面の色はスライス側に焼き込み済み）。
    // 拡大表示（メニューの展示）では段のすき間が開かないよう、1段を何回かに分けて描く
    const slices = vox[crashed ? 0 : frameOf(c, race.time)], NS = slices.length;
    const scr = Math.abs(ctx.getTransform().a) || 1;
    const sub = Math.max(1, Math.ceil(p.h * scr / NS / 1.2));
    const drawBody = (g) => {
      for (let i = 0; i < NS; i++) for (let s = 1; s <= sub; s++) {
        const [x, y, sx] = at((i + s / sub) / NS);
        layer1(g, slices[i], x, y, c.angle, sx, zs);
      }
    };
    const glow = !crashed && (c.star > 0 || c.specialTime > 0);
    const hd = G.hd2d && G.hd2d.on && scr === 1 && !c.showcase;

    if (!hd) {
      // ふつうの描き方（メニューの展示・HD-2D OFF）
      ctx.save();
      ctx.globalAlpha = alpha;
      if (glow) { ctx.shadowColor = c.star > 0 ? `hsl(${(race.time * 12) % 360},100%,60%)` : FC.YELLOW; ctx.shadowBlur = c.star > 0 ? 18 : 12; }
      drawBody(ctx);
      ctx.restore();
    } else {
      // HD-2D：車を小さなキャンバスに描いてから貼る。リムライト・映り込み・スポットライトを足しやすくするため
      const R = CAR_BUF / 2, cx = Math.round(p.x), cy = Math.round(p.y - p.z - p.h * 0.5);
      const bc = carBuf.getContext("2d");
      bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, CAR_BUF, CAR_BUF);
      bc.setTransform(1, 0, 0, 1, R - cx, R - cy);
      drawBody(bc);
      bc.setTransform(1, 0, 0, 1, 0, 0);
      // 氷の上：床に車がうっすら映る（上下を返して下へ）
      if (!crashed && p.z < 2 && race.track && race.track.surface(c) === "ice") {
        ctx.save();
        ctx.globalAlpha = 0.3 * alpha;
        ctx.translate(cx, p.y + 1); ctx.scale(1, -0.8);            // 接地線（車の真下）を境に上下を返す
        ctx.drawImage(carBuf, -R, cy - R - (p.y + 1));
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      if (glow) { ctx.shadowColor = c.star > 0 ? `hsl(${(race.time * 12) % 360},100%,60%)` : FC.YELLOW; ctx.shadowBlur = c.star > 0 ? 18 : 12; }
      ctx.drawImage(carBuf, cx - R, cy - R);
      ctx.restore();
      // リムライト：左上からの光で、車の輪郭の左上側が細く光る（右下へずらした自分で消して、ふちだけ残す）
      const rc = rimBuf.getContext("2d");
      rc.globalCompositeOperation = "copy"; rc.drawImage(carBuf, 0, 0);
      rc.globalCompositeOperation = "destination-out"; rc.drawImage(carBuf, 1, 1);
      rc.globalCompositeOperation = "source-in"; rc.fillStyle = "#fff2d8"; rc.fillRect(0, 0, CAR_BUF, CAR_BUF);
      ctx.save();
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.55 * alpha;
      ctx.drawImage(rimBuf, cx - R, cy - R);
      // スポットライト：光だまりの下を通ると車も明るく照らされる
      const lit = G.hd2d.lightAt ? G.hd2d.lightAt(p.x, p.y) : 0;
      if (lit > 0.02) { ctx.globalAlpha = lit * 0.38 * alpha; ctx.drawImage(carBuf, cx - R, cy - R); }
      ctx.restore();
      // きらめき：ときどき車体の上でキラッと光る（ブルームでにじむ）
      const ph = (race.time + c.id * 53) % 170;
      if (!crashed && ph < 14) {
        const k = Math.sin(ph / 14 * Math.PI), [tx, ty] = at(1);
        const gx = tx - fx * 2 + rx * 2, gy = ty - fy * 2 + ry * 2, L = 5 + 6 * k;
        ctx.save();
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = k * alpha;
        ctx.fillStyle = "#fffbe8";
        ctx.fillRect(gx - L, gy - 0.5, L * 2, 1); ctx.fillRect(gx - 0.5, gy - L, 1, L * 2);
        ctx.fillRect(gx - 1, gy - 1, 2, 2);
        ctx.restore();
      }
    }
    if (crashed || c.showcase) return;               // 展示用（メニューの車）はHPバーなし

    // HPバーとタグ（車体の高さに合わせて上下）
    const top = p.y - p.z - p.h + 22 * (1 - S), bw = 36, hpR = c.hp / G.RULES.maxHp;
    ctx.fillStyle = FC.DKGRAY; ctx.fillRect(p.x - bw / 2, top - 26, bw, 4);
    ctx.fillStyle = hpR > 0.5 ? FC.GREEN : hpR > 0.25 ? FC.YELLOW : FC.RED;
    ctx.fillRect(p.x - bw / 2, top - 26, bw * hpR, 4);
    if (c.human && !c.noTag) {
      ctx.fillStyle = G.playerColor(c);
      ctx.fillRect(p.x - 13, top - 42, 26, 13);
      G.ui.text(ctx, c.label || (c.player + 1) + "P", p.x, top - 32, FC.WHITE, 12, "center");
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
  // 岩：削れるとヒビが増え、当たった瞬間に揺れる。壊れている間は描かない（復活時はふわっと現れる）
  G.drawRock = function (ctx, r, time) {
    if (r.broken) return;
    const k = r.appear == null ? 1 : r.appear;
    const shake = time != null && time - r.hitAt < 10 ? Math.sin((time - r.hitAt) * 2.5) * 2 : 0;
    const x = r.x + shake, y = r.y;
    ctx.globalAlpha = k;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    if (G.hd2d.on) {   // 左上からの光で右下へ伸びる落ち影
      ctx.fillStyle = "rgba(20,10,40,0.22)";
      ctx.beginPath(); ctx.ellipse(r.x + 7, r.y + 9, 17 * k, 13 * k, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.35)";
    }
    ctx.beginPath(); ctx.ellipse(r.x + 1, r.y + 3, 16 * k, 12 * k, 0, 0, Math.PI * 2); ctx.fill();
    sprite(ctx, "rock", x, y, 1.15 * (0.6 + 0.4 * k));
    // ヒビ（耐久が減るほど増える）
    const lost = r.maxHp ? 1 - r.hp / r.maxHp : 0;
    if (lost > 0.2) {
      ctx.fillStyle = "#1a1008";
      const px = (dx, dy, w, h) => ctx.fillRect(Math.round(x + dx), Math.round(y + dy), w, h);
      px(-6, -8, 2, 2); px(-4, -6, 2, 2); px(-3, -4, 2, 2); px(-1, -2, 2, 2); px(-2, 0, 2, 2);  // 1本目
      if (lost > 0.55) {
        px(5, -6, 2, 2); px(4, -3, 2, 2); px(6, -1, 2, 2); px(4, 2, 2, 2); px(5, 5, 2, 2);       // 2本目
        px(-7, 3, 2, 2); px(-5, 4, 2, 2); px(-3, 6, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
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
