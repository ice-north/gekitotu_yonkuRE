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
    { id: "option", jp: "オプション" },
  ];
  // パーツの個性（タグ）
  const TAGS = {
    speed:  { jp: "スピード", color: "#ff5a6a" },
    stable: { jp: "安定",     color: "#58a8ff" },
    crash:  { jp: "衝突",     color: "#ff7ac0" },
    special:{ jp: "特殊",     color: "#ffd34a" },
  };

  // パーツ：一長一短。league＝店に並ぶリーグ（0=ビギナー〜3=チャンピオン）
  //   mods ：性能の増減（speed accel brake offroad attack durability handling）
  //   perks：レース中の特殊能力（src/race の各所で効く）
  //     stable＝スピン・はじかれから早く立ち直る  damper＝斜め着地のグラつきが短い  anchor＝はじかれにくさ(倍率)
  //     ram＝与えるダメージ(倍率)  guard＝受けるダメージ(倍率)  rock＝岩を砕く力(倍率)  sp＝SPの溜まり(倍率)
  //     dashCd＝タックル再使用(倍率)  regen＝HP回復/フレーム  magnet＝アイテムを拾う範囲(倍率)  grip＝オイルで滑らない
  //     launch＝スタートの瞬間のターボ(フレーム)
  //     push＝体当たりで相手をはじく強さ(倍率)  dashPush＝タックル中だけの push(倍率)
  //     tough＝当たったときのスピン・よろけ(倍率。小さいほど打たれ強い)
  //     dashMax＝タックルをためておける回数  iceGrip／mudGrip＝氷／ダート・草で舗装に近づける割合(0〜1)
  //     jumpStable＝斜めジャンプの乱れを抑える
  const PARTS = [
    // モーター
    { id: "torque", slot: "motor", tag: "speed", name: "トルクチューン", desc: "立ち上がりが速い", price: 800, league: 0, mods: { accel: 2 },
      perks: { launch: 40 }, perkText: "スタートダッシュ" },
    { id: "rev", slot: "motor", tag: "speed", name: "レブチューン", desc: "伸びは良いが出だしが鈍い", price: 1200, league: 0, mods: { speed: 2, accel: -1 } },
    { id: "atomic", slot: "motor", tag: "speed", name: "アトミックチューン", desc: "速さと加速のバランス型", price: 2400, league: 1, mods: { speed: 1, accel: 2 },
      perks: { launch: 50 }, perkText: "スタートダッシュ" },
    { id: "hyper", slot: "motor", tag: "speed", name: "ハイパーダッシュ", desc: "最高速が大きく伸びる。曲がりにくい", price: 5000, league: 2, mods: { speed: 3, accel: 1, handling: -1 },
      perks: { launch: 60 }, perkText: "スタートダッシュ（強）" },
    { id: "sprint", slot: "motor", tag: "speed", name: "スプリントダッシュ", desc: "最速のモーター。車体に負担", price: 9500, league: 3, mods: { speed: 4, accel: 1, handling: -1, durability: -1 },
      perks: { launch: 80, guard: 1.1 }, perkText: "スタートダッシュ（最強）・受けるダメージ+10%" },
    // ギア
    { id: "g5", slot: "gear", tag: "speed", name: "5:1 ギア", desc: "加速重視。最高速は落ちる", price: 600, league: 0, mods: { accel: 2, speed: -1 } },
    { id: "g4", slot: "gear", tag: "speed", name: "4:1 ギア", desc: "加速と速さのバランス", price: 2000, league: 1, mods: { speed: 1, accel: 1 } },
    { id: "g35", slot: "gear", tag: "speed", name: "3.5:1 超速ギア", desc: "最高速重視。出だしは鈍い", price: 3800, league: 2, mods: { speed: 2, accel: -1, brake: 1 } },
    // タイヤ
    { id: "spike", slot: "tire", tag: "stable", name: "スパイクタイヤ", desc: "ダート・草むらに強い", price: 700, league: 0, mods: { offroad: 3, handling: -1 },
      perks: { grip: true, mudGrip: 0.35 }, perkText: "オイルで滑らない・泥に少し強い（ダートでの遅れ-35%）" },
    { id: "studless", slot: "tire", tag: "stable", name: "スタッドレスタイヤ", desc: "氷の上でもしっかり曲がる", price: 1800, league: 1, mods: { offroad: -1 },
      perks: { iceGrip: 0.7 }, perkText: "氷に強い（氷でのすべり・遅れ-70%）" },
    { id: "mud", slot: "tire", tag: "stable", name: "マッドタイヤ", desc: "泥・ダート・草むらをぐいぐい進む", price: 1800, league: 1, mods: { speed: -1, offroad: 1 },
      perks: { mudGrip: 0.7 }, perkText: "泥に強い（ダート・草での遅れ・すべり-70%、でこぼこの跳ね-50%）" },
    { id: "low", slot: "tire", tag: "stable", name: "ローハイトタイヤ", desc: "小径で曲がりやすい", price: 1600, league: 1, mods: { handling: 2, offroad: -1 },
      perks: { stable: true }, perkText: "スピンから早く立ち直る" },
    { id: "slick", slot: "tire", tag: "speed", name: "スリックタイヤ", desc: "舗装で抜群。ダートは苦手", price: 3200, league: 2, mods: { handling: 3, speed: 1, offroad: -3 } },
    { id: "large", slot: "tire", tag: "speed", name: "大径タイヤ", desc: "最高速が伸びる。曲がりにくい", price: 4200, league: 2, mods: { speed: 2, offroad: 1, handling: -1 },
      perks: { damper: true, jumpStable: true }, perkText: "ジャンプ安定（斜めでも乱れにくい）" },
    // ローラー
    { id: "bearing", slot: "roller", tag: "stable", name: "ベアリングローラー", desc: "コーナーとブレーキが安定", price: 900, league: 0, mods: { handling: 1, brake: 1 },
      perks: { stable: true }, perkText: "スピン・はじかれから早く立ち直る" },
    { id: "alu", slot: "roller", tag: "stable", name: "アルミローラー", desc: "コーナーがよく曲がる", price: 3000, league: 2, mods: { handling: 2, brake: 1 },
      perks: { stable: true, anchor: 0.85 }, perkText: "早く立ち直る・はじかれ-15%" },
    { id: "jumpstab", slot: "roller", tag: "stable", name: "ジャンプスタビライザー", desc: "ジャンプ台で姿勢をくずさない", price: 3400, league: 2, mods: { handling: 1 },
      perks: { jumpStable: true, damper: true }, perkText: "ジャンプ安定（斜め踏み切りの傾き-65%・着地の減速半分・バウンドなし）" },
    // バンパー
    { id: "frp", slot: "bumper", tag: "crash", name: "FRPプレート", desc: "体当たりに強くなる", price: 800, league: 0, mods: { attack: 1, durability: 1 },
      perks: { guard: 0.85, tough: 0.8 }, perkText: "受けるダメージ-15%・打たれ強さ（スピン-20%）" },
    { id: "stabi", slot: "bumper", tag: "stable", name: "スタビ付きバンパー", desc: "止まりやすく、こわれにくい", price: 2000, league: 1, mods: { brake: 2, durability: 1 },
      perks: { stable: true, damper: true }, perkText: "早く立ち直る・着地が安定" },
    { id: "carbon", slot: "bumper", tag: "crash", name: "カーボン強化バンパー", desc: "体当たりが強烈", price: 4500, league: 2, mods: { attack: 3, durability: 1 },
      perks: { ram: 1.25, rock: 1.5, push: 1.3 }, perkText: "与えるダメージ+25%・ふっとばし+30%・岩を砕きやすい" },
    { id: "ram", slot: "bumper", tag: "crash", name: "ヘビーラムバンパー", desc: "相手を大きく ふっとばす", price: 2400, league: 1, mods: { attack: 1, accel: -1 },
      perks: { push: 1.6 }, perkText: "ふっとばし+60%" },
    // ボディ
    { id: "light", slot: "body", tag: "speed", name: "軽量化ボディ", desc: "加速が良くなる。少しもろい", price: 1000, league: 0, mods: { accel: 2, durability: -1 },
      perks: { anchor: 1.15 }, perkText: "軽くて はじかれ+15%" },
    { id: "armor", slot: "body", tag: "crash", name: "アーマーボディ", desc: "とても頑丈。少し重い", price: 2600, league: 1, mods: { durability: 3, accel: -1 },
      perks: { guard: 0.8, anchor: 0.75, tough: 0.6 }, perkText: "受けるダメージ-20%・はじかれ-25%・打たれ強さ（スピン-40%）" },
    { id: "heavy", slot: "body", tag: "crash", name: "ヘビーウエイトボディ", desc: "ずっしり重く、まず吹き飛ばない", price: 5200, league: 2, mods: { durability: 2, accel: -2 },
      perks: { anchor: 0.45, tough: 0.5 }, perkText: "吹き飛ばない（はじかれ・爆風-55%）・打たれ強さ（スピン-50%）" },
    { id: "polyca", slot: "body", tag: "speed", name: "ポリカボディ", desc: "軽くて速い。もろい", price: 4000, league: 2, mods: { speed: 1, accel: 2, durability: -2 },
      perks: { anchor: 1.2 }, perkText: "軽くて はじかれ+20%" },
    // オプション（特殊能力）
    { id: "launcher", slot: "option", tag: "special", name: "スタートブースター", desc: "GO! の瞬間にターボ", price: 1200, league: 0, mods: {},
      perks: { launch: 110 }, perkText: "スタートで約2秒のターボ" },
    { id: "magnet", slot: "option", tag: "special", name: "アイテムマグネット", desc: "アイテムを遠くから拾う", price: 1500, league: 0, mods: {},
      perks: { magnet: 1.8 }, perkText: "アイテムを拾える範囲1.8倍" },
    { id: "massdamper", slot: "option", tag: "stable", name: "マスダンパー", desc: "車体を落ち着かせる重り", price: 2200, league: 1, mods: { accel: -1 },
      perks: { damper: true, anchor: 0.7, stable: true }, perkText: "着地が安定・はじかれ-30%・早く立ち直る" },
    { id: "absorber", slot: "option", tag: "stable", name: "ショックアブソーバー", desc: "衝撃を吸収して平気な顔", price: 2400, league: 1, mods: {},
      perks: { tough: 0.4, guard: 0.9 }, perkText: "打たれ強さ（スピン・よろけ-60%）・受けるダメージ-10%" },
    { id: "boostbumper", slot: "option", tag: "crash", name: "ブーストバンパー", desc: "タックルの一撃が重い", price: 4200, league: 2, mods: {},
      perks: { dashPush: 2 }, perkText: "タックルのふっとばし×2" },
    { id: "dashbooster", slot: "option", tag: "crash", name: "ダッシュブースター", desc: "タックルを連発できる", price: 2800, league: 1, mods: {},
      perks: { dashCd: 0.6 }, perkText: "タックルの再使用-40%" },
    { id: "dashbattery", slot: "option", tag: "crash", name: "ダッシュバッテリー", desc: "タックルを ためておける", price: 2600, league: 1, mods: {},
      perks: { dashMax: 2 }, perkText: "ダッシュ回数アップ（タックルを2回ためられる）" },
    { id: "twindash", slot: "option", tag: "crash", name: "ツインダッシュユニット", desc: "タックルの連打", price: 8500, league: 3, mods: {},
      perks: { dashMax: 3, dashCd: 0.8 }, perkText: "ダッシュ回数アップ（3回ためられる）・再使用-20%" },
    { id: "spcharger", slot: "option", tag: "special", name: "SPチャージャー", desc: "バトルダッシュが早くたまる", price: 3500, league: 2, mods: {},
      perks: { sp: 1.6 }, perkText: "SPゲージの溜まり1.6倍" },
    { id: "rockcrusher", slot: "option", tag: "crash", name: "ロッククラッシャー", desc: "岩をまとめて砕く", price: 3000, league: 2, mods: { attack: 1 },
      perks: { rock: 2.2 }, perkText: "岩を砕く力2.2倍" },
    { id: "repair", slot: "option", tag: "special", name: "リペアキット", desc: "走りながら少しずつ直る", price: 6000, league: 3, mods: {},
      perks: { regen: 0.03 }, perkText: "HPがじわじわ回復（約2HP/秒）" },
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
    SLOTS, PARTS, RANKS, TAGS,
    STARTERS: RANKS[0].cars,
    part(id) { return PARTS.find(p => p.id === id) || null; },
    rankOf(car) { return RANKS.findIndex(r => r.cars.includes(car)); },
  };
})(window.GAME);
