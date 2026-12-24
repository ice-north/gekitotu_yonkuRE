// game/view/venues/stadium.js - スタジアム（夕方）。傾いたカーブを囲む観客席、照明塔、芝のグラウンド
(function (G) {
  const q = new THREE.Color();
  G.VENUES.stadium = {
    jp: "スタジアム", el: 0.72, fine: true, sky: "#d9a58c", sun: "#ffd0a0", sunI: 2.9, hemi: ["#e6cfd0", "#6f7a68", 1.25], dir: [-0.8, 0.9, 0.3], fog: [64, 190], env3: ["#b89a98", "#ffe2b8", "#5a6a48"], dust: 1,
    ground: ["#5f9050", "#6fa05c", "#557f48"], blade: ["#6a9a54", "#7cac60", "#8aba6c", "#5c8a4a"], grass: 5000, isle: ["#5f9050", "#f0eee6"], markers: false, post: "#6d747e", side: "#8d939c", pipe: ["#f4f4f0", "#d2302c", "#f4f4f0", "#2f62b8"],
    line: { c: "#f4f1e6", w: 0.24, in: 0.3, on: "asphalt" },
    hills: ({ noise }) => (x, z) => noise(x * 0.05, z * 0.05) * 0.3 - 0.15,
    // 舗装：カーブの傾きに沿った継ぎ目と、内側の黄色い線。高い所ほど帯の色が変わり、いちばん上は赤
    road(c, s, lat, half, tr) { const t = tr.tiltAt(s), v = 0.96 + 0.05 * Math.sin(lat * 3.1); c.setRGB(0.17, 0.18, 0.21).multiplyScalar(v * (Math.floor(s / 7) % 2 ? 1 : 0.95)); if (t > 0.03) { const d = tr.tilts.find(f => tr.into(f, s) >= 0), u = (-d.sd * lat / half + 1) / 2, k = Math.min(1, t * 5), b = Math.floor(Math.max(0, u) * 5); c.lerp(q.setRGB(...(u < 0.03 ? [0.75, 0.55, 0.08] : b >= 4 ? [0.42, 0.1, 0.08] : b % 2 ? [0.3, 0.32, 0.38] : [0.13, 0.15, 0.2])), k); } },
    paint(c, x, z) { const k = Math.floor((x + 400) / 9) % 2; c.multiplyScalar(k ? 1.1 : 0.9); },
    dress(k) {
      const { tr, r, box, group, clear, nearest, landY, board, glow, x0, x1, z0, z1, SH } = k, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; k.crowd(16);
      // 観客席：道の外側に沿って、段々に並べる。手前（画面の下）で道を隠す所には、低い看板だけ置く
      const inside = tr.cross.length ? 0 : 1; let row = 0;
      for (let s = 0; s < tr.len; s += 3.1) {
        for (const sd of [-1, 1]) {
          const p0 = tr.at(s, sd * (tr.lerpAt(tr.half, s) + tr.runoff + 1.5)), c0 = tr.at(s, 0); if (Math.hypot(p0.x - cx, (p0.z - cz) * 1.6) < Math.hypot(c0.x - cx, (c0.z - cz) * 1.6) && inside) continue;
          const n0 = nearest(p0.x, p0.z); if (n0[1] - tr.half[n0[0]] - tr.runoff < 1.1) continue; const back = tr.at(s, sd * (tr.lerpAt(tr.half, s) + tr.runoff + 16)), n1 = nearest(back.x, back.z), y0 = p0.y;
          if (n1[1] - tr.half[n1[0]] < 12 || !clear(back.x, back.z, y0 + 11, 2) || !clear((back.x + p0.x) / 2, (back.z + p0.z) / 2, y0 + 5, 2)) { if (row++ % 2 === 0 && clear(p0.x, p0.z, 1.6 + Math.max(0, y0 - c0.y), 0.6)) box(["#2f62b8", "#d2302c", "#e8b820", "#f0eee6"][(row >> 3) % 4], p0.x, landY(p0.x, p0.z) + 0.7, p0.z, 0.3, 1.4, 5.8, p0.dir); continue; }
          for (let j = 0; j < 6; j++) { const lat = sd * (tr.lerpAt(tr.half, s) + tr.runoff + 3.4 + j * 1.9), q = tr.at(s, 0), a = tr.lerpAt(tr.tx, s), b = tr.lerpAt(tr.tz, s), x = tr.lerpAt(tr.x, s) - b * lat, z = tr.lerpAt(tr.z, s) + a * lat, y = y0 + 0.4 + j * 1.25, w = 3.5 + j * 0.28; box(j % 2 ? "#aeb4bc" : "#9aa1aa", x, y - 1.4, z, 1.95, 3.2, w, q.dir); for (let m = 0; m < 3; m++) if (r() < 0.7) { const u = (m - 1) * 1.05 + (r() - 0.5) * 0.3, X = x + a * u, Z = z + b * u; box(SH[r() * 8 | 0], X, y + 0.75, Z, 0.62, 1.1, 0.66, q.dir); box(["#e8b98f", "#c98f62", "#f0c9a5"][r() * 3 | 0], X, y + 1.55, Z, 0.42, 0.48, 0.42, q.dir); } }
        }
      }
      // 照明塔
      const lit = []; for (const [u, v] of [[-0.1, 0.05], [1.1, 0.05], [0.32, -0.12], [0.68, -0.12], [0.5, 0.55]]) { const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v, n = nearest(x, z); if (n[1] < tr.half[n[0]] + 6 || !clear(x, z, 25, 3)) continue; const y = landY(x, z), g = group(x, y, z, 0); g("#7a828c", 0, 11, 0, 0.8, 22, 0.8); g("#59606a", 0, 23, 0, 8, 4.4, 0.6); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) lit.push(["#fff4d8", x + (i - 2) * 1.5, y + 21.7 + j * 1.35, z + 0.45, 1.1, 1, 0.3, 0, 3.4]); } glow(lit);
      // 芝の上：大きな掲示板、テント、表彰台
      const free = (H, W) => { for (let i = 0; i < 500; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), n = nearest(x, z); if (n[1] - tr.half[n[0]] - tr.runoff > W + 1.5 && clear(x, z, H, W)) return [x, z]; } return null; };
      { const p = free(11, 7.5); if (p) { const y = landY(...p), g = group(p[0], y, p[1], 0); for (const u of [-5, 5]) g("#59606a", u, 4, 0, 0.6, 8, 0.6); g("#22262e", 0, 8.4, 0, 14, 5, 0.8); board(p[0], y + 8.4, p[1] + 0.45, 0, 0, 13, 4.2, (q, w, h) => { q.fillStyle = "#10141c"; q.fillRect(0, 0, w, h); q.fillStyle = "#ffcf40"; q.textAlign = "center"; q.textBaseline = "middle"; q.font = "italic 900 46px sans-serif"; q.fillText("激突 GP", w / 2, h * 0.36); q.fillStyle = "#6fe08a"; q.font = "700 26px sans-serif"; q.fillText("全開で駆けぬけろ", w / 2, h * 0.76); }); } }
      { const p = free(5, 4); if (p) { const g = group(p[0], landY(...p), p[1], 0); g("#e8b820", 0, 1.2, 0, 2.2, 2.4, 2); g("#c8ccd4", -2.3, 0.85, 0, 2.2, 1.7, 2); g("#b87a48", 2.3, 0.6, 0, 2.2, 1.2, 2); } } k.tents(4);
      for (let i = 0; i < 6; i++) { const p = free(5, 3); if (!p) continue; const y = landY(...p); k.person(p[0], y, p[1], r() * 6, false); const g = group(p[0] + 1.6, y, p[1], 0); g("#d8dce2", 0, 3, 0, 0.12, 6, 0.12); for (let j = 0; j < 4; j++) for (let m = 0; m < 3; m++) g((j + m) % 2 ? "#17191e" : "#f6f6f2", 0.4 + j * 0.55, 5.6 - m * 0.55, 0, 0.55, 0.55, 0.06); }
    },
  };
})(window.GAME);
