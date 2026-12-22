// src/render/arena.js - バトルモードの絵：床・壁（高さのある立体）・岩・アイテム・画面の表示
(function (G) {
  const FC = G.FC, ui = G.ui, A = G.ARENA; let floor = null, faces = [], forTrack = null;
  // 床は1回だけ描いておく。ドットの目をそろえた、8ビット機ふうの少ない色
  const COL = { road: ["#c8a060", "#b88c4c", "#d8b474"], offroad: ["#6a4a24", "#583a18", "#7c5a30"], ice: ["#a8dcf0", "#8cc8e4", "#e0f8ff"] };
  function build(t) {
    forTrack = t; const T = A.T, w = A.W * T, h = A.H * T; floor = document.createElement("canvas"); floor.width = w; floor.height = h; const c = floor.getContext("2d"); let sd = 99; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const s = t.surface({ x: x + 4 + Math.sin(y * 0.09) * 5, y: y + 4 + Math.sin(x * 0.07) * 5, air: 0 }), C = COL[s], k = r(); c.fillStyle = C[0]; c.fillRect(x, y, 8, 8); if (k < 0.1) { c.fillStyle = C[1]; c.fillRect(x + (r() * 3 | 0) * 2, y + (r() * 3 | 0) * 2, 2, 2); } else if (k < 0.15) { c.fillStyle = C[2]; c.fillRect(x + (r() * 3 | 0) * 2, y + (r() * 3 | 0) * 2, 4, 2); } }
    c.fillStyle = "rgba(90,60,20,.16)"; for (let x = 0; x < w; x += T * 4) c.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += T * 4) c.fillRect(0, y, w, 2);
    for (let k = 0; k < 520; k++) { const x = (r() * w / 2 | 0) * 2, y = (r() * h / 2 | 0) * 2; if (t.surface({ x, y, air: 0 }) !== "road") continue; c.fillStyle = "#4c8c2c"; for (let q = 0; q < 5; q++) c.fillRect(x + (r() * 8 | 0) * 2, y + (r() * 4 | 0) * 2, 2, 4); c.fillStyle = "#74b43c"; c.fillRect(x + 6, y, 2, 4); }
    { const x = 32 * T, y = 24 * T; c.strokeStyle = "#f4e8c8"; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 92, 0, 7); c.stroke(); c.fillStyle = "#c83028"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 26 : 62; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
    // 壁の影（右下へ）
    c.fillStyle = "rgba(40,20,10,.3)"; for (const b of t.blocks) c.fillRect(b.x + 8, b.y + 8, b.w, b.h);
    // 壁：上の面（石だたみ）と手前の面
    const Z = 20; faces = t.blocks.map((b, bi) => { const cv = document.createElement("canvas"); cv.width = b.w; cv.height = b.h + Z; const q = cv.getContext("2d"), out = bi < 4, P = out ? ["#5878a8", "#7898c8", "#38507c", "#283c60"] : ["#a8a8b4", "#d0d0dc", "#74747f", "#50505c"]; q.fillStyle = P[0]; q.fillRect(0, 0, b.w, b.h); for (let y = 0; y < b.h; y += 20) for (let x = 0; x < b.w; x += 20) { q.fillStyle = P[1]; q.fillRect(x, y, 18, 2); q.fillRect(x, y, 2, 18); q.fillStyle = P[2]; q.fillRect(x + 18, y, 2, 20); q.fillRect(x, y + 18, 20, 2); } q.fillStyle = P[2]; q.fillRect(0, b.h, b.w, Z); q.fillStyle = P[3]; for (let x = 0; x < b.w; x += 20) q.fillRect(x + 18, b.h, 2, Z); q.fillRect(0, b.h + Z - 4, b.w, 4); q.fillStyle = "#e8e8f0"; q.fillRect(0, b.h - 2, b.w, 2); return { b, cv, Z, bot: b.y + b.h }; });
  }
  const camera = { x: 0, y: 0, ok: false };
  function draw(ctx, R) {
    const t = R.track, me = R.me, Z = A.ZOOM, w = R.view.w, h = R.view.h; if (forTrack !== t) { build(t); camera.ok = false; }
    const tx = me.x + me.vx * 14, ty = me.y + me.vy * 14; if (!camera.ok) { camera.x = tx; camera.y = ty; camera.ok = true; } camera.x += (tx - camera.x) * 0.09; camera.y += (ty - camera.y) * 0.09;
    const x0 = Math.max(0, Math.min(A.W * A.T - w, camera.x - w / 2)), y0 = Math.max(0, Math.min(A.H * A.T - h, camera.y - h / 2)); camera.x0 = x0; camera.y0 = y0;
    ctx.save(); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, G.W, G.H); ctx.imageSmoothingEnabled = false; ctx.scale(Z, Z); ctx.translate(-Math.round(x0 * Z) / Z + G.cam.x, -Math.round(y0 * Z) / Z + G.cam.y);
    ctx.drawImage(floor, x0, y0, w, h, x0, y0, w, h); G.trails.draw(ctx, 0, R.cars); const on = (x, y, m) => x > x0 - m && x < x0 + w + m && y > y0 - m && y < y0 + h + m;
    for (const c of R.cars) if (on(c.x, c.y, 50)) G.drawCarShadow(ctx, c);
    // 奥（上）のものから順に描く：壁・岩・アイテム・車
    const L = []; for (const f of faces) if (f.b.x < x0 + w && f.b.x + f.b.w > x0 && f.b.y - f.Z < y0 + h && f.bot > y0) L.push([f.bot - 12, () => ctx.drawImage(f.cv, f.b.x, f.b.y - f.Z)]);
    for (const r of t.rocks) if (!r.broken && on(r.x, r.y, 30)) L.push([r.y, () => G.drawRock(ctx, r, R.time)]);
    for (const o of R.drops) if (on(o.x, o.y, 30) && (o.t > 180 || o.t % 16 < 10)) L.push([o.y, () => { const b = Math.sin(R.time * 0.1 + o.x) * 2 - 6, I = G.ITEMS[o.kind]; ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(o.x, o.y + 7, 13, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#101018"; ctx.fillRect(o.x - 15, o.y - 15 + b, 30, 30); ctx.fillStyle = I.color; ctx.fillRect(o.x - 13, o.y - 13 + b, 26, 26); ctx.fillStyle = "#181820"; ctx.fillRect(o.x - 11, o.y - 11 + b, 22, 22); if (I.sprite) G.drawSprite(ctx, I.sprite, o.x, o.y + b, 0.62); else G.drawBombIcon(ctx, o.x, o.y + 2 + b, 1.1, false); }]);
    // 自分の正面：無敵の向きを、うすい光の弧で見せる。受け止めた瞬間は強く光る
    if (me.crashed <= 0 && R.state === "play") L.push([me.y + 0.1, () => { const g = Math.max(0, me.guardT || 0) / 14, a = 50 * Math.PI / 180; ctx.save(); ctx.translate(me.x, me.y - 7); const r = 29 + g * 4, arc = (c, w, q) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, me.angle - a - q, me.angle + a + q); ctx.stroke(); }; arc("rgba(10,24,60,.75)", 6 + g * 4, 0.05); arc(g > 0 ? "#fffbe0" : "#48dcff", 3 + g * 4, 0); ctx.restore(); }]);
    for (const c of R.cars) if (on(c.x, c.y, 50)) L.push([c.y, () => { if (c.crashed > 0 && c.crashed % 6 < 3) return; G.drawCar(ctx, c, R); if (c.boss && c.crashed <= 0) { const y = c.y - 47; ctx.fillStyle = FC.YELLOW; ctx.beginPath(); for (const [a, b] of [[-11, 4], [-11, -7], [-5, -1], [0, -9], [5, -1], [11, -7], [11, 4]]) ctx.lineTo(c.x + a, y + b); ctx.fill(); } }]);
    L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); G.fx.draw(ctx); ctx.restore(); G.hd2d.apply(ctx); hud(ctx, R, x0, y0);
  }
  const fmt = (f) => `${Math.floor(f / 3600)}:${String(Math.floor(f / 60) % 60).padStart(2, "0")}`;
  function hud(ctx, R, x0, y0) {
    const me = R.me, Z = A.ZOOM; ui.panel(ctx, 14, 12, 300, 74, { accent: G.playerColor(me) }); const k = Math.max(0, me.hp / G.RULES.maxHp); me.uiHp = me.uiHp == null || me.uiHp < k ? k : Math.max(k, me.uiHp - 0.006);
    ui.text(ctx, "たいりょく", 30, 38, "#ffffff", 14); ui.bar(ctx, 118, 25, 180, 16, k, k > 0.5 ? "#4ee08a" : k > 0.25 ? "#ffd34a" : "#ff5a5a", null, me.uiHp);
    const tk = 1 - (me.dashCd || 0) / A.DASH_CD; ui.text(ctx, "ダッシュ", 30, 68, tk >= 1 ? "#ffb347" : "#a0a8c0", 13); ui.bar(ctx, 118, 57, 180, 12, tk, tk >= 1 ? "#ffb347" : "#7a5a30");
    ui.panel(ctx, G.W / 2 - 130, 12, 260, 82, {}); ui.text(ctx, "のこり", G.W / 2 - 112, 60, "#ffffff", 18); ui.title(ctx, String(R.left), G.W / 2 + 46, 76, R.left <= 10 ? "#ff8a78" : G.UI.gold, 58, "right"); ui.text(ctx, "台", G.W / 2 + 58, 72, "#ffffff", 20);
    ui.panel(ctx, G.W - 254, 12, 240, 66, { flat: true }); ui.text(ctx, "SCORE", G.W - 238, 38, "#a0a8c0", 12); ui.text(ctx, String(R.score).padStart(6, "0"), G.W - 32, 40, "#ffffff", 18, "right"); ui.text(ctx, "TIME", G.W - 238, 64, "#a0a8c0", 12); ui.text(ctx, fmt(R.time + R.startTime), G.W - 32, 66, "#ffffff", 16, "right");
    // 小さな地図
    const mw = 192, mh = 144, mx = G.W - mw - 18, my = G.H - mh - 18, s = mw / A.W; ctx.fillStyle = "rgba(8,10,20,.72)"; ctx.fillRect(mx - 4, my - 4, mw + 8, mh + 8); ctx.fillStyle = "#8890a8"; for (const b of R.track.blocks) ctx.fillRect(mx + b.x / A.T * s, my + b.y / A.T * s, b.w / A.T * s, b.h / A.T * s); ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 1; ctx.strokeRect(mx + x0 / A.T * s, my + y0 / A.T * s, R.view.w / A.T * s, R.view.h / A.T * s);
    const dot = (c, col, q) => { ctx.fillStyle = col; ctx.fillRect(mx + c.x / A.T * s - q, my + c.y / A.T * s - q, q * 2, q * 2); }; for (const o of R.drops) dot(o, "#5cf09a", 2); const E = R.enemies(); for (const e of E) dot(e, e.boss ? "#ffd34a" : "#ff5a5a", e.boss ? 4 : 3); if (R.time % 30 < 20) dot(me, "#ffffff", 3.5);
    // 画面の外の敵は、ふちの矢印で知らせる
    for (const e of E) { const sx = (e.x - x0) * Z, sy = (e.y - y0) * Z; if (sx > 0 && sy > 0 && sx < G.W && sy < G.H) continue; const a = Math.atan2(sy - G.H / 2, sx - G.W / 2), X = Math.max(34, Math.min(G.W - 34, sx)), Y = Math.max(130, Math.min(G.H - 34, sy)); ctx.save(); ctx.translate(X, Y); ctx.rotate(a); ctx.fillStyle = "#101018"; ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(-13, -15); ctx.lineTo(-13, 15); ctx.fill(); ctx.fillStyle = e.boss ? "#ffd34a" : "#ff5a5a"; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-10, -11); ctx.lineTo(-10, 11); ctx.fill(); ctx.restore(); }
    if (R.countdown > 0) ui.shadowText(ctx, R.countdown > 40 ? "50台を ぜんぶ こわせ！" : "GO!", G.W / 2, 330, FC.YELLOW, R.countdown > 40 ? 46 : 84, "center"); if (R.countdown > 0) { ui.panel(ctx, G.W / 2 - 340, 620, 680, 92, {}); ui.text(ctx, "十字キー：むき　　Z：アクセル　　X：ブレーキ　　C：ダッシュ", G.W / 2, 658, "#ffffff", 19, "center"); ui.text(ctx, "じぶんの車は 正面だけ むてき！　よこと うしろに ちゅうい", G.W / 2, 692, G.UI.gold, 18, "center"); }
  }
  G.arenaView = { draw, reset() { forTrack = null; }, fmt };
})(window.GAME);
