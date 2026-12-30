// src/core/scene.js - 画面（シーン）管理とメインループ
// シーンは { enter(params), update(), draw(ctx) } を持つオブジェクト
(function (G) {
  const scenes = {};
  let current = null;
  const TRANS_LEN = 20;
  const trans = { cv: null, t: TRANS_LEN };

  // 前の画面を、斜めの光の帯が通りすぎるのに合わせて消していく
  function drawTransition(ctx) {
    if (trans.t >= TRANS_LEN || !trans.cv) return;
    const k = trans.t / TRANS_LEN, e = k * k * (3 - 2 * k), W = G.W, H = G.H;
    const edge = -H * 0.5 + (W + H) * e;          // 帯の位置（斜め）
    ctx.save();
    ctx.beginPath();                                // 帯より右（まだ消えていない所）に前の画面
    ctx.moveTo(edge, 0); ctx.lineTo(W + H, 0); ctx.lineTo(W + H, H); ctx.lineTo(edge - H * 0.5, H); ctx.closePath();
    ctx.clip();
    ctx.globalAlpha = 1 - e * 0.5;
    ctx.drawImage(trans.cv, 0, 0);
    ctx.restore();
    // 光の帯
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createLinearGradient(edge - 90, 0, edge + 30, 0);
    g.addColorStop(0, "rgba(255,230,170,0)"); g.addColorStop(0.75, "rgba(255,236,190,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(edge - 90, 0); ctx.lineTo(edge + 30, 0); ctx.lineTo(edge + 30 - H * 0.5, H); ctx.lineTo(edge - 90 - H * 0.5, H); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ゲームの進行状態（画面をまたいで共有する選択内容）
  G.session = {
    mode: "single",          // single(1Pレース) / vs(2P対戦) / gp(グランプリ)
    players: [               // 人間プレイヤーの選択
      { car: 0, color: 0 },
      { car: 1, color: 6 },
    ],
    course: 0,
    gp: null,                // グランプリ進行 { round, standings }
  };

  G.scene = {
    register(name, scene) { scenes[name] = scene; },
    go(name, params) {
      // 切り替え演出：直前の画面を写しておき、光のワイプで消す
      if (G.ctx && current) {
        if (!trans.cv) { trans.cv = document.createElement("canvas"); trans.cv.width = G.W; trans.cv.height = G.H; }
        const c = trans.cv.getContext("2d");
        c.globalCompositeOperation = "copy";
        c.drawImage(G.ctx.canvas, 0, 0);
        trans.t = 0;
      }
      if (current && current.leave) current.leave();
      current = scenes[name];
      current.name = name;
      if (current.enter) current.enter(params || {});
    },
    current() { return current; },
  };

  // 固定60fpsで更新し、描画は毎フレーム1回
  G.start = function () {
    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    G.ctx = ctx;
    const STEP = 1000 / G.FPS;
    G.frameNo = 0;
    let last = performance.now(), acc = 0;
    function frame(now) {
      acc += Math.min(now - last, 250);
      last = now;
      while (acc >= STEP) {
        G.input.update();
        if (G.net) G.net.tick(++G.frameNo);        // オンライン：生存確認と切断検出
        if (current && current.update) current.update();
        acc -= STEP;
      }
      if (current && current.draw) current.draw(ctx);
      if (trans.t < TRANS_LEN) { drawTransition(ctx); trans.t++; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})(window.GAME);
