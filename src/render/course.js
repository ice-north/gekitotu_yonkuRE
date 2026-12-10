// src/render/course.js - コースの描画（静的部分はコースごとにキャッシュ）
// 木の床の上のマット。走路以外は枠ブロックで埋め、走路の縁は白×赤のフォームバリア。
// 立体交差の橋は別レイヤー（橋の下をくぐる車の上に重ねる）
(function (G) {
  function buildArt(track) {
    const course = track.course;
    const W = G.W, H = G.H;
    const offCanvas = document.createElement("canvas");
    offCanvas.width = W;
    offCanvas.height = H;
    const oc = offCanvas.getContext("2d");
  
    // === ラジコン走行会場：木の床の上にマットを敷く ===
    oc.fillStyle = "#caa878";
    oc.fillRect(0, 0, W, H);
    oc.fillStyle = "rgba(110,78,42,0.20)";
    for (let py = 0; py < H; py += 60) oc.fillRect(0, py, W, 2);        // 板の横目地
    oc.fillStyle = "rgba(150,112,64,0.26)";
    for (let px = 0; px < W; px += 150) oc.fillRect(px, 0, 2, H);       // 板の縦継ぎ目
  
    const mX = 34, mY = 34, mW = W - 68, mH = H - 68, mR = 64;
    const roundRect = (x, y, w, h, r) => {
      oc.beginPath();
      oc.moveTo(x + r, y);
      oc.arcTo(x + w, y, x + w, y + h, r);
      oc.arcTo(x + w, y + h, x, y + h, r);
      oc.arcTo(x, y + h, x, y, r);
      oc.arcTo(x, y, x + w, y, r);
      oc.closePath();
    };
    oc.fillStyle = "rgba(0,0,0,0.28)";
    roundRect(mX + 6, mY + 9, mW, mH, mR); oc.fill();
  
    // 走路以外は「枠ブロック（フォーム壁の塊）」で埋める → 余った床（隙間）を作らない
    const mat = course.bgColor;
    const mr = parseInt(mat.slice(1, 3), 16), mg = parseInt(mat.slice(3, 5), 16), mb = parseInt(mat.slice(5, 7), 16);
    const shade = (d) => `rgb(${Math.max(0, Math.min(255, mr + d))},${Math.max(0, Math.min(255, mg + d))},${Math.max(0, Math.min(255, mb + d))})`;
    roundRect(mX, mY, mW, mH, mR);
    oc.fillStyle = shade(-6); oc.fill();
    oc.save(); roundRect(mX, mY, mW, mH, mR); oc.clip();
    const B = 64; // ブロック1枚の大きさ
    for (let by = mY; by < mY + mH; by += B) {
      for (let bx = mX; bx < mX + mW; bx += B) {
        oc.fillStyle = shade(14); oc.fillRect(bx, by, B, 3);         // 上辺ハイライト
        oc.fillRect(bx, by, 3, B);                                    // 左辺ハイライト
        oc.fillStyle = shade(-26); oc.fillRect(bx, by + B - 3, B, 3); // 下辺の影
        oc.fillRect(bx + B - 3, by, 3, B);                            // 右辺の影
      }
    }
    oc.strokeStyle = "rgba(255,255,255,0.05)"; oc.lineWidth = 2;      // 斜めハッチ（立入禁止感）
    for (let d = -H; d < W; d += 18) {
      oc.beginPath(); oc.moveTo(d, mY + mH); oc.lineTo(d + mH, mY); oc.stroke();
    }
    oc.restore();
    roundRect(mX, mY, mW, mH, mR);
    oc.strokeStyle = "rgba(0,0,0,0.35)"; oc.lineWidth = 3; oc.stroke();
  
    const pts = track.pts;
    drawTrackLayer(oc, course, pts, false);   // 地上の走路
    drawStartLine(oc, pts);
    drawTrackLayer(oc, course, pts, true);    // 立体交差の橋（地上の上に重ねる）
    // 橋だけのオーバーレイ（橋の下をくぐる車の上に描くため）
    let bridge = null;
    if (track.hasBridge) {
      bridge = document.createElement("canvas");
      bridge.width = W; bridge.height = H;
      drawTrackLayer(bridge.getContext("2d"), course, pts, true);
    }
    // HD-2D：左上からの光で、枠（壁）の影が路面に落ちる＋光の色調・ビネットを焼き込む
    if (G.hd2d.on) {
      wallShadow(oc, pts, 9, 13);
      G.hd2d.bake(oc, false, track);
      if (bridge) G.hd2d.bake(bridge.getContext("2d"), true);
    }
    return { base: offCanvas, bridge };
  }
  
  // 走路1層ぶん（地上 or 橋）を描く
  function drawTrackLayer(oc, course, pts, bridgeLayer) {
    const L = pts.length;
    const surfaceColors = { road: course.roadColor, offroad: "#9a7d50", ice: "#c0dae8" };
    const inLayer = (i) => pts[i].bridge === bridgeLayer;
  
    // 連続区間ごとの折れ線（橋はbutt端で地上との継ぎ目に白い輪が出ないようにする）
    const runs = [];
    if (bridgeLayer) {
      for (let i = 0; i < L; i++) {
        if (inLayer(i) && !inLayer((i - 1 + L) % L)) {
          const run = [];
          let j = i;
          while (inLayer(j) && run.length < L) { run.push(j); j = (j + 1) % L; }
          run.push(j); // 区間の終点
          runs.push(run);
        }
      }
    }
    const strokeAll = (extra, color) => {
      oc.strokeStyle = color;
      if (bridgeLayer) {
        oc.lineCap = "butt"; oc.lineJoin = "round";
        for (const run of runs) {
          oc.lineWidth = pts[run[0]].w + extra;
          oc.beginPath(); oc.moveTo(pts[run[0]].x, pts[run[0]].y);
          for (let k = 1; k < run.length; k++) oc.lineTo(pts[run[k]].x, pts[run[k]].y);
          oc.stroke();
        }
      } else {
        oc.lineCap = "round";
        for (let i = 0; i < L; i++) {
          if (!inLayer(i)) continue;
          const p1 = pts[i], p2 = pts[(i + 1) % L];
          oc.lineWidth = p1.w + extra;
          oc.beginPath(); oc.moveTo(p1.x, p1.y); oc.lineTo(p2.x, p2.y); oc.stroke();
        }
      }
    };
  
    if (bridgeLayer) {
      // 橋の落ち影（地面側）と橋桁の側面
      oc.save(); oc.translate(10, 16);
      strokeAll(40, "rgba(0,0,0,0.38)");
      oc.restore();
      strokeAll(52, "#1c1c22");
    } else {
      strokeAll(44, "rgba(0,0,0,0.30)");     // 枠の落ち影
    }
    strokeAll(36, "#f6f6f8");                // 白いフォームバリア（外）
    strokeAll(30, "#e2e2e8");                // フォームの陰影
    strokeAll(18, "#33333a");                // バリアと路面の間の溝
  
    // 路面（区間ごとに路面色を変える）
    if (bridgeLayer) {
      strokeAll(0, "#6a6a74");
      oc.strokeStyle = "rgba(255,255,255,0.10)"; // 橋の継ぎ目
    } else {
      oc.lineCap = "round";
      for (let i = 0; i < L; i++) {
        if (!inLayer(i)) continue;
        const p1 = pts[i], p2 = pts[(i + 1) % L];
        oc.strokeStyle = surfaceColors[p1.surface] || course.roadColor;
        oc.lineWidth = p1.w;
        oc.beginPath(); oc.moveTo(p1.x, p1.y); oc.lineTo(p2.x, p2.y); oc.stroke();
      }
    }
  
    // 白バリアの赤ストライプ
    for (let i = 0; i < L; i += 5) {
      if (!inLayer(i)) continue;
      const p = pts[i], nx = pts[(i + 1) % L];
      const ang = Math.atan2(nx.y - p.y, nx.x - p.x);
      const perpX = -Math.sin(ang), perpY = Math.cos(ang);
      const tubeR = p.w / 2 + 13;
      for (const s of [tubeR, -tubeR]) {
        const sx = p.x + perpX * s, sy = p.y + perpY * s;
        // 急カーブの内側などで、ほかの走路区間に食い込む位置には描かない
        let inside = false;
        for (let j = 0; j < L && !inside; j += 2) {
          if (!inLayer(j)) continue;
          const q = pts[j];
          if ((q.x - sx) ** 2 + (q.y - sy) ** 2 < (q.w / 2 + 8) ** 2) inside = true;
        }
        if (inside) continue;
        oc.save();
        oc.translate(sx, sy);
        oc.rotate(ang);
        oc.fillStyle = "#e12020";
        oc.fillRect(-4, -11, 8, 22);
        oc.restore();
      }
    }
  
    // 路面のFCドット模様
    for (let i = 0; i < L; i += 2) {
      if (!inLayer(i)) continue;
      const p = pts[i];
      const hw = p.w / 2 - 4;
      const nx = pts[(i + 1) % L];
      const ang = Math.atan2(nx.y - p.y, nx.x - p.x);
      const perpX = -Math.sin(ang), perpY = Math.cos(ang);
      if (bridgeLayer) {
        if (i % 6 === 0) {               // 橋板の継ぎ目
          oc.save(); oc.translate(p.x, p.y); oc.rotate(ang);
          oc.fillStyle = "rgba(0,0,0,0.25)"; oc.fillRect(-1, -p.w / 2, 2, p.w);
          oc.restore();
        }
      } else if (p.surface === "road") {
        const hash = ((Math.floor(p.x) * 31 + Math.floor(p.y) * 17) >>> 0) % 8;
        if (hash < 2) { oc.fillStyle = "rgba(0,0,0,0.08)"; oc.fillRect(Math.floor(p.x / 4) * 4, Math.floor(p.y / 4) * 4, 4, 4); }
      } else if (p.surface === "offroad") {
        for (let j = 0; j < 2; j++) {
          const ox = Math.sin(i * 7 + j * 13) * hw * 0.6;
          const oy = Math.cos(i * 11 + j * 7) * hw * 0.4;
          oc.fillStyle = "rgba(60,40,15,0.3)";
          oc.fillRect(Math.floor((p.x + perpX * ox) / 4) * 4, Math.floor((p.y + perpY * oy) / 4) * 4, 4, 4);
        }
      } else if (p.surface === "ice") {
        const hash = ((Math.floor(p.x) * 53 + Math.floor(p.y) * 29) >>> 0) % 12;
        if (hash < 2) { oc.fillStyle = "rgba(255,255,255,0.25)"; oc.fillRect(Math.floor(p.x / 4) * 4, Math.floor(p.y / 4) * 4, 4, 4); }
      }
    }
  
    // 中央の点線
    oc.fillStyle = "rgba(255,255,255,0.25)";
    for (let i = 0; i < L; i += 3) {
      if (!inLayer(i) || Math.floor(i / 3) % 2) continue;
      const p = pts[i];
      oc.fillRect(Math.floor(p.x / 4) * 4 - 2, Math.floor(p.y / 4) * 4 - 2, 4, 4);
    }
  
    // でこぼこ道（洗濯板）：道を横切る明暗の段差を細かく並べる
    for (let i = 0; i < L; i++) {
      const p = pts[i];
      if (!p.bumps || !inLayer(i) || i % 2) continue;
      const nx = pts[(i + 1) % L];
      const ang = Math.atan2(nx.y - p.y, nx.x - p.x);
      const half = p.w / 2 - 4;
      oc.save(); oc.translate(p.x, p.y); oc.rotate(ang);
      oc.fillStyle = "rgba(255,255,255,0.18)"; oc.fillRect(-1, -half, 2, half * 2);  // 段差の山（明）
      oc.fillStyle = "rgba(0,0,0,0.28)"; oc.fillRect(1, -half, 3, half * 2);         // 段差の谷（影）
      oc.restore();
    }

    // ジャンプ台（黄黒ストライプの段差）。強さで長さと色が変わる（小＝短い、大＝長い赤黒）
    for (let i = 0; i < L; i++) {
      const p = pts[i];
      if (!p.jump || !inLayer(i) || pts[(i - 1 + L) % L].jump) continue;
      const nx = pts[(i + 1) % L];
      const ang = Math.atan2(nx.y - p.y, nx.x - p.x);
      const pw = p.jumpPower || 1, len = 18 + pw * 14, big = pw >= 1.4;
      oc.save(); oc.translate(p.x, p.y); oc.rotate(ang);
      const half = p.w / 2 - 6;
      oc.fillStyle = "rgba(0,0,0,0.35)"; oc.fillRect(-len + 16, -half + 4, len + 4, half * 2); // 影
      oc.fillStyle = big ? "#4a3030" : "#3a3a3a"; oc.fillRect(-len + 14, -half, len, half * 2); // 傾斜面
      for (let s = -half; s < half; s += 12) {
        oc.fillStyle = (Math.floor((s + half) / 12) % 2) ? "#111" : (big ? "#e02828" : "#f8d800");
        oc.fillRect(6, s, 8, Math.min(12, half - s));                                // 段の縁
      }
      oc.fillStyle = "rgba(255,255,255,0.25)"; oc.fillRect(-len + 14, -half, len - 8, 3);
      oc.restore();
    }
  }
  
  // 枠の落ち影：路面のうち「光の来る側（左上）にずらすと路面でなくなる所」＝壁の陰になる所を暗くする
  function wallShadow(oc, pts, dx, dy) {
    const W = G.W, H = G.H, L = pts.length;
    const sh = document.createElement("canvas"); sh.width = W; sh.height = H;
    const c = sh.getContext("2d");
    const road = (ox, oy) => {
      c.lineCap = "round"; c.strokeStyle = "#000";
      for (let i = 0; i < L; i++) {
        const p1 = pts[i], p2 = pts[(i + 1) % L];
        c.lineWidth = p1.w;
        c.beginPath(); c.moveTo(p1.x + ox, p1.y + oy); c.lineTo(p2.x + ox, p2.y + oy); c.stroke();
      }
    };
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = "destination-out"; road(dx, dy);
    c.globalCompositeOperation = "destination-in"; road(0, 0);
    oc.save();
    oc.globalAlpha = 0.4;
    if (typeof oc.filter === "string") oc.filter = "blur(3px)";
    oc.drawImage(sh, 0, 0);
    oc.restore();
  }

  // スタート/ゴールライン（道路を横切るチェッカー）
  function drawStartLine(oc, pts) {
    const sp = pts[0], sp2 = pts[1];
    const lineAngle = Math.atan2(sp2.y - sp.y, sp2.x - sp.x);
    const half = sp.w / 2;
    oc.save();
    oc.translate(sp.x, sp.y);
    oc.rotate(lineAngle);
    for (let s = -half; s < half; s += 8) {
      const row = Math.floor((s + half) / 8);
      for (let t = -12; t < 12; t += 8) {
        const col = Math.floor((t + 12) / 8);
        oc.fillStyle = (row + col) % 2 === 0 ? "#fcfcfc" : "#0f0f0f";
        oc.fillRect(t, s, 8, Math.min(8, half - s));
      }
    }
    oc.restore();
  }

  const cache = {};
  G.courseArt = {
    // コースの絵（{ base, bridge }）。初回だけ描いて使い回す
    get(track) {
      const key = G.COURSES.indexOf(track.course) + (G.hd2d.on ? "h" : "");
      if (!cache[key]) cache[key] = buildArt(track);
      return cache[key];
    },
  };
})(window.GAME);
