// game/view/venues/pier.js - 港町のコンテナ埠頭。岸壁の向こうに海と貨物船、ガントリークレーン、積まれたコンテナの迷路
(function (G) {
  const BOX = ["#c23f2e", "#2f6ca8", "#e0a02c", "#3f8a68", "#d8dcdc", "#7a4c8c", "#d86f2c", "#3a98a8"], IRON = "#59626e", DK = "#262a31", RED = "#d8482f";
  const quay = (tr) => tr.def.sea * (tr.def.scale || 1);
  G.VENUES.pier = {
    jp: "コンテナ埠頭", sky: "#a6cde2", sun: "#fff0d2", sunI: 3.1, hemi: ["#d6e8f4", "#8a8a84", 1.15], dir: [-0.62, 1, 0.42], fog: [62, 185], env3: ["#8fb4c8", "#fff4dc", "#74808a"], dust: 0.8,
    ground: ["#a9aba8", "#b4b6b2", "#9b9e9c"], grass: 0, isle: ["#8a8f96", "#f0c838"], side: "#6c7480", post: "#59626e", rough: 0.8, env: 0.5,
    line: { c: "#f0c838", w: 0.26, in: 0.1, on: ["steel", "concrete"], dash: true }, pipe: ["#f3f1ea", "#d8482f", "#2f6ca8", "#262a31"],
    // 岸壁より奥は海
    hills: ({ tr, noise }) => (x, z) => z < quay(tr) ? -3 : noise(x * 0.06, z * 0.06) * 0.16 - 0.06,
    dry: (p) => p.y > -0.5,
    // 鉄板：つなぎ目と、すべり止めのしま。コンクリート：つなぎ目とタイヤのあと
    road(c, s, lat, half, tr) { const u = tr.surface(s, lat); if (u === "steel") { c.r *= 0.86; c.g *= 0.95; c.b *= 1.1; if (Math.abs((s / 6) % 1 - 0.5) > 0.48 || Math.abs(Math.abs(lat) - 1.7) < 0.07) c.multiplyScalar(0.5); else if (((s * 1.7 + lat * 1.7) % 1 + 1) % 1 < 0.22) c.multiplyScalar(1.15); } else if (Math.abs((s / 8) % 1 - 0.5) > 0.488) c.multiplyScalar(0.66); else if (Math.abs(Math.abs(lat) - 2.2) < 0.45) c.multiplyScalar(0.9); },
    // 置き場の白線の四角
    paint(c, x, z, y) { if (y < -0.6) { c.setRGB(0.1, 0.14, 0.16); return; } const a = (x / 16 % 1 + 1) % 1, b = (z / 9 % 1 + 1) % 1; if (Math.abs(a - 0.5) > 0.485 || Math.abs(b - 0.5) > 0.475) c.multiplyScalar(0.8); },
    dress(k) {
      const { T, tr, root, r, box, group, clear, nearest, tick, x0, x1, z0, z1, glow } = k, Q = quay(tr), used = [], lit = [], night = this.sunI < 1.6;
      k.stand();
      G.makeSea(k, () => Q + 8.5, this.sky, this.seaCol || [".1, .36, .42", ".03, .17, .28", ".9, .92, .9", ".8, .88, .9"]);
      // 岸壁のふち：黄色と黒の車止め、防舷材（古タイヤ）、係船柱
      for (let x = x0 - 60, i = 0; x < x1 + 60; x += 3, i++) { box(i % 2 ? "#f0c838" : DK, x, 0.3, Q + 1, 3, 0.7, 0.9); box("#8d908e", x, -1.7, Q + 0.2, 3, 3.4, 1.4); if (i % 4 === 0) box(DK, x, -0.9, Q - 0.8, 1.7, 1.7, 0.7); if (i % 7 === 3) { box("#3a4048", x, 0.7, Q + 2.6, 0.9, 1.4, 0.9); box("#4a525c", x, 1.45, Q + 2.6, 1.4, 0.4, 1.2); } }
      const mats = {}, M = (c) => mats[c] || (mats[c] = new T.MeshStandardMaterial({ color: c, roughness: 0.7, envMapIntensity: 0.45 })), part = (g, c, x, y, z, a, b, d, rx, ry, rz) => { const m = new T.Mesh(new T.BoxGeometry(a, b, d), M(c)); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
      // コンテナ1つ：波板のしま、角の金具、とびら
      const can = (g, x, y, z, c, l) => { l = l || 11; g(c, x, y + 2.2, z, l, 4.3, 4.4); for (let i = 0; i < 8; i++) g(DK, x - l / 2 + (i + 0.5) * l / 8, y + 2.2, z, 0.12, 3.5, 4.46); for (const s of [-1, 1]) { g(DK, x + s * (l / 2 - 0.2), y + 2.2, z, 0.44, 4.4, 4.5); g("#c8ccd0", x + s * (l / 2 + 0.02), y + 2.2, z, 0.06, 3.6, 0.2); } g("#ffffff", x, y + 2.9, z + 2.24, l * 0.36, 0.7, 0.04); };
      // 貨物船：岸壁に横づけ。甲板にもコンテナ
      { const cx = (x0 + x1) / 2 + 6, z = Q - 13, g = group(cx, 0, z, 0), L = Math.min(118, x1 - x0); for (let i = 0; i < 12; i++) { const a = (i - 5.5) / 12, w = i === 0 ? 9 : i === 11 ? 5 : i === 10 ? 10 : 15; g("#7a2f28", a * L, 0.2, 0, L / 12 + 0.02, 2, w * 0.96); g("#27435e", a * L, 3.6, 0, L / 12 + 0.02, 5, w); g("#e8e4da", a * L, 6.3, 0, L / 12 + 0.02, 0.5, w + 0.2); }
        for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const n = 1 + (r() * 3 | 0); for (let h = 0; h < n; h++) can(g, -L * 0.24 + i * 12, 6.5 + h * 4.45, -3 + j * 4.9, BOX[r() * 8 | 0]); }
        g("#f0eee6", -L * 0.4, 13, 0, 8, 14, 12); for (let h = 0; h < 4; h++) for (const u of [-2.6, 0, 2.6]) g(night ? "#ffe0a0" : "#2a4a62", -L * 0.4 + u, 9 + h * 2.8, 6.06, 1.5, 1.2, 0.1); g("#f0eee6", -L * 0.4, 20.6, 0, 10, 1.4, 16); g(RED, -L * 0.45, 23, 0, 2.6, 5, 3.4); g("#f0eee6", -L * 0.45, 23.4, 0, 2.7, 1, 3.5); for (const u of [-0.45, 0.46]) g("#c8ccd0", u * L, 11, 0, 0.3, 9, 0.3); }
      // ガントリークレーン：岸壁に3台。荷をつった台車が、海と岸を行き来する
      const crane = (x, i) => {
        const g = group(x, 0, Q + 4.6, 0), c = [RED, "#2f6ca8", "#e0a02c"][i % 3]; for (const u of [-6, 6]) for (const v of [-3, 3]) { g(c, u, 11, v, 1, 22, 1); g(DK, u, 0.6, v, 1.8, 1.2, 2); } for (const v of [-3, 3]) { g(c, 0, 6.4, v, 13, 0.8, 0.8); g(c, 0, 22, v, 13, 1, 1); } for (const u of [-6, 6]) { g(c, u, 6.4, 0, 0.8, 0.8, 8); g(c, u, 14, 0, 0.6, 0.6, 12, 0, 0.9); }
        for (const u of [-1.7, 1.7]) g(c, u, 23, -8, 0.7, 1.1, 42); for (let j = 0; j < 9; j++) g(c, 0, 23, -27 + j * 4.8, 3.4, 0.4, 0.4); g(c, 0, 28, 0, 0.9, 10, 0.9); g(c, 0, 28.4, -10, 0.4, 0.4, 21, 0, -0.42); g("#e8ecee", 0, 24.8, 8, 5, 3, 5); used.push([x, Q + 4.6, 8]);
        const cab = new T.Group(); cab.position.set(x, 22, Q); part(cab, DK, 0, 0, 0, 3, 0.7, 2.4); part(cab, "#e8ecee", 2.6, -1.3, 0, 1.8, 2, 2); for (const u of [-1.1, 1.1]) part(cab, "#3a4048", u, -5, 0, 0.12, 10, 0.12).userData.live = 1; const load = new T.Group(); load.position.y = -10; part(load, "#f0c838", 0, 0, 0, 8, 0.6, 2.4); part(load, BOX[(i * 3 + 1) % 8], 0, -2.5, 0, 11, 4.3, 4.4); cab.add(load); root.add(cab);
        tick.push(t => { cab.position.z = Q - 9 + Math.sin(t * 0.22 + i * 2.1) * 12; load.rotation.y = Math.sin(t * 0.7 + i) * 0.05; }); lit.push(["#ff4030", x, 33.4, Q + 7, 0.7, 0.7, 0.7, 0, 2.4]); k.sound("motor", x, Q + 7, 48); if (!i) k.sound("backup", x, Q + 12, 40);
      };
      for (let i = 0; i < 3; i++) crane(x0 + (x1 - x0) * (0.14 + i * 0.36), i);
      // コンテナの壁：道のわきに、向きをそろえて積む。車をかくす高さまでは積まない
      const fits = (p, a, l, H) => { const c = Math.cos(a), s = Math.sin(a); for (const t of [-0.5, -0.17, 0.17, 0.5]) { const x = p.x + s * l * t, z = p.z + c * l * t, q = nearest(x, z); if (z < Q + 13 || q[1] - tr.half[q[0]] - tr.runoff < 2.9 || !clear(x, z, H, 2.3)) return false; } return !used.some(u => Math.hypot(u[0] - p.x, u[1] - p.z) < u[2] + 5 && !u[3]); };
      const yard = (x, z, a, big) => { const p = { x, z }, near = used.some(u => u[3] && Math.abs(u[0] - x) < (Math.abs(Math.sin(a) * 11.6) + Math.abs(Math.cos(a) * 5) + u[3]) / 2 && Math.abs(u[1] - z) < (Math.abs(Math.cos(a) * 11.6) + Math.abs(Math.sin(a) * 5) + u[4]) / 2); if (near) return; let n = 0; while (n < big && fits(p, a, 11, (n + 1) * 4.45)) n++; if (!n) return; used.push([x, z, 0, Math.abs(Math.sin(a) * 11.2) + Math.abs(Math.cos(a) * 4.6), Math.abs(Math.cos(a) * 11.2) + Math.abs(Math.sin(a) * 4.6)]); const m = Math.max(1, n - (r() * 1.6 | 0)), g = group(x, 0, z, a + Math.PI / 2); for (let i = 0; i < m; i++) can(g, 0, i * 4.45, 0, BOX[r() * 8 | 0]); };
      const sq = (a) => Math.round(a / (Math.PI / 2)) * Math.PI / 2;
      for (let s = 4; s < tr.len; s += 5.9) for (const sd of [-1, 1]) { const p = k.beside(s, sd, 3.2), a = sq(p.dir); if (s < 40 && sd * 1 > 0 && r() < 0.5) continue; yard(p.x, p.z, a, 3); }
      for (let i = 0; i < 420; i++) yard(x0 - 34 + r() * (x1 - x0 + 68), z0 + r() * (z1 - z0 + 44), r() < 0.7 ? Math.PI / 2 : 0, 4);
      k.crowd(22);
      const put = (n, H, w, f, pad) => { for (let i = 0, m = 0; i < 700 && m < n; i++) { const x = x0 - 18 + r() * (x1 - x0 + 36), z = z0 - 6 + r() * (z1 - z0 + 30), q = nearest(x, z); if (z < Q + 5 || q[1] - tr.half[q[0]] - tr.runoff < w + (pad || 0.8) || !clear(x, z, H, w) || used.some(u => u[3] ? Math.abs(u[0] - x) < u[3] / 2 + w && Math.abs(u[1] - z) < u[4] / 2 + w : Math.hypot(u[0] - x, u[1] - z) < u[2] + w)) continue; used.push([x, z, w]); f(group(x, 0, z, Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.3), m++, x, z); } };
      // フォークリフト・木箱・ドラム缶・巻いたロープ・かもめ・コーン
      put(4, 5, 3, (g, i) => { g("#e0a02c", 0, 1.3, -0.6, 2.6, 1.7, 4); g(DK, 0, 2.3, -2, 2.4, 1.2, 1.2); for (const u of [-1.1, 1.1]) { g(DK, u, 3.2, -0.6, 0.16, 3, 0.16); g(DK, u, 0.6, 0.9, 0.5, 1.2, 1.2); g(DK, u, 0.5, -1.8, 0.5, 1, 1); g("#8a9098", u * 0.5, 0.3, 3, 0.36, 0.14, 2.4); } g(DK, 0, 4.7, -0.6, 2.6, 0.2, 2.4); g("#59626e", 0, 2.4, 1.6, 1.6, 4.4, 0.2); g("#a5794a", 0, 1.3, 3.1, 2.4, 1.8, 2); });
      put(12, 3, 2, (g) => { g("#a5794a", 0, 0.9, 0, 2.4, 1.8, 2.2); g("#8a6036", 0, 0.9, 0, 2.5, 0.2, 2.3); if (r() < 0.6) g("#b88a56", 0.2, 2.5, 0, 1.8, 1.4, 1.7, 0.3); });
      put(12, 2.4, 1.6, (g, i) => { for (const [a, b] of [[-0.6, 0], [0.6, 0.2], [0, -0.9]]) { g(["#2f6ca8", "#c23f2e", "#3f8a68"][i % 3], a, 0.9, b, 1, 1.8, 1); g("#c8ccd0", a, 1.82, b, 0.8, 0.08, 0.8); } });
      put(8, 1.2, 1.3, (g) => { for (let i = 0; i < 8; i++) { const a = i * 0.785; g("#c8b48a", Math.cos(a) * 0.9, 0.3, Math.sin(a) * 0.9, 0.5, 0.6, 0.8, -a); } });
      const gull = Array.from({ length: 7 }, (_, i) => { const g = new T.Group(); part(g, "#f4f4f0", 0, 0, 0, 0.5, 0.4, 1.4); const w = [-1, 1].map(s => { const q = new T.Group(); part(q, "#dfe4e8", s * 0.9, 0, 0, 1.8, 0.1, 0.6); g.add(q); return q; }); root.add(g); return [g, w, i]; });
      tick.push(t => { for (const [g, w, i] of gull) { const a = t * (0.16 + i * 0.012) + i * 1.9, R = 26 + i * 5; g.position.set((x0 + x1) / 2 + Math.cos(a) * R * 1.4, 15 + Math.sin(t * 0.6 + i) * 2, Q - 6 + Math.sin(a) * R * 0.4); g.rotation.y = -a; w.forEach((q, j) => { q.rotation.z = (j ? 1 : -1) * Math.sin(t * 6 + i) * 0.45; }); } });
      // 照明塔：道のわき。夕方と夜は光る
      for (let i = 0, m = 0; i < tr.N && m < 9; i += Math.floor(tr.N / 9)) { const s = i * tr.ds; for (const sd of [-1, 1]) { const p = k.beside(s, sd, 1.4); if (p.z < Q + 3 || p.free < 1.1 || !clear(p.x, p.z, 9, 0.4) || used.some(u => u[3] && Math.abs(u[0] - p.x) < u[3] / 2 + 0.7 && Math.abs(u[1] - p.z) < u[4] / 2 + 0.7)) continue; box("#8a9098", p.x, 4.5, p.z, 0.3, 9, 0.3); box(DK, p.x, 9, p.z, 2, 0.8, 0.7); lit.push(["#fff2cc", p.x, 8.9, p.z + 0.4, 1.7, 0.6, 0.14, 0, night ? 3 : 1.3]); m++; break; } }
      glow(lit);
      // 横風の吹き流し
      for (const f of tr.winds) for (let s = f.s0 + 5; s < f.s0 + f.len; s += 15) { const p = k.beside(s, 1, 0.9), q = group(p.x, p.y, p.z, Math.atan2(f.x || 0, f.z || 0)); q("#f0eee6", 0, 2.2, 0, 0.14, 4.4, 0.14); for (let j = 0; j < 5; j++) q(j % 2 ? "#f4f1e6" : RED, 0, 4.1 - j * 0.1, 0.35 + j * 0.55, 0.7 - j * 0.08, 0.7 - j * 0.08, 0.56); }
    },
  };
})(window.GAME);
