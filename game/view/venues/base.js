// game/view/venues/base.js - ひみつ基地（うら山の林）。段ボール・板・ブルーシートで作った、子どもだけの場所。基地の段が進むほど、にぎやかになる
(function (G) {
  G.VENUES.base = {
    jp: "ひみつ基地", sky: "#b4d2c4", sun: "#ffefc4", sunI: 2.9, hemi: ["#dcf0dc", "#7a7448", 1.2], dir: [-0.5, 1, 0.46], fog: [50, 150], env3: ["#88a890", "#fff6d8", "#4f6a30"],
    ground: ["#6f8f4a", "#86a256", "#5f7d40"], blade: ["#6f9a48", "#86ae58", "#a0ba64", "#5a8440"], isle: ["#c99a5b", "#e8d8b0"], side: "#a87848", post: "#7c5630", pipe: ["#c99a5b", "#2f7fd8", "#8a5a34", "#e8d8b0"],
    // 橋のところは、拾った板をならべた屋根：板の色がまちまちで、ところどころ段ボールとブルーシート
    road(c, s, lat, half, tr) { if (tr.surface(s, 0) !== "wood") return; const i = Math.floor(s / 1.5), q = Math.abs(Math.sin(i * 91.7) * 4375.5) % 1, u = s / 1.5 - i; c.set(q < 0.13 ? "#3f86cf" : q < 0.3 ? "#d3aa70" : q < 0.55 ? "#a5764a" : q < 0.8 ? "#b98a58" : "#8c6240"); if (u < 0.2) c.multiplyScalar(0.62); if (Math.abs(lat) > half) c.multiplyScalar(0.8); },
    dress(k) {
      const { tr, r, box, group, beside, clear, nearest, landY, person, board, x0, x1, z0, z1 } = k, lv = G.town && G.town.data ? Math.max(1, G.town.data.base) : 5; k.stand(); k.crowd(8);
      const used = [], put = (n, H, w, f, pad) => { for (let i = 0, m = 0; i < 700 && m < n; i++) { const x = x0 - 24 + r() * (x1 - x0 + 48), z = z0 - 24 + r() * (z1 - z0 + 44), q = nearest(x, z); if (q[1] - tr.half[q[0]] - tr.runoff < w + (pad || 0.8) || !clear(x, z, H, w) || used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + w)) continue; used.push([x, z, w]); f(group(x, landY(x, z), z, (r() - 0.5) * 1.2), m++, x, z, landY(x, z)); } };
      const BX = ["#c99a5b", "#b98a4e", "#d8ac6c"], carton = (g, x, y, z, s, a) => { const c = BX[r() * 3 | 0]; g(c, x, y + s * 0.4, z, s, s * 0.8, s * 0.9, a); g("#ecdcb4", x, y + s * 0.4, z, s * 0.16, s * 0.82, s * 0.92, a); };
      // 基地の本体：段ボールの部屋 → 板の小屋 → 見はり台 → つり橋 → 旗と明かり
      const near = (H, w, f) => { let b = null; for (let i = 0; i < 1400; i++) { const x = r() * 70 - 34, z = r() * 60 - 42, q = nearest(x, z), d = Math.hypot(x - 2, z + 14); if (q[1] - tr.half[q[0]] - tr.runoff < w || b && b[2] <= d || !clear(x, z, H, w)) continue; b = [x, z, d]; } if (b) { used.push([b[0], b[1], w + 2]); f(group(b[0], landY(b[0], b[1]), b[1], 0), 0, b[0], b[1], landY(b[0], b[1])); } };      // 基地は、橋のすぐそばに建てる
      near(12, 6, (g, _, X, Z, Y) => {
        if (lv < 2) { for (const [x, z] of [[-4, 0], [4, 0], [0, -3]]) carton(g, x, 0, z, 4.4, r() * 0.3); for (let i = 0; i < 5; i++) g(i % 2 ? "#2a78d0" : "#3288e0", -4 + i * 2, 4.2 + Math.sin(i) * 0.3, 0, 2.1, 0.2, 7.4, 0); }
        else { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { g(i % 2 ? "#a87848" : "#b98a54", s * 4.4, 0.5 + i * 0.7, 0, 0.4, 0.66, 7); g(i % 2 ? "#b98a54" : "#9a6c3e", 0, 0.5 + i * 0.7, -3.4, 8.8, 0.66, 0.4); } for (let i = 0; i < 9; i++) g(["#8a5a34", "#a87848", "#2f7fd8"][i % 3], -4.8 + i * 1.2, 5.5, 0.2, 1.1, 0.3, 8.4, 0); g("#3f8a6a", -2.2, 2.4, 3.4, 3.6, 4.6, 0.2); }
        if (lv > 2) { for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) g("#7c5630", x, 8, z, 0.4, 5, 0.4); g("#b98a54", 0, 9, 0, 5, 0.3, 5); for (const s of [-1, 1]) { g("#a87848", s * 2.4, 10, 0, 0.2, 0.3, 5); g("#a87848", 0, 10, s * 2.4, 5, 0.3, 0.2); } for (let i = 0; i < 8; i++) g("#c89a64", 3.1, 5.8 + i * 0.45, 2.4, 1.2, 0.16, 0.2); }
        if (lv > 4) { g("#7c5630", 0, 13, 0, 0.24, 8, 0.24); g("#2f62b8", 1.7, 15.6, 0, 3.2, 2, 0.12); g("#ffe04a", 1.7, 15.6, 0.08, 1, 1, 0.06, 0, 0, 0.78); for (let i = 0; i < 9; i++) g("#ffe9a0", -4.6 + i * 1.15, 5.1 - Math.sin(i / 8 * 3.14) * 0.5, 4.5, 0.36, 0.44, 0.36); }
        board(X, Y + 6.6, Z + 4.6, 0, -0.3, 6, 1.7, (q, w, h) => { q.fillStyle = "#b98a54"; q.fillRect(0, 0, w, h); q.fillStyle = "#fff8e0"; q.textAlign = "center"; q.textBaseline = "middle"; q.font = "900 60px sans-serif"; q.fillText("ひみつ基地", w / 2, h / 2, w - 24); });
      });
      // 林：太い幹と、丸い葉
      put(46, 17, 4.4, (g) => { const h = 8 + r() * 5, L = ["#5a8a40", "#6fa04c", "#4c7a38", "#86b258"]; g("#6a4a30", 0, h / 2, 0, 1.6, h, 1.6); for (let i = 0; i < 24; i++) { const a = r() * 6.28, b = Math.acos(r() * 1.5 - 0.5), q = 3.4 + r() * 1.2, s = 1.9 + r() * 1.7; g(L[r() * 4 | 0], Math.sin(b) * Math.cos(a) * q, h + 1.4 + Math.cos(b) * q * 0.8, Math.sin(b) * Math.sin(a) * q, s, s, s, r()); } }, 2);
      // 段ボール箱の山・まんがの山・おやつ・木の枝の立てかけ
      put(12, 6, 2.6, (g) => { carton(g, 0, 0, 0, 2.8, r()); carton(g, 0.3, 2.2, 0, 2, r()); if (r() < 0.5) carton(g, 2.2, 0, 0.8, 1.8, r()); });
      put(9, 4, 2, (g) => { let y = 0; for (let i = 0; i < 4 + r() * 5; i++) { g(["#e0483c", "#2f7fd8", "#ffd040", "#58b060", "#f4f4f0"][r() * 5 | 0], 0, y + 0.2, 0, 2.4, 0.38, 1.7, (r() - 0.5) * 0.5); y += 0.4; } });
      put(9, 4, 1.8, (g, i) => { if (i % 3 === 0) { g("#e0382c", 0, 1.2, 0, 1.6, 2.4, 0.7, 0.3); g("#ffe04a", 0, 1.4, 0.02, 1.2, 0.8, 0.74, 0.3); } else if (i % 3 === 1) { g("#7ad0e8", 0, 1, 0, 0.9, 2, 0.9); g("#2f8fe0", 0, 2.2, 0, 0.5, 0.5, 0.5); } else { g("#3a4a5a", 0, 0.5, 0, 2.2, 1, 1); g("#c4cad4", 1.2, 0.6, 0, 0.3, 1.2, 1.2); g("#ffe9a0", 1.4, 0.6, 0, 0.1, 0.9, 0.9); } });
      put(8, 7, 2.4, (g) => { for (let i = 0; i < 6; i++) { const a = i * 1.047; g("#8a6240", Math.cos(a) * 1.2, 2.4, Math.sin(a) * 1.2, 0.34, 5.2, 0.34, 0, Math.sin(a) * -0.42, Math.cos(a) * 0.42); } });
      // 手書きの札
      const T = [["この先、基地", "となりの人に言わない", "#8a5a34"], ["おとな立入禁止", "（おやつは可）", "#c23a2c"], ["隊員ぼしゅう", "いま 5人", "#2f62b8"], ["見はり中", "合い言葉は？", "#3a7a48"]];
      T.slice(0, Math.min(4, lv + 1)).forEach(([a, b, c], n) => { for (let i = 0; i < 12; i++) { const p = beside(tr.len * (0.08 + n * 0.24 + i * 0.015), i % 2 ? -1 : 1, 2); if (p.free < 1.6 || !clear(p.x, p.z, 4.6, 2)) continue; const g = group(p.x, p.y, p.z, 0); for (const u of [-1, 1]) g("#7c5630", u * 1.6, 1.6, -0.1, 0.24, 3.2, 0.24); board(p.x, p.y + 2.9, p.z + 0.06, 0, -0.35, 4.6, 1.6, (q, w, h) => { q.fillStyle = "#e2c48c"; q.fillRect(0, 0, w, h); q.strokeStyle = c; q.lineWidth = 8; q.strokeRect(6, 6, w - 12, h - 12); q.fillStyle = c; q.textAlign = "center"; q.textBaseline = "middle"; q.font = "900 46px sans-serif"; q.fillText(a, w / 2, h * 0.38, w - 30); q.font = "700 24px sans-serif"; q.fillText(b, w / 2, h * 0.76, w - 30); }); return; } });
    },
  };
})(window.GAME);
