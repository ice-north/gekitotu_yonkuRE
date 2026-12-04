// src/scenes/mode.js - モード選択
(function (G) {
  const FC = G.FC, ui = G.ui;
  const MODES = [
    { id: "single", label: "1P レース",   desc: ["すきなコースで1レース。", "CPU5台と はしって ぶつけあう！"] },
    { id: "vs",     label: "2P たいせん", desc: ["ふたりで同時プレイ（キーボード2人 or パッド2台）。", "CPU4台もまじって らんせんに！"] },
    { id: "gp",     label: "グランプリ",  desc: ["全6コースを連戦。", "じゅんいポイント＋KOボーナスで そうごう優勝をめざせ！"] },
  ];
  let idx = 0, t = 0;

  G.scene.register("mode", {
    enter() { t = 0; },
    update() {
      t++;
      const I = G.input;
      if (I.menu("up")) idx = (idx + MODES.length - 1) % MODES.length;
      if (I.menu("down")) idx = (idx + 1) % MODES.length;
      if (I.menu("cancel")) G.scene.go("title");
      if (I.menu("confirm")) {
        G.session.mode = MODES[idx].id;
        G.input.players = MODES[idx].id === "vs" ? 2 : 1;
        G.scene.go("carSelect", { player: 0 });
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "MODE SELECT");
      MODES.forEach((m, i) => {
        const y = 130 + i * 120, sel = i === idx;
        ui.window(ctx, 200, y, G.W - 400, 100, sel ? FC.YELLOW : "#3a3a5a", sel ? "#16162a" : "#0f0f18");
        ui.shadowText(ctx, m.label, 240, y + 42, sel ? FC.YELLOW : FC.WHITE, 30);
        m.desc.forEach((d, k) => ui.text(ctx, d, 240, y + 70 + k * 20, sel ? "#d0d0e0" : "#707080", 16));
      });

      // ルール説明（レース × バトル）
      ui.window(ctx, 120, 510, G.W - 240, 300, FC.CYAN, "#0c0c16");
      ui.text(ctx, "ルール：レースとバトルが同時にすすむ！", G.W / 2, 550, FC.CYAN, 22, "center");
      const rules = [
        "・きまった周回を走って ゴールをめざす（じゅんい＝ポイント）",
        "・体当たりで相手のHPをけずる。HP0で CRASH → 3秒後に少し前から復帰",
        "・相手をCRASHさせると KO！（KO 1回 = +" + G.KO_POINTS + "pt）",
        "・？ボックスで アイテム：ターボ／オイル／ばくだん／スター／しゅうり／ガソリン",
        "・SPゲージ満タンで バトルダッシュ（加速＋体当たり2倍）",
      ];
      rules.forEach((r, i) => ui.text(ctx, r, 160, 600 + i * 34, FC.WHITE, 18));
      ui.footer(ctx, "▲▼:えらぶ  Enter:けってい  ESC:もどる");
    },
  });
})(window.GAME);
