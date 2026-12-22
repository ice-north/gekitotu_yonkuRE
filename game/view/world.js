// game/view/world.js - コースと会場の景色。路面・地形・パイプの柵・芝・小物（すべてその場で作る。画像ファイルなし）
(function (G) {
  const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const hash = (x, z) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = G.smooth01(x - i), g = G.smooth01(z - j); return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g; };
  G.noise2 = noise;
  const VENUE = {
    garden: { sky: "#a9c4c9", sun: "#ffe9c8", sunI: 2.9, hemi: ["#d6e6f5", "#8a8468", 1.25], dir: [-0.55, 1, 0.42], ground: ["#7f9a5c", "#93ab6c", "#6e8a50"], blade: ["#7f9f58", "#98b46a", "#b0c47c", "#6c8c4c"] },
  };
  const SURF = { dirt: ["#b39a7c", "#a08769", "#c4ad8f"], mud: ["#6b5642", "#5a4735", "#7a6550"], asphalt: ["#6a6c70", "#5e6064", "#77797c"], grass: ["#94a06e", "#88966a", "#a0aa7a"], ice: ["#cfe6ef", "#bcd9e6", "#e2f2f7"] };

  function grain(T, seed, lo, hi) {                            // 路面のざらつき（ドット調の濃淡）
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), r = rng(seed); x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { const v = Math.round((lo + r() * (hi - lo)) * 255), s = r() < 0.12 ? 4 : 2; x.fillStyle = `rgba(${v},${v},${v},.55)`; x.fillRect((r() * 128 | 0) * 2, (r() * 128 | 0) * 2, s, s); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.anisotropy = 8; return t;
  }

  G.buildWorld = function (tr, quality) {
    const T = THREE, V = VENUE[tr.def.venue] || VENUE.garden, root = new T.Group(), r = rng(20261), C = (h) => new T.Color(h), col = V.ground.map(C), tick = [];
    const geo = (pos, colr, uv, idx) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(colr, 3)); if (uv) g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    // 中心線までの距離
    const nearest = (x, z) => { let b = 0, md = 1e18; for (let i = 0; i < tr.N; i++) { const d = (tr.x[i] - x) ** 2 + (tr.z[i] - z) ** 2; if (d < md) { md = d; b = i; } } return [b, Math.sqrt(md)]; };
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < tr.N; i++) { x0 = Math.min(x0, tr.x[i]); x1 = Math.max(x1, tr.x[i]); z0 = Math.min(z0, tr.z[i]); z1 = Math.max(z1, tr.z[i]); }

    // ===== 路面 =====
    {
      const step = 0.5, n = Math.round(tr.len / step), cols = 17, pos = [], cc = [], uv = [], idx = [], c = new T.Color(), k2 = new T.Color();
      for (let i = 0; i <= n; i++) {
        const s = (i % n) * tr.len / n, half = tr.lerpAt(tr.half, s), W = half + tr.runoff + 0.25;
        for (let j = 0; j < cols; j++) {
          const lat = (j / (cols - 1) * 2 - 1) * W, p = tr.at(s, lat), q = Math.abs(lat) - half, nz = noise(p.x * 0.9, p.z * 0.9), nb = noise(p.x * 0.23 + 9, p.z * 0.23);
          const S = SURF[tr.surface(s + (nz - 0.5) * 3, Math.max(-half + 0.01, Math.min(half - 0.01, lat)))]; c.set(S[0]).lerp(k2.set(S[1]), nz).lerp(k2.set(S[2]), nb * 0.6);
          const line = Math.exp(-(((lat - Math.max(-1, Math.min(1, tr.lerpAt(tr.curv, s) * 14)) * half * 0.42) / (half * 0.42)) ** 2)); c.multiplyScalar(1 - line * 0.16);   // よく走る所は踏み固められて濃い
          const e = G.smooth01((q + 0.5 + (nz - 0.5) * 1.6) / 1.3); if (e > 0) c.lerp(k2.set(SURF.grass[nb > 0.5 ? 0 : 1]), e * 0.85);
          pos.push(p.x, p.y, p.z); cc.push(c.r, c.g, c.b); uv.push(p.x * 0.13, p.z * 0.13);
        }
        if (i) for (let j = 0; j < cols - 1; j++) { const a = (i - 1) * cols + j, b = a + cols; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      }
      const g = geo(pos, cc, uv, idx), nm = g.attributes.normal; if (nm.getY(20) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); }
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, map: grain(T, 11, 0.74, 1), roughness: 0.95, envMapIntensity: 0.35 })); m.receiveShadow = true; m.castShadow = true; root.add(m);
    }
    // ===== まわりの地形 =====
    const M = 46, hills = (x, z) => noise(x * 0.045, z * 0.045) * 2.6 + noise(x * 0.13, z * 0.13) * 0.7 - 1;
    const landY = (x, z, nd) => { const [b, d] = nd || nearest(x, z), e = tr.half[b] + tr.runoff, la = (x - tr.x[b]) * -tr.tz[b] + (z - tr.z[b]) * tr.tx[b], lat = la > 0 ? e : -e, y = tr.height(b * tr.ds, lat); return d < e + 0.1 ? Math.min(y, tr.height(b * tr.ds, la), tr.height(b * tr.ds, la * 0.7)) - 0.9 : y - 0.05 + (hills(x, z) - y) * G.smooth01((d - e) / 11); };
    {
      const cell = 1.6, nx = Math.ceil((x1 - x0 + M * 2) / cell), nz = Math.ceil((z1 - z0 + M * 2) / cell), pos = [], cc = [], uv = [], idx = [], c = new T.Color();
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 - M + i * cell, z = z0 - M + j * cell; pos.push(x, landY(x, z), z);
        const a = noise(x * 0.16, z * 0.16), stripe = Math.sin((x + z * 0.35) * 0.55) > 0 ? 0.12 : 0; c.copy(col[0]).lerp(col[1], a * 0.8 + stripe).lerp(col[2], noise(x * 0.5 + 5, z * 0.5) * 0.5); cc.push(c.r, c.g, c.b); uv.push(x * 0.1, z * 0.1);
        if (i && j) { const q = j * (nx + 1) + i; idx.push(q - nx - 2, q - 1, q - nx - 1, q - nx - 1, q - 1, q); }
      }
      const m = new T.Mesh(geo(pos, cc, uv, idx), new T.MeshStandardMaterial({ vertexColors: true, map: grain(T, 5, 0.7, 1), roughness: 1, envMapIntensity: 0.3 })); m.receiveShadow = true; root.add(m);
    }

    // ===== 箱を集めて1回で描く（小物はすべて箱の組み合わせ＝マシンと同じボクセル調） =====
    const boxes = []; const D = new T.Object3D();
    const box = (c, x, y, z, sx, sy, sz, ry, rx, rz) => boxes.push([c, x, y, z, sx, sy, sz, ry || 0, rx || 0, rz || 0]);
    const group = (x, y, z, ry) => (c, a, b, d, sx, sy, sz, r2, rx, rz) => box(c, x + a * Math.cos(ry) + d * Math.sin(ry), y + b, z - a * Math.sin(ry) + d * Math.cos(ry), sx, sy, sz, ry + (r2 || 0), rx, rz);

    // パイプの柵
    {
      const n = Math.round(tr.len / 1.0), g = new T.CylinderGeometry(0.17, 0.17, 1, 7); g.rotateX(Math.PI / 2);
      const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.45, envMapIntensity: 0.6 }), n * 2), a = C("#f3f1ea"), b = C("#d2302c"), b2 = C("#2f62b8"), gap = C("#22252b"); let q = 0;
      for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
        const s = i / n * tr.len, lat = sd * (tr.lerpAt(tr.half, s) + tr.runoff), s2 = (i + 1) / n * tr.len, p = tr.at(s, lat), p2 = tr.at(s2, sd * (tr.lerpAt(tr.half, s2) + tr.runoff)), dx = p2.x - p.x, dy = p2.y - p.y, dz = p2.z - p.z, l = Math.hypot(dx, dy, dz);
        D.position.set(p.x + dx / 2, p.y + dy / 2 + 0.17, p.z + dz / 2); D.rotation.set(0, 0, 0); D.scale.set(1, 1, l * 1.03); D.lookAt(p2.x + dx, p2.y + dy + 0.17, p2.z + dz); D.updateMatrix(); m.setMatrixAt(q, D.matrix);
        const cv = tr.lerpAt(tr.curv, s), k = Math.floor(i / 3) % 2; m.setColorAt(q++, i % 12 === 11 ? gap : k ? a : Math.abs(cv) > 0.035 ? b : b2);
      }
      m.castShadow = m.receiveShadow = true; root.add(m);
    }
    // ジャンプの踏み切りの目印・スタートライン
    for (const f of tr.features) if (f.type === "table" || f.type === "kicker") { const s = f.s0 + f.up - 0.15, half = tr.lerpAt(tr.half, s); for (let i = -7; i < 7; i++) { const lat = (i + 0.5) / 7 * half * 0.94, p = tr.at(s, lat); box(i % 2 ? "#e8b820" : "#23252b", p.x, p.y + 0.01, p.z, half * 0.94 / 7, 0.05, 0.4, p.dir); } }
    { const half = tr.lerpAt(tr.half, 0); for (let j = 0; j < 2; j++) for (let i = -8; i < 8; i++) { const p = tr.at(j * 0.55, (i + 0.5) / 8 * half); box((i + j) % 2 ? "#f4f4f0" : "#1d1f24", p.x, p.y + 0.012, p.z, half / 8, 0.03, 0.55, p.dir); }
      // スタートの門
      const w = half + tr.runoff + 0.5, p = tr.at(0.3, 0), g = group(p.x, p.y, p.z, p.dir); for (const s of [-1, 1]) { g("#30343d", s * w, 2.6, 0, 0.5, 5.2, 0.5); g("#d2302c", s * w, 0.4, 0, 0.9, 0.8, 0.9); } g("#c42a30", 0, 5, 0, w * 2 + 0.6, 1.3, 0.55); for (let i = -9; i <= 9; i++) g(i % 2 ? "#f4f4f0" : "#1d1f24", i * w / 9.4, 4.25, 0, w / 9.4, 0.32, 0.6); for (let i = -2; i <= 2; i++) g(i === 2 ? "#38d060" : "#ffcf40", i * 0.9, 5.05, 0.3, 0.5, 0.5, 0.1); }

    // ===== 人・操縦台・テント・コーン・タイヤ・木 =====
    const SH = ["#d8433a", "#2f6fc4", "#e9b534", "#3f9a57", "#eceae2", "#7b57b5", "#e77f2f", "#38a5a8"], SK = ["#e8b98f", "#c98f62", "#8a5a3a", "#f0c9a5"], HR = ["#2a211c", "#5a3a22", "#1c1c20", "#a8783c"];
    const person = (x, y, z, ry, rc) => {
      const g = group(x, y, z, ry), a = SH[r() * 8 | 0], sk = SK[r() * 4 | 0], pants = ["#2d3a55", "#4a4a4e", "#6b5a42"][r() * 3 | 0], h = 0.9 + r() * 0.18;
      for (const s of [-1, 1]) { g(pants, s * 0.24, 1.15 * h, 0, 0.4, 2.3 * h, 0.45); g("#2a2a2e", s * 0.24, 0.12, 0.1, 0.42, 0.24, 0.7); }
      g(a, 0, 3.15 * h, 0, 1.1, 1.75 * h, 0.62); g(sk, 0, 4.55 * h, 0, 0.72, 0.82, 0.72); g(HR[r() * 4 | 0], 0, 5 * h, -0.05, 0.8, 0.34, 0.82); if (r() < 0.4) { g(a, 0, 5.06 * h, 0, 0.86, 0.3, 0.86); g(a, 0, 4.95 * h, 0.55, 0.8, 0.1, 0.5); }
      if (rc) { for (const s of [-1, 1]) { g(a, s * 0.62, 3.3 * h, 0.25, 0.3, 0.8, 0.4); g(sk, s * 0.42, 2.95 * h, 0.7, 0.26, 0.28, 0.9); } g("#2b2e36", 0, 3.0 * h, 1.2, 0.85, 0.5, 0.3); g("#c8ccd4", 0.25, 3.7 * h, 1.2, 0.05, 1.1, 0.05); }
      else { const up = r() < 0.4; for (const s of [-1, 1]) g(up ? sk : a, s * 0.7, (up ? 4.5 : 2.95) * h, 0, 0.28, 1.5 * h, 0.34); }
    };
    // 置き場所：コース上の点 s の外側（左右 sd）へ off 離す。ほかの道に近すぎたら置かない
    const beside = (s, sd, off) => { const lat = sd * (tr.lerpAt(tr.half, s) + tr.runoff + off), p = tr.at(s, lat), [b, d] = nearest(p.x, p.z); p.free = d - tr.half[b] - tr.runoff; p.y = landY(p.x, p.z, [b, d]); return p; };
    // 固定カメラ（+z 側の上から見る）で、高さ H・半幅 w の物が道を隠さないか
    const clear = (x, z, H, w) => { for (let i = 0; i < tr.N; i++) { const e = tr.half[i] + tr.runoff, dx = Math.abs(tr.x[i] - x), dz = z - tr.z[i]; if (dx < w + e && dz > -e && dz - w - e * Math.sqrt(Math.max(0, 1 - (Math.max(0, dx - w) / e) ** 2)) < H * 0.84) return false; } return true; };
    { // 操縦台：スタート直線の外側
      let best = null; for (const sd of [-1, 1]) { const p = beside(18, sd, 15), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = Math.hypot(p.x - cx, p.z - cz); if (!best || d > best.d) best = Object.assign(p, { d, sd }); }
      const ry = best.dir + (best.sd > 0 ? Math.PI / 2 : -Math.PI / 2), g = group(best.x, best.y, best.z, ry), W = 22;
      for (let i = 0; i <= 6; i++) for (const d of [-2.4, 2.4]) g("#8c6a42", (i / 6 - 0.5) * W, 2.2, d, 0.45, 5.4, 0.45); for (let i = 0; i < 9; i++) g(i % 2 ? "#a88252" : "#9a7547", 0, 4.6, -2.4 + i * 0.6, W + 0.8, 0.22, 0.56);
      for (const y of [6.1, 7.1]) g("#d9d4c6", 0, y, 2.6, W + 0.6, 0.16, 0.16); for (let i = 0; i <= 10; i++) g("#d9d4c6", (i / 10 - 0.5) * W, 5.9, 2.6, 0.16, 2.6, 0.16);
      for (let i = 0; i < 11; i++) g(["#c42a30", "#f0eee6"][i % 2], (i / 10 - 0.5) * W, 3.6, 2.75, W / 11, 1.5, 0.1);
      for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * (W - 4); person(best.x + a * Math.cos(ry) + 0.8 * Math.sin(ry), best.y + 4.7, best.z - a * Math.sin(ry) + 0.8 * Math.cos(ry), ry, true); }
      for (let i = 0; i <= 3; i++) for (const d of [-2.6, 2.2]) g("#5a5e68", (i / 3 - 0.5) * W, 9, d, 0.3, 8.6, 0.3); for (let i = 0; i < 12; i++) g(i % 2 ? "#f0eee6" : "#2f62b8", (i / 11 - 0.5) * (W + 1), 13.4, -0.4, (W + 1) / 11.4, 0.25, 7, 0, 0.12);
      for (let i = 0; i < 8; i++) g("#8c6a42", W / 2 + 0.8 + i * 0.7, 4.3 - i * 0.56, -1, 0.75, 0.25, 2.4);
    }
    let made = 0; for (let k = 0; k < 900 && made < 34; k++) { const s = r() * tr.len, sd = r() < 0.5 ? -1 : 1, p = beside(s, sd, 1.4 + r() * 1.6); if (p.free < 1.1 || !clear(p.x, p.z, 4.6, 0.5) || (s < 34 || s > tr.len - 6)) continue; person(p.x, p.y, p.z, p.dir + (sd > 0 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.6, false); made++; }   // 観客
    made = 0; for (let k = 0; k < 900 && made < 5; k++) { const p = beside(r() * tr.len, r() < 0.5 ? -1 : 1, 9 + r() * 9), ry = p.dir + Math.floor(r() * 4) * Math.PI / 2; if (p.free < 8 || !clear(p.x, p.z, 10.4, 5)) continue; const g = group(p.x, p.y, p.z, ry), a = SH[made], b = "#f0eee6"; made++;   // ピットのテント
      for (const u of [-1, 1]) for (const v of [-1, 1]) g("#c8ccd4", u * 4.4, 3.6, v * 4.4, 0.22, 7.4, 0.22); for (let i = 0; i < 5; i++) { const w = 9.8 - i * 1.9; g(i % 2 ? b : a, 0, 7.4 + i * 0.55, 0, w, 0.56, w); }
      g("#b98f5c", 0, 2.4, 0, 6, 0.2, 2.4); for (const u of [-1, 1]) g("#8a8f98", u * 2.7, 1.2, 0, 0.2, 2.4, 2); g("#c42a30", -1.6, 2.9, 0, 1.6, 0.9, 1); g("#2b2e36", 1.4, 2.7, 0.2, 1.2, 0.5, 0.9); person(p.x + Math.sin(ry) * -2.4, p.y, p.z + Math.cos(ry) * -2.4, ry, false); }
    for (let i = 0; i < tr.N; i += 3) { const k = tr.curv[i]; if (Math.abs(k) < 0.075) continue; const sd = Math.sign(k), s = i * tr.ds, p = tr.at(s, sd * (tr.half[i] + tr.runoff + 0.75)); if (i % 6 === 0) { box("#f07a22", p.x, p.y + 0.05, p.z, 0.8, 0.1, 0.8, p.dir); box("#f07a22", p.x, p.y + 0.35, p.z, 0.46, 0.5, 0.46, p.dir); box("#f4f4f0", p.x, p.y + 0.68, p.z, 0.34, 0.2, 0.34, p.dir); box("#f07a22", p.x, p.y + 0.92, p.z, 0.22, 0.3, 0.22, p.dir); } }   // 内側のコーン
    { let q = 0; for (let i = 0; i < tr.N; i += 2) { const k = tr.curv[i]; if (Math.abs(k) < 0.07) continue; const sd = -Math.sign(k), p = tr.at(i * tr.ds, sd * (tr.half[i] + tr.runoff + 0.95)); q++; for (let j = 0; j < 2; j++) { box("#26282d", p.x, p.y + 0.25 + j * 0.44, p.z, 1.15, 0.4, 1.15, p.dir + j * 0.4); box("#26282d", p.x, p.y + 0.25 + j * 0.44, p.z, 1.15, 0.4, 1.15, p.dir + j * 0.4 + 0.785); } if (q % 2) box(q % 4 === 1 ? "#d2302c" : "#f0eee6", p.x, p.y + 0.94, p.z, 0.8, 0.1, 0.8, p.dir); } }   // 外側のタイヤ
    // 木・生け垣・花だん・石
    made = 0; for (let k = 0; k < 900 && made < 42; k++) { const x = x0 - 34 + r() * (x1 - x0 + 68), z = z0 - 34 + r() * (z1 - z0 + 68), nd = nearest(x, z); if (nd[1] < 21 || !clear(x, z, 19, 6)) continue; made++; const y = landY(x, z, nd), h = 7 + r() * 5, g = group(x, y, z, r() * 6), L = ["#6f9458", "#80a565", "#5f8450", "#94b474"];
      g("#6d4e33", 0, h / 2, 0, 1.3, h, 1.3); g("#6d4e33", 0.3, h * 0.8, 0.8, 0.5, 0.5, 2.4, 0.4); for (let i = 0; i < 30; i++) { const a = r() * 6.28, b = Math.acos(r() * 1.5 - 0.5), q = 3.6 + r() * 1.2, sz = 1.8 + r() * 1.6; g(L[r() * 4 | 0], Math.sin(b) * Math.cos(a) * q, h + 1.6 + Math.cos(b) * q * 0.8, Math.sin(b) * Math.sin(a) * q, sz, sz, sz, r()); } }
    for (const [ax, az, bx, bz] of [[x0 - 38, z0 - 38, x1 + 38, z0 - 38], [x1 + 38, z0 - 38, x1 + 38, z1 + 38], [x1 + 38, z1 + 38, x0 - 38, z1 + 38], [x0 - 38, z1 + 38, x0 - 38, z0 - 38]]) { const l = Math.hypot(bx - ax, bz - az), n = l / 1.5 | 0, a = Math.atan2(bx - ax, bz - az); for (let i = 0; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; box(["#f1efe6", "#e4e1d4"][i % 2], x, hills(x, z) + 2, z, 0.25, 4.6, 1.2, a); } }
    made = 0; for (let k = 0; k < 500 && made < 60; k++) { const p = beside(r() * tr.len, r() < 0.5 ? -1 : 1, 1.2 + r() * 8); if (p.free < 1) continue; made++; if (r() < 0.45) { const s = 0.4 + r() * 1.1; box(["#8f8f88", "#a3a199", "#77776f"][r() * 3 | 0], p.x, p.y + s * 0.25, p.z, s * 1.3, s * 0.8, s, r() * 6); box("#9c9b92", p.x + s * 0.3, p.y + s * 0.5, p.z, s * 0.7, s * 0.5, s * 0.7, r() * 6); } else { const c = ["#f2d23c", "#e8577f", "#f4f2ea", "#8a62c8"][r() * 4 | 0]; for (let i = 0; i < 7; i++) { const x = p.x + (r() - 0.5) * 2.4, z = p.z + (r() - 0.5) * 2.4, h = 0.4 + r() * 0.35; box("#4d8a3a", x, p.y + h / 2, z, 0.05, h, 0.05); box(c, x, p.y + h, z, 0.24, 0.1, 0.24, r()); box("#e8a020", x, p.y + h + 0.05, z, 0.09, 0.08, 0.09); } } }

    { const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.75, envMapIntensity: 0.45 }), boxes.length), c = new T.Color(); D.rotation.order = "YXZ"; boxes.forEach((b, i) => { D.position.set(b[1], b[2], b[3]); D.scale.set(b[4], b[5], b[6]); D.rotation.set(b[8], b[7], b[9]); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, c.set(b[0])); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); }

    // ===== 芝の葉 =====
    const max = 16000; let blades;
    {
      const pos = [], cc = [], idx = []; for (let i = 0; i < 5; i++) { const a = i * 1.3, x = Math.cos(a) * 0.16 * (i ? 1 : 0), z = Math.sin(a) * 0.16 * (i ? 1 : 0), w = 0.045, lx = Math.cos(a * 2) * 0.14, lz = Math.sin(a * 2) * 0.14, h = 0.75 + (i % 3) * 0.16, n = pos.length / 3; pos.push(x - w * Math.sin(a), 0, z + w * Math.cos(a), x + w * Math.sin(a), 0, z - w * Math.cos(a), x + lx, h, z + lz); cc.push(0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 1.15, 1.15, 1.05); idx.push(n, n + 1, n + 2, n, n + 2, n + 1); }
      const g = geo(pos, cc, null, idx), nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
      const mt = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.3 }), U = { time: { value: 0 } }; mt.onBeforeCompile = (s) => { s.uniforms.time = U.time; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float time;").replace("#include <begin_vertex>", "vec3 transformed = position; { vec4 w0 = instanceMatrix * vec4(0., 0., 0., 1.); transformed.x += sin(time * 1.7 + w0.x * .35 + w0.z * .22) * .09 * position.y; }").replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = normalMatrix * vec3(0., 1., 0.);"); };
      blades = new T.InstancedMesh(g, mt, max); const c = V.blade.map(C), q = new T.Color(); let n = 0; D.rotation.order = "XYZ";
      for (let k = 0; k < max * 5 && n < max; k++) { const s = r() * tr.len, sd = r() < 0.5 ? -1 : 1, off = 0.25 + r() ** 1.8 * 13, lat = sd * (tr.lerpAt(tr.half, s) + tr.runoff + off), p = tr.at(s, lat), nd = nearest(p.x, p.z); if (nd[1] - tr.half[nd[0]] - tr.runoff < 0.22) continue; const h = 0.28 + r() * 0.25 + Math.min(0.3, off * 0.05); D.position.set(p.x, landY(p.x, p.z, nd) - 0.03, p.z); D.rotation.set(0, r() * 6.28, 0); D.scale.set(1 + r() * 0.7, h, 1 + r() * 0.7); D.updateMatrix(); blades.setMatrixAt(n, D.matrix); blades.setColorAt(n++, q.copy(c[r() * 4 | 0]).lerp(c[1], noise(p.x * 0.2, p.z * 0.2))); }
      blades.count = n; blades.receiveShadow = true; blades.frustumCulled = false; blades.userData.full = n; root.add(blades); tick.push(t => { U.time.value = t; });
    }
    return { root, V, blades, tick: (t) => tick.forEach(f => f(t)), landY };
  };
})(window.GAME);
