// src/core/scene.js - 画面（シーン）管理とメインループ
// シーンは { enter(params), update(), draw(ctx) } を持つオブジェクト
(function (G) {
  const scenes = {};
  let current = null;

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
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})(window.GAME);
