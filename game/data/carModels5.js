// game/data/carModels5.js - 今あるマシンの形を土台にした新しいマシン（その2）。色は元の車の主な色を土台に、題材を差し色にする。書き方は carModels4.js と同じ（まだゲームからは読みこまない）
(function (G) {
  const M = G.CAR_MODELS, remake = G.remake, INK = "#1d1e24";
  // 削る：左右対称の範囲を消す。x は中心からの幅
  const cut = (k, f) => k.fill(null, [-48, 48, 26, 58, -78, 20], (X, y, z) => f(Math.abs(X), y, z));
  // とがった棒：a から b へ、太さ r が細くなる
  const spike = (k, m, a, b, r, end) => { const d = b.map((v, i) => v - a[i]), L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; k.fill(m, [-48, 48, Math.min(a[1], b[1]) - r, Math.max(a[1], b[1]) + r, Math.min(a[2], b[2]) - r, Math.max(a[2], b[2]) + r], (X, y, z) => { const x = Math.abs(X), t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L)); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) <= r + ((end || 0.8) - r) * t; }); };
  // 板の羽：y(x) の高さに、前のふち f(x) から後ろのふち b(x) まで
  const plane = (k, m, w, y, f, b, t) => k.fill(m, [-w, w, 30, 57, -78, -26], (X, Y, z) => { const a = Math.abs(X); return a <= w && z <= f(a, X) && z >= b(a, X) && Math.abs(Y - y(a, X)) < (t || 1.3); });
  const num = (d, m, s, z, size, o) => d.top.text(m, s, [0, z], size || 10, o);
  const both = (fn) => { fn(1); fn(-1); };

  // ===== ホワイトファング（まんべんなく）：立ったウイングを、反りかえった2本の牙に =====
  remake("whitefang", 0, {
    skip: ["wing"], palette: { main: "#f3f1ea", blue: "#1f3d9a", red: "#cf2338", yellow: "#f3b21a", ink: "#1f3d9a", silver: "#a9afb8" },
    edit(k) {
      k.side("main", [[-38, 35], [-58, 35], [-65, 45], [-75, 57], [-60, 54], [-47, 47]], [14, 19]);
      k.paint("main", (x, y, z) => x > 13 && x < 20 && z < -40 && y > 34 && y < 40 ? "red" : null);
      k.side("ink", [[-48, 42], [-62, 45], [-62, 47.4], [-48, 44.4]], [0, 14]);
    },
    decal(d) {
      both(s => d.top.poly("ink", [[s * 2, 44], [s * 5.4, 44], [s * 13, 9], [s * 6, 9]])); d.top.poly("red", [[-1.2, 44], [1.2, 44], [3.6, 9], [-3.6, 9]]);
      d.side((g) => { g.poly("ink", [[16, 13], [10, 24], [-6, 28], [-28, 35], [-54, 37], [-54, 33], [-30, 29], [-20, 13]]); for (let i = 0; i < 3; i++) g.poly("red", [[6 - i * 9, 25 + i * 2], [2 - i * 9, 26 + i * 2], [-5 - i * 9, 13], [-3 - i * 9, 13]]); });
    },
  });

  // ===== シルバーリンクス（カーブとドリフト）：低く広い鼻先、横に張り出した箱 =====
  remake("silverlynx", 1, {
    palette: { main: "#b3b8c0", sky: "#1f86bd", yellow: "#f2c21c", orange: "#e8632a", red: "#c8283a", ink: "#15305c" },
    edit(k) {
      k.box("ink", [0, 21], [13.6, 16], [44, 57]); k.side("sky", [[57, 13], [57, 21], [46, 23], [46, 13]], [20, 22]);
      k.side("main", [[8, 13], [3, 24], [-18, 29.6], [-26, 14]], [22, 30]); k.side("ink", [[9, 14.6], [5, 22.6], [2, 22.6], [5, 14.6]], [23, 28.6]); k.side("sky", [[2, 24], [2, 26], [-18, 31.4], [-18, 29]], [23, 30]);
    },
    decal(d) {
      num(d, "ink", "14", 33, 10); d.top.poly("sky", [[-11, -3], [11, -3], [6, 24], [0, 27], [-6, 24]]); d.top.poly("ink", [[-8, -3], [8, -3], [3.6, 21], [0, 24], [-3.6, 21]]);
      for (const [x, z] of [[-6, -14], [5, -17], [-3, -21], [7, -25], [-7, -28], [1, -32], [6, -36], [-5, -38]]) d.top.box("ink", [x - 1.3, z - 1], [x + 1.3, z + 1], 0.8);
      d.side((g) => { g.poly("sky", [[24, 21], [4, 27], [-20, 36], [-52, 36], [-52, 33], [-22, 31.6], [2, 23]]); for (const [z, y] of [[-6, 24], [-12, 19], [-10, 28.6], [-18, 24], [-4, 17.6], [-20, 17]]) g.box("ink", [z - 1.6, y - 1.1], [z + 1.6, y + 1.1], 0.9); });
      both(s => d.wing.poly("sky", [[s * 26, -60], [s * 10, -60], [s * 18, -43], [s * 26, -43]]));
    },
  });

  // ===== ミッドナイトレイ（最高速）：後ろのデッキを、エイのひれと細い尾に =====
  remake("midnightray", 3, {
    skip: ["frontShock"], palette: { main: "#a6a9b2", red: "#cb1f45", blue: "#1f55b4", orange: "#e8671c", steel: "#1b2a62", ray: "#1b2a62", rim: "#cb1f45", ink: INK },
    edit(k) {
      cut(k, (x, y, z) => z < -50 && y > 30);
      const f = (a) => -30 - a * 0.42, b = (a) => -66 + a * 0.36 - (a > 34 ? (a - 34) * 0.6 : 0), y = (a) => 42 + Math.max(0, a - 10) ** 2 * 0.011;
      plane(k, "ray", 45, y, f, b, 1.5); k.paint("ray", (x, Y, z) => z < -34 && Y > 40 && x > 9 && (z > f(x) - 2.4 || z < b(x) + 2.4) ? "rim" : null);
      k.fill("ray", [-1.6, 1.6, 40, 50, -78, -60], (x, Y, z) => Math.abs(Y - 43 - (-60 - z) * 0.24) < 1.6);
      k.box("steel", [0, 12], [16, 18.6], [45, 54]);
    },
    decal(d) {
      d.top.poly("steel", [[-3, 42], [3, 42], [8, 15], [-8, 15]]); d.top.poly("main", [[-1.6, 42], [1.6, 42], [5.6, 15], [-5.6, 15]]); num(d, "steel", "0", 22, 7); d.top.line("red", [[-7.6, 12.6], [7.6, 12.6]], 1.4);
      d.side((g) => { g.line("steel", [[38, 20], [10, 25], [-20, 28], [-44, 33]], 2); g.line("red", [[36, 17], [10, 21.4], [-20, 24], [-44, 29]], 1.2); for (let i = 0; i < 5; i++) g.line("red", [[-4 - i * 4.4, 21], [-6.4 - i * 4.4, 15]], 1.3); });
    },
  });

  // ===== ボルトランナー（充電が早い）：後ろのアーチを、2本の電極と、間を走る電気に =====
  const bolt = (g, m, z, y, s) => g.poly(m, [[5, 2], [-3, 8], [-1, 2.4], [-13, 4], [-4, -1.6], [-7, -2], [-16, -8], [-1, -3.4], [-3, 0.6]].map(([a, b]) => [z + a * s, y + b * s]));
  remake("boltrunner", 4, {
    palette: { main: "#f1f1ee", sub: "#22409c", blue: "#22409c", yellow: "#f2bb1c", red: "#c81e34", volt: "#ffd22e", coil: "#c81e34", silver: "#c3c8d0" },
    edit(k) {
      cut(k, (x, y, z) => x < 20 && y > 35 && z < -47 || x < 20 && y > 42 && z < -38);
      k.tube("coil", [[14.5, 34, -44], [14.5, 48, -58]], 3.2); k.paint("coil", (x, y) => Math.floor(y / k.VX) % 2 ? "black" : null); k.ball("volt", [14.5, 51, -60.5], [4.6, 4.6, 4.6]);
      k.fill("volt", [-13, 13, 44, 57, -64, -56], (X, y, z) => Math.abs(z + 60) < 1.6 && Math.abs(y - 51 - (Math.abs(((X + 13) % 8.6) - 4.3) - 2.15) * 1.5) < 1.5);
      k.paint("main", (x, y, z) => z > 36.5 ? "sub" : null);
    },
    decal(d) {
      num(d, "sub", "6", 31.5, 7.6);
      d.side((g) => { g.poly("sub", [[-10, 13], [-16, 28], [-34, 40], [-46, 38], [-46, 13]]); bolt(g, "red", -3, 21.6, 1.75); bolt(g, "yellow", -2, 22.4, 1.5); });
    },
  });

  // ===== アイスワイバーン（悪路でも失速しない）：2本の角を、のびる氷の柱に =====
  remake("icewyvern", 5, {
    palette: { main: "#f0f3f4", blue: "#1d56ad", red: "#d21f2c", yellow: "#f6cb2a", ice: "#8fd4f0", ice2: "#d3f1fb", glass: "#15171c", white: "#e9f6fb" },
    edit(k) {
      cut(k, (x, y, z) => x > 11 && y > 37 && z < -14 || z < -57 && y > 30);
      for (const [a, b, r, m] of [[[17, 34, -22], [23, 50, -50], 4.6, "ice"], [[15, 34, -34], [15, 55, -74], 5.6, "ice"], [[20, 32, -40], [29, 45, -70], 4.6, "ice2"], [[10, 36, -42], [6, 48, -66], 4.2, "ice2"]]) spike(k, m, a, b, r, 1.2);
      k.box("yellow", [0, 11], [15.4, 18], [50, 58]);
    },
    decal(d) {
      d.top.poly("blue", [[-9, 13], [-6, 26], [-8, 32], [-2, 47], [2, 34], [6, 40], [8, 24], [5, 13]]); d.top.poly("red", [[-5, 13], [-3, 24], [-4.6, 31], [-1.6, 40], [1, 29], [4, 33], [5, 22], [2, 13]]);
      d.side((g) => { g.poly("blue", [[34, 13], [28, 21], [20, 16], [8, 26], [0, 18], [-10, 31], [-18, 21], [-28, 36], [-38, 25], [-54, 37], [-54, 28], [-34, 13]]); g.poly("red", [[30, 13], [27, 17.4], [20, 13.4], [8, 22], [0, 14.6], [-10, 26.6], [-18, 17], [-27, 31], [-32, 13]]); });
    },
  });

  // ===== ストームワイバーン（すべるほどたまる）：後ろの2枚の角を、重なるカラスの羽に =====
  remake("stormwyvern", 7, {
    palette: { main: "#a4a7af", blue: "#1f5db8", red: "#cc2136", yellow: "#f2cf2a", metal: "#8a8d96", violet: "#1f5db8", feather: "#23242e", silver: "#8b8f99" },
    edit(k) {
      cut(k, (x, y, z) => x > 11.6 && y > 38.4 && z < -24 || z < -55 && y > 28);
      for (let i = 0; i < 4; i++) k.side("feather", [[-30 - i * 2, 34], [-48, 32], [-76, 55 - i * 6.4], [-66, 55.6 - i * 6.4], [-44, 44 - i * 3]], [10 + i * 4.6, 13 + i * 4.6]);
      k.paint("feather", (x, y, z) => z < -62 ? "violet" : null);
    },
    decal(d) {
      d.top.poly("blue", [[-13, 39], [-9, 53], [0, 45], [9, 53], [13, 39], [0, 41]]);
      both(s => d.top.poly("blue", [[s * 2, 0], [s * 7, 0], [s * 4, -34], [s * 1, -34]]));
      d.side((g) => { for (let i = 0; i < 5; i++) g.poly(["blue", "yellow", "blue", "red", "blue"][i], [[30 - i * 13, 25 + i * 2], [20 - i * 13, 27.4 + i * 2], [4 - i * 13, 16 + i], [14 - i * 13, 19 + i]]); });
    },
  });

  // ===== ロイヤルクレスト（直線の王様）：角の形の羽を、紋章の盾の形の1枚に。前のふちに王冠 =====
  remake("royalcrest", 8, {
    skip: ["wing"], palette: { main: "#f1f1ee", red: "#cc1f36", orange: "#ee8a1c", yellow: "#f4bb1c", canopy: "#1b48a8", gold: "#f0a31e", navy: "#cc1f36" },
    edit(k) {
      cut(k, (x, y, z) => x > 16 && y > 35 && z < -15 || y > 44 && z < -34);
      const f = () => -42, b = (a) => -77 + (a > 6 ? (a - 6) ** 2 * 0.036 : 0), y = (a) => 47 + a * 0.06;
      plane(k, "navy", 28, y, f, b, 1.5); k.paint("navy", (x, Y, z) => Y > 44 && (z > -45.4 || z < b(x) + 3 || x > 25.4) ? "gold" : Y > 44 && (x < 2.4 || Math.abs(z + 54) < 1.8) ? "main" : null);
      k.tube("black", [[9, 33, -40], [9, 46, -50]], 1.6);
      k.fill("gold", [-22, 22, 46, 57, -46, -42], (X, Y) => { const a = Math.abs(X); return a < 20 && Y < 50.4 + Math.max(0, 6.2 - Math.abs(((a + 5) % 10) - 5) * 2.2); });
    },
    decal(d) {
      d.top.poly("navy", [[-10, 20], [10, 20], [5.4, 50], [-5.4, 50]]); d.top.poly("gold", [[-10, 20], [-8, 20], [-3.8, 50], [-5.4, 50]]); d.top.poly("gold", [[10, 20], [8, 20], [3.8, 50], [5.4, 50]]); num(d, "main", "1", 29, 10); d.top.star("gold", [0, 41], 3);
      d.side((g) => { g.poly("navy", [[24, 13], [16, 22], [-8, 25], [-28, 29], [-44, 28], [-44, 13]]); g.line("gold", [[24, 14], [16, 22.6], [-8, 25.6], [-28, 29.4], [-44, 28.4]], 1.4); g.poly("gold", [[-10, 23], [-22, 23], [-22, 17], [-16, 12.6], [-10, 17]]); g.poly("main", [[-12, 21.4], [-20, 21.4], [-20, 17.6], [-16, 14.6], [-12, 17.6]]); g.line("navy", [[-16, 21.4], [-16, 14.6]], 1.4); });
    },
  });

  // ===== マグマコア（体当たりが熱い）：むき出しのエンジンを、溶岩が燃える炉に =====
  const crack = (g, m, w) => { g.line(m, [[22, 14], [12, 19], [6, 17], [-4, 25], [-12, 22], [-20, 31], [-34, 34]], w); g.line(m, [[-4, 25], [-2, 32]], w * 0.8); g.line(m, [[-12, 22], [-18, 14]], w * 0.8); g.line(m, [[-20, 31], [-30, 24], [-36, 27]], w * 0.8); };
  remake("magmacore", 9, {
    palette: { main: "#0f8050", orange: "#f0901c", yellow: "#f6cf3a", red: "#c8202e", lava: "#ff7a1e", hot: "#ffd23f", rock: "#2f2b30", silver: "#5a5560" },
    edit(k) {
      cut(k, (x, y, z) => x < 15 && y > 33 && z < -40);
      k.ball("lava", [0, 41, -51], [14, 13, 13]);
      k.paint("lava", (x, y, z) => { const q = Math.sin(x * 0.62 + z * 0.3) + Math.sin(y * 0.7 - z * 0.42) + Math.sin(z * 0.66 + x * 0.35); return q > 0.75 ? "rock" : q < -0.9 ? "hot" : null; });
      k.tube("black", [[15, 30, -38], [15, 48, -46], [15, 48, -58], [15, 32, -66]], 1.8); k.tube("black", [[0, 55.4, -51], [15, 48, -52]], 1.6);
      k.paint("main", (x, y, z) => z > 47 ? "lava" : null);
    },
    decal(d) {
      const top = (m, w) => { d.top.line(m, [[-6, 44], [-2, 37], [-5, 31], [1, 26], [-1, 19]], w); d.top.line(m, [[-2, 37], [5, 33]], w * 0.8); d.top.line(m, [[1, 26], [7, 22]], w * 0.8); };
      top("orange", 2.2); top("yellow", 0.9); d.side((g) => { crack(g, "orange", 2.4); crack(g, "yellow", 1); });
    },
  });

  // ===== コメットテイル（最高速も加速も一級品）：高い尾翼を、流れる3枚に =====
  remake("comettail", 10, {
    skip: ["wing"], palette: { main: "#f1f1ee", sub: "#1c4290", canopy: "#16356e", blue: "#1c4290", red: "#d6303a", yellow: "#f4b81c", orange: "#f09a2a", gold: "#f4b81c" },
    edit(k) {
      cut(k, (x, y, z) => x > 20 && y > 37.6 && z < -20 || x < 9 && y > 44 && z < -8);
      const fin = (x0, x1, h, z0) => k.side("main", [[z0, 37], [z0 - 18, 36], [-77, h], [-66, h + 1.4], [z0 - 14, 46]], [x0, x1]);
      fin(0, 2.2, 55, -20); fin(11, 14, 48, -30);
      k.paint("main", (x, y, z) => y > 38 && z < -32 && x < 15 ? (z < -66 ? "red" : z < -52 ? "sub" : null) : null);
      k.ball("gold", [12.5, 43, -34], [3, 3, 3.6]);
    },
    decal(d) {
      d.side((g) => { g.star("gold", [6, 23], 6); for (const [y, w, m] of [[26, 1.8, "sub"], [22.6, 2.2, "red"], [19, 1.8, "sub"]]) g.line(m, [[0, y], [-28, y - 1 + (y - 22) * 0.9]], w); });
    },
  });

  // ===== アイアンブレット（重さで押し通る）：前に、上へ反った太い2本の牙 =====
  remake("ironbullet", 11, {
    palette: { main: "#7f8428", canopy: "#17439c", red: "#d02c2c", orange: "#f0961e", yellow: "#f6cc3a", brown: "#5a4418", tusk: "#efe6cc", iron: "#5d636c" },
    edit(k) {
      k.box("iron", [0, 20], [13, 20], [47, 53]); k.box("black", [0, 20], [15.6, 17.4], [52, 54]);
      k.tube("tusk", [[13, 17, 50], [21, 17, 57]], 4.4); spike(k, "tusk", [21, 17, 57], [21, 36, 59], 4.4, 1.4); k.tube("black", [[12, 17, 51], [14.6, 17, 53]], 5);
      k.paint("main", (x, y, z) => y < 15.6 && z > -30 ? "iron" : null);
    },
    decal(d) {
      num(d, "yellow", "9", 27, 10, { edge: "canopy", ew: 1.4 }); both(s => d.top.poly("red", [[s * 9, 16], [s * 14, 16], [s * 8, 48], [s * 5.4, 48]]));
      d.side((g) => { g.poly("red", [[22, 12], [16, 21], [-20, 26], [-44, 34], [-44, 28], [-26, 12]]); for (let i = 0; i < 7; i++) g.circle("canopy", [16 - i * 7, 23.6 + i * 1.1], 0.9); g.poly("yellow", [[10, 14], [2, 19], [-12, 20.4], [-4, 16]]); });
    },
  });

  // ===== スカーレットジャブ（出足がよい）：丸いライトを横に4つ、低くて黒い羽 =====
  remake("scarletjab", 18, {
    skip: ["wing", "frontShock"], palette: { main: "#c30f18", red: "#c30f18", silver: "#8b8f99", yellow: "#f0c020", orange: "#e87a1c", ink: INK, lamp: "#fff0b8" },
    edit(k, P) {
      P.light(k, 23.4, 34, 4.5, 4.2, "white"); k.box("ink", [15, 24], [28, 31], [0, 4]);
      P.wing(k, "main", [-42, 37.6], [-66, 42], 30, { end: "ink", up: 5, down: 3 });
      k.box("ink", [0, 15], [13, 16], [40, 56]); k.side("main", [[56, 13], [56, 19], [44, 24], [44, 13]], [15, 17.6]);
    },
    decal(d) {
      num(d, "white", "11", 24, 10); d.wing.line("yellow", [[-28, -52], [28, -52]], 2); both(s => d.top.poly("ink", [[s * 9, 6], [s * 13, 6], [s * 10, 38], [s * 7.6, 38]]));
      d.side((g) => { g.poly("ink", [[24, 13], [14, 22], [-26, 26], [-26, 13]]); g.line("yellow", [[24, 14], [14, 22.8], [-26, 26.8]], 1.3); for (let i = 0; i < 3; i++) g.poly(i % 2 ? "orange" : "yellow", [[8 - i * 9, 20.6], [3 - i * 9, 21.2], [-2 - i * 9, 14], [3 - i * 9, 14]]); });
      for (const c of [[13.4, 34], [23.4, 34]]) d.front.lamp(c, 4.4, (g, q) => { g.circle("ink", q, 6); g.circle("lamp", q, 3.4); });
    },
  });

  // ===== ナイトスティンガー（かるい出足）：幅広の羽を、針のような細い2枚に =====
  remake("nightstinger", 19, {
    skip: ["wing"], palette: { main: "#1a1b20", red: "#d8232a", yellow: "#ffc933", orange: "#f08a1c", deep: "#d9601a", cream2: "#ffe08a", needle: "#f08a1c" },
    edit(k) {
      plane(k, "needle", 33, a => 49 + a * 0.08, a => -48 - a * 0.1, a => -54 - a * 0.02 + (a > 24 ? (a - 24) * 0.2 : 0), 1.2);
      plane(k, "main", 28, a => 44 + a * 0.04, a => -58 - a * 0.1, a => -64 - a * 0.02, 1.2);
      k.paint("needle", (x) => x > 24 ? "yellow" : null); k.side("black", [[-46, 36], [-52, 50], [-55, 50], [-62, 44], [-58, 36]], [11, 13]); spike(k, "needle", [0, 42, -56], [0, 46, -78], 3.4, 0.9);
    },
    decal(d) {
      num(d, "white", "13", 33, 9.4, { edge: "red", ew: 1.6 }); for (let i = 0; i < 3; i++) d.top.line(["yellow", "orange", "deep"][i], [[-12, 12 + i * 4], [0, 15 + i * 4], [12, 12 + i * 4]], 1.8);
      d.side((g) => { for (let i = 0; i < 4; i++) g.poly(["deep", "orange", "yellow", "cream2"][i], [[26 - i * 12, 27 + i * 2.2], [20 - i * 12, 28.2 + i * 2.2], [8 - i * 12, 14], [14 - i * 12, 14]]); });
      both(s => d.wing.line("red", [[s * 14, -66], [s * 20, -48]], 1.4)); d.front.lamp([18.5, 25], 4.4, (g, c) => { g.circle("yellow", c, 3.4); });
    },
  });

  // ===== デザートホッパー（荒れ地が平気）：後ろのアーチを、背負った予備タイヤに =====
  remake("deserthopper", 21, {
    palette: { main: "#f1ebdc", blue: "#1e48ac", red: "#cb2136", orange: "#f0a81e", suit: "#8fa3b8", chassis: "#4b4e57", teal: "#1e48ac", tire: "#33353b", tan: "#c79a55" },
    edit(k) {
      cut(k, (x, y, z) => x < 20 && y > 34 && z < -45);
      k.tube("teal", [[12, 34, -40], [12, 50, -52], [12, 30, -60]], 1.6);
      k.cyl("tire", "z", [0, 42], 13, [-64, -53]); k.paint("tire", (x, y, z) => Math.hypot(x, y - 42) > 11.4 && Math.floor((Math.atan2(y - 42, x) + 4) * 4.2) % 2 ? "black" : null); k.cyl("main", "z", [0, 42], 6.4, [-66, -62]); k.cyl("teal", "z", [0, 42], 2.6, [-67, -64]);
      k.box("tan", [0, 9], [44, 49], [-24, -10]); k.box("red", [4, 6], [44, 50], [-24, -10]);
    },
    decal(d) {
      num(d, "blue", "24", 40, 9); d.top.poly("blue", [[-14, 14], [0, 24], [14, 14], [14, 20], [0, 31], [-14, 20]]); d.top.line("red", [[-14, 12.6], [0, 22.4], [14, 12.6]], 1.6);
      d.side((g) => { g.poly("blue", [[26, 13], [10, 24], [2, 19], [-10, 29], [-22, 22], [-40, 33], [-40, 13]]); g.poly("red", [[14, 13], [8, 17.4], [2, 14], [-10, 22.6], [-22, 16], [-34, 24], [-36, 13]]); });
    },
  });

  // ===== スカイレイダー（速いままカーブを抜ける）：幅広ウイングを、2枚重ねの複葉に =====
  remake("skyraider", 22, {
    skip: ["wing"], palette: { main: "#2458b4", sub: "#f1f1ee", canopy: "#9a9fab", red: "#cc2030", orange: "#ec7420", yellow: "#f4c62a", chassis: "#c4182a", rubber: "#33353b", stud: "#d23440" },
    edit(k) {
      plane(k, "main", 32, () => 54, () => -47, a => -60 + (a > 28 ? (a - 28) * 1 : 0), 1.3); plane(k, "main", 29, () => 44, () => -51, a => -64 + (a > 25 ? a - 25 : 0), 1.3);
      k.box("sub", [21, 22.6], [44, 54], [-54, -52]); k.box("sub", [21, 22.6], [44, 54], [-60, -58]); k.paint("main", (x, y, z) => y > 42.6 && z < -46 && x > 25.4 ? "red" : null);
    },
    decal(d) {
      d.top.poly("sub", [[-3, 52], [3, 52], [8, 33], [-8, 33]]); d.top.poly("orange", [[-1.8, 52], [1.8, 52], [5, 33], [-5, 33]]); d.top.poly("yellow", [[-0.6, 50], [0.6, 50], [2.4, 33], [-2.4, 33]]);
      both(s => ["orange", "yellow"].forEach((m, i) => d.wing.line(m, [[s * (11 + i * 5), -62], [s * (15 + i * 5), -54], [s * (11 + i * 5), -46]], 2.6)));
      d.side((g) => { g.poly("sub", [[30, 15], [8, 24], [-20, 27], [-40, 33], [-40, 27], [-18, 21], [10, 15]]); g.poly("red", [[14, 13.4], [-16, 18.4], [-40, 25.4], [-40, 22.6], [-18, 15], [4, 11]]); ["orange", "yellow"].forEach((m, i) => g.line(m, [[2 - i * 7, 28 + i], [-6 - i * 7, 22.4 + i], [-3 - i * 7, 16 + i]], 2.8)); });
    },
  });

  // ===== シャドウメイル（電池が長もち）：低い羽と、前に刃の形のバンパー =====
  remake("shadowmail", 23, {
    skip: ["wing"], palette: { main: "#1f2026", sub: "#9a9ea8", red: "#c81f3c", yellow: "#f3b81e", blue: "#1f62c4", gold: "#a9adb7", chassis: "#4b4e57" },
    edit(k, P) {
      P.wing(k, "main", [-47, 38], [-72, 43], 29, { end: "gold", up: 3, down: 4, stayX: 8 }); k.paint("main", (x, y, z) => z < -67 && y > 39 ? "gold" : null);
      k.fill("gold", [-40, 40, 13, 19, 44, 63], (X, y, z) => { const a = Math.abs(X); return a < 38 && y > 13.8 && y < 17.4 && z < 63 - a * 0.36 && z > 55 - a * 0.22; }); k.box("black", [6, 9], [11, 16], [44, 57]);
    },
    decal(d) {
      for (let i = 0; i < 4; i++) d.top.poly(i % 2 ? "red" : "gold", [[-9 + i, 34 + i * 4.4], [0, 37 + i * 4.4], [9 - i, 34 + i * 4.4], [9 - i, 36 + i * 4.4], [0, 39 + i * 4.4], [-9 + i, 36 + i * 4.4]]);
      d.side((g) => { for (let i = 0; i < 4; i++) { const y = 29 - i * 4.4; g.line("gold", [[16 - i, y - 3], [-40, y + 1.4]], 1.2); for (let q = 0; q < 6; q++) g.line(i === 3 ? "yellow" : "red", [[8 - q * 8, y - 3.4 + q * 0.6], [8 - q * 8, y - 5.6 + q * 0.6]], 1.4); } });
    },
  });

  // ===== パールサーペント（重くて頑丈で速い）：2本のふくらみを、うろこの背びれに =====
  const scales = (g, m, z0, y0, nz, ny, s, up) => { for (let r = 0; r < ny; r++) for (let i = 0; i < nz; i++) { const z = z0 - i * s - (r % 2) * s / 2, y = y0 - r * s * 0.62 + i * (up || 0); g.line(m, [[z + s / 2, y], [z + s * 0.2, y - s * 0.44], [z - s * 0.2, y - s * 0.44], [z - s / 2, y]], 1); } };
  remake("pearlserpent", 24, {
    palette: { main: "#f1f1ee", blue: "#1f51ac", red: "#d22a36", yellow: "#f4cc2c", green: "#1f51ac", green2: "#4d92e0" },
    edit(k) {
      cut(k, (x, y, z) => x > 11 && y > 37 && z < 2 || z < -57 && y > 30);
      k.tube("main", [[16, 35.6, -6], [16, 37, -72]], 3.4);
      for (let i = 0; i < 7; i++) { const z = -4 - i * 9.4, h = 45 + Math.min(i, 5) * 2; k.side(i % 2 ? "green2" : "green", [[z, 36], [z - 10, 37], [z - 14, h], [z - 8, h - 1.6], [z - 3, 41.6]], [14.4, 18]); }
    },
    decal(d) {
      d.top.poly("green", [[-10, 14], [0, 46], [10, 14], [5, 14], [0, 32], [-5, 14]]); d.top.circle("red", [0, 19], 3);
      d.side((g) => { g.poly("green", [[20, 13], [8, 20], [-10, 23], [-30, 31], [-54, 34], [-54, 27], [-34, 13]]); scales(g, "main", 8, 19, 8, 3, 6.4, 0.7); g.line("yellow", [[20, 14.4], [8, 21.4], [-10, 24.4], [-30, 32.4], [-54, 35.4]], 1.3); });
    },
  });

  // ===== サイドワインダー（横すべりの達人）：後ろのアーチを、ななめに取り付けた1枚の羽に =====
  remake("sidewinder", 25, {
    palette: { main: "#1f49b0", sub: "#1f49b0", canopy: "#8f939e", sky: "#2f8fd0", yellow: "#f3bd1e", red: "#cc2432", ink: "#f1f1ee", band: "#2f8fd0", pipe: INK },
    edit(k) {
      cut(k, (x, y, z) => x < 20 && y > 36 && z < -43 || x > 12.4 && x < 18 && y > 41 && z < -20);
      const c = (X) => -57 + X * 0.3; plane(k, "main", 33, (a, X) => 47 + X * 0.07, (a, X) => c(X) + 7, (a, X) => c(X) - 7, 1.4);
      k.paint("main", (x, y, z, X) => y > 42 && z < -38 ? (z > c(X) + 3.4 || Math.abs(((X + 60) % 11) - 5.5) < 1.4 ? "yellow" : null) : null);
      k.tube("pipe", [[9, 34, -44], [9, 46, -56]], 1.7);
    },
    decal(d) {
      const zig = (z, n, s, h) => Array.from({ length: n }, (_, i) => [z - i * s, i % 2 ? h : -h]);
      d.side((g) => { const p = zig(26, 9, 8.4, 4.4); g.line("ink", p.map(([z, y]) => [z, 22 + y + (26 - z) * 0.1]), 4.4); g.line("band", p.map(([z, y]) => [z, 22 + y + (26 - z) * 0.1]), 1.5); });
      d.top.line("yellow", [[-5, 50], [5, 45], [-5, 40], [5, 35]], 2.6);
    },
  });

  // ===== アズールエッジ（最高速もカーブも一級品）：刃のように後ろへ流れる羽と、横の空気口 =====
  remake("azureedge", 17, {
    skip: ["wing"], palette: { main: "#2140b4", yellow: "#f2cb2c", red: "#d8303a", edge: "#f2cb2c", ink: INK },
    edit(k) {
      const f = (a) => -44 - a * 0.42, b = (a) => -62 - a * 0.42 + (a > 22 ? (a - 22) * 1.1 : 0);
      plane(k, "main", 33, a => 46 + a * 0.12, f, b, 1.4); k.paint("main", (x, y, z) => y > 44 && z < -42 && z > f(x) - 3 ? "edge" : null); k.tube("ink", [[12, 32, -44], [12, 46, -54]], 1.6);
      k.side("main", [[8, 13], [3, 23], [-16, 28], [-24, 14]], [19, 28]); k.side("ink", [[9, 14.4], [5, 21.6], [1.6, 21.6], [5, 14.4]], [20.4, 26.6]); k.side("edge", [[3, 23], [3, 25], [-16, 30], [-16, 28]], [20, 28]);
    },
    decal(d) {
      d.top.poly("edge", [[0, 52], [4.6, 23], [2.6, 23], [0, 40], [-2.6, 23], [-4.6, 23]]);
      d.side((g) => { g.poly("edge", [[20, 18], [2, 24], [-20, 32], [-38, 34], [-20, 27.6], [2, 20]]); g.poly("red", [[2, 20], [-18, 23], [-22, 20.4], [-2, 17.6]]); });
    },
  });

  // ===== クリムゾンワルツ（ひらひらとよく曲がる）：6枚の羽根を、踊り子の開いた扇に =====
  remake("crimsonwaltz", 12, {
    palette: { main: "#c61a26", canopy: "#1b52b4", orange: "#ee8a1c", pink: "#e79ac0", yellow: "#f3b61c", ink: INK },
    edit(k) {
      k.fill(null, [-48, 48, 28, 58, -66, -34], (X, y, z) => { const x = Math.abs(X); return x > 12.2 && y > 32 && z < -43.5 || x > 23.5 && y > 32 || x > 12 && y > 42 && z < -34; });
      // 扇：根もとは車体の後ろ。骨ごとに色が変わり、外のふちは桃色。上へ行くほど、後ろへ倒れる
      const R = (x, y) => Math.hypot(x / 34, (y - 37) / 19.4), A = (x, y) => Math.atan2((y - 37) / 19.4, x / 34);
      k.fill("main", [-36, 36, 37, 57, -76, -46], (X, y, z) => { const x = Math.abs(X), r = R(x, y), a = A(x, y); return a > 0.16 && r < 1 - 0.07 * Math.abs(((a * 4.5 / Math.PI * 2 + 0.5) % 1) - 0.5) * 2 && r > 0.2 && Math.abs(z + 52 + (y - 37) * 0.62) < 1.9; });
      k.paint("main", (x, y, z) => { if (z > -48 || y < 38 || Math.abs(z + 52 + (y - 37) * 0.62) > 2.4) return null; const r = R(x, y), q = Math.floor(A(x, y) * 4.5 / Math.PI * 2 + 0.5) % 2; return r > 0.83 ? "pink" : q ? "yellow" : null; });
      k.tube("ink", [[7, 32, -46], [7, 42, -55]], 1.8);
    },
    decal(d) {
      d.side((g) => {      // ひるがえる布：橙の大きな面と、桃と黄のリボン
        g.poly("orange", [[12, 12], [4, 20], [-6, 21], [-12, 28], [-24, 27], [-30, 34], [-42, 35], [-42, 12]]); g.poly("main", [[0, 12], [-8, 17], [-16, 16], [-22, 23], [-34, 22], [-42, 28], [-42, 12]]);
        g.line("pink", [[14, 13], [5, 21.6], [-6, 22.6], [-12, 29.6], [-24, 28.6], [-30, 35.6]], 1.5); g.line("yellow", [[-2, 12], [-9, 15.4], [-17, 14], [-23, 20.6], [-34, 19.6], [-42, 25]], 1.2);
      });
      d.top.line("yellow", [[-5, 37], [0, 41], [5, 37]], 1.3); d.top.line("pink", [[-5, 40], [0, 44], [5, 40]], 1.1);
    },
  });

  // ===== 金色の特別版：同じ形の色ちがい =====
  const gold = (id, base, p) => { M[id] = Object.assign({}, M[base], { gold: true, palette: Object.assign({}, M[base].palette, p) }); };
  gold("icewyvernaurora", "icewyvern", { main: "#cfa034", blue: "#8c1a24", yellow: "#f6cb2a", ice: "#c22c3a", ice2: "#f0d684", white: "#f0d684" });
  gold("goldwyvern", "flamewyvern", { main: "#c8942a", sub: "#c8942a", red: "#c81521", orange: "#ef7f1c", gold: "#f6dc8a", deep: "#7a1018", silver: "#e2c068" });
  gold("stormwyvernzero", "stormwyvern", { main: "#cda33c", blue: "#1f3f8c", violet: "#1f3f8c", metal: "#8c7434", silver: "#d8c48a" });
  gold("boltrunnerzero", "boltrunner", { main: "#c9992c", sub: "#8c1a24", blue: "#8c1a24", silver: "#d8c48a" });
})(typeof window !== "undefined" ? window.GAME : globalThis.GAME);
