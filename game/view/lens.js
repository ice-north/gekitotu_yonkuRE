// game/view/lens.js - カメラのレンズに付く水滴と雪。画面の表示だけに使い、レースの計算には触らない
//   水滴は小さな絵に「ゆがみの向き（赤・緑）、雪かどうか（青）、濃さ」で描き、post.js の仕上げで景色をずらす
//   長さの単位は画面の高さ。x は 0〜画面の縦横比、y は 0（上）〜1（下）
(function (G) {
  let DROP = null, FLAKE = null; const S = 64;
  // 粒の形。最初に1回だけ作る。向き＝粒の中心からの位置。丸い粒なので、景色はさかさまに映る
  function shapes() {
    const mk = (fn) => { const e = document.createElement("canvas"); e.width = e.height = S; const x = e.getContext("2d"), im = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const nx = (i + 0.5) / S * 2 - 1, ny = (j + 0.5) / S * 2 - 1, q = fn(nx, ny), k = (j * S + i) * 4; im.data[k] = (Math.max(-1, Math.min(1, nx)) * 0.5 + 0.5) * 255; im.data[k + 1] = (Math.max(-1, Math.min(1, ny)) * 0.5 + 0.5) * 255; im.data[k + 2] = q[1] * 255; im.data[k + 3] = q[0] * 255; } x.putImageData(im, 0, 0); return e; };
    const soft = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    DROP = [0, 1, 2].map(n => mk((x, y) => { const a = Math.atan2(y, x), w = 0.93 - 0.05 * Math.sin(a * 2 + n * 2) - 0.03 * Math.sin(a * 3 + n); return [1 - soft(w - 0.12, w, Math.hypot(x, y)), 0]; }));
// 雪：小さな丸がいくつか固まった形
    FLAKE = [0, 1, 2].map(n => { const q = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + n * 1.7, d = i ? 0.2 + 0.055 * i : 0; return [Math.cos(a) * d, Math.sin(a) * d, 0.42 - 0.03 * ((i * 3 + n) % 5)]; }); return mk((x, y) => { let v = 0; for (const [a, b, r] of q) v += Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r * 0.42)); return [soft(0.42, 1.15, v) * 0.9, 1]; }); });
  }
  // カメラごとの付き方。max=画面をおおう割合の上限 clear=車（と進む先）のまわりの空ける広さ size=粒の大きさ rate=付く速さ edge=ふちへ寄せる強さ wipe=布で拭くか
  const MODE = { stand: { max: 0.1, clear: 0.2, size: 1, rate: 1, edge: 0, wipe: 1 }, chase: { max: 0.062, clear: 0.25, size: 0.9, rate: 0.7, edge: 0.75, wipe: 1 }, seat: { max: 0.065, clear: 0.25, size: 0.95, rate: 0.9, edge: 0.6, wipe: 0 } };
  G.makeLens = function () {
    const e = document.createElement("canvas"), x = e.getContext("2d"), tex = new THREE.CanvasTexture(e); tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter; const calm = !!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches), R = Math.random; let L = [], asp = 0, kind = "", mode = "", Q = MODE.stand, ax = 0, ay = 0, next = 0, wipeT = 14, wipe = -1, tick = 0, area = 0; if (!DROP) shapes();
    const add = (o) => L.push(Object.assign({ x: 0, y: 0, r: 0.01, v: 0, t: 0, life: 8, k: Math.floor(R() * 3), g: 1, bead: 0, sx: 0.85 + R() * 0.2, w: R() * 6 }, o)), near = (o, cx, cy) => Math.min(Math.hypot(o.x - cx, (o.y - cy) * 1.15), Math.hypot(o.x - ax, (o.y - ay) * 1.15), Math.hypot(o.x - (cx + ax) / 2, (o.y - (cy + ay) / 2) * 1.15));
    // 新しい粒。車のまわりは避ける。雪は画面のふちへ寄せる
    function spawn(cx, cy, old) {
      for (let i = 0; i < 6; i++) { const snow = kind === "snow", o = { x: R() * asp, y: R(), r: snow ? 0.02 + R() * R() * 0.05 : (0.011 + R() ** 2.4 * 0.046) * Q.size, life: snow ? 3 + R() * 4 : 7 + R() * 9 }; if (snow && Math.min(o.x, asp - o.x, o.y, 1 - o.y) > 0.05 + R() * 0.2) continue; if (near(o, cx, cy) < Q.clear + o.r) continue; if (Q.edge && R() < Q.edge * (1 - Math.min(1, Math.hypot((o.x / asp - 0.5) * 2, (o.y - 0.5) * 2) ** 2))) continue; if (old) o.t = R() * o.life * 0.6; else o.g = 0.3; add(o); return; }
    }
    const M = {
      tex, get drops() { return L; }, get cover() { return area; }, get wiping() { return wipe >= 0; },
      clear() { if (kind) { L = []; kind = ""; wipe = -1; area = 0; } },
      // a＝画面の縦横比 cx,cy＝見ている車の位置 n＝"rain" か "snow" amt＝降る強さ
      // m＝カメラの種類（stand 定点・chase 追いかけ・seat 運転席） bx,by＝進む先の位置 wind＝走る風（0〜1） splash＝しぶき
      update(dt, a, cx, cy, n, amt, m, bx, by, wind, splash) {
        m = m || "stand"; Q = MODE[m]; ax = bx == null ? cx : bx; ay = by == null ? cy : by; wind = calm ? 0 : wind || 0; const MAX = Q.max, CLEAR = Q.clear;
        if (Math.abs(a - asp) > 0.01) { asp = a; const w = a >= 1 ? 640 : Math.round(512 * a), h = Math.round(w / a); e.width = w; e.height = h; tex.dispose(); L = []; kind = ""; }
        if (kind !== n || mode !== m) { kind = n; mode = m; L = []; wipe = -1; wipeT = 12 + R() * 6; next = 0; for (let i = 0; amt > 0 && i < (calm ? 8 : 16) * Q.rate * Math.max(0.6, asp); i++) spawn(cx, cy, true); tick = 1; }
        dt = Math.min(dt, 0.1); if (dt > 0) {
          const max = calm ? 14 : 70; next -= dt * (calm ? 1.2 : 6) * Q.rate * amt * Math.max(0.6, asp / 1.5); while (next < 0) { next += 1; if (L.length < max && area < MAX * asp * 0.75) spawn(cx, cy); }
          if (splash && !calm) for (let i = 0; i < 9; i++) if (area < MAX * asp) spawn(cx, cy);
          for (const o of L) {
            o.t += dt; o.g = Math.min(1, o.g + dt * 7); if (kind === "snow") { o.r *= 1 - dt * 0.1; o.y += dt * 0.004; continue; }
            // 大きな粒は流れる。止まったり動いたりしながら、すじを残す
            // 運転席：走る風で、粒は画面のまん中から外へ流れる。大きい粒ほど動きやすい
            if (wind > 0.2) { const dx = o.x - asp / 2, dy = o.y - 0.46, l = Math.hypot(dx, dy) || 1, go = 0.35 + 0.65 * Math.max(0, Math.sin(o.t * 2.6 + o.w)), sp = wind * wind * Math.max(0, o.r - 0.008) * 11 * go; o.x += dx / l * sp * dt; o.y += dy / l * sp * dt - wind * sp * 0.2 * dt; o.run = (o.run || 0) + sp * dt; if (o.r > 0.022 && o.run > 0.045) { o.run = 0; add({ x: o.x - dx / l * o.r * 1.2, y: o.y - dy / l * o.r * 1.2, r: 0.005 + R() * 0.005, life: 0.8 + R(), bead: 1 }); o.r *= 0.985; } }
            else if (!calm && o.r > 0.04) { const go = 0.5 + 0.5 * Math.sin(o.t * 1.9 + o.w); o.v += ((go > 0.35 ? (o.r - 0.028) * 17 * go : 0.004) - o.v) * Math.min(1, 5 * dt); const d = o.v * dt; o.y += d; o.x += Math.sin(o.t * 2.3 + o.w) * d * 0.16; o.run = (o.run || 0) + d; if (o.run > 0.03 + 0.02 * R()) { o.run = 0; if (L.length < max + 30) add({ x: o.x + (R() - 0.5) * 0.01, y: o.y - o.r * 1.3, r: 0.006 + R() * 0.008, life: 1.5 + R() * 2, bead: 1 }); o.r *= 0.988; } o.life = o.t + 2; }
          }
          // ぶつかった粒は、大きいほうへまとまる
          if (kind === "rain" && !calm) for (const o of L) if (o.v > 0.02 && !o.dead) for (const p of L) if (p !== o && !p.dead && !(p.bead && p.y < o.y) && Math.hypot(p.x - o.x, p.y - o.y) < o.r + p.r * 0.6 && p.r <= o.r) { p.dead = 1; o.r = Math.min(0.068, Math.cbrt(o.r ** 3 + p.r ** 3 * 0.8)); }
          // 布でさっと拭く
          if (!calm && kind === "rain" && Q.wipe) { if (wipe < 0 && (wipeT -= dt) < 0) wipe = 0; if (wipe >= 0) { wipe += dt / 0.55; const f = wipe * (asp + 0.5) - 0.25; for (const o of L) if (o.x + (o.y - 0.5) * 0.25 < f && !o.kept) { if (R() < 0.05 && o.r < 0.02) o.kept = 1; else o.dead = 1; } if (wipe >= 1) { wipe = -1; wipeT = 12 + R() * 6; for (const o of L) o.kept = 0; } } }
          L = L.filter(o => !o.dead && o.t < o.life && o.y < 1.05 && o.y > -0.07 && o.x > -0.07 && o.x < asp + 0.07 && o.r > 0.003);
        }
        area = 0; for (const o of L) area += 3.14 * o.r * o.r * 1.1; tick -= Math.max(dt, 0.001) * 40; if (tick > 0 && dt > 0) return; tick = 1;
        const K = e.height, im = kind === "snow" ? FLAKE : DROP; x.clearRect(0, 0, e.width, K);
        for (const o of L) { const q = Math.max(0, Math.min(1, (near(o, cx, cy) - o.r - CLEAR * 0.45) / (CLEAR * 0.5))), fade = Math.min(1, (o.life - o.t) / 0.8) * q; if (fade <= 0.01) continue; const long = 1 + Math.min(0.55, o.v * 3), r = o.r * o.g * K; x.globalAlpha = fade; x.drawImage(im[o.k], o.x * K - r * o.sx, o.y * K - r * long, r * 2 * o.sx, r * 2 * long); }
        x.globalAlpha = 1; if (wipe >= 0) { const f = (wipe * (asp + 0.5) - 0.25) * K, w = 0.16 * K; x.save(); x.transform(1, 0, -0.25, 1, 0.125 * K, 0); const g = x.createLinearGradient(f - w, 0, f, 0); g.addColorStop(0, "rgba(128,128,0,0)"); g.addColorStop(0.7, "rgba(178,128,0,.42)"); g.addColorStop(1, "rgba(80,128,0,.0)"); x.fillStyle = g; x.fillRect(f - w, -K * 0.1, w, K * 1.2); x.restore(); }
        tex.needsUpdate = true;
      },
    };
    return M;
  };
})(window.GAME);
