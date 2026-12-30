// game/view/venues/mountain.js - 山と渓谷（秋の昼）。道の高さに合わせて盛り上がる山と、谷を流れる川
(function (G) {
  G.VENUES.mountain = {
    jp: "山と渓谷", el: 0.74, sky: "#a8cbe0", sun: "#ffe4bc", sunI: 3.0, hemi: ["#d4e4f2", "#8a7458", 1.2], dir: [-0.6, 1, 0.4], fog: [58, 175], env3: ["#90aec2", "#fff0d4", "#6b6a3a"], wind: 0.2,
    ground: ["#8a9450", "#a39a54", "#74813f"], blade: ["#94984c", "#b09c4c", "#c4a850", "#7c8a44"], grass: 9000, isle: ["#8a9450", "#cfc6b2"], side: "#857258", post: "#7a5a3a", pipe: ["#e9dcc0", "#b8652c", "#7a5232", "#4a3a2a"],
    // 道の高さをならして山にする。北（画面の奥）には高い峰
    hills({ tr, noise, z0 }) {
      const P = []; for (let i = 0; i < tr.N; i += 5) P.push([tr.x[i], tr.z[i], tr.y[i]]); const top = Math.max(...P.map(p => p[2]));
      return (x, z) => { let w = 1e-6, h = 0, md = 1e9; for (const p of P) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2, g = Math.exp(-d / 420); w += g; h += g * p[2]; if (d < md) md = d; } const n = noise(x * 0.05, z * 0.05), n2 = noise(x * 0.16, z * 0.16), out = Math.sqrt(md), up = G.smooth01((z0 + 6 - z) / 42) * G.smooth01((out - 12) / 26); return h / w * (1 - G.smooth01((out - 8) / 30) * 0.92) + n * 3 + n2 * 0.9 - 1.2 + up * (10 + top * 0.45 + n * 16); };
    },
    paint(c, x, z, y, noise, tr) { const n = noise(x * 0.34, z * 0.34), k = G.smooth01((y - 3.5 + (n - 0.5) * 7) / 5) * 0.8, st = 0.78 + 0.3 * G.smooth01(Math.sin(y * 2.6 + n * 2.4) * 1.4 + 0.5); c.r += (0.36 * st - c.r) * k; c.g += (0.29 * st - c.g) * k; c.b += (0.2 * st - c.b) * k; if (tr.river && y < -0.7) { const w = G.smooth01((-0.7 - y) / 1); c.r += (0.3 - c.r) * w; c.g += (0.28 - c.g) * w; c.b += (0.23 - c.b) * w; } },
    // 坂道：高さ1ごとに、横に濃い帯。どれだけ登ったかが見て分かる
    // 舗装は、青みを抜いて灰色に（紅葉の中では川に見えるため）。まん中に白い点線
    road(c, s, lat, half, tr) { if (c.b > c.r * 1.5) { c.r *= 1.28; c.g *= 0.86; c.b *= 0.54; if (Math.abs(lat) < 0.22 && s % 7 < 3.6) c.setRGB(0.72, 0.7, 0.64); } const i = Math.floor(s / tr.ds), g = Math.abs(tr.y[tr.I(i + 3)] - tr.y[tr.I(i - 3)]) / 6; if (g > 0.07) c.multiplyScalar(1 + ((Math.floor(tr.lerpAt(tr.y, s) * 0.9) % 2 ? 1.08 : 0.8) - 1) * G.smooth01((g - 0.07) / 0.08)); },
    dry: (p) => p.y > -0.7,
    dress(k) {
      const { T, tr, root, r, box, group, clear, nearest, landY, tick, board, x0, x1, z0, z1, beside } = k; k.stand(); k.crowd(30); k.tents(3);
      const spot = (n, H, W, f, far) => { for (let i = 0, q = 0; i < 900 && q < n; i++) { const x = x0 - 36 + r() * (x1 - x0 + 72), z = z0 - 38 + r() * (z1 - z0 + 70), u = nearest(x, z); if (u[1] - tr.half[u[0]] - tr.runoff < W + (far || 0.8) || tr.river && tr.riverD(x, z) < tr.riverW / 2 + W + 1) continue; const y = landY(x, z); if (!clear(x, z, H + Math.max(0, y - tr.y[u[0]]), W)) continue; f(group(x, y, z, r() * 6.28), q++, x, z, y); } };
      // 紅葉と杉
      spot(62, 15, 4, (g, i) => { if (i % 5 < 2) { const h = 10 + r() * 5; g("#5f4430", 0, 1.4, 0, 0.9, 3, 0.9); for (let j = 0; j < 6; j++) { const w = 5.8 - j * 0.92; for (const a of [0, 0.785]) g(j % 2 ? "#3f6238" : "#4b7040", 0, 2.6 + j * h / 7, 0, w, h / 6.4, w, a); } } else { const h = 5 + r() * 3, L = [["#c8502c", "#d8682e", "#b84428"], ["#dba032", "#e4b440", "#c88c2c"], ["#a8602c", "#c47a34", "#94522a"]][i % 3]; g("#6a4a32", 0, h / 2, 0, 1, h, 1); for (let j = 0; j < 20; j++) { const a = r() * 6.28, b = Math.acos(r() * 1.5 - 0.5), q = 2.8 + r(), s = 1.5 + r() * 1.4; g(L[r() * 3 | 0], Math.sin(b) * Math.cos(a) * q, h + 1.2 + Math.cos(b) * q * 0.8, Math.sin(b) * Math.sin(a) * q, s, s, s, r()); } } }, 1.6);
      // 岩と切り株
      spot(70, 3, 1.6, (g) => { if (r() < 0.8) { const s = 0.8 + r() * 1.9, C = ["#8b8478", "#9c9486", "#78716a"]; g(C[r() * 3 | 0], 0, s * 0.35, 0, s * 1.5, s, s * 1.2, r()); g(C[r() * 3 | 0], s * 0.4, s * 0.7, 0.1, s * 0.8, s * 0.7, s * 0.8, r()); } else { g("#7a5638", 0, 0.4, 0, 1.1, 0.9, 1.1); g("#c49a68", 0, 0.88, 0, 0.9, 0.08, 0.9); } });
      // 山小屋
      spot(2, 9, 6.5, (g) => { for (let i = 0; i < 7; i++) g(i % 2 ? "#8a5e3a" : "#7a5232", 0, 0.5 + i * 0.72, 0, 8, 0.7, 6.4); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g(i % 2 ? "#9a3a2c" : "#b04a36", 0, 5.4 + i * 0.55, s * (3.5 - i * 0.62), 9, 0.36, 1); g("#3a2a1e", 0, 1.6, 3.25, 1.6, 3, 0.1); g("#ffe2a0", 2.5, 2.7, 3.25, 1.4, 1.3, 0.1); }, 2);
      // 案内の札
      const sign = (at, a, b, c) => { const s = tr.sAt(at); for (const sd of [-1, 1]) { const p = beside(s, sd, 1.7); if (p.free < 1.4 || !clear(p.x, p.z, 4.4, 1.8)) continue; const g = group(p.x, p.y, p.z, 0); for (const u of [-1, 1]) g("#6a4a32", u * 1.5, 1.7, -0.1, 0.24, 3.4, 0.24); board(p.x, p.y + 3, p.z + 0.06, 0, -0.35, 4.4, 1.5, (q, w, h) => { q.fillStyle = c; q.fillRect(0, 0, w, h); q.strokeStyle = "#fff"; q.lineWidth = 6; q.strokeRect(6, 6, w - 12, h - 12); q.fillStyle = "#fff"; q.textAlign = "center"; q.textBaseline = "middle"; q.font = "900 44px sans-serif"; q.fillText(a, w / 2, h * 0.38, w - 30); q.font = "700 24px sans-serif"; q.fillText(b, w / 2, h * 0.76, w - 30); }); return; } };
      for (const q of tr.def.signs || []) sign(...q); for (const f of tr.gaps) { const s = (f.s0 - 9 + tr.len) % tr.len; sign(tr.cp[Math.floor(s / tr.ds) % tr.N], "川をとびこえろ！", "スピードをゆるめるな", "#2a6ea8"); }
      if (!tr.river) return;
      // 川：流れる水の帯と、岩の白波
      const R = tr.river, W = tr.riverW / 2 + 2.6, p = [], uv = [], ix = []; let l = 0; R.forEach((q, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], m = Math.hypot(dx, dz) || 1; if (i) l += Math.hypot(q[0] - a[0], q[1] - a[1]); for (const s of [-1, 1]) { p.push(q[0] - dz / m * W * s, -1.75, q[1] + dx / m * W * s); uv.push(s * 0.5 + 0.5, l / 16); } if (i) { const o = i * 2; ix.push(o - 2, o, o - 1, o - 1, o, o + 1); } });
      const e = document.createElement("canvas"); e.width = 128; e.height = 256; const q = e.getContext("2d"); q.fillStyle = "#3d8ca6"; q.fillRect(0, 0, 128, 256); for (let i = 0; i < 150; i++) { const v = r(); q.fillStyle = v < 0.45 ? "rgba(28,92,120,.5)" : v < 0.85 ? "rgba(120,196,214,.5)" : "rgba(236,250,255,.85)"; const x = r() * 128, y = r() * 256, h = 10 + r() * 34; q.fillRect(x, y, 2 + r() * 5, h); q.fillRect(x, y - 256, 4, h); } for (const x of [0, 118]) { q.fillStyle = "rgba(240,252,255,.6)"; for (let y = 0; y < 256; y += 9) q.fillRect(x + r() * 4, y, 6 + r() * 5, 6); }
      const t = new T.CanvasTexture(e); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, color: new T.Color(1.55, 1.6, 1.6), roughness: 0.42, envMapIntensity: 0.3, side: T.DoubleSide })); m.receiveShadow = true; root.add(m); tick.push(u => { t.offset.y = -u * 0.32 % 1; });
      for (let i = 0; i < 34; i++) { const a = R[r() * R.length | 0], x = a[0] + (r() - 0.5) * tr.riverW * 1.3, z = a[1] + (r() - 0.5) * 6, u = nearest(x, z); if (u[1] < tr.half[u[0]] + 3) continue; const s = 0.6 + r() * 1.3; box("#7f7a72", x, -1.6, z, s * 1.4, s, s, r() * 6); box("#eaf8ff", x, -1.7, z - s * 0.7, s * 1.7, 0.1, s * 0.7, r() * 0.5); }
    },
  };
})(window.GAME);
