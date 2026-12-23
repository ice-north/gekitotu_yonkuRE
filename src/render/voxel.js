// src/render/voxel.js - ドット絵の車を立体（ボクセル）にする
// 上から見た輪郭と色はドット絵のまま。高さは、ラジコン版の立体をドット絵の1マスごとに測ったデータ（src/data/voxelShapes.js）を使う。
// 高さごとの断面（スライス）画像を作り、描画側が下から順に少しずつ上へずらして重ねる。
//   ・ウイングの下の空間や、浮いた板も、そのまま段の「あり・なし」で表す
//   ・側面の色：そのマスの色を高さに応じて暗く。黒い縁取りのマスは近くの車体の色、窓とシャシーは黒
//   ・タイヤ：ドット絵の位置に、横から見て丸い輪。中心は白いホイール
// 座標は「ドット絵の1マス」（スプライト 36×42 は 2倍に描かれた 18×21 マス）。車×色ごとに初回だけ作ってキャッシュ
(function (G) {
  const N = G.VOXEL_LEVELS, W = 18, H = 21, ART = 2, cache = {}, shapes = {};
  const RUBBER = [34, 34, 40], HUB = [236, 236, 242], GLASS = [30, 32, 42], FRAME = [44, 44, 52];
  const TYRES = [{ x: [1, 3], y: [2, 7], h: 12 }, { x: [0, 2], y: [13, 19], h: 13 }];          // 前・後ろのタイヤ（左側。右は対称）と、段で数えた直径
  const bits = (a, b) => { let v = 0; for (let l = a; l <= b; l++) v |= 1 << l; return v; };

  // 形のデータを広げる：[行*9+中心からの列] = [詰まっている段, 黒い段, 窓の段]
  function shape(id) {
    if (shapes[id]) return shapes[id];
    const c = G.VOXEL_SHAPES[id].split(",").map(q => { const v = q.split("."); return [0, 1, 2].map(i => v[i] ? parseInt(v[i], 36) : 0); });
    return shapes[id] = (x, y) => y < 1 || y > 19 ? [0, 0, 0] : c[(y - 1) * 9 + (x < 9 ? 8 - x : x - 9)];
  }

  // 1コマ分。マスごとに、段の「あり・なし」と、上面・側面の色を決めてから、段ごとの絵にする
  function buildFrame(d, stride, ox, id) {
    const at = shape(id), n = W * H, occ = new Int32Array(n), dk = new Int32Array(n), gl = new Int32Array(n), col = [], op = new Uint8Array(n), lum = new Float32Array(n), side = [], tyre = new Array(n);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, j = (y * ART * stride + ox + x * ART) * 4; op[i] = d[j + 3] >= 128 ? 1 : 0; col[i] = [d[j], d[j + 1], d[j + 2]]; lum[i] = (d[j] + d[j + 1] + d[j + 2]) / 3; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!op[i]) continue; const mx = Math.min(x, W - 1 - x), t = TYRES.find(q => mx >= q.x[0] && mx <= q.x[1] && y >= q.y[0] && y <= q.y[1]);
      if (t) {
        const len = t.y[1] - t.y[0] + 1, u = (y + 0.5 - t.y[0]) / len * 2 - 1, hf = Math.sqrt(1 - u * u) * t.h / 2, a = Math.max(0, Math.round(t.h / 2 - hf)), b = Math.max(a, Math.round(t.h / 2 + hf) - 1);
        occ[i] = bits(a, b); tyre[i] = { u, h: t.h };
      } else if (y === 0) { occ[i] = bits(5, 6); dk[i] = lum[i] < 50 ? occ[i] : 0; }              // 前のバンパー
      else if (y === 20) { occ[i] = bits(3, 6); dk[i] = lum[i] < 50 ? occ[i] : 0; }               // 後ろのバンパー
      else { const q = at(x, y); occ[i] = q[0] || bits(5, 7); dk[i] = q[0] ? q[1] : occ[i]; gl[i] = q[2]; }
    }
    for (let x = 0; x < W; x++) if (op[20 * W + x]) for (const y of [18, 19]) { const i = y * W + x; if (op[i] && !tyre[i]) { dk[i] |= bits(3, 6) & ~occ[i]; occ[i] |= bits(3, 6); } }      // 後ろのバンパーを車体につなぐ
    // 側面の色：黒いマスは、近くの明るい車体の色を借りる
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; side[i] = col[i]; if (!op[i] || lum[i] >= 50 || tyre[i]) continue; let best = 99, c = FRAME;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy, q = Y * W + X, e = Math.abs(dx) + Math.abs(dy) * 1.5; if (X >= 0 && Y >= 0 && X < W && Y < H && op[q] && !tyre[q] && lum[q] >= 50 && e < best) { best = e; c = col[q]; } }
      side[i] = c;
    }
    const top = (i) => 31 - Math.clz32(occ[i]);
    // そのマス・その段の色。view="top" は上から見える面
    const color = (i, l) => {
      const up = l === top(i), t = tyre[i], f = l / (N - 1); let c, k;
      if (up) { c = col[i]; k = 1; const x = i % W, y = i / W | 0; for (const [a, b] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H || !op[Y * W + X] || top(Y * W + X) < l) { k = 1.1; break; } } }
      else if (t) { const dz = (l + 0.5) / t.h * 2 - 1, r = Math.hypot(t.u, dz); c = r < 0.52 ? HUB : RUBBER; k = r < 0.52 ? 0.78 + 0.3 * f : 0.75 + 0.5 * f; }
      else if (gl[i] >> l & 1) { c = GLASS; k = 0.9 + 0.5 * f; }
      else if (dk[i] >> l & 1) { c = FRAME; k = 0.7 + 0.5 * f; }
      else { c = side[i]; k = 0.44 + 0.44 * f; if (l && !(occ[i] >> (l - 1) & 1)) k *= 0.6; }      // 浮いた板の裏は暗く
      return [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * (up ? k : k + 0.03))];
    };
    const slices = [];
    for (let l = 0; l < N; l++) {
      const cv = document.createElement("canvas"); cv.width = W * ART; cv.height = H * ART; const c = cv.getContext("2d"), im = c.createImageData(W * ART, H * ART), o = im.data;
      for (let i = 0; i < n; i++) { if (!(occ[i] >> l & 1)) continue; const q = color(i, l), x = i % W * ART, y = (i / W | 0) * ART; for (let a = 0; a < ART; a++) for (let b = 0; b < ART; b++) { const j = ((y + a) * W * ART + x + b) * 4; o[j] = q[0]; o[j + 1] = q[1]; o[j + 2] = q[2]; o[j + 3] = 255; } }
      c.putImageData(im, 0, 0); slices.push(cv);
    }
    slices.meta = { occ, color, op, tyre, W, H, TYRES };
    return slices;
  }

  // 調整用：横から（side。左＝前）・正面から（front）見た図。px＝1マスの大きさ
  function elevation(m, view, px) {
    const len = view === "side" ? H : W, dep = view === "side" ? W : H, cv = document.createElement("canvas"); cv.width = len * px; cv.height = N * px / 2; const c = cv.getContext("2d");
    for (let a = 0; a < len; a++) for (let l = 0; l < N; l++) for (let b = 0; b < dep; b++) { const i = view === "side" ? a * W + b : b * W + a; if (!(m.occ[i] >> l & 1)) continue; const q = m.color(i, l), k = 1 - b / dep * 0.35; c.fillStyle = `rgb(${q[0] * k | 0},${q[1] * k | 0},${q[2] * k | 0})`; c.fillRect(a * px, (N - 1 - l) * px / 2, px, px / 2); break; }
    return cv;
  }

  G.voxel = {
    N,
    // 車×色のスライス（[コマ][段]）。画像が未読込なら null
    get(carIdx, colorIdx) {
      const key = carIdx + "_" + colorIdx; if (cache[key]) return cache[key];
      const src = G.assets.car(carIdx, colorIdx); if (!src) return null;
      const w2 = src.width / 2, d = src.getContext("2d").getImageData(0, 0, src.width, src.height).data;
      return cache[key] = [buildFrame(d, src.width, 0, carIdx), buildFrame(d, src.width, w2, carIdx)];
    },
    clear() { for (const k in cache) delete cache[k]; },
    elevation(carIdx, colorIdx, view, px) { const v = this.get(carIdx, colorIdx); return v ? elevation(v[0].meta, view, px || 8) : null; },
  };
})(window.GAME);
