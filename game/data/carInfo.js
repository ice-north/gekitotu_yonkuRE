// game/data/carInfo.js - RCレースのマシン：新作6台の性能と、全車の日本語名・個性（番号は、0〜25が src/data/cars.js の id、26からが新作）
// 新作はRCレースだけ。性能の合計は、ほかの車と同じ42点
(typeof window !== "undefined" ? window.GAME : globalThis.GAME).CARS.push(
  { id: 26, name: "MORPHO VEIL",        speed: 7, accel: 7, brake: 6, offroad: 4, attack: 4, durability: 5, handling: 9 },
  { id: 27, name: "ARC GRIMOIRE",       speed: 9, accel: 5, brake: 6, offroad: 5, attack: 5, durability: 6, handling: 6 },
  { id: 28, name: "NOCTURNE ROSE",      speed: 7, accel: 9, brake: 5, offroad: 4, attack: 8, durability: 5, handling: 4 },
  { id: 29, name: "ROUGE NOIR",         speed: 8, accel: 6, brake: 5, offroad: 4, attack: 6, durability: 6, handling: 7 },
  { id: 30, name: "PARASITE EXPRESS",   speed: 8, accel: 6, brake: 5, offroad: 5, attack: 8, durability: 6, handling: 4 },
  { id: 31, name: "LIGHTNING PRINCESS", speed: 7, accel: 9, brake: 5, offroad: 5, attack: 5, durability: 4, handling: 7 },
);
(typeof window !== "undefined" ? window.GAME : globalThis.GAME).CAR_JP = ["ホワイトファング", "シルバーリンクス", "イーグル", "ミッドナイトレイ", "ボルトランナー", "アイスワイバーン", "フレイムワイバーン", "ストームワイバーン", "ロイヤルクレスト", "マグマコア", "メテオストライク", "アイアンブレット", "クリムゾンワルツ", "アイスワイバーン・オーロラ", "ゴールドワイバーン", "ストームワイバーン・ゼロ", "ボルトランナー・ゼロ", "アズールエッジ", "スカーレットジャブ", "ナイトスティンガー", "ヘビーヒッター", "デザートホッパー", "スカイレイダー", "ファランクス", "ホーリーワイバーン", "サイドワインダー", "モルフォヴェイル", "アークグリモア", "ノクターンローズ", "ルージュノワール", "パラサイトエクスプレス", "ライトニングプリンセス"];
// マシンの個性（RCレースだけ。バトルモードには使わない）。もとの性能に掛ける・足す
//   m … 掛け算（specOf と同じ名前） rough … 悪路の強さへの足し算 land … 土・泥・芝・砂・雪での食いつき x … 特別な力 good / bad … 画面に出す長所と短所
(typeof window !== "undefined" ? window.GAME : globalThis.GAME).CAR_SOUL = {
  0: { good: "くせがなく、少しこわれにくい", bad: "一番になれるものはない", m: { tough: 1.1, use: 0.92, vmax: 1.006 } },
  1: { good: "カーブとドリフトがうまい", bad: "ぶつけ合いは苦手", m: { grip: 1.03, charge: 1.15, power: 0.88, vmax: 1.006 } },
  2: { good: "直線の追いこみが強烈", bad: "悪路と燃費が悪い", m: { bst: 1.3, use: 1.25 }, rough: -0.05 },
  3: { good: "最高速が高く、ブーストも長い", bad: "立ち上がりが鈍い", m: { use: 0.82, acc: 0.88, vmax: 0.997 } },
  4: { good: "すぐ充電できて、出足もよい", bad: "ブーストが弱く、直線でのびない", m: { charge: 1.4, acc: 1.05, bst: 0.82 } },
  5: { good: "悪路でもほとんど失速しない", bad: "平らなカーブが苦手", m: { acc: 1.1, vmax: 1.02 }, rough: 0.1 },
  6: { good: "火をふくブースト", bad: "電池がみるみる減る", m: { bst: 1.5, use: 1.3, vmax: 1.006 } },
  7: { good: "すべるほど、どんどんたまる", bad: "ふつうに曲がると遅い", m: { charge: 1.6, drift: 1.1, vmax: 1.012 } },
  8: { good: "重くて速い、直線の王様", bad: "一度止まると立て直せない", m: { push: 1.12, acc: 0.9, vmax: 1.004 } },
  9: { good: "体当たりが熱い", bad: "曲がらない、電池も食う", m: { power: 1.3, use: 1.15, tough: 1.05 } },
  10: { good: "最高速も加速も一級品", bad: "ガラスのようにもろい", m: { tough: 0.82, weight: 0.95, power: 0.85, use: 1.1 } },
  11: { good: "荒れ地も相手も、重さで押し通る", bad: "平らな道では遅く、曲がらない", m: { power: 1.18, weight: 1.02, vmax: 1.012 }, rough: 0.1, land: 1.18 },
  12: { good: "ひらひらと、よく曲がる", bad: "軽くてはじき飛ばされる", m: { grip: 1.03, charge: 1.2, weight: 0.94, vmax: 1.014 } },
  13: { good: "悪路でも一気に加速する", bad: "電池がすぐ切れる", m: { acc: 1.18, vmax: 1.02, use: 1.4 }, rough: 0.08 },
  14: { good: "ブースト中は手がつけられない", bad: "一瞬で終わり、ふだんは遅い", m: { bst: 1.8, use: 1.6, vmax: 0.986 } },
  15: { good: "充電とダッシュのくり返しが速い", bad: "もろくて、押し負ける", m: { charge: 1.6, bst: 1.15, tough: 0.8, push: 0.85, vmax: 0.99 } },
  16: { good: "出足と充電がするどい", bad: "こわれやすく、燃費も悪い", m: { acc: 1.12, charge: 1.35, tough: 0.84, use: 1.25, vmax: 0.996 } },
  17: { good: "最高速もカーブも一級品", bad: "電池がすぐ切れ、もろい", m: { vmax: 1.01, grip: 1.03, use: 1.5, tough: 0.87 } },
  18: { good: "出足がよく、すなお", bad: "最高速は低め" },
  19: { good: "かるい出足、長もちする電池", bad: "最高速がいちばん低い", m: { use: 0.75, acc: 1.02 } },
  20: { good: "押し合いなら負けない", bad: "カーブが大の苦手", m: { push: 1.3, vmax: 1.013 } },
  21: { good: "どんな荒れ地も平気", bad: "平らな直線ではのびない", m: { use: 0.8, vmax: 1.012 }, rough: 0.06 },
  22: { good: "速いままカーブを抜ける", bad: "押されると弱い", m: { grip: 1.05, push: 0.85, vmax: 1.005 } },
  23: { good: "電池が長もちして、終盤に強い", bad: "出足が重い", m: { use: 0.74, acc: 0.9, vmax: 0.996 } },
  24: { good: "重くて頑丈なのに速い", bad: "曲がりが重く、ブーストは弱い", m: { weight: 1.05, tough: 1.08, bst: 0.8, vmax: 1.008 } },
  25: { good: "横すべりの達人", bad: "まっすぐ曲がるのは苦手", m: { drift: 1.12, charge: 1.25, grip: 0.95, vmax: 1.002 } },
  26: { good: "舞うように、すばやく曲がる", bad: "軽くて、ぶつかり合いに弱い", m: { grip: 1.02, charge: 1.2, power: 0.85, push: 0.88, vmax: 1.004 } },
  27: { good: "最高速が高く、電池も長もち", bad: "出足がゆっくり", m: { use: 0.76, acc: 0.9 } },
  28: { good: "出足がするどく、体当たりも強い", bad: "電池がすぐ減る", m: { power: 1.12, use: 1.35, vmax: 1.004 } },
  29: { good: "ゴールに近づくほど速くなる", bad: "序盤は、のびない", x: { late: 1 } },
  30: { good: "体当たりで、相手の電池を吸い取る", bad: "カーブが苦手", x: { sap: 1 } },
  31: { good: "出足と充電が、いなずまのように速い", bad: "とてもこわれやすい", m: { charge: 1.4, acc: 1.03, tough: 0.84 } },
};
