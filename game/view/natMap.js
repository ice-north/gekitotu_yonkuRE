// game/view/natMap.js - 全国大会の会場の地図の中身：その年のコースの模型・大スタンド・ひかえ室・応援席・門、動く物（気球と飛行船）。描くのは view/townMap.js
(function (G) {
  const RED = "#d8323a", WHITE = "#f6f4ec", BLUE = "#2a5fc0", GOLD = "#f0b828", SUIT = [RED, "#f08a24", GOLD, "#2f9a58", BLUE, "#8a48b8", "#e07aa8"], SK = ["#e8b98f", "#c98f62", "#f0c9a5"], S = 0.082, FX = 3, FZ = -3.4;
  // course＝その年のコースの名前。年がかわったら、作り直す
  G.NAT_MAP = (course) => ({
    get PL() { return G.NAT_PLACE; }, name: "ゲキトツ杯 会場", start: "gate", tall: { field: 1.1, gate: 3, pit: 2, stand: 2.6 }, sea: () => -99, hills: [[-22, -17, 6, 2.4], [22, -17, 6, 2.8]],
    N: { a: [-16, 9.6], b: [-5, 9.6], c: [3, 9.6], d: [15, 9.6], field: [3, 4.6], gate: [-16, 6.8], pit: [-5, 8.4], stand: [15, 8.6] }, E: "gate-a a-b b-pit b-c c-field c-d d-stand",
    ground({ B, box, grass, rnd, rr, tree, house, hill, onRoad, H, X0, X1, Z0, Z1 }) {
      for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
        const turf = Math.abs(x - FX) < 10.5 && z > -9 && z < 3, plaza = x > -20 && x < 21 && z > -13, h = plaza ? 0 : Math.round(hill(x, z) * 2) / 2, g0 = box.length; H[x + "," + z] = h; B(x, -1.2, z, 1, 1.2 + h, 1, turf ? (x + 40) % 4 < 2 ? "#74b45c" : "#68a852" : plaza ? (x >> 1) + (z >> 1) & 1 ? "#d2dae2" : "#b4c8dc" : rnd() < 0.5 ? "#86b862" : "#7cae5a"); if (!plaza) grass.push(g0);
        if (plaza || onRoad(x, z, 1.15)) continue; const q = rnd(); if (q < 0.3) tree(x, h, z, rr(0.7, 1.1), h > 1 ? 1 : 0); else if (q < 0.42 && z > -12) house(x, z);
      }
    },
    build({ at, b: B, l: L, ring, rnd }) {
      const one = (l) => l[rnd() * l.length | 0], fan = (x, y, z) => { const c = one(SUIT); B(x, y, z, 0.16, 0.2, 0.15, c); B(x, y + 0.2, z, 0.12, 0.12, 0.12, one(SK)); };
      // その年のコースを、そのままの形で小さく
      const tr = new G.Track3(G.courseOf(course)), n = 190; for (let i = 0; i < n; i++) { const s = i / n * tr.len, p = tr.at(s, 0), h = tr.lerpAt(tr.half, s) * S, f = tr.surface(s, 0), c = f === "dirt" ? "#b8946a" : f === "ice" ? "#bfe6f4" : f === "sand" ? "#e8d29a" : f === "wood" ? "#a87c50" : f === "steel" ? "#98a4b0" : f === "tatami" ? "#a9b464" : f === "stone" ? "#a8a29a" : "#3c4250", y = Math.max(0, p.y) * S * 1.3, len = tr.len / n * S * 1.35; B(FX + p.x * S, 0, FZ + p.z * S, h * 2 + 0.16, y + 0.05, len, i % 4 < 2 ? RED : WHITE, p.dir); B(FX + p.x * S, y > 0.2 ? y - 0.02 : 0, FZ + p.z * S, h * 2, 0.1, len, c, p.dir); }
      { const p = tr.at(0, 0); for (const u of [-1, 1]) B(FX + p.x * S, 0, FZ + p.z * S + u * 0.5, 0.1, 1.1, 0.1, WHITE); B(FX + p.x * S, 1, FZ + p.z * S, 0.12, 0.3, 1.2, RED); }
      // 奥の大スタンドと、大きな画面
      for (let j = 0; j < 6; j++) { B(FX, 0, -10.2 - j * 0.42, 24, 0.5 + j * 0.42, 0.42, j % 2 ? "#8fa3bc" : "#a4b6cb"); for (let i = 0; i < 70; i++) if (rnd() < 0.72) fan(FX - 11.8 + i * 0.34, 0.5 + j * 0.42, -10.2 - j * 0.42); } for (let i = 0; i < 12; i++) { B(FX - 11 + i * 2, 4.1, -12.2, 2, 0.12, 2.6, i % 2 ? WHITE : RED); if (i % 3 === 0) B(FX - 11 + i * 2, 0, -13.3, 0.16, 4.1, 0.16, "#dfe5ec"); }
      B(FX, 4.3, -13, 7, 2.6, 0.3, "#121a30"); B(FX, 6.9, -13, 7.3, 0.16, 0.4, GOLD); L(FX, 5.1, -12.82, 5.4, 0.9, 0.03, "#ffd040"); for (let i = 0; i < 6; i++) L(FX - 2.4 + i * 0.96, 4.6, -12.82, 0.6, 0.2, 0.03, WHITE);
      // 門：赤と白の柱と、金の玉
      at("gate", (b, l) => { for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) b(s * 1.5, i * 0.44, 0, 0.6, 0.44, 0.6, i % 2 ? WHITE : RED); b(s * 1.5, 2.2, 0, 0.36, 0.36, 0.36, GOLD); } b(0, 1.7, 0, 2.6, 0.6, 0.2, BLUE); l(0, 1.86, 0.11, 1.9, 0.26, 0.03, "#ffe27a"); for (let i = 0; i < 9; i++) { const c = SUIT[i % 7]; b(-2.6 + (i % 3) * 0.4, 0, 0.9 + (i / 3 | 0) * 0.4, 0.16, 0.24, 0.15, c); b(-2.6 + (i % 3) * 0.4, 0.24, 0.9 + (i / 3 | 0) * 0.4, 0.12, 0.12, 0.12, SK[i % 3]); } });
      // ひかえ室：色ちがいの大きなテントが3つ
      at("pit", (b, l) => { [RED, GOLD, BLUE].forEach((c, i) => { const x = -1.7 + i * 1.7; for (const u of [-0.6, 0.6]) for (const v of [-0.5, 0.5]) b(x + u, 0, v - 0.2, 0.07, 1, 0.07, "#dfe5ec"); b(x, 1, -0.2, 1.5, 0.14, 1.3, c); b(x, 1.14, -0.2, 1, 0.16, 0.8, WHITE); b(x, 1.3, -0.2, 0.5, 0.18, 0.4, c); b(x, 0, -0.2, 1, 0.4, 0.5, "#6a7280"); b(x, 0.4, -0.2, 0.34, 0.14, 0.24, SUIT[(i * 2 + 3) % 7]); l(x, 0.86, 0.3, 0.8, 0.06, 0.05, "#fff2cc"); }); });
      // 応援席：段々の席と、大きな町の旗
      at("stand", (b) => { for (let j = 0; j < 4; j++) { b(0, 0, 0.5 - j * 0.5, 4.6, 0.3 + j * 0.34, 0.5, j % 2 ? "#8fa3bc" : "#a4b6cb"); for (let i = 0; i < 13; i++) if (rnd() < 0.85) { b(-2.1 + i * 0.35, 0.3 + j * 0.34, 0.5 - j * 0.5, 0.17, 0.22, 0.16, one(SUIT)); b(-2.1 + i * 0.35, 0.52 + j * 0.34, 0.5 - j * 0.5, 0.13, 0.13, 0.13, one(SK)); } } for (const u of [-2.1, 2.1]) { b(u, 0, -1.4, 0.1, 3, 0.1, "#dfe5ec"); b(u + 0.55, 2.1, -1.4, 1, 0.8, 0.05, u < 0 ? RED : BLUE); b(u + 0.55, 2.35, -1.36, 0.3, 0.3, 0.05, GOLD); } });
      // のぼり旗の列と、屋台
      for (let i = 0; i < 22; i++) { const x = -18.5 + i * 1.8; if (Math.abs(x + 16) < 1.6 || Math.abs(x + 5) < 1.2 || Math.abs(x - 3) < 1 || Math.abs(x - 15) < 1.4) continue; B(x, 0, 11.2, 0.07, 1.4, 0.07, "#dfe5ec"); B(x + 0.2, 0.5, 11.2, 0.34, 0.86, 0.04, SUIT[i % 7]); } for (let i = 0; i < 6; i++) { const x = -13 + i * 1.3; B(x, 0, 2.6, 1, 0.5, 0.6, "#c89a64"); B(x, 0.5, 2.9, 0.06, 0.6, 0.06, WHITE); B(x, 1.06, 2.6, 1.2, 0.12, 1, SUIT[i]); L(x, 0.95, 3.02, 0.3, 0.14, 0.1, "#ff8a5a"); }
      B(-12, 0, -3, 2.6, 0.14, 1.8, RED); B(-12, 0.14, -3.2, 0.8, 0.8, 0.7, GOLD); B(-12.8, 0.14, -3.2, 0.8, 0.55, 0.7, "#c8ccd4"); B(-11.2, 0.14, -3.2, 0.8, 0.4, 0.7, "#b87a48"); for (const [w, y, h] of [[0.4, 0.94, 0.12], [0.14, 1.06, 0.26], [0.5, 1.32, 0.34], [0.6, 1.66, 0.1]]) L(-12, y, -3.2, w, h, w, "#ffc838");      // 表彰台と優勝カップ
    },
    // 動く物：色とりどりの気球と、飛行船
    toys({ T, scene, unit, mat }) {
      const put = (g, x, y, z, w, h, d, c) => { const m = new T.Mesh(unit, mat(c, 0)); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = true; g.add(m); }, up = [[-14, -9, RED], [-19, 0, GOLD], [19.5, -6, "#2f9a58"]].map(([x, z, c], i) => { const g = new T.Group(); for (const [y, w, k] of [[0.9, 0.8, c], [1.35, 1.35, WHITE], [1.85, 1.6, c], [2.35, 1.3, WHITE], [2.75, 0.8, c]]) put(g, 0, y, 0, w, 0.48, w, k); put(g, 0, 0, 0, 0.46, 0.34, 0.46, "#a87848"); for (const u of [-0.2, 0.2]) put(g, u, 0.45, 0, 0.03, 0.6, 0.03, "#6b4a2e"); scene.add(g); return [g, x, z, i]; });
      const ship = new T.Group(); for (let i = 0; i < 7; i++) { const w = 1.3 * Math.sin((i + 0.5) / 7 * Math.PI) ** 0.6; put(ship, (i - 3) * 0.5, 0, 0, 0.52, w, w, i % 3 === 0 ? RED : WHITE); } put(ship, 0, -0.8, 0, 1, 0.3, 0.5, "#59606a"); put(ship, -1.8, 0.3, 0, 0.5, 1, 0.1, BLUE); put(ship, -1.8, 0, 0, 0.5, 0.1, 1.4, BLUE); scene.add(ship);
      return (t) => { for (const [g, x, z, i] of up) g.position.set(x + Math.sin(t * 0.2 + i) * 0.5, 2.4 + i * 0.5 + Math.sin(t * 0.5 + i * 2) * 0.4, z); const a = t * 0.09; ship.position.set(FX + Math.cos(a) * 14, 7, -7 + Math.sin(a) * 4); ship.rotation.y = -a - Math.PI / 2; };
    },
  });
})(window.GAME);
