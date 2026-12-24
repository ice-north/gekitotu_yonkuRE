// game/view/garageRoom.js - 増えていくガレージ：持っているマシンの棚、部品ボード、トロフィー、台数で広がる部屋
// 回転台のまわり（机・工具）は garageView.js。ここは、その後ろと横に足していく物
(function (G) {
  // 台数で決まる広さ。say … 広がったときの知らせ
  G.GARAGE_RANKS = [{ n: 1, jp: "机ひとつ" }, { n: 2, jp: "はじめての棚" }, { n: 5, jp: "趣味の部屋" }, { n: 10, jp: "工房" }, { n: 17, jp: "コレクターの館" }, { n: 26, jp: "夢のミュージアム" }];
  G.garageRank = (n) => { let r = 0; G.GARAGE_RANKS.forEach((q, i) => { if (n >= q.n) r = i; }); return r; };
  const PER = 6, UX = [3.0, -3.0, 5.75, -5.75], ROWY = [0.95, 0.06, 1.84, 2.73], SX = 0.62, Z = -3.05, COARSE = 3;
  G.makeRoom = function (scene, icon) {
    const T = THREE, mats = {}, M = (c, o) => { const k = c + JSON.stringify(o || ""); return mats[k] || (mats[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o))); }, lit = (c, k) => mats["L" + c + k] || (mats["L" + c + k] = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k || 1.6) })), geo = new T.BoxGeometry(1, 1, 1);
    const base = new T.Group(), cars = new T.Group(), prizes = new T.Group(); scene.add(base, cars, prizes); let key = "", want = [], have = new Map(), jobs = [], half = 3.2, board = null, bkey = "", pkey = "", bjobs = [], hits = [];
    const box = (g, c, x, y, z, w, h, d, o, ry) => { const m = new T.Mesh(geo, o && o.isMaterial ? o : M(c, o)); m.position.set(x, y, z); m.scale.set(w, h, d); if (ry) m.rotation.y = ry; m.receiveShadow = true; g.add(m); return m; };
    const paint = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = c; return t; };
    const plane = (g, tex, x, y, z, w, h, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, color: new T.Color(k || 1, k || 1, k || 1) })); m.position.set(x, y, z); m.userData.own = true; g.add(m); return m; };
    const wipe = (g) => { g.traverse(m => { if (m.userData.own) { m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); g.clear(); };
    const slot = (i) => { const last = i >= PER * UX.length, u = last ? (i - PER * UX.length) >> 1 : Math.floor(i / PER), q = last ? 6 + (i & 1) : i % PER; return [UX[u] + (q % 2 ? SX : -SX), ROWY[q >> 1], Z]; };
    // ===== 部屋：広さと台数が変わったときだけ建て直す =====
    function build(rank, n) {
      wipe(base); const g = base, wood = rank > 3 ? "#5f3c26" : rank > 1 ? "#7d5636" : "#94704a", units = Math.min(UX.length, Math.ceil((n - 1) / PER)), top = n - 1 > PER * UX.length; half = [3.4, 4.6, 5, 7.3, 7.6, 7.8][rank]; const W = half + 0.7;
      // 壁と床、机の足
      const wall = ["#b9a27c", "#b9a27c", "#a9bccb", "#8c9aa6", "#6b3f3a", "#2c3a5c"][rank]; for (const s of [-1, 1]) if (W > 6) box(g, rank > 1 ? wall : "#a98f68", s * (6 + (W - 6) / 2), 0.95, -3.6, W - 6, 6.9, 0.2); if (rank > 1) box(g, wall, 0, 0.95, -3.46, 12, 6.9, 0.02);
      for (const s of [-1, 1]) box(g, rank > 1 ? wall : "#a98f68", s * W, 0.95, -0.4, 0.2, 6.9, 6.6); box(g, rank > 3 ? "#d8a83a" : "#6d4e33", 0, 4.36, -3.4, W * 2, 0.16, 0.2);
      if (rank > 2) for (let i = 0; i < 18; i++) for (let j = 0; j < 7; j++) box(g, (i + j) % 2 ? rank > 4 ? "#e8d8a0" : "#d8dce2" : rank > 4 ? "#1c2438" : "#33383f", -8.5 + i, -2.45, -3 + j, 1, 0.06, 1, { roughness: 0.35 }); else box(g, rank > 1 ? "#8a6a4a" : "#6a6f78", 0, -2.45, 0, W * 2, 0.06, 7.4);
      for (const x of [-4.2, 4.2]) for (const z of [-2.8, 3]) box(g, "#5d4128", x, -1.4, z, 0.3, 2.1, 0.3); box(g, "#7a5636", 0, -0.5, 3.4, 9, 0.36, 0.1);
      // 棚
      for (let u = 0; u < units; u++) { const x = UX[u], rows = top ? 4 : 3, h = rows * 0.89 + 0.12; for (const s of [-1, 1]) box(g, wood, x + s * 1.32, h / 2 - 0.1, Z, 0.08, h, 1.06); box(g, wood, x, h / 2 - 0.1, Z - 0.5, 2.6, h, 0.05); for (let r = 0; r <= rows; r++) { box(g, wood, x, r * 0.89 - 0.02, Z, 2.62, 0.07, 1.08); if (rank > 1 && r) box(g, "", x, r * 0.89 - 0.08, Z + 0.46, 2.4, 0.025, 0.03, lit(rank > 3 ? "#ffe2a0" : "#fff2d8", 1.5)); } }
      if (rank > 0) {      // ポスターと電球
        for (const [x, c, t] of [[-0.95, "#c8382c", "激突"], [0.05, "#2a5aa0", "全開"]]) plane(g, paint(128, 176, (q, w, h) => { q.fillStyle = c; q.fillRect(0, 0, w, h); q.fillStyle = "#fff"; q.fillRect(8, 8, w - 16, 4); q.font = "italic 900 52px sans-serif"; q.textAlign = "center"; q.fillText(t, w / 2, 74, 110); q.fillStyle = "#ffd23a"; for (let i = 0; i < 5; i++) q.fillRect(12 + i * 21, 104 + (i % 2) * 20, 21, 20); q.fillStyle = "#fff"; q.font = "700 14px sans-serif"; q.fillText("RC GRAND PRIX", w / 2, 164); }), x, 3.55, -3.42, 0.72, 0.98); }
      if (rank > 1) { plane(g, paint(512, 128, (q, w, h) => { q.font = "italic 900 84px sans-serif"; q.textAlign = "center"; q.textBaseline = "middle"; for (const [b, c] of [[26, "#ff3a6a"], [10, "#ff7a9a"], [0, "#fff0f4"]]) { q.shadowColor = "#ff2a5a"; q.shadowBlur = b; q.fillStyle = c; q.fillText("MY GARAGE", w / 2, h / 2, 480); } }), 1.55, 3.95, -3.4, 2.3, 0.56, 1.5); box(g, "#7a2a34", 0, -2.4, 4.6, 5, 0.04, 2.4); box(g, "#e8c890", 0, -2.38, 4.6, 4.6, 0.04, 2); }
      if (rank > 2) { const x = -half + 0.4, z = 0.2; for (let i = 0; i < 5; i++) { box(g, "#c8302a", x, -2.1 + i * 0.52, z, 0.9, 0.48, 1.3); box(g, "#d8dce2", x + 0.47, -2.0 + i * 0.52, z, 0.04, 0.06, 0.9, { metalness: 0.7, roughness: 0.3 }); } for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.34, 18), M("#24272c")); m.position.set(half - 0.5, -2.25 + i * 0.35, 0.4); m.userData.own = false; g.add(m); const q = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.36, 14), M("#c8ccd4", { metalness: 0.5 })); q.position.copy(m.position); g.add(q); } }
      if (rank > 3) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { box(g, "#d8a83a", s * (1.3 + i * 0.9) * 1.7, 4.2, -1.6, 0.14, 0.14, 0.14, { metalness: 0.6, roughness: 0.3 }); box(g, "", s * (1.3 + i * 0.9) * 1.7, 4.05, -1.6, 0.22, 0.14, 0.22, lit("#ffe9b0", 2)); } box(g, "#7a1f28", 0, -2.4, 1.4, 1.8, 0.05, 6.4); for (const s of [-1, 1]) { box(g, "#8a5a34", s * 4.6, -1.95, 4.9, 1.9, 0.5, 0.9); box(g, "#a8322c", s * 4.6, -1.62, 4.85, 1.7, 0.22, 0.8); box(g, "#a8322c", s * 4.6, -1.2, 5.25, 1.7, 0.8, 0.22); } }
      if (rank > 4) { for (let i = 0; i < 17; i++) box(g, "", (i - 8) * 0.95, 4.2, -3.25, 0.13, 0.13, 0.1, lit(["#ffd23a", "#ff7a5a", "#7adcff"][i % 3], 2.2)); for (const s of [-1, 1]) { box(g, "#f0c040", s * 1.75, -2.1, 2.6, 0.12, 1, 0.12, { metalness: 0.7, roughness: 0.25 }); box(g, "#f0c040", s * 1.75, -1.5, 2.6, 0.2, 0.2, 0.2, { metalness: 0.7, roughness: 0.25 }); } plane(g, paint(512, 96, (q, w, h) => { q.fillStyle = "#1c2438"; q.fillRect(0, 0, w, h); q.strokeStyle = "#ffcf50"; q.lineWidth = 6; q.strokeRect(5, 5, w - 10, h - 10); q.fillStyle = "#ffe08a"; q.font = "900 48px sans-serif"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText("全26台 制覇", w / 2, h / 2 + 3); }), -3.1, 3.92, -3.38, 2.3, 0.44); }
    }
    // ===== 部品ボード：買った部品の絵を、1枚の板に並べる =====
    function pegs(ids, rank) {
      if (board) { wipe(board); scene.remove(board); board = null; } if (!ids.length) return; board = new T.Group(); scene.add(board); const cols = 11, rows = 5, cv = paint(cols * 72, rows * 72, (q, w, h) => { q.fillStyle = rank > 3 ? "#3a2a22" : "#e2d3ae"; q.fillRect(0, 0, w, h); q.fillStyle = "#0003"; for (let x = 12; x < w; x += 24) for (let y = 12; y < h; y += 24) q.fillRect(x, y, 3, 3); });
      const by = rank ? 1.78 : 2.85; box(board, "#6d4e33", 0, by, -3.44, 3.02, 1.42, 0.06); const m = plane(board, cv, 0, by, -3.4, 2.9, 1.32); const order = G.PARTS.map(p => p.id); bjobs = ids.map(id => () => { const im = new Image(), k = order.indexOf(id); im.onload = () => { if (!m.material.map) return; cv.userData.getContext("2d").drawImage(im, k % cols * 72 + 3, Math.floor(k / cols) * 72 + 3, 66, 66); cv.needsUpdate = true; }; im.src = icon(id); });
    }
    // ===== トロフィー：制覇した大会ごとに1つ =====
    const by0 = () => key[0] === "0" ? 1.1 : 0; function cups(list) { wipe(prizes); const got = list.filter(Boolean).length; if (!got) return; const up = by0(); prizes.position.y = up; box(prizes, "#6d4e33", 0, 2.62, -3.26, 2.9, 0.07, 0.42); list.forEach((c, i) => { if (!c) return; const x = (i - 3) * 0.4, col = c === "silver" ? "#d4dae2" : c === "chrome" ? "#6a7280" : "#ffc838", o = { metalness: 0.55, roughness: 0.25, envMapIntensity: 1.6, emissive: col, emissiveIntensity: 0.28 }; box(prizes, "#2a2024", x, 2.71, -3.26, 0.2, 0.1, 0.2); box(prizes, col, x, 2.79, -3.26, 0.06, 0.1, 0.06, o); const q = new T.Mesh(new T.CylinderGeometry(0.12, 0.06, 0.19, 14), M(col, o)); q.position.set(x, 2.92, -3.26); prizes.add(q); for (const s of [-1, 1]) box(prizes, col, x + s * 0.14, 2.94, -3.26, 0.03, 0.1, 0.03, o); }); }
    const R = {
      get half() { return half; }, get cars() { return have; }, get left() { return jobs.length + bjobs.length; },
      // d = { cars: [{ id, color, parts }]（回転台の1台をのぞく）, n: 持っている台数, parts: [部品], cups: [大会ごと] }
      set(d) {
        const rank = G.garageRank(d.n), k = rank + "/" + Math.ceil((d.n - 1) / PER); if (k !== key) { key = k; build(rank, d.n); bkey = ""; } const b = d.parts.slice().sort().join(); if (b !== bkey) { bkey = b; pegs(d.parts, rank); } const c = d.cups.join(); if (c !== pkey) { pkey = c; cups(d.cups); }
        want = d.cars.map((q, i) => ({ q, i, k: q.id + (q.color || "") + JSON.stringify(q.parts) })); const keep = new Set(want.map(w => w.k)); for (const [n, o] of have) if (!keep.has(n)) { cars.remove(o); o.userData.car.userData.off(); have.delete(n); }
        const put = (o, i) => { const [x, y, z] = slot(i); o.position.set(x, y, z); }; for (const w of want) if (have.has(w.k)) put(have.get(w.k), w.i);
        jobs = want.filter(w => !have.has(w.k)).map(w => () => { const c2 = G.carMesh.create(w.q.id, w.q.color || null, COARSE, w.q.parts), h = new T.Group(); c2.scale.setScalar(0.0086); c2.rotation.y = 0.62; c2.traverse(m => { m.castShadow = false; }); h.add(c2); h.userData = { car: c2, id: w.q.id }; put(h, w.i); cars.add(h); have.set(w.k, h); });
      },
      // 1コマに1つずつ作る（画面を止めない）
      step() { const j = jobs.shift() || bjobs.shift(); if (j) j(); },
      hit(ray) { hits = [...have.values()]; let best = null, bd = 1e9; const b = new T.Box3(), p = new T.Vector3(); for (const h of hits) { b.min.set(h.position.x - 0.6, h.position.y - 0.02, h.position.z - 0.5); b.max.set(h.position.x + 0.6, h.position.y + 0.8, h.position.z + 0.55); if (ray.intersectBox(b, p)) { const d = p.distanceTo(ray.origin); if (d < bd) { bd = d; best = h; } } } return best; },
      glow(id) { for (const h of have.values()) { const on = h.userData.id === id; h.scale.setScalar(on ? 1.14 : 1); } },
    };
    return R;
  };
})(window.GAME);
