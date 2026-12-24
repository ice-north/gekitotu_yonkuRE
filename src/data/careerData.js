// src/data/careerData.js - 1P キャリアのデータ（初期マシン・マシンショップ・パーツ）
// マシンの番号は src/data/cars.js の並び（0〜25）
(function (G) {
  const SLOTS = [
    { id: "motor", jp: "モーター" },
    { id: "gear", jp: "ギア" },
    { id: "tire", jp: "タイヤ" },
    { id: "susp", jp: "サスペンション" },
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
  //     jumpStable＝斜めジャンプの乱れを抑える  bodyRoll＝見た目だけ：車体の傾き・沈み込みの倍率（サスペンション）
  const PARTS = [
    // モーター
    { id: "torque", slot: "motor", tag: "speed", name: "トルクチューン", desc: "立ち上がりが速い", price: 800, league: 0, mods: { accel: 2 },
      perks: { launch: 40 }, perkText: "スタートダッシュ" },
    { id: "light_dash", slot: "motor", tag: "speed", name: "ライトダッシュ", desc: "クセのない入門モーター", price: 500, league: 0, mods: { speed: 1, accel: 1 } },
    { id: "rev", slot: "motor", tag: "speed", name: "レブチューン", desc: "伸びは良いが出だしが鈍い", price: 1200, league: 0, mods: { speed: 2, accel: -1 } },
    { id: "atomic", slot: "motor", tag: "speed", name: "アトミックチューン", desc: "速さと加速のバランス型", price: 2400, league: 1, mods: { speed: 1, accel: 2 },
      perks: { launch: 50 }, perkText: "スタートダッシュ" },
    { id: "power_dash", slot: "motor", tag: "speed", name: "パワーダッシュ", desc: "トルク重視。出だしが鋭い", price: 3600, league: 1, mods: { accel: 3, handling: -1 },
      perks: { launch: 70 }, perkText: "スタートダッシュ（強）" },
    { id: "hyper", slot: "motor", tag: "speed", name: "ハイパーダッシュ", desc: "最高速が大きく伸びる。曲がりにくい", price: 5000, league: 2, mods: { speed: 3, accel: 1, handling: -1 },
      perks: { launch: 60 }, perkText: "スタートダッシュ（強）" },
    { id: "mach_dash", slot: "motor", tag: "speed", name: "マッハダッシュ", desc: "直線番長。ダートは苦手", price: 7000, league: 2, mods: { speed: 4, accel: -1, offroad: -1 } },
    { id: "sprint", slot: "motor", tag: "speed", name: "スプリントダッシュ", desc: "最速のモーター。車体に負担", price: 9500, league: 3, mods: { speed: 4, accel: 1, handling: -1, durability: -1 },
      perks: { launch: 80, guard: 1.1 }, perkText: "スタートダッシュ（最強）・受けるダメージ+10%" },
    // ギア
    { id: "g5", slot: "gear", tag: "speed", name: "5:1 ギア", desc: "加速重視。最高速は落ちる", price: 600, league: 0, mods: { accel: 2, speed: -1 } },
    { id: "g4", slot: "gear", tag: "speed", name: "4:1 ギア", desc: "加速と速さのバランス", price: 2000, league: 1, mods: { speed: 1, accel: 1 } },
    { id: "g42", slot: "gear", tag: "speed", name: "4.2:1 ハイスピードギア", desc: "伸びと止まりのバランス", price: 1400, league: 0, mods: { speed: 1, brake: 1 } },
    { id: "counter", slot: "gear", tag: "speed", name: "カウンターギア強化", desc: "力強い加速。少し消耗する", price: 3000, league: 1, mods: { accel: 2, speed: 1, durability: -1 } },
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
    { id: "hard", slot: "tire", tag: "stable", name: "ハードタイヤ", desc: "すり減りにくく安定", price: 900, league: 0, mods: { speed: 1, durability: 1, handling: -1 } },
    { id: "barrel", slot: "tire", tag: "stable", name: "バレルタイヤ", desc: "角が丸く、スピンしにくい", price: 2200, league: 1, mods: { handling: 2 },
      perks: { stable: true }, perkText: "スピンから早く立ち直る" },
    { id: "slick", slot: "tire", tag: "speed", name: "スリックタイヤ", desc: "舗装で抜群。ダートは苦手", price: 3200, league: 2, mods: { handling: 3, speed: 1, offroad: -3 } },
    { id: "superhard", slot: "tire", tag: "speed", name: "スーパーハードタイヤ", desc: "舗装で速くよく曲がる", price: 5000, league: 3, mods: { speed: 2, handling: 1, offroad: -2 } },
    { id: "large", slot: "tire", tag: "speed", name: "大径タイヤ", desc: "最高速が伸びる。曲がりにくい", price: 4200, league: 2, mods: { speed: 2, offroad: 1, handling: -1 },
      perks: { damper: true, jumpStable: true }, perkText: "ジャンプ安定（斜めでも乱れにくい）" },
    // サスペンション（bodyRoll＝見た目の車体の揺れ方の倍率：大きいほどよく沈んで跳ねる）
    { id: "s_soft", slot: "susp", tag: "stable", name: "ソフトサスペンション", desc: "よく沈んで路面をつかむ", price: 600, league: 0, mods: { offroad: 1, handling: -1 },
      perks: { mudGrip: 0.2, damper: true, bodyRoll: 1.5 }, perkText: "でこぼこ・ダートに少し強い（泥に強い20%）・着地が安定" },
    { id: "s_hard", slot: "susp", tag: "stable", name: "ハードサスペンション", desc: "キビキビ曲がる。でこぼこは苦手", price: 900, league: 0, mods: { handling: 1, brake: 1, offroad: -1 },
      perks: { stable: true, bodyRoll: 0.6 }, perkText: "スピンから早く立ち直る" },
    { id: "s_oil", slot: "susp", tag: "stable", name: "オイルダンパー", desc: "ジャンプの着地でもブレない", price: 2200, league: 1, mods: { brake: 1 },
      perks: { jumpStable: true, damper: true, bodyRoll: 0.9 }, perkText: "ジャンプ安定・着地が安定" },
    { id: "s_long", slot: "susp", tag: "stable", name: "ロングストロークサス", desc: "でこぼこ道とジャンプに強い", price: 2600, league: 1, mods: { offroad: 2, speed: -1 },
      perks: { mudGrip: 0.4, jumpStable: true, bodyRoll: 1.7 }, perkText: "泥に強い40%（でこぼこの跳ねも小さい）・ジャンプ安定" },
    { id: "s_stabi", slot: "susp", tag: "stable", name: "スタビライザー", desc: "コーナーで車体が傾かない", price: 3000, league: 2, mods: { handling: 2, brake: 1 },
      perks: { stable: true, anchor: 0.85, bodyRoll: 0.5 }, perkText: "早く立ち直る・はじかれ-15%" },
    { id: "s_low", slot: "susp", tag: "speed", name: "ローダウンサス", desc: "車高を下げて舗装で速い", price: 3400, league: 2, mods: { handling: 2, speed: 1, offroad: -2 },
      perks: { bodyRoll: 0.55 } },
    { id: "s_coil", slot: "susp", tag: "crash", name: "強化コイルスプリング", desc: "ぶつかってもふんばる", price: 3200, league: 2, mods: { durability: 1, handling: 1 },
      perks: { tough: 0.7, bodyRoll: 0.8 }, perkText: "打たれ強さ（スピン-30%）" },
    { id: "s_full", slot: "susp", tag: "stable", name: "フルアジャスタブルサス", desc: "レース用。すべてが高い次元", price: 6500, league: 3, mods: { handling: 3, brake: 1 },
      perks: { stable: true, anchor: 0.8, damper: true, bodyRoll: 0.7 }, perkText: "早く立ち直る・はじかれ-20%・着地が安定" },
    // バンパー
    { id: "frp", slot: "bumper", tag: "crash", name: "FRPプレート", desc: "体当たりに強くなる", price: 800, league: 0, mods: { attack: 1, durability: 1 },
      perks: { guard: 0.85, tough: 0.8 }, perkText: "受けるダメージ-15%・打たれ強さ（スピン-20%）" },
    { id: "rubber", slot: "bumper", tag: "crash", name: "ゴムリングバンパー", desc: "ぶつかってもへっちゃら", price: 1300, league: 0, mods: { durability: 2 },
      perks: { tough: 0.7 }, perkText: "打たれ強さ（スピン・よろけ-30%）" },
    { id: "stabi", slot: "bumper", tag: "stable", name: "スタビ付きバンパー", desc: "止まりやすく、こわれにくい", price: 2000, league: 1, mods: { brake: 2, durability: 1 },
      perks: { stable: true, damper: true }, perkText: "早く立ち直る・着地が安定" },
    { id: "slide", slot: "bumper", tag: "stable", name: "スライドダンパー", desc: "衝撃をいなすバンパー", price: 3400, league: 2, mods: { brake: 1, durability: 1 },
      perks: { anchor: 0.8, damper: true, stable: true }, perkText: "はじかれ-20%・着地が安定・早く立ち直る" },
    { id: "carbon", slot: "bumper", tag: "crash", name: "カーボン強化バンパー", desc: "体当たりが強烈", price: 4500, league: 2, mods: { attack: 3, durability: 1 },
      perks: { ram: 1.25, rock: 1.5, push: 1.3 }, perkText: "与えるダメージ+25%・ふっとばし+30%・岩を砕きやすい" },
    { id: "ram", slot: "bumper", tag: "crash", name: "ヘビーラムバンパー", desc: "相手を大きく ふっとばす", price: 2400, league: 1, mods: { attack: 1, accel: -1 },
      perks: { push: 1.6 }, perkText: "ふっとばし+60%" },
    // ボディ
    { id: "light", slot: "body", tag: "speed", name: "軽量化ボディ", desc: "加速が良くなる。少しもろい", price: 1000, league: 0, mods: { accel: 2, durability: -1 },
      perks: { anchor: 1.15 }, perkText: "軽くて はじかれ+15%" },
    { id: "mesh", slot: "body", tag: "speed", name: "メッシュボディ", desc: "穴あきで軽い", price: 1700, league: 1, mods: { speed: 1, accel: 1 },
      perks: { anchor: 1.1 }, perkText: "軽くて はじかれ+10%" },
    { id: "clear", slot: "body", tag: "speed", name: "クリアボディ", desc: "とにかく軽い。もろい", price: 3300, league: 2, mods: { speed: 2, durability: -2 } },
    { id: "armor", slot: "body", tag: "crash", name: "アーマーボディ", desc: "とても頑丈。少し重い", price: 2600, league: 1, mods: { durability: 3, accel: -1 },
      perks: { guard: 0.8, anchor: 0.75, tough: 0.6 }, perkText: "受けるダメージ-20%・はじかれ-25%・打たれ強さ（スピン-40%）" },
    { id: "heavy", slot: "body", tag: "crash", name: "ヘビーウエイトボディ", desc: "ずっしり重く、まず吹き飛ばない", price: 5200, league: 2, mods: { durability: 2, accel: -2 },
      perks: { anchor: 0.45, tough: 0.5 }, perkText: "吹き飛ばない（はじかれ・爆風-55%）・打たれ強さ（スピン-50%）" },
    { id: "metal", slot: "body", tag: "crash", name: "メタリックボディ", desc: "重くて強い。体当たり向き", price: 4800, league: 2, mods: { attack: 2, durability: 2, accel: -1 },
      perks: { push: 1.2 }, perkText: "ふっとばし+20%" },
    { id: "polyca", slot: "body", tag: "speed", name: "ポリカボディ", desc: "軽くて速い。もろい", price: 4000, league: 2, mods: { speed: 1, accel: 2, durability: -2 },
      perks: { anchor: 1.2 }, perkText: "軽くて はじかれ+20%" },
    // オプション（特殊能力）
    { id: "rearwing", slot: "option", tag: "stable", name: "リヤスタビウイング", desc: "ジャンプと氷で姿勢が安定", price: 2600, league: 1, mods: { speed: -1 },
      perks: { jumpStable: true, iceGrip: 0.3 }, perkText: "ジャンプ安定・氷に少し強い（すべり-30%）" },
    { id: "atbumper", slot: "option", tag: "crash", name: "ATバンパーユニット", desc: "当てて強く、当てられて強い", price: 4600, league: 2, mods: {},
      perks: { push: 1.3, tough: 0.7 }, perkText: "ふっとばし+30%・打たれ強さ（スピン-30%）" },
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
    { id: "rockcrusher", slot: "option", tag: "crash", name: "ロッククラッシャー", desc: "岩をまとめて砕く", price: 3000, league: 2, mods: { attack: 1 },
      perks: { rock: 2.2 }, perkText: "岩を砕く力2.2倍" },
  ];

  // 消費アイテム（個数を買い、使うと減る）
  //   kind "boost"：レース前に使い、そのレースだけ効く（1レースに2つまで）。perks は装備と同じ効き目
  //   kind "carry"：レースに持ち込み、走行中にアイテムボタンで使う（1レースに3つまで。使わなかった分は戻る）
  const ITEMS = [
    { id: "b_start", kind: "boost", name: "スタートダッシュ缶", desc: "GO! の瞬間に約2秒ターボ", price: 300, league: 0, perks: { launch: 110 } },
    { id: "b_repair", kind: "boost", name: "リペアスプレー", desc: "走りながらHPがじわじわ回復", price: 500, league: 0, perks: { regen: 0.03 } },
    { id: "b_sp", kind: "boost", name: "SPドリンク", desc: "SPゲージ満タンでスタート", price: 450, league: 1, start: { special: true } },
    { id: "b_shield", kind: "boost", name: "シールドスプレー", desc: "受けるダメージ-25%", price: 600, league: 1, perks: { guard: 0.75 } },
    { id: "b_gold", kind: "boost", name: "ゴールドチケット", desc: "このレースの賞金が1.5倍", price: 900, league: 2, prize: 1.5 },
    { id: "c_turbo", kind: "carry", item: "turbo", name: "ターボ缶", desc: "走行中に使う：加速して最高速アップ", price: 200, league: 0 },
    { id: "c_oil", kind: "carry", item: "oil", name: "オイル缶", desc: "走行中に使う：後ろにオイルをまく", price: 150, league: 0 },
    { id: "c_sus", kind: "carry", item: "sus", name: "修理キット", desc: "走行中に使う：HP+50", price: 300, league: 0 },
    { id: "c_bomb", kind: "carry", item: "bomb", name: "ボム", desc: "走行中に使う：前に投げて爆発", price: 350, league: 1 },
    { id: "c_gas", kind: "carry", item: "gas", name: "ガソリン", desc: "走行中に使う：SPゲージ満タン", price: 400, league: 1 },
    { id: "c_star", kind: "carry", item: "star", name: "スター", desc: "走行中に使う：無敵で体当たり", price: 800, league: 2 },
  ];

  // マシン：rank 0＝初期マシン（発売順の4台）。上のリーグを開けると上のランクが店に並ぶ
  //   ランクの素性ボーナス：そのマシンの得意な項目に配る（キャリアの中だけ）
  const RANKS = [
    { cars: [18, 19, 1, 0], bonus: 0, price: 1500, league: 0 },                // ホットショット・ホーネット・フォックス・ブーメラン
    { cars: [20, 2, 5, 7, 4, 3, 6], bonus: 3, price: 3200, league: 0 },          // ビッグウイッグ・ファルコン・スーパー／サンダードラゴン・サンダーショット・スーパーセイバー・ファイヤードラゴン
    { cars: [8, 17, 9, 21, 22, 23, 10], bonus: 6, price: 7500, league: 1 },      // エンペラー・アバンテ・バーニングサン・グラスホッパーII・ライジングバード・バンキッシュ・シューティングスター
    { cars: [24, 25, 11, 12], bonus: 9, price: 14000, league: 2 },               // セイントドラゴン・スコーチャー・キャノンボール・ダンシングドール
    { cars: [13, 14, 15, 16], bonus: 12, price: 26000, league: 3 },              // SP（金メッキ版）
  ];

  G.CAREER_DATA = {
    SLOTS, PARTS, RANKS, TAGS, ITEMS,
    item(id) { return ITEMS.find(i => i.id === id) || null; },
    MAX_BOOST: 2, MAX_CARRY: 3,
    STARTERS: RANKS[0].cars,
    part(id) { return PARTS.find(p => p.id === id) || null; },
    rankOf(car) { return RANKS.findIndex(r => r.cars.includes(car)); },
  };
})(window.GAME);
