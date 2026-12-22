// src/scenes/mode.js - モード選択
(function (G) {
  const FC = G.FC, ui = G.ui;
  const MODES = [
    { id: "battle", label: "バトル", desc: ["ひろいマップで 敵をさがして 体当たり。", "50台 ぜんぶ こわせば クリア！（同時に出るのは4台まで）"] },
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
        if (MODES[idx].id === "career") { G.scene.go("career", { start: true }); return; }   // つづきから／最初のマシン選び
        G.scene.go("carSelect", { player: 0 });
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "MODE SELECT");
      MODES.forEach((m, i) => {
        const y = 72 + i * 69, sel = i === idx;
        ui.window(ctx, 150, y, G.W - 300, 63, sel ? FC.YELLOW : "#3a3a5a", sel ? "#16162a" : "#0f0f18");
        ui.shadowText(ctx, m.label, 180, y + 40, sel ? FC.YELLOW : FC.WHITE, 25);
        m.desc.forEach((d, k) => ui.text(ctx, d, 440, y + 27 + k * 22, sel ? "#d0d0e0" : "#8088a0", 15));
      });

      // ルール説明（レース × バトル）
      ui.window(ctx, 120, 505, G.W - 240, 300, FC.CYAN, "#0c0c16");
      ui.text(ctx, MODES[idx].id === "battle" ? "ルール：じぶんの 正面は むてき！" : "ルール：レースとバトルが同時にすすむ！", G.W / 2, 545, FC.CYAN, 22, "center");
      const rules = MODES[idx].id === "battle" ? [
        "・十字キーで 車のむき（8方向）、なにもしなくても進む。Zで はやく、Xで とまる、Cで ダッシュ",
        "・じぶんの車は 正面だけ むてき。正面を敵に 向けて ぶつければ かならず 勝てる",
        "・よこや うしろに ぶつけられると いたい。敵は そこを ねらって 回りこんでくる",
        "・はじいた敵が 壁や岩に ぶつかると さらにダメージ",
        "・こわした敵が アイテムを落とす：しゅうり／ターボ／スター／ぜんめつボム",
      ] : [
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
