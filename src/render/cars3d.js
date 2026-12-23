// src/render/cars3d.js - バトルの車を、本物の立体にする
//   形と色は、ドット絵から作ったボクセル（voxel.js）のマス目をそのまま使う。タイヤ4つは別の部品にして、回す・切る
//   大きさの単位は「1マスの道＝1」（計算側の40ドット）
(function (G) {
  const S = G.BODY.scale, CELL = 2 * S / 40, LV = S / 40, cache = {};
  G.cars3d = {
    CELL, LV,
    // 車×色ごとに1回だけ作る。絵がまだ読めていなければ null
    geo(car, color) {
      const key = car + "_" + color; if (cache[key]) return cache[key]; const vox = G.voxel.get(car, color); if (!vox) return null;
      const T = THREE, m = vox[0].meta, { W, H, occ, op, tyre, TYRES } = m, N = G.VOXEL_LEVELS, C = new T.Color(), tl = (x, y) => { const mx = Math.min(x, W - 1 - x); return TYRES.findIndex(q => mx >= q.x[0] && mx <= q.x[1] && y >= q.y[0] && y <= q.y[1]); };
      const part = (inside, ox, oy, oz) => {
        const pos = [], nor = [], col = [], idx = [], has = (x, y, l) => x >= 0 && y >= 0 && x < W && y < H && l >= 0 && l < N && op[y * W + x] && inside(x, y) && (occ[y * W + x] >> l & 1);
        const quad = (p, n, c, k) => { const b = pos.length / 3; for (const q of p) { pos.push((q[0] - ox) * CELL, (q[1] - oy) * LV, (q[2] - oz) * CELL); nor.push(...n); } C.setRGB(Math.min(1, c[0] / 255 * k), Math.min(1, c[1] / 255 * k), Math.min(1, c[2] / 255 * k), T.SRGBColorSpace); for (let i = 0; i < 4; i++) col.push(C.r, C.g, C.b); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!op[y * W + x] || !inside(x, y)) continue; const i = y * W + x; for (let l = 0; l < N; l++) { if (!(occ[i] >> l & 1)) continue; const top = !(occ[i] >> (l + 1)), c = m.color(i, l), k = top ? 0.82 : 1.12, X = x, Y = l, Z = y;
          if (!has(x, y, l + 1)) quad([[X, Y + 1, Z], [X, Y + 1, Z + 1], [X + 1, Y + 1, Z + 1], [X + 1, Y + 1, Z]], [0, 1, 0], c, 1); if (l && !has(x, y, l - 1)) quad([[X, Y, Z], [X + 1, Y, Z], [X + 1, Y, Z + 1], [X, Y, Z + 1]], [0, -1, 0], c, 0.5);
          if (!has(x, y - 1, l)) quad([[X, Y, Z], [X, Y + 1, Z], [X + 1, Y + 1, Z], [X + 1, Y, Z]], [0, 0, -1], c, k); if (!has(x, y + 1, l)) quad([[X, Y, Z + 1], [X + 1, Y, Z + 1], [X + 1, Y + 1, Z + 1], [X, Y + 1, Z + 1]], [0, 0, 1], c, k);
          if (!has(x - 1, y, l)) quad([[X, Y, Z], [X, Y, Z + 1], [X, Y + 1, Z + 1], [X, Y + 1, Z]], [-1, 0, 0], c, k); if (!has(x + 1, y, l)) quad([[X + 1, Y, Z], [X + 1, Y + 1, Z], [X + 1, Y + 1, Z + 1], [X + 1, Y, Z + 1]], [1, 0, 0], c, k); } }
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
      };
      const wheels = []; TYRES.forEach((q, i) => { for (const s of [0, 1]) { const x0 = s ? W - 1 - q.x[1] : q.x[0], x1 = s ? W - 1 - q.x[0] : q.x[1], cx = (x0 + x1 + 1) / 2, cz = (q.y[0] + q.y[1] + 1) / 2, cy = q.h / 2; wheels.push({ g: part((x, y) => x >= x0 && x <= x1 && tl(x, y) === i, cx, cy, cz), x: (cx - W / 2) * CELL, y: cy * LV, z: (cz - H / 2) * CELL, front: i === 0, r: q.h / 2 * LV }); } });
      const old = Object.keys(cache); if (old.length > 28) { const q = cache[old[0]]; q.body.dispose(); q.wheels.forEach(w => w.g.dispose()); delete cache[old[0]]; }      // ためすぎない
      return cache[key] = { body: part((x, y) => tl(x, y) < 0, W / 2, 0, H / 2), wheels };
    },
    // 1台ぶんの部品。root＞lean（車体の傾き）＞ body と wheels
    make(car, color) {
      const q = this.geo(car, color); if (!q) return null; const T = THREE, mat = new T.MeshLambertMaterial({ vertexColors: true }), root = new T.Group(), lean = new T.Group(), body = new T.Mesh(q.body, mat); root.add(lean); lean.add(body); body.castShadow = body.receiveShadow = true;
      const wheels = q.wheels.map(w => { const st = new T.Group(), m = new T.Mesh(w.g, mat); st.position.set(w.x, w.y, w.z); m.castShadow = true; st.add(m); lean.add(st); return { st, m, w }; }); return { root, lean, body, wheels, mat, dispose() { mat.dispose(); } };
    },
    // 計算側の向き（右＝0、下＝90度）を、立体の向きに直す
    yaw: (a) => -a - Math.PI / 2,
  };
})(window.GAME);
