// src/data/careerData.js - 1P キャリアのデータ（初期マシン・マシンショップ・パーツ）
// マシンの番号は src/data/cars.js の並び（0〜25）
(function (G) {
  const SLOTS = [
    { id: "motor", jp: "モーター" },
    { id: "gear", jp: "ギア" },
    { id: "tire", jp: "タイヤ" },
    { id: "roller", jp: "ローラー" },
    { id: "bumper", jp: "バンパー" },
    { id: "body", jp: "ボディ" },
  ];

  // パーツ：一長一短。league＝店に並ぶリーグ（0=ビギナー〜3=チャンピオン）
  //   mods の項目：speed accel brake offroad attack durability handling
  const PARTS = [
    // モーター
    { id: "torque", slot: "motor", name: "トルクチューン", desc: "立ち上がりが速い", price: 800, league: 0, mods: { accel: 2 } },
    { id: "rev", slot: "motor", name: "レブチューン", desc: "伸びは良いが出だしが鈍い", price: 1200, league: 0, mods: { speed: 2, accel: -1 } },
    { id: "atomic", slot: "motor", name: "アトミックチューン", desc: "速さと加速のバランス型", price: 2400, league: 1, mods: { speed: 1, accel: 2 } },
    { id: "hyper", slot: "motor", name: "ハイパーダッシュ", desc: "最高速が大きく伸びる。曲がりにくい", price: 5000, league: 2, mods: { speed: 3, accel: 1, handling: -1 } },
    { id: "sprint", slot: "motor", name: "スプリントダッシュ", desc: "最速のモーター。車体に負担", price: 9500, league: 3, mods: { speed: 4, accel: 1, handling: -1, durability: -1 } },
    // ギア
    { id: "g5", slot: "gear", name: "5:1 ギア", desc: "加速重視。最高速は落ちる", price: 600, league: 0, mods: { accel: 2, speed: -1 } },
    { id: "g4", slot: "gear", name: "4:1 ギア", desc: "加速と速さのバランス", price: 2000, league: 1, mods: { speed: 1, accel: 1 } },
    { id: "g35", slot: "gear", name: "3.5:1 超速ギア", desc: "最高速重視。出だしは鈍い", price: 3800, league: 2, mods: { speed: 2, accel: -1, brake: 1 } },
    // タイヤ
    { id: "spike", slot: "tire", name: "スパイクタイヤ", desc: "ダート・草むらに強い", price: 700, league: 0, mods: { offroad: 3, handling: -1 } },
    { id: "low", slot: "tire", name: "ローハイトタイヤ", desc: "小径で曲がりやすい", price: 1600, league: 1, mods: { handling: 2, offroad: -1 } },
    { id: "slick", slot: "tire", name: "スリックタイヤ", desc: "舗装で抜群。ダートは苦手", price: 3200, league: 2, mods: { handling: 3, speed: 1, offroad: -3 } },
    { id: "large", slot: "tire", name: "大径タイヤ", desc: "最高速が伸びる。曲がりにくい", price: 4200, league: 2, mods: { speed: 2, offroad: 1, handling: -1 } },
    // ローラー
    { id: "bearing", slot: "roller", name: "ベアリングローラー", desc: "コーナーとブレーキが安定", price: 900, league: 0, mods: { handling: 1, brake: 1 } },
    { id: "alu", slot: "roller", name: "アルミローラー", desc: "コーナーがよく曲がる", price: 3000, league: 2, mods: { handling: 2, brake: 1 } },
    // バンパー
    { id: "frp", slot: "bumper", name: "FRPプレート", desc: "体当たりに強くなる", price: 800, league: 0, mods: { attack: 1, durability: 1 } },
    { id: "stabi", slot: "bumper", name: "スタビ付きバンパー", desc: "止まりやすく、こわれにくい", price: 2000, league: 1, mods: { brake: 2, durability: 1 } },
    { id: "carbon", slot: "bumper", name: "カーボン強化バンパー", desc: "体当たりが強烈", price: 4500, league: 2, mods: { attack: 3, durability: 1 } },
    // ボディ
    { id: "light", slot: "body", name: "軽量化ボディ", desc: "加速が良くなる。少しもろい", price: 1000, league: 0, mods: { accel: 2, durability: -1 } },
    { id: "armor", slot: "body", name: "アーマーボディ", desc: "とても頑丈。少し重い", price: 2600, league: 1, mods: { durability: 3, accel: -1 } },
    { id: "polyca", slot: "body", name: "ポリカボディ", desc: "軽くて速い。もろい", price: 4000, league: 2, mods: { speed: 1, accel: 2, durability: -2 } },
  ];

  // マシン：rank 0＝初期マシン（発売順の4台）。上のリーグを開けると上のランクが店に並ぶ
  //   ランクの素性ボーナス：そのマシンの得意な項目に配る（キャリアの中だけ）
  const RANKS = [
    { cars: [18, 19, 1, 0], bonus: 0, price: 1500, league: 0 },                // ホットショット・ホーネット・フォックス・ブーメラン
    { cars: [20, 2, 5, 7, 4, 3, 6], bonus: 3, price: 3200, league: 0 },          // ビッグウイッグ・ファルコン・スーパー／サンダードラゴン・サンダーショット・スーパーセイバー・ファイヤードラゴン
    { cars: [8, 17, 9, 21, 22, 23, 10], bonus: 6, price: 7500, league: 1 },      // 皇帝・アバンテ・太陽・グラスホッパーII・ライジングバード・バンキッシュ・流星
    { cars: [24, 25, 11, 12], bonus: 9, price: 14000, league: 2 },               // セイントドラゴン・スコーチャー・弾丸・ダンシングドール
    { cars: [13, 14, 15, 16], bonus: 12, price: 26000, league: 3 },              // SP（金メッキ版）
  ];

  G.CAREER_DATA = {
    SLOTS, PARTS, RANKS,
    STARTERS: RANKS[0].cars,
    part(id) { return PARTS.find(p => p.id === id) || null; },
    rankOf(car) { return RANKS.findIndex(r => r.cars.includes(car)); },
  };
})(window.GAME);
