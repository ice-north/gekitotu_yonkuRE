// game/view/world.js - コースと会場の景色。路面・地形・パイプの柵・芝・小物（すべてその場で作る。画像ファイルなし）
(function (G) {
  const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const hash = (x, z) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = G.smooth01(x - i), g = G.smooth01(z - j); return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g; };
  G.noise2 = noise;
  // 会場ごとの色・光・飾りは game/view/venues/ に置く
  G.VENUES = {};
  const SURF = { puddle: ["#56646e", "#4a5862", "#64727c"], tatami: ["#8f9a58", "#828d4e", "#9ca866"], concrete: ["#8b909c", "#7e8390", "#9a9fab"], stone: ["#9a948c", "#8a847c", "#aca69e"], steel: ["#7c858f", "#6e7781", "#8d96a0"], dirt: ["#b39a7c", "#a08769", "#c4ad8f"], mud: ["#6b5642", "#5a4735", "#7a6550"], asphalt: ["#6a7f9c", "#5f7390", "#788cab"], grass: ["#94a06e", "#88966a", "#a0aa7a"], ice: ["#a9d3e6", "#8fc3dc", "#c9e6f2"], sand: ["#d9bf8c", "#c9ad78", "#e6d0a2"], wood: ["#94897c", "#85796c", "#a4998b"], carpet: ["#4a86a6", "#457f9f", "#5190b0"], snow: ["#b9cadb", "#a9bdd1", "#cddbe8"], deep: ["#e6edf4", "#dbe5ef", "#eff4f9"] };

  function grain(T, seed, lo, hi) {                            // 路面のざらつき（ドット調の濃淡）
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), r = rng(seed); x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { const v = Math.round((lo + r() * (hi - lo)) * 255), s = r() < 0.12 ? 4 : 2; x.fillStyle = `rgba(${v},${v},${v},.55)`; x.fillRect((r() * 128 | 0) * 2, (r() * 128 | 0) * 2, s, s); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.anisotropy = 8; return t;
  }

  // 体育館の床板
  function planks(T) {
    const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), r = rng(77);
    for (let i = 0; i < 8; i++) for (let y = -Math.floor(r() * 200); y < 512; y += 256) { const v = 205 + r() * 50 | 0; x.fillStyle = `rgb(${v},${v - 4},${v - 10})`; x.fillRect(i * 64, y, 64, 256); for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(90,60,30,${0.05 + r() * 0.08})`; x.fillRect(i * 64 + r() * 60, y + r() * 60, 1.5, 60 + r() * 130); } x.fillStyle = "rgba(60,36,16,.6)"; x.fillRect(i * 64, y, 64, 2); x.fillRect(i * 64, y, 2, 256); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  G.buildWorld = function (tr, quality) {
    const T = THREE, V = G.skyOf(G.VENUES[tr.def.venue] || G.VENUES.garden, tr), root = new T.Group(), r = rng(20261), C = (h) => new T.Color(h), col = V.ground.map(C), tick = [];
    const geo = (pos, colr, uv, idx) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(colr, 3)); if (uv) g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    // 中心線までの距離
    const nearest = (x, z) => { let b = 0, md = 1e18; for (let i = 0; i < tr.N; i++) { const d = (tr.x[i] - x) ** 2 + (tr.z[i] - z) ** 2; if (d < md) { md = d; b = i; } } return [b, Math.sqrt(md)]; };
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < tr.N; i++) { x0 = Math.min(x0, tr.x[i]); x1 = Math.max(x1, tr.x[i]); z0 = Math.min(z0, tr.z[i]); z1 = Math.max(z1, tr.z[i]); }

    const lit = V.light || (() => 1), N = tr.N, edgeS = tr.def.edge || "grass", bridges = [];
    // 地面から浮かせる区間：橋・桟橋（V.pier の路面）・体育館の坂
    const surfAt = (i) => tr.surface(i * tr.ds, 0), lift = new Uint8Array(N); for (let i = 0; i < N; i++) lift[i] = tr.over[i] ? 2 : V.pierAt ? V.pierAt(tr, i) ? 3 : 0 : V.pier && surfAt(i) === V.pier ? 3 : V.flat && tr.y[i] > 0.12 ? 1 : 0;
    { let a = -1; for (let k = 0; k <= N * 2; k++) { const on = tr.over[k % N]; if (on && a < 0 && (k > 0 || !tr.over[N - 1])) a = k; if (!on && a >= 0) { if (a < N) bridges.push({ a, b: k, mats: [], o: 1 }); a = -1; } if (k >= N && a < 0) break; } }
    // 川の上は道がない。その前後は、岸の壁を見せる
    const hole = new Uint8Array(N), shore = new Uint8Array(N); for (let i = 0; i < N; i++) if (tr.gapAt(i * tr.ds)) { hole[i] = 1; for (let k = -9; k <= 9; k++) shore[tr.I(i + k)] = 1; }
    const fadeMat = (o, b) => { const m = new T.MeshStandardMaterial(o); b.mats.push(m); return m; };

    // ===== 路面 =====
    {
      const step = 0.5, n = Math.round(tr.len / step), cols = tr.isles.length || V.fine || tr.moguls.length ? 43 : 19, col2 = (j, half, W) => { if (!V.flat) return (j / (cols - 1) * 2 - 1) * W; const c = (cols - 1) / 2, k = Math.abs(j - c), l = k <= c - 2 ? k / (c - 2) * half : k === c - 1 ? half + 0.03 : W; return j < c ? -l : l; }, pos = [], cc = [], uv = [], idx = [], c = new T.Color(), k2 = new T.Color(), parts = bridges.map(() => []);
      for (let i = 0; i <= n; i++) {
        const s = (i % n) * tr.len / n, half = tr.lerpAt(tr.half, s), W = half + tr.runoff + 0.25;
        for (let j = 0; j < cols; j++) {
          const lat = col2(j, half, W), p = tr.at(s, lat), q = Math.abs(lat) - half, nz = noise(p.x * 0.9, p.z * 0.9), nb = noise(p.x * 0.23 + 9, p.z * 0.23);
          const l1 = Math.max(-half + 0.01, Math.min(half - 0.01, lat)), S = SURF[tr.surface(s + (nz - 0.5) * 3, l1, null, true)]; c.set(S[0]).lerp(k2.set(S[1]), nz).lerp(k2.set(S[2]), nb * 0.6); if (V.road) V.road(c, s, lat, half, tr); if (tr.water.length && tr.surface(s + (nz - 0.5) * 2, l1) === "puddle") c.multiplyScalar(0.72);      // 水の下と、しみ出したふちは濃い
          const line = Math.exp(-(((lat - Math.max(-1, Math.min(1, tr.lerpAt(tr.curv, s) * 14)) * half * 0.42) / (half * 0.42)) ** 2)); c.multiplyScalar(1 - line * 0.16);   // よく走る所は踏み固められて濃い
          for (const f of tr.moguls) { const d = tr.into(f, s); if (d < 0) continue; const m = tr.mogul(f, d, lat / half), e0 = G.smooth01(Math.min(d, f.len - d) / 3) * G.smooth01((half - Math.abs(lat)) / 0.8); c.multiplyScalar(1 + e0 * (m * 0.62 - 0.36)); c.b *= 1 + e0 * (1 - m) * 0.1; }      // こぶの頂上は明るく、谷は暗く
          const e = V.flat ? (q > 0.02 ? 1.17 : 0) : G.smooth01((q + 0.5 + (nz - 0.5) * 1.6) / 1.3); if (e > 0) c.lerp(k2.set(SURF[V.edgeAt ? V.edgeAt(tr, s) : edgeS][nb > 0.5 ? 0 : 1]), e * 0.85); c.multiplyScalar(lit(p.x, p.z)); if (V.tone) V.tone(c, p.x, p.z);
          pos.push(p.x, p.y, p.z); cc.push(c.r, c.g, c.b); uv.push(p.x * 0.13, p.z * 0.13);
        }
        if (i && !(tr.goal && i === n) && !tr.gapAt((i - 0.5) * tr.len / n)) for (let j = 0; j < cols - 1; j++) { const a = (i - 1) * cols + j, b = a + cols, q = bridges.findIndex(u => { const w = i * tr.len / n / tr.ds, t = w < u.a ? w + N : w; return t >= u.a && t <= u.b; }); (q < 0 ? idx : parts[q]).push(a, b, a + 1, b, b + 1, a + 1); }
      }
      const g = geo(pos, cc, uv, idx.concat(...parts)); if (g.attributes.normal.getY(20) < 0) { for (const l of [idx, ...parts]) for (let i = 0; i < l.length; i += 3) { const t = l[i + 1]; l[i + 1] = l[i + 2]; l[i + 2] = t; } g.setIndex(idx.concat(...parts)); g.computeVertexNormals(); }
      const o = { vertexColors: true, map: grain(T, 11, V.grain || 0.74, 1), roughness: V.rough || 0.95, envMapIntensity: V.env || 0.35 }, add = (list, mat) => { const q = new T.BufferGeometry(); for (const k of ["position", "normal", "color", "uv"]) q.setAttribute(k, g.attributes[k]); q.setIndex(list); const m = new T.Mesh(q, mat); m.receiveShadow = m.castShadow = true; root.add(m); };
      add(idx, new T.MeshStandardMaterial(o)); parts.forEach((l, i) => add(l, fadeMat(o, bridges[i])));
    }
    // ===== まわりの地形 =====
    const M = 46, hills = V.hills ? V.hills({ tr, noise, x0, x1, z0, z1 }) : (x, z) => noise(x * 0.045, z * 0.045) * 2.6 + noise(x * 0.13, z * 0.13) * 0.7 - 1;
    // 地面の高さ。道の外は道の高さから丘へなだらかにつなぎ、道や橋の下では路面より必ず低くする
    const landY = (x, z) => {
      if (V.flat) return -0.06; if (V.drop && V.drop(tr, x, z)) return V.depth; let bi = -1, bd = 1e9, cap = 1e9;
      for (let i = 0; i < N; i++) { if (hole[i]) continue; const dx = x - tr.x[i], dz = z - tr.z[i], e = tr.half[i] + tr.runoff, d2 = dx * dx + dz * dz; if (lift[i] < 2) { const d = Math.sqrt(d2) - e; if (d < bd) { bd = d; bi = i; } } if (d2 < (e + 2.2) ** 2 && !(lift[i] === 3)) { const la = -dx * tr.tz[i] + dz * tr.tx[i], al = Math.abs(dx * tr.tx[i] + dz * tr.tz[i]); if (al < 1.2 && Math.abs(la) < e + 2.2) { const s = i * tr.ds, l = Math.max(-e, Math.min(e, la)), h = Math.min(tr.height(s, l), Math.abs(la) < e ? tr.height(s, l * 0.7) : 1e9); cap = Math.min(cap, h - (Math.abs(la) < e + 0.1 ? 0.9 : 0.05)); } } }
      const la = (x - tr.x[bi]) * -tr.tz[bi] + (z - tr.z[bi]) * tr.tx[bi], e = tr.half[bi] + tr.runoff, y = tr.height(bi * tr.ds, la > 0 ? e : -e), q = y - 0.05 + (hills(x, z) - y) * G.smooth01(Math.max(0, bd) / 11); let o = Math.min(cap, bd < 0.1 ? y - 0.9 : q); if (tr.river) { const k = G.smooth01((tr.riverD(x, z) - tr.riverW / 2) / 3); if (k < 1) o = Math.min(o, -3.2 + (o + 3.2) * k); } return o;
    };
    {
      const cell = 1.6, nx = Math.ceil((x1 - x0 + M * 2) / cell), nz = Math.ceil((z1 - z0 + M * 2) / cell), pos = [], cc = [], uv = [], idx = [], c = new T.Color();
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 - M + i * cell, z = z0 - M + j * cell; pos.push(x, landY(x, z), z);
        const a = noise(x * 0.16, z * 0.16), stripe = Math.sin((x + z * 0.35) * 0.55) > 0 ? 0.12 : 0; c.copy(col[0]).lerp(col[1], a * 0.8 + stripe).lerp(col[2], noise(x * 0.5 + 5, z * 0.5) * 0.5); if (V.paint) V.paint(c, x, z, pos[pos.length - 2], noise, tr); c.multiplyScalar(lit(x, z)); if (V.tone) V.tone(c, x, z); cc.push(c.r, c.g, c.b); uv.push(x * 0.1, z * 0.1);
        if (i && j) { const q = j * (nx + 1) + i; idx.push(q - nx - 2, q - 1, q - nx - 1, q - nx - 1, q - 1, q); }
      }
      const m = new T.Mesh(geo(pos, cc, uv, idx), new T.MeshStandardMaterial({ vertexColors: true, map: V.landMap ? V.landMap(T, tr.def) : V.flat ? planks(T) : grain(T, 5, V.grain || 0.7, 1), roughness: V.flat ? 0.42 : 1, envMapIntensity: V.flat ? 0.55 : 0.3 })); m.receiveShadow = true; root.add(m);
    }

    // ===== 箱を集めて1回で描く（小物はすべて箱の組み合わせ＝マシンと同じボクセル調） =====
    const boxes = []; const D = new T.Object3D();
    const box = (c, x, y, z, sx, sy, sz, ry, rx, rz) => boxes.push([c, x, y, z, sx, sy, sz, ry || 0, rx || 0, rz || 0]);
    const group = (x, y, z, ry) => (c, a, b, d, sx, sy, sz, r2, rx, rz) => box(c, x + a * Math.cos(ry) + d * Math.sin(ry), y + b, z - a * Math.sin(ry) + d * Math.cos(ry), sx, sy, sz, ry + (r2 || 0), rx, rz);

    // パイプの柵
    {
      const n = Math.round(tr.len / 1.0), g = new T.CylinderGeometry(0.17, 0.17, 1, 7); g.rotateX(Math.PI / 2);
      const inB = (i) => bridges.findIndex(u => { const w = i / n * N, t = w < u.a ? w + N : w; return t >= u.a && t <= u.b; }), P = V.pipe || ["#f3f1ea", "#d2302c", "#2f62b8", "#22252b"], [a, b, b2, gap] = P.map(C), fo = { roughness: 0.45, envMapIntensity: 0.6 }, sets = [[], ...bridges.map(() => [])];
      for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
        const s = i / n * tr.len; if (tr.goal && i === n - 1) continue; if (tr.gaps.length && (tr.gapAt(s) || tr.gapAt(s + 1))) continue; const lat = sd * (tr.lerpAt(tr.half, s) + tr.runoff), s2 = (i + 1) / n * tr.len, p = tr.at(s, lat), p2 = tr.at(s2, sd * (tr.lerpAt(tr.half, s2) + tr.runoff)), dx = p2.x - p.x, dy = p2.y - p.y, dz = p2.z - p.z, l = Math.hypot(dx, dy, dz);
        D.position.set(p.x + dx / 2, p.y + dy / 2 + 0.17, p.z + dz / 2); D.rotation.set(0, 0, 0); D.scale.set(1, 1, l * 1.03); D.lookAt(p2.x + dx, p2.y + dy + 0.17, p2.z + dz); D.updateMatrix();
        const cv = tr.lerpAt(tr.curv, s), k = Math.floor(i / 3) % 2; sets[inB(i) + 1].push([D.matrix.clone(), i % 12 === 11 ? gap : k ? a : Math.abs(cv) > 0.035 ? b : b2]);
      }
      sets.forEach((l, i) => { const m = new T.InstancedMesh(g, i ? fadeMat(fo, bridges[i - 1]) : new T.MeshStandardMaterial(fo), l.length); l.forEach((q, k) => { m.setMatrixAt(k, q[0]); m.setColorAt(k, q[1]); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); });
    }
    // 浮いている区間の側面と柱（橋・桟橋・体育館の坂）
    {
      const quad = (o, a, b, c, d) => { const n = o.p.length / 3; o.p.push(...a, ...b, ...c, ...d); o.i.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }, sides = [{ p: [], i: [] }, ...bridges.map(() => ({ p: [], i: [] }))];
      const E = (i, sd) => { const p = tr.at(i * tr.ds, sd * (tr.half[i] + tr.runoff + 0.22)); return [p.x, p.y, p.z]; };
      for (let i = 0; i < N; i++) { const j = tr.I(i + 1); if (hole[i] && hole[j] || tr.goal && !j) continue; if (!lift[i] && !lift[j] && !shore[i]) continue; const q = bridges.findIndex(u => (i >= u.a && i < u.b) || (i + N >= u.a && i + N < u.b)), o = sides[q + 1], th = (y, k) => shore[k] ? -3.4 : lift[k] >= 2 ? y - 0.55 : Math.min(y, -0.06); for (const sd of [-1, 1]) { const a = E(i, sd), b = E(j, sd); quad(o, a, b, [a[0], th(a[1], i), a[2]], [b[0], th(b[1], j), b[2]]); }
        if (lift[i] >= 2 && i % 6 === 0) for (const sd of [-1, 1]) { const a = E(i, sd), low = tr.cross.length ? (() => { for (let k = 0; k < N; k++) if (!lift[k] && Math.hypot(tr.x[k] - a[0], tr.z[k] - a[2]) < tr.half[k] + tr.runoff + 0.5) return true; return false; })() : false; if (low) continue; const y0 = lift[i] === 3 ? V.depth || -3 : landY(a[0], a[2]) - 0.5; box(V.post || "#8c6a42", a[0], (a[1] - 0.5 + y0) / 2, a[2], 0.5, a[1] - 0.5 - y0, 0.5, tr.dir[i]); } }
      // 川岸：道の切れ目の壁（がけ）
      for (const f of tr.gaps) for (const s of [f.s0 + f.up, f.s0 + f.up + f.span]) { const w = tr.lerpAt(tr.half, s) + tr.runoff + 0.22, e = s < f.s0 + f.len / 2 ? -0.02 : 0.02; for (let j = 0; j < 14; j++) { const a = tr.at(s + e, -w + w * 2 * j / 14), b = tr.at(s + e, -w + w * 2 * (j + 1) / 14); quad(sides[0], [a.x, a.y, a.z], [b.x, b.y, b.z], [a.x, -3.4, a.z], [b.x, -3.4, b.z]); } }
      sides.forEach((o, i) => { if (!o.p.length) return; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(o.p, 3)); g.setIndex(o.i); g.computeVertexNormals(); const mo = { color: V.side || "#a07a4e", roughness: 0.85, side: T.DoubleSide, envMapIntensity: 0.35 }, m = new T.Mesh(g, i ? fadeMat(mo, bridges[i - 1]) : new T.MeshStandardMaterial(mo)); m.castShadow = m.receiveShadow = true; root.add(m); });
    }
    // 道のはしの線（白線・ふち取りテープ）。その路面の所だけに引く
    if (V.line) {
      const g = new T.BufferGeometry(), p = [], cc = [], ix = [], n = Math.round(tr.len / 0.6), c = C(V.line.c); for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const s = i * tr.len / n, s2 = s + tr.len / n, h = tr.lerpAt(tr.half, s); if (tr.goal && i === n - 1) continue; if (tr.surface(s, sd * (h - 0.4)) !== V.line.on && ![].concat(V.line.on).includes(tr.surface(s, sd * (h - 0.4))) || (V.line.dash && Math.floor(s / 3) % 2)) continue; const h2 = tr.lerpAt(tr.half, s2), a = p.length / 3, w = V.line.w; for (const [u, l] of [[s, h], [s, h - w], [s2, h2], [s2, h2 - w]]) { const q = tr.at(u, sd * (l - V.line.in)), k = lit(q.x, q.z); p.push(q.x, q.y + 0.03, q.z); cc.push(c.r * k, c.g * k, c.b * k); } if (sd > 0) ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(cc, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.receiveShadow = true; root.add(m);
    }
    // 分岐の島：道の真ん中の盛り上がり
    for (const f of tr.isles) {
      const n = Math.ceil(f.len / 0.7), p = [], cc = [], ix = [], top = C((V.isle || ["#86a35c", "#e9e5d8"])[0]), rim = C((V.isle || ["#86a35c", "#e9e5d8"])[1]), h = 0.62;
      for (let i = 0; i <= n; i++) { const s = f.s0 + f.len * i / n, w = Math.max(0.04, tr.isleAt(s, 0.1).w); for (const [l, y, c] of [[-w, -0.6, rim], [-w, h * 0.8, rim], [-w + Math.min(0.28, w * 0.5), h, rim], [-w + Math.min(0.3, w * 0.55), h, top], [w - Math.min(0.3, w * 0.55), h, top], [w - Math.min(0.28, w * 0.5), h, rim], [w, h * 0.8, rim], [w, -0.6, rim]]) { const q = tr.at(s, f.c + l), y0 = tr.lerpAt(tr.y, s), k = lit(q.x, q.z) * (c === rim && Math.floor(s / 1.6) % 2 ? 0.72 : 1); p.push(q.x, y0 + y, q.z); cc.push(c.r * k, c.g * k, c.b * k); } if (i) for (let j = 0; j < 7; j++) { const a = (i - 1) * 8 + j, b = a + 8; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
      const m = new T.Mesh(geo(p, cc, null, ix), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide, envMapIntensity: 0.4 })); m.castShadow = m.receiveShadow = true; root.add(m);
      for (const e of [1.6, f.len - 1.6]) { const q = tr.at(f.s0 + e, f.c), g = group(q.x, tr.lerpAt(tr.y, f.s0 + e) + h, q.z, q.dir); if (e < 3) { g("#22252b", 0, 0.75, 0, 0.16, 1.5, 0.16); g("#f5c526", 0, 1.55, -0.05, 1.5, 0.8, 0.12); for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { g("#22252b", sd * (0.55 - k * 0.12), 1.55 + (k - 1) * 0.16, -0.13, 0.14, 0.16, 0.05); g("#22252b", sd * (0.55 - k * 0.12), 1.55 - (k - 1) * 0.16, -0.13, 0.14, 0.16, 0.05); } } }
      if (V.isleTop) V.isleTop({ f, tr, box, group, r, h });
    }
    // 加速パネル：光る矢印
    if (tr.pads.length) {
      const g = new T.BufferGeometry(), w = 0.5, k = 0.34; g.setAttribute("position", new T.Float32BufferAttribute([-w, 0, 0, 0, 0, k, 0, 0, k + 0.3, -w, 0, 0.3, w, 0, 0, w, 0, 0.3], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2]); const pl = [];
      for (const f of tr.pads) { if (f.cell) continue; const half = tr.lerpAt(tr.half, f.s0), a = (f.l0 == null ? -1 : f.l0) * half, b = (f.l1 == null ? 1 : f.l1) * half, nx = Math.max(1, Math.round((b - a) / 1.25)); for (let j = 0; j < 4; j++) for (let i = 0; i < nx; i++) { const s = f.s0 + 0.2 + j * f.len / 4, lat = a + (b - a) * (i + 0.5) / nx, p = tr.at(s, lat), q = tr.at(s + 0.6, lat); pl.push([p, q, j]); } for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const s = f.s0 + (j + 0.5) * f.len / 6, lat = a + (b - a) * (i + 0.5) / 6, p = tr.at(s, lat); box("#1b2030", p.x, p.y + 0.012, p.z, (b - a) / 6, 0.03, f.len / 6 + 0.02, p.dir); } }
      const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }), pl.length), c = new T.Color(); pl.forEach(([p, q], i) => { D.position.set(p.x, p.y + 0.05, p.z); D.rotation.set(0, 0, 0); D.scale.set(1, 1, 1); D.lookAt(q.x, q.y + 0.05, q.z); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, c.set("#fff")); }); m.frustumCulled = false; root.add(m);
      tick.push((t) => { pl.forEach((q, i) => { const k = 0.5 + 2.6 * Math.max(0, Math.sin(t * 9 - q[2] * 1.3)) ** 3; m.setColorAt(i, c.setRGB(0.1 * k, 0.75 * k, 1.1 * k)); }); m.instanceColor.needsUpdate = true; });
    }
    // 充電パネル：緑に光る「＋」（加速パネルとは、色も形も変える）
    { const l = tr.pads.filter(f => f.cell); if (l.length) {
      const bar = [], c = new T.Color(); for (const f of l) { const half = tr.lerpAt(tr.half, f.s0), a = f.l0 * half, b = f.l1 * half, m = (a + b) / 2; for (let j = 0; j < 4; j++) { const p = tr.at(f.s0 + (j + 0.5) * f.len / 4, m); box("#12301e", p.x, p.y + 0.012, p.z, b - a, 0.03, f.len / 4 + 0.02, p.dir); } for (const [d, w, h] of [[0.5, 0.42, 1.7], [0.5, 1.7, 0.42]]) { const p = tr.at(f.s0 + d * f.len, m), q = tr.at(f.s0 + d * f.len + 0.3, m); bar.push([p, q, w, h]); } for (const e of [a + 0.08, b - 0.08]) { const p = tr.at(f.s0 + f.len / 2, e), q = tr.at(f.s0 + f.len / 2 + 0.3, e); bar.push([p, q, 0.12, f.len]); } }
      const m = new T.InstancedMesh(new T.BoxGeometry(1, 0.05, 1), new T.MeshBasicMaterial(), bar.length); bar.forEach(([p, q, w, h], i) => { D.position.set(p.x, p.y + 0.04, p.z); D.rotation.set(0, 0, 0); D.scale.set(w, 1, h); D.lookAt(q.x, q.y + 0.04, q.z); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, c.set("#fff")); }); m.frustumCulled = false; root.add(m);
      tick.push((t) => { const k = 1 + 0.55 * Math.sin(t * 5); for (let i = 0; i < bar.length; i++) m.setColorAt(i, c.setRGB(0.12 * k, 1.05 * k, 0.28 * k)); m.instanceColor.needsUpdate = true; });
    } }
    // ジャンプの踏み切りの目印・スタートライン
    for (const f of tr.features) if (f.type === "table" || f.type === "kicker" || f.type === "gap") { const s = f.s0 + f.up - 0.15, half = tr.lerpAt(tr.half, s), a = (f.l0 == null ? -0.94 : f.l0) * half, b = (f.l1 == null ? 0.94 : f.l1) * half; for (let i = 0; i < 14; i++) { const lat = a + (b - a) * (i + 0.5) / 14, p = tr.at(s, lat); box(i % 2 ? "#e8b820" : "#23252b", p.x, p.y + 0.01, p.z, (b - a) / 14, 0.05, 0.4, p.dir); } }
    for (const S0 of tr.goal ? [G.DRAG.line, tr.goal] : [0]) { const half = tr.lerpAt(tr.half, S0); for (let j = 0; j < 2; j++) for (let i = -8; i < 8; i++) { const p = tr.at(S0 + j * 0.55, (i + 0.5) / 8 * half); box((i + j) % 2 ? "#f4f4f0" : "#1d1f24", p.x, p.y + 0.012, p.z, half / 8, 0.03, 0.55, p.dir); }
      // スタートの門
      const w = half + tr.runoff + 0.5, p = tr.at(S0 + 0.3, 0), g = group(p.x, p.y, p.z, p.dir); for (const s of [-1, 1]) { g("#30343d", s * w, 2.6, 0, 0.5, 5.2, 0.5); g("#d2302c", s * w, 0.4, 0, 0.9, 0.8, 0.9); } g("#c42a30", 0, 5, 0, w * 2 + 0.6, 1.3, 0.55); for (let i = -9; i <= 9; i++) g(i % 2 ? "#f4f4f0" : "#1d1f24", i * w / 9.4, 4.25, 0, w / 9.4, 0.32, 0.6); for (let i = -2; i <= 2; i++) g(i === 2 ? "#38d060" : "#ffcf40", i * 0.9, 5.05, 0.3, 0.5, 0.5, 0.1); }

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
    const beside = (s, sd, off) => { const lat = sd * (tr.lerpAt(tr.half, s) + tr.runoff + off), p = tr.at(s, lat), [b, d] = nearest(p.x, p.z); p.free = d - tr.half[b] - tr.runoff; p.y = landY(p.x, p.z); return p; };
    // 固定カメラ（+z 側の上から見る）で、高さ H・半幅 w の物が道を隠さないか
    const clear = (x, z, H, w) => { for (let i = 0; i < tr.N; i++) { const e = tr.half[i] + tr.runoff, dx = Math.abs(tr.x[i] - x), dz = z - tr.z[i]; if (dx < w + e && dz > -e && dz - w - e * Math.sqrt(Math.max(0, 1 - (Math.max(0, dx - w) / e) ** 2)) < H * (V.el ? 1 / Math.tan(V.el) : 0.84)) return false; } return true; };
    // 会場の音：場所のある音（sound）と、その場で起きた音（cue）。鳴らすのは core/raceSound.js
    const sounds = [], cues = [];
    const kit = { sound: (k, x, z, r, v) => sounds.push({ k, x, z, r, v }), sea: (line) => sounds.push({ k: "wave", line, r: 62 }), cue: (n, v) => { if (cues.length < 8) cues.push([n, v]); }, T, tr, V, root, r, box, group, person, beside, clear, nearest, landY, hills, noise, tick, geo, C, D, SH, x0, x1, z0, z1, lit };
    // 光る箱：明かり・ネオン・提灯。tw(i, t) を渡すと、明るさが変わる
    kit.glow = (list, tw) => { if (!list.length) return null; const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), list.length), c = new T.Color(), cs = list.map(b => C(b[0]).multiplyScalar(b[8] || 1.6)); D.rotation.order = "YXZ"; list.forEach((b, i) => { D.position.set(b[1], b[2], b[3]); D.scale.set(b[4], b[5], b[6]); D.rotation.set(0, b[7] || 0, 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, cs[i]); }); m.frustumCulled = false; root.add(m); if (tw) tick.push(t => { for (let i = 0; i < list.length; i++) m.setColorAt(i, c.copy(cs[i]).multiplyScalar(tw(i, t))); m.instanceColor.needsUpdate = true; }); return m; };
    // 文字の看板：全部を1枚の絵に並べて、1回で描く
    const signs = []; kit.board = (x, y, z, ry, rx, w, h, paint) => signs.push([x, y, z, ry, rx, w, h, paint]);
    const boards = () => {
      if (!signs.length) return; const n = Math.ceil(Math.sqrt(signs.length / 3)), rows = Math.ceil(signs.length / n), cw = 320, ch = 104, e = document.createElement("canvas"); e.width = n * cw; e.height = rows * ch; const q = e.getContext("2d"), p = [], uv = [], ix = [], v = new T.Vector3();
      signs.forEach(([x, y, z, ry, rx, w, h, paint], i) => { const a = i % n, b = Math.floor(i / n), o = p.length / 3; q.save(); q.translate(a * cw, b * ch); q.beginPath(); q.rect(0, 0, cw, ch); q.clip(); paint(q, cw, ch); q.restore(); D.rotation.order = "YXZ"; D.position.set(x, y, z); D.scale.set(1, 1, 1); D.rotation.set(rx, ry, 0); D.updateMatrix(); for (const [u, t] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { v.set((u - 0.5) * w, (t - 0.5) * h, 0).applyMatrix4(D.matrix); p.push(v.x, v.y, v.z); uv.push((a + 0.01 + u * 0.98) / n, 1 - (b + 0.01 + (1 - t) * 0.98) / rows); } ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); });
      const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); root.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: t, color: new T.Color(1.4, 1.4, 1.4) })));
    };
    // 道をまたぐ物（鳥居など）：自分の車がかかるあいだ、透かす
    const spans = []; kit.span = (x, y, z, dir, w, reach) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = dir; root.add(g); spans.push({ g, x, z, tx: Math.sin(dir), tz: Math.cos(dir), w, reach, o: 1 }); return (c, a, b, d, sx, sy, sz, rz) => { const m = new T.Mesh(new T.BoxGeometry(sx, sy, sz), new T.MeshStandardMaterial({ color: c })); m.position.set(a, b, d); m.rotation.z = rz || 0; g.add(m); }; };
    kit.stand = () => { // 操縦台：スタート直線の外側
      let best = null; for (const sd of [-1, 1]) { const p = beside(18, sd, 15), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = Math.hypot(p.x - cx, p.z - cz) * (V.dry && !V.dry(p) ? 0.01 : 1) * (p.free < 9 ? 0.1 : 1); if (!best || d > best.d) best = Object.assign(p, { d, sd }); }
      const ry = best.dir + (best.sd > 0 ? Math.PI / 2 : -Math.PI / 2), g = group(best.x, best.y, best.z, ry), W = 22;
      for (let i = 0; i <= 6; i++) for (const d of [-2.4, 2.4]) g("#8c6a42", (i / 6 - 0.5) * W, 2.2, d, 0.45, 5.4, 0.45); for (let i = 0; i < 9; i++) g(i % 2 ? "#a88252" : "#9a7547", 0, 4.6, -2.4 + i * 0.6, W + 0.8, 0.22, 0.56);
      for (const y of [6.1, 7.1]) g("#d9d4c6", 0, y, 2.6, W + 0.6, 0.16, 0.16); for (let i = 0; i <= 10; i++) g("#d9d4c6", (i / 10 - 0.5) * W, 5.9, 2.6, 0.16, 2.6, 0.16);
      for (let i = 0; i < 11; i++) g(["#c42a30", "#f0eee6"][i % 2], (i / 10 - 0.5) * W, 3.6, 2.75, W / 11, 1.5, 0.1);
      for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * (W - 4); person(best.x + a * Math.cos(ry) + 0.8 * Math.sin(ry), best.y + 4.7, best.z - a * Math.sin(ry) + 0.8 * Math.cos(ry), ry, true); }
      for (let i = 0; i <= 3; i++) for (const d of [-2.6, 2.2]) g("#5a5e68", (i / 3 - 0.5) * W, 9, d, 0.3, 8.6, 0.3); for (let i = 0; i < 12; i++) g(i % 2 ? "#f0eee6" : "#2f62b8", (i / 11 - 0.5) * (W + 1), 13.4, -0.4, (W + 1) / 11.4, 0.25, 7, 0, 0.12);
      for (let i = 0; i < 8; i++) g("#8c6a42", W / 2 + 0.8 + i * 0.7, 4.3 - i * 0.56, -1, 0.75, 0.25, 2.4);
    }
    let made = 0; kit.crowd = (max) => { made = 0; for (let k = 0; k < 900 && made < max; k++) { const s = r() * tr.len, sd = r() < 0.5 ? -1 : 1, p = beside(s, sd, 1.4 + r() * 1.6); if (p.free < 1.1 || !clear(p.x, p.z, 4.6, 0.5) || (s < 34 || s > tr.len - 6)) continue; if (V.dry && !V.dry(p)) continue; person(p.x, p.y, p.z, p.dir + (sd > 0 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.6, false); made++; (kit.heads = kit.heads || []).push(p); } };   // 観客
    kit.tents = (max) => { made = 0; for (let k = 0; k < 900 && made < max; k++) { const p = beside(r() * tr.len, r() < 0.5 ? -1 : 1, 9 + r() * 9), ry = p.dir + Math.floor(r() * 4) * Math.PI / 2; if (p.free < 8 || !clear(p.x, p.z, 10.4, 5) || (V.dry && !V.dry(p))) continue; const g = group(p.x, p.y, p.z, ry), a = SH[made], b = "#f0eee6"; made++;   // ピットのテント
      for (const u of [-1, 1]) for (const v of [-1, 1]) g("#c8ccd4", u * 4.4, 3.6, v * 4.4, 0.22, 7.4, 0.22); for (let i = 0; i < 5; i++) { const w = 9.8 - i * 1.9; g(i % 2 ? b : a, 0, 7.4 + i * 0.55, 0, w, 0.56, w); }
      g("#b98f5c", 0, 2.4, 0, 6, 0.2, 2.4); for (const u of [-1, 1]) g("#8a8f98", u * 2.7, 1.2, 0, 0.2, 2.4, 2); g("#c42a30", -1.6, 2.9, 0, 1.6, 0.9, 1); g("#2b2e36", 1.4, 2.7, 0.2, 1.2, 0.5, 0.9); person(p.x + Math.sin(ry) * -2.4, p.y, p.z + Math.cos(ry) * -2.4, ry, false); } };
    if (V.markers !== false) {
    for (let i = 0; i < tr.N; i += 3) { const k = tr.curv[i]; if (Math.abs(k) < 0.075) continue; const sd = Math.sign(k), s = i * tr.ds, p = tr.at(s, sd * (tr.half[i] + tr.runoff + 0.75)); if (i % 6 === 0) { box("#f07a22", p.x, p.y + 0.05, p.z, 0.8, 0.1, 0.8, p.dir); box("#f07a22", p.x, p.y + 0.35, p.z, 0.46, 0.5, 0.46, p.dir); box("#f4f4f0", p.x, p.y + 0.68, p.z, 0.34, 0.2, 0.34, p.dir); box("#f07a22", p.x, p.y + 0.92, p.z, 0.22, 0.3, 0.22, p.dir); } }   // 内側のコーン
    { let q = 0; for (let i = 0; i < tr.N; i += 2) { const k = tr.curv[i]; if (Math.abs(k) < 0.07) continue; const sd = -Math.sign(k), p = tr.at(i * tr.ds, sd * (tr.half[i] + tr.runoff + 0.95)); q++; for (let j = 0; j < 2; j++) { box("#26282d", p.x, p.y + 0.25 + j * 0.44, p.z, 1.15, 0.4, 1.15, p.dir + j * 0.4); box("#26282d", p.x, p.y + 0.25 + j * 0.44, p.z, 1.15, 0.4, 1.15, p.dir + j * 0.4 + 0.785); } if (q % 2) box(q % 4 === 1 ? "#d2302c" : "#f0eee6", p.x, p.y + 0.94, p.z, 0.8, 0.1, 0.8, p.dir); } } }   // 外側のタイヤ
    let clut0 = 0, clut1 = 0, clut = null; V.dress(kit);
    // すき間をうめる小物（clutter.js）。もう物がある所は、4四方ごとの表で調べてさける
    { const grid = new Map(), put = (b) => { const h = Math.hypot(b[4], b[6]) / 2; if (h > 60) return; for (let i = Math.floor((b[1] - h) / 4); i <= (b[1] + h) / 4; i++) for (let j = Math.floor((b[3] - h) / 4); j <= (b[3] + h) / 4; j++) { const q = i + "," + j; if (!grid.has(q)) grid.set(q, []); grid.get(q).push(b); } }; boxes.forEach(put);
      root.updateMatrixWorld(true); const bb = new T.Box3(), a = new T.Vector3(), c = new T.Vector3(); root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.geometry.attributes.position.count > 4000) return; bb.setFromObject(o); bb.getSize(a); bb.getCenter(c); if (Math.max(a.x, a.z) < 26) put(["", c.x, c.y, c.z, a.x, a.y, a.z, 0]); });
      const hit = (x, z, w, y) => { for (let i = Math.floor((x - w) / 4); i <= (x + w) / 4; i++) for (let j = Math.floor((z - w) / 4); j <= (z + w) / 4; j++) for (const b of grid.get(i + "," + j) || []) { if (b[2] + b[5] / 2 < y + 0.22 || b[2] - b[5] / 2 > y + 5) continue; const dx = x - b[1], dz = z - b[3], s = Math.sin(b[7]), k = Math.cos(b[7]); if (Math.abs(dx * k - dz * s) < b[4] / 2 + w && Math.abs(dx * s + dz * k) < b[6] / 2 + w) return true; } return false; };
      clut0 = boxes.length; G.clutter(kit, tr.def.desk ? "desk" : tr.def.venue in G.VENUES ? tr.def.venue : "garden", hit, (x, z) => !!V.drop && V.drop(tr, x, z)); clut1 = boxes.length; }
    G.skyDress(kit); boards();
    // 動く物（クレーン・扇風機など）は、いっしょに動く部品を1つの形にまとめて、描く回数を減らす
    root.traverse(g => {
      if (!g.isGroup || g === root) return; const ms = g.children.filter(m => m.isMesh && !m.isInstancedMesh && !m.userData.live && m.material.isMeshStandardMaterial && !m.material.map && !m.material.transparent); if (ms.length < 2) return;
      const p = [], n = [], cc = [], old = new Set(), v = new T.Vector3(), nm = new T.Matrix3();
      for (const m of ms) { m.updateMatrix(); nm.getNormalMatrix(m.matrix); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = q.attributes, c = m.material.color; for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrix); p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); cc.push(c.r, c.g, c.b); } if (q !== m.geometry) q.dispose(); m.geometry.dispose(); old.add(m.material); g.remove(m); }
      const b = new T.BufferGeometry(); b.setAttribute("position", new T.Float32BufferAttribute(p, 3)); b.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); b.setAttribute("color", new T.Float32BufferAttribute(cc, 3)); const o = new T.Mesh(b, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, envMapIntensity: 0.45 })); o.castShadow = o.receiveShadow = true; g.add(o); for (const m of old) m.dispose();
    });

    for (const [part, list] of [[0, boxes.slice(0, clut0).concat(boxes.slice(clut1))], [1, boxes.slice(clut0, clut1)]]) { if (!list.length) continue; const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.75, envMapIntensity: 0.45 }), list.length), c = new T.Color(); if (part) { clut = m; m.userData.full = list.length; }      /* 小物だけ別にして、画質に合わせて数を減らせるようにする */ D.rotation.order = "YXZ"; list.forEach((b, i) => { D.position.set(b[1], b[2], b[3]); D.scale.set(b[4], b[5], b[6]); D.rotation.set(b[8], b[7], b[9]); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, c.set(b[0]).multiplyScalar(lit(b[1], b[3]))); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); }

    // ===== 芝の葉 =====
    const max = V.grass == null ? 16000 : V.grass; let blades = null;
    if (max) {
      const pos = [], cc = [], idx = []; for (let i = 0; i < 5; i++) { const a = i * 1.3, x = Math.cos(a) * 0.16 * (i ? 1 : 0), z = Math.sin(a) * 0.16 * (i ? 1 : 0), w = 0.045, lx = Math.cos(a * 2) * 0.14, lz = Math.sin(a * 2) * 0.14, h = 0.75 + (i % 3) * 0.16, n = pos.length / 3; pos.push(x - w * Math.sin(a), 0, z + w * Math.cos(a), x + w * Math.sin(a), 0, z - w * Math.cos(a), x + lx, h, z + lz); cc.push(0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 1.15, 1.15, 1.05); idx.push(n, n + 1, n + 2, n, n + 2, n + 1); }
      const g = geo(pos, cc, null, idx), nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
      const mt = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.3 }), U = { time: { value: 0 } }; mt.onBeforeCompile = (s) => { s.uniforms.time = U.time; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float time;").replace("#include <begin_vertex>", "vec3 transformed = position; { vec4 w0 = instanceMatrix * vec4(0., 0., 0., 1.); transformed.x += sin(time * 1.7 + w0.x * .35 + w0.z * .22) * .09 * position.y; }").replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = normalMatrix * vec3(0., 1., 0.);"); };
      blades = new T.InstancedMesh(g, mt, max); const c = V.blade.map(C), q = new T.Color(); let n = 0; D.rotation.order = "XYZ";
      for (let k = 0; k < max * 5 && n < max; k++) { const s = r() * tr.len, sd = r() < 0.5 ? -1 : 1, off = 0.25 + r() ** 1.8 * 13, lat = sd * (tr.lerpAt(tr.half, s) + tr.runoff + off), p = tr.at(s, lat), nd = nearest(p.x, p.z); if (nd[1] - tr.half[nd[0]] - tr.runoff < 0.22) continue; const gy = landY(p.x, p.z); if (V.dry && !V.dry({ x: p.x, y: gy, z: p.z })) continue; const h = 0.28 + r() * 0.25 + Math.min(0.3, off * 0.05); D.position.set(p.x, gy - 0.03, p.z); D.rotation.set(0, r() * 6.28, 0); D.scale.set(1 + r() * 0.7, h, 1 + r() * 0.7); D.updateMatrix(); blades.setMatrixAt(n, D.matrix); blades.setColorAt(n++, q.copy(c[r() * 4 | 0]).lerp(c[1], noise(p.x * 0.2, p.z * 0.2))); }
      blades.count = n; blades.receiveShadow = true; blades.frustumCulled = false; blades.userData.full = n; root.add(blades); tick.push(t => { U.time.value = t; });
    }
    // 自分の車が橋の下にいるあいだ（カメラから見て橋に隠れるあいだ）、橋を透かす
    const fade = (p0, dt, p1) => { for (const b of spans) { const m = b.g.children[0].material; let hide = false; for (const p of p1 ? [p0, p1] : [p0]) { const dx = p.x - b.x, dz = p.z - b.z; hide = hide || Math.abs(dx * b.tx + dz * b.tz) < b.reach && Math.abs(dx * b.tz - dz * b.tx) < b.w; } b.o += ((hide ? 0.22 : 1) - b.o) * Math.min(1, 10 * dt); const t = b.o < 0.985; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = t ? b.o : 1; m.depthWrite = !t; } for (const b of bridges) { let hide = false; for (const p of p1 ? [p0, p1] : [p0]) for (let i = b.a; i <= b.b && !hide; i++) { const k = i % N, dy = tr.y[k] - p.y; if (dy < 1.6) continue; const dx = Math.abs(tr.x[k] - p.x), dz = tr.z[k] - p.z, w = tr.half[k] + tr.runoff + 1; if (dx < w + 1 && dz > -w && dz < w + dy * 0.9) { const e = Math.max(0, Math.min(dy * 0.9, dz)); hide = Math.hypot(dx, dz - e) < w; } } b.o += ((hide ? 0.2 : 1) - b.o) * Math.min(1, 9 * dt); for (const m of b.mats) { const t = b.o < 0.985; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = t ? b.o : 1; m.depthWrite = !t || b.o > 0.6; } } };
    const dispose = () => { root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of o.material ? [].concat(o.material) : []) { if (m.map) m.map.dispose(); m.dispose(); } }); if (root.parent) root.parent.remove(root); };
    return { root, V, sounds, cues, blades, get clut() { return clut; }, bridges, heads: kit.heads || [], tick: (t, f) => tick.forEach(q => q(t, f)), fade, dispose, landY };
  };
})(window.GAME);
