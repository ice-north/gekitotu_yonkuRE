// game/view/venues/arcade.js - 港町のアーケード商店街。店がならぶ通りに、ガラス屋根の骨組みがかかる。屋根の下なので、雨でもぬれない
(function (G) {
  const C = (h) => new THREE.Color(h), TILE = [C("#c9b79c"), C("#a8674e"), C("#7d8f94")], RED = C("#6e1420"), GOLD = C("#d8a63c"), DK = "#2b2622";
  // 店：[看板, 日よけの色, 看板の地, 店先の品]
  const box9 = (cs) => (g, r) => { for (let i = 0; i < 6; i++) { g("#c49a62", -2.7 + i * 1.08, 0.55, 3.55, 0.98, 1.1, 1); for (let j = 0; j < 4; j++) g(cs[(i + (j >> 1)) % cs.length], -2.92 + i * 1.08 + (j % 2) * 0.44, 1.22, 3.33 + (j >> 1) * 0.42, 0.4, 0.34, 0.38); } };
  const SHOPS = [
    ["魚", "#2f6ca8", "#f4f4f0", (g) => { for (let i = 0; i < 4; i++) { g("#eef2f4", -2.5 + i * 1.66, 0.6, 3.55, 1.5, 1.1, 1.1); g("#cfe6f0", -2.5 + i * 1.66, 1.18, 3.55, 1.3, 0.1, 0.9); for (let j = 0; j < 3; j++) g(["#7f9db4", "#e07a5e", "#a8b8c4"][(i + j) % 3], -2.9 + i * 1.66 + j * 0.4, 1.3, 3.55, 0.24, 0.2, 0.8, 0.2); } }],
    ["八百屋", "#3f8a4a", "#f7e9b8", box9(["#e07a2c", "#5f9a3c", "#d23c34", "#e8c23c", "#7a4c8c"])],
    ["たたみ", "#7a8a3c", "#efe6c8", (g) => { for (let i = 0; i < 6; i++) { g(i % 2 ? "#a3ad62" : "#949e54", -1.6, 0.2 + i * 0.32, 3.5, 3.6, 0.28, 1.3); g("#2f4a34", -1.6, 0.2 + i * 0.32, 4.16, 3.6, 0.28, 0.05); } for (let i = 0; i < 3; i++) g("#a3ad62", 1.4 + i * 0.6, 1.5, 3.4, 0.24, 3, 1.4); }],
    ["じゅうたん", "#9c2f4a", "#f4dcc0", (g) => { ["#b03040", "#2f5f8a", "#c08a3a", "#5a7a4a", "#7a4c8c"].forEach((c, i) => { g(c, -2.4 + i * 1.2, 1.5, 3.5, 0.8, 3, 0.8); g("#efe2c8", -2.4 + i * 1.2, 3.02, 3.5, 0.5, 0.08, 0.5); }); }],
    ["パン", "#c9742c", "#fff0d0", box9(["#d89a4a", "#b8743a", "#e8c07a"])],
    ["花", "#c8508a", "#f4f0e8", (g, r) => { for (let i = 0; i < 8; i++) { g("#5a8a9a", -2.8 + i * 0.8, 0.45, 3.5 + (i % 2) * 0.4, 0.5, 0.9, 0.5); g("#4f8a44", -2.8 + i * 0.8, 1.05, 3.5 + (i % 2) * 0.4, 0.6, 0.4, 0.6); g(["#e8506a", "#f4d03c", "#f4f4f0", "#b06ac8", "#f08a3c"][i % 5], -2.8 + i * 0.8, 1.4, 3.5 + (i % 2) * 0.4, 0.7, 0.4, 0.7, 0.6); } }],
    ["本", "#4a5a8a", "#f0ead8", (g) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) g(["#c23f2e", "#2f6ca8", "#e0a02c", "#3f8a68", "#d8dcdc"][(i * 3 + j) % 5], -2.75 + i * 0.5, 0.75 + j * 0.95, 3.4, 0.42, 0.8, 0.6); g("#8a6036", 0, 0.28, 3.4, 6.4, 0.14, 0.8); g("#8a6036", 0, 1.22, 3.4, 6.4, 0.12, 0.8); }],
    ["くつ", "#7a5a3a", "#f4ead8", (g) => { for (let i = 0; i < 9; i++) { g("#d8cdb8", -2.8 + i * 0.7, 0.5 + (i % 3) * 0.3, 3.5, 0.62, 1, 0.8); g(["#3a2a20", "#c23f2e", "#f4f4f0", "#2f6ca8"][i % 4], -2.8 + i * 0.7, 1.15 + (i % 3) * 0.3, 3.5, 0.4, 0.28, 0.7); } }],
    ["食堂", "#c23a2c", "#fff4dc", (g) => { for (let i = 0; i < 6; i++) g("#c23a2c", -1.6 + i * 0.62, 2.9, 3.12, 0.56, 1, 0.06); g("#8a6036", 2.5, 0.8, 3.6, 1.2, 1.6, 0.8); for (let i = 0; i < 3; i++) g(["#e8c07a", "#f4f4f0", "#d8743a"][i], 2.15 + i * 0.36, 1.72, 3.6, 0.3, 0.16, 0.5); }],
    ["とけい", "#3a5a5a", "#e8f0e8", (g) => { for (let i = 0; i < 5; i++) { g("#8a6036", -2.4 + i * 1.2, 1.9, 3.1, 0.9, 0.9 + (i % 2) * 0.7, 0.14); g("#f7f4e8", -2.4 + i * 1.2, 2, 3.2, 0.6, 0.6, 0.05); g(DK, -2.4 + i * 1.2, 2.1, 3.24, 0.06, 0.26, 0.03); } g("#8a6036", 0, 0.5, 3.5, 6, 1, 0.8); }],
    ["くすり", "#4a9a7a", "#f4f8f4", box9(["#f4f4f0", "#4a9a7a", "#e8506a"])],
    ["おもちゃ", "#e0a02c", "#fff6d0", (g) => { for (let i = 0; i < 9; i++) g(["#d8433a", "#2f6fc4", "#e9b534", "#3f9a57", "#7b57b5"][i % 5], -2.6 + (i % 5) * 1.25, 0.5 + (i > 4 ? 1 : 0), 3.55, 1.1, 0.96, 0.9, (i % 3 - 1) * 0.12); }],
  ], IKARI = ["いかり屋", "#1f3f66", "#f2e6c4", (g) => { for (let i = 0; i < 3; i++) { const x = -2 + i * 2, c = ["#d2302c", "#2f62b8", "#e8b820"][i]; g("#c9ccd0", x, 0.6, 3.55, 1.7, 1.2, 1.2); g(c, x, 1.5, 3.55, 0.7, 0.3, 1.1); g("#1c1f26", x, 1.78, 3.5, 0.5, 0.26, 0.5); for (const u of [-1, 1]) for (const v of [-1, 1]) g("#1c1f26", x + u * 0.42, 1.4, 3.55 + v * 0.36, 0.2, 0.36, 0.36); } }];
  const WALL = ["#e8dcc4", "#d8cbb4", "#c9d2cc", "#e0cfc4", "#cfc4b4", "#dfe0d4"], ROOF = ["#8a5a48", "#6a7a86", "#7a7068", "#5f7a78", "#94705a"];
  G.VENUES.arcade = {
    jp: "アーケード商店街", flat: true, sky: "#b9cdd4", sun: "#fff0d4", sunI: 2.7, hemi: ["#dfe8ea", "#a08a74", 1.3], dir: [-0.42, 1, 0.44], fog: [66, 180], env3: ["#a9c0ca", "#fff4dc", "#8a7868"], dust: 0.6,
    ground: ["#b4aa9a", "#bfb5a4", "#a89e90"], grass: 0, isle: ["#6f9a54", "#e6dcc8"], side: "#8f9aa0", post: "#7d8a90", rough: 0.62, env: 0.5, markers: false,
    line: { c: "#f4efe2", w: 0.22, in: 0.08, on: ["stone", "steel"] }, pipe: ["#f4efe2", "#2f8a86", "#e0a02c", "#2b2622"],
    // ガラス屋根から入る日ざし：骨組みの影が、しまになって落ちる
    light: (x, z) => 0.86 + 0.26 * G.smooth01((Math.sin(x * 0.52 + z * 0.12) + 0.45) * 2.4),
    landMap(T) {
      const c = document.createElement("canvas"); c.width = c.height = 256; const q = c.getContext("2d"); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 214 + ((i * 7 + j * 13 + i * j) % 5) * 9; q.fillStyle = `rgb(${v},${v},${v - 4})`; q.fillRect(i * 32, j * 32, 32, 32); q.fillStyle = "rgba(60,50,40,.35)"; q.fillRect(i * 32, j * 32, 32, 2); q.fillRect(i * 32, j * 32, 2, 32); }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
    },
    // 床：タイルのもよう、赤いじゅうたん、畳のへり、板のつぎ目、歩道橋の鉄板
    road(c, s, lat, half, tr) {
      const u = tr.surface(s, lat), k = Math.floor(s / 2.4), j = Math.floor((lat + 60) / 2.4);
      if (u === "stone") { const m = (k + j) % 2 === 0 ? 0 : (k * 3 + j) % 4 === 0 ? 2 : 1; c.lerp(TILE[m], m === 1 ? 0.5 : 0.62); }
      else if (u === "carpet") { c.lerp(RED, 0.86); if (Math.abs(Math.abs(lat) - half * 0.8) < 0.28) c.lerp(GOLD, 0.8); else if ((k + j) % 4 === 0) c.multiplyScalar(1.22); }
      else if (u === "tatami") { if (Math.abs((s / 4.2) % 1 - 0.5) > 0.45 || Math.abs(lat) < 0.2) c.multiplyScalar(0.4); }
      else if (u === "wood") { if (((s / 1.3) % 1 + 1) % 1 < 0.2) c.multiplyScalar(0.6); }
      else if (u === "steel") { if (((s * 1.7 + lat * 1.7) % 1 + 1) % 1 < 0.22) c.multiplyScalar(1.18); }
    },
    isleTop({ f, tr, box, group, r, h }) { for (let s = f.s0 + 5; s < f.s0 + f.len - 5; s += 4.2) { const q = tr.at(s, f.c), w = tr.isleAt(s).w, g = group(q.x, h, q.z, q.dir); for (let i = 0; i < 6; i++) { g("#4f8a44", (r() - 0.5) * w * 1.3, 0.3, (r() - 0.5) * 3.2, 0.7, 0.6, 0.7, r()); g(["#e8506a", "#f4d03c", "#f4f4f0", "#f08a3c"][i % 4], (r() - 0.5) * w * 1.3, 0.68, (r() - 0.5) * 3.2, 0.4, 0.3, 0.4, r()); } } },
    dress(k) {
      const { tr, r, box, group, clear, nearest, board, glow, x0, x1, z0, z1 } = k, used = [], lit = []; let made = 0;
      const free = (x, z, w, d, gap) => { for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const X = x + u * w / 2, Z = z + v * d / 2; for (let i = 0; i < tr.N; i += 2) { const e = tr.half[i] + tr.runoff + gap; if ((tr.x[i] - X) ** 2 + (tr.z[i] - Z) ** 2 < e * e) return false; } } return !used.some(q => Math.abs(q[0] - x) < (q[2] + w) / 2 - 0.05 && Math.abs(q[1] - z) < (q[3] + d) / 2 - 0.05); };
      // 操縦台カメラからも、道がかくれない高さにする
      const eye = G.STAND[tr.def.base || tr.def.id] || [0, 60, z1 + 20], look = []; for (let i = 0; i < tr.N; i += 3) for (const u of [-0.8, 0, 0.8]) { const p = tr.at(i * tr.ds, u * tr.half[i]); look.push([p.x, p.y + 0.5, p.z]); }
      const seen = (x, z, w, d, H) => look.every(([X, Y, Z]) => { if (Math.abs(X - x) > 40 || Math.abs(Z - z) > 40) return true; const q = Math.max(0, (H - Y) / (eye[1] - Y)), dx = (eye[0] - X) * q, dz = (eye[2] - Z) * q; let a = 0, b = 1; for (const [o, v, c, h] of [[X, dx, x, w / 2], [Z, dz, z, d / 2]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(o - c) > h) return true; continue; } const m = (c - h - o) / v, n = (c + h - o) / v; a = Math.max(a, Math.min(m, n)); b = Math.min(b, Math.max(m, n)); } return a > b; });
      const high = (x, z, w, d, l) => l.find(H => { if (!seen(x, z, w, d, H)) return false; for (const u of [-1, 0, 1]) if (!clear(x + u * (w - d) / 2 * (w > d ? 1 : 0), z + u * (d - w) / 2 * (d > w ? 1 : 0), H, Math.min(w, d) / 2)) return false; return true; });
      const word = (t, bg, fg) => (q, w, h) => { q.fillStyle = bg; q.fillRect(0, 0, w, h); q.strokeStyle = fg; q.lineWidth = 6; q.strokeRect(8, 8, w - 16, h - 16); q.fillStyle = fg; q.textAlign = "center"; q.textBaseline = "middle"; q.font = "900 60px sans-serif"; q.fillText([...t].join(t.length < 4 ? "　" : ""), w / 2, h * 0.53, w - 44); };
      // 店：1階は日よけと店先の品、2階は窓。通りに向いて、すきまなくならぶ
      const shop = (x, z, ry, H, S) => {
        const g = group(x, 0, z, ry), c = WALL[r() * 6 | 0], c2 = S[1], up = H > 6; made++; g(c, 0, H / 2, 0, 7.96, H, 6); g(DK, 0, 1.75, 3.01, 6.9, 3.4, 0.06); for (const u of [-1, 1]) g("#6a5038", u * 3.7, 1.8, 3.05, 0.4, 3.6, 0.2); lit.push(["#ffd890", x + 3.06 * Math.sin(ry), 3.05, z + 3.06 * Math.cos(ry), 6.2, 0.5, 0.06, ry, 1.5]);
        for (let i = 0; i < 8; i++) g(i % 2 ? "#f4efe2" : c2, -3.5 + i, 3.95, 3.85, 1, 0.14, 1.9, 0, 0.36); for (let i = 0; i < 8; i++) g(i % 2 ? "#f4efe2" : c2, -3.5 + i, 3.5, 4.72, 1, 0.42, 0.1);
        S[3](g, r); board(x + 3.12 * Math.sin(ry), up ? 5.3 : 4.95, z + 3.12 * Math.cos(ry), ry, 0, up ? 6.4 : 4.4, up ? 1.7 : 1.1, word(S[0], c2, S[2])); g(DK, 0, up ? 5.3 : 4.95, 3.04, up ? 6.7 : 4.6, up ? 2 : 1.3, 0.1);
        if (H > 8) for (const u of [-2.2, 0, 2.2]) { g("#f4f1e6", u, H - 1.9, 3.03, 1.7, 1.7, 0.08); g("#6f96a8", u, H - 1.9, 3.08, 1.4, 1.4, 0.06); g("#f4f1e6", u, H - 1.9, 3.12, 0.12, 1.4, 0.04); } g(ROOF[r() * 5 | 0], 0, H + 0.12, 0, 8, 0.3, 6.1); g(c, 0, H + 0.42, 2.85, 8, 0.5, 0.3);
        if (r() < 0.5) { g("#c9ced2", -2 + r() * 3, H + 0.85, -1, 1.5, 1.1, 1.1); } else { for (const u of [-2.6, 2.6]) g("#8a9098", u, H + 1, -1.4, 0.12, 1.8, 0.12); g("#8a9098", 0, H + 1.8, -1.4, 5.4, 0.08, 0.08); for (let i = 0; i < 4; i++) g(["#f4f4f0", "#7fb0d0", "#e8a0a8"][(i + made) % 3], -1.8 + i * 1.2, H + 1.2, -1.4, 0.9, 1.1, 0.06); }
        // ガラス屋根のはし：店の上から、通りへ向かって弓なりにのびる
        if (H > 6.8) { for (let i = 0; i < 4; i++) g(i % 2 ? "#a9ced8" : "#bfe0e6", 0, H + 0.9 + [0, 0.62, 1.1, 1.4][i], 3.1 + i * 0.72, 7.9, 0.12, 0.84, 0, -[0.85, 0.65, 0.45, 0.25][i]); for (const u of [-3.95, 0, 3.95]) for (let i = 0; i < 4; i++) g("#f4f7f7", u, H + 1.02 + [0, 0.62, 1.1, 1.4][i], 3.1 + i * 0.72, 0.2, 0.16, 0.9, 0, -[0.85, 0.65, 0.45, 0.25][i]); }
      };
      let n = 0, ikari = 0; const face = (p, sd) => { const a = p.dir - sd * Math.PI / 2; return Math.round(a / (Math.PI / 2)) * Math.PI / 2; };
      for (const straight of [0.985, 0.8]) for (let s = 2; s < tr.len; s += 1) for (const sd of [1, -1]) {
        const i = tr.I(Math.round(s / tr.ds)); if (Math.max(Math.abs(tr.tx[i]), Math.abs(tr.tz[i])) < straight || tr.y[i] > 0.1) continue; const e = tr.at(s, 0), off = tr.half[i] + tr.runoff + 5.3, ry = face(e, -sd), dx = -Math.sin(ry), dz = -Math.cos(ry), x = e.x + dx * off, z = e.z + dz * off, w = Math.abs(dx) > 0.5 ? 6 : 8, d = w === 6 ? 8 : 6;
        if (!free(x, z, w, d, 1.7)) continue; const H = high(x, z, w, d, [9.6, 8.6, 7.2, 5.6]); if (!H) continue; used.push([x, z, w, d]); const main = !ikari && Math.abs(dx) < 0.5 && dz < 0 && H > 8 && x > -20 && x < 30; if (main) ikari = 1; shop(x, z, ry, H, main ? IKARI : SHOPS[n++ * 5 % SHOPS.length]);
      }
      // 通りの裏の家並みと、町のビル
      for (let z = z0 - 40; z < z1 + 34; z += 9.4) for (let x = x0 - 44; x < x1 + 44; x += 10.4) {
        const X = x + (r() - 0.5) * 1.6, w = 8 + r() * 1.8, d = 7 + r() * 1.4; if (!free(X, z, w, d, 2.4)) continue; const out = z < z0 - 14 || x < x0 - 16 || x > x1 + 16, H = high(X, z, w, d, out ? [16 - r() * 5, 10, 7, 4.6, 3.2] : [7.4 + r() * 1.6, 5.6, 4.2, 3, 2.2]); if (!H) continue; used.push([X, z, w, d]);
        const g = group(X, 0, z, 0), c = WALL[r() * 6 | 0]; g(c, 0, H / 2, 0, w, H, d); for (let y = H - 1.7; y > 1.4; y -= 3) for (let u = -w / 2 + 1.5; u < w / 2 - 0.9; u += 2.3) g(r() < 0.25 ? "#ffe2a0" : "#6f8a98", u, y, d / 2 + 0.03, 1.2, 1.3, 0.08);
        if (r() < 0.5 && H < 9) for (let i = 0; i < 4; i++) for (const v of [-1, 1]) g(ROOF[(x * 3 + z | 0) & 3], 0, H + 0.25 + i * 0.4, v * (d / 2 - 0.3 - i * 0.95), w + 0.6, 0.3, 1.2, 0, v * 0.38); else { g("#8f8a82", 0, H + 0.1, 0, w - 0.4, 0.24, d - 0.4); g(c, 0, H + 0.3, d / 2 - 0.1, w, 0.6, 0.25); if (r() < 0.6) { g("#d8dcde", w * 0.2, H + 1.4, -1, 2, 2, 2); g("#8a9098", w * 0.2, H + 0.4, -1, 2.2, 0.3, 2.2); } g("#c9ced2", -w * 0.25, H + 0.7, 0.6, 1.5, 1, 1); }
      }
      // 屋根の骨組み：通りをまたぐ白いアーチに、旗と丸い明かり。自分の車がかかると、すける
      let last = -99; for (let s = 12; s < tr.len - 8; s += 1) {
        const i = tr.I(Math.round(s / tr.ds)); if (s - last < 25 || Math.abs(tr.tx[i]) < 0.97 && Math.abs(tr.tz[i]) < 0.97 || tr.y[i] > 0.1) continue; const p = tr.at(s, 0), w = tr.half[i] + tr.runoff + 0.7; let near = false; for (let j = 0; j < tr.N; j += 3) if (tr.y[j] > 1 && Math.hypot(tr.x[j] - p.x, tr.z[j] - p.z) < 20) near = true; if (near) continue; last = s;
        const g = k.span(p.x, 0, p.z, p.dir, w + 2, 9), A = 8; for (const u of [-1, 1]) { g("#e8eeee", u * w, 4.6, 0, 0.55, 9.2, 0.55); g("#2f8a86", u * w, 0.5, 0, 0.9, 1, 0.9); g("#2f8a86", u * w, 9.1, 0, 0.8, 0.3, 0.8); }
        for (let j = 0; j < A; j++) { const a = Math.PI * j / A, b = Math.PI * (j + 1) / A, xa = -Math.cos(a) * w, xb = -Math.cos(b) * w, ya = 9.2 + Math.sin(a) * 4.2, yb = 9.2 + Math.sin(b) * 4.2; g("#f4f7f7", (xa + xb) / 2, (ya + yb) / 2, 0, Math.hypot(xb - xa, yb - ya) + 0.2, 0.5, 0.5, Math.atan2(yb - ya, xb - xa)); }
        g("#e8eeee", 0, 9.3, 0, w * 2, 0.2, 0.2); for (let j = 0; j < 9; j++) g(["#d8433a", "#e9b534", "#2f8a86", "#f4f4f0"][(j + (s | 0)) % 4], (j - 4) * w / 4.7, 8.75, 0, 0.8, 0.9, 0.08);
      }
      k.crowd(34);
      const put = (N, H, w, f) => { for (let i = 0, m = 0; i < 900 && m < N; i++) { const p = k.beside(r() * tr.len, r() < 0.5 ? -1 : 1, w + 0.35 + r() * 0.8); if (p.free < w + 0.2 || !free(p.x, p.z, w * 2, w * 2, 0.2) || !clear(p.x, p.z, H, w)) continue; used.push([p.x, p.z, w * 2, w * 2]); f(group(p.x, 0, p.z, Math.round(p.dir / 1.5708) * 1.5708 + 1.5708), m++, p); } };
      // 自動販売機・ベンチ・自転車・植木ばち・立て看板
      put(7, 3.1, 0.75, (g, i, p) => { const c = ["#d2302c", "#2f62b8", "#f4f4f0"][i % 3]; g(c, 0, 1.5, 0, 1.5, 3, 1.3); g("#dfeef4", 0, 2, 0.66, 1.2, 1.4, 0.06); for (let j = 0; j < 6; j++) g(["#e07a2c", "#3f9a57", "#7b57b5"][j % 3], -0.4 + (j % 3) * 0.4, 1.75 + (j > 2 ? 0.6 : 0), 0.7, 0.22, 0.42, 0.04); g(DK, 0, 0.5, 0.66, 1, 0.4, 0.06); });
      put(9, 1.4, 1.1, (g) => { for (const v of [-0.3, 0, 0.3]) g("#a5794a", 0, 0.75, v, 2.2, 0.12, 0.24); for (const u of [-0.8, 0.8]) g("#3a4048", u, 0.36, 0, 0.14, 0.72, 0.7); });
      put(12, 1.8, 0.9, (g, i) => { const c = ["#c23f2e", "#2f6ca8", "#3f8a68", "#e0a02c"][i % 4]; for (const u of [-0.62, 0.62]) { g("#22252b", u, 0.45, 0, 0.72, 0.72, 0.1, 0, 0, 0.785); g("#c8ccd0", u, 0.45, 0, 0.36, 0.36, 0.14, 0, 0, 0.785); } g(c, 0, 0.8, 0, 1.1, 0.12, 0.12); g(c, -0.3, 0.65, 0, 0.6, 0.1, 0.1, 0, 0, -0.7); g("#22252b", -0.42, 1.18, 0, 0.42, 0.1, 0.22); g("#8a9098", 0.55, 1.2, 0, 0.1, 0.8, 0.1); g("#c8b48a", 0.85, 1.05, 0, 0.44, 0.36, 0.5); });
      put(26, 1.7, 0.6, (g, i) => { g("#b0623c", 0, 0.4, 0, 0.8, 0.8, 0.8); g("#4f8a44", 0, 1.1, 0, 1, 0.8, 1, 0.5); if (i % 2) g(["#e8506a", "#f4d03c"][i % 4 >> 1], 0, 1.55, 0, 0.6, 0.24, 0.6); });
      // カーブの角の広場：屋台のワゴン、のぼり、積んだ箱
      const yard = (N, H, w, f) => { for (let i = 0, m = 0; i < 900 && m < N; i++) { const x = x0 - 8 + r() * (x1 - x0 + 16), z = z0 - 8 + r() * (z1 - z0 + 16), q = nearest(x, z); if (q[1] - tr.half[q[0]] - tr.runoff > 9 || !free(x, z, w * 2, w * 2, 0.9) || !clear(x, z, H, w)) continue; used.push([x, z, w * 2, w * 2]); f(group(x, 0, z, (r() - 0.5) * 0.4), m++); } };
      yard(9, 4.6, 1.9, (g, i) => { const c = ["#d8433a", "#2f8a86", "#e0a02c", "#3f8a4a"][i % 4]; g("#a5794a", 0, 1, 0, 3.2, 1.3, 1.8); for (const u of [-1.2, 1.2]) { g("#3a4048", u, 0.35, 0.95, 0.7, 0.7, 0.14); g("#c8b48a", u, 2.6, 0.7, 0.12, 2.6, 0.12); g("#c8b48a", u, 2.6, -0.7, 0.12, 2.6, 0.12); } for (let j = 0; j < 6; j++) g(j % 2 ? "#f4efe2" : c, -1.5 + j * 0.6, 3.95, 0, 0.6, 0.16, 2.6, 0, 0.14); for (let j = 0; j < 5; j++) g(["#e07a2c", "#5f9a3c", "#e8c23c", "#d23c34"][(i + j) % 4], -1.2 + j * 0.6, 1.85, 0.2, 0.5, 0.4, 0.9); });
      yard(14, 4.4, 0.7, (g, i) => { g("#8a9098", 0, 2.1, 0, 0.12, 4.2, 0.12); g(["#d8433a", "#2f62b8", "#3f8a4a", "#e0a02c"][i % 4], 0.55, 2.8, 0, 1, 2.6, 0.08); for (let j = 0; j < 3; j++) g("#f4efe2", 0.55, 3.6 - j * 0.75, 0.06, 0.5, 0.42, 0.04); g("#6a7078", 0, 0.15, 0, 0.9, 0.3, 0.9); });
      yard(16, 2.4, 1.1, (g) => { g("#c99a5b", 0, 0.6, 0, 1.5, 1.2, 1.3); g("#b98a4b", 0.4, 1.7, 0.1, 1.1, 0.9, 1, 0.3); g("#e6d3a8", 0, 1.22, 0, 0.2, 0.04, 1.3); if (r() < 0.6) g("#c99a5b", -1.1, 0.45, 0.4, 0.9, 0.9, 0.9, 0.5); });
      glow(lit);
    },
  };
})(window.GAME);
