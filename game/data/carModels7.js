// game/data/carModels7.js - 土台の車を持たない新作のマシン5台と、番号の割り当て（carModels*.js の最後に読む）
// 後輪の上までつながるカウルと、むき出しの前輪。小物は載せず、車の形だけで見せる。材質 "main" が色替えの対象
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

  // ===== ハイロール：深紅。鋭い鼻先、むき出しの前輪、細い操縦席、門の形に立ち上がる後ろの羽 =====
  M.highroll = {
    cockpit: 12, roofMin: 60, bareWing: true, spoke: true, slick: true, hub: "white", sheetHalf: 6, sheetW: 12,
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
      // 後ろ：後輪をおおうフェンダーが、そのまま上へのびて羽になる。坂は後ろほどなだらかで、羽の板はほぼ水平
      const gt = L([[-14, 27], [-24, 33.6], [-36, 40], [-46, 44.6], [-54, 47.4], [-62, 48.8], [-78, 50]]), gi = L([[-16, 31], [-30, 29], [-78, 28]]), go = L([[-16, 37], [-28, 44], [-60, 45.6], [-78, 44]]), cap = L([[-20, 40], [-36, 38.6], [-56, 37], [-78, 34]]);      // cap … 後輪カバーの高さ。ここから上は、外側の薄い縦板だけ
      k.fill("main", [-46, 46, 22, 57, -78, -16], (X, y, z) => { const x = Math.abs(X), t = gt(z) - Math.pow(Math.max(0, x - 39) / 7, 2) * 5; if (x > go(z) || k.bare && (x < gi(z) || y > cap(z))) return false; const wing = z < -56 && z > -77 - (x > 20 ? 0 : 0) + Math.pow(x / 46, 2) * 4; if (x < gi(z) || x < go(z) - 6.4 && y > cap(z)) return wing && y < t && y > t - 3; return y < t && y > (z < -58 ? t - 9 : 24 + Math.max(0, -44 - z) * 1.1) && (z > -58 || wing); });
      k.paint("main", (x, y, z) => { if (z > -56 || y < 44) return null; return x < go(z) - 6.4 ? (z < -71 ? "ivory" : "ink") : null; });
      for (const z of [-34, -41]) k.paint("main", (x, y, w) => x > 32 && x < 41 && Math.abs(w - z) < 1.8 && y > gt(z) - 4 ? "ink" : null);       // 横長の空気口
      k.paint("main", (x, y, z) => z < -18 && x > go(z) - 2.2 && y < gt(z) - 8.6 && y > gt(z) - 11 ? "gold" : null);
      if (!k.bare) k.side("ink", [[-40, 34], [-55, 47], [-64, 47], [-56, 34]], [5, 7.4]);                                               // 羽を支える2枚の板
      k.tube("chrome", [[5, 27, -58], [5, 27, -70]], 2.6);
      wells(k);
    },
    decal(d) {
      for (const s of [1, -1]) d.top.line("ivory", [[s * 5.4, 60], [s * 7.6, 34]], 1.1);
      d.side((g) => { g.line("ivory", [[6, 17], [-10, 20], [-26, 24]], 1.4); g.line("gold", [[4, 14.6], [-10, 17], [-24, 20]], 0.8); });
    },
  };

  // ===== グレンツェ：黒い一体カウル。針のように長い鼻先と左右の2本の切っ先、むき出しの前輪、低いまま後ろへ抜ける2つの峰と、太い柱に載せた矢じり形の羽 =====
  M.grenze = {
    cockpit: 12, roofMin: 60, bareWing: true, spoke: true, hub: "silver", sheetHalf: 5, sheetW: 12,
    palette: { main: "#1f1d24", red: "#b8142c", deep: "#7c0d20", glass: "#0d0e14", gold: "#e0b040", silver: "#cf9f38" },
    build(k) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);                                       // 共通のバンパーの棒は使わず、前羽にする
      const pod = [[66, 0, 0.9, 12.6, 14.6], [56, 0, 2.8, 11.6, 17.4], [42, 0, 6.6, 10.6, 22.6], [24, 0, 11.6, 10, 29], [2, 0, 11, 10, 34], [-16, 0, 11, 10, 38], [-38, 0, 11, 20, 38], [-62, 0, 9, 30, 36]];
      const fore = [[66, 14.4, 0.9, 14.8, 17], [54, 15.4, 2.5, 13, 20], [40, 16.6, 3.8, 11, 24], [24, 18, 5.6, 10, 27], [14, 20, 7, 10, 28.6], [2, 19.6, 7, 11, 29], [-14, 15, 4.6, 12, 29]];
      const rear = [[-2, 20, 3, 10, 17], [-14, 25, 7.4, 10, 28], [-26, 32, 12, 12, 37], [-38, 33.6, 13, 14, 41], [-50, 33, 10, 20, 41], [-62, 32, 6, 29, 39.6], [-72, 31, 2.6, 34, 38.6], [-79, 30.4, 1, 35.4, 38]];      // 低いまま、針のように後ろへ抜ける
      cowl(k, "main", fore, 1.35, 0.42); cowl(k, "main", rear, 1.35, 0.6); cowl(k, "main", pod, 1.5, 0.52);
      // 内側（胴に向いた面と下まわり）は赤
      k.paint("main", (x, y, z) => { const f = at(fore, z), r = at(rear, z); return z > 16 && z < 25 && x > 13 && y > 13 && y < 23 || z < -14 && z > -58 && r && x > 13 && x < r[1] - r[2] * 0.45 && y < r[4] - 5 || z < 22 && y < 14.6 && x > 10 ? "red" : null; });
