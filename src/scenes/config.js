// src/scenes/config.js - ゲームパッドのボタン割り当て
(function (G) {
  const FC = G.FC, ui = G.ui;
  const OLD = /[?&]old=1/.test(location.search), ROWS = [
    ["accel", OLD ? "アクセル" : "アクセル（はやく）"], ["brake", OLD ? "ブレーキ／バック" : "ブレーキ（とまる）"], ...(OLD ? [["item", "アイテム"], ["special", "スペシャル"]] : []), ["dash", "ダッシュ"], ...(OLD ? [] : [["item", "ダッシュ（2つめ）"]]),
    ["left", "ひだり"], ["right", "みぎ"], ["up", "うえ（メニュー）"], ["down", "した（メニュー）"], ["start", "スタート"],
    ["bgm", "BGMの おおきさ"], ["se", "こうかおんの おおきさ"], ["fx", "えんしゅつ"], ["q", "がしつ"], ["rumble", "しんどう"], ["reset", "しょきかする"], ["back", "もどる"],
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
      const vk = ROWS[idx][0]; if (vk === "bgm" || vk === "se") { const d = (I.menu("right") ? 1 : 0) - (I.menu("left") ? 1 : 0); if (d) { G.sound.volume(vk, G.sound.set[vk] + d); if (vk === "se") G.sound.se("hit"); } }
      const S3 = G.stage3d; if (S3 && (vk === "fx" || vk === "q")) { const d = (I.menu("right") || I.menu("confirm") ? 1 : 0) - (I.menu("left") ? 1 : 0), Q = ["auto", "high", "mid", "low"]; if (d) S3.set(vk, vk === "fx" ? (S3.opt.fx + d + 3) % 3 : Q[(Q.indexOf(S3.opt.q) + d + 4) % 4]); }
      if (I.menu("cancel")) G.scene.go("title");
      if (I.menu("confirm")) {
        const key = ROWS[idx][0];
        if (key === "back") G.scene.go("title");
        else if (key === "reset") I.resetPad();
        else if (key === "rumble") I.setRumble(!I.rumbleOn);
        else if (!["bgm", "se", "fx", "q"].includes(key)) { waiting = true; release = true; }
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "CONFIG");
      const pc = G.input.padConfig();
      ui.text(ctx, `ゲームパッド ${G.input.padCount()}台 せつぞく中` + (OLD ? "（1台目=1P、2台目=2P）" : ""), G.W / 2, 100,
        G.input.padCount() ? FC.GREEN : FC.GRAY, 16, "center");
      ROWS.forEach(([key, label], i) => {
        const y = 128 + i * 35, sel = i === idx;
        if (sel) ui.panel(ctx, 250, y - 26, 700, 36, { selected: true, accent: G.UI.gold });
        ui.text(ctx, label, 290, y, sel ? FC.YELLOW : FC.WHITE, 20);
        if (key === "bgm" || key === "se") { const v = G.sound.set[key]; for (let n = 0; n < 10; n++) { ctx.fillStyle = n < v && !G.sound.set.mute ? "#5cf09a" : "#2a3048"; ctx.fillRect(700 + n * 20, y - 15, 15, 18); } if (sel) { ui.text(ctx, "◀", 680, y, FC.CYAN, 18, "center"); ui.text(ctx, "▶", 912, y, FC.CYAN, 18, "center"); } }
        if (key === "fx" || key === "q") { const o = G.stage3d.opt; ui.text(ctx, "◀　" + (key === "fx" ? ["ひかえめ", "ふつう", "はちゃめちゃ"][o.fx] : { auto: "じどう", high: "たかい", mid: "ふつう", low: "かるい" }[o.q]) + "　▶", 900, y, sel ? FC.CYAN : FC.WHITE, 18, "right"); }
        if (key === "rumble") ui.text(ctx, G.input.rumbleOn ? "ON" : "OFF", 900, y, G.input.rumbleOn ? FC.GREEN : FC.GRAY, 18, "right");
        if (pc[key] || G.input.ACTIONS.includes(key)) {
          const txt = sel && waiting ? (t % 30 < 15 ? "ボタンをおしてね" : "") : bindText(pc[key]);
          ui.text(ctx, txt, 900, y, sel && waiting ? FC.CYAN : FC.GRAY, 18, "right");
        }
      });
      ui.window(ctx, 150, 680, G.W - 300, 150, "#3a3a5a", "#0c0c16");
      ui.text(ctx, "キーボード", 190, 715, FC.CYAN, 18);
      if (!OLD) { ui.text(ctx, "矢印キー：むき（8方向）　Z：はやく　X：とまる　C：ダッシュ", 190, 755, FC.WHITE, 18); ui.text(ctx, "Enter:ポーズ／けってい  ESC:もどる  M:おとを けす", 190, 795, FC.GRAY, 15); ui.footer(ctx, waiting ? "わりあてるボタンをおしてください（ESC:キャンセル）" : "▲▼:えらぶ  Enter:へんこう  ESC:もどる"); return; }
      ui.text(ctx, "1P：↑アクセル ↓ブレーキ ←→ハンドル  Z:アイテム  X:スペシャル  C:ダッシュ", 190, 750, FC.WHITE, 17);
      ui.text(ctx, "2P：W アクセル S ブレーキ A D ハンドル  Q:アイテム  E:スペシャル  F:ダッシュ", 190, 780, FC.WHITE, 17);
      ui.text(ctx, "Enter:ポーズ／けってい  ESC:もどる", 190, 810, FC.GRAY, 15);
      ui.footer(ctx, waiting ? "わりあてるボタンをおしてください（ESC:キャンセル）" : "▲▼:えらぶ  Enter:へんこう  ESC:もどる");
    },
  });
})(window.GAME);
