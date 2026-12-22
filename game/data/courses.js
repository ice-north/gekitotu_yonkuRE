// game/data/courses.js - コースの設計データ。長さの単位は u（マシンの全長が約1.3u）
//   pts      : 通り道 [x, z, 高さ, 幅]（なめらかな輪になる）
//   features : 仕掛け。at＝点の番号（小数で途中）
//     table  … 台形ジャンプ（up/flat/down の長さ、h の高さ）   kicker … 踏み切り台（up, h）
//     bumps  … 波板（len, h, wave）                            surf  … 路面を変える（len, to）
(function (G) {
  G.COURSES3D = [{
    id: "garden1", name: "ガーデン・オフロード", venue: "garden", laps: 3, surf: "dirt", runoff: 1.6, scale: 1.09,
    pts: [
      [-40, 42, 0, 10], [0, 44, 0, 10], [38, 42, 0, 9.5], [58, 29, 0.6, 9], [60, 7, 2, 9], [46, -7, 3, 8.6],
      [30, 3, 3, 8.6], [17, 18, 2, 8.6], [-1, 17, 1, 8.6], [-9, 1, 0.4, 9], [5, -15, 0, 9], [29, -24, 0, 9],
      [53, -34, 1, 9], [46, -54, 2, 9], [14, -53, 1.2, 9], [-18, -45, 0, 9], [-45, -52, 0.6, 9], [-65, -37, 2, 9],
      [-59, -14, 3, 8.6], [-40, -3, 2.2, 8.6], [-44, 14, 1.2, 8.6], [-64, 25, 0.4, 9], [-60, 40, 0, 9.5],
    ],
    crates: [{ at: 0.62, n: 4 }, { at: 6.6, n: 3 }, { at: 11.6, n: 4 }, { at: 16.6, n: 3 }],      // 部品箱（アイテム）の列
    features: [
      { type: "table", at: 1.2, up: 5, flat: 5, down: 7, h: 1.7 },
      { type: "surf", at: 10.1, len: 20, to: "mud" },
      { type: "bumps", at: 13.45, len: 20, h: 0.13, wave: 2.4 },
      { type: "kicker", at: 15.0, up: 5, h: 1.35 },
      { type: "bumps", at: 19.3, len: 9, h: 0.16, wave: 3 },
    ],
  }];
  // 路面：v=最高速 a=加速 g=曲がる力 drag=こぐのをやめたときの減速 dust=土けむりの色
  G.SURFACES = {
    dirt: { jp: "土", v: 1, a: 1, g: 1, drag: 1, dust: "#e9d9bd" },
    mud: { jp: "泥", v: 0.8, a: 0.78, g: 0.74, drag: 2, dust: "#6e5236" },
    grass: { jp: "芝", v: 0.72, a: 0.7, g: 0.78, drag: 2.4, dust: "#c3cf98" },
    asphalt: { jp: "舗装", v: 1.04, a: 1.06, g: 1.12, drag: 0.9, dust: "#b9b9b9" },
    ice: { jp: "氷", v: 1, a: 0.6, g: 0.42, drag: 0.5, dust: "#e6f4fb" },
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
