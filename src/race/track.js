// src/race/track.js - コース形状と、車のコース上の位置
// ・中心線を Catmull-Rom で補間（道幅・路面・橋・ジャンプも点ごとに持つ）
// ・車の位置は「前回位置の前後だけ」探して追跡 → 8の字の交差部で別区間に吸い付かない
// ・prog（通算の進み具合）で周回・順位・復帰地点を決める
(function (G) {
  const WINDOW = 12; // 1フレームに進むのは1点程度。狭い折り返しで隣の区間へ吸い付かないよう小さめ

  function buildPoints(course, res) {
    const wp = course.waypoints, n = wp.length, pts = [];
    for (let i = 0; i < n; i++) {
      const p0 = wp[(i - 1 + n) % n], p1 = wp[i], p2 = wp[(i + 1) % n], p3 = wp[(i + 2) % n];
      for (let t = 0; t < res; t++) {
        const f = t / res, f2 = f * f, f3 = f2 * f;
        const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (-a + 3 * b - 3 * c + d) * f3);
        pts.push({
          x: cr(p0.x, p1.x, p2.x, p3.x),
          y: cr(p0.y, p1.y, p2.y, p3.y),
          w: (p1.w + (p2.w - p1.w) * f) * G.ROAD_SCALE,
          surface: p1.surface,
          bridge: !!p1.bridge,
          jump: !!p1.jump && t < 3,
          jumpStart: !!p1.jump && t === 0,
          jumpPower: p1.jump === true ? 1 : (p1.jump || 0),   // ジャンプ台の強さ（true=1、数値で小〜大）
          bumps: !!p1.bumps,                                 // でこぼこ道（洗濯板）
        });
      }
    }
    return pts;
  }

  // 道幅を広げてもマットからはみ出さないよう、必要なら中心線を内側へ縮める（縦横別々）
  // wk：配置を決めるときに使う道幅の倍率（広げすぎた道幅でコース全体が縮まないように）
  const M = 46, PAD = 26; // マットの内側マージン、枠の太さ
  function fitToMat(pts, wk) {
    for (const axis of ["x", "y"]) {
      const size = axis === "x" ? G.W : G.H;
      let lo = Infinity, hi = -Infinity, cLo = Infinity, cHi = -Infinity;
      for (const p of pts) {
        lo = Math.min(lo, p[axis] - p.w * wk / 2 - PAD); hi = Math.max(hi, p[axis] + p.w * wk / 2 + PAD);
        cLo = Math.min(cLo, p[axis]); cHi = Math.max(cHi, p[axis]);
      }
      const avail = size - M * 2, pad = (cLo - lo) + (hi - cHi);
      const k = Math.min(1, (avail - pad) / (cHi - cLo));
      const from = (cLo + cHi) / 2, to = M + (cLo - lo) + (cHi - cLo) * k / 2 + (avail - pad - (cHi - cLo) * k) / 2;
      for (const p of pts) p[axis] = to + (p[axis] - from) * k;
    }
    return pts;
  }

  // パネル＋枠のコース：走路は「となりの走路との間に枠1本」まで広げてマット（パネル）を埋める
  //  ・各点から左右へ、マットの端・コース上で離れた区間（前後NEAR点より外）との中間線までの余裕を測る
  //  ・左右の余裕が違うときは中心線を広い側へずらす（道幅は左右の余裕の合計）
  //  ・円（線の太さ）どうしで重なりを確かめて削り、前後でなめらかにする
  //  ・立体交差（橋の上と下）は重なって正しいので対象外。橋は元の幅のまま
  const MAT = 34;                                   // マット（パネル）の外周（描画と同じ）
  function fillPanel(pts) {
    const L = pts.length, GAP = G.FRAME * 2, NEAR = 30, SIDE = G.LANE_MAX / 2, MIN_H = 40;
    const lo = MAT + G.FRAME, hiX = G.W - MAT - G.FRAME, hiY = G.H - MAT - G.FRAME;
    // 「離れた区間」＝コースに沿った道のりが直線距離よりずっと長い2点（ヘアピンの反対側など）
    //  直角コーナーの前後（道のり≒直線の1.4倍）は同じ走路の続きなので仕切らない
    const cum = [0];
    for (let i = 1; i <= L; i++) cum.push(cum[i - 1] + Math.hypot(pts[i % L].x - pts[i - 1].x, pts[i % L].y - pts[i - 1].y));
    const far = (i, j) => {
      const di = Math.abs(i - j);
      if (Math.min(di, L - di) <= NEAR || pts[i].bridge !== pts[j].bridge) return false;
      const a = Math.abs(cum[i] - cum[j]), path = Math.min(a, cum[L] - a);
      return path > G.FAR_RATIO * Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
    };
    const nrm = pts.map((p, i) => {
      const a = pts[(i - 1 + L) % L], b = pts[(i + 1) % L], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
      return { x: -dy / l, y: dx / l };
    });
    const edge = (x, y, dx, dy) => {               // (x,y) から (dx,dy) 向きにマットの端までの距離
      let t = Infinity;
      if (dx > 1e-6) t = Math.min(t, (hiX - x) / dx); else if (dx < -1e-6) t = Math.min(t, (lo - x) / dx);
      if (dy > 1e-6) t = Math.min(t, (hiY - y) / dy); else if (dy < -1e-6) t = Math.min(t, (lo - y) / dy);
      return t;
    };
    // 1) 左右の余裕（＋法線側＝0、−法線側＝1）
    const room = pts.map((p, i) => {
      const n = nrm[i], side = [SIDE, SIDE];
      if (p.bridge) { side[0] = side[1] = p.w / 2; return side; }
      side[0] = Math.min(side[0], edge(p.x, p.y, n.x, n.y));
      side[1] = Math.min(side[1], edge(p.x, p.y, -n.x, -n.y));
      for (let j = 0; j < L; j++) {
        if (!far(i, j)) continue;
        const vx = pts[j].x - p.x, vy = pts[j].y - p.y, pr = vx * n.x + vy * n.y, ap = Math.abs(pr);
        if (ap < 1e-3) continue;
        const t = (vx * vx + vy * vy) / (2 * ap) - G.FRAME;   // 中間線（の手前、枠の半分）まで
        const s = pr > 0 ? 0 : 1;
        if (t < side[s]) side[s] = t;
      }
      return side.map(v => Math.max(MIN_H / 2, v));
    });
    // 橋の出入口：橋の幅へなめらかにしぼる（広い地上から橋のふちにぶつからないように）
    const bridgeIdx = pts.map((p, i) => p.bridge ? i : -1).filter(i => i >= 0);
    pts.forEach((p, i) => {
      if (p.bridge || !bridgeIdx.length) return;
      let k = Infinity, bw = 0;
      for (const b of bridgeIdx) { const d = Math.abs(i - b), rd = Math.min(d, L - d); if (rd < k) { k = rd; bw = pts[b].w / 2; } }
      const cap = bw + k * 3;
      room[i][0] = Math.min(room[i][0], cap); room[i][1] = Math.min(room[i][1], cap);
    });
    let r = room.map(s => (s[0] + s[1]) / 2), o = room.map(s => (s[0] - s[1]) / 2);
    const R = 6, at = (a, i) => a[((i % L) + L) % L];
    const avg = (a, k) => a.map((_, i) => { let s = 0; for (let d = -k; d <= k; d++) s += at(a, i + d); return s / (k * 2 + 1); });
    const minN = (a, k) => a.map((_, i) => { let m = Infinity; for (let d = -k; d <= k; d++) m = Math.min(m, at(a, i + d)); return m; });
    const centers = () => pts.map((p, i) => ({ x: p.x + nrm[i].x * o[i], y: p.y + nrm[i].y * o[i] }));
    // 2) 円どうしの重なり・マットのはみ出しを削る
    const settle = () => {
      for (let it = 0; it < 4; it++) {
        const c = centers();
        for (let i = 0; i < L; i++) {
          r[i] = Math.min(r[i], c[i].x - lo, hiX - c[i].x, c[i].y - lo, hiY - c[i].y);
          for (let j = i + 1; j < L; j++) {
            if (!far(i, j)) continue;
            const d = Math.hypot(c[i].x - c[j].x, c[i].y - c[j].y), over = r[i] + r[j] + GAP - d;
            if (over > 0) { r[i] -= over / 2 + 0.5; r[j] -= over / 2 + 0.5; }
          }
        }
        r = r.map(v => Math.max(MIN_H / 2, v));
      }
    };
    o = avg(avg(o, 8), 8);                          // 中心線のずらし方はなめらかに
    settle();
    r = avg(minN(r, R), R);                        // 急に細くならないよう前後でなめらかに
    settle();
    const c = centers();
    pts.forEach((p, i) => { p.x = c[i].x; p.y = c[i].y; p.w = r[i] * 2; });
    return pts;
  }

  function Track(course) {
    this.course = course;
    // 配置は従来の道幅（ROAD_SCALE_LAYOUT 倍）で決め、道幅だけ ROAD_SCALE 倍に広げてから重ならないよう調整
    this.pts = fillPanel(fitToMat(buildPoints(course, G.COURSE_RES), G.ROAD_SCALE_LAYOUT / G.ROAD_SCALE));
    this.L = this.pts.length;
    this.cpLen = Math.floor(this.L / 8);         // 復帰地点（チェックポイント）の間隔
    this.laps = course.laps;
    this.hasBridge = this.pts.some(p => p.bridge);

    const atIdx = (at) => ((Math.round(at * G.COURSE_RES) % this.L) + this.L) % this.L;
    this.boxes = [];
    (course.items || []).forEach(row => {
      row.lanes.forEach(lat => {
        const o = this.offsetPoint(atIdx(row.at), lat);
        this.boxes.push({ x: o.x, y: o.y, level: o.level, respawn: 0 });
      });
    });
    this.rocks = (course.rocks || []).map(r => {
      const o = this.offsetPoint(atIdx(r.at), r.lat);
      // 壊せる岩：hp が 0 で壊れ、しばらくすると元の場所に復活する
      return { x: o.x, y: o.y, level: o.level, r: 17, hp: 3, maxHp: 3, broken: false, respawnAt: 0, hitAt: -99, appear: 1 };
    });
    // 岩の壁：カーブの内側（イン）を岩の列でふさぐ。壊すとインを突いて近道できる
    // その地点の曲がる向きから内側を自動で判定（右に曲がる＝右側が内側）
    (course.walls || []).forEach(w => {
      const idx = atIdx(w.at);
      let turn = this.dir(idx + 6) - this.dir(idx - 6);
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      const inside = turn > 0 ? 1 : -1;
      for (const k of [-5, 5]) {                      // 2列×2＝4個（広い走路で多すぎないように）
        for (const lat of [0.45, 0.9]) {
          const o = this.offsetPoint(idx + k, lat * inside);
          this.rocks.push({ x: o.x, y: o.y, level: o.level, r: 15, hp: 2, maxHp: 2, broken: false,
            respawnAt: 0, hitAt: -99, appear: 1, wall: true });
        }
      }
    });
  }
  const T = Track.prototype;

  T.point = function (idx) { return this.pts[((idx % this.L) + this.L) % this.L]; };
  T.dir = function (idx) {
    const a = this.point(idx), b = this.point(idx + 1);
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  // 中心線から横にずらした位置（lat: -1〜1 を道幅に対する割合で）
  T.offsetPoint = function (idx, lat) {
    const p = this.point(idx), a = this.dir(idx), k = lat * Math.max(0, p.w / 2 - 22);
    return { x: p.x - Math.sin(a) * k, y: p.y + Math.cos(a) * k, angle: a, level: p.bridge ? 1 : 0 };
  };

  // 車のコース上の位置を更新（trackIdx / trackDist / prog）
  T.locate = function (c) {
    const L = this.L, base = c.trackIdx;
    let best = base, md = Infinity;
    for (let k = -WINDOW; k <= WINDOW; k++) {
      const i = ((base + k) % L + L) % L, p = this.pts[i];
      const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
      if (d < md) { md = d; best = i; }
    }
    let step = best - base;
    if (step > L / 2) step -= L;
    if (step < -L / 2) step += L;
    c.prog += step;
    c.trackIdx = best;
    c.trackDist = Math.sqrt(md);
    return this.pts[best];
  };

  // 2台が同じ走路にいるか（枠をはさんだとなりの区間どうしは当たらない）
  T.sameLane = function (a, b) {
    const di = Math.abs(a.trackIdx - b.trackIdx);
    return Math.min(di, this.L - di) <= 40;
  };

  T.level = function (c) { return this.pts[c.trackIdx].bridge ? 1 : 0; };
  T.surface = function (c) {
    if (c.air > 0) return "air";
    const p = this.pts[c.trackIdx];
    return c.trackDist < p.w / 2 + 5 ? p.surface : "grass";
  };

  // 枠（フォームバリア）：走路の外に出たら押し戻して反射。壁に向かう速さを返す
  T.resolveWall = function (c) {
    if (c.air > 0) return 0;
    const p = this.pts[c.trackIdx], limit = p.w / 2 + 2, d = c.trackDist;
    if (d <= limit || d < 0.001) return 0;
    const nx = (c.x - p.x) / d, ny = (c.y - p.y) / d;
    c.x = p.x + nx * limit;
    c.y = p.y + ny * limit;
    c.trackDist = limit;
    const vd = c.vx * nx + c.vy * ny;
    if (vd > 0) { c.vx -= nx * vd * 1.2; c.vy -= ny * vd * 1.2; }
    c.speed *= 0.82;
    return Math.max(0, vd);
  };

  // スタートグリッド：スタート線の手前、コース経路に沿って2列で並べる
  T.gridSlot = function (order) {
    const back = 4 + Math.floor(order / 2) * 5 + (order % 2) * 2;
    const idx = ((-back) % this.L + this.L) % this.L;
    const o = this.offsetPoint(idx, order % 2 ? 0.45 : -0.45);
    return { x: o.x, y: o.y, angle: o.angle, idx, prog: -back };
  };

  // クラッシュ後の復帰地点：通過済みの最後のチェックポイント
  T.respawnSlot = function (c) {
    const prog = Math.floor(c.prog / this.cpLen) * this.cpLen;
    const idx = ((prog % this.L) + this.L) % this.L;
    const p = this.pts[idx];
    return { x: p.x, y: p.y, angle: this.dir(idx), idx, prog };
  };

  // idx から ahead 点先までの曲がり具合（0=直線、πに近いほど急）
  T.curveAhead = function (idx, ahead) {
    const a = this.dir(idx), b = this.dir(idx + ahead);
    let d = Math.abs(b - a);
    while (d > Math.PI) d = Math.abs(d - Math.PI * 2);
    return d;
  };

  T.lapOf = function (c) { return Math.max(1, Math.min(this.laps, Math.floor(c.prog / this.L) + 1)); };

  G.Track = Track;
})(window.GAME);
