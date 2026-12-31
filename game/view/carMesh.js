// game/view/carMesh.js - マシンの立体を組み立てる
// 部品（断面をつないだ車体・板・パイプ・円柱…）を順に置いてボクセルにし、面だけのメッシュにする。
// 単位は mm。+z＝前、+y＝上、+x＝車の左。x は基本的に左右対称で作る
// ボクセル化は THREE なしで動く（Nodeで試験できる）。数字・線・絵はデカール（game/view/carDecal.js）。形のデータは game/data/carModels.js
window.GAME = window.GAME || {};
(function (G) {
  const VX0 = 2.0;                                            // ボクセルの標準の大きさ(mm)

  // ===== 部品を置く道具 =====
  function Kit(b, VX) {
    VX = VX || VX0;
    const nx = Math.ceil((b.x1 - b.x0) / VX), ny = Math.ceil((b.y1 - b.y0) / VX), nz = Math.ceil((b.z1 - b.z0) / VX);
    const grid = new Uint8Array(nx * ny * nz), mats = [null], matIdx = {};
    const idOf = (m) => m == null ? 0 : matIdx[m] || (matIdx[m] = mats.push(m) - 1);
    const px = (i) => b.x0 + (i + 0.5) * VX, py = (i) => b.y0 + (i + 0.5) * VX, pz = (i) => b.z0 + (i + 0.5) * VX;
    const lim = (v, lo, n) => Math.max(0, Math.min(n, Math.floor((v - lo) / VX)));

    // 範囲 r=[x0,x1,y0,y1,z0,z1] の中で test が真の所を m にする（m=null なら削る）
    function fill(m, r, test) {
      const id = idOf(m);
      const i0 = lim(r[0], b.x0, nx), i1 = lim(r[1] + VX, b.x0, nx), j0 = lim(r[2], b.y0, ny), j1 = lim(r[3] + VX, b.y0, ny),
        k0 = lim(r[4], b.z0, nz), k1 = lim(r[5] + VX, b.z0, nz);
      for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++)
        if (test(px(i), py(j), pz(k))) grid[(k * ny + j) * nx + i] = id;
    }
    const inPoly = (poly, u, v) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], d = poly[j];
        if ((a[1] > v) !== (d[1] > v) && u < (d[0] - a[0]) * (v - a[1]) / (d[1] - a[1]) + a[0]) c = !c;
      }
      return c;
    };
    const W = b.x1;
    const K = {
      VX, nx, ny, nz, grid, mats, b,
      fill,
      // 断面をつないだ車体。st=[[z,[[x,y],...下の外側から上の中心へ]], ...]（z は前→後ろ）。hollow＝厚みだけ残す
      loft(m, st) {
        const half = st.map(([z, p]) => [z, [[0, p[0][1]]].concat(p)]);
        fill(m, [-W, W, b.y0, b.y1, st[st.length - 1][0], st[0][0]], (x, y, z) => {
          for (let i = 0; i < half.length - 1; i++) {
            const A = half[i], B = half[i + 1];
            if (z <= A[0] && z >= B[0]) {
              const t = (A[0] - z) / (A[0] - B[0] || 1);
              return inPoly(A[1].map((p, q) => [p[0] + (B[1][q][0] - p[0]) * t, p[1] + (B[1][q][1] - p[1]) * t]), Math.abs(x), y);
            }
          }
          return false;
        });
      },
      // 直方体。x は [内,外] を左右両方に置く（sym=false なら1か所だけ）
      box(m, x, y, z, sym) {
        fill(m, [-W, W, y[0], y[1], z[0], z[1]], (X, Y, Z) => {
          const a = sym === false ? X : Math.abs(X);
          return a >= x[0] && a <= x[1] && Y >= y[0] && Y <= y[1] && Z >= z[0] && Z <= z[1];
        });
      },
      // 横から見た形 poly=[[z,y],...] を x の範囲だけ伸ばす（左右対称）
      side(m, poly, x) {
        const zs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
        fill(m, [-W, W, Math.min(...ys), Math.max(...ys), Math.min(...zs), Math.max(...zs)], (X, Y, Z) => {
          const a = Math.abs(X);
          return a >= x[0] && a <= x[1] && inPoly(poly, Z, Y);
        });
      },
      // パイプ（折れ線）。点は [x,y,z]、左右対称に2本
      tube(m, pts, r) {
        for (let q = 0; q < pts.length - 1; q++) {
          const A = pts[q], B = pts[q + 1], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1;
          const lo = Math.min(A[1], B[1]) - r, hi = Math.max(A[1], B[1]) + r;
          fill(m, [-W, W, lo, hi, Math.min(A[2], B[2]) - r, Math.max(A[2], B[2]) + r], (X, Y, Z) => {
            const a = Math.abs(X), t = Math.max(0, Math.min(1, ((a - A[0]) * d[0] + (Y - A[1]) * d[1] + (Z - A[2]) * d[2]) / L2));
            return (a - A[0] - d[0] * t) ** 2 + (Y - A[1] - d[1] * t) ** 2 + (Z - A[2] - d[2] * t) ** 2 <= r * r;
          });
        }
      },
      // 円柱。軸 "x"（左右）か "z"（前後）。len=[始,終]
      cyl(m, axis, c, r, len) {
        if (axis === "x") fill(m, [-W, W, c[0] - r, c[0] + r, c[1] - r, c[1] + r], (X, Y, Z) => {
          const a = Math.abs(X); return a >= len[0] && a <= len[1] && (Y - c[0]) ** 2 + (Z - c[1]) ** 2 <= r * r;
        });
        else fill(m, [-W, W, c[1] - r, c[1] + r, len[0], len[1]], (X, Y, Z) => (Math.abs(X) - c[0]) ** 2 + (Y - c[1]) ** 2 <= r * r && Z >= len[0] && Z <= len[1]);
      },
      ball(m, c, r) {
        const R = Array.isArray(r) ? r : [r, r, r];
        fill(m, [-W, W, c[1] - R[1], c[1] + R[1], c[2] - R[2], c[2] + R[2]], (X, Y, Z) =>
          ((Math.abs(X) - c[0]) / R[0]) ** 2 + ((Y - c[1]) / R[1]) ** 2 + ((Z - c[2]) / R[2]) ** 2 <= 1);
      },
      // 塗る：from の材質のうち fn(|x|, y, z, x) が材質名を返した所を塗り替える
      paint(from, fn) {
        const f = [].concat(from).map(idOf);
        for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const o = (k * ny + j) * nx + i;
          if (!f.includes(grid[o]) || !grid[o]) continue;
          const x = px(i), m = fn(Math.abs(x), py(j), pz(k), x);
          if (m) grid[o] = idOf(m);
        }
      },
    };
    return K;
  }

  // ===== 共通の部品（シャシー・ドライバー・ダンパー・ライト・ウイング） =====
  const HUB = { front: { x: 37, z: 40, w: 13, r: 15.4 }, rear: { x: 45.8, z: -40, w: 17, r: 15.4 } };
  const kitParts = {
    chassis(k) {
      k.loft("chassis", [[50, [[12, 8], [13, 18], [0, 18]]], [30, [[15, 6], [15, 18], [0, 18]]], [-30, [[16, 5], [16, 20], [0, 20]]], [-54, [[12, 8], [12, 24], [0, 24]]]]);
      k.box("chassis", [0, 21], [8, 19], [31, 48]);                       // 前の車軸の箱
      k.box("chassis", [0, 21], [8, 28], [-51, -30]);                     // ギヤボックス
      k.cyl("cream", "x", [17, -36], 5.5, [21, 22.6]);                  // 横に見えるギヤ
      k.tube("metal", [[0, 15.4, 40], [36, 15.4, 40]], 1.3);            // 車軸
      k.tube("metal", [[0, 15.4, -40], [44, 15.4, -40]], 1.3);
      k.tube("chassis", [[12, 20, 46], [24, 19, 42]], 1.6);               // 前のアーム
      k.tube("chassis", [[12, 20, 33], [24, 19, 38]], 1.6);
      // 前バンパー：横いっぱいの細い棒と、それを支える板
      k.tube("chassis", [[0, 15.8, 58.5], [40, 16.6, 59.5]], 1.4);
      k.side("chassis", [[46, 8], [59, 14.4], [59, 16.4], [46, 11]], [0, 9]);
      k.tube("chassis", [[9, 10, 48], [26, 15.6, 58.5]], 1.2);
      // 横の三角のガード
      k.tube("chassis", [[14, 9, 6], [36, 9, -19]], 1.9);
      k.tube("chassis", [[36, 9, -19], [20, 9, -31]], 1.9);
      k.tube("chassis", [[20, 22, -18], [36, 9.5, -20]], 1.8);
    },
    driver(k, z, y, c) {
      k.box(c.suit || "white", [0, 7], [y - 9, y - 4.5], [z - 4, z + 4]);
      k.ball(c.helmet, [0, y, z], [4.6, 5, 5.2]);
      k.box(c.visor || "dark", [0, 3], [y - 0.6, y + 1.4], [z + 3, z + 6]);
      if (c.chin) k.box(c.chin, [0, 2.4], [y - 4.5, y - 1.2], [z + 3, z + 6]);
    },
    // 前に横向きに付く飾りダンパー
    frontShock(k, y, z, c) {
      k.cyl(c.spring, "x", [y, z], 3, [0, 9]);
      k.paint(c.spring, (x, yy, zz) => zz > z - 4 && zz < z + 4 && Math.abs(yy - y) < 4 && Math.floor(x / k.VX) % 2 ? c.groove || "dark" : null);
      k.cyl(c.end, "x", [y, z], 3.8, [8.6, 13]);
      k.box("black", [0, 8], [y - 9, y - 3], [z - 3, z]);
    },
    // 立った飾りダンパー。a=下 [x,y,z]、b=上
    shock(k, a, b, spring, cap, r) {
      r = r || 2.6;
      k.tube(spring, [a, b], r);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = b.map((v, i) => (v - a[i]) / L);
      k.paint(spring, (x, y, z) => { const t = (x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - a[2]) * u[2], d = Math.hypot(x - a[0] - u[0] * t, y - a[1] - u[1] * t, z - a[2] - u[2] * t); return d < r + 1 && t > 0 && t < L && Math.floor(t / k.VX) % 2 ? "dark" : null; });
      if (cap) k.tube(cap, [b.map((v, i) => v - u[i] * 2.6), b], r + 0.3);
    },
    // 前を向いた丸いライト
    light(k, x, y, z, r, face) {
      k.cyl("chrome", "z", [x, y], r, [z - 3, z]);
      k.cyl(face || "white", "z", [x, y], r - 0.4, [z - 1.5, z + 0.8]);
    },
    // ウイング：前下 [z,y] から後ろ上 [z,y] への板＋翼端板
    wing(k, m, a, b, w, o) {
      o = o || {};
      const t = o.t || 2.2, up = o.up == null ? 2 : o.up, dn = o.down == null ? 4 : o.down;
      k.side(m, [[a[0], a[1] - t / 2], [b[0], b[1] - t / 2], [b[0], b[1] + t / 2], [a[0], a[1] + t / 2]], [0, w]);
      k.side(o.end || m, [[a[0] + 1.5, a[1] - dn], [b[0] - 1.5, b[1] - dn], [b[0] - 1.5, b[1] + up], [a[0] + 1.5, a[1] + up]], [w - 1.5, w + 0.8]);
      if (o.stay !== false) k.tube("black", [[o.stayX || 6, 28, a[0] - 2], [o.stayX || 6, a[1] + 0.5, a[0] - 5]], 1.2);
    },
  };

  // タイヤ1本（中心が原点、外側が +x）。スパイクつき or スリック
  function buildWheel(spec, hubMat, slick, vx) {
    const R = spec.r, w = spec.w, k = Kit({ x0: -w - 3, x1: w + 3, y0: -18, y1: 18, z0: -18, z1: 18 }, vx);
    const one = (m, r0, r1, x0, x1, extra) => k.fill(m, [x0, x1, -18, 18, -18, 18], (x, y, z) => {
      const d = Math.hypot(y, z); return x >= x0 && x <= x1 && d >= r0 && d <= r1 && (!extra || extra(x, Math.atan2(z, y), d));
    });
    one("rubber", 0, R, 0, w);
    one("rubber", 0, R - 1.2, -0.1, w + 0.1);
    k.fill(null, [w - 1.6, w + 3, -18, 18, -18, 18], (x, y, z) => { const d = Math.hypot(y, z); return x > w - 1.6 && (d < 11 || d > R - 1); });
    k.fill(null, [w - 4.6, w + 3, -18, 18, -18, 18], (x, y, z) => x > w - 4.6 && Math.hypot(y, z) < 9.8);
    one(hubMat, 9.4, 11.2, w - 4.6, w - 1);                                 // リム
    one(hubMat, 0, 9.8, w - 6.2, w - 4.4);                                    // 円盤
    one(hubMat, 0, 2.3, w - 5, w - 2.6);
    k.fill(null, [-1, 2.8, -18, 18, -18, 18], (x, y, z) => x < 2.8 && Math.hypot(y, z) < 9.5);  // 内側もくぼむ
    one("dark", 0, 9.5, 2.8, 4.4);
    if (!slick) {
      const rows = Math.round(w / 3.6);
      for (let r = 0; r < rows; r++) {
        const cx = (r + 0.5) * w / rows, n = 14;
        for (let i = 0; i < n; i++) {
          const a = (i + (r % 2) * 0.5) / n * Math.PI * 2, y = Math.cos(a) * (R + 0.6), z = Math.sin(a) * (R + 0.6);
          k.fill("stud", [cx - 1, cx + 1, y - 2, y + 2, z - 2, z + 2], (X, Y, Z) => Math.abs(X - cx) < 0.8 && (Y - y) ** 2 + (Z - z) ** 2 < 1.5);
        }
      }
    }
    return k;
  }

  // ===== メッシュにする（隣が空の面だけ。角の陰りを頂点の色に焼き込む） =====
  function meshData(k, palette, layerOf) {
    const { nx, ny, nz, grid, mats, b, VX } = k, pos = [], nor = [], col = [], uv = [], ao4 = [], idx = [], back = k.back || ((z) => z);
    const at = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) ? 0 : grid[(z * ny + y) * nx + x];
    const rgb = mats.map(m => { if (!m) return null; const h = parseInt((palette[m] || "#ff00ff").slice(1), 16); return [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => Math.pow(v / 255, 2.2)); });
    // 光の当たり方：ボクセルの面の向きと、まわりの形から求めた「なめらかな面」の向きを混ぜる（階段の縞を目立たせない）
    const SM = Math.max(2, Math.round(3 / VX)), near = [];
    for (let a = -SM; a <= SM; a++) for (let e = -SM; e <= SM; e++) for (let c = -SM; c <= SM; c++) if (a * a + e * e + c * c <= SM * SM + 1) near.push([a, e, c]);
    const normals = [null], nKey = {}, nCache = new Map();
    // 形だけから求めた面の向き（絵の貼り先と、貼る角度を決めるのに使う）
    const rawCache = new Map();
    const raw = (x, y, z) => {
      const ck = (z * ny + y) * nx + x; let v = rawCache.get(ck); if (v) return v;
      const g = [0, 0, 0];
      for (const o of near) if (!at(x + o[0], y + o[1], z + o[2])) { g[0] += o[0]; g[1] += o[1]; g[2] += o[2]; }
      const l = Math.hypot(...g) || 1; v = g.map(q => q / l); rawCache.set(ck, v); return v;
    };
    const normalId = (x, y, z, d, sg) => {
      const ck = ((z * ny + y) * nx + x) * 6 + d * 2 + (sg > 0 ? 1 : 0);
      let v = nCache.get(ck); if (v) return v;
      const n = raw(x, y, z).map(q => q * 0.72); n[d] += sg * 0.42;
      const l2 = Math.hypot(...n) || 1, qn = n.map(q => Math.round(q / l2 * 7));
      if (qn[d] * sg < 1) qn[d] = sg;
      const key = qn.join();
      v = nKey[key] || (nKey[key] = normals.push(qn.map(q => q / Math.hypot(...qn))) - 1);
      nCache.set(ck, v); return v;
    };
    const px = [b.x0 + VX / 2, b.y0 + VX / 2, b.z0 + VX / 2];
    const N = [nx, ny, nz], O = [b.x0, b.y0, b.z0], AO = [0.52, 0.7, 0.86, 1];
    for (let d = 0; d < 3; d++) {
      const u = (d + 1) % 3, v = (d + 2) % 3, nu = N[u], nv = N[v], mask = new Int32Array(nu * nv);        // 貼り先3bit | 向き13bit | 材質6bit | 陰り8bit
      for (const s of [1, -1]) for (let w = 0; w < N[d]; w++) {
        const p = [0, 0, 0];
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
          p[d] = w; p[u] = i; p[v] = j;
          const m = at(p[0], p[1], p[2]);
          p[d] = w + s;
          if (!m || at(p[0], p[1], p[2])) { mask[j * nu + i] = 0; continue; }
          const q = (a, c) => { p[u] = i + a; p[v] = j + c; return at(p[0], p[1], p[2]) ? 1 : 0; };
          const L = q(-1, 0), Rr = q(1, 0), B = q(0, -1), T = q(0, 1);
          const ao = (e, f, c) => e && f ? 0 : 3 - e - f - c;
          p[d] = w; p[u] = i; p[v] = j;
          const nid = normalId(p[0], p[1], p[2], d, s);
          const ly = layerOf ? layerOf(mats[m], raw(p[0], p[1], p[2]), d, s, px[0] + p[0] * VX, px[1] + p[1] * VX, back(px[2] + p[2] * VX, px[1] + p[1] * VX)) : 0;
          mask[j * nu + i] = ly << 27 | nid << 14 | m << 8 | ao(L, B, q(-1, -1)) | ao(Rr, B, q(1, -1)) << 2 | ao(Rr, T, q(1, 1)) << 4 | ao(L, T, q(-1, 1)) << 6;
        }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu;) {
          const c = mask[j * nu + i];
          if (!c) { i++; continue; }
          let wd = 1, ht = 1;
          const a = [c & 3, c >> 2 & 3, c >> 4 & 3, c >> 6 & 3];
          if (a[0] === a[1] && a[1] === a[2] && a[2] === a[3]) {          // 陰りが一様な面だけまとめる
            while (i + wd < nu && mask[j * nu + i + wd] === c) wd++;
            grow: while (j + ht < nv) { for (let q = 0; q < wd; q++) if (mask[(j + ht) * nu + i + q] !== c) break grow; ht++; }
          }
          for (let y = 0; y < ht; y++) for (let x = 0; x < wd; x++) mask[(j + y) * nu + i + x] = 0;
          // 絵の位置：段の面と立ち上がりの面で絵が伸びないよう、元の斜面に投影した点で読む（側面用）
          const q0 = [0, 0, 0]; q0[d] = w; q0[u] = i; q0[v] = j;
          const cen = [0, 0, 0], rn = c >> 27 & 7 ? raw(q0[0], q0[1], q0[2]) : null; cen[d] = px[d] + w * VX; cen[u] = px[u] + (i + (wd - 1) / 2) * VX; cen[v] = px[v] + (j + (ht - 1) / 2) * VX; const cb = [cen[0], cen[1], back(cen[2], cen[1])];
          const base = pos.length / 3, C = rgb[c >> 8 & 63], nn = normals[c >> 14 & 8191], ly = c >> 27 & 7;
          [[0, 0], [wd, 0], [wd, ht], [0, ht]].forEach(([du, dv], q) => {
            const r = [0, 0, 0], e = 0.012; r[d] = w + (s > 0 ? 1 : 0); r[u] = i + du + (du ? e : -e); r[v] = j + dv + (dv ? e : -e);  // わずかに重ねて継ぎ目の点を防ぐ
            const P = [O[0] + r[0] * VX, O[1] + r[1] * VX, O[2] + r[2] * VX];
            pos.push(...P); uv.push(...(G.carDecal ? G.carDecal.uv(ly, [P[0], P[1], back(P[2], cen[1])], rn, cb) : [0, 0])); ao4.push(AO[a[q]]);
            nor.push(nn[0], nn[1], nn[2]);
            const f = AO[a[q]]; col.push(C[0] * f, C[1] * f, C[2] * f);
          });
          const flip = a[0] + a[2] < a[1] + a[3];
          const f = flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
          for (const q of (s > 0 ? f : [f[0], f[2], f[1], f[3], f[5], f[4]])) idx.push(base + q);
          i += wd;
        }
      }
    }
    return { pos, nor, col, uv, ao: ao4, idx };
  }

  const BASE = {
    black: "#24262c", chassis: "#24262c", dark: "#131418", rubber: "#33353b", stud: "#393b42", hole: "#33353b", metal: "#8a8d96", chrome: "#a6aab3",
    white: "#f1f1ee", cream: "#d8d3bd", silver: "#8b8f99", glass: "#15171c", skin: "#b98a68",
  };
  // ===== 後ろへのはみ出しをおさえる =====
  // 高い所（ウイング・尾）は運転席の後ろから、低い所は後輪の後ろから、少しずつ前へ寄せて、いちばん後ろを END にそろえる。
  // k.back(z, y) ＝ 寄せたあとの位置から、もとの z を求める（絵の貼り先・ウイングの切り分けに使う）
  const END = -64;
  function tuck(k) {
    const { nx, ny, nz, grid, b, VX } = k, src = grid.slice(), end = [0, 0], reach = [];
    for (let j = 0; j < ny; j++) { let z = 0; find: for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++) if (src[(l * ny + j) * nx + i]) { z = b.z0 + l * VX; break find; } reach.push(z); const t = b.y0 + (j + 0.5) * VX < 28 ? 0 : 1; end[t] = Math.min(end[t], z); }
    const row = reach.map((z, j) => { const y = b.y0 + (j + 0.5) * VX, w = Math.max(0, Math.min(1, (y - 26) / 12)), p = -50 + 30 * w, e = Math.min(z, end[0] + (end[1] - end[0]) * w); return [p, Math.max(1, (e - p) / (END - p))]; });
    k.back = (z, y) => { const [p, s] = row[Math.max(0, Math.min(ny - 1, Math.floor((y - b.y0) / VX)))]; return z < p ? p + (z - p) * s : z; };
    const R = HUB.rear, tyre = (y, z) => Math.hypot(y - R.r, z - R.z) < R.r + 2.6;
    for (let l = 0; l < nz; l++) { const z = b.z0 + (l + 0.5) * VX; for (let j = 0; j < ny; j++) { const y = b.y0 + (j + 0.5) * VX, o = k.back(z, y); if (o === z) continue; const q = Math.floor((o - b.z0) / VX), dig = tyre(y, z) && !tyre(y, o); for (let i = 0; i < nx; i++) grid[(l * ny + j) * nx + i] = q < 0 || dig && Math.abs(b.x0 + (i + 0.5) * VX) > R.x - R.w - 1.4 ? 0 : src[(q * ny + j) * nx + i]; } }
    return k;
  }

  const cache = {};
  G.carMesh = {
    HUB, Kit, meshData, buildWheel,
    // 車のボクセル（車体）。色に関係なく1回だけ作る
    // bare … 標準の羽を付けない車体（M.bareWing の車だけ。k.bare を見て、羽を作らない）
    kit(id, vx, bare) {
      vx = vx || VX0;
      const M = G.CAR_MODELS[id];
      if (!M) return null;
      const key = (bare ? "b" : "k") + id + vx;
      if (!cache[key]) {
        const k = Kit({ x0: -48, x1: 48, y0: 0, y1: 57, z0: -78, z1: 63 }, vx);
        k.bare = !!bare;
        if (M.chassis !== false) kitParts.chassis(k);
        M.build(k, kitParts);
        cache[key] = tuck(k);
      }
      return cache[key];
    },
    palette(id, main) {
      const p = Object.assign({}, BASE, G.CAR_MODELS[id].palette);
      if (main) p.main = main;                              // 色替え：車体の主な色だけ
      return p;
    },
    // THREE のオブジェクト。userData.wheels = [左前, 右前, 左後, 右後]（回す・切る）
    // 後ろのウイングを外した形（壊れたとき・ウイングの部品を付けたとき）
    noWing(g) { if (!g.userData.cut) { const back = g.userData.back || ((z) => z), p = g.attributes.position, ix = g.index.array, out = []; for (let i = 0; i < ix.length; i += 3) { const z = (p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2])) / 3, y = (p.getY(ix[i]) + p.getY(ix[i + 1]) + p.getY(ix[i + 2])) / 3; if (!(back(z, y) < -40.9 && y > 38.2)) out.push(ix[i], ix[i + 1], ix[i + 2]); } const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(out); g.userData.cut = c; } return g.userData.cut; },
    // parts … 付けている部品（場所 → 部品の id）。なければ標準の姿
    create(id, main, vx, parts) {
      const T = window.THREE, M = G.CAR_MODELS[id], key = id + (main || "") + "@" + (vx || VX0);
      if (!cache[key]) {
        const pal = this.palette(id, main), geo = (k, layerOf) => {
          const d = meshData(k, pal, layerOf), g = new T.BufferGeometry();
          g.setAttribute("position", new T.Float32BufferAttribute(d.pos, 3));
          g.setAttribute("normal", new T.Float32BufferAttribute(d.nor, 3));
          g.setAttribute("color", new T.Float32BufferAttribute(d.col, 3));
          g.setAttribute("uv", new T.Float32BufferAttribute(d.uv, 2));
          g.setAttribute("ao", new T.Float32BufferAttribute(d.ao, 1));
          g.setIndex(d.idx); g.userData.back = k.back;
          return g;
        };
        cache[key] = { body: geo(this.kit(id, vx), G.carDecal.layerOf), front: geo(buildWheel(HUB.front, M.hub || "white", M.slick, (vx || VX0) * 0.75), G.carDecal.hubLayer), rear: geo(buildWheel(HUB.rear, M.hub || "white", M.slick, (vx || VX0) * 0.75), G.carDecal.hubLayer) };
        if (M.bareWing) cache[key].body.userData.cut = geo(this.kit(id, vx, true), G.carDecal.layerOf);      // レース中に作ると引っかかるので、先に作る
      }
      const g = cache[key], pal = this.palette(id, main);
      const mat = cache["m" + key] || (cache["m" + key] = G.carDecal.material(M.gold || main && (main === G.GOLD || main === G.SILVER || main === G.CHROME || G.NAT && main === G.NAT.hue) ? { roughness: 0.27, metalness: 0.6, envMapIntensity: 1.1 } : { roughness: 0.36, metalness: 0.05, envMapIntensity: 0.55 }, G.carDecal.body(id, pal)));
      const hk = "w" + (M.spoke ? "s" : ""), rub = cache[hk] || (cache[hk] = G.carDecal.material({ roughness: 0.62, metalness: 0, envMapIntensity: 0.4 }, G.carDecal.hub(M.spoke)));
      const car = new T.Group(), body = new T.Mesh(g.body, mat), wheels = [];
      body.castShadow = body.receiveShadow = true;
      car.add(body);
      // ボンネット・屋根・ウイングの絵は、段の上に張った平らなステッカー
      const sk = "s" + id + "@" + (vx || VX0), sheet = new T.Mesh(cache[sk] || (cache[sk] = G.carDecal.sheets(this.kit(id, vx), M)), cache["d" + key] || (cache["d" + key] = G.carDecal.sheetMaterial(mat.map)));
      sheet.receiveShadow = true; body.add(sheet);
      for (const [h, geo] of [[HUB.front, g.front], [HUB.rear, g.rear]]) for (const s of [1, -1]) {
        const steer = new T.Group(), tyre = parts && G.partMesh.wheel(parts.tyre, h, h.z > 0 ? "f" : "r"), spin = new T.Mesh(tyre || geo, tyre ? G.partMesh.material("tyre") : rub);
        steer.position.set(s * (h.x - h.w), h.r + 1, h.z);
        if (s < 0) steer.rotation.y = Math.PI;                // 右側は裏返して外側を向ける
        spin.castShadow = spin.receiveShadow = true;
        steer.add(spin); car.add(steer); wheels.push({ steer, spin, side: s });
      }
      car.userData = { body, wheels, ride: 0, off() {} };
      if (parts && Object.keys(parts).length) { if (parts.wing && !M.tail) for (const m of [body, sheet]) m.geometry = this.noWing(m.geometry); car.userData.off = G.partMesh.dress(car, id, parts); }
      return car;
    },
  };
})(window.GAME);
