// src/render/ui.js - UIの共通部品（HD-2D風：ドット絵の世界＋光・ガラス・金の縁取り）
// 文字：小さい文字＝ドット書体（英字 Press Start 2P／日本語 DotGothic16）
//       見出し・大きな数字＝モダンな極太（英数 Russo One／日本語 Dela Gothic One）を金属グラデで
// パネル（ガラス＋金の枠）は大きさごとに画像をキャッシュして、毎フレーム描いても軽くする
(function (G) {
  const EN = "'Press Start 2P', monospace";
  const JP = "'DotGothic16', sans-serif";
  const D_EN = "'Russo One', 'Dela Gothic One', 'Arial Black', sans-serif";
  const D_JP = "'Dela Gothic One', 'IPAGothic', 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";
  const hasJp = (t) => /[぀-ヿ一-龯！-～▲▼◀▶←→↑↓★☆]/.test(t);   // 記号の矢印も和文書体で（英字ドット書体には無い）

  // 色のトークン
  const T = G.UI = {
    glassTop: "rgba(30,38,66,0.88)", glassBot: "rgba(8,10,22,0.92)",
    gold: "#e9c46a", goldHi: "#fff3c4", goldLo: "#8a6a2a",
    cyan: "#7fe7ff", red: "#ff5468", text: "#f3efe6", dim: "#9aa3b8", ink: "#05070d",
  };

  // 表示用フォントを先に読み込んでおく（読み込めなければ端末の太字で代わりに描く）
  if (document.fonts && document.fonts.load) {
    ["40px 'Dela Gothic One'", "40px 'Russo One'", "16px 'DotGothic16'", "16px 'Press Start 2P'"].forEach(f => {
      document.fonts.load(f, "激突四駆RE").catch(() => {});
    });
  }

  function font(text, size) {
    return hasJp(text) ? `${size}px ${JP}` : `${Math.floor(size * 0.7)}px ${EN}`;
  }
  function dfont(text, size) {
    return hasJp(text) ? `${size}px ${D_JP}` : `${Math.floor(size * 0.92)}px ${D_EN}`;
  }

  // 色の計算（#rrggbb を混ぜる）
  function rgb(c) {
    if (!c || c[0] !== "#") return [255, 255, 255];
    if (c.length === 4) c = "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  }
  function mix(a, b, k) {
    const A = rgb(a), B = rgb(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(",")})`;
  }
  function rgba(c, a) { const A = rgb(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ===== パネル（キャッシュつき） =====
  const PAD = 28;
  const panelCache = new Map();
  function buildPanel(w, h, accent, selected, flat) {
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(w + PAD * 2); cv.height = Math.ceil(h + PAD * 2);
    const c = cv.getContext("2d");
    const x = PAD, y = PAD, r = Math.min(12, h / 4);
    // 落ち影（下にやわらかく）
    c.save();
    if (typeof c.filter === "string") c.filter = "blur(7px)";
    c.fillStyle = "rgba(0,0,0,0.55)";
    roundRect(c, x + 2, y + 8, w - 4, h - 2, r); c.fill();
    c.restore();
    // 選択中：アクセント色の外光
    if (selected) {
      c.save();
      c.shadowColor = rgba(accent || T.gold, 0.85); c.shadowBlur = 20;
      c.strokeStyle = rgba(accent || T.gold, 0.9); c.lineWidth = 3;
      roundRect(c, x, y, w, h, r); c.stroke();
      c.restore();
    }
    // ガラスの地
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, flat ? "rgba(22,26,44,0.78)" : T.glassTop);
    g.addColorStop(1, flat ? "rgba(8,10,20,0.82)" : T.glassBot);
    c.fillStyle = g; roundRect(c, x, y, w, h, r); c.fill();
    // 上半分の映り込み
    c.save(); roundRect(c, x, y, w, h, r); c.clip();
    const sh = c.createLinearGradient(0, y, 0, y + Math.min(h, 60));
    sh.addColorStop(0, "rgba(255,255,255,0.10)"); sh.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = sh; c.fillRect(x, y, w, Math.min(h, 60));
    if (accent && !selected) {                     // 左端のアクセント帯
      const ag = c.createLinearGradient(x, 0, x + 6, 0);
      ag.addColorStop(0, rgba(accent, 0.95)); ag.addColorStop(1, rgba(accent, 0.2));
      c.fillStyle = ag; c.fillRect(x, y, 5, h);
    }
    c.restore();
    // 金の枠（外：グラデ、内：細く薄く）
    const bg = c.createLinearGradient(0, y, 0, y + h);
    const base = selected ? (accent || T.gold) : flat ? "#6a6a88" : T.gold;
    bg.addColorStop(0, mix(base, "#ffffff", 0.55)); bg.addColorStop(0.5, base); bg.addColorStop(1, mix(base, "#000000", 0.45));
    c.strokeStyle = bg; c.lineWidth = 1.6;
    roundRect(c, x + 0.8, y + 0.8, w - 1.6, h - 1.6, r); c.stroke();
    c.strokeStyle = rgba(base, 0.22); c.lineWidth = 1;
    roundRect(c, x + 4.5, y + 4.5, w - 9, h - 9, Math.max(2, r - 4)); c.stroke();
    // 四隅の飾り（小さなひし形）
    if (!flat && w > 60 && h > 40) {
      c.fillStyle = mix(base, "#ffffff", 0.4);
      for (const [cx, cy] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
        c.beginPath(); c.moveTo(cx, cy - 3); c.lineTo(cx + 3, cy); c.lineTo(cx, cy + 3); c.lineTo(cx - 3, cy); c.closePath(); c.fill();
      }
    }
    return cv;
  }
  function panel(ctx, x, y, w, h, opt) {
    opt = opt || {};
    w = Math.round(w); h = Math.round(h);
    const key = `${w}|${h}|${opt.accent || ""}|${opt.selected ? 1 : 0}|${opt.flat ? 1 : 0}`;
    let cv = panelCache.get(key);
    if (!cv) {
      if (panelCache.size > 300) panelCache.clear();
      cv = buildPanel(w, h, opt.accent, opt.selected, opt.flat);
      panelCache.set(key, cv);
    }
    ctx.drawImage(cv, Math.round(x) - PAD, Math.round(y) - PAD);
    if (opt.selected) sheen(ctx, x, y, w, h);
  }
  // 選択中の項目：光の帯がゆっくり横切る
  function sheen(ctx, x, y, w, h) {
    const t = (G.frameNo || 0) % 150;
    if (t > 60) return;
    const p = x - 120 + (w + 240) * (t / 60);
    ctx.save();
    roundRect(ctx, x, y, w, h, Math.min(12, h / 4)); ctx.clip();
    const g = ctx.createLinearGradient(p - 60, 0, p + 60, 0);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,250,230,0.16)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.transform(1, 0, -0.4, 1, 0, 0);
    ctx.fillRect(p - 60 + y * 0.4, y, 120 + h, h);
    ctx.restore();
  }

  // 昔の色指定（枠の色）を新しいパネルの指定に読み替える
  const DIM_BORDERS = ["#3a3a5a", "#2a2a3a", "#2a2a4a", "#404050", "#3a3a3a"];
  function windowOpt(border) {
    if (!border || DIM_BORDERS.includes(border)) return { flat: true };
    if (border === G.FC.YELLOW) return { selected: true, accent: T.gold };
    return { accent: border };
  }

  // ===== 背景（ぼかしたジオラマ＋光） =====
  const bgCache = {};
  let bgCourse = 0, bgPrev = null, bgFade = 1;
  function bgArt(ci) {
    if (bgCache[ci]) return bgCache[ci];
    const course = G.COURSES[ci];
    if (!course || !G.Track || !G.courseArt) return null;
    const tr = new G.Track(course);
    const art = G.courseArt.get(tr);
    const W = G.W, H = G.H;
    const cv = document.createElement("canvas"); cv.width = W / 3; cv.height = H / 3;
    const c = cv.getContext("2d");
    if (typeof c.filter === "string") c.filter = "blur(2.5px) saturate(1.15)";
    c.drawImage(art.base, -10, -10, W / 3 + 20, H / 3 + 20);
    if (art.bridge) c.drawImage(art.bridge, -10, -10, W / 3 + 20, H / 3 + 20);
    c.filter = "none";
    bgCache[ci] = cv;
    return cv;
  }
  function drawBg(ctx, ci, alpha, t) {
    const art = bgArt(ci);
    if (!art) return;
    const s = 1.18, W = G.W, H = G.H;
    const ox = Math.sin(t * 0.0021) * W * 0.06 - W * (s - 1) / 2, oy = Math.cos(t * 0.0017) * H * 0.05 - H * (s - 1) / 2;
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(art, ox, oy, W * s, H * s);
    ctx.globalAlpha = 1;
  }

  G.ui = {
    mix, rgba, roundRect, panel,
    // 小さい文字（ドット書体）
    text(ctx, text, x, y, color, size, align) {
      text = String(text);
      ctx.font = font(text, size || 16);
      ctx.textAlign = align || "left";
      ctx.fillStyle = color || T.text;
      ctx.fillText(text, x, y);
    },
    // 影つき文字。大きいもの（24以上）は見出し扱いで、極太＋金属グラデ＋縁取り
    shadowText(ctx, text, x, y, color, size, align) {
      size = size || 16;
      if (size >= 24) return G.ui.title(ctx, text, x, y, color, size, align);
      text = String(text);
      ctx.font = font(text, size);
      ctx.textAlign = align || "left";
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillText(text, x + 1.5, y + 1.5);
      ctx.fillStyle = color || T.text;
      ctx.fillText(text, x, y);
    },
    // 見出し：極太書体を、上が明るく下が濃い金属グラデで。濃い縁取りと外光つき
    title(ctx, text, x, y, color, size, align, opt) {
      text = String(text); color = color || T.gold; size = size || 32; opt = opt || {};
      ctx.save();
      ctx.font = dfont(text, size);
      ctx.textAlign = align || "left";
      ctx.textBaseline = "alphabetic";
      ctx.lineJoin = "round";
      // 外光
      if (opt.glow !== false) {
        ctx.shadowColor = rgba(color, 0.55); ctx.shadowBlur = size * 0.35;
      }
      ctx.strokeStyle = T.ink; ctx.lineWidth = Math.max(3, size * 0.16);
      ctx.strokeText(text, x, y);
      ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
      const g = ctx.createLinearGradient(0, y - size * 0.85, 0, y + size * 0.1);
      g.addColorStop(0, mix(color, "#ffffff", 0.7));
      g.addColorStop(0.48, mix(color, "#ffffff", 0.15));
      g.addColorStop(0.52, color);
      g.addColorStop(1, mix(color, "#000000", 0.35));
      ctx.fillStyle = g;
      ctx.fillText(text, x, y);
      ctx.restore();
    },
    measure(ctx, text, size, display) {
      ctx.font = display ? dfont(String(text), size) : font(String(text), size);
      return ctx.measureText(String(text)).width;
    },
    window(ctx, x, y, w, h, border) {
      panel(ctx, x, y, w, h, windowOpt(border));
    },
    // ゲージ：くぼんだ溝＋グラデの中身＋目盛り。lag（0〜1）で減った分を白く残す
    bar(ctx, x, y, w, h, ratio, color, back, lag) {
      ratio = Math.max(0, Math.min(1, ratio));
      const r = Math.min(h / 2, 5);
      ctx.save();
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fill();
      ctx.clip();
      if (lag != null && lag > ratio) {
        ctx.fillStyle = "rgba(255,240,220,0.85)";
        ctx.fillRect(x, y, w * Math.min(1, lag), h);
      }
      if (ratio > 0) {
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, mix(color, "#ffffff", 0.55)); g.addColorStop(0.45, color); g.addColorStop(1, mix(color, "#000000", 0.35));
        ctx.fillStyle = g; ctx.fillRect(x, y, w * ratio, h);
        ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(x, y + 1, w * ratio, Math.max(1, h * 0.18));
      }
      ctx.fillStyle = "rgba(0,0,0,0.35)";                    // 目盛り
      for (let q = 1; q < 10; q++) ctx.fillRect(Math.round(x + w * q / 10), y, 1, h);
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1;
      roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r); ctx.stroke();
    },
    // 能力マス1個（車選び・ガレージ）：state = "on" / "up"（強化分）/ "room"（伸びしろ）/ "off"
    cell(ctx, x, y, w, h, color, state) {
      ctx.save();
      roundRect(ctx, x, y, w, h, 3);
      if (state === "on" || state === "up") {
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        const c0 = state === "up" ? "#ffffff" : color;
        g.addColorStop(0, mix(c0, "#ffffff", 0.5)); g.addColorStop(0.5, c0); g.addColorStop(1, mix(color, "#000000", 0.35));
        ctx.fillStyle = g; ctx.fill();
        if (state === "up") { ctx.shadowColor = color; ctx.shadowBlur = 8; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); }
      } else {
        ctx.fillStyle = state === "room" ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.45)"; ctx.fill();
        ctx.strokeStyle = state === "room" ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)"; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.restore();
    },
    // 背景：コースのジオラマをぼかして暗く、ゆっくり動かす＋光の筋・粒・ビネット
    setBackdrop(ci) {
      if (ci === bgCourse) return;
      bgPrev = bgCourse; bgCourse = ci; bgFade = 0;
    },
    backdrop(ctx) {
      const t = G.frameNo || 0, W = G.W, H = G.H;
      ctx.fillStyle = "#06070d"; ctx.fillRect(0, 0, W, H);
      if (bgFade < 1) { drawBg(ctx, bgPrev, 1, t); bgFade = Math.min(1, bgFade + 0.04); }
      drawBg(ctx, bgCourse, bgFade, t);
      // 暗く沈める（上下ほど暗い）
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(6,8,18,0.82)"); g.addColorStop(0.45, "rgba(8,10,22,0.6)"); g.addColorStop(1, "rgba(4,5,12,0.88)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (G.hd2d && G.hd2d.ambient) G.hd2d.ambient(ctx, t);
    },
    // 見出しのリボン：上の帯＋中央の金のプレート
    header(ctx, title, color) {
      const W = G.W;
      color = color || T.gold;
      const g = ctx.createLinearGradient(0, 0, 0, 70);
      g.addColorStop(0, "rgba(4,6,14,0.92)"); g.addColorStop(1, "rgba(10,14,30,0.55)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, 70);
      const lg = ctx.createLinearGradient(0, 0, W, 0);
      lg.addColorStop(0, rgba(T.gold, 0)); lg.addColorStop(0.5, rgba(T.gold, 0.9)); lg.addColorStop(1, rgba(T.gold, 0));
      ctx.fillStyle = lg; ctx.fillRect(0, 69, W, 1.5);
      const tw = G.ui.measure(ctx, title, 30, true) + 90, px = W / 2 - tw / 2;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px, 12); ctx.lineTo(px + tw, 12); ctx.lineTo(px + tw - 18, 62); ctx.lineTo(px + 18, 62); ctx.closePath();
      const pg = ctx.createLinearGradient(0, 12, 0, 62);
      pg.addColorStop(0, "rgba(40,46,78,0.95)"); pg.addColorStop(1, "rgba(10,12,26,0.95)");
      ctx.fillStyle = pg; ctx.fill();
      ctx.strokeStyle = rgba(color, 0.9); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      // 左右へ伸びる線とひし形
      ctx.fillStyle = rgba(color, 0.7);
      ctx.fillRect(px - 260, 37, 240, 1); ctx.fillRect(px + tw + 20, 37, 240, 1);
      for (const dx of [px - 14, px + tw + 14]) {
        ctx.beginPath(); ctx.moveTo(dx, 32); ctx.lineTo(dx + 5, 37); ctx.lineTo(dx, 42); ctx.lineTo(dx - 5, 37); ctx.closePath(); ctx.fill();
      }
      G.ui.title(ctx, title, W / 2, 50, color, 30, "center");
    },
    // 操作説明：「▲▼:えらぶ  Enter:けってい」をキーキャップの形で
    footer(ctx, text) {
      const W = G.W, H = G.H;
      const g = ctx.createLinearGradient(0, H - 52, 0, H);
      g.addColorStop(0, "rgba(4,6,14,0)"); g.addColorStop(0.4, "rgba(4,6,14,0.75)"); g.addColorStop(1, "rgba(4,6,14,0.92)");
      ctx.fillStyle = g; ctx.fillRect(0, H - 52, W, 52);
      if (G.input && G.input.device !== "key") { const L = G.input.label; text = String(text).replace(/Enter \/ Aボタン|Enter/g, L("ok")).replace(/ESC/g, L("back")).replace(/(^|\s)C:/g, "$1" + L("color") + ":"); }      // パッドを使っていれば、ボタン名で案内
      const chunks = String(text).split(/\s{2,}/).filter(Boolean).map(s => {
        const m = s.match(/^([^:：]{1,14})[:：](.+)$/);
        return m ? { key: m[1], label: m[2] } : { label: s };
      });
      const keyW = (k) => G.ui.measure(ctx, k, 12) + 16;
      const items = chunks.map(c => ({ ...c, kw: c.key ? keyW(c.key) : 0, lw: G.ui.measure(ctx, c.label, 14) }));
      const total = items.reduce((s, it) => s + it.kw + (it.key ? 6 : 0) + it.lw + 26, -26);
      let x = W / 2 - total / 2;
      const y = H - 18;
      for (const it of items) {
        if (it.key) {
          ctx.save();
          roundRect(ctx, x, y - 16, it.kw, 22, 5);
          const kg = ctx.createLinearGradient(0, y - 16, 0, y + 6);
          kg.addColorStop(0, "#f4efe2"); kg.addColorStop(1, "#b9b2a0");
          ctx.fillStyle = kg; ctx.fill();
          ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(x + 2, y + 5, it.kw - 4, 2);
          ctx.restore();
          G.ui.text(ctx, it.key, x + it.kw / 2, y, "#1a1c26", 12, "center");
          x += it.kw + 6;
        }
        G.ui.text(ctx, it.label, x, y, T.dim, 14);
        x += it.lw + 26;
      }
    },
    // 車スプライト1コマ（小さい表示用。中心基準）
    carSprite(ctx, carIdx, colorIdx, x, y, scale, frame, angle) {
      const img = G.assets.car(carIdx, colorIdx);
      if (!img) return;
      const fw = img.width / 2, fh = img.height;
      ctx.save();
      ctx.translate(x, y);
      if (angle) ctx.rotate(angle);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, (frame || 0) * fw, 0, fw, fh, -fw * scale / 2, -fh * scale / 2, fw * scale, fh * scale);
      ctx.restore();
    },
    // 展示：レース中と同じ立体の車を、光の当たる台座の上でゆっくり回す
    showcase(ctx, carIdx, colorIdx, x, y, scale, opt) {
      opt = opt || {};
      const t = G.frameNo || 0;
      if (opt.pedestal !== false) {
        const R = 25 * scale;
        // スポットライト
        const sg = ctx.createRadialGradient(x, y - R * 1.6, 0, x, y - R * 0.6, R * 2.4);
        sg.addColorStop(0, "rgba(255,240,200,0.20)"); sg.addColorStop(1, "rgba(255,240,200,0)");
        ctx.fillStyle = sg; ctx.fillRect(x - R * 2.5, y - R * 3.5, R * 5, R * 4.5);
        // 台座（楕円の段）
        ctx.save();
        ctx.translate(x, y + R * 0.15); ctx.scale(1, 0.42);
        const pg = ctx.createLinearGradient(0, -R, 0, R + 18);
        pg.addColorStop(0, "#3a3f58"); pg.addColorStop(1, "#0b0d18");
        ctx.fillStyle = "#07080f"; ctx.beginPath(); ctx.arc(0, 18, R * 1.02, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba(T.gold, 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
        const lg = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
        lg.addColorStop(0, "rgba(255,240,210,0.25)"); lg.addColorStop(1, "rgba(255,240,210,0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      const car = {
        carIdx, colorIdx, x: 0, y: 0, angle: opt.angle != null ? opt.angle : -Math.PI / 2 + Math.sin(t * 0.012) * 0.9,
        speed: 0, crashed: 0, invincible: 0, hp: G.RULES.maxHp, finished: false, ghosts: [], turbo: 0, specialTime: 0, star: 0,
        body: { roll: 0, pitch: 0, heave: Math.sin(t * 0.05) * 0.6, z: 0 }, showcase: true,
      };
      if (scale >= 2.5 && G.show3d && G.show3d.car(ctx, carIdx, colorIdx, x, y - scale * 5, scale, opt.angle != null ? opt.angle : t * 0.016, t)) return;      // 立体で描けたら終わり
      ctx.save();
      ctx.translate(x, y); ctx.scale(scale, scale);
      G.drawCarShadow(ctx, car);
      G.drawCar(ctx, car, { time: t });
      ctx.restore();
    },
  };
})(window.GAME);
