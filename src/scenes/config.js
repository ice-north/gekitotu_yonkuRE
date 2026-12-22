// src/scenes/config.js - ゲームパッドのボタン割り当て
(function (G) {
  const FC = G.FC, ui = G.ui;
  const OLD = /[?&]old=1/.test(location.search), ROWS = [
    ["accel", OLD ? "アクセル" : "アクセル（はやく）"], ["brake", OLD ? "ブレーキ／バック" : "ブレーキ（とまる）"], ...(OLD ? [["item", "アイテム"], ["special", "スペシャル"]] : []), ["dash", "ダッシュ"], ...(OLD ? [] : [["item", "ダッシュ（2つめ）"]]),
    ["left", "ひだり"], ["right", "みぎ"], ["up", "うえ（メニュー）"], ["down", "した（メニュー）"], ["start", "スタート"],
    ["rumble", "しんどう"], ["reset", "しょきかする"], ["back", "もどる"],
  ];
  let idx = 0, waiting = false, release = false, t = 0;

  function bindText(b) {
    if (!b) return "-";
    return b.type === "button" ? G.input.padName(b.index) : `スティック${b.index} ${b.dir < 0 ? "-" : "+"}`;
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
        else if (key === "rumble") I.setRumble(!I.rumbleOn);
        else { waiting = true; release = true; }
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "CONFIG");
      const pc = G.input.padConfig();
      ui.text(ctx, `ゲームパッド ${G.input.padCount()}台 せつぞく中` + (OLD ? "（1台目=1P、2台目=2P）" : ""), G.W / 2, 100,
        G.input.padCount() ? FC.GREEN : FC.GRAY, 16, "center");
      ROWS.forEach(([key, label], i) => {
        const y = 142 + i * 42, sel = i === idx;
        if (sel) ui.panel(ctx, 250, y - 29, 700, 40, { selected: true, accent: G.UI.gold });
        ui.text(ctx, label, 290, y, sel ? FC.YELLOW : FC.WHITE, 20);
        if (key === "rumble") ui.text(ctx, G.input.rumbleOn ? "ON" : "OFF", 900, y, G.input.rumbleOn ? FC.GREEN : FC.GRAY, 18, "right");
        if (pc[key] || G.input.ACTIONS.includes(key)) {
          const txt = sel && waiting ? (t % 30 < 15 ? "ボタンをおしてね" : "") : bindText(pc[key]);
          ui.text(ctx, txt, 900, y, sel && waiting ? FC.CYAN : FC.GRAY, 18, "right");
        }
      });
      ui.window(ctx, 150, 680, G.W - 300, 150, "#3a3a5a", "#0c0c16");
      ui.text(ctx, "キーボード", 190, 715, FC.CYAN, 18);
      if (!OLD) { ui.text(ctx, "矢印キー：むき（8方向）　Z：はやく　X：とまる　C：ダッシュ", 190, 755, FC.WHITE, 18); ui.text(ctx, "Enter:ポーズ／けってい  ESC:もどる", 190, 795, FC.GRAY, 15); ui.footer(ctx, waiting ? "わりあてるボタンをおしてください（ESC:キャンセル）" : "▲▼:えらぶ  Enter:へんこう  ESC:もどる"); return; }
      ui.text(ctx, "1P：↑アクセル ↓ブレーキ ←→ハンドル  Z:アイテム  X:スペシャル  C:ダッシュ", 190, 750, FC.WHITE, 17);
      ui.text(ctx, "2P：W アクセル S ブレーキ A D ハンドル  Q:アイテム  E:スペシャル  F:ダッシュ", 190, 780, FC.WHITE, 17);
      ui.text(ctx, "Enter:ポーズ／けってい  ESC:もどる", 190, 810, FC.GRAY, 15);
      ui.footer(ctx, waiting ? "わりあてるボタンをおしてください（ESC:キャンセル）" : "▲▼:えらぶ  Enter:へんこう  ESC:もどる");
    },
  });
})(window.GAME);
