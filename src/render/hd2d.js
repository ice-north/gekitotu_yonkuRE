// src/render/hd2d.js - HD-2D風の仕上げ（ドット絵はそのまま、光と空気感を足す後処理）
//   1. 光の向き・色調（左上から暖かい光、右下は青みのある影）※コースの絵に焼き込む
//   2. ブルーム（明るい所が光ってにじむ：火花・爆発・白いバリア・アイテム）
//   3. チルトシフト（画面の上下をぼかしてミニチュア／ジオラマ風に）
//   4. 光の筋（左上から差し込むゴッドレイ）※コースの絵に焼き込む
//   5. 空中を漂う光の粒と、手前の大きな玉ボケ
//   6. ビネット（四隅を落として視線を中央へ）※コースの絵に焼き込む
// Gキーで ON/OFF（重いPC向け）。設定はブラウザに保存
(function (G) {
  const W = G.W, H = G.H;
  let on = true;
  try { on = localStorage.getItem("hd2d") !== "0"; } catch (e) { /* 保存できない環境でもONで動く */ }

  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  let ready = false, filterOK = false;
  let bloom, bctx, dof, dctx, dofMask, grade, vignette, rays, glow, t = 0;
  const motes = [], bokeh = [];

  function init() {
    ready = true;
    const probe = mk(1, 1).getContext("2d");
    filterOK = typeof probe.filter === "string";

    // ブルーム用（1/4サイズ）
    bloom = mk(W / 4, H / 4); bctx = bloom.getContext("2d");
    // チルトシフト用（1/3サイズにぼかしてから引き伸ばす）。マスクも同じ小ささで十分
    dof = mk(W / 3, H / 3); dctx = dof.getContext("2d");
    dofMask = mk(W / 3, H / 3);
    {
      const m = dofMask.getContext("2d"), h = H / 3;
      const g = m.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(0,0,0,0.75)");
      g.addColorStop(0.13, "rgba(0,0,0,0)");
      g.addColorStop(0.85, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.75)");
      m.fillStyle = g; m.fillRect(0, 0, W / 3, h);
    }

    // 光の向きと色調：左上が暖かく明るい、右下が青く暗い（soft-light で重ねる）
    grade = mk(W, H);
    {
      const c = grade.getContext("2d");
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "rgba(255,226,170,0.75)");
      g.addColorStop(0.45, "rgba(200,190,180,0.25)");
      g.addColorStop(1, "rgba(50,70,140,0.65)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    // ビネット（multiply）
    vignette = mk(W, H);
    {
      const c = vignette.getContext("2d");
      const g = c.createRadialGradient(W * 0.46, H * 0.44, H * 0.3, W / 2, H / 2, H * 0.9);
      g.addColorStop(0, "rgb(255,255,255)");
      g.addColorStop(0.6, "rgb(236,232,240)");
      g.addColorStop(1, "rgb(120,110,140)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    // 光の筋（左上から斜めに差し込む数本の帯）
    rays = mk(W, H);
    {
      const c = rays.getContext("2d");
      c.save();
      c.translate(-60, -120); c.rotate(0.55);
      const beams = [[80, 70, 0.3], [230, 40, 0.22], [330, 110, 0.28], [520, 55, 0.2], [640, 90, 0.18]];
      for (const [x, w, a] of beams) {
        const g = c.createLinearGradient(x - w, 0, x + w, 0);
        g.addColorStop(0, "rgba(255,236,190,0)");
        g.addColorStop(0.5, `rgba(255,236,190,${a})`);
        g.addColorStop(1, "rgba(255,236,190,0)");
        c.fillStyle = g; c.fillRect(x - w, 0, w * 2, H * 1.8);
      }
      c.restore();
      // 奥（下）へ行くほど光の筋は消える
      c.globalCompositeOperation = "destination-in";
      const fade = c.createLinearGradient(0, 0, W * 0.6, H);
      fade.addColorStop(0, "rgba(0,0,0,1)");
      fade.addColorStop(0.7, "rgba(0,0,0,0.25)");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = fade; c.fillRect(0, 0, W, H);
    }
    // 光の粒・玉ボケ用のやわらかい丸
    glow = mk(64, 64);
    {
      const c = glow.getContext("2d");
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,244,214,1)");
      g.addColorStop(0.35, "rgba(255,230,180,0.5)");
      g.addColorStop(1, "rgba(255,220,160,0)");
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    }
    for (let i = 0; i < 46; i++) motes.push(newMote(true));
    for (let i = 0; i < 9; i++) bokeh.push(newBokeh(true));
  }

  function newMote(anywhere) {
    return {
      x: Math.random() * W, y: anywhere ? Math.random() * H : H + 10,
      vx: 0.08 + Math.random() * 0.15, vy: -(0.1 + Math.random() * 0.25),
      r: 1.5 + Math.random() * 2.5, ph: Math.random() * 7, a: 0.25 + Math.random() * 0.45,
    };
  }
  // 玉ボケは画面のふち（上下の、ぼけている帯）にだけ出す
  function newBokeh(anywhere) {
    const top = Math.random() < 0.5;
    return {
      x: anywhere ? Math.random() * W : -80,
      y: top ? Math.random() * H * 0.14 : H * (0.86 + Math.random() * 0.14),
      vx: 0.12 + Math.random() * 0.2, r: 26 + Math.random() * 40,
      ph: Math.random() * 7, a: 0.05 + Math.random() * 0.07,
    };
  }

  // ワールドを描いた直後（HUDより前）に呼ぶ
  function apply(ctx) {
    if (!on) return;
    if (!ready) init();
    t++;
    const cv = ctx.canvas;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;

    // 1. チルトシフト：ぼかした画面を上下の帯だけに重ねる
    if (filterOK) {
      dctx.globalCompositeOperation = "copy";
      dctx.filter = "blur(1.2px)";
      dctx.drawImage(cv, 0, 0, W / 3, H / 3);
      dctx.filter = "none";
      dctx.globalCompositeOperation = "destination-in";
      dctx.drawImage(dofMask, 0, 0);
      // ぼかすのは上下の帯だけなので、その部分だけ引き伸ばして重ねる（全画面より軽い）
      const top = Math.ceil(H * 0.13 / 3), bot = Math.floor(H * 0.85 / 3), h3 = H / 3;
      ctx.drawImage(dof, 0, 0, W / 3, top, 0, 0, W, top * 3);
      ctx.drawImage(dof, 0, bot, W / 3, h3 - bot, 0, bot * 3, W, (h3 - bot) * 3);
    }

    // 2. ブルーム：明るい所だけ抜き出してぼかし、screen で足す
    if (filterOK) {
      bctx.globalCompositeOperation = "copy";
      bctx.filter = "brightness(0.62) contrast(5) saturate(1.5) blur(3px)";
      bctx.drawImage(cv, 0, 0, W / 4, H / 4);
      bctx.filter = "none";
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.42;
      ctx.drawImage(bloom, 0, 0, W, H);
    }

    // 5. 漂う光の粒（ピントが合っている）と、手前の玉ボケ
    particles(ctx);
    ctx.restore();
  }

  function particles(ctx) {
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.x += m.vx + Math.sin((t + m.ph * 50) * 0.02) * 0.15; m.y += m.vy;
      if (m.y < -10 || m.x > W + 10) { motes[i] = newMote(false); if (m.x > W + 10) motes[i].x = -5; continue; }
      ctx.globalAlpha = m.a * (0.6 + 0.4 * Math.sin(t * 0.05 + m.ph));
      const s = m.r * 2;
      ctx.drawImage(glow, m.x - s, m.y - s, s * 2, s * 2);
    }
    for (let i = 0; i < bokeh.length; i++) {
      const b = bokeh[i];
      b.x += b.vx;
      if (b.x - b.r > W) { bokeh[i] = newBokeh(false); continue; }
      ctx.globalAlpha = b.a * (0.7 + 0.3 * Math.sin(t * 0.02 + b.ph));
      ctx.drawImage(glow, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
  }

  // メニュー画面の背景用：光の筋・光の粒・玉ボケ・ビネット（HD-2DのON/OFFに関係なく使う）
  function ambient(ctx, tt) {
    if (!ready) init();
    t++;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.5 + Math.sin(tt * 0.01) * 0.15;
    ctx.drawImage(rays, Math.sin(tt * 0.004) * 24, 0);
    particles(ctx);
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 1;
    ctx.drawImage(vignette, 0, 0);
    ctx.restore();
  }

  // スポットライト（コース上の光だまり）：コースに沿って4か所。地面には焼き込み、車は lightAt で明るさを足す
  let pools = [], poolsFor = null;
  function usePools(track) {
    if (!track || poolsFor === track.course) return;
    poolsFor = track.course;
    const L = track.pts.length;
    pools = [0, 1, 2, 3].map(k => { const q = track.pts[Math.floor(L * (k + 0.35) / 4) % L]; return { x: q.x, y: q.y, r: 150 }; });
  }
  function lightAt(x, y) {
    let v = 0;
    for (const p of pools) { const d = Math.hypot(x - p.x, y - p.y) / p.r; if (d < 1) v = Math.max(v, (1 - d * d)); }
    return v;
  }

  // 動かない背景（コースの絵）に、光の色調とビネットを焼き込む（毎フレームの負荷ゼロ）
  function bake(oc, overlay, track) {
    if (!ready) init();
    if (track) usePools(track);
    oc.save();
    if (overlay) {
      // 橋（透明部分のある絵）：絵のある所だけ同じ色味に寄せる
      oc.globalCompositeOperation = "source-atop";
      oc.globalAlpha = 0.18; oc.drawImage(grade, 0, 0);
    } else {
      oc.globalCompositeOperation = "soft-light"; oc.globalAlpha = 0.9; oc.drawImage(grade, 0, 0);
      oc.globalCompositeOperation = "screen"; oc.globalAlpha = 1; oc.drawImage(rays, 0, 0);
      oc.globalCompositeOperation = "multiply"; oc.drawImage(vignette, 0, 0);
      // 光だまり（暖かいスポットライト）
      oc.globalCompositeOperation = "screen";
      for (const p of pools) {
        const g = oc.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, "rgba(255,226,170,0.32)"); g.addColorStop(0.6, "rgba(255,210,150,0.12)"); g.addColorStop(1, "rgba(255,200,140,0)");
        oc.fillStyle = g; oc.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
    }
    oc.restore();
  }

  G.hd2d = {
    get on() { return on; },
    apply, bake, ambient, usePools, lightAt,
    toggle() {
      on = !on;
      try { localStorage.setItem("hd2d", on ? "1" : "0"); } catch (e) { /* 保存できなくても切り替えは効く */ }
      G.fx.banner && G.fx.banner(on ? "HD-2D ON" : "HD-2D OFF", on ? G.FC.YELLOW : G.FC.GRAY);
    },
  };
})(window.GAME);
