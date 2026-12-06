// src/scenes/config.js - ゲームパッドのボタン割り当て
(function (G) {
  const FC = G.FC, ui = G.ui;
  const ROWS = [
    ["accel", "アクセル"], ["brake", "ブレーキ／バック"], ["item", "アイテム"], ["special", "スペシャル"], ["dash", "たいあたりダッシュ"],
    ["left", "ひだり"], ["right", "みぎ"], ["up", "うえ（メニュー）"], ["down", "した（メニュー）"], ["start", "スタート"],
    ["reset", "しょきかする"], ["back", "もどる"],
  ];
  let idx = 0, waiting = false, release = false, t = 0;

  function bindText(b) {
    if (!b) return "-";
    return b.type === "button" ? `BUTTON ${b.index}` : `AXIS ${b.index} ${b.dir < 0 ? "-" : "+"}`;
  }

  G.scene.register("config", {
    enter() { idx = 0; waiting = false; },
    update() {
      t++;
      const I = G.input;
      if (waiting) {
        const any = I.anyPadInput();
        if (release) { if (!any) release = false; return; }   // いったん離してから受け付ける
        if (any) { I.setPad(ROWS[idx][0], any); waiting = false; }
        if (I.menu("cancel")) waiting = false;
        return;
      }
      if (I.menu("up")) idx = (idx + ROWS.length - 1) % ROWS.length;
      if (I.menu("down")) idx = (idx + 1) % ROWS.length;
      if (I.menu("cancel")) G.scene.go("title");
      if (I.menu("confirm")) {
        const key = ROWS[idx][0];
        if (key === "back") G.scene.go("title");
        else if (key === "reset") I.resetPad();
        else { waiting = true; release = true; }
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "CONFIG");
      const pc = G.input.padConfig();
      ui.text(ctx, `ゲームパッド ${G.input.padCount()}台 せつぞく中（1台目=1P、2台目=2P）`, G.W / 2, 100,
        G.input.padCount() ? FC.GREEN : FC.GRAY, 16, "center");
      ROWS.forEach(([key, label], i) => {
        const y = 150 + i * 46, sel = i === idx;
        if (sel) { ctx.fillStyle = "rgba(248,216,0,0.15)"; ctx.fillRect(250, y - 30, 700, 42); }
        ui.text(ctx, label, 290, y, sel ? FC.YELLOW : FC.WHITE, 20);
        if (pc[key] || G.input.ACTIONS.includes(key)) {
          const txt = sel && waiting ? (t % 30 < 15 ? "ボタンをおしてね" : "") : bindText(pc[key]);
          ui.text(ctx, txt, 900, y, sel && waiting ? FC.CYAN : FC.GRAY, 18, "right");
        }
      });
      ui.window(ctx, 150, 680, G.W - 300, 150, "#3a3a5a", "#0c0c16");
      ui.text(ctx, "キーボード", 190, 715, FC.CYAN, 18);
      ui.text(ctx, "1P：↑アクセル ↓ブレーキ ←→ハンドル  Z:アイテム  X:スペシャル  C:ダッシュ", 190, 750, FC.WHITE, 17);
      ui.text(ctx, "2P：W アクセル S ブレーキ A D ハンドル  Q:アイテム  E:スペシャル  F:ダッシュ", 190, 780, FC.WHITE, 17);
      ui.text(ctx, "Enter:ポーズ／けってい  ESC:もどる", 190, 810, FC.GRAY, 15);
      ui.footer(ctx, waiting ? "わりあてるボタンをおしてください（ESC:キャンセル）" : "▲▼:えらぶ  Enter:へんこう  ESC:もどる");
    },
  });
})(window.GAME);
