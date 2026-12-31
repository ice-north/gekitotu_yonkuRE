// tools/proto/originals.js - 土台の車を持たない、オリジナルの新作（まだゲームからは読みこまない）
// 前半の3台（lunacrescent, grandtitan, neonphantom）は予備。後半の3台が、いまの新作。後輪の上までつながるカウルと、むき出しの前輪。小物は載せず、形と配色だけで見せる
// イーグルと同じく、車台から専用に作る。材質 "main" が色替えの対象
(function (G) {
  const M = G.CAR_MODELS;
  // 共通で使う車台：平らな底板、むき出しの上下2段のアーム、斜めのダンパー。w = 底板の幅
  function chassis(k, w, spring) {
    const T = (m, a, b, r) => k.tube(m, [a, b], r);
    k.side("plate", [[52, 9], [52, 13], [46, 11], [-50, 10], [-56, 13], [-56, 9], [-50, 7]], [0, 14]); k.box("plate", [0, w], [7.4, 11], [-22, 21]);
    k.box("plate", [0, 10], [9, 20], [33, 46]); k.box("plate", [0, 12], [9, 26], [-50, -30]);
    for (const [z, x] of [[40, 36], [-40, 44]]) T("metal", [0, 15.4, z], [x, 15.4, z], 1.3);
    for (const z of [34, 46]) { T("frame", [8, 10.6, z], [25, 13, 40], 1.4); T("frame", [8, 20, z - 1], [24, 19.4, 40], 1.1); }
    for (const z of [-31, -49]) { T("frame", [10, 10.6, z], [30, 13, -40], 1.6); T("frame", [10, 23, z + 1], [29, 20, -40], 1.2); }
    for (const [a, b, r] of [[[24, 15, 37], [14, 23, 33], 2.5], [[28, 16, -35], [18, 29, -34], 3]]) {
      T("rod", a, b, 1.1); const m = (t) => a.map((v, i) => v + (b[i] - v) * t); T(spring, m(0.25), m(0.94), r);
      k.paint(spring, (x, y) => Math.floor((y - a[1]) / 2) % 2 ? "frame" : null);
    }
  }
  const PAL = { frame: "#1d1f25", plate: "#30333b", rod: "#c3c8d0" };

  // ===== ルナクレセント（28台目）：夜の青緑のくさび形。後ろに、金色の大きな三日月を立てる =====
  M.lunacrescent = {
    cockpit: 8, chassis: false, hub: "silver", spoke: true, sheetHalf: 6, sheetW: 19, roofMin: 34,
    palette: { ...PAL, main: "#0e5560", moon: "#f4d67a", rim: "#d9a93c", pale: "#dfeeea", glass: "#0d1a24", silver: "#e3c878", spring1: "#f4d67a" },
    build(k, P) {
      chassis(k, 24, "spring1");
      // 車体：薄い鼻先から屋根まで一直線に上がり、後ろへなだらかに落ちる
      k.loft("main", [
        [59, [[9, 13], [11, 14.4], [9, 16], [0, 16.6]]],
        [44, [[12, 11], [15.6, 16], [11, 20.4], [0, 21.6]]],
        [22, [[18, 10], [21.6, 18], [15, 26.4], [0, 28.4]]],
        [2, [[23, 10], [27, 20], [17, 32], [0, 36]]],
        [-14, [[24, 10], [28, 21], [17, 36], [0, 41]]],
        [-34, [[20, 18], [25, 28], [16, 36], [0, 40]]],
        [-58, [[14, 27], [20, 30], [14, 33], [0, 35]]]]);
      // しずく形の窓
      k.loft("glass", [[20, [[3, 26], [4, 28], [2, 29.4], [0, 30]]], [4, [[10, 30], [12.6, 33], [8, 37], [0, 38.6]]], [-12, [[12, 34], [13.6, 37], [8.6, 42], [0, 43.6]]], [-26, [[8, 34], [9, 37], [5, 41], [0, 42]]]]);
      k.paint("glass", (x, y, z) => x < 1.4 && z < 2 ? "rim" : null);
      // 前の角：車体から左右へ反る、小さな三日月の羽
      k.fill("rim", [-32, 32, 12, 18, 44, 63], (X, y, z) => { const x = Math.abs(X); return x < 31 && y > 13.8 && y < 16.6 && Math.hypot(x, z - 34) < 31 - (x > 18 ? 0 : 3) && Math.hypot(x, z - 30) > 29.4; });
      // 横の空気口
      k.side("frame", [[2, 13], [-3, 24], [-9, 25], [-7, 13]], [25, 29.4]); k.side("rim", [[4.6, 13], [-0.6, 25], [-3, 25], [2, 13]], [25, 29.4]);
      // 三日月：前から見て、両はしが上を向く。上ほど後ろへ倒れる
      const lean = (y) => -55 - (y - 32) * 0.34;
      const moon = (X, y) => [Math.hypot(X / 29, (y - 56) / 18.6), Math.hypot(X / 26, (y - 63) / 16.4)];
      k.fill("moon", [-32, 32, 30, 57, -68, -50], (X, y, z) => { const [o, i] = moon(X, y); return o < 1 && i > 1 && Math.abs(z - lean(y)) < 2.1; });
      k.paint("moon", (x, y) => moon(x, y)[0] > 0.9 ? "rim" : null);
      k.side("frame", [[-46, 32], [-54, 40], [-60, 40], [-58, 28]], [4, 7]);
      k.ball("pale", [0, 52, lean(52)], [4, 4, 4]);         // 月に抱かれた星
      k.tube("chrome", [[8, 24, -50], [8, 25, -64]], 2.6);
    },
    decal(d) {
      d.top.poly("rim", [[-1, 56], [1, 56], [4.4, 21], [-4.4, 21]]); d.top.poly("main", [[-0.4, 50], [0.4, 50], [2.6, 21], [-2.6, 21]]);
      d.side((g) => {        // 月の満ち欠け。前から後ろへ、だんだん満ちる
        g.line("rim", [[50, 15], [20, 18], [2, 19]], 1.2); g.line("rim", [[-10, 31], [-30, 33], [-54, 32]], 1.2);
        for (let i = 0; i < 3; i++) { const c = [-14 - i * 9, 24 + i * 1.6]; g.circle("moon", c, 3.6); if (i < 2) g.circle("main", [c[0] + 1.8 + i * 1.8, c[1] + 0.6], 3.4); }
      });
    },
  };

  // ===== グランドタイタン（29台目）：黄色い働く車。背の高い運転台、荷台、太い前ガード、2本の煙突 =====
  M.grandtitan = {
    cockpit: 12, chassis: false, hub: "metal", sheetHalf: 6, sheetW: 20, roofMin: 46,
    palette: { ...PAL, main: "#f2b312", steel: "#6d737d", glass: "#1c2a38", lens: "#fff0b0", metal: "#4a4e58", red: "#d23a24", spring1: "#d23a24", load: "#8a919c", white: "#f2efe4" },
    build(k, P) {
      chassis(k, 25, "spring1");
      // 四角い鼻先
      k.loft("main", [[55, [[15, 13], [16.6, 18], [16, 29], [0, 30]]], [30, [[16, 12], [18.6, 20], [17, 33], [0, 34.4]]], [10, [[21, 11], [23, 20], [18, 34], [0, 35.4]]]]);
      // 運転台：垂直に近い前窓と、平らな屋根
      k.side("main", [[12, 11], [12, 34], [4, 50], [-20, 50], [-22, 11]], [0, 21]);
      k.side("glass", [[12.6, 35], [5.4, 48], [2, 48], [8, 35]], [0, 18]);
      k.side("glass", [[6.6, 35.4], [1.6, 46.4], [-7, 46.4], [-7, 35.4]], [18, 23]); k.side("glass", [[-9.6, 35.4], [-9.6, 46.4], [-18, 46.4], [-18, 35.4]], [18, 23]);
      k.side("main", [[7, 48], [6, 51.4], [-22, 51.4], [-22, 48]], [0, 22.4]);                                // 屋根のひさし
      k.box("frame", [0, 19], [51.4, 53], [-3, 1]); for (const x of [4, 12]) { k.box("frame", [x - 3, x + 3], [52, 57], [-3, 2]); k.box("lens", [x - 2, x + 2], [53, 56], [2, 4]); }
      // 荷台：横の板と、積んだ大きな歯車
      k.box("main", [18, 21.6], [24, 36], [-68, -22]); k.box("main", [0, 21.6], [24, 35], [-70, -66]); k.box("steel", [0, 18], [24, 27], [-66, -22]); k.box("frame", [17.4, 22.4], [36, 38], [-70, -22]);
      const gear = (x, z) => Math.hypot(x, z + 45), tooth = (x, z) => Math.floor((Math.atan2(z + 45, x) / Math.PI + 1) * 8 + 0.25) % 2;
      k.fill("load", [-17, 17, 28, 42, -63, -27], (X, y, z) => { const r = gear(X, z); return y > 32 && y < 40 && r > 4.6 && r < (tooth(X, z) ? 16.4 : 12.6); }); k.cyl("steel", "x", [30, -45], 3, [0, 14]);
      k.paint("load", (x, y, z) => { const r = gear(x, z); return r < 7.4 ? "red" : r > 9 && r < 11 ? "steel" : null; });
      // 煙突
      k.tube("chrome", [[24.4, 14, -24], [24.4, 52, -24]], 2.2); k.tube("chrome", [[24.4, 52, -24], [24.4, 55.4, -27]], 2.2); k.tube("frame", [[24.4, 30, -24], [24.4, 42, -24]], 3);
      // 前：太い格子と、がっしりしたガード
      k.box("frame", [0, 12], [17, 28], [54, 57]); for (const y of [19, 23, 27]) k.box("steel", [0, 11], [y - 0.9, y + 0.9], [56, 58.4]);
      k.box("steel", [0, 26], [11, 16], [56, 61]); for (const x of [7, 17]) k.tube("steel", [[x, 14, 60], [x, 28, 60], [x, 32, 55]], 1.7); k.tube("steel", [[0, 28, 60], [17, 28, 60]], 1.7);
      k.box("red", [18, 22], [12, 15], [60, 63]);
      k.box("lens", [12, 16], [22, 27], [54, 57]);
      // 太い踏み板
      k.side("steel", [[20, 11], [20, 14], [-21, 14], [-21, 11]], [21, 30]);
    },
    decal(d) {
      const haz = (g, z0, z1, y0, y1) => { g.box("frame", [z0, y0], [z1, y1], 0); for (let z = z0; z < z1 - 2; z += 7) g.poly("main", [[z, y0], [z + 3.5, y0], [Math.min(z1, z + 6.5), y1], [z + 3, y1]]); };
      d.top.box("frame", [-8, 20], [8, 50], 1); d.top.box("main", [-6.4, 21.6], [6.4, 48.4], 1); d.top.text("frame", "88", [0, 34], 12);
      d.side((g) => { haz(g, -20, 10, 17, 23); g.box("frame", [-66, 27], [-26, 33.6], 0.6); g.box("main", [-64.8, 28.2], [-27.2, 32.4], 0.4); g.line("frame", [[-8, 24], [-8, 34]], 0.7); g.box("steel", [-17, 30], [-13, 31.6], 0.4); });
    },
  };

  // ===== ネオンファントム（30台目）：左右2つの胴に分かれた車体。光る線と、後ろに輪の形の羽 =====
  M.neonphantom = {
    cockpit: 20, chassis: false, hub: "silver", spoke: true, slick: true, sheetHalf: 6, sheetW: 28, roofMin: 60,
    palette: { ...PAL, main: "#e2338c", dark2: "#1b1a2c", neon: "#3df2e0", glass: "#15303f", silver: "#2b2a40", spring1: "#3df2e0", rod: "#8d90a6" },
    build(k, P) {
      chassis(k, 22, "spring1");
      // 左右の胴：前へ突き出した2本のとがった鼻先
      const hull = [[61, 14, 3, 13, 17], [44, 15, 5.4, 11, 22.6], [20, 18, 8, 10, 28], [-4, 20, 9.6, 10, 33], [-28, 19.4, 8.6, 14, 36], [-54, 18, 6, 25, 37], [-70, 17.4, 4, 31, 37]];
      k.fill("main", [-31, 31, 8, 40, -70, 61], (X, y, z) => {
        const x = Math.abs(X); let i = 0; while (i < hull.length - 2 && z < hull[i + 1][0]) i++;
        const a = hull[i], b = hull[i + 1], t = (a[0] - z) / (a[0] - b[0]), v = a.map((q, j) => q + (b[j] - q) * t), my = (v[3] + v[4]) / 2, hy = (v[4] - v[3]) / 2;
        return Math.abs(x - v[1]) / v[2] + Math.abs(y - my) / hy * 0.62 < 1.12 && Math.abs(x - v[1]) < v[2] && Math.abs(y - my) < hy;
      });
      k.fill(null, [-9, 9, 11, 40, 26, 63], (X) => Math.abs(X) < 8.6);                                        // 鼻先の間は、すき間
      k.box("dark2", [0, 9], [10, 19], [26, 47]); k.box("neon", [0, 8.6], [15, 17], [47, 49]);
      // まん中：前寄りの操縦席。黒いガラスの、長い泡の形
      k.loft("dark2", [[28, [[8, 12], [9, 18], [6, 23], [0, 24]]], [4, [[11, 12], [12, 26], [9, 33], [0, 34]]], [-30, [[12, 14], [13, 28], [9, 35], [0, 36]]], [-56, [[10, 24], [11, 29], [7, 33], [0, 34]]]]);
      k.loft("glass", [[30, [[4, 20], [5, 22], [3, 24], [0, 24.6]]], [12, [[8, 26], [9.4, 31], [6, 36], [0, 37.4]]], [-6, [[8.6, 30], [10, 36], [6, 41.6], [0, 43]]], [-28, [[6, 32], [7, 35], [4, 38.4], [0, 39]]]]);
      k.paint("glass", (x, y, z) => Math.abs(z + 3 - (y - 34) * 0.5) < 1.3 ? "neon" : null);
      // 輪の羽：角の丸い四角い輪。前のふちだけ光る
      const q = (X, y, w, h) => Math.pow(Math.abs(X) / w, 3.4) + Math.pow(Math.abs(y - 44) / h, 3.4);
      k.fill("main", [-34, 34, 30, 57, -76, -50], (X, y, z) => { const f = -54 - (y - 32) * 0.3; return q(X, y, 32.6, 12.8) < 1 && q(X, y, 29.4, 9.6) > 1 && z < f && z > f - 12; });
      k.paint("main", (x, y, z) => { const f = -54 - (y - 32) * 0.3; return z < -50 && z > f - 2.2 && q(x, y, 29, 9.4) > 1 && (y > 38 || x > 24) ? "neon" : null; });
      // 後ろの光る噴き出し口
      k.cyl("dark2", "z", [0, 29], 6, [-66, -54]); k.cyl("neon", "z", [0, 29], 4, [-67, -65]);
    },
    decal(d) {
      d.side((g) => { g.line("neon", [[52, 16], [30, 19], [16, 19], [8, 25], [-22, 27], [-30, 32], [-56, 34]], 1.4); g.line("neon", [[16, 14], [6, 14], [0, 19], [-20, 20.6]], 1.1); g.circle("neon", [-20, 20.6], 1.7); g.circle("neon", [16, 14], 1.7); g.line("dark2", [[30, 15.4], [20, 15.4], [10, 22], [-18, 23.8]], 1.4); });
      for (const s of [1, -1]) { d.top.line("neon", [[s * 14, 58], [s * 15.4, 36], [s * 19, 26], [s * 19, -2], [s * 15.6, -10], [s * 17, -52]], 1.3); d.top.line("dark2", [[s * 18, 38], [s * 22, 24], [s * 23, 0]], 1.4); }
    },
  };

  // ===== ここから：後輪までなめらかにつながるカウルの3台。前輪はむき出し =====
  // rows = [z, 中心のx, 幅の半分, 下のy, 上のy]（前 → 後ろ）。間をなめらかに結び、上は丸い峰にする。p = 峰のとがり方（小さいほど鋭い）、drop = 肩の落ち方
  const at = (rows, z) => { if (z > rows[0][0] || z < rows[rows.length - 1][0]) return null; let i = 0; while (i < rows.length - 2 && z < rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], t = (a[0] - z) / (a[0] - b[0]); return a.map((q, j) => q + (b[j] - q) * t); };
  const cowl = (k, m, rows, p, drop) => k.fill(m, [-48, 48, 6, 57, rows[rows.length - 1][0], rows[0][0]], (X, y, z) => { const v = at(rows, z); if (!v) return false; const u = Math.abs(Math.abs(X) - v[1]) / v[2]; return u < 1 && y > v[3] && y < v[4] - (v[4] - v[3]) * drop * Math.pow(u, p); });
  // タイヤの入る所をくり抜く。後ろの羽や、車体の中央には届かない
  const wells = (k) => k.fill(null, [-48, 48, 0, 36, -60, 60], (X, y, z) => { const x = Math.abs(X); return x > 22.4 && Math.hypot(y - 15.4, z - 40) < 18.4 || x > 27.4 && Math.hypot(y - 15.4, z + 40) < 18.6; });
  // むき出しの前輪まわり：上下2段のアームと、斜めのダンパー
  const frontArms = (k, m, spring) => {
    for (const z of [32, 48]) { k.tube(m, [[8, 12, z], [25, 13, 40]], 1.5); k.tube(m, [[8, 21, z], [25, 19.6, 40]], 1.3); }
    k.tube(spring, [[21, 16, 37], [11, 28, 31]], 2.5); k.paint(spring, (x, y, z) => z > 26 && z < 42 && x > 9 && x < 25 && Math.floor(y / 2) % 2 ? "black" : null);
  };
  // 峰の線にそって、細い色の線を入れる
  const ridge = (k, from, to, rows, w, z0, z1) => k.paint(from, (x, y, z) => { if (z > z0 || z < z1) return null; const v = at(rows, z); return v && Math.abs(x - v[1]) < w && y > v[4] - 4 ? to : null; });

  // ===== ルージュノワール：深紅。鋭い鼻先、むき出しの前輪、細い操縦席、門の形に立ち上がる後ろの羽 =====
  M.rougenoir = {
    cockpit: 12, roofMin: 60, spoke: true, slick: true, hub: "white", sheetHalf: 6, sheetW: 12,
    palette: { main: "#ab121f", ink: "#17161c", glass: "#2a1c24", glass2: "#8c1c2c", ivory: "#f3ecdd", gold: "#d9ab44", white: "#eee6d6", lamp: "#fff0c0" },
    build(k) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);                                       // 共通のバンパーの棒は使わず、前羽にする
      const L = (t) => (z) => { if (z >= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (z >= t[i][0]) { const a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * (a[0] - z) / (a[0] - b[0]); } return t[t.length - 1][1]; };
      const S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      // 鼻先：タイヤの内側に収まる、低くて鋭いくさび形。先に、幅の広い薄い前羽
      const nose = L([[63, 16], [50, 21.4], [34, 27], [20, 31]]);
      cowl(k, "main", [[63, 0, 5, 12, 16.4], [54, 0, 11, 11.6, 21], [40, 0, 14, 11, 26.4], [28, 0, 15.6, 10, 30], [14, 0, 15, 10, 33]], 2.6, 0.42);
      k.fill("main", [-34, 34, 11, 21, 55, 63], (X, y, z) => { const x = Math.abs(X), f = 63 - Math.pow(x / 34, 2) * 5; return x < 33 && z < f && z > 56.4 && y > 12.4 && y < 15; }); k.side("ink", [[61, 11], [61, 19], [56, 21], [56, 11]], [31, 33.4]);
      k.paint("main", (x, y, z) => z > 47 && z < 56 && x > 5.6 && y > 17 && y < 20.4 ? "lamp" : null);                       // 細い切れ長のライト
      frontArms(k, "ink", "gold");
      // 細い胴と、横の箱。箱の前は黒い空気口
      cowl(k, "main", [[32, 0, 11, 10, 27], [12, 0, 12, 10, 32], [-10, 0, 12.6, 10, 37], [-34, 0, 12, 20, 38], [-56, 0, 10, 28, 36], [-68, 0, 7, 31, 35]], 2.2, 0.45);
      cowl(k, "main", [[21, 18, 3, 10, 16], [13, 22, 7.4, 10, 25], [-8, 23.6, 8, 10, 28], [-24, 20, 6, 12, 29], [-32, 16, 4, 18, 30]], 2.6, 0.4);
      k.paint("main", (x, y, z) => z < 20 && z > -30 && x > 12 && y < 14.6 ? "ink" : z > 9 && z < 22 && x > 17 && x < 28 && y > 14.6 && y < 22 ? "ink" : null);
      // 窓と、鼻先から尾まで通る黒い背骨
      k.loft("glass", [[24, [[3, 27], [4, 28.4], [3, 30], [0, 30.6]]], [8, [[8, 31], [9.6, 34], [6, 38.6], [0, 40]]], [-10, [[9, 35], [10.6, 38.8], [6.6, 44], [0, 45.4]]], [-28, [[7, 36], [8, 39], [5, 43], [0, 44.4]]], [-52, [[3, 34], [4, 36], [3, 38.6], [0, 39.6]]]]);
      k.paint("glass", (x, y, z) => { const v = z - (y - 30) * 0.9; return z > -2 && v > 2 && v < 6 && x > 1.4 ? "glass2" : z < -16 ? "ink" : null; });
      k.paint("main", (x, y, z) => z > 22 && y > nose(z) - 3 && x < 3 + (60 - z) * 0.09 ? "ink" : null);
      // 後ろ：後輪をおおうフェンダーが、そのまま上へのびて羽になる
      const gt = L([[-16, 27], [-26, 35], [-38, 40.6], [-50, 46], [-62, 51], [-78, 54.6]]), gi = L([[-16, 31], [-30, 29], [-78, 28]]), go = L([[-16, 37], [-28, 44], [-60, 45.6], [-78, 44]]);
      k.fill("main", [-46, 46, 22, 57, -78, -16], (X, y, z) => { const x = Math.abs(X), t = gt(z) - Math.pow(Math.max(0, x - 39) / 7, 2) * 5; if (x > go(z)) return false; const wing = z < -56 && z > -77 - (x > 20 ? 0 : 0) + Math.pow(x / 46, 2) * 4; if (x < gi(z)) return wing && y < t && y > t - 3; return y < t && y > (z < -58 ? t - 9 : 24 + Math.max(0, -44 - z) * 1.1) && (z > -58 || wing); });
      k.paint("main", (x, y, z) => { if (z > -56 || y < 46) return null; return x < 27.6 ? (z < -71 ? "ivory" : "ink") : null; });
      for (const z of [-34, -41]) k.paint("main", (x, y, w) => x > 32 && x < 41 && Math.abs(w - z) < 1.8 && y > gt(z) - 4 ? "ink" : null);       // 横長の空気口
      k.paint("main", (x, y, z) => z < -18 && x > go(z) - 2.2 && y < gt(z) - 8.6 && y > gt(z) - 11 ? "gold" : null);
      k.side("ink", [[-40, 34], [-54, 50], [-62, 50], [-56, 34]], [5, 7.4]);                                               // 羽を支える2枚の板
      k.tube("chrome", [[5, 27, -58], [5, 27, -70]], 2.6);
      wells(k);
    },
    decal(d) {
      for (const s of [1, -1]) d.top.line("ivory", [[s * 5.4, 60], [s * 7.6, 34]], 1.1);
      d.side((g) => { g.line("ivory", [[6, 17], [-10, 20], [-26, 24]], 1.4); g.line("gold", [[4, 14.6], [-10, 17], [-24, 20]], 0.8); });
    },
  };

  // ===== アークグリモア：白い一体カウル。むき出しの前輪と、髪のように後ろへ長くのびる銀の2枚の尾 =====
  M.arcgrimoire = {
    cockpit: 14, roofMin: 60, spoke: true, slick: true, hub: "white", sheetHalf: 5, sheetW: 12,
    palette: { main: "#f4f3ee", trim: "#d2a64a", glass: "#17808a", glass2: "#5cc4c4", hair: "#d5dae6", hair2: "#a3adc4", ink: "#2a2d3a", white: "#dcc07c", red: "#c9222e", chassis: "#2c2f3a" },
    build(k) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);                                       // 共通のバンパーの棒は使わず、前羽にする
      const pod = [[63, 0, 5, 12, 16], [50, 0, 10.6, 11, 21.4], [28, 0, 14, 10, 28.6], [4, 0, 13, 10, 35], [-16, 0, 13, 10, 39], [-40, 0, 13, 20, 38], [-66, 0, 7, 32, 36]];
      const fore = [[22, 17, 4, 10, 18], [13, 21, 8, 10, 27], [2, 22, 8.4, 11, 28], [-16, 19, 7, 11, 27]];
      const rear = [[10, 18, 6, 10, 20], [-6, 23, 8.6, 10, 28], [-22, 29, 12, 12, 37], [-36, 31, 13.6, 14, 41], [-50, 30, 12, 20, 44], [-64, 28, 7.6, 34, 49], [-77.5, 26, 2.4, 49, 55.6]];
      cowl(k, "main", fore, 2.8, 0.32); cowl(k, "hair", rear, 2.4, 0.6); cowl(k, "main", pod, 2.2, 0.5);
      // 銀の流れ：前は白く、後ろへいくほど銀のすじが増える
      k.paint("hair", (x, y, z) => { const v = at(rear, z); if (!v) return null; if (z > -14 + (x - 24) * 0.8) return "main"; const u = (x - v[1]) / v[2]; return z < -73 ? "trim" : Math.abs(u) < 0.09 ? "trim" : Math.abs(Math.abs(u) - 0.45) < 0.13 && z < -26 - Math.abs(u) * 14 ? "hair2" : null; });
      k.paint("main", (x, y, z) => y < 15 && z < 30 && z > -26 && x > 11 ? "glass" : null);
      // 窓：前に寄せた、大きな泡の形。後ろは白い背びれへ
      k.loft("glass", [[30, [[4, 26], [5.4, 27.6], [4, 29], [0, 30]]], [14, [[9, 30], [10.6, 33], [7, 37.6], [0, 39]]], [-4, [[10, 34], [11.6, 38], [7.4, 43.4], [0, 45]]], [-20, [[8, 37], [9, 40], [5.6, 43.6], [0, 45]]]]);
      k.paint("glass", (x, y, z) => { const v = z - (y - 30) * 0.8; return z > -8 && y > 27 && v > 6 && v < 9.4 && x > 1.4 && x < 11 ? "glass2" : null; }); k.paint("glass", (x, y, z) => z < -12.4 && y > 30 && x < 11 ? "main" : null);
      k.side("main", [[-16, 43], [-24, 47], [-46, 47], [-66, 50], [-58, 36], [-30, 37]], [0, 2.2]); k.side("trim", [[-18, 45], [-24, 48.6], [-46, 48.6], [-66, 51.4], [-65, 49], [-46, 46.6], [-26, 46.6]], [0, 1.4]);
      // 前の細い空気口と、金のふち
      k.fill("main", [-34, 34, 11, 20, 52, 63], (X, y, z) => { const x = Math.abs(X), f = 62.6 - Math.pow(x / 34, 2) * 7; return x < 33 && z < f && z > f - 6.4 && Math.abs(y - 13.6 - x * 0.05) < 1.4; }); k.paint("main", (x, y, z) => x > 29.6 && z > 48 ? "trim" : null);
      k.paint("main", (x, y, z) => z > 14 && z < 23 && x > 15 && y > 13 && y < 22 ? "ink" : null); frontArms(k, "ink", "trim");
      k.box("red", [4, 9], [32, 35], [-67, -62]); k.tube("chrome", [[5, 27, -58], [5, 27, -70]], 2.4);
      wells(k);
    },
    decal(d) { d.top.poly("glass", [[0, 58], [3, 46], [0, 32], [-3, 46]]); for (const s of [1, -1]) d.top.line("trim", [[s * 1.4, 60], [s * 5.4, 46], [s * 8, 30]], 1); },
  };

  // ===== ノクターンローズ：黒い一体カウル。むき出しの前輪、後ろに高くとがった2つの峰、赤い内側、まん中で分かれた2枚の羽 =====
  M.nocturnerose = {
    cockpit: 12, roofMin: 60, spoke: true, hub: "silver", sheetHalf: 5, sheetW: 12,
    palette: { main: "#1f1d24", red: "#b8142c", deep: "#7c0d20", glass: "#8a1026", glass2: "#d8485c", gold: "#e0b040", silver: "#cf9f38" },
    build(k) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);                                       // 共通のバンパーの棒は使わず、前羽にする
      const pod = [[63, 0, 2.4, 12, 16], [48, 0, 9, 11, 22], [24, 0, 13, 10, 30], [2, 0, 11, 10, 34], [-16, 0, 11, 10, 38], [-38, 0, 11, 20, 38], [-62, 0, 9, 30, 36]];
      const fore = [[24, 15, 3, 10, 19], [14, 20, 7, 10, 27], [2, 19.6, 7, 11, 29], [-14, 15, 4.6, 12, 29]];
      const rear = [[-2, 20, 3, 10, 17], [-14, 25, 7.4, 10, 29], [-26, 32, 12, 12, 39], [-36, 33.6, 13, 14, 44], [-48, 33, 12, 18, 43], [-62, 30, 8, 28, 40], [-72, 27, 3, 34, 39]];
      cowl(k, "main", fore, 1.35, 0.42); cowl(k, "main", rear, 1.35, 0.6); cowl(k, "main", pod, 1.5, 0.52);
      // 内側（胴に向いた面と下まわり）は赤
      k.paint("main", (x, y, z) => { const f = at(fore, z), r = at(rear, z); return z > 16 && z < 25 && x > 13 && y > 13 && y < 23 || z < -14 && r && x > 13 && x < r[1] - r[2] * 0.45 && y < r[4] - 5 || y < 14.6 && x > 10 ? "red" : null; });
      k.fill("main", [-34, 34, 10, 22, 48, 63], (X, y, z) => { const x = Math.abs(X), f = 63 - x * 0.24; return x > 3 && x < 33 - Math.max(0, f - 5 - z) && z < f && z > f - 7 && Math.abs(y - 13.4 - x * 0.08) < 1.4; }); k.paint("main", (x, y, z) => x > 3 && z > 48 && z > 63 - x * 0.24 - 2.2 && y < 18 ? "gold" : null);
      frontArms(k, "red", "gold");
      ridge(k, "main", "gold", fore, 1.1, 22, -12); ridge(k, "main", "gold", rear, 1.1, -8, -72);
      // 横：腰から後輪へ流れる、赤い細い板
      k.side("red", [[16, 12], [10, 15.4], [-20, 20], [-20, 16.6], [8, 11]], [20, 28]); k.side("gold", [[10, 15.4], [10, 17], [-20, 21.6], [-20, 20]], [22, 28.4]);
      // 窓：深い赤のガラス
      k.loft("glass", [[24, [[2.4, 26], [3.6, 27.6], [2.4, 29], [0, 29.8]]], [6, [[7.4, 31], [9, 34], [5.4, 38.6], [0, 40.4]]], [-12, [[8.4, 35], [9.6, 38.6], [5.6, 43.6], [0, 45.6]]], [-32, [[5, 36], [6, 38.6], [3.4, 41.6], [0, 43]]]]);
      k.paint("glass", (x, y, z) => { const v = z - (y - 30) * 0.9; return z > -4 && v > 2 && v < 5 && x > 1.2 ? "glass2" : null; }); k.paint("glass", (x, y, z) => x < 1.2 || z < -22 ? "main" : null);
      // 羽：まん中で分かれ、後ろへ流れる2枚
      const y0 = (x) => 46 + x * 0.24, f = (x) => -52 - x * 0.4, b = (x) => -70 - x * 0.24 + Math.max(0, x - 27) * 1.3;
      k.fill("main", [-36, 36, 42, 57, -78, -48], (X, y, z) => { const x = Math.abs(X); return x > 2.6 && x < 34 && z < f(x) && z > b(x) && Math.abs(y - y0(x)) < 1.4; });
      k.paint("main", (x, y, z) => z < -51 && x > 2.6 && Math.abs(y - y0(x)) < 1.8 ? (z < b(x) + 2.6 ? "gold" : z > f(x) - 2.6 ? "red" : null) : null); k.tube("black", [[8, 34, -50], [8, 46, -60]], 1.6);
      k.tube("chrome", [[5, 26, -56], [5, 26, -68]], 2.4);
      wells(k);
    },
    decal(d) { for (const s of [1, -1]) { d.top.poly("red", [[s * 0.8, 58], [s * 2, 52], [s * 5, 28], [s * 1.8, 28]]); } },
  };

  // ===== パラサイトエクスプレス：急行列車のような、長く丸い鉄色の車体。後ろから、黄緑と紫の殻が侵食する =====
  M.parasiteexpress = {
    cockpit: 60, roofMin: 60, hub: "silver", spoke: true, sheetHalf: 6, sheetW: 12,
    palette: { main: "#4a535c", steel: "#87919b", ink: "#17191d", glass: "#11151a", glass2: "#4d6a78", lime: "#a4e32c", lime2: "#5f9a18", flesh: "#55297f", flesh2: "#341650", lamp: "#e9ffb0", silver: "#a4e32c" },
    build(k) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);
      // 車体：弾丸のような鼻先から、同じ太さのまま後ろまで続く
      const pod = [[63, 0, 4, 12, 17], [59, 0, 8.6, 11.4, 21.6], [50, 0, 13, 11, 27.6], [38, 0, 15.6, 10, 33.4], [22, 0, 17, 10, 38], [2, 0, 17.6, 10, 40.4], [-24, 0, 17.6, 10, 40.6], [-46, 0, 16.4, 20, 39.6], [-68, 0, 12, 28, 37]];
      cowl(k, "main", pod, 3.4, 0.4);
      k.side("steel", [[20, 10], [14, 17], [-22, 17], [-24, 10]], [16, 25]); k.side("ink", [[21, 11.4], [16.6, 15.8], [14, 15.8], [18, 11.4]], [17, 23.6]);
      // 運転台の窓は、鼻先のすぐ上。横は、客車のようにならぶ小窓
      k.paint("main", (x, y, z) => { const v = at(pod, z); if (!v) return null; if (z > 25 && z < 46 && y > v[4] - 8.4 - (z < 28 ? -4 : 0) && x < v[2] - 1.6) return Math.abs(z - 36 + (y - 30) * 0.5) < 1.6 ? "glass2" : x < 1 ? "steel" : "glass"; return z < 21 && z > -24 && y > 28.6 && y < 33.4 && x > 12 ? ((z + 60) % 9 < 6.4 ? "glass" : null) : y > 25.4 && y < 27.4 && x > 11 && z < 44 && z > -30 ? "steel" : null; });
      k.fill("lamp", [-12, 12, 17, 22, 50, 63], (X, y, z) => { const v = at(pod, z), x = Math.abs(X); return v && x > 4 && x < v[2] + 0.4 && y > 18 && y < 20.4 && z > 55 && z < 61; });
      // 前羽：雪かき板のような、中央でとがる低い板
      k.fill("steel", [-34, 34, 10, 20, 50, 63], (X, y, z) => { const x = Math.abs(X), f = 63 - x * 0.2; return x < 32 && z < f && z > f - 5 && y > 11.6 && y < 14.4 + (x > 28 ? 5 : 0); });
      frontArms(k, "ink", "lime");
      // 殻：後輪をおおう、節のある甲羅。節ごとに少しずつ重なる
      const rear = [[6, 18, 3, 11, 18], [-8, 24, 8, 11, 30], [-22, 31, 12.4, 12, 39], [-38, 33, 13.8, 14, 44], [-52, 32, 12.4, 20, 45], [-66, 28.6, 8, 30, 44], [-77.5, 25, 2.4, 40, 45]];
      const seg = (z) => ((z * -1 + 60) % 11) / 11;
      k.fill("flesh", [-48, 48, 10, 50, -78, 6], (X, y, z) => { const v = at(rear, z), g = seg(z); if (!v) return false; const x = Math.abs(X), w = v[2] - 1.6 + g * 2.2, u = Math.abs(x - v[1]) / w; return u < 1 && y > v[3] && y < v[4] - 3 + g * 3.6 - (v[4] - v[3]) * 0.56 * Math.pow(u, 2.2); });
      k.paint("flesh", (x, y, z) => { const v = at(rear, z); if (!v || z > 5) return null; const g = seg(z); return g > 0.81 ? "lime" : g < 0.16 ? "flesh2" : null; });
      // 背中をまたぐ3本のあばら。後ろほど高く広がり、最後の1本が羽になる
      [[-34, 47, 26, 1.7], [-48, 51, 29, 1.9], [-63, 54.6, 33, 4.6]].forEach(([z0, h, w, t], i) => k.fill(i === 2 ? "lime" : "flesh", [-40, 40, 34, 57, -78, -28], (X, y, z) => { const x = Math.abs(X), c = h - Math.pow(x / w, 3) * (h - 40), zz = z0 - Math.pow(x / w, 2) * 5; return x < w && Math.abs(y - c) < 1.5 && Math.abs(z - zz) < t; }));
      k.paint("lime", (x, y, z) => z < -56 && y > 38 && z > -59 - Math.pow(x / 33, 2) * 5 - 2 ? "flesh" : null);
      // 侵食：右側は前のほうまで、左側は後ろだけ。ふちだけ黄緑に光る
      const inf = (x, y, z, X) => (X > 0 ? 8 : -24) + Math.sin(X * 0.3 + y * 0.2) * 9 + Math.sin(y * 0.34 - X * 0.16 + 2) * 7 - z;
      for (const m of ["main", "steel"]) k.paint(m, (x, y, z, X) => { if (z > 34 || y < 17 && m === "steel") return null; const q = inf(x, y, z, X); return q > 3.4 ? "flesh" : q > 0 ? "lime" : null; });
      k.box("ink", [0, 11], [28, 34], [-71, -66]); k.box("lime", [3, 8], [29.6, 32], [-73, -70]);
      wells(k);
    },
    decal() {},
  };

  // ===== ライトニングプリンセス：桜色の細い車体。ドレスのすそのような3段のカウルと、稲妻の形の羽 =====
  M.lightningprincess = {
    cockpit: 14, roofMin: 60, hub: "white", spoke: true, slick: true, sheetHalf: 6, sheetW: 12,
    palette: { main: "#f08cb8", deep: "#e2609e", volt: "#ffd92e", ivory: "#fff6ee", glass: "#2b5fe0", glass2: "#a9d2ff", white: "#fff3f6", ink: "#3a2342", chassis: "#3a3044" },
    build(k) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);
      const pod = [[63, 0, 3, 12, 16], [50, 0, 9.4, 11, 21.6], [28, 0, 13, 10, 29], [6, 0, 12.6, 10, 35], [-16, 0, 12.6, 10, 39.4], [-40, 0, 12, 20, 38.6], [-66, 0, 7, 31, 36.4]];
      cowl(k, "main", pod, 2.1, 0.5);
      // すそ：3段のカウル。1段ごとに、しぼった所から外へ広がり、ふちは白
      const tiers = [[[20, 17, 3.4, 10, 17], [10, 21, 7.6, 10, 26], [-6, 24.4, 9, 10, 30], [-20, 28.6, 11.6, 11, 36]], [[-16, 25, 8.4, 12, 33], [-30, 30.4, 12, 13, 41], [-46, 33.4, 14, 17, 44.6]], [[-42, 29, 9.6, 20, 41], [-56, 31, 11.4, 27, 46.4], [-66, 31, 8.6, 34, 49], [-77.5, 29.6, 2.6, 45, 53]]];
      tiers.forEach((t, i) => { const m = "t" + i; cowl(k, i === 1 ? "deep" : "main", t, 2.4, 0.5); const z1 = t[t.length - 1][0]; k.paint(i === 1 ? "deep" : "main", (x, y, z) => { const v = at(t, z); return v && z < z1 + (i === 2 ? 5 : 2.6) && x > 15 && Math.abs(x - v[1]) < v[2] + 0.5 && y > v[4] - (v[4] - v[3]) * 0.62 - 2 ? "ivory" : null; }); });
      k.paint("main", (x, y, z) => z > 12 && z < 22 && x > 14.6 && y > 13 && y < 21 ? "ink" : y < 14 && z < 22 && z > -22 && x > 11 ? "ink" : null);
      // 窓：青いガラス。前のふちに、白い光
      k.loft("glass", [[27, [[3, 26], [4.2, 27.8], [3, 29.4], [0, 30.2]]], [10, [[8.4, 31], [10, 34], [6.4, 38.6], [0, 40]]], [-8, [[9.4, 35], [11, 38.8], [7, 44], [0, 45.8]]], [-26, [[7, 37], [8, 40], [5, 43.4], [0, 45]]], [-48, [[2, 36], [3, 38], [2, 40], [0, 41]]]]);
      k.paint("glass", (x, y, z) => { const v = z - (y - 30) * 0.9; return z > -4 && v > 2 && v < 5.4 && x > 1.4 ? "glass2" : z < -13 ? "ivory" : null; });
      // 前羽：稲妻のように、1回折れてとがる
      k.fill("volt", [-34, 34, 11, 19, 46, 63], (X, y, z) => { const x = Math.abs(X), a = 63 - x * 0.62, b = 64.6 - (x - 13) * 0.42; return Math.abs(y - 13.6 - x * 0.04) < 1.4 && (x > 1 && x < 19 && z < a && z > a - 6.4 || x > 13 && x < 33 && z < Math.min(63, b) && z > b - 6.6 + (x - 13) * 0.22); });
      frontArms(k, "ink", "volt");
      // 後ろの羽：左右それぞれが、折れた稲妻1本
      const y0 = (x) => 49 + x * 0.17, bolt1 = (x, z) => { const f = -47 - x * 0.8; return x > 2 && x < 21 && z < f && z > f - 13; }, bolt2 = (x, z) => { const f = -45 - (x - 14) * 0.98; return x > 13 && x < 42 && z < f && z > f - 13.4 * (1 - (x - 13) / 30); };
      k.fill("volt", [-44, 44, 46, 57, -78, -44], (X, y, z) => { const x = Math.abs(X); return Math.abs(y - y0(x)) < 1.5 && (bolt1(x, z) || bolt2(x, z)); });
      k.paint("volt", (x, y, z) => z < -44 && y > 47 && !((bolt1(x, z + 2.4) || bolt2(x, z + 2.4)) ) ? "ivory" : null);
      k.side("ink", [[-38, 36], [-50, 50], [-58, 50], [-54, 35]], [5, 7.4]); k.tube("chrome", [[5, 27, -58], [5, 27, -70]], 2.5);
      wells(k);
    },
    decal(d) {
      const z = (g, m, w, dy) => g.line(m, [[18, 23 + dy], [6, 18 + dy], [4, 23.4 + dy], [-12, 18.4 + dy], [-13, 25 + dy], [-26, 22 + dy]], w);
      d.side((g) => { z(g, "ivory", 3.6, 0); z(g, "volt", 2.2, 0); });
      d.top.line("volt", [[0, 60], [3, 50], [-2.4, 46], [2.6, 36], [-1.6, 32]], 1.9);
    },
  };
})(typeof window !== "undefined" ? window.GAME : globalThis.GAME);
