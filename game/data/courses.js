// game/data/courses.js - コースの設計データ。長さの単位は u（マシンの全長が約1.3u）
//   pts      : 通り道 [x, z, 高さ, 幅]（なめらかな輪になる）。高さが3以上違えば立体交差にできる
//   surf / edge : 道の路面 / 道のはしの路面     runoff : 道のはしから柵までの幅     bank : カーブの土手の高さ
//   start    : スタート線の位置（最初の点からの道のり）。道がまっすぐな所に置く
//   crates   : 部品箱（アイテム）の列 { at, n, l0, l1 }        props : 壊せる小物 { at, n, gap, lat, zig, kind }
//   features : 仕掛け。at＝点の番号（小数で途中）。l0〜l1（-1〜1）を付けると、道の片側だけになる
//     table  … 台形ジャンプ（up/flat/down の長さ、h の高さ）   kicker … 踏み切り台（up, h）
//     mogul  … デコボコ（len, h, wave＝こぶの間隔, rows＝列の数）。列ごとに半分ずれた丸いこぶ。列の間は平ら
//     ver（コースの指定）… 起伏を変えたら上げる。前の記録と比べないため
//     bumps  … 波板（len, h, wave）      surf … 路面を変える（len, to）      pad … 加速パネル（len）
//     isle   … 分岐の島（len, w＝半幅, lat＝中心, short＝近道の側 -1左/1右）
//     tilt   … 傾いたカーブ（len, h＝外側の高さ）    gap … 川（up, span＝川幅, down, h）。river＝何番目に川と出会う所か
//     steep（コースの指定）… 坂の効きの強さ      river … 川の通り道 { w, pts }
//     bowl   … すり鉢カーブ（len, k）    wind … 横風（len, x, z）
(function (G) {
  G.COURSES3D = [{
    id: "garden1", start: 10, name: "ガーデン・オフロード", tip: "大ジャンプと泥の基本コース", venue: "garden", laps: 3, surf: "dirt", edge: "grass", runoff: 1.6, scale: 1.09,
    pts: [
      [-40, 42, 0, 10], [0, 44, 0, 10], [38, 42, 0, 9.5], [58, 29, 0.6, 9], [60, 7, 2, 9], [46, -7, 3, 8.6],
      [30, 3, 3, 8.6], [17, 18, 2, 8.6], [-1, 17, 1, 8.6], [-9, 1, 0.4, 9], [5, -15, 0, 9], [29, -24, 0, 9],
      [53, -34, 1, 9], [46, -54, 2, 9], [14, -53, 1.2, 9], [-18, -45, 0, 9], [-45, -52, 0.6, 9], [-65, -37, 2, 9],
      [-59, -14, 3, 8.6], [-40, -3, 2.2, 8.6], [-44, 14, 1.2, 8.6], [-64, 25, 0.4, 9], [-60, 40, 0, 9.5],
    ],
    crates: [{ at: 0.62, n: 4 }, { at: 6.6, n: 3 }, { at: 11.6, n: 4 }, { at: 16.6, n: 3 }],
    features: [
      { type: "table", at: 1.2, up: 5, flat: 5, down: 7, h: 1.7 },
      { type: "surf", at: 10.1, len: 20, to: "mud" },
      { type: "bumps", at: 13.45, len: 20, h: 0.13, wave: 2.4 },
      { type: "kicker", at: 15.0, up: 5, h: 1.35 },
      { type: "bumps", at: 19.3, len: 9, h: 0.16, wave: 3 },
    ],
  }, {
    id: "garden2", start: 25, name: "花だん大回り", tip: "3連ジャンプ、すり鉢カーブ、泥の近道", venue: "garden", laps: 3, surf: "dirt", edge: "grass", runoff: 1.6, scale: 1.48,
    pts: [
      [-46, 44, 0, 10], [0, 46, 0, 10], [42, 43, 0, 10], [70, 28, 1, 10], [74, 0, 2, 10], [54, -19, 2, 9.5], [30, -17, 1, 13],
      [2, -13, 0, 14.4], [-22, -22, 0, 12.5], [-36, -42, 0.6, 9], [-62, -46, 2, 9], [-79, -26, 3.2, 9], [-70, -3, 2.4, 9], [-54, 9, 1.2, 9], [-64, 28, 0.4, 9.4],
    ],
    crates: [{ at: 0.35, n: 4 }, { at: 5.2, n: 3 }, { at: 9.6, n: 4 }, { at: 12.3, n: 3 }],
    props: [{ at: 3.2, n: 6, gap: 3, lat: -0.82, kind: "can" }, { at: 10.1, n: 5, gap: 3, lat: 0.8, kind: "can" }],
    features: [
      { type: "table", at: 0.62, up: 4, flat: 2.5, down: 5, h: 1.25 }, { type: "table", at: 1.05, up: 4.4, flat: 3, down: 5.4, h: 1.5 }, { type: "table", at: 1.52, up: 4.8, flat: 4, down: 6.4, h: 1.75 },
      { type: "bowl", at: 3.0, len: 46, k: 1.7 },
      { type: "isle", at: 6.25, len: 40, w: 2.1, lat: 1, short: 1 },
      { type: "surf", at: 6.45, len: 28, to: "mud", l0: 0.42, l1: 1 },
      { type: "kicker", at: 8.55, up: 4.6, h: 1.25 },
      { type: "bumps", at: 11.6, len: 14, h: 0.14, wave: 2.4 },
    ],
  }, {
    id: "gym1", start: 51, name: "ナイトアリーナ", tip: "加速パネルと立体交差の高速コース", venue: "gym", laps: 3, surf: "carpet", edge: "wood", runoff: 1.4, scale: 1.36, bank: 0.35,
    pts: [
      [-40, 42, 0, 10], [6, 43, 0, 10], [46, 37, 0, 10], [60, 15, 0, 9.8], [41, -5, 0, 9.4], [9, -8, 0, 9.4], [-28, -8, 0, 9.4], [-57, -15, 0, 9], [-62, -39, 0, 9],
      [-37, -53, 0.5, 9], [-10, -42, 2.6, 8.6], [2, -15, 4.1, 8.6], [4, 10, 2.8, 8.6], [-14, 21, 0.8, 9.4], [-48, 15, 0, 9], [-66, 27, 0, 10],
    ],
    crates: [{ at: 1.55, n: 4 }, { at: 5.2, n: 3 }, { at: 8.6, n: 4 }, { at: 13.6, n: 3 }],
    props: [{ at: 7.3, n: 5, gap: 2.6, lat: -0.84, kind: "cup" }, { at: 14.3, n: 4, gap: 2.6, lat: 0.84, kind: "cup" }],
    features: [
      { type: "pad", at: 0.75, len: 3, l0: -0.32, l1: 0.32 }, { type: "pad", at: 5.75, len: 3, l0: 0.1, l1: 0.8 }, { type: "pad", at: 10.35, len: 3, l0: -0.4, l1: 0.4 },
      { type: "table", at: 6.25, up: 4.4, flat: 4, down: 6, h: 1.35 },
    ],
  }, {
    id: "gym2", start: 44, name: "平均台クロス", tip: "細い平均台か、安全な遠回りか", venue: "gym", laps: 3, surf: "carpet", edge: "wood", runoff: 1.4, scale: 1.2, bank: 0.35,
    pts: [
      [-58, 46, 0, 9.6], [-18, 47, 0, 9.6], [22, 45, 0, 9.6], [62, 45, 0, 9.4], [82, 28, 0, 9.4], [76, 2, 0, 12.6], [70, -24, 0, 14.2], [58, -48, 0, 11.4], [36, -56, 0, 9.4], [21, -38, 0, 9.4],
      [18, -8, 0, 9.4], [0, 11, 0, 9.6], [-18, -6, 0, 9.4], [-21, -36, 0, 9.4], [-38, -55, 0, 9.4], [-58, -42, 0, 9.4], [-64, -10, 0, 9.4], [-84, 12, 0, 9.4], [-81, 36, 0, 9.4],
    ],
    crates: [{ at: 0.5, n: 4 }, { at: 4.4, n: 3 }, { at: 9.4, n: 3 }, { at: 14.8, n: 4 }],
    props: [{ at: 10.8, n: 5, gap: 2.6, lat: 0.84, kind: "cup" }, { at: 15.6, n: 6, gap: 4, lat: 0.32, zig: 1, kind: "ball" }],
    features: [
      { type: "table", at: 1.3, up: 4.8, flat: 3, down: 6.5, h: 1.8 },
      { type: "isle", at: 5.0, len: 46, w: 1.7, lat: 1.2, short: 1 },
      { type: "table", at: 5.12, up: 6, flat: 28, down: 6, h: 0.95, l0: 0.46, l1: 0.86 },
      { type: "pad", at: 5.85, len: 3, l0: 0.42, l1: 0.9 },
      { type: "kicker", at: 9.75, up: 4.4, h: 1.15 }, { type: "table", at: 12.35, up: 4.2, flat: 3, down: 5.4, h: 1.3 }, { type: "pad", at: 16.1, len: 3, l0: -0.35, l1: 0.35 },
    ],
  }, {
    id: "beach1", start: 60, name: "サンセット駐車場", tip: "長い直線でスリップストリーム勝負", venue: "beach", lot: true, laps: 3, surf: "asphalt", edge: "sand", runoff: 1.8, bank: 0.25,
    pts: [
      [-58, 46, 0, 10.6], [0, 48, 0, 10.6], [58, 46, 0, 10.6], [84, 30, 0, 10], [80, 7, 0, 10], [54, -2, 0, 11.6], [20, 0, 0, 14.4], [-14, 0, 0, 13.6], [-38, -11, 0, 10], [-32, -31, 0, 10],
      [0, -36, 0, 10], [44, -34, 0, 10], [72, -46, 0, 10], [62, -68, 0, 10], [20, -72, 0, 10.4], [-40, -70, 0, 10.4], [-80, -62, 0, 10], [-92, -36, 0, 10], [-82, -6, 0, 10], [-85, 26, 0, 10],
    ],
    crates: [{ at: 1.7, n: 4 }, { at: 5.0, n: 4 }, { at: 11.3, n: 4 }, { at: 17.6, n: 4 }],
    props: [{ at: 2.3, n: 6, gap: 3, lat: -0.86, kind: "cone" }, { at: 14.35, n: 8, gap: 5, lat: 0.34, zig: 1, kind: "cone" }],
    features: [
      { type: "isle", at: 5.75, len: 44, w: 1.8, lat: 0.9, short: 1 }, { type: "pad", at: 6.4, len: 3, l0: 0.45, l1: 0.95 },
      { type: "surf", at: 9.4, len: 16, to: "sand", l0: 0.1, l1: 1 },
      { type: "table", at: 10.45, up: 5, flat: 6, down: 7.5, h: 1.6 }, { type: "kicker", at: 18.4, up: 5, h: 1.3 },
    ],
  }, {
    id: "beach2", ver: 3, start: 28, name: "防波堤ラン", sea: -42, tip: "砂丘のデコボコ、横風、桟橋の大ジャンプ", venue: "beach", laps: 3, surf: "asphalt", edge: "sand", runoff: 1.7, scale: 1.38, bank: 0.4,
    pts: [
      [-50, 40, 0.4, 10], [-8, 42, 0.4, 10], [30, 37, 0.8, 9.6], [60, 38, 1.8, 9.4], [82, 22, 2.6, 9.4], [78, -4, 2.4, 9.4], [54, -14, 1.2, 9.4], [26, -9, 0.4, 9.8], [2, -17, 0, 9.8],
      [-10, -40, 0, 9.4], [-38, -50, 0.4, 9.4], [-72, -46, 0.8, 9.4], [-88, -22, 1.8, 9.2], [-74, -2, 2, 9.2], [-65, 13, 1.2, 9.4], [-73, 29, 0.6, 9.6],
    ],
    crates: [{ at: 0.45, n: 4 }, { at: 3.2, n: 3 }, { at: 7.6, n: 4 }, { at: 11.6, n: 3 }],
    props: [{ at: 5.3, n: 5, gap: 3, lat: 0.84, kind: "can" }, { at: 13.1, n: 5, gap: 3, lat: -0.84, kind: "cone" }],
    features: [
      { type: "mogul", at: 0.95, len: 40, h: 0.65, wave: 11, rows: 3 }, { type: "surf", at: 0.9, len: 44, to: "sand" }, { type: "wind", at: 2.5, len: 46, x: 0, z: 9 },
      { type: "surf", at: 8.62, len: 31, to: "puddle", look: "wave", tide: 6, sea: 1 },
      { type: "surf", at: 6.4, len: 52, to: "sand" }, { type: "table", at: 7.55, up: 4.6, flat: 3, down: 6, h: 1.2 },
      { type: "surf", at: 9.6, len: 62, to: "wood" }, { type: "table", at: 10.1, up: 5.4, flat: 7, down: 8, h: 2.1 }, { type: "wind", at: 10.0, len: 34, x: 0, z: 8 },
      { type: "kicker", at: 12.95, up: 4.6, h: 1.1 },
    ],
  }, {
    id: "snow1", ver: 2, start: 23, name: "スノーフェスタ", arches: [0.75, 5.6, 13.6], tip: "すべる氷と、ポンポン跳べる雪のデコボコ", venue: "snow", laps: 3, surf: "snow", edge: "deep", runoff: 1.7, scale: 1.08,
    pts: [
      [-46, 43, 0, 10], [0, 43, 0, 10], [38, 45, 0, 10], [63, 31, 0.8, 9.6], [59, 8, 1.6, 9.4], [34, 0, 1.2, 9.4], [8, 8, 0.6, 9.4], [-15, 0, 0.2, 9.4], [-12, -20, 0, 9.6], [14, -29, 0, 9.8],
      [44, -29, 0.4, 9.8], [66, -45, 1.4, 9.6], [48, -65, 2.4, 9.4], [12, -61, 1.6, 9.4], [-20, -49, 0.6, 9.4], [-52, -56, 0.6, 9.4], [-75, -36, 1.8, 9.2], [-64, -11, 2.2, 9.2], [-46, 6, 1, 9.2], [-62, 26, 0.2, 9.6],
    ],
    crates: [{ at: 0.5, n: 4 }, { at: 5.4, n: 3 }, { at: 9.7, n: 4 }, { at: 15.4, n: 3 }],
    props: [{ at: 3.3, n: 4, gap: 4, lat: 0.8, kind: "snowman" }, { at: 11.1, n: 5, gap: 4.5, lat: -0.3, zig: 1, kind: "snowman" }, { at: 16.6, n: 4, gap: 4, lat: 0.8, kind: "snowman" }],
    features: [
      { type: "table", at: 1.25, up: 5, flat: 4, down: 7, h: 1.6 }, { type: "surf", at: 8.6, len: 48, to: "ice" }, { type: "bowl", at: 11.3, len: 40, k: 1.4 },
      { type: "mogul", at: 12.35, len: 38, h: 0.65, wave: 11, rows: 3 }, { type: "kicker", at: 14.2, up: 5, h: 1.3 }, { type: "surf", at: 17.6, len: 16, to: "ice", l0: -1, l1: 0.1 },
    ],
  }, {
    id: "snow2", start: 36, name: "こおった池", arches: [0.25, 5.3, 16.2], tip: "氷の近道と雪の道、立体交差", venue: "snow", laps: 3, surf: "snow", edge: "deep", runoff: 1.7, scale: 1.06,
    pts: [
      [-52, 42, 0, 10], [-8, 45, 0, 10], [40, 43, 0, 10], [71, 27, 0.4, 9.6], [73, -5, 0.4, 9.6], [50, -25, 0, 9.6], [18, -25, 0, 9.4], [-12, -21, 0, 9.4], [-44, -23, 0, 14.2], [-74, -30, 0, 12.6],
      [-88, -52, 0, 9.6], [-64, -70, 0.4, 9.4], [-32, -64, 1.6, 9.2], [-13, -45, 3.4, 9], [-8, -19, 4.3, 9], [-14, 7, 2.8, 9], [-36, 17, 0.9, 9.2], [-62, 14, 0, 9.4], [-76, 29, 0, 9.6],
    ],
    crates: [{ at: 0.5, n: 4 }, { at: 4.4, n: 3 }, { at: 10.7, n: 4 }, { at: 16.4, n: 3 }],
    props: [{ at: 3.4, n: 5, gap: 4, lat: -0.82, kind: "snowman" }, { at: 17.2, n: 4, gap: 3.4, lat: 0.82, kind: "snowman" }],
    features: [
      { type: "table", at: 1.2, up: 4.6, flat: 3.4, down: 6, h: 1.4 }, { type: "table", at: 1.62, up: 4.6, flat: 3.4, down: 6, h: 1.4 }, { type: "surf", at: 5.6, len: 26, to: "ice" },
      { type: "isle", at: 7.75, len: 48, w: 2.1, lat: -0.9, short: -1 }, { type: "surf", at: 7.95, len: 38, to: "ice", l0: -1, l1: -0.4 }, { type: "pad", at: 8.3, len: 3, l0: -0.95, l1: -0.5 },
      { type: "kicker", at: 11.35, up: 4.6, h: 1.15 },
    ],
  }, {
    id: "room1", ver: 2, start: 40, name: "ちゃの間サーキット", tip: "ちゃぶ台からの大ジャンプ", venue: "room", laps: 3, surf: "tatami", edge: "wood", runoff: 1.4, scale: 1.22, bank: 0.35,
    pts: [
      [-52, 44, 0, 10], [0, 45, 0, 10], [42, 43, 0, 10], [68, 29, 0, 9.6], [73, 4, 0, 9.4], [60, -18, 0.8, 9.2], [64, -42, 2, 9.2], [42, -58, 3, 9.6], [14, -52, 3, 9.6], [-1, -29, 2.8, 10], [-17, -7, 0.2, 10],
      [-42, -12, 0, 9.6], [-50, -38, 0, 9.4], [-74, -51, 0.6, 9.2], [-95, -34, 1.2, 9.2], [-88, -8, 0.6, 9.2], [-68, 8, 0, 9.4], [-74, 30, 0, 9.6],
    ],
    crates: [{ at: 0.7, n: 4 }, { at: 4.6, n: 3 }, { at: 8.4, n: 3 }, { at: 13.6, n: 3 }],
    props: [{ at: 2.6, n: 6, gap: 2.6, lat: -0.82, kind: "pencil" }, { at: 12.2, n: 7, gap: 2.4, lat: 0.3, zig: 1, kind: "marble" }, { at: 16.2, n: 5, gap: 2.6, lat: -0.82, kind: "block" }],
    features: [
      { type: "table", at: 1.25, up: 5, flat: 4, down: 6.4, h: 1.4 }, { type: "kicker", at: 9.05, up: 4.6, h: 1.1 }, { type: "bumps", at: 11.1, len: 18, h: 0.16, wave: 3.2 },
      { type: "surf", at: 12.3, len: 14, to: "puddle", look: "tea", l0: -1, l1: -0.1 },
      { type: "table", at: 13.5, up: 4.4, flat: 3, down: 5.6, h: 1.15 }, { type: "surf", at: 5.1, len: 40, to: "wood" }, { type: "pad", at: 15.7, len: 3, l0: -0.4, l1: 0.4 },
    ],
  }, {
    id: "room2", start: 26, name: "つくえの上グランプリ", tip: "定規の橋で立体交差、ノートの分かれ道", venue: "room", desk: true, laps: 3, surf: "carpet", edge: "wood", runoff: 1.4, scale: 1.06, bank: 0.35,
    pts: [
      [-56, 54, 0, 9.8], [-14, 55, 0, 9.8], [32, 51, 0, 9.8], [61, 36, 0.4, 9.6], [64, 10, 1.7, 9.4], [44, -4, 3.2, 9.2], [16, 0, 4.4, 9], [-13, 6, 4.4, 9], [-42, 6, 2.9, 9], [-70, -3, 1.3, 9.2], [-82, -26, 0.3, 9.4],
      [-66, -48, 0, 12.8], [-32, -57, 0, 14.2], [6, -56, 0, 12.4], [36, -46, 0, 9.6], [32, -26, 0, 9.4], [6, -24, 0, 9.4], [-12, -9, 0, 9.2], [-15, 16, 0, 9.2], [-38, 26, 0, 9.2], [-70, 21, 0, 9.4], [-97, 28, 0, 9.4], [-88, 48, 0, 9.4],
    ],
    crates: [{ at: 1.5, n: 4 }, { at: 9.4, n: 3 }, { at: 14.4, n: 3 }, { at: 19.4, n: 3 }],
    props: [{ at: 2.7, n: 5, gap: 2.8, lat: -0.82, kind: "pencil" }, { at: 15.4, n: 6, gap: 3.4, lat: 0.36, zig: 1, kind: "eraser" }, { at: 20.6, n: 4, gap: 2.6, lat: 0.82, kind: "marble" }],
    features: [
      { type: "table", at: 1.05, up: 4.6, flat: 3, down: 5.8, h: 1.3 }, { type: "surf", at: 5.6, len: 66, to: "wood" }, { type: "isle", at: 11.2, len: 46, w: 2, lat: 0.9, short: 1 }, { type: "pad", at: 11.9, len: 3, l0: 0.45, l1: 0.95 },
      { type: "kicker", at: 13.5, up: 4.4, h: 1.05 }, { type: "bumps", at: 19.6, len: 14, h: 0.13, wave: 2.6 },
    ],
  }, {
    id: "site1", ver: 3, start: 32, name: "ダンプ街道", tip: "3連ジャンプと鉄板の直線、ゴール前のデコボコ", venue: "site", rings: [6.25, 6.5, 6.75], laps: 3, surf: "dirt", edge: "sand", runoff: 1.6, scale: 0.92,
    pts: [
      [-50, 46, 0, 10], [0, 48, 0, 10], [46, 46, 0, 10], [78, 34, 1, 9.8], [88, 8, 2.2, 9.6], [70, -12, 2, 9.4], [42, -10, 0.8, 9.4], [20, -22, 0, 9.6], [24, -46, 0, 9.8], [52, -56, 0.4, 10], [80, -68, 1.2, 9.8], [66, -92, 1.4, 9.8], [26, -92, 0.6, 10],
      [-18, -86, 0, 10], [-58, -82, 0, 10], [-86, -62, 0.8, 9.6], [-76, -36, 1.8, 9.4], [-46, -28, 1.2, 9.4], [-36, -4, 0.2, 9.4], [-60, 10, 0, 9.4], [-88, 16, 0, 9.6], [-86, 38, 0, 9.6],
    ],
    crates: [{ at: 0.7, n: 4 }, { at: 5.5, n: 3 }, { at: 10.2, n: 4 }, { at: 16.3, n: 3 }],
    props: [{ at: 2.8, n: 5, gap: 3, lat: -0.82, kind: "cone" }, { at: 9.2, n: 5, gap: 4, lat: 0.32, zig: 1, kind: "helmet" }, { at: 18.5, n: 4, gap: 3, lat: 0.8, kind: "barrier" }],
    features: [
      { type: "table", at: 1.35, up: 5, flat: 3, down: 6.4, h: 1.5 }, { type: "mogul", at: 21.35, len: 37, h: 0.65, wave: 11, rows: 3 }, { type: "surf", at: 8.2, len: 26, to: "mud" },
      { type: "surf", at: 20.05, len: 14, to: "puddle", look: "mud", l0: -1, l1: -0.1 },
      { type: "surf", at: 11.7, len: 74, to: "steel" }, { type: "pad", at: 12.3, len: 3, l0: -0.35, l1: 0.35 },
      { type: "table", at: 13.55, up: 4.4, flat: 2.6, down: 5.6, h: 1.35 }, { type: "table", at: 13.95, up: 4.6, flat: 2.8, down: 5.8, h: 1.5 }, { type: "kicker", at: 17.1, up: 4.6, h: 1.15 },
    ],
  }, {
    id: "site2", start: 30, name: "足場クロス", tip: "足場の上を渡る立体交差と、細い板の近道", venue: "site", laps: 3, surf: "dirt", edge: "sand", runoff: 1.6, scale: 0.86,
    pts: [
      [-56, 50, 0, 10], [-6, 52, 0, 10], [38, 48, 0.6, 9.8], [62, 28, 2.4, 9.6], [52, 4, 4, 9.4], [28, -11, 4.7, 9.2], [3, -27, 4.5, 9.2], [-24, -38, 3, 9.2], [-52, -34, 1.2, 9.4], [-64, -12, 0.2, 9.4], [-46, 8, 0, 9.4], [-16, 7, 0, 9.4],
      [8, -4, 0, 9.4], [23, -30, 0, 9.4], [44, -48, 0, 9.8], [76, -48, 0.4, 10], [92, -70, 1, 9.8], [68, -90, 0.6, 10], [24, -88, 0, 13.4], [-20, -84, 0, 14.4], [-62, -80, 0, 12.4], [-92, -60, 0.4, 9.8], [-100, -26, 1.2, 9.6], [-90, 8, 0.6, 9.6], [-90, 36, 0, 9.6],
    ],
    crates: [{ at: 0.8, n: 4 }, { at: 8.4, n: 3 }, { at: 15.3, n: 4 }, { at: 22.3, n: 3 }],
    props: [{ at: 10.3, n: 5, gap: 3, lat: -0.8, kind: "cone" }, { at: 14.5, n: 5, gap: 4, lat: 0.3, zig: 1, kind: "barrier" }, { at: 21.3, n: 5, gap: 3, lat: 0.82, kind: "helmet" }],
    features: [
      { type: "surf", at: 3.6, len: 88, to: "wood" }, { type: "kicker", at: 7.35, up: 4.4, h: 0.95 }, { type: "bumps", at: 10.5, len: 16, h: 0.15, wave: 2.8 }, { type: "surf", at: 13.6, len: 24, to: "mud" }, { type: "table", at: 15.2, up: 4.6, flat: 3, down: 6, h: 1.3 },
      { type: "isle", at: 18.2, len: 52, w: 2.1, lat: -0.9, short: -1 }, { type: "surf", at: 18.45, len: 34, to: "steel", l0: -1, l1: -0.42 }, { type: "pad", at: 18.9, len: 3, l0: -0.95, l1: -0.48 }, { type: "table", at: 22.7, up: 5, flat: 4, down: 6.6, h: 1.5 },
    ],
  }, {
    id: "roof1", start: 61, name: "ネオンルーフ", tip: "ビルからビルへ飛び移る高速コース", venue: "roof", alleys: [[34, 300, -17, -3], [-300, -62, -27, -13]], laps: 3, surf: "concrete", edge: "steel", runoff: 1.4, scale: 1.18, bank: 0.4,
    pts: [
      [-54, 46, 0, 10], [-6, 47, 0, 10], [42, 45, 0, 10], [74, 32, 0.6, 9.8], [84, 6, 1.6, 9.8], [84, -26, 2.2, 9.8], [70, -52, 1.6, 9.8], [40, -60, 0.8, 9.8], [14, -44, 0, 9.6], [-2, -18, 0, 9.6], [-24, -8, 0, 9.6],
      [-44, -22, 0.4, 9.6], [-52, -48, 1, 9.6], [-78, -58, 1.2, 9.6], [-98, -36, 1.2, 9.6], [-98, -4, 0.6, 9.8], [-88, 28, 0, 10],
    ],
    crates: [{ at: 0.9, n: 4 }, { at: 6.4, n: 4 }, { at: 9.6, n: 3 }, { at: 15.2, n: 4 }],
    props: [{ at: 2.6, n: 5, gap: 3, lat: -0.82, kind: "cola" }, { at: 7.5, n: 5, gap: 3, lat: 0.82, kind: "carton" }, { at: 10.3, n: 4, gap: 3, lat: -0.8, kind: "cola" }],
    features: [
      { type: "pad", at: 1.4, len: 3, l0: -0.35, l1: 0.35 }, { type: "table", at: 4.25, up: 5.2, flat: 7, down: 8, h: 1.8 }, { type: "surf", at: 4.18, len: 27, to: "steel" }, { type: "surf", at: 14.18, len: 27, to: "steel" }, { type: "surf", at: 6.7, len: 26, to: "steel" },
      { type: "pad", at: 8.35, len: 3, l0: -0.4, l1: 0.4 }, { type: "kicker", at: 9.95, up: 4.4, h: 1 }, { type: "table", at: 14.4, up: 5, flat: 5, down: 7, h: 1.5 },
    ],
  }, {
    id: "roof2", ver: 2, start: 36, name: "給水塔ループ", tip: "給水塔を回るすり鉢カーブとビル風", venue: "roof", tower: [66, -49], alleys: [[30, 300, 11, 25], [-300, -72, 20, 32]], laps: 3, surf: "concrete", edge: "steel", runoff: 1.6, scale: 0.95, bank: 0.4,
    pts: [
      [-58, 50, 0, 10.9], [-10, 52, 0, 10.9], [34, 48, 0.6, 10.7], [58, 30, 2.2, 10.3], [50, 6, 3.9, 10.1], [26, -7, 4.7, 9.9], [-2, -13, 4.4, 9.9], [-32, -20, 2.8, 10.1], [-62, -26, 1, 10.3], [-82, -46, 0.2, 10.5], [-64, -70, 0, 10.5],
      [-30, -74, 0, 10.5], [6, -74, 0, 10.7], [40, -78, 0, 10.9], [78, -80, 0, 10.9], [101, -56, 0, 10.9], [92, -26, 0, 10.9], [62, -19, 0, 10.7], [32, -28, 0, 10.5], [16, -8, 0, 10.3], [6, 14, 0, 10.3], [-20, 24, 0, 10.3], [-54, 14, 0, 10.3], [-86, 14, 0, 10.5], [-90, 38, 0, 10.5],
    ],
    crates: [{ at: 0.9, n: 4 }, { at: 8.6, n: 3 }, { at: 13.2, n: 4 }, { at: 22.4, n: 3 }],
    props: [{ at: 2.3, n: 5, gap: 3, lat: -0.82, kind: "carton" }, { at: 11.2, n: 6, gap: 4, lat: 0.34, zig: 1, kind: "carton" }, { at: 21.3, n: 5, gap: 3, lat: 0.82, kind: "cola" }],
    features: [
      { type: "surf", at: 10.75, len: 15, to: "puddle" },
      { type: "surf", at: 3.1, len: 98, to: "steel" }, { type: "surf", at: 23.1, len: 19, to: "steel" }, { type: "wind", at: 4.6, len: 44, x: 0, z: 8 }, { type: "table", at: 12.15, up: 5, flat: 4, down: 6.6, h: 1.5 }, { type: "bowl", at: 14.3, len: 66, k: 1.5 },
      { type: "pad", at: 13.6, len: 3, l0: -0.4, l1: 0.4 }, { type: "kicker", at: 21.4, up: 4.6, h: 1.1 },
    ],
  }, {
    id: "fest1", ver: 2, start: 30, name: "ちょうちん参道", tip: "石段の連続ジャンプと鳥居の道", venue: "festival", torii: [0.55, 1.5, 6.4, 6.75, 7.1, 7.45, 14.6], laps: 3, surf: "stone", edge: "sand", runoff: 1.5, scale: 1.1, bank: 0.3,
    pts: [
      [-52, 48, 0, 10], [-4, 48, 0, 10], [40, 47, 0, 10], [68, 34, 0, 9.6], [70, 8, 0.4, 9.4], [50, -10, 1.4, 9.2], [38, -34, 2.6, 9.2], [42, -62, 3.6, 9.4], [20, -80, 3.8, 9.6], [-14, -80, 3.4, 9.8], [-46, -78, 1.6, 9.8],
      [-78, -66, 0, 9.6], [-84, -40, 0, 9.4], [-60, -24, 0, 9.2], [-32, -14, 0, 9.2], [-34, 10, 0, 9.2], [-64, 12, 0, 9.4], [-90, 18, 0, 9.6], [-84, 41, 0, 9.8],
    ],
    crates: [{ at: 0.8, n: 4 }, { at: 5.3, n: 3 }, { at: 9.1, n: 4 }, { at: 14.2, n: 3 }],
    props: [{ at: 2.5, n: 5, gap: 3, lat: -0.82, kind: "balloon" }, { at: 12.6, n: 6, gap: 3.4, lat: 0.34, zig: 1, kind: "ramune" }, { at: 16.2, n: 4, gap: 3, lat: 0.82, kind: "balloon" }],
    features: [
      { type: "table", at: 1.2, up: 5, flat: 3.4, down: 6.4, h: 1.4 }, { type: "bumps", at: 5.6, len: 16, h: 0.13, wave: 2.6 }, { type: "table", at: 8.65, up: 4.4, flat: 2.6, down: 5.6, h: 1.2 }, { type: "table", at: 9.2, up: 4.6, flat: 2.8, down: 6, h: 1.4 }, { type: "table", at: 9.8, up: 4.6, flat: 3, down: 6.4, h: 1.5 },
      { type: "surf", at: 4.55, len: 12, to: "puddle", l0: 0.4, l1: 1 }, { type: "surf", at: 7.55, len: 12, to: "puddle", l0: -1, l1: -0.4 }, { type: "surf", at: 12.55, len: 11, to: "puddle", l0: -1, l1: -0.4 }, { type: "surf", at: 17.8, len: 13, to: "puddle", l0: -1, l1: -0.1 },
      { type: "surf", at: 11.3, len: 40, to: "sand" }, { type: "pad", at: 15.7, len: 3, l0: -0.35, l1: 0.35 },
    ],
  }, {
    id: "fest2", start: 36, name: "花火の浜", tip: "赤い太鼓橋と砂浜、花火の下の大ジャンプ", venue: "festival", sea: -65, torii: [0.55, 13.6], laps: 3, surf: "stone", edge: "sand", runoff: 1.6, scale: 0.96, bank: 0.35,
    pts: [
      [-58, 50, 0, 10], [-10, 52, 0, 10], [36, 50, 0, 9.8], [66, 34, 0, 9.6], [70, 6, 0, 9.6], [48, -14, 0, 9.4], [16, -15, 0, 9.4], [-16, -14, 0, 9.4], [-48, -20, 0, 9.4], [-72, -40, 0, 9.6], [-58, -64, 0.4, 9.6], [-24, -72, 0.8, 9.6],
      [18, -74, 0.8, 9.6], [58, -74, 0.8, 9.6], [84, -56, 0.4, 9.6], [62, -38, 0.8, 9.4], [34, -38, 2, 9.2], [12, -26, 3.8, 9], [-4, -6, 4.6, 9], [-20, 14, 3.4, 9], [-46, 20, 0.8, 9.2], [-78, 12, 0, 9.4], [-96, 32, 0, 9.6],
    ],
    crates: [{ at: 0.9, n: 4 }, { at: 4.4, n: 3 }, { at: 11.6, n: 4 }, { at: 21.2, n: 3 }],
    props: [{ at: 2.4, n: 5, gap: 3, lat: -0.82, kind: "ramune" }, { at: 8.4, n: 5, gap: 3.4, lat: 0.3, zig: 1, kind: "balloon" }, { at: 15.2, n: 4, gap: 3, lat: 0.82, kind: "ramune" }],
    features: [
      { type: "table", at: 1.25, up: 5, flat: 4, down: 6.6, h: 1.5 }, { type: "surf", at: 3.4, len: 44, to: "sand" }, { type: "pad", at: 6.2, len: 3, l0: -0.4, l1: 0.4 }, { type: "surf", at: 10.6, len: 100, to: "wood" },
      { type: "table", at: 11.7, up: 5.4, flat: 7, down: 8, h: 2 }, { type: "kicker", at: 21.2, up: 4.6, h: 1.1 },
    ],
  }, {
    id: "hill1", ver: 2, start: 24, name: "峠ごえ", tip: "長い大登坂と、一気の大下り。山道のデコボコもある。重い車は登りで苦しく、下りで速い", venue: "mountain", steep: 2.1, signs: [[3.0, "登り坂", "アクセル全開", "#b8652c"], [6.6, "峠", "標高22", "#3a6b3a"], [10.4, "急な下り坂", "飛ばしすぎ注意", "#b83028"]], laps: 3, surf: "dirt", edge: "grass", runoff: 1.6, scale: 1.1, bank: 0.7,
    pts: [
      [-46, 67, 0, 10], [-6, 68, 0, 10], [38, 65, 0, 10], [68, 48, 0.6, 10.6], [76, 16, 6, 11.8], [74, -14, 16, 11.8], [62, -42, 21, 11], [36, -54, 22, 9.8], [12, -44, 22, 9.6], [-12, -50, 22, 9.8], [-42, -58, 21.4, 10],
      [-70, -46, 17, 10], [-80, -16, 7, 10], [-72, 12, 0.6, 10], [-48, 18, 0, 9.6], [-28, 2, 0.6, 9.4], [-8, -8, 1.6, 9.4], [18, -8, 2, 9.4], [36, 8, 1, 9.4], [24, 28, 0.2, 9.4], [-8, 32, 0, 9.4], [-42, 35, 0, 9.4], [-70, 38, 0, 9.6], [-74, 58, 0, 9.8],
    ],
    crates: [{ at: 1.2, n: 4 }, { at: 7.4, n: 3 }, { at: 13.6, n: 4 }, { at: 19.7, n: 3 }],
    props: [{ at: 8.6, n: 5, gap: 3, lat: -0.82, kind: "can" }, { at: 16.6, n: 5, gap: 3, lat: 0.8, kind: "can" }],
    features: [{ type: "kicker", at: 9.7, up: 4.6, h: 1.0 }, { type: "mogul", at: 14.55, len: 44, h: 0.65, wave: 11, rows: 3 }, { type: "pad", at: 3.1, len: 3, l0: -0.4, l1: 0.4 }],
  }, {
    id: "river1", ver: 2, start: 20, name: "渓流ジャンプ", tip: "川を4回飛び越える。スピードが足りないとドボン", venue: "mountain", river: { w: 8, pts: [[6, -140], [-6, -90], [4, -52], [-4, -18], [5, 16], [-3, 50], [6, 90], [-4, 140]] }, laps: 3, surf: "dirt", edge: "grass", runoff: 1.6, scale: 1, bank: 0.7,
    pts: [
      [-66, 50, 0, 10], [-30, 51, 0, 10], [2, 51, 0, 10], [34, 50, 0, 10], [60, 45, 0, 9.6], [64, 26, 0.4, 9.4], [44, 17, 0.6, 9.4], [22, 16, 0.4, 9.4], [-14, 15, 0, 9.4], [-42, 13, 0.6, 9.4], [-56, 0, 1, 9.4], [-44, -15, 0.8, 9.4],
      [-20, -18, 0.3, 9.4], [16, -19, 0, 9.4], [46, -21, 0.6, 9.4], [62, -36, 1, 9.4], [48, -52, 0.8, 9.6], [22, -54, 0.4, 9.8], [-18, -55, 0, 9.8], [-52, -56, 0.6, 9.8], [-82, -46, 1, 9.8], [-90, -14, 0.8, 9.8], [-90, 22, 0.4, 9.8], [-86, 43, 0, 9.8],
    ],
    crates: [{ at: 0.9, n: 4 }, { at: 9, n: 3 }, { at: 14, n: 3 }, { at: 21.4, n: 4 }],
    props: [{ at: 20.8, n: 5, gap: 3, lat: 0.8, kind: "can" }],
    features: [{ type: "gap", river: 1, up: 6.5, span: 9, down: 6.5, h: 1.6 }, { type: "gap", river: 2, up: 6, span: 8, down: 6, h: 1.6 }, { type: "gap", river: 3, up: 6, span: 8, down: 6, h: 1.6 }, { type: "gap", river: 4, up: 7, span: 11, down: 7, h: 1.9 }, { type: "surf", at: 14.35, len: 12, to: "puddle" }, { type: "pad", at: 17.05, len: 3, l0: -0.6, l1: 0.6 }, { type: "bumps", at: 21.9, len: 14, h: 0.13, wave: 2.5 }],
  }, {
    id: "oval1", start: 60, name: "サンダーオーバル", tip: "大きく傾いたカーブを全開で。外側の高い所は遠回りだが、電池がたまり、加速パネルもある", venue: "stadium", laps: 3, fast: 1, surf: "asphalt", edge: "asphalt", runoff: 1.1, scale: 1.18, bank: 0,
    pts: [
      [-84, 52, 0, 14.5], [-40, 54, 0, 14.5], [0, 54, 0, 14.5], [40, 54, 0, 14.5], [82, 52, 0, 14.5], [107, 35, 0, 14.5], [105, 8, 0, 14.5], [80, -8, 0, 14.5], [46, -20, 0, 14.5], [22, -40, 0, 14.5], [0, -48, 0, 14.5], [-22, -40, 0, 14.5], [-46, -20, 0, 14.5], [-80, -8, 0, 14.5], [-105, 8, 0, 14.5], [-107, 35, 0, 14.5],
    ],
    crates: [{ at: 2.6, n: 5 }, { at: 7.6, n: 4 }, { at: 12.4, n: 4 }],
    features: [{ type: "tilt", at: 3.75, len: 116, h: 6 }, { type: "tilt", at: 8.6, len: 84, h: 5 }, { type: "tilt", at: 13.1, len: 116, h: 6 }, { type: "pad", at: 5.2, len: 4, l0: 0.42, l1: 0.94, t: 1.8 }, { type: "pad", at: 9.8, len: 4, l0: 0.42, l1: 0.94, t: 1.8 }, { type: "pad", at: 14.6, len: 4, l0: 0.42, l1: 0.94, t: 1.8 }],
  }, {
    id: "oval2", start: 14, name: "エイトバンク", tip: "傾いた輪が2つ、立体交差でつながる8の字。高い所で電池がたまる", venue: "stadium", laps: 3, fast: 1, surf: "asphalt", edge: "asphalt", runoff: 1.1, scale: 1.3, bank: 0,
    pts: [
      [-20, 13, 0, 12], [0, 0, 0, 12], [20, -13, 0, 12], [44, -28, 0, 12.4], [70, -30, 0, 12.6], [88, -12, 0, 12.6], [88, 12, 0.4, 12.6], [70, 30, 1.6, 12.6], [44, 28, 3.4, 12.4], [20, 13, 5, 12], [0, 0, 5.4, 12], [-20, -13, 5, 12], [-44, -28, 3.4, 12.4], [-70, -30, 1.6, 12.6], [-88, -12, 0.4, 12.6], [-88, 12, 0, 12.6], [-70, 30, 0, 12.6], [-44, 28, 0, 12.4],
    ],
    crates: [{ at: 2, n: 4 }, { at: 8.4, n: 4 }, { at: 11.6, n: 4 }],
    features: [{ type: "tilt", at: 2.7, len: 150, h: 5.4 }, { type: "tilt", at: 11.7, len: 150, h: 5.4 }, { type: "pad", at: 5, len: 4, l0: -0.94, l1: -0.42, t: 1.8 }, { type: "pad", at: 14, len: 4, l0: 0.42, l1: 0.94, t: 1.8 }],
  }];
  // ストーリーで見つける、ひみつのコース（クイックレースなどの一覧には出ない）
  G.HIDDEN3D = [{
    id: "base1", start: 16, name: "ひみつ基地サーキット", tip: "拾った板をならべた橋で、基地の横をかけぬける。橋の下もくぐる", venue: "base", laps: 3, surf: "dirt", edge: "grass", runoff: 1.5, scale: 1.3, bank: 0.5,
    pts: [
      [-46, 46, 0, 10], [-6, 47, 0, 10], [36, 44, 0, 10], [62, 28, 0, 9.6], [60, 4, 0.8, 9.4], [36, -9, 2.6, 9.4], [6, -12, 4.6, 9.4], [-24, -12, 5, 9.4], [-48, -18, 4.4, 9.4], [-60, -36, 2.4, 9.4], [-42, -53, 0.8, 9.4], [-14, -52, 0, 9.4],
      [2, -36, 0, 9.4], [4, -12, 0, 9.4], [0, 8, 0, 9.4], [-18, 21, 0, 9.4], [-44, 15, 0, 9.4], [-68, 14, 0, 9.4], [-74, 34, 0, 9.6],
    ],
    crates: [{ at: 0.7, n: 4 }, { at: 6.2, n: 3 }, { at: 11.2, n: 3 }, { at: 16.4, n: 4 }], props: [{ at: 3.4, n: 5, gap: 3, lat: -0.82, kind: "can" }, { at: 15.6, n: 5, gap: 3, lat: 0.8, kind: "can" }],
    features: [{ type: "table", at: 1.3, up: 5, flat: 4, down: 6.6, h: 1.6 }, { type: "surf", at: 4.6, len: 124, to: "wood" }, { type: "pad", at: 5.3, len: 3, l0: -0.4, l1: 0.4 }, { type: "bumps", at: 14.1, len: 14, h: 0.13, wave: 2.4 }, { type: "kicker", at: 16.15, up: 4.6, h: 1.1 }],
  }, {
    // 港町（隣町）のコース。sea＝岸壁の線
    id: "pier1", start: 20, name: "コンテナめいろ", tip: "直角カーブが12。鉄板の直線で飛ばし、早めのブレーキで曲がる", venue: "pier", sea: -58, laps: 3, surf: "concrete", edge: "concrete", runoff: 1.5, scale: 1.25, bank: 0,
    pts: [
      [-34, 44, 0, 10], [0, 44, 0, 10], [27, 44, 0, 10], [53.5, 44, 0, 9.8], [62, 35.5, 0, 9.6], [62, 22.5, 0, 9.6], [53.5, 14, 0, 9.6], [28.5, 14, 0, 9.6], [20, 5.5, 0, 9.6], [20, -5.5, 0, 9.6], [28.5, -14, 0, 9.6], [53.5, -14, 0, 9.6],
      [62, -22.5, 0, 9.6], [62, -35.5, 0, 9.6], [53.5, -44, 0, 9.8], [24, -44, 0, 10], [-5.5, -44, 0, 9.8], [-14, -35.5, 0, 9.6], [-14, -17, 0, 9.6], [-14, 1.5, 0, 9.6], [-22.5, 10, 0, 9.6], [-29.5, 10, 0, 9.6], [-38, 1.5, 0, 9.6], [-38, -17, 0, 9.6],
      [-38, -35.5, 0, 9.6], [-46.5, -44, 0, 9.6], [-53.5, -44, 0, 9.6], [-62, -35.5, 0, 9.6], [-62, -12, 0, 9.8], [-62, 12, 0, 9.8], [-62, 35.5, 0, 9.8], [-53.5, 44, 0, 10],
    ],
    crates: [{ at: 1.7, n: 4 }, { at: 7.4, n: 3 }, { at: 14.5, n: 4 }, { at: 22.6, n: 3 }, { at: 28.4, n: 4 }], props: [{ at: 11.4, n: 5, gap: 3, lat: -0.82, kind: "can" }, { at: 23.2, n: 5, gap: 3, lat: 0.8, kind: "carton" }],
    features: [{ type: "surf", at: 1.5, len: 52, to: "steel" }, { type: "surf", at: 14.3, len: 48, to: "steel" }, { type: "surf", at: 27.4, len: 58, to: "steel" }, { type: "table", at: 15.1, up: 5, flat: 5, down: 7, h: 1.5 }, { type: "pad", at: 27.6, len: 3, l0: -0.4, l1: 0.4 }, { type: "bumps", at: 18.1, len: 14, h: 0.12, wave: 2.4 }, { type: "kicker", at: 28.7, up: 4.6, h: 1.0 }],
  }, {
    id: "pier2", start: 20, name: "クレーンまたぎ", tip: "コンテナを積んだ橋で、下の道をまたぐ。岸壁の長い直線は、横風に注意", venue: "pier", sea: -65, laps: 3, surf: "concrete", edge: "concrete", runoff: 1.5, scale: 1.06, bank: 0,
    pts: [
      [-42, 46, 0, 10], [-10, 46, 0, 10], [21.5, 46, 0.8, 9.8], [30, 37.5, 1.8, 9.6], [30, 26, 3.4, 9.6], [30, 13, 4.6, 9.6], [30, -3.5, 5, 9.6], [21.5, -12, 5, 9.6], [5, -12, 5, 9.6], [-11.5, -12, 4.8, 9.6], [-20, -20.5, 4, 9.6], [-20, -30, 2.2, 9.6], [-20, -39.5, 0.6, 9.6],
      [-11.5, -48, 0, 9.8], [14, -48, 0, 10], [39, -48, 0, 10], [63.5, -48, 0, 9.8], [72, -39.5, 0, 9.6], [72, -16, 0, 9.6], [72, 7.5, 0, 9.6], [63.5, 16, 0, 9.6], [30, 16, 0, 9.6], [-4, 16, 0, 9.6], [-37.5, 16, 0, 9.6], [-46, 7.5, 0, 9.6], [-46, -16, 0, 9.6],
      [-46, -39.5, 0, 9.6], [-54.5, -48, 0, 9.6], [-61.5, -48, 0, 9.6], [-70, -39.5, 0, 9.6], [-70, -14, 0, 9.8], [-70, 12, 0, 9.8], [-70, 37.5, 0, 9.8], [-61.5, 46, 0, 10],
    ],
    crates: [{ at: 0.9, n: 4 }, { at: 8.1, n: 3 }, { at: 14.1, n: 4 }, { at: 22.2, n: 3 }, { at: 30.4, n: 4 }], props: [{ at: 18.2, n: 5, gap: 3, lat: 0.82, kind: "can" }, { at: 25.2, n: 5, gap: 3, lat: -0.8, kind: "carton" }],
    features: [{ type: "surf", at: 3.4, len: 96, to: "steel" }, { type: "surf", at: 13.6, len: 48, to: "steel" }, { type: "wind", at: 13.6, len: 48, x: 0, z: 7 }, { type: "pad", at: 13.7, len: 3, l0: -0.4, l1: 0.4 }, { type: "table", at: 22.2, up: 5, flat: 5, down: 7, h: 1.6 }, { type: "bumps", at: 25.3, len: 14, h: 0.12, wave: 2.4 }, { type: "kicker", at: 30.7, up: 4.6, h: 1.0 }],
  }];
  // 左右（x）か上下（z）に反転したコース。走る向きと曲がる向きが変わるので、左右の指定も入れ替える
  G.mirrorCourse = function (d, axis) {
    const f = (o) => { const q = Object.assign({}, o); if (o.l0 != null) { q.l0 = -o.l1; q.l1 = -o.l0; } if (o.lat != null) q.lat = -o.lat; if (o.short) q.short = -o.short; if (o.sea) q.sea = -o.sea; if (axis === "x" && o.x) q.x = -o.x; if (axis === "z" && o.z) q.z = -o.z; return q; };
    return Object.assign({}, d, { pts: d.pts.map(p => axis === "x" ? [-p[0], p[1], p[2], p[3]] : [p[0], -p[1], p[2], p[3]]), crates: (d.crates || []).map(f), props: (d.props || []).map(f), features: (d.features || []).map(f) });
  };
  G.COURSES3D = G.COURSES3D.map(d => d.id === "snow1" ? G.mirrorCourse(d, "x") : d.id === "beach1" ? G.mirrorCourse(d, "z") : d);
  // 逆走：道を逆にたどるコース。左右の指定を入れ替え、台形ジャンプの上りと下りも入れ替える（場所の計算は track.js）
  const revs = {}; G.reverseCourse = function (d) {
    if (revs[d.id]) return revs[d.id]; const f = (o) => { const q = Object.assign({}, o); if (o.l0 != null) { q.l0 = -o.l1; q.l1 = -o.l0; } if (o.lat != null) q.lat = -o.lat; if (o.short) q.short = -o.short; if (o.sea) q.sea = -o.sea; if (o.type === "table") { q.up = o.down; q.down = o.up; } if (o.gap) q.gap = -o.gap; return q; };
    return revs[d.id] = Object.assign({}, d, { id: d.id + "_r", base: d.id, rev: true, name: d.name + "（逆走）", pts: d.pts.slice().reverse(), crates: (d.crates || []).map(f), props: (d.props || []).map(f), features: (d.features || []).map(f) });
  };
  // ===== 天気と時間 =====
  //   コースの名前のうしろに ~rain ~fog ~day ~dusk ~night を付けて指定する（例 beach2_r~rain~night）。指定がなければ、その会場のいつもの天気と時間
  //   雨は路面がすべり、水たまりができる（雪の広場では吹雪）。霧と時間は見え方だけ。室内では天気は変わらない
  // 記録をしまう名前：起伏を変えたコースは、前の記録と分ける
  G.recId = (d) => d.ver || d.wx === "rain" ? d.id + "#" + (d.ver || 1) + (d.wx === "rain" ? "w" : "") : d.id;
  G.WX_JP = { rain: "雨", fog: "霧", snow: "ふぶき" }; G.TM_JP = { day: "昼", dusk: "夕方", night: "夜" };
  G.VENUE_TIME = { base: "day", pier: "day", garden: "day", gym: "night", beach: "dusk", snow: "day", room: "day", site: "dusk", roof: "night", festival: "night", mountain: "day", stadium: "dusk" }; G.INDOOR = { gym: 1, room: 1 };
  const skies = {}; G.withSky = function (d, wx, tm) {
    if (G.INDOOR[d.venue] || !G.WX_JP[wx]) wx = ""; if (tm === G.VENUE_TIME[d.venue] || !G.TM_JP[tm]) tm = ""; if (!wx && !tm) return d; if (d.venue === "snow" && wx === "rain") wx = "snow";
    const full = d.id + (wx ? "~" + wx : "") + (tm ? "~" + tm : ""); if (skies[full]) return skies[full]; const o = Object.assign({}, d, { full, base: d.base || d.id, wx, tm, name: d.name + "（" + [G.WX_JP[wx], G.TM_JP[tm]].filter(Boolean).join("・") + "）" });
    if (wx === "rain" || wx === "snow") o.id = d.id + "~" + wx;      // 路面が変わるので、記録は別に残す
    if (wx === "rain") {      // 水たまり：ジャンプ・分岐・加速パネル・スタートの近くをさける。まっすぐな所の2つは道いっぱい、カーブでは内側に多い
      let sd = 17; for (const c of d.base || d.id) sd = (sd * 31 + c.charCodeAt(0)) % 9973; let full = 0; const r = () => (sd = (sd * 16807 + 11) % 2147483647) / 2147483647, n = d.pts.length, no = (d.features || []).filter(f => /table|kicker|isle|pad|bumps|gap|tilt/.test(f.type) || f.type === "surf" && f.to !== "dirt" && f.to !== "steel" && f.to !== "stone"), add = [];
      for (let k = 0; k < 80 && add.length < 7; k++) { const at = 1.6 + r() * (n - 3); if (no.some(f => at > f.at - 0.45 && at < f.at + 0.9) || add.some(f => Math.abs(f.at - at) < 1.1)) continue; const P = (i) => d.pts[(i + n * 2) % n], j = Math.round(at), a = P(j - 1), b = P(j), e = P(j + 1), turn = Math.atan2((b[0] - a[0]) * (e[1] - b[1]) - (b[1] - a[1]) * (e[0] - b[0]), (b[0] - a[0]) * (e[0] - b[0]) + (b[1] - a[1]) * (e[1] - b[1])), wide = Math.abs(turn) < 0.3 && full < 2; if (wide) { full++; add.push({ type: "surf", at, len: 9 + r() * 4, to: "puddle", rain: 1 }); continue; }
        const w = 0.55 + r() * 0.35, l = (Math.abs(turn) > 0.3 && r() < 0.75 ? turn < 0 : r() < 0.5) ? -0.95 : 0.95 - w; add.push({ type: "surf", at, len: 6 + r() * 6, to: "puddle", rain: 1, l0: l, l1: l + w }); }
      o.features = (d.features || []).concat(add);
    }
    return skies[full] = o;
  };
  // 操縦台カメラの場所 [x, 高さ, z]。コースの9割以上が、木や建物に隠れずに見える所を選んである（コースや飾りを変えたら選び直す）
  G.STAND = { garden1: [20, 32, 64], garden2: [-3, 54, 72], gym1: [-26, 32, 90], gym2: [-2, 42, 73], beach1: [-3, 32, 88], beach2: [-3, 32, 74], snow1: [5, 32, 65], snow2: [15, 42, 64], room1: [-13, 32, 72], room2: [5, 32, 75], site1: [-23, 42, 74], site2: [-3, 32, 75], roof1: [-9, 42, 72], roof2: [4, 42, 66], fest1: [-33, 42, 69], fest2: [-6, 44, 64], hill1: [-2, 42, 91], river1: [9, 32, 67], oval1: [0, 32, 94], oval2: [22, 42, 57], pier1: [-52, 70, 74], pier2: [-50, 70, 67] };
  G.courseOf = (id, rev) => { const [a, ...m] = String(id).split("~"), b = a.replace(/_r$/, ""), d = G.COURSES3D.find(c => c.id === b) || G.HIDDEN3D.find(c => c.id === b) || G.COURSES3D[0], e = rev || b !== a ? G.reverseCourse(d) : d; return m.length ? G.withSky(e, m.includes("snow") ? "rain" : m.find(x => G.WX_JP[x]), m.find(x => G.TM_JP[x])) : e; };
  // ぬれた路面・吹雪の路面：いつもの路面に掛ける [最高速, 加速, 曲がる力]。砂はしまって走りやすくなる
  const WET = { dirt: [0.96, 0.93, 0.87], mud: [0.95, 0.94, 0.92], grass: [0.96, 0.92, 0.86], sand: [1.05, 1.06, 1.08], asphalt: [0.99, 0.94, 0.86], concrete: [0.99, 0.94, 0.86], stone: [0.985, 0.92, 0.82], steel: [0.985, 0.88, 0.76], wood: [0.985, 0.9, 0.78] }, BLIZ = { snow: [0.965, 0.94, 0.94], deep: [0.95, 0.93, 0.95], ice: [1, 1.05, 1.1] };
  G.weatherSurf = function (name, wx) { const s = G.SURFACES[name] || G.SURFACES.dirt, k = wx === "rain" ? WET[name] : wx === "snow" ? BLIZ[name] : null; if (!k) return s; return Object.assign({}, s, { v: s.v * k[0], a: s.a * k[1], g: s.g * k[2] }, wx === "rain" ? { dust: name === "dirt" ? "#a08c74" : "#c4d2dc", smoke: 0.5, dirty: 0.4 } : { smoke: s.smoke * 1.3 }); };
  // 路面：v=最高速 a=加速 g=曲がる力 drag=こぐのをやめたときの減速 dust=けむりの色 smoke=けむりの量 dirty=すべったときのけむりの量
  G.SURFACES = {
    dirt: { jp: "土", v: 1, a: 1, g: 1, drag: 1, dust: "#e9d9bd", smoke: 1 },
    mud: { jp: "泥", v: 0.8, a: 0.78, g: 0.74, drag: 2, dust: "#6e5236", smoke: 0.4, dirty: 0.4 },
    grass: { jp: "芝", v: 0.72, a: 0.7, g: 0.78, drag: 2.4, dust: "#c3cf98", smoke: 0.6 },
    asphalt: { jp: "舗装", v: 1.05, a: 1.06, g: 1.12, drag: 0.9, dust: "#e4e2de", smoke: 0.3, dirty: 1 },
    sand: { jp: "砂", v: 0.76, a: 0.74, g: 0.76, drag: 2.3, dust: "#f0dcae", smoke: 1.3 },
    wood: { jp: "板", v: 1, a: 1, g: 0.95, drag: 0.9, dust: "#d8c8ae", smoke: 0.25, dirty: 0.45 },
    carpet: { jp: "カーペット", v: 1.03, a: 1.08, g: 1.18, drag: 1.1, dust: "#cfd3dd", smoke: 0.16, dirty: 0.3 },
    snow: { jp: "雪", v: 0.95, a: 0.88, g: 0.84, drag: 1.4, dust: "#f4f8fd", smoke: 1.15 },
    deep: { jp: "深い雪", v: 0.7, a: 0.66, g: 0.72, drag: 2.6, dust: "#f4f8fd", smoke: 1.3 },
    puddle: { jp: "水たまり", v: 0.72, a: 0.62, g: 0.86, drag: 2.8, dust: "#d4e4ee", smoke: 0.9, dirty: 0.8 },
    tatami: { jp: "畳", v: 1.02, a: 1.04, g: 1.1, drag: 1, dust: "#d9d8a6", smoke: 0.16, dirty: 0.35 },
    concrete: { jp: "コンクリート", v: 1.05, a: 1.06, g: 1.14, drag: 0.9, dust: "#d6d6dc", smoke: 0.3, dirty: 1 },
    stone: { jp: "石畳", v: 1, a: 1, g: 1.02, drag: 1.05, dust: "#cfc7ba", smoke: 0.35, dirty: 0.5 },
    steel: { jp: "鉄板", v: 1.07, a: 1, g: 0.9, drag: 0.8, dust: "#c6cbd4", smoke: 0.2, dirty: 0.8 },
    ice: { jp: "氷", v: 1.03, a: 0.72, g: 0.5, drag: 0.5, dust: "#e2f3ff", smoke: 0.4, dirty: 0.3 },
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
