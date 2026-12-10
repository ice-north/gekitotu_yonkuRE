// src/render/voxel.js - ドット絵の車を立体（ボクセル）にする
// 真上から見たスプライトを解析して、ドットごとに「底の高さ」「天面の高さ」「側面の色」を決め、
// 高さごとの断面（スライス）画像を作る。描画側は下のスライスから順に少しずつ上へずらして重ねる。
//   1) 自動：共通シャシーのタイヤ位置＝タイヤ（接地）、車体は地面から浮かせて ふち・中段・中央 の3段
//   2) 車ごとの指定（src/data/voxelProfiles.js）：車のタイプ（オンロード／バギー）、タイヤの高さ、
//      部分ごとの高さ（キャノピーのドーム、浮いたリアウイングとステー、バンパー など）で上書き
//   ・側面の色：自分の色を高さに応じて暗く。黒い縁取りは近くの車体の色、タイヤの黒はゴムの濃いグレーに
// 座標は「ドット絵の1マス」（スプライト 36×42 は 2倍に描かれた 18×21 マス）。車×色ごとに初回だけ作ってキャッシュ
(function (G) {
  const N = 12;                  // スライス数（高さの段数）
  const ART = 2;                 // スプライト上の1マス＝2ピクセル
  const cache = {};
  const RUBBER = [34, 34, 40], HUB = [236, 236, 242];   // タイヤのゴム（黒）とホイール（白）
  const GLASS = [34, 34, 40];                            // 窓ガラス（キャノピー）の側面：タイヤと同じ黒
  const CANOPY_RISE = 0.5;                              // キャノピーのふくらみ（土台からの高さ）を控えめに：指定の半分
  const HUB_HALF = 0.42;                                // ホイール（正方形）の半分の大きさ。タイヤ（円）の直径に対する比
  const isHub = (t, dz) => Math.abs(t) < HUB_HALF && Math.abs(dz) < HUB_HALF;   // 横から見て正方形のホイール

  // 車のタイプごとの基準
  const TYPES = {
    // 公式写真：前後のタイヤは同じ大きさで大径（車体とほぼ同じ高さ）。車体はタイヤの間に低く収まる
    // 高さ1.0＝ウイングの上端あたり（実車で約45〜50mm）。タイヤ（直径約26mm）はその0.55〜0.6
    onroad: { front: 0.56, rear: 0.56, bottom: 0.18, edge: 0.38, mid: 0.52, center: 0.64 },
    buggy:  { front: 0.6, rear: 0.6, bottom: 0.22, edge: 0.44, mid: 0.58, center: 0.7 },
  };
  // 共通シャシー（全車同じ）：タイヤと前後のバンパー
  const CHASSIS = {
    front: [[1, 2, 3, 7], [14, 2, 16, 7]],
    rear: [[0, 13, 3, 19], [14, 13, 17, 19]],
    parts: [
      { r: [3, 0, 14, 0], top: 0.3, bot: 0.14 },         // フロントバンパー（低く薄い）
      { r: [5, 20, 12, 20], top: 0.32, bot: 0.08 },      // リアのローラー
    ],
  };

  // ドット絵のマス単位で、範囲内の黒（なければ白）のいちばん大きいかたまりの外枠を返す
  function findCanopy(cls, op, w, h, area) {
    const aw = w / ART, ah = h / ART;
    const cell = (ax, ay) => cls[(ay * ART) * w + ax * ART];
    const best = (want) => {
      const seen = new Uint8Array(aw * ah); let top = null, size = 0;
      for (let ay = area[1]; ay <= area[3]; ay++) for (let ax = area[0]; ax <= area[2]; ax++) {
        if (seen[ay * aw + ax] || cell(ax, ay) !== want || !op[(ay * ART) * w + ax * ART]) continue;
        const st = [[ax, ay]], bb = [ax, ay, ax, ay]; let n = 0; seen[ay * aw + ax] = 1;
        while (st.length) {
          const [x, y] = st.pop(); n++;
          bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx < area[0] || ny < area[1] || nx > area[2] || ny > area[3] || seen[ny * aw + nx]) continue;
            if (cell(nx, ny) !== want || !op[(ny * ART) * w + nx * ART]) continue;
            seen[ny * aw + nx] = 1; st.push([nx, ny]);
          }
        }
        if (n > size) { size = n; top = bb; }
      }
      return size >= 5 ? top : null;
    };
    const d = best(1);
    return d ? { r: d, dark: true } : (best(2) ? { r: best(2), dark: false } : null);
  }

  function buildFrame(d, stride, ox, w, h, prof) {
    const n = w * h, T = TYPES[prof.type || "onroad"];
    const op = new Uint8Array(n), col = new Array(n), lum = new Float32Array(n), cls = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, j = (y * stride + ox + x) * 4;
      op[i] = d[j + 3] >= 128 ? 1 : 0;
      col[i] = [d[j], d[j + 1], d[j + 2]];
      lum[i] = (d[j] + d[j + 1] + d[j + 2]) / 3;
      const sat = Math.max(d[j], d[j + 1], d[j + 2]) - Math.min(d[j], d[j + 1], d[j + 2]);
      cls[i] = lum[i] < 50 ? 1 : sat < 40 ? 2 : 3;          // 1=黒っぽい 2=白・灰 3=色
    }
    const inRect = (x, y, r) => { const ax = Math.floor(x / ART), ay = Math.floor(y / ART); return ax >= r[0] && ay >= r[1] && ax <= r[2] && ay <= r[3]; };
    // タイヤ：共通シャシーの位置（車ごとの指定で変えることもできる）
    const wheel = new Uint8Array(n);       // 1=前 2=後
    const wt = new Float32Array(n);        // タイヤの前後方向の位置（-1=前の端 … 0=中心 … 1=後ろの端）。丸いタイヤを作るのに使う
    const fr = prof.frontWheels || CHASSIS.front, rr = prof.rearWheels || CHASSIS.rear;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!op[i]) continue;
      let r = fr.find(q => inRect(x, y, q));
      if (r) wheel[i] = 1;
      else if ((r = rr.find(q => inRect(x, y, q)))) wheel[i] = 2;
      if (r) { const y0 = r[1] * ART, y1 = (r[3] + 1) * ART; wt[i] = (y + 0.5 - (y0 + y1) / 2) / ((y1 - y0) / 2); }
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

    // 高さ（0〜1）。まず自動の3段
    const B = Object.assign({}, T, prof.body || {});
    const top = new Float32Array(n), bot = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      if (!op[i]) { top[i] = -1; continue; }
      if (wheel[i]) {
        // 丸いタイヤ：横から見ると円になるよう、前後の端ほど上下が縮む（真ん中だけ地面に接する）
        const th = wheel[i] === 1 ? (prof.frontTire || T.front) : (prof.rearTire || T.rear);
        const half = Math.sqrt(Math.max(0, 1 - wt[i] * wt[i])) * th / 2;
        top[i] = th / 2 + half; bot[i] = Math.max(0, th / 2 - half);
        continue;
      }
      // 流線形：内側ほどなめらかに高くなる丸み（段々にしない）＋ノーズからコックピットへ上がるくさび形
      const dn = Math.min(1, dist[i] / (maxD * 0.8)), sm = dn * dn * (3 - 2 * dn);
      const ay = Math.floor(Math.floor(i / w) / ART);
      const wedge = ay < 9 ? 0.7 + 0.3 * (ay / 9) : ay > 15 ? 0.92 : 1;
      top[i] = B.bottom + (B.edge + (B.center - B.edge) * sm - B.bottom) * wedge;
      bot[i] = B.bottom;
    }
    // キャノピー（運転席の屋根）の自動検出：中央の範囲で、いちばん大きい黒（なければ白）のかたまり
    const parts = CHASSIS.parts.concat(prof.parts || []);
    // 窓（ガラス）：キャノピーの範囲の黒いドットと、その中の白い光沢の線。側面はガラス色にする（白い筋を出さない）
    const glass = new Uint8Array(n);
    if (prof.canopy) {
      const f = Array.isArray(prof.canopy) ? { r: prof.canopy, dark: true } : findCanopy(cls, op, w, h, prof.canopyArea || [5, 2, 12, 14]);
      if (f) {
        const r = f.r;
        const base = prof.canopyBase != null ? prof.canopyBase : B.mid;
        parts.push({ r, dome: true, top: base + ((prof.canopyTop || 1.0) - base) * CANOPY_RISE, base, max: true });
        if (f.dark) {
          const cellCls = (ax, ay) => (ax < r[0] || ay < r[1] || ax > r[2] || ay > r[3]) ? 0 : cls[(ay * ART) * w + ax * ART];
          for (let ay = r[1]; ay <= r[3]; ay++) for (let ax = r[0]; ax <= r[2]; ax++) {
            const c0 = cellCls(ax, ay);
            let isGlass = c0 === 1;
            if (c0 === 2) {        // 白：まわりを黒に挟まれていれば光沢の線
              const dk = (dx, dy) => cellCls(ax + dx, ay + dy) === 1 || cellCls(ax + 2 * dx, ay + 2 * dy) === 1;
              isGlass = (dk(-1, 0) && dk(1, 0)) || (dk(0, -1) && dk(0, 1));
            }
            if (!isGlass) continue;
            for (let yy = ay * ART; yy < (ay + 1) * ART; yy++) for (let xx = ax * ART; xx < (ax + 1) * ART; xx++) glass[yy * w + xx] = 1;
          }
        }
      }
    }
    // 部分ごとの指定（共通→車ごとの順に上書き）。sym:true で左右対称に、dome:true で楕円の盛り上がり
    for (const p of parts) {
      const rects = [p.r];
      if (p.sym) rects.push([17 - p.r[2], p.r[1], 17 - p.r[0], p.r[3]]);
      for (const r of rects) {
        const cx = (r[0] + r[2] + 1) / 2 * ART, cy = (r[1] + r[3] + 1) / 2 * ART;
        const rx = (r[2] - r[0] + 1) / 2 * ART, ry = (r[3] - r[1] + 1) / 2 * ART;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!op[i] || (wheel[i] && !p.wheel) || !inRect(x, y, r)) continue;
          if (p.only === "dark" && cls[i] !== 1) continue;
          if (p.only === "light" && cls[i] !== 2) continue;
          if (p.only === "color" && cls[i] !== 3) continue;
          if (p.only === "bright" && cls[i] === 1) continue;
          let t = p.top;
          if (p.dome) {                               // 中心ほど高い（楕円）
            const ex = (x + 0.5 - cx) / rx, ey = (y + 0.5 - cy) / ry, e = Math.max(0, 1 - ex * ex - ey * ey);
            t = (p.base != null ? p.base : B.mid) + (p.top - (p.base != null ? p.base : B.mid)) * Math.sqrt(e);
            if (e <= 0 && p.base == null) continue;
          }
          if (p.top != null) top[i] = p.max ? Math.max(top[i], t) : t;
          if (p.bot != null) bot[i] = p.bot;
        }
      }
    }
    // 段に変換
    const lo = new Int8Array(n), hi = new Int8Array(n);
    for (let i = 0; i < n; i++) {
      if (top[i] < 0) { hi[i] = -1; continue; }
      lo[i] = Math.max(0, Math.floor(bot[i] * N));
      hi[i] = Math.max(lo[i], Math.min(N - 1, Math.ceil(top[i] * N) - 1));
    }
    // 側面の色：暗いドットはタイヤならゴム色、縁取りなら近くの明るい車体色
    const side = new Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!op[i]) continue;
      // タイヤの側面は黒いゴム（上から見た白い線は光沢なので、横には出さない）
      if (wheel[i]) { side[i] = RUBBER; continue; }
      if (glass[i]) { side[i] = GLASS; continue; }                     // 窓の側面（光沢の白い線は天面だけ）
      if (lum[i] >= 55) { side[i] = col[i]; continue; }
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
        } else if (wheel[i]) {
          // タイヤの側面：中心にホイール（明るいグレー）、まわりはゴム
          const th = wheel[i] === 1 ? (prof.frontTire || T.front) : (prof.rearTire || T.rear);
          const dz = ((s + 0.5) / N - th / 2) / (th / 2);
          const hub = isHub(wt[i], dz);
          const base = hub ? HUB : RUBBER, k = hub ? 0.8 + 0.2 * (s / (N - 1)) : 0.7 + 0.3 * (s / (N - 1));
          rgb = [base[0] * k, base[1] * k, base[2] * (k + 0.03)];
        } else if (s === lo[i] && lo[i] > 0 && lo[i] >= 3) {
          // 浮いた部品（ウイングなど）の裏側は暗く
          const sc = side[i];
          rgb = [sc[0] * 0.35, sc[1] * 0.35, sc[2] * 0.4];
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
    // 調整用の横・正面からの図に使う（タイヤはホイールの色分けも同じに）
    const wth = new Float32Array(n);
    for (let i = 0; i < n; i++) if (wheel[i]) wth[i] = wheel[i] === 1 ? (prof.frontTire || T.front) : (prof.rearTire || T.rear);
    slices.meta = { w, h, lo, hi, col, side, wt, wth, glass };
    return slices;
  }

  // 調整用：横から（side）・正面から（front）見た図。真上からのスプライトにない視点で形を確かめる
  function elevation(meta, view, px, hScale) {
    const { w, h, lo, hi, col, side, wt, wth, glass } = meta;
    const len = view === "side" ? h : w, depth = view === "side" ? w : h;
    const cv = document.createElement("canvas"); cv.width = len * px; cv.height = Math.ceil(N * hScale * px);
    const c = cv.getContext("2d");
    for (let a = 0; a < len; a++) for (let s = 0; s < N; s++) {
      let found = -1;
      for (let b = 0; b < depth && found < 0; b++) {       // 手前から奥へ、最初に当たったドット
        const i = view === "side" ? a * w + b : b * w + a;
        if (hi[i] >= 0 && s >= lo[i] && s <= hi[i]) found = i;
      }
      if (found < 0) continue;
      let k = s === hi[found] ? 1 : 0.42 + 0.4 * (s / (N - 1));
      let cc = s === hi[found] ? col[found] : side[found];
      if (glass[found]) { cc = GLASS; k = s === hi[found] ? 1.25 : 0.8 + 0.25 * (s / (N - 1)); }   // 窓：横からはガラス色
      if (wth[found]) {                                      // タイヤの側面：黒いゴム、中心に白いホイール（光沢の線は描かない）
        const dz = ((s + 0.5) / N - wth[found] / 2) / (wth[found] / 2);
        const hub = isHub(wt[found], dz);
        cc = hub ? HUB : RUBBER; k = hub ? 0.8 + 0.2 * (s / (N - 1)) : 0.7 + 0.3 * (s / (N - 1));
      }
      c.fillStyle = `rgb(${cc[0] * k | 0},${cc[1] * k | 0},${cc[2] * k | 0})`;
      // 横からの図は左＝前
      c.fillRect(a * px, cv.height - (s + 1) * hScale * px, px, Math.ceil(hScale * px));
    }
    return cv;
  }

  G.voxel = {
    N, TYPES, CHASSIS,
    // 車×色のスライス（[コマ][段]）。画像が未読込なら null
    get(carIdx, colorIdx) {
      const key = carIdx + "_" + colorIdx;
      if (cache[key]) return cache[key];
      const src = G.assets.car(carIdx, colorIdx);
      if (!src) return null;
      const prof = (G.VOXEL_PROFILES && G.VOXEL_PROFILES[carIdx]) || {};
      const w2 = src.width / 2, h = src.height;
      const d = src.getContext("2d").getImageData(0, 0, src.width, h).data;
      cache[key] = [buildFrame(d, src.width, 0, w2, h, prof), buildFrame(d, src.width, w2, w2, h, prof)];
      return cache[key];
    },
    clear() { for (const k in cache) delete cache[k]; },   // 形の調整用
    elevation(carIdx, colorIdx, view, px, hScale) {
      const v = this.get(carIdx, colorIdx);
      return v ? elevation(v[0].meta, view, px || 4, hScale || 1) : null;
    },
  };
})(window.GAME);
