// game/data/careerData.js - キャリアの中身：パーツ・リーグ・ライバル・賞金
(function (G) {
  // ===== パーツ：7か所×4種 =====
  //   m … 掛け算で効く性能  rough … 悪路の強さへの足し算  ty … 路面ごとの食いつき  lg … 何番目のリーグから買えるか
  G.SLOTS = [
    { id: "motor", jp: "モーター" }, { id: "battery", jp: "バッテリー" }, { id: "tyre", jp: "タイヤ" }, { id: "susp", jp: "サスペンション" },
    { id: "body", jp: "ボディ補強" }, { id: "bumper", jp: "バンパー" }, { id: "gear", jp: "駆動" },
  ];
  const all = (v) => ({ dirt: v, mud: v, grass: v, asphalt: v, sand: v, wood: v, carpet: v, snow: v, deep: v, ice: v, tatami: v, concrete: v, stone: v, steel: v });
  G.PARTS = [
    { id: "m1", slot: "motor", lg: 0, price: 900, jp: "トルクモーター", d: "立ち上がりが鋭い。最高速は少し落ちる", m: { acc: 1.12, vmax: 0.985 } },
    { id: "m2", slot: "motor", lg: 1, price: 1600, jp: "高回転モーター", d: "直線がのびる。加速は少し鈍い", m: { vmax: 1.045, acc: 0.97 } },
    { id: "m3", slot: "motor", lg: 2, price: 2800, jp: "ブラシレスモーター", d: "加速も最高速も上がる。ブーストの減りが早い", m: { vmax: 1.035, acc: 1.1, use: 1.08 } },
    { id: "m4", slot: "motor", lg: 3, price: 4200, jp: "レース用モーター", d: "最強の速さ。バッテリーを食う", m: { vmax: 1.06, acc: 1.12, use: 1.15 } },
    { id: "b1", slot: "battery", lg: 0, price: 800, jp: "大容量バッテリー", d: "ブーストが長く続く", m: { use: 0.86 } },
    { id: "b2", slot: "battery", lg: 1, price: 1500, jp: "急速充電バッテリー", d: "ドリフトやせり合いで、早くたまる", m: { charge: 1.25 } },
    { id: "b3", slot: "battery", lg: 2, price: 2600, jp: "高出力バッテリー", d: "ブーストが強くなる。減りは少し早い", m: { bst: 1.35, use: 1.06 } },
    { id: "b4", slot: "battery", lg: 3, price: 4000, jp: "レース用バッテリー", d: "長持ち・早い充電・高出力", m: { use: 0.86, charge: 1.15, bst: 1.15 } },
    { id: "t1", slot: "tyre", lg: 0, price: 800, jp: "スパイクタイヤ", d: "土・泥・芝・砂に強い。舗装とカーペットは苦手", ty: { dirt: 1.08, mud: 1.18, grass: 1.12, sand: 1.16, snow: 1.05, deep: 1.08, asphalt: 0.95, carpet: 0.95, wood: 0.96, tatami: 0.96, concrete: 0.95, stone: 0.98, steel: 0.94 } },
    { id: "t2", slot: "tyre", lg: 0, price: 800, jp: "スリックタイヤ", d: "舗装・カーペット・板に強い。土と雪は苦手", ty: { asphalt: 1.1, carpet: 1.1, wood: 1.1, tatami: 1.08, concrete: 1.1, stone: 1.05, steel: 1.1, dirt: 0.95, mud: 0.88, grass: 0.9, sand: 0.9, snow: 0.88, deep: 0.88, ice: 0.86 } },
    { id: "t3", slot: "tyre", lg: 1, price: 1500, jp: "スタッドタイヤ", d: "雪と氷に強い。舗装とカーペットは苦手", ty: { snow: 1.14, deep: 1.18, ice: 1.4, dirt: 1.02, mud: 1.06, asphalt: 0.95, carpet: 0.95, concrete: 0.95, steel: 0.98 } },
    { id: "t4", slot: "tyre", lg: 3, price: 4200, jp: "ソフトタイヤ", d: "どの路面でも食いつく", ty: all(1.07) },
    { id: "s1", slot: "susp", lg: 0, price: 700, jp: "ロングダンパー", d: "悪路で失速しにくい", m: { grip: 0.99 }, rough: 0.14 },
    { id: "s2", slot: "susp", lg: 1, price: 1500, jp: "ローダウンサス", d: "カーブが速い。悪路は苦手になる", m: { grip: 1.065 }, rough: -0.06 },
    { id: "s3", slot: "susp", lg: 2, price: 2600, jp: "オイルダンパー", d: "カーブも悪路も強くなる", m: { grip: 1.04 }, rough: 0.1 },
    { id: "s4", slot: "susp", lg: 3, price: 4000, jp: "レース用サス", d: "カーブも悪路も最上級", m: { grip: 1.075 }, rough: 0.14 },
    { id: "d1", slot: "body", lg: 0, price: 800, jp: "軽量ボディ", d: "加速が上がる。軽いので押し負けやすい", m: { acc: 1.05, weight: 0.93, tough: 0.93 } },
    { id: "d2", slot: "body", lg: 0, price: 900, jp: "強化ボディ", d: "壊れにくい。加速は少し落ちる", m: { tough: 1.24, acc: 0.97 } },
    { id: "d3", slot: "body", lg: 2, price: 2600, jp: "重装甲ボディ", d: "重くて頑丈。せり合いに強い。加速は落ちる", m: { weight: 1.15, tough: 1.25, acc: 0.94 } },
    { id: "d4", slot: "body", lg: 3, price: 4000, jp: "カーボンボディ", d: "頑丈なのに軽快", m: { tough: 1.22, acc: 1.05 } },
    { id: "p1", slot: "bumper", lg: 0, price: 800, jp: "スチールバンパー", d: "タックルのダメージが増える", m: { power: 1.15 } },
    { id: "p2", slot: "bumper", lg: 1, price: 1500, jp: "ワイドバンパー", d: "せり合いで押す力が増える", m: { push: 1.22 } },
    { id: "p3", slot: "bumper", lg: 2, price: 2600, jp: "スプリングバンパー", d: "受けるダメージが減り、与えるダメージが増える", m: { tough: 1.14, power: 1.12 } },
    { id: "p4", slot: "bumper", lg: 3, price: 4000, jp: "レース用バンパー", d: "押す力もダメージも最上級", m: { power: 1.2, push: 1.2 } },
    { id: "g1", slot: "gear", lg: 0, price: 900, jp: "ボールデフ", d: "カーブで外へふくらみにくい", m: { grip: 1.04, drift: 1.03 } },
    { id: "g2", slot: "gear", lg: 1, price: 1500, jp: "ドリフトギア", d: "ドリフトが小さく回れて、よくたまる", m: { drift: 1.08, charge: 1.15 } },
    { id: "g3", slot: "gear", lg: 2, price: 2600, jp: "ワンウェイギア", d: "カーブからの立ち上がりが速い", m: { grip: 1.04, acc: 1.05 } },
    { id: "g4", slot: "gear", lg: 3, price: 4200, jp: "レース用ギア", d: "曲がる・滑る・加速する、すべて強い", m: { grip: 1.05, acc: 1.05, drift: 1.05 } },
  ];
  G.part = (id) => G.PARTS.find(p => p.id === id);
  // 調整：その場所に買ったパーツを付けると -2〜+2 で動かせる
  G.TUNES = [
    { id: "gear", slot: "motor", jp: "ギア比", lo: "加速", hi: "最高速" },
    { id: "susp", slot: "susp", jp: "サスの硬さ", lo: "悪路", hi: "カーブ" },
    { id: "bal", slot: "gear", jp: "前後バランス", lo: "グリップ", hi: "ドリフト" },
  ];

  // ===== マシン：値段と、買えるようになるリーグ、駆動（2＝後輪駆動） =====
  G.STARTERS = [18, 19, 1, 0];
  const R2 = [1, 2, 19, 21, 24, 25], TIER = { 0: 0, 1: 0, 18: 0, 19: 0, 21: 0, 2: 0, 12: 1, 4: 1, 5: 1, 6: 1, 20: 1, 22: 1, 24: 1, 7: 2, 9: 2, 11: 2, 25: 2, 3: 2, 13: 2, 8: 2, 14: 3, 15: 3, 16: 3, 10: 3, 23: 3, 17: 3 };
  G.CAR_INFO = G.CARS.map((c, i) => ({ drive: R2.includes(i) ? 2 : 4, cls: c.durability <= 5 ? "軽" : c.durability >= 7 ? "重" : "中", lg: TIER[i], price: [2400, 4500, 8000, 13000][TIER[i]] }));

  // ===== ライバル =====
  G.RIVALS = {
    sakura: { jp: "サクラ", car: 12, color: "#e07aa8", type: "run", hi: "はじめまして！ 私の後ろ、ついてこられる？", lose: "速い…！ 次は負けないからね", win: "まだまだだね。練習して、また来て" },
    tetsu: { jp: "テツ", car: 11, color: "#1a1b20", type: "smash", hi: "きれいに走る気はねえ。ぶつけてこい！", lose: "いい当たりだったぜ。先へ行きな", win: "軽い軽い！ 足まわりから鍛え直してこい" },
    nagisa: { jp: "ナギサ", car: 22, color: "#1f86bd", type: "hunt", hi: "最後の直線まで、ずっと後ろにいるわ", lose: "振り切られるなんて…見事ね", win: "後ろががら空きだったわよ" },
    himuro: { jp: "ヒムロ", car: 23, color: "#f2f2ef", type: "run", hi: "ここまで来た者は久しぶりだ。全員で相手をしよう", lose: "…負けた。今日から君がチャンピオンだ", win: "氷の上では、焦った方が負ける" },
  };

  // ===== リーグ =====
  //   race=通常レース time=タイムアタック ko=撃破数勝負 duel=一騎打ち final=決勝
  G.LEAGUES = [
    { jp: "ビギナーカップ", c: "#5d7a41", mul: 1, skill: 0.775, car: 0.965, mood: 0.65, ev: [["race", "garden1"], ["race", "beach1"], ["time", "garden2"], ["duel", "garden2", "sakura"]] },
    { jp: "ナイトカップ", c: "#2c4964", mul: 1.5, skill: 0.85, car: 1.005, mood: 0.9, ev: [["race", "gym1"], ["ko", "beach2"], ["time", "gym2"], ["race", "garden2"], ["duel", "gym1", "tetsu"]] },
    { jp: "サンセットカップ", c: "#a4583c", mul: 2.1, skill: 0.92, car: 1.045, mood: 1.1, ev: [["race", "beach2"], ["race", "gym2"], ["ko", "gym1"], ["time", "snow1"], ["duel", "beach1", "nagisa"]] },
    { jp: "スノーグランプリ", c: "#50779c", mul: 2.8, skill: 0.965, car: 1.085, mood: 1.3, ev: [["race", "snow2"], ["ko", "snow1"], ["time", "snow2"], ["race", "gym1"], ["final", "snow1", "himuro"]] },
    // 4つのリーグを制覇したあとに開く。最後まで勝つと、金の車体色がもらえる
    { jp: "エクストラカップ", c: "#6a3f8c", extra: true, mul: 3.4, skill: 0.972, car: 1.1, mood: 1.35, ev: [["race", "room1"], ["ko", "site2"], ["time", "fest1"], ["race", "roof1_r"], ["race", "fest2"], ["time", "room2_r"], ["ko", "roof2"], ["race", "site1_r"], ["final", "fest2", "himuro"]] },
  ];
  G.GOLD = "#d8a21c";                               // エクストラカップのごほうび：金の車体色
  G.EVENT_JP = { race: "レース", time: "タイムアタック", ko: "撃破数勝負", duel: "一騎打ち", final: "決勝" };
  G.PRIZE = [1200, 800, 500, 200];                 // 金・銀・銅・メダルなし
  // 標準のマシンが1周にかかる秒数（タイムアタックの目標のもと）
  G.PAR = { garden1: 35.8, garden2: 35.5, gym1: 36.2, gym2: 36.0, beach1: 38.1, beach2: 35.0, snow1: 37.7, snow2: 36.4, fest1: 36.5, room2_r: 39.2 };
  G.TT = [[1.02, 1.08, 1.17], [0.98, 1.04, 1.11], [0.945, 0.99, 1.06], [0.915, 0.96, 1.03], [0.905, 0.95, 1.02]];     // リーグごとの 金・銀・銅
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
