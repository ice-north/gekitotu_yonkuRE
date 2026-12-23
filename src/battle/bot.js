// src/battle/bot.js - 自動プレイ（タイトルの後ろで流す見本と、難しさの試験に使う）。skill 0〜1：反応の速さと正確さ
(function (G) {
  const PI = Math.PI, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  G.battleBot = function (A, skill) {
    const t = A.track, wait = Math.round(26 - skill * 21), T = G.ARENA.T, W = G.ARENA.W, H = G.ARENA.H; let next = 0, pad = { x: 0, y: 0 }, tg = null, way = null, wayAt = -99;
    // 見えない敵へは、敵からの道のりをたどって近づく
    const path = (e) => { if (A.time - wayAt > 30 || !way) { way = G.arenaFlow(t, e.x, e.y, way || new Int16Array(W * H)); wayAt = A.time; } };
    A.auto = (m) => {
      m.pad = Object.assign({}, pad, { dash: false }); if (A.time < next) return; next = A.time + wait * (0.7 + Math.random() * 0.6);
      let e = null, bd = 1e9; for (const c of A.enemies()) { const d = Math.hypot(c.x - m.x, c.y - m.y) + (G.arenaSees(t, m, c) ? 0 : 700); if (d < bd) { bd = d; e = c; } } tg = e;
      if (bd > 130) for (const o of A.drops) { const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < (m.hp < 60 ? 520 : 190) && d < bd && G.arenaSees(t, m, o)) { bd = d; tg = o; } } if (m.hp < 55 && bd > 90) { let pd = m.hp < 38 ? 900 : 420; for (const o of A.pits) if (o.wait <= 0) { const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < pd) { pd = d; tg = o; bd = Math.max(d, 131); } } }      // 弱ったら修理場へ
      if (!tg) { pad = { x: 0, y: 0, gas: false, brake: false }; return; }
      const lava = t.lavaAt(m.x, m.y), free = (a, n) => { for (const l of [22, 44, 70].slice(0, n || 3)) { const x = m.x + Math.cos(a) * l, y = m.y + Math.sin(a) * l; if (t.isSolid(x, y) || (!lava && t.lavaAt(x, y))) return false; for (const r of t.rocks) if (!r.broken && !r.hay && (r.x - x) ** 2 + (r.y - y) ** 2 < 600) return false; } return true; };
      let w = Math.atan2(tg.y + (tg.vy || 0) * 9 - m.y, tg.x + (tg.vx || 0) * 9 - m.x); let clear = bd < 60; if (!clear) { clear = true; const n = Math.ceil(Math.hypot(tg.x - m.x, tg.y - m.y) / 16); for (let i = 1; i < n && clear; i++) { const x = m.x + (tg.x - m.x) * i / n, y = m.y + (tg.y - m.y) * i / n; if (t.isSolid(x, y) || t.lavaAt(x, y)) clear = false; } }
      if (!clear) { path(tg); let i = Math.floor(m.x / T), j = Math.floor(m.y / T); for (let k = 0; k < 2; k++) { let b = [i, j], v = way[j * W + i]; for (const [a, c] of D8) { const x = i + a, y = j + c; if (x < 0 || y < 0 || x >= W || y >= H || way[y * W + x] >= v || (a && c && (way[j * W + x] > 9000 || way[y * W + i] > 9000))) continue; v = way[y * W + x]; b = [x, y]; } [i, j] = b; } w = Math.atan2((j + 0.5) * T - m.y, (i + 0.5) * T - m.x); }
      let b = -1, bs = -9; for (let i = 0; i < 8; i++) { const s = Math.cos(wrap(i * PI / 4 - w)) - (bd > 60 && !free(i * PI / 4, clear ? 3 : 1) ? 1.3 : 0) + Math.random() * 0.25 * (1 - skill); if (s > bs) { bs = s; b = i; } }
      if (Math.abs(m.speed) < 0.4 && A.time > 200 && Math.random() < 0.25) b = Math.random() * 8 | 0; pad = { x: D8[b][0], y: D8[b][1], gas: bd > 120, brake: false }; if (bd < 125 && tg === e && Math.cos(wrap(w - m.angle)) < 0.4) pad.brake = true;      // 近い敵が正面にいなければ、止まって向き直る
      if (bd < 110 && tg === e && Math.random() < skill * 0.5) m.pad.dash = true;
    };
  };
})(window.GAME);
