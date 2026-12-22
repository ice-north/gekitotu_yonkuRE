// game/view/venues/gym.js - 夜の体育館。板張りの床にカーペットを敷いた特設コース。天井の照明の光だまり
(function (G) {
  const L = 27, light = (x, z) => { const a = x - Math.round(x / L) * L, b = z - Math.round(z / L) * L; return 0.74 + 0.6 * Math.exp(-(a * a + b * b) / 95); };
  G.VENUES.gym = {
    jp: "体育館", flat: true, sky: "#151a26", sun: "#fff1d8", sunI: 2.5, hemi: ["#aebfe0", "#6b5a48", 1.15], dir: [-0.28, 1, 0.3], fog: [52, 135], env3: ["#2a3346", "#fff3da", "#5a4226"], lamps: true, dust: 0.72,
    line: { c: "#f3f1ea", w: 0.22, in: 0.05, on: "carpet" }, ground: ["#c9a06c", "#cfa873", "#c29862"], isle: ["#3d62b0", "#f3f1ea"], side: "#b58a56", post: "#7a818e", light, grain: 0.86, grass: 0, rough: 0.9, env: 0.3, markers: false,
    pipe: ["#f3f1ea", "#e2462f", "#2fb4c4", "#1c2029"],
    // カーペット：つなぎ目と、走る向きの細い線
    road(c, s, lat, half, tr) { if (tr.surface(s, 0) !== "carpet") return; const seam = Math.abs((s / 9) % 1 - 0.5) > 0.488 || Math.abs(Math.abs(lat) - half * 0.52) < 0.1; if (seam) c.multiplyScalar(0.72); if (Math.floor(s / 9) % 2) c.multiplyScalar(1.09); },
    isleTop({ f, tr, box, group, r, h }) { for (let s = f.s0 + 5; s < f.s0 + f.len - 5; s += 4.4) { const q = tr.at(s, f.c), w = tr.isleAt(s).w, g = group(q.x, tr.lerpAt(tr.y, s) + h, q.z, q.dir); g("#f3f1ea", 0, 0.05, 0, w * 1.1, 0.1, 0.25); g("#e8b31e", 0, 0.45, 1.6, 0.5, 0.9, 0.5); g("#22252b", 0, 0.95, 1.6, 0.56, 0.12, 0.56); } },
    dress(k) {
      const { r, box, group, person, clear, x0, x1, z0, z1, SH, tr } = k, X0 = x0 - 26, X1 = x1 + 26, Z0 = z0 - 26, W = X1 - X0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, D = z1 + 30 - Z0;
      // コートの線（床の色とりどりの線）
      for (const [c, w, h, t] of [["#e9e6dc", W * 0.86, D * 0.8, 0.3], ["#d2462f", W * 0.62, D * 0.6, 0.22], ["#2f7fb8", W * 0.74, D * 0.3, 0.22]]) { for (const s of [-1, 1]) { box(c, cx, -0.045, cz + s * h / 2, w, 0.02, t); box(c, cx + s * w / 2, -0.045, cz, t, 0.02, h); } }
      // 奥の壁とステージ、左右の壁とギャラリー（手前はカメラがあるので作らない）
      const wall = (x, z, w, ry) => { const g = group(x, 0, z, ry); for (let i = 0; i < w / 4; i++) { const u = -w / 2 + (i + 0.5) * 4; g(i % 2 ? "#a87d4c" : "#b48856", u, 4, 0, 3.96, 8, 0.5); g("#cfc9ba", u, 13, -0.2, 4, 10, 0.4); } g("#6d4c2c", 0, 8.2, 0.2, w, 0.4, 0.9); for (let i = 0; i < w / 12; i++) { const u = -w / 2 + (i + 0.5) * 12; g("#26324a", u, 14, 0.1, 7, 4, 0.2); g("#8b93a2", u, 14, 0.25, 0.2, 4, 0.1); } };
      wall(cx, Z0, W, 0); wall(X0, cz, D, Math.PI / 2); wall(X1, cz, D, -Math.PI / 2);
      { const g = group(cx, 0, Z0 + 5, 0); g("#7a5230", 0, 1.7, 0, 58, 3.4, 9); g("#c4965f", 0, 3.45, 0, 58, 0.15, 9); for (let i = 0; i < 20; i++) g(i % 2 ? "#8e1f2a" : "#a32632", -28.5 + i * 3, 9.4, -3.6, 2.9, 11.6, 0.5); g("#8e1f2a", 0, 15.6, 3.6, 60, 2.6, 0.6); g("#e9b534", 0, 14.3, 3.7, 60, 0.3, 0.6); for (let i = 0; i < 7; i++) person(cx - 12 + i * 4, 3.5, Z0 + 6, 0, true); }
      // 観客席（段々）
      for (const [x, z, ry, w] of [[cx - W * 0.33, Z0 + 5, 0, W * 0.24], [cx + W * 0.33, Z0 + 5, 0, W * 0.24], [X0 + 5, cz, Math.PI / 2, D * 0.55], [X1 - 5, cz, -Math.PI / 2, D * 0.55]]) { const g = group(x, 0, z, ry); for (let i = 0; i < 4; i++) { g("#5b6679", 0, 0.6 + i * 1.3, 2.4 - i * 2, w, 1.2 + i * 0.02, 2); g("#2fb4c4", 0, 1.32 + i * 1.3, 2.4 - i * 2, w, 0.16, 1.2); for (let u = -w / 2 + 1.5; u < w / 2 - 1; u += 2.3) if (r() < 0.62) { const a = u + (r() - 0.5) * 0.6, d = 2.2 - i * 2; person(x + a * Math.cos(ry) + d * Math.sin(ry), 1.3 + i * 1.3, z - a * Math.sin(ry) + d * Math.cos(ry), ry, false); } } }
      k.crowd(20);
      // 跳び箱・マット・ボールかご・コーンなどの用具
      const put = (n, H, w, f) => { for (let i = 0, m = 0; i < 400 && m < n; i++) { const x = x0 - 14 + r() * (x1 - x0 + 28), z = z0 - 12 + r() * (z1 - z0 + 26), q = k.nearest(x, z); if (q[1] - tr.half[q[0]] - tr.runoff < w + 0.6 || !clear(x, z, H, w)) continue; f(group(x, 0, z, r() * 6.28), m++); } };
      put(7, 4.2, 2, (g) => { for (let i = 0; i < 5; i++) g(i % 2 ? "#d9b27c" : "#c99d62", 0, 0.4 + i * 0.72, 0, 4.4 - i * 0.28, 0.7, 2.4 - i * 0.2); g("#f3f1ea", 0, 4, 0, 3.3, 0.4, 1.6); });
      put(8, 1.6, 2.6, (g, i) => { for (let j = 0; j < 3 + i % 3; j++) g(["#3d62b0", "#4d74c4", "#e8e4d6"][j % 3], (r() - 0.5) * 0.3, 0.22 + j * 0.42, 0, 5, 0.4, 2.9, (r() - 0.5) * 0.12); });
      put(7, 3, 1.6, (g) => { for (const u of [-1.3, 1.3]) for (const v of [-0.9, 0.9]) g("#9aa2b0", u, 1.5, v, 0.14, 3, 0.14); for (const y of [0.5, 1.8, 2.9]) for (const v of [-0.9, 0.9]) g("#9aa2b0", 0, y, v, 2.7, 0.1, 0.1); for (let i = 0; i < 9; i++) g(["#e07a2c", "#f3f1ea", "#e8b31e"][i % 3], -0.8 + (i % 3) * 0.8, 0.9 + Math.floor(i / 3) * 0.75, (r() - 0.5) * 0.8, 0.72, 0.72, 0.72, r()); });
      // カーブの外側に小さな案内灯
      for (let i = 0; i < tr.N; i += 3) { const c = tr.curv[i]; if (Math.abs(c) < 0.05 || tr.over[i]) continue; const p = tr.at(i * tr.ds, -Math.sign(c) * (tr.half[i] + tr.runoff + 0.8)); box("#22252b", p.x, p.y + 0.4, p.z, 0.5, 0.9, 0.5, p.dir); box(i % 2 ? "#ff6a4a" : "#ffd64a", p.x, p.y + 0.95, p.z, 0.42, 0.3, 0.42, p.dir); }
      for (let i = 0; i < 6; i++) { const a = X0 + (i + 0.5) * W / 6; box(SH[i % 8], a, 20, Z0 + 0.6, 5, 3, 0.1); }
    },
  };
})(window.GAME);
