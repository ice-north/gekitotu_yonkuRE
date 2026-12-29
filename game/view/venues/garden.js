// game/view/venues/garden.js - 庭のオフロード（昼）
(function (G) {
  G.VENUES.garden = {
    jp: "庭", sky: "#a9c4c9", sun: "#ffe9c8", sunI: 2.9, hemi: ["#d6e6f5", "#8a8468", 1.25], dir: [-0.55, 1, 0.42], fog: [48, 150], env3: ["#8fa6b4", "#fff4dc", "#5f7a3a"],
    ground: ["#7f9a5c", "#93ab6c", "#6e8a50"], blade: ["#7f9f58", "#98b46a", "#b0c47c", "#6c8c4c"], isle: ["#7f9a5c", "#e9e5d8"],
    isleTop({ f, tr, box, r, h }) { for (let i = 0; i < f.len * 2.6; i++) { const s = f.s0 + 2.5 + r() * (f.len - 5), w = tr.isleAt(s).w - 0.5; if (w < 0.2) continue; const q = tr.at(s, f.c + (r() * 2 - 1) * w), y = tr.lerpAt(tr.y, s) + h, k = 0.3 + r() * 0.3; box("#4d8a3a", q.x, y + k / 2, q.z, 0.07, k, 0.07); box(["#f2d23c", "#e8577f", "#f4f2ea", "#8a62c8"][Math.floor(i / 9) % 4], q.x, y + k, q.z, 0.3, 0.14, 0.3, r()); } },
    dress(k) {
      const { tr, r, box, group, beside, clear, nearest, landY, hills, x0, x1, z0, z1 } = k; k.stand(); k.crowd(34); k.tents(5);
      let made = 0; for (let k = 0; k < 900 && made < 42; k++) { const x = x0 - 34 + r() * (x1 - x0 + 68), z = z0 - 34 + r() * (z1 - z0 + 68), nd = nearest(x, z); if (nd[1] < 21 || !clear(x, z, 19, 6)) continue; made++; const y = landY(x, z), h = 7 + r() * 5, g = group(x, y, z, r() * 6), L = ["#6f9458", "#80a565", "#5f8450", "#94b474"];
        g("#6d4e33", 0, h / 2, 0, 1.3, h, 1.3); g("#6d4e33", 0.3, h * 0.8, 0.8, 0.5, 0.5, 2.4, 0.4); for (let i = 0; i < 30; i++) { const a = r() * 6.28, b = Math.acos(r() * 1.5 - 0.5), q = 3.6 + r() * 1.2, sz = 1.8 + r() * 1.6; g(L[r() * 4 | 0], Math.sin(b) * Math.cos(a) * q, h + 1.6 + Math.cos(b) * q * 0.8, Math.sin(b) * Math.sin(a) * q, sz, sz, sz, r()); } }
      for (const [ax, az, bx, bz] of [[x0 - 38, z0 - 38, x1 + 38, z0 - 38], [x1 + 38, z0 - 38, x1 + 38, z1 + 38], [x1 + 38, z1 + 38, x0 - 38, z1 + 38], [x0 - 38, z1 + 38, x0 - 38, z0 - 38]]) { const l = Math.hypot(bx - ax, bz - az), n = l / 1.5 | 0, a = Math.atan2(bx - ax, bz - az); for (let i = 0; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; box(["#f1efe6", "#e4e1d4"][i % 2], x, hills(x, z) + 2, z, 0.25, 4.6, 1.2, a); } }
      made = 0; for (let k = 0; k < 500 && made < 60; k++) { const p = beside(r() * tr.len, r() < 0.5 ? -1 : 1, 1.2 + r() * 8); if (p.free < 1) continue; made++; if (r() < 0.45) { const s = 0.4 + r() * 1.1; box(["#8f8f88", "#a3a199", "#77776f"][r() * 3 | 0], p.x, p.y + s * 0.25, p.z, s * 1.3, s * 0.8, s, r() * 6); box("#9c9b92", p.x + s * 0.3, p.y + s * 0.5, p.z, s * 0.7, s * 0.5, s * 0.7, r() * 6); } else { const c = ["#f2d23c", "#e8577f", "#f4f2ea", "#8a62c8"][r() * 4 | 0]; for (let i = 0; i < 7; i++) { const x = p.x + (r() - 0.5) * 2.4, z = p.z + (r() - 0.5) * 2.4, h = 0.4 + r() * 0.35; box("#4d8a3a", x, p.y + h / 2, z, 0.05, h, 0.05); box(c, x, p.y + h, z, 0.24, 0.1, 0.24, r()); box("#e8a020", x, p.y + h + 0.05, z, 0.09, 0.08, 0.09); } } }
    },
  };
})(window.GAME);
