// game/data/carModels4.js - carModels〜3 の形を土台に、一部の部品・色・模様・名前を変えたマシン
// remake(新しい id, 土台の id, { palette, skip:[使わない共通部品], edit(k, P)＝形ができたあとの足し引き, decal(d) })
(function (G) {
  const M = G.CAR_MODELS, none = () => {};
  function remake(id, base, o) {
    const B = M[base], skip = o.skip || [];
    M[id] = Object.assign({}, B, o.set, {
      palette: Object.assign({}, B.palette, o.palette), decal: o.decal,
      build(k, P) { B.build(k, Object.assign({}, P, Object.fromEntries(skip.map(n => [n, none])))); o.edit(k, P); },
    });
  }

  G.remake = remake;                                         // carModels5.js からも使う

  // ===== ヘビーヒッター：押し合いに強い。青い車体に白い張り出し、太い綱の前バンパー、低くて大きい2段の羽 =====
  remake("heavyhitter", 20, {
    skip: ["wing", "shock"], set: { hub: "silver", sheetHalf: 6 },
    palette: { main: "#1b4fae", sub: "#f1f1ee", yellow: "#f2b01e", silver: "#c3c8d0", rope: "#fbf7ea", ropeD: "#c9b98e", navy: "#14285f", red: "#cf2030", gold: "#f6c531" },
    edit(k, P) {
      // 綱：前いっぱいの太い棒に、ななめのより目
      k.tube("rope", [[0, 17, 59], [16, 17, 58.4], [30, 17, 55.4]], 4.6);
      k.paint("rope", (x, y, z, X) => ((X + y * 0.9 + 200) % 7) < 2 ? "ropeD" : null);
      k.box("black", [6, 10], [10, 14], [44, 57]);
      k.box("gold", [0, 5], [21, 24], [54, 58]);
      // 前のダンパーは短く、太く
      P.shock(k, [15, 21, 38], [15.5, 33, 37], "chrome", "red", 3.2);
      // 低い2段の羽
      P.wing(k, "sub", [-40, 40], [-68, 44], 30, { end: "red", up: 6, down: 5, stay: false });
      k.side("main", [[-54, 49], [-68, 52], [-68, 54.2], [-54, 51.2]], [0, 28]); k.box("red", [28, 30.6], [44, 54], [-68, -54]);
      k.paint("main", (x, y, z) => z > 44 ? "sub" : null);
    },
    decal(d) {
      d.top.box("navy", [-9.6, 14.6], [9.6, 18], 0.6); d.top.circle("red", [0, 31], 7.4); d.top.text("sub", "1", [0, 31], 9.4);
      d.wing.line("gold", [[-26, -47], [26, -47]], 1.6);
      d.side((g) => {      // 化粧まわしのような、金のふちの幕と、ふさ
        g.poly("gold", [[4, 11], [-2, 24], [-31, 35], [-43, 32], [-41, 13]]); g.poly("navy", [[1.6, 12.6], [-3.4, 22.6], [-31, 33], [-41, 30.6], [-39.4, 14.6]]);
        for (let i = 0; i < 4; i++) g.line("red", [[-6 - i * 8, 13.4], [-6 - i * 8, 18.4]], 2.2);
        g.circle("sub", [-23, 24], 4.6); g.circle("red", [-23, 24], 3);
      });
    },
  });

  // ===== モルフォヴェイル（27台目の新作。元の車の置きかえではない）：ひらひら曲がる。白い車体。前の2枚と後ろの4枚の羽は、モルフォ蝶の光る青に黒いふち。横の羽の窓は、白→うす緑→ふじ→桃 =====
  remake("morphoveil", 12, {
    skip: ["frontShock"], set: { hub: "silver" },
    palette: { main: "#f1ecf6", canopy: "#0d0e14", ink: "#17101f", orange: "#1669e0", yellow: "#1669e0", silver: "#cdd6e4", tip: "#6f4fd8", white: "#f1ecf6", plum: "#2a1f86", lilac: "#7f9cf0", violet: "#2b2f9e", olive: "#17101f", pink: "#6f4fd8", gold: "#d9ab44", deep: "#1433a6", blue: "#1669e0", shine: "#3fb4ff", mint: "#8fdccb", wist: "#b99be4", rosy: "#e58ac8" },
    edit(k, P) {
      // もとの羽根を外して、前後2枚ずつの羽にする。前の羽は高く広く、後ろの羽は低く、先が細くのびる
      k.fill(null, [-48, 48, 28, 60, -66, -34], (x, y, z) => Math.abs(x) > 12.2 && y > 32 && z < -43.5 || Math.abs(x) > 23.5 && y > 32);
      const wing = (f) => k.fill("main", [-46, 46, 30, 57, -78, -26], (X, y, z) => f(Math.abs(X), y, z));
      const fore = (x) => -54 - Math.max(0, x - 8) * 0.12 + (x > 38 ? (x - 38) * 2 : 0), hind = (x) => x > 25 && x < 31.4 ? -77 : -66 - Math.sin((x - 6) / 30 * 3.1) * 3 + (x > 32 ? (x - 32) * 1.6 : 0);
      wing((x, y, z) => x > 8 && x < 44 && Math.abs(y - (44 + (x - 8) * 0.3)) < 1.4 && z < -34 - (x - 8) * 0.12 && z > fore(x));
      wing((x, y, z) => x > 6 && x < 36 && Math.abs(y - (38 + (x - 6) * 0.1)) < 1.4 && z < -46 && z > hind(x));
      k.tube("ink", [[10, 34, -40], [10, 44, -44]], 1.8); k.tube("ink", [[9, 34, -46], [9, 39, -56]], 1.8);
      // 羽のもよう：一面の光る青。根もとはこい青で、ななめに明るい帯が走る。黒い太いふちに、小さな白い点
      const sheen = (x, z) => { const q = x + z * 0.55 + 40; return x < 13 ? "deep" : Math.abs((q % 17 + 17) % 17 - 8.5) < 2.6 ? "shine" : "blue"; };
      k.paint("main", (x, y, z) => {
        if (z > -33.5 || x < 7) return null;
        if (y > 42.6 + (x - 8) * 0.3 - 0.4 && z > -61) { if (x > 38 || z < fore(x) + 4.4) return x > 39.6 && x < 42 && Math.abs(z + 50) < 1.2 || z < fore(x) + 3 && z > fore(x) + 0.6 && x > 14 && x < 36 && Math.floor(x / 2) % 4 === 0 ? "white" : "ink"; return sheen(x, z); }
        if (z < -46 && y > 36) { const e = z < hind(x) + 4 || x > 32; return e ? (z < hind(x) + 3 && z > hind(x) + 0.8 && Math.floor(x / 2) % 4 === 1 && x < 32 ? "white" : "ink") : sheen(x + 5, z); }
        return null;
      });
      // 車体のすじ：前から後ろへ、細くなる黒い線
      k.paint("main", (x, y, z) => z < 44 && z > -30 && y > 26 && Math.abs(x - 11.4 - (30 - z) * 0.02) < 1 ? "ink" : z > 41.4 ? "ink" : null);
      // 鼻先から窓の横へ、こい紫 → ふじ色 → 白へ、ぼかすように移る
      k.paint("main", (x, y, z, X) => { const t = z + ((Math.floor(X / 2) + Math.floor(y / 2)) % 2 ? 2.4 : -2.4); return z > -20 && y > 13 && x < 20.4 ? (t > 24 ? "violet" : t > 10 ? "lilac" : null) : null; });
      // 前のウイング：正面から見ると、左右へ開いた蝶の形。上の大きな羽と、下の小さな羽。面は、タイヤの前にそって後ろへ倒れる
      k.fill(null, [-48, 48, 6, 22, 51, 63], () => true);                                       // 共通のバンパーの棒は使わない
      const lean = (y) => 40 + Math.sqrt(430 - (y - 14) ** 2) + 0.9;
      const hi = (x) => Math.min(20 + (x - 3) * 0.32, 30.5 - Math.max(0, x - 37) ** 2 * 0.14), lo = (x) => x < 30 ? 14.6 + (x - 3) * 0.08 : 16.8 + (x - 30) * 0.34;       // 上の羽の、上と下のふち
      const hi2 = (x) => 14.8 - Math.max(0, x - 21) ** 2 * 0.09, lo2 = (x) => 5.4 + (x - 17) ** 2 * 0.034;                                                              // 下の羽
      k.fill("blue", [-46, 46, 5, 33, 48, 63], (X, y, z) => { const x = Math.abs(X), c = Math.min(62, lean(y)); return x > 1.5 && Math.abs(z - c) < 1.5 && (y < hi(x) && y > lo(x) || y < hi2(x) && y > lo2(x)); });
      k.paint("blue", (x, y, z) => {
        if (z < 48 || y > 33 || z < lean(y) - 4) return null;
        const up = y > lo(x) - 0.4, t = up ? hi(x) : hi2(x), u = up ? lo(x) : lo2(x);
        if (x < 4) return "ink";
        if (t - y < 2 || y - u < (up ? (x > 20 ? 1.8 : 0) : 2) || up && x > 41) return up && t - y < 2 && x > 16 && Math.floor(x / 2) % 4 === 0 ? "white" : "ink";
        return x < 12 ? "deep" : Math.abs((x + y * 0.8) % 15 - 7) < 2.4 ? "shine" : "blue";
      });
      k.tube("ink", [[0, 21, 42], [0, 18, 54], [0, 15, 61]], 2.8);                              // 羽をつなぐ、細い胴
    },
    decal(d) {
      d.side((g) => {      // 羽の窓：黒い地を、すじで4つに区切る。前から後ろへ、白・うす緑・ふじ・桃
        g.poly("ink", [[14, 13], [6, 27], [-10, 33], [-40, 34], [-42, 13]]);
        g.poly("main", [[9, 15], [4, 24.4], [-6, 28.4], [-4, 15]]); g.poly("mint", [[-7, 15], [-9, 28.8], [-19, 30], [-15, 15]]); g.poly("wist", [[-18, 15], [-22, 30], [-30, 30.4], [-25, 15]]); g.poly("rosy", [[-28, 15], [-33, 30], [-38, 30], [-38, 15]]);
        for (const [z, y] of [[4.6, 26], [-1.4, 28.4], [-8, 30.8], [-15, 31.7], [-22, 32.1], [-29, 32.4], [-35.6, 32.4]]) g.circle("white", [z, y], 0.85);
      });
    },
  });

  // ===== フレイムワイバーン（出足とブースト）：後ろの2つの盛り上がりが、先へ行くほど炎の色に燃える =====
  remake("flamewyvern", 6, {
    set: { hub: "silver", sheetHalf: 8 },
    palette: { main: "#cf1f2a", sub: "#cf1f2a", red: "#f07622", gold: "#f6c03a", silver: "#e6a82c", ink: "#2a0d12", deep: "#7a0f1c", orange: "#f07622" },
    edit(k) {
      // 盛り上がりの先を、オレンジから金へ。横に、後ろ向きの黒い切れこみ
      k.paint("main", (x, y, z) => {
        if (z > 52) return "gold"; if (y < 15.4 && z > -30) return "deep";
        if (z > -44 || x < 10 || y < 29) return null;
        const t = -z + Math.abs((y * 1.3 + x) % 7 - 3.5) * 1.8; return t > 70 ? "gold" : t > 61 ? "orange" : null;
      });
      for (const z of [-30, -36, -42]) k.paint("main", (x, y, w) => x > 18.6 && y > 34.6 && y < 40.6 && Math.abs(w - z + (y - 37) * 0.5) < 1 ? "ink" : null);
    },
    decal(d) {
      // 尾羽：根もとが細く、先がふくらんで、とがる1枚。a＝根もと、t＝向き、L＝長さ
      const plume = (g, a, t, L, w, m, eye) => { const u = [Math.cos(t), Math.sin(t)], v = [-u[1], u[0]], P = (p, q) => [a[0] + u[0] * p * L + v[0] * q * w, a[1] + u[1] * p * L + v[1] * q * w]; g.poly(m, [P(0, 0), P(0.35, 0.32), P(0.66, 0.5), P(0.84, 0.34), P(1, 0), P(0.84, -0.34), P(0.66, -0.5), P(0.35, -0.32)]); if (eye) { g.poly(eye, [P(0.4, 0), P(0.66, 0.24), P(0.9, 0), P(0.66, -0.24)]); } };
      for (const [q, L] of [[0.95, 17], [0.62, 21], [0.3, 24]]) for (const s of [1, -1]) plume(d.top, [0, 53], -Math.PI / 2 + s * q, L, 6, q > 0.5 && q < 0.9 ? "gold" : "orange", q > 0.5 && q < 0.9 ? "deep" : "gold");
      plume(d.top, [0, 53], -Math.PI / 2, 26, 6.4, "gold", "deep");
      for (const s of [1, -1]) plume(d.top, [s * 3.4, -6], -Math.PI / 2, 28, 5, "orange", "gold");
      d.side((g) => { const a = [24, 15]; [[3.02, 50, "deep", null], [2.9, 52, "orange", "gold"], [2.74, 50, "gold", "deep"], [2.56, 42, "orange", "gold"], [2.34, 30, "gold", "deep"]].forEach(([t, L, m, e]) => plume(g, a, t, L, 8, m, e)); });
    },
  });
})(typeof window !== "undefined" ? window.GAME : globalThis.GAME);
