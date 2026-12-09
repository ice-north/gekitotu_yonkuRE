// src/scenes/mode.js - モード選択
(function (G) {
  const FC = G.FC, ui = G.ui;
  const MODES = [
    { id: "career", label: "1P キャリア", desc: ["レースで賞金をかせいで マシンをパワーアップ。", "リーグを勝ちあがって チャンピオンをめざせ！"] },
    { id: "vs",     label: "2P たいせん", desc: ["ふたりで同時プレイ（キーボード2人 or パッド2台）。", "CPU4台もまじって らんせんに！"] },
    { id: "gp",     label: "グランプリ",  desc: ["全6コースを連戦。", "じゅんいポイント＋KOボーナスで そうごう優勝をめざせ！"] },
    { id: "online", label: "オンライン",  desc: ["インターネットで友だちと対戦（さいだい6人）。", "部屋コードを つたえて あつまろう！"] },
    { id: "free",   label: "フリーラン",  desc: ["ひとりで自由に走る練習＆テスト。", "ジャンプ・でこぼこ道のテストコースあり。挙動の調整も。"] },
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
        if (MODES[idx].id === "career" && G.career.hasSave()) { G.scene.go("career", { start: true }); return; }
        G.scene.go("carSelect", { player: 0 });
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "MODE SELECT");
      MODES.forEach((m, i) => {
        const y = 74 + i * 86, sel = i === idx;
        ui.window(ctx, 200, y, G.W - 400, 80, sel ? FC.YELLOW : "#3a3a5a", sel ? "#16162a" : "#0f0f18");
        ui.shadowText(ctx, m.label, 240, y + 32, sel ? FC.YELLOW : FC.WHITE, 26);
        m.desc.forEach((d, k) => ui.text(ctx, d, 240, y + 54 + k * 19, sel ? "#d0d0e0" : "#707080", 16));
      });

      // ルール説明（レース × バトル）
      ui.window(ctx, 120, 505, G.W - 240, 300, FC.CYAN, "#0c0c16");
      ui.text(ctx, "ルール：レースとバトルが同時にすすむ！", G.W / 2, 545, FC.CYAN, 22, "center");
      const rules = [
        "・きまった周回を走って ゴールをめざす（じゅんい＝ポイント）",
        "・体当たりで相手のHPをけずる。HP0で CRASH → 3秒後に少し前から復帰",
        "・相手をCRASHさせると KO！（KO 1回 = +" + G.KO_POINTS + "pt）",
        "・？ボックスで アイテム：ターボ／オイル／ばくだん／スター／しゅうり／ガソリン",
        "・C／F：タックル（ハンドルを切りながらで横跳ね）。SP満タンで バトルダッシュ",
      ];
      rules.forEach((r, i) => ui.text(ctx, r, 160, 595 + i * 34, FC.WHITE, 18));
      ui.footer(ctx, "▲▼:えらぶ  Enter:けってい  ESC:もどる");
    },
  });
})(window.GAME);