// 前羽：鼻先から後ろへ流れる、細い刃
      k.fill("main", [-33, 33, 9, 20, 34, 62], (X, y, z) => { const x = Math.abs(X), f = 60 - x * 0.42; return x > 2 && x < 32 && z < f && z > f - 7 + x * 0.09 && Math.abs(y - 11.6) < 1.4; }); k.paint("main", (x, y, z) => x > 17.4 && z > 60 - x * 0.42 - 2 && z > 44 && y < 16 ? "gold" : null);
      frontArms(k, "black", "red"); k.paint("main", (x, y, z) => x < 3 && z > 55 ? "gold" : null);   // 針の先
      ridge(k, "main", "gold", fore, 1.1, 64, -12); ridge(k, "main", "gold", rear, 1.1, -8, -85);
      // 横：腰から後輪へ流れる、赤い細い板
      k.side("red", [[16, 12], [10, 15.4], [-20, 20], [-20, 16.6], [8, 11]], [20, 28]); k.side("gold", [[10, 15.4], [10, 17], [-20, 21.6], [-20, 20]], [22, 28.4]);
      // 窓：黒いガラス。すそと後ろを金の線で囲う
      k.loft("glass", [[24, [[2.4, 26], [3.6, 27.6], [2.4, 29], [0, 29.8]]], [6, [[7.4, 31], [9, 34], [5.4, 38.6], [0, 40.4]]], [-12, [[8.4, 35], [9.6, 38.6], [5.6, 43.6], [0, 45.6]]], [-32, [[5, 36], [6, 38.6], [3.4, 41.6], [0, 43]]]]);
      const sill = [[24, 0, 0, 0, 28.4], [6, 0, 0, 0, 34], [-12, 0, 0, 0, 38], [-32, 0, 0, 0, 38.4]];
      k.paint("glass", (x, y, z) => { const v = at(sill, z); return z < -26 ? "main" : z < -22.6 || z > 20.4 || v && y < v[4] ? "gold" : null; });
      // 羽：まん中の太い柱に載せた、矢じり形の細い刃。先へいくほど細く、後ろへ流れ、少し下がる
      if (!k.bare) {
        const y0 = (x) => 54 - x * 0.13, f = (x) => -42 - x * 0.52, b = (x) => -67 - x * 0.22;
// 柱：根元は車体いっぱいに広がり、上でも太いまま羽を受ける。前のふちに金の線
        const pw = (y) => 4.6 + Math.pow(Math.max(0, 53 - y) / 17, 1.7) * 6.4, pf = (y) => -45 + (53 - y) * 1.25;
        k.fill("main", [-13, 13, 33, 54, -68, -18], (X, y, z) => { const x = Math.abs(X), e = pf(y) - Math.pow(x / pw(y), 2) * 5; return x < pw(y) && z < e && z > -64 + (53 - y) * 0.3; });
        k.paint("main", (x, y, z) => y > 38 && y < 53 && z < -24 && z > -56 && x < 2 && z > pf(y) - 3.4 ? "gold" : y > 38 && y < 50 && z < -40 && z > -62 && x > pw(y) - 2.2 && x < pw(y) + 1 && Math.abs(z + 52 + (50 - y) * 0.5) < 1.3 ? "red" : null);
        k.fill("main", [-47, 47, 44, 57, -80, -42], (X, y, z) => { const x = Math.abs(X); return x < 46 && z < f(x) && z > b(x) && Math.abs(y - y0(x)) < 1.4; });
        k.paint("main", (x, y, z) => z < -42 && y > 46 && x < 46.6 && Math.abs(y - y0(x)) < 1.8 ? (z > f(x) - 2.4 || x > 43 ? "gold" : z < b(x) + 2.6 ? "red" : null) : null);
      }
      k.tube("chrome", [[5, 26, -56], [5, 26, -68]], 2.4);
      wells(k);
    },
    decal(d) { for (const s of [1, -1]) { d.top.poly("red", [[s * 0.8, 58], [s * 2, 52], [s * 5, 28], [s * 1.8, 28]]); } },
  };

  // バギーの足まわり：むき出しの長いアーム、大きなばね、パイプの前後バンパー
  const buggy = (k, P, pipe, spring, cap) => {
    frontArms(k, "ink", spring);
    for (const z of [-31, -49]) { k.tube("ink", [[10, 11, z], [30, 13, -40]], 1.7); k.tube("ink", [[10, 24, z + 1], [29, 20, -40]], 1.3); }
    P.shock(k, [27, 17, -35], [16, 42, -32], spring, cap, 3.2); k.tube(pipe, [[0, 41, -32], [16, 41, -32]], 1.4);
    k.tube(pipe, [[0, 18, 61.6], [16, 18, 60.6], [27, 17, 56]], 1.6); k.tube(pipe, [[8, 11, 47], [14, 17.6, 60]], 1.3);
    k.tube(pipe, [[19, 11, 21], [33, 12, 14], [34, 12, -13], [21, 12, -24]], 1.7); k.tube(pipe, [[20, 12, 0], [34, 12, 0]], 1.3);
    k.tube(pipe, [[12, 26, -50], [15, 17, -62], [0, 17, -63.6]], 1.4);
  };

  // ===== パラサイトエクスプレス：黒い大きなフロントガラスを持つ、水色のバギー。後ろに、むき出しのV型エンジンと、車幅いっぱいの青い羽が取りついている =====
  M.parasiteexpress = {
    cockpit: 60, roofMin: 60, hub: "silver", spoke: true, sheetHalf: 6, sheetW: 12,
    palette: { main: "#6cc3f0", steel: "#dfe9f0", ink: "#1a2030", glass: "#0b0c10", shine: "#3b4252", gold: "#f7c923", flesh: "#1c4cb8", flesh2: "#133684", silver: "#f7c923", lamp: "#fff3b0" },
    build(k, P) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);
      // 車体：水色。前から後ろへ高くなる、角ばったくさび形。ガラスのまわりに必ず水色が残る幅にする
      const pod = [[62, 0, 6, 11, 16], [54, 0, 12, 10.6, 21], [42, 0, 16.6, 10, 26], [26, 0, 18, 10, 30], [8, 0, 18.6, 10, 34], [-10, 0, 18, 10, 37.6], [-28, 0, 16, 12, 38.6], [-48, 0, 12.6, 22, 36]];
      cowl(k, "main", pod, 4, 0.3);
      // 黒いフロントガラス：鼻先のすぐ後ろから屋根まで、1枚のしずく形
      const dome = [[53, 0, 3.4, 18, 22], [47, 0, 8.6, 20, 28], [37, 0, 12, 22, 35], [25, 0, 13.4, 25, 40.4], [11, 0, 13.4, 28, 44], [-4, 0, 12.4, 31, 45], [-18, 0, 10, 34, 43.6]];
      cowl(k, "glass", dome, 2.4, 0.6);
      k.paint("glass", (x, y, z, X) => { const v = at(dome, z); if (!v) return null; const u = X / v[2]; return u < -0.42 && u > -0.6 && z > 14 && z < 38 ? "shine" : null; });
      // 横の箱：平らな面に、青い帯と小窓
      k.side("main", [[19, 11], [13, 24], [-20, 29], [-26, 26], [-24, 12]], [15, 26]); k.side("ink", [[20, 12.6], [15.4, 22], [13, 22], [17, 12.6]], [16.6, 24.4]);
      // エンジン：ガラスのすぐ後ろに、むき出しのV型。黒い土台、左右に開いた青い気筒、まん中に金の口の吸気の筒
      k.fill(null, [-13, 13, 37, 57, -54, -18.4], () => true);
      k.box("ink", [0, 13], [33, 39], [-50, -18]); k.box("steel", [0, 6], [38, 43], [-48, -20]);
      k.cyl("flesh", "z", [9, 44], 4.6, [-47, -21]); k.paint("flesh", (x, y, z) => z < -20 && z > -48 && x > 4 && x < 14 && y > 38 ? (Math.floor((z + 60) / 2) % 3 === 0 ? "steel" : null) : null);
      for (const z of [-24, -31, -38, -45]) { k.tube("chrome", [[3, 42, z], [3, 50, z]], 1.9); k.box("gold", [0.9, 5.1], [50, 52], [z - 2, z + 2]); k.tube("chrome", [[13, 43, z], [17, 39, z - 1]], 1.5); }
      k.tube("chrome", [[17.4, 38, -22], [17.4, 38, -48], [19, 40, -60], [19, 41, -68]], 2);
      // 取りついた青い機体：両わきの腕で車体をつかみ、後ろで車幅いっぱいの羽になる
      k.side("flesh", [[-46, 35], [-56, 50], [-67, 50], [-60, 36]], [9, 12]); k.side("flesh", [[2, 36], [-14, 41], [-20, 41], [-20, 35]], [13, 16]);
      const wy = (x) => 50.6 + x * 0.06, wf = (x) => -53 - x * 0.2, wb = (x) => -71 - x * 0.12;
      k.fill("flesh", [-46, 46, 47, 57, -78, -50], (X, y, z) => { const x = Math.abs(X); return x < 45 && z < wf(x) && z > wb(x) && Math.abs(y - wy(x) + (wf(x) - z) * -0.08) < 1.5; });
      k.paint("flesh", (x, y, z) => z < -52 && y > 47 && x < 44 ? (z < wb(x) + 3 ? "gold" : x > 16 && x < 22 || x > 26 && x < 29 ? "main" : null) : null);
      k.side("flesh", [[-57, 43], [-60, 57], [-78, 57], [-78, 46], [-70, 43]], [43.6, 46.4]); k.paint("flesh", (x, y, z) => x > 43 && y > 53.6 ? "gold" : null);
      k.paint("main", (x, y, z) => z > 57 && y < 14 ? "ink" : null);
      k.paint("main", (x, y, z) => z > 50 && z < 57 && x > 6 && y > 15.4 && y < 18.4 ? "lamp" : null);
      // 後ろ：むき出しのモーターと排気管
      k.cyl("steel", "x", [28, -52], 6.4, [0, 13]); k.paint("steel", (x, y, z) => z < -44 && x < 12 && Math.floor(x / 2) % 2 ? "ink" : null); k.cyl("gold", "x", [28, -52], 3.6, [13, 14.6]); k.tube("chrome", [[6, 32, -56], [8, 33, -68]], 2.2);
      buggy(k, P, "ink", "gold", "ink");
    },
    decal(d) {
      d.side((g) => { g.poly("flesh", [[17, 12], [15, 16.4], [-25, 20.6], [-25, 13]]); g.line("gold", [[15, 17.6], [-25, 21.8]], 1.2); for (let i = 0; i < 3; i++) g.poly("glass", [[-17 + i * 9, 23.6 - i * 0.7], [-10.6 + i * 9, 23 - i * 0.7], [-11.6 + i * 9, 26.6 - i * 0.7], [-17 + i * 9, 27.2 - i * 0.7]]); });
    },
  };

  // ===== ペレグリン：白と金のくさび形のバギー。鼻先に黒白のしま、肩から後ろへ流れる銀の2本の筋、まっすぐな浅いV字の2段の羽 =====
  M.peregrine = {
    cockpit: 13, roofMin: 60, hub: "white", spoke: true, sheetHalf: 6, sheetW: 18, bareWing: true,
    palette: { main: "#f3f2ec", tome: "#1d5a50", wing: "#f3f2ec", page: "#aeb7ca", night: "#0a2530", gold: "#d9ab44", white: "#d9ab44", glass: "#0b0c10", shine: "#3b4252", ink: "#1b1f2a", hair: "#d3d9e6", hair2: "#9fa9c0", boot: "#5b3a29", steel: "#c9cede", gem: "#c9222e", lamp: "#fff3c8" },
    build(k, P) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);
      // 車体：低い鼻先から、まっすぐ高くなるくさび形
      const pod = [[62, 0, 5, 11.6, 15.6], [54, 0, 10, 11, 20], [40, 0, 13.6, 10, 25.4], [24, 0, 15, 10, 30], [8, 0, 15.4, 10, 33], [-10, 0, 15.4, 10, 36], [-28, 0, 14, 12, 38], [-48, 0, 10.6, 24, 37]];
      cowl(k, "main", pod, 3.4, 0.36);
      // 横の平らな箱：前は切り立った空気口、後ろへ向かって高くなる
      k.side("main", [[22, 11], [14, 25], [-20, 33], [-28, 31], [-25, 12]], [13, 27]); k.side("ink", [[23, 12.6], [16.6, 23], [14, 23], [20, 12.6]], [15, 25.4]);
      // 肩：操縦席の横から後ろへ流れ、羽の下をくぐって先が細くなる、銀の2本の筋。つけ根に金の輪
      const lock = [[10, 14.6, 2, 31, 34.6], [-6, 16, 3.4, 32, 40], [-22, 18, 4.6, 33, 44], [-38, 21, 5, 32, 45], [-54, 24.6, 4.8, 31, 43], [-68, 27.4, 3.4, 31, 39.6], [-79, 29, 1, 31.4, 35]];
      cowl(k, "hair", lock, 2, 0.5);
      k.paint("hair", (x, y, z) => { const v = at(lock, z); if (!v) return null; if (z < -8 && z > -12.4) return "gold"; const u = (x - v[1]) / v[2]; return Math.abs(u - 0.1) < 0.17 || Math.abs(u + 0.62) < 0.14 ? "hair2" : null; });
      k.ball("gem", [21.4, 33.4, -10], [1.9, 3.2, 2]);       // 金の輪から下がる、赤いしずく
      // 操縦席：黒いガラス
      const dome = [[30, 0, 4, 24, 30], [20, 0, 9.4, 26, 36], [7, 0, 12, 29, 42.4], [-6, 0, 12.2, 31, 45.6], [-20, 0, 10.6, 33, 45.4], [-36, 0, 7, 35, 42]];
      cowl(k, "glass", dome, 2.4, 0.6);
      k.paint("glass", (x, y, z, X) => { const v = at(dome, z); if (!v) return null; const u = X / v[2]; return z < -20 ? (x < 1.4 ? "gold" : "main") : z < -17.6 ? "gold" : u < -0.42 && u > -0.6 && z > -12 && z < 18 ? "shine" : null; });
      // 鼻先：両わきに細いライト、まん中に、金でふちどった黒白のしま
      k.paint("main", (x, y, z) => { const v = at(pod, z); if (!v) return null; if (z > 58 && y < 14) return "ink"; if (z > 48 && z < 55 && x > 5 && y > 15 && y < 17.6) return "lamp"; const w = 1.6 + (62 - z) * 0.17; return z > 22 && y > v[4] - 5 && x < w + 1.8 ? (x < w ? (Math.floor((z + 100) / 3) % 2 ? "ink" : "main") : "gold") : null; });
      if (!k.bare) {
        // 羽：背から左右へ、まっすぐ開く浅いV字。上の段は白、下の段は深い緑の表紙
        const Y = (x) => 47 + x * 0.16;
        const f = (x) => -46 - x * 0.22, b = (x) => -72 + x * 0.05;
        k.fill("tome", [-47, 47, 34, 57, -78, -40], (X, y, z) => { const x = Math.abs(X); return x < 46 && z < f(x) + 1.6 && z > b(x) - 3 && Math.abs(y - Y(x) + 5.4) < 1.3; });
        k.fill("wing", [-47, 47, 38, 57, -78, -40], (X, y, z) => { const x = Math.abs(X); return x < 43 && z < f(x) && z > b(x) && Math.abs(y - Y(x)) < 1.3; });
        k.paint("tome", (x, y, z) => z < f(x) + 2 && Math.abs(y - Y(x) + 5.4) < 1.6 && (x > 44 || z < b(x) - 1.4) ? "gold" : null);
        k.paint("wing", (x, y, z) => z < b(x) + 2.4 || x > 40.6 ? "gold" : x > 9 && x < 36 && [-53.6, -58, -62.4].some(q => Math.abs(z - q + x * 0.1) < 1) ? "page" : null);
        k.side("gold", [[-44, 36], [-47, 48], [-74, 48], [-70, 40], [-56, 36]], [0, 1.8]); k.tube("ink", [[28, 46, -58], [28, 51, -58]], 1.4); k.tube("ink", [[9, 36, -48], [9, 43, -54]], 1.6);
      }
      k.box("gem", [0, 2.6], [31, 34.6], [-58, -55]);
      // 後ろ：むき出しのモーターと排気管
      k.cyl("steel", "x", [25, -52], 6, [0, 13]); k.paint("steel", (x) => Math.floor(x / 2) % 2 ? "ink" : null); k.cyl("gold", "x", [25, -52], 3.6, [13, 14.6]); k.tube("chrome", [[8, 26, -56], [10, 28, -68]], 2.2);
      buggy(k, P, "boot", "steel", "ink");
    },
    decal(d) {
      d.side((g) => {      // 横腹：白い面を金の太いふちで囲い、すそに黒白のしま。まん中に、金の円と重ねた四角の紋
        g.poly("gold", [[17, 11], [10.6, 24.4], [-20, 31.6], [-26, 30], [-24, 12]]); g.poly("main", [[14.4, 12.6], [9.2, 22.8], [-20, 29.6], [-24.2, 28.4], [-22.6, 13.4]]);
        g.poly("ink", [[14.4, 12.6], [12.8, 15.8], [-22.9, 16.6], [-22.6, 13.4]]); g.line("main", [[15, 14.4], [-24, 15.2]], 0.8); g.line("gold", [[13, 16.2], [-23, 17]], 0.9);
        const c = [-6, 22]; g.circle("gold", c, 5); g.circle("main", c, 4);
        for (const [a, b] of [[0, 3.9], [2.8, 2.8]]) { const q = a ? [[a, b], [b, -a], [-a, -b], [-b, a]] : [[0, b], [b, 0], [0, -b], [-b, 0]]; g.line("gold", [...q, q[0]].map(([u, v]) => [c[0] + u, c[1] + v]), 0.7); } g.circle("gold", c, 0.9);
        g.line("gold", [[1.6, 19], [3, 21.4], [2, 24]], 0.8); g.line("gold", [[-14, 19], [-15.6, 22.6], [-14, 26.2]], 0.8); g.line("gold", [[-17.8, 19], [-19.6, 23], [-17.8, 27]], 0.8);
      });
    },
  };

  // ===== ライトニングプリンセス：桜色のバギー。横腹の大きな稲妻、稲妻の形の羽、すそのように広がる後ろのカバー =====
  M.lightningprincess = {
    cockpit: 13, roofMin: 60, hub: "white", spoke: true, sheetHalf: 6, sheetW: 18,
    palette: { main: "#f08cb8", deep: "#d9508f", volt: "#ffdc2e", ivory: "#fff4f0", glass: "#0b0c10", shine: "#3b4252", white: "#ffe25a", ink: "#2c2566", chassis: "#2f2a4a", lens: "#fff7c0", steel: "#c9cede" },
    build(k, P) {
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);
      const pod = [[60, 0, 4, 12, 17], [50, 0, 9.6, 11, 22], [28, 0, 13.6, 10, 29], [12, 0, 15, 10, 33], [-8, 0, 15, 10, 34], [-28, 0, 14, 12, 36], [-46, 0, 11, 24, 35]];
      cowl(k, "main", pod, 2.6, 0.4);
      // 横の平らな箱：大きな稲妻を描く面
      k.side("main", [[21, 12], [15, 26], [-20, 33], [-27, 30], [-25, 13]], [13, 27]); k.side("ink", [[22, 13.4], [17.4, 24], [15, 24], [19.4, 13.4]], [15, 25.4]);
      // 操縦席：なめらかな黒いガラスで、すっぽりおおう
      const dome = [[27, 0, 4, 25, 30.6], [18, 0, 9.4, 27, 36.4], [6, 0, 12.4, 29, 43], [-7, 0, 12.8, 31, 47], [-20, 0, 11.4, 33, 47.4], [-34, 0, 8, 35, 45]];
      cowl(k, "glass", dome, 2.4, 0.6);
      k.paint("glass", (x, y, z, X) => { const v = at(dome, z); if (!v) return null; const u = X / v[2]; return u < -0.42 && u > -0.6 && z > -14 && z < 16 ? "shine" : null; });
      // 丸いライト：ドアミラーの位置に、小さく
      k.tube("ink", [[13, 33, 6], [20, 35, 3]], 1.2); k.cyl("ink", "z", [22, 36], 3.5, [0, 4]); k.cyl("lens", "z", [22, 36], 3.5, [4, 6]);
      // すそ：後ろへ広がる2段のカバー。ふちはジグザグの白
      const tiers = [[[-22, 0, 13, 33, 39], [-40, 0, 19, 30, 42]], [[-36, 0, 14, 34, 42], [-58, 0, 22, 32, 45]]];
      tiers.forEach((t, i) => { const m = i ? "deep" : "main", z1 = t[1][0]; k.fill(m, [-24, 24, 28, 46, z1, t[0][0]], (X, y, z) => { const v = at(t, z); if (!v) return false; const u = Math.abs(X) / v[2], top = v[4] - 8 * Math.pow(u, 2.4); return u < 1 && y < top && y > top - 3.4 && z > z1 + Math.abs(((X + 60) % 8) - 4) * 1.1; }); k.paint(m, (x, y, z) => { const v = at(t, z); if (!v || x > v[2]) return null; const top = v[4] - 8 * Math.pow(x / v[2], 2.4); return y < top + 1 && y > top - 4.4 && z < z1 + 2.8 + Math.abs(((x + 60) % 8) - 4) * 1.1 ? "ivory" : null; }); });
      // 羽：左右それぞれが、折れた大きな稲妻1本
      const inside = (Q, a, b) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [xi, yi] = Q[i], [xj, yj] = Q[j]; if (yi > b !== yj > b && a < (xj - xi) * (b - yi) / (yj - yi) + xi) c = !c; } return c; };
      const WING = [[1, -44], [23, -56], [17, -42.6], [47, -70], [46.6, -73], [23, -63.4], [29, -77.6], [1, -58]], y0 = (x) => 50 + x * 0.1;
      k.fill("volt", [-46, 46, 47, 57, -78, -40], (X, y, z) => { const x = Math.abs(X); return Math.abs(y - y0(x)) < 1.6 && inside(WING, x, z); });
      k.tube("ink", [[8, 38, -46], [8, 49, -53]], 1.6);
      // 後ろ：むき出しのモーターと排気管
      k.cyl("steel", "x", [25, -52], 6, [0, 13]); k.paint("steel", (x) => Math.floor(x / 2) % 2 ? "ink" : null); k.cyl("volt", "x", [25, -52], 3.6, [13, 14.6]); k.tube("chrome", [[8, 26, -56], [10, 28, -68]], 2.2);
      buggy(k, P, "ivory", "volt", "ink");
    },
    decal(d) {

      const bolt = (g, Q) => { g.line("ink", [...Q, Q[0], Q[1]], 3.2); g.poly("volt", Q); };
      d.side((g) => bolt(g, [[17, 15], [0, 25.6], [1.6, 21.4], [-24, 31.6], [-9, 19.6], [-10.4, 23], [4, 13.6], [2.6, 17]]));
      bolt(d.top, [[0, 57], [6.4, 38], [2, 39.4], [6, 20], [-6, 42], [-1.6, 41]]);
    },
  };

  // ===== 番号の割り当て：0〜25は、もとの形を土台にした新しいマシン。26〜31は新作 =====
  const ID = ["vortex", "wolf", "eagle", "hyperlaser", "boltrunner", "icewyvern", "flamewyvern", "stormwyvern", "overlord", "solarflare", "meteorstrike", "ironbullet", "crimsonwaltz", "wyvernex1", "wyvernex2", "wyvernex3", "boltrunnerex", "vanguard", "maverick", "stinger", "heavyhitter", "deserthopper", "skyraider", "phalanx", "holywyvern", "blazer", "morphoveil", "peregrine", "grenze", "highroll", "parasiteexpress", "lightningprincess"];
  ID.map(n => M[n]).forEach((m, i) => { M[i] = m; delete M[ID[i]]; }); delete G.remake;
})(typeof window !== "undefined" ? window.GAME : globalThis.GAME);
