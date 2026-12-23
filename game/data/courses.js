// game/data/courses.js - コースの設計データ。長さの単位は u（マシンの全長が約1.3u）
//   pts      : 通り道 [x, z, 高さ, 幅]（なめらかな輪になる）。高さが3以上違えば立体交差にできる
//   surf / edge : 道の路面 / 道のはしの路面     runoff : 道のはしから柵までの幅     bank : カーブの土手の高さ
//   start    : スタート線の位置（最初の点からの道のり）。道がまっすぐな所に置く
//   crates   : 部品箱（アイテム）の列 { at, n, l0, l1 }        props : 壊せる小物 { at, n, gap, lat, zig, kind }
//   features : 仕掛け。at＝点の番号（小数で途中）。l0〜l1（-1〜1）を付けると、道の片側だけになる
//     table  … 台形ジャンプ（up/flat/down の長さ、h の高さ）   kicker … 踏み切り台（up, h）
//     bumps  … 波板（len, h, wave）      surf … 路面を変える（len, to）      pad … 加速パネル（len）
//     isle   … 分岐の島（len, w＝半幅, lat＝中心, short＝近道の側 -1左/1右）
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
    id: "beach2", start: 28, name: "防波堤ラン", sea: -42, tip: "砂浜、横風、桟橋の大ジャンプ", venue: "beach", laps: 3, surf: "asphalt", edge: "sand", runoff: 1.7, scale: 1.38, bank: 0.4,
    pts: [
      [-50, 40, 0.4, 10], [-8, 42, 0.4, 10], [30, 37, 0.8, 9.6], [60, 38, 1.8, 9.4], [82, 22, 2.6, 9.4], [78, -4, 2.4, 9.4], [54, -14, 1.2, 9.4], [26, -9, 0.4, 9.8], [2, -17, 0, 9.8],
      [-10, -40, 0, 9.4], [-38, -50, 0.4, 9.4], [-72, -46, 0.8, 9.4], [-88, -22, 1.8, 9.2], [-74, -2, 2, 9.2], [-65, 13, 1.2, 9.4], [-73, 29, 0.6, 9.6],
    ],
    crates: [{ at: 0.45, n: 4 }, { at: 3.2, n: 3 }, { at: 7.6, n: 4 }, { at: 11.6, n: 3 }],
    props: [{ at: 5.3, n: 5, gap: 3, lat: 0.84, kind: "can" }, { at: 13.1, n: 5, gap: 3, lat: -0.84, kind: "cone" }],
    features: [
      { type: "bumps", at: 1.3, len: 12, h: 0.12, wave: 2.4 }, { type: "wind", at: 2.5, len: 46, x: 0, z: 9 },
      { type: "surf", at: 6.4, len: 52, to: "sand" }, { type: "table", at: 7.55, up: 4.6, flat: 3, down: 6, h: 1.2 },
      { type: "surf", at: 9.6, len: 62, to: "wood" }, { type: "table", at: 10.1, up: 5.4, flat: 7, down: 8, h: 2.1 }, { type: "wind", at: 10.0, len: 34, x: 0, z: 8 },
      { type: "kicker", at: 12.95, up: 4.6, h: 1.1 },
    ],
  }, {
    id: "snow1", start: 23, name: "スノーフェスタ", arches: [0.75, 5.6, 13.6], tip: "すべる氷の上でせり合い", venue: "snow", laps: 3, surf: "snow", edge: "deep", runoff: 1.7, scale: 1.08,
    pts: [
      [-46, 43, 0, 10], [0, 43, 0, 10], [38, 45, 0, 10], [63, 31, 0.8, 9.6], [59, 8, 1.6, 9.4], [34, 0, 1.2, 9.4], [8, 8, 0.6, 9.4], [-15, 0, 0.2, 9.4], [-12, -20, 0, 9.6], [14, -29, 0, 9.8],
      [44, -29, 0.4, 9.8], [66, -45, 1.4, 9.6], [48, -65, 2.4, 9.4], [12, -61, 1.6, 9.4], [-20, -49, 0.6, 9.4], [-52, -56, 0.6, 9.4], [-75, -36, 1.8, 9.2], [-64, -11, 2.2, 9.2], [-46, 6, 1, 9.2], [-62, 26, 0.2, 9.6],
    ],
    crates: [{ at: 0.5, n: 4 }, { at: 5.4, n: 3 }, { at: 9.7, n: 4 }, { at: 15.4, n: 3 }],
    props: [{ at: 3.3, n: 4, gap: 4, lat: 0.8, kind: "snowman" }, { at: 11.1, n: 5, gap: 4.5, lat: -0.3, zig: 1, kind: "snowman" }, { at: 16.6, n: 4, gap: 4, lat: 0.8, kind: "snowman" }],
    features: [
      { type: "table", at: 1.25, up: 5, flat: 4, down: 7, h: 1.6 }, { type: "surf", at: 8.6, len: 48, to: "ice" }, { type: "bowl", at: 11.3, len: 40, k: 1.4 },
      { type: "bumps", at: 13.3, len: 16, h: 0.15, wave: 3 }, { type: "kicker", at: 14.2, up: 5, h: 1.3 }, { type: "surf", at: 17.6, len: 16, to: "ice", l0: -1, l1: 0.1 },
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
  }];
  // 左右（x）か上下（z）に反転したコース。走る向きと曲がる向きが変わるので、左右の指定も入れ替える
  G.mirrorCourse = function (d, axis) {
    const f = (o) => { const q = Object.assign({}, o); if (o.l0 != null) { q.l0 = -o.l1; q.l1 = -o.l0; } if (o.lat != null) q.lat = -o.lat; if (o.short) q.short = -o.short; if (axis === "x" && o.x) q.x = -o.x; if (axis === "z" && o.z) q.z = -o.z; return q; };
    return Object.assign({}, d, { pts: d.pts.map(p => axis === "x" ? [-p[0], p[1], p[2], p[3]] : [p[0], -p[1], p[2], p[3]]), crates: (d.crates || []).map(f), props: (d.props || []).map(f), features: (d.features || []).map(f) });
  };
  G.COURSES3D = G.COURSES3D.map(d => d.id === "snow1" ? G.mirrorCourse(d, "x") : d.id === "beach1" ? G.mirrorCourse(d, "z") : d);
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
    ice: { jp: "氷", v: 1.03, a: 0.72, g: 0.5, drag: 0.5, dust: "#e2f3ff", smoke: 0.4, dirty: 0.3 },
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
