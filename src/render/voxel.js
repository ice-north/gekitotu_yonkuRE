// src/render/voxel.js - ドット絵の車を自動で立体（ボクセル）にする
// 真上から見たスプライトを解析して、ドットごとに「底の高さ」「天面の高さ」「側面の色」を決め、
// 高さごとの断面（スライス）画像を作る。描画側は下のスライスから順に少しずつ上へずらして重ねる。
//   ・タイヤ：横幅のある行の外側のドット。地面から高さ0.5まで（接地する）
//   ・車体：地面から浮かせ（底0.2）、ふち・中段・中央の3段で、中央ほど高い（内側への距離で決める）
//   ・側面の色：自分の色を高さに応じて暗く。黒い縁取りは近くの車体の色、タイヤの黒はゴムの濃いグレーに
// 車×色ごとに初回だけ作ってキャッシュする
(function (G) {
  const N = 10;                  // スライス数（高さの段数）
  const WHEEL_TOP = 0.5, BODY_BOTTOM = 0.2;
  const cache = {};

  function buildFrame(d, stride, ox, w, h) {
    const n = w * h;
    const op = new Uint8Array(n), col = new Array(n), lum = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, j = (y * stride + ox + x) * 4;
      op[i] = d[j + 3] >= 128 ? 1 : 0;
      col[i] = [d[j], d[j + 1], d[j + 2]];
      lum[i] = (d[j] + d[j + 1] + d[j + 2]) / 3;
    }
    // 全体の左右の広がりと、行ごとの幅
    let minX = w, maxX = -1;
    const rowW = new Int16Array(h);
    for (let y = 0; y < h; y++) {
      let a = w, b = -1;
      for (let x = 0; x < w; x++) if (op[y * w + x]) { if (x < a) a = x; if (x > b) b = x; }
      rowW[y] = b >= a ? b - a + 1 : 0;
      if (b >= a) { minX = Math.min(minX, a); maxX = Math.max(maxX, b); }
    }
    const fullW = maxX - minX + 1, band = Math.max(2, Math.round(fullW * 0.22));
    // タイヤ：幅の広い行の、外側の帯にあるドット
    const wheel = new Uint8Array(n);
    for (let y = 0; y < h; y++) {
      if (rowW[y] < fullW * 0.8) continue;
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (op[i] && (x < minX + band || x > maxX - band)) wheel[i] = 1;
      }
    }
    // 車体の「内側への距離」（2パスの簡易距離変換）
    const INF = 1e9, dist = new Float32Array(n);
    for (let i = 0; i < n; i++) dist[i] = op[i] && !wheel[i] ? INF : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : dist[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!dist[i]) continue;
      dist[i] = Math.min(dist[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4);
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x; if (!dist[i]) continue;
      dist[i] = Math.min(dist[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4);
    }
    let maxD = 1;
    for (let i = 0; i < n; i++) if (dist[i] < INF && dist[i] > maxD) maxD = dist[i];
    // 高さ（スライスの段）
    const lo = new Int8Array(n), hi = new Int8Array(n);
    for (let i = 0; i < n; i++) {
      if (!op[i]) { hi[i] = -1; continue; }
      // 車体は3段（ふち・中段・中央）の段々にする。なめらかな丸みより、プラモデルのような面になる
      const dn = dist[i] / maxD;
      const top = wheel[i] ? WHEEL_TOP : dist[i] <= 1.5 ? 0.46 : dn < 0.55 ? 0.72 : 1.0;
      const bot = wheel[i] ? 0 : BODY_BOTTOM;
      lo[i] = Math.floor(bot * N);
      hi[i] = Math.max(lo[i], Math.min(N - 1, Math.ceil(top * N) - 1));
    }
    // 側面の色：暗いドットはタイヤならゴム色、縁取りなら近くの明るい車体色
    const side = new Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!op[i]) continue;
      if (lum[i] >= 55) { side[i] = col[i]; continue; }
      if (wheel[i]) { side[i] = [58, 58, 68]; continue; }
      let r = 0, g = 0, b = 0, k = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (op[q] && lum[q] >= 55 && !wheel[q]) { r += col[q][0]; g += col[q][1]; b += col[q][2]; k++; }
      }
      side[i] = k ? [r / k * 0.8, g / k * 0.8, b / k * 0.8] : [52, 52, 62];
    }
    // スライス画像
    const slices = [];
    for (let s = 0; s < N; s++) {
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const c = cv.getContext("2d"), img = c.createImageData(w, h), o = img.data;
      const shade = 0.42 + 0.4 * (s / (N - 1));     // 下ほど暗い側面
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (hi[i] < 0 || s < lo[i] || s > hi[i]) continue;
        let rgb;
        if (s === hi[i]) {
          // 天面。まわりより高い所のふちは少し明るく（立体の稜線）
          let edge = false;
          for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h || hi[yy * w + xx] < hi[i]) { edge = true; break; }
          }
          const k = edge ? 1.12 : 1;
          rgb = [col[i][0] * k, col[i][1] * k, col[i][2] * k];
        } else {
          const sc = side[i];
          rgb = [sc[0] * shade, sc[1] * shade, sc[2] * (shade + 0.04)];   // 影側はほんの少し青く
        }
        const j = i * 4;
        o[j] = Math.min(255, rgb[0]); o[j + 1] = Math.min(255, rgb[1]); o[j + 2] = Math.min(255, rgb[2]); o[j + 3] = 255;
      }
      c.putImageData(img, 0, 0);
      slices.push(cv);
    }
    return slices;
  }

  G.voxel = {
    N,
    // 車×色のスライス（[コマ][段]）。画像が未読込なら null
    get(carIdx, colorIdx) {
      const key = carIdx + "_" + colorIdx;
      if (cache[key]) return cache[key];
      const src = G.assets.car(carIdx, colorIdx);
      if (!src) return null;
      const w2 = src.width / 2, h = src.height;
      const d = src.getContext("2d").getImageData(0, 0, src.width, h).data;
      cache[key] = [buildFrame(d, src.width, 0, w2, h), buildFrame(d, src.width, w2, w2, h)];
      return cache[key];
    },
  };
})(window.GAME);
