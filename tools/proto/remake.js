// tools/proto/remake.js - 今あるマシンの形を土台に、一部の部品・色・模様・名前を変えた試作（まだゲームからは読みこまない）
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

  G.remake = remake;                                         // remake2.js からも使う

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

  // ===== モルフォヴェイル（27台目の新作。元の車の置きかえではない）：ひらひら曲がる。白い車体が前ほど紫に染まり、羽は白→うす緑→桃へ移る。6枚の羽根を大きなチョウの羽へ =====
  remake("morphoveil", 12, {
    skip: ["frontShock"], set: { hub: "silver" },
    palette: { main: "#f3eff8", canopy: "#6b3fb4", ink: "#2b1d42", orange: "#8a5ac6", yellow: "#8a5ac6", silver: "#cbb9ea", tip: "#e58ac8", white: "#f3eff8", mint: "#8fdccb", lilac: "#b99be4", violet: "#5d3a9c", olive: "#2b1d42", pink: "#e58ac8" },
    edit(k, P) {
      // もとの羽根を外して、前後2枚ずつの羽にする。前の羽は高く広く、後ろの羽は低く、先が細くのびる
      k.fill(null, [-48, 48, 28, 60, -66, -34], (x, y, z) => Math.abs(x) > 12.2 && y > 32 && z < -43.5 || Math.abs(x) > 23.5 && y > 32);
      const wing = (f) => k.fill("main", [-46, 46, 30, 57, -78, -26], (X, y, z) => f(Math.abs(X), y, z));
      const fore = (x) => -54 - Math.max(0, x - 8) * 0.12 + (x > 38 ? (x - 38) * 2 : 0), hind = (x) => x > 25 && x < 31.4 ? -77 : -66 - Math.sin((x - 6) / 30 * 3.1) * 3 + (x > 32 ? (x - 32) * 1.6 : 0);
      wing((x, y, z) => x > 8 && x < 44 && Math.abs(y - (44 + (x - 8) * 0.3)) < 1.4 && z < -34 - (x - 8) * 0.12 && z > fore(x));
      wing((x, y, z) => x > 6 && x < 36 && Math.abs(y - (38 + (x - 6) * 0.1)) < 1.4 && z < -46 && z > hind(x));
      k.tube("ink", [[10, 34, -40], [10, 44, -44]], 1.8); k.tube("ink", [[9, 34, -46], [9, 39, -56]], 1.8);
      // 羽のもよう：黒いふちと、太いすじ2本。根もとから先へ、白・うす緑・ふじ・桃と移る
      k.paint("main", (x, y, z) => {
        if (z > -33.5 || x < 7) return null;
        if (y > 42.6 + (x - 8) * 0.3 - 0.4 && z > -61) { if (x > 40 || z < fore(x) + 3.6) return "ink"; return Math.abs(x - 20) < 1.1 || Math.abs(x - 30) < 1.1 ? "ink" : x < 15 ? null : x < 25 ? "mint" : x < 34 ? "lilac" : "tip"; }
        if (z < -46 && y > 36) return x > 25 && x < 31.4 && z < -68 ? "ink" : z < hind(x) + 3 && !(x > 25 && x < 31.4) || x > 33 ? "ink" : z < -58 && z > -63 && x > 11 && x < 31 ? (Math.floor((x - 11) / 4) % 2 ? "mint" : "tip") : x > 20 ? "lilac" : x > 12 ? "mint" : null;
        return null;
      });
      // 車体のすじ：前から後ろへ、細くなる黒い線
      k.paint("main", (x, y, z) => z < 44 && z > -30 && y > 26 && Math.abs(x - 11.4 - (30 - z) * 0.02) < 1 ? "ink" : z > 41.4 ? "ink" : null);
      // 鼻先から窓の横へ、こい紫 → ふじ色 → 白へ、ぼかすように移る
      k.paint("main", (x, y, z, X) => { const t = z + ((Math.floor(X / 2) + Math.floor(y / 2)) % 2 ? 2.4 : -2.4); return z > -20 && y > 13 && x < 20.4 ? (t > 24 ? "violet" : t > 10 ? "lilac" : null) : null; });
      // 前：細い2本の触角のようなパイプのガード
      k.tube("ink", [[7, 18, 46], [12, 19, 56], [26, 22, 60]], 1.3); k.ball("orange", [26, 22, 60], 2.4);
    },
    decal(d) {
      d.side((g) => {      // 羽の窓：黒い地に、黄色い区切り
        g.poly("ink", [[14, 13], [6, 27], [-10, 33], [-40, 34], [-42, 14]]);
        g.poly("main", [[9, 15], [4, 25], [-6, 29.6], [-4, 15]]); g.poly("mint", [[-7, 15], [-9, 30], [-19, 31.4], [-15, 15]]); g.poly("lilac", [[-18, 15], [-22, 31.4], [-30, 31.6], [-25, 15]]); g.poly("tip", [[-28, 15], [-33, 31], [-38, 31], [-38, 15]]);
        g.circle("main", [-35, 20], 2.4);
      });
    },
  });

  // ===== レッドフェニックス：火をふくブースト。赤い車体に、金とだいだいの尾羽。2本の角を、火を吹く筒の束に =====
  remake("redphoenix", 6, {
    skip: ["shock"], set: { hub: "silver", sheetHalf: 8 },
    palette: { main: "#cf1f2a", sub: "#cf1f2a", glass: "#3a1016", red: "#f07622", gold: "#f6c03a", silver: "#e6a82c", ink: "#2a0d12", deep: "#7a0f1c", orange: "#f07622" },
    edit(k, P) {
      // 角を、赤い筒3本ずつの束に。口は金のふちで、中は黒い
      k.fill(null, [-30, 30, 26, 57, -78, -47], (x, y, z) => Math.abs(x) > 9 && y > 28);
      for (const [x, y, z] of [[12, 41, -70], [19.6, 41, -66], [15.8, 47.6, -62]]) { k.cyl("red", "z", [x, y], 3.7, [z, -34]); k.cyl("gold", "z", [x, y], 4.2, [z, z + 4]); k.cyl("ink", "z", [x, y], 2.3, [z - 1, z + 2.4]); k.cyl("gold", "z", [x, y], 4, [-46, -43]); }
      k.box("ink", [10, 21], [34, 38], [-54, -40]);
      P.shock(k, [23, 20, -48], [21, 34, -44], "metal", "gold", 2.2);
      // 鼻先に金のふち、前に短い2本の筒ライト
      k.paint("main", (x, y, z) => z > 52 ? "gold" : y < 15.4 && z > -30 ? "deep" : null);
      k.box("ink", [10, 14], [22, 27], [38, 44]); k.cyl("red", "z", [13, 29], 3.5, [36, 44]); k.cyl("gold", "z", [13, 29], 3.5, [44, 46]);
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
