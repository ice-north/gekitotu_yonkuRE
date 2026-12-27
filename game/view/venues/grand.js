// game/view/venues/grand.js - 全国大会「ゲキトツ杯」の特設会場。夏の青空の下、満員の観客席、大きな画面、各地ののぼり旗、空には飛行船
(function (G) {
  const C = (h) => new THREE.Color(h), PAVE = C("#c9d3dc"), PAVE2 = C("#94b4d6"), TURF = C("#6fae58"), TURF2 = C("#5f9e4c"), LINE = C("#f8f8f4"), GOLD = "#f0b828", RED = "#d8323a", BLUE = "#2a5fc0", WHITE = "#f6f4ec", DK = "#20242e", RAIN = [RED, "#f08a24", GOLD, "#2f9a58", BLUE, "#8a48b8"], SKIN = ["#e8b98f", "#c98f62", "#f0c9a5"];
  G.VENUES.grand = {
    jp: "ゲキトツ杯 特設会場", sky: "#7fc0ea", sun: "#fff2d4", sunI: 3.2, hemi: ["#dcecfa", "#8a8a80", 1.25], dir: [0.5, 1, 0.42], fog: [84, 230], env3: ["#9cc8ea", "#fff6e0", "#8a94a0"], dust: 0.9,
    ground: ["#b9c5d1", "#a9b7c6", "#c9d2da"], blade: ["#7cae58"], grass: 0, isle: [BLUE, WHITE], side: "#5a6474", post: "#e8ecf0", rough: 0.8, env: 0.5, wind: 0.25,
    line: { c: "#ffffff", w: 0.26, in: 0.16, on: ["asphalt"] }, pipe: [RED, WHITE, BLUE, WHITE],
    hills: () => () => 0,
    // 会場の床：まん中は、しま模様に刈った芝。まわりは、白と水色の大きな市松もよう
    paint(c, x, z) { const e = (Math.abs(x) / 90) ** 4 + (Math.abs(z + 2) / 50) ** 4; if (e < 1) { c.lerp(Math.floor((x + 400) / 7) & 1 ? TURF : TURF2, 0.92); return; } if (e < 1.09) { c.lerp(LINE, 0.9); return; } const k = (Math.floor(x / 8) + Math.floor(z / 8)) & 1; c.lerp(k ? PAVE : PAVE2, 0.85); if ((((x + 400) % 8) < 0.22) || (((z + 400) % 8) < 0.22)) c.multiplyScalar(0.88); },
    road(c, s, lat, half, tr) {
      const u = tr.surface(s, lat), t = tr.tiltAt(s); if (u === "asphalt") { c.setRGB(0.17, 0.19, 0.24).multiplyScalar(0.96 + 0.05 * Math.sin(lat * 3.1)); if (t > 0.03) { const d = tr.tilts.find(f => tr.into(f, s) >= 0), b = Math.floor(Math.max(0, (-d.sd * lat / half + 1) / 2) * 5); c.lerp(C(b >= 4 ? "#b02028" : b === 3 ? "#a87a10" : b % 2 ? "#28427a" : "#1a2438"), Math.min(1, t * 5)); } }
      else if (u === "stone") { const k = Math.floor(s / 2) + Math.floor((lat + 60) / 2.4); c.multiplyScalar(k % 2 ? 1.1 : 0.88); }
      else if (u === "tatami") { if (((s / 4) % 1 + 1) % 1 < 0.05 || Math.abs(Math.abs(lat) - 2.4) < 0.12) c.setRGB(0.1, 0.16, 0.12); }
      else if (u === "wood" && ((s / 1.3) % 1 + 1) % 1 < 0.14) c.multiplyScalar(0.6);
    },
    dress(k) {
      const { T, tr, r, box, group, clear, nearest, board, glow, tick, root, x0, x1, z0, z1, SH } = k, used = [], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, pom = [], night = this.sunI < 2;
      const free = (x, z, w, pad) => { const q = nearest(x, z); return q[1] - tr.half[q[0]] - tr.runoff > w + (pad == null ? 1.2 : pad) && !used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + w); };
      const word = (t, bg, fg, px, sub) => (q, w, h) => { q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = fg; q.textAlign = "center"; q.textBaseline = "middle"; q.font = `italic 900 ${px || 54}px sans-serif`; q.fillText(t, w / 2, h * (sub ? 0.4 : 0.53), w - 30); if (sub) { q.font = `700 ${px * 0.42 | 0}px sans-serif`; q.fillText(sub, w / 2, h * 0.78, w - 30); } };
      const fan = (x, y, z, dir) => { box(SH[r() * 8 | 0], x, y + 0.55, z, 0.62, 1.1, 0.66, dir); box(SKIN[r() * 3 | 0], x, y + 1.35, z, 0.42, 0.48, 0.42, dir); if (r() < 0.3) pom.push([x, y + 1.9, z, RAIN[r() * 6 | 0], r() * 6]); };
      // 奥の大スタンド：画面の奥に、まっすぐ12段
      for (let i = 0; i < 26; i++) { const x = cx + (i - 12.5) * 7.2, z = z0 - 13; for (let j = 0; j < 12; j++) { box(j % 2 ? "#8fa3bc" : "#a4b6cb", x, 0.6 + j * 0.75, z - j * 1.7, 7.1, 1.2 + j * 1.5, 1.7); for (let m = 0; m < 5; m++) if (r() < 0.86) fan(x + (m - 2) * 1.35 + (r() - 0.5) * 0.3, 1.2 + j * 1.5, z - j * 1.7, 0); } box(RAIN[i % 6], x, 1.3, z + 1.1, 7.1, 2.4, 0.3); if (i % 2 === 0) { box("#dfe5ec", x, 13, z - 21, 0.6, 26, 0.6); } box(i % 2 ? WHITE : RED, x, 26, z - 14, 7.2, 0.4, 16, 0, -0.12); }
      // 大きな画面と、大会の名前
      { const z = z0 - 12, y = 32; for (const u of [-13, 13]) box("#59606a", cx + u, y / 2, z - 19.5, 1.2, y, 1.2); box(DK, cx, y + 3, z - 18, 34, 13, 1.4); box(GOLD, cx, y + 9.9, z - 18, 35, 0.8, 1.8); board(cx, y + 3, z - 17.2, 0, 0, 32, 11.4, word("ゲキトツ杯", "#121a30", "#ffd040", 84, "全国ラジコン選手権")); }
      // 左右の観客席：道の外側だけ。低く作り、手前の道をかくさない
      for (let s = 0; s < tr.len; s += 3.2) for (const sd of [-1, 1]) {
        const h = tr.lerpAt(tr.half, s) + tr.runoff, p = tr.at(s, sd * (h + 9)), c0 = tr.at(s, 0); if (Math.abs(p.x - cx) < Math.abs(c0.x - cx) + 4 || p.x > x0 && p.x < x1 || p.z < z0 + 4) continue; const e = tr.at(s, sd * (h + 1.5)); if (!free(p.x, p.z, 6, 0) || !clear(p.x, p.z, e.y + 9, 4)) continue;
        const a = tr.lerpAt(tr.tx, s), b = tr.lerpAt(tr.tz, s); for (let j = 0; j < 5; j++) { const lat = sd * (h + 3.2 + j * 1.8), x = tr.lerpAt(tr.x, s) - b * lat, z = tr.lerpAt(tr.z, s) + a * lat, y = e.y + 0.6 + j * 1.2; box(j % 2 ? "#8fa3bc" : "#a4b6cb", x, y / 2, z, 1.85, y, 3.7 + j * 0.3, c0.dir); for (let m = 0; m < 3; m++) if (r() < 0.85) fan(x + a * (m - 1) * 1.1, y, z + b * (m - 1) * 1.1, c0.dir); }
      }
      // 表彰台：いちばん広い空き地。金色のカップを飾る
      let spot = null; for (let i = 0; i < 700; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), q = nearest(x, z), d = q[1] - tr.half[q[0]] - tr.runoff; if (clear(x, z, 9, 5) && (!spot || d > spot[2])) spot = [x, z, d]; }
      if (spot && spot[2] > 6) { const [x, z] = spot, g = group(x, 0, z, 0); used.push([x, z, 6.4]); g(RED, 0, 0.12, 0, 12, 0.24, 8); g(GOLD, 0, 1.4, -1, 3, 2.8, 2.6); g("#c8ccd4", -3, 1, -1, 3, 2, 2.6); g("#b87a48", 3, 0.7, -1, 3, 1.4, 2.6); board(x, 1.7, z + 0.36, 0, 0, 1.6, 1.6, word("1", GOLD, "#5a3208", 100)); for (const [w, y, h] of [[1.6, 3, 0.4], [0.5, 3.6, 0.9], [1.3, 4.3, 0.6], [1.9, 5, 0.9], [2.2, 5.6, 0.3]]) g("#ffc838", 0, y, -1, w, h, w * 0.9); for (const u of [-1, 1]) { g("#ffc838", u * 1.35, 5.1, -1, 0.3, 1, 0.3); g("#ffc838", u * 1.1, 4.65, -1, 0.6, 0.25, 0.3); } }
      // 各地ののぼり旗
      const LAND = ["雪国", "北の港", "山里", "城下町", "都", "工場町", "砂の浜", "火の山", "南の島", "平野"], flags = [];
      for (let i = 0, a = 0; i < 1400 && a < 40; i++) { const p = k.beside(r() * tr.len, r() < 0.5 ? -1 : 1, 1.6 + r() * 1.4); if (p.free < 1.1 || !free(p.x, p.z, 0.8, 0.2) || !clear(p.x, p.z, 6, 0.8)) continue; used.push([p.x, p.z, 2.6]); const g = group(p.x, 0, p.z, 0), c = RAIN[a % 6]; g("#dfe5ec", 0, 2.7, 0, 0.14, 5.4, 0.14); g("#dfe5ec", 0.55, 5.2, 0, 1.2, 0.1, 0.1); g(c, 0.62, 3.4, 0, 1.06, 3.4, 0.08); if (a < 20) { const t = LAND[a % 10]; board(p.x + 0.62, 3.4, p.z + 0.06, 0, 0, 1, 3.3, (q, w, h) => { q.fillStyle = c; q.fillRect(0, 0, w, h); q.fillStyle = "#fff"; q.textAlign = "center"; q.textBaseline = "middle"; const n = t.length, px = Math.min(w * 0.7, h / (n + 0.8)); q.font = `900 ${px}px sans-serif`; [...t].forEach((ch, j) => q.fillText(ch, w / 2, h * (j + 1) / (n + 1))); }); } a++; }
      // ピットのテントと、整備する人たち
      k.tents(5); k.crowd(20);
      // 低いタイヤの壁と、花だん。道のきわを、はなやかに
      for (let s = 4; s < tr.len; s += 2.1) for (const sd of [-1, 1]) { if (Math.sin(s * 0.06 + sd * 2.2) < 0.35) continue; const p = k.beside(s, sd, 1.2); if (p.free < 1 || !free(p.x, p.z, 0.5, 0) || !clear(p.x, p.z, 1.6, 0.8)) continue; if (sd > 0) { box(DK, p.x, 0.32, p.z, 0.95, 0.64, 1.9, p.dir); box((s / 2.1 | 0) % 2 ? RED : WHITE, p.x, 0.8, p.z, 0.95, 0.32, 1.9, p.dir); } else { box("#6a4a34", p.x, 0.25, p.z, 1, 0.5, 2, p.dir); box("#4f9a48", p.x, 0.62, p.z, 0.9, 0.3, 1.9, p.dir); for (let i = 0; i < 3; i++) box([GOLD, "#f0708a", WHITE][i], p.x + (r() - 0.5) * 0.5, 0.86, p.z + (i - 1) * 0.5, 0.3, 0.24, 0.3); } }
      // 照明の柱。夕方の決勝では、明るくともる
      const lit = []; for (const [u, v] of [[-0.06, 0.1], [1.06, 0.1], [-0.08, 0.62], [1.08, 0.62]]) { const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v; if (!free(x, z, 1.4) || !clear(x, z, 22, 3)) continue; const g = group(x, 0, z, 0); g("#7a828c", 0, 10, 0, 0.8, 20, 0.8); g("#59606a", 0, 21, 0, 7, 4, 0.6); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) lit.push([night ? "#fff4d8" : "#ffffff", x + (i - 2) * 1.3, 19.8 + j * 1.2, z + 0.45, 1, 0.9, 0.3, 0, night ? 3.4 : 1.2]); } glow(lit);
      // 応援のポンポンが、観客席でゆれる
      if (pom.length) { const l = pom.slice(0, 420), m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.8 }), l.length), D = new T.Object3D(); D.scale.setScalar(0.5); const set = t => { l.forEach((p, i) => { D.position.set(p[0] + Math.sin(t * 5 + p[4]) * 0.3, p[1] + Math.abs(Math.sin(t * 5 + p[4])) * 0.45, p[2] + 0.2); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.instanceMatrix.needsUpdate = true; }; l.forEach((p, i) => m.setColorAt(i, C(p[3]))); set(0); m.frustumCulled = false; root.add(m); tick.push(set); }
      // 飛行船：会場の空を、ゆっくり回る
      { const g = new T.Group(), one = new T.BoxGeometry(1, 1, 1), put = (c, x, y, z, w, h, d) => { const m = new T.Mesh(one, new T.MeshStandardMaterial({ color: c, roughness: 0.6 })); m.position.set(x, y, z); m.scale.set(w, h, d); g.add(m); }; for (let i = 0; i < 9; i++) { const q = Math.sin((i + 0.5) / 9 * Math.PI) ** 0.6; put(i % 4 === 0 ? RED : WHITE, (i - 4) * 1.6, 0, 0, 1.62, 4.6 * q, 4.6 * q); } put("#59606a", 0, -2.8, 0, 3.4, 1.1, 1.6); put(BLUE, -7.4, 1.6, 0, 1.8, 2.4, 0.3); put(BLUE, -7.4, -1.4, 0, 1.8, 2, 0.3); put(BLUE, -7.4, 0, 0, 1.8, 0.3, 5); root.add(g); tick.push(t => { const a = t * 0.05 + 4.2; g.position.set(cx + Math.cos(a) * 74, 40, z0 - 26 + Math.sin(a) * 10); g.rotation.y = -a - Math.PI / 2; }); }
    },
  };
})(window.GAME);
