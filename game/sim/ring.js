// game/sim/ring.js - はじき出し：せまくなっていく輪の中で、相手を外へ押し出す小さな勝負。最長15秒
(function (G) {
  const TIME = 15, RAD = 0.46, K = { f0: 1, f1: 0.2, d: 1.7, g0: 0.3, g1: 0.4, k: 0.3, b: 1.35, e: 1.55 };
  // o = { r: 輪の半径, wa, wb: 重さ（1が標準）, skill: 相手の腕 0〜1, rnd }。a＝あなた b＝相手
  G.makeRing = function (o) {
    const rnd = o.rnd || Math.random, car = (x, w) => ({ x, z: 0, vx: 0, vz: 0, yaw: x < 0 ? Math.PI / 2 : -Math.PI / 2, cd: 0.3, dash: 0, w: Math.max(0.88, Math.min(1.14, 1 + ((w || 1) - 1) * 0.6)) }), R0 = o.r, a = car(-R0 * 0.55, o.wa), b = car(R0 * 0.55, o.wb), S = { a, b, t: 0, r: R0, win: "", hit: 0, step }; let think = 0.35, F = K.f0 + o.skill * K.f1, aim = [-1, 0], go = false;
    function move(c, e, ux, uz, hit, dt) {
      const n = Math.hypot(ux, uz), k = n > 1 ? 1 / n : 1; ux *= k; uz *= k; c.cd -= dt; c.dash -= dt;
      if (hit && c.cd <= 0) {      // 体当たり。だいたい相手の方を向いていれば、相手へまっすぐ飛ぶ
        let dx = n > 0.2 ? ux / (n * k) : Math.sin(c.yaw), dz = n > 0.2 ? uz / (n * k) : Math.cos(c.yaw); const ex = e.x - c.x, ez = e.z - c.z, d = Math.hypot(ex, ez) || 1; if ((dx * ex + dz * ez) / d > 0.35) { dx = ex / d; dz = ez / d; } c.vx = c.vx * 0.3 + dx * 4.6; c.vz = c.vz * 0.3 + dz * 4.6; c.cd = 1.3; c.dash = 0.3;
      }
      const acc = 9 / Math.sqrt(c.w), drag = c.dash > 0 ? 1.5 : 4.2; c.vx += (ux * acc - c.vx * drag) * dt; c.vz += (uz * acc - c.vz * drag) * dt; c.x += c.vx * dt; c.z += c.vz * dt; if (Math.hypot(c.vx, c.vz) > 0.5) c.yaw = Math.atan2(c.vx, c.vz);
    }
    function ai(dt) {
      if ((think -= dt) <= 0) { think = 0.3 - o.skill * 0.2 + rnd() * 0.1; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1, me = Math.hypot(b.x, b.z), out = me / S.r, wob = (1 - o.skill) * (rnd() - 0.5) * 1.6; let ux = dx / d, uz = dz / d; if (out > 0.62 && d > 1.3) { ux = ux * 0.35 - b.x / me; uz = uz * 0.35 - b.z / me; } if (a.dash > 0 && d < 2 && rnd() < o.skill * 0.8) { const q = (b.x * -dz + b.z * dx) > 0 ? -1 : 1; ux = -dz / d * q; uz = dx / d * q; } const c = Math.cos(wob), s = Math.sin(wob); aim = [ux * c - uz * s, ux * s + uz * c]; go = d < K.d && out < 0.9 && rnd() < K.g0 + o.skill * K.g1; }
      const g = go; go = false; return g;
    }
    function step(ux, uz, hit, dt) {
      if (S.win) return S; S.t += dt; S.hit = 0; S.r = R0 * (1 - 0.66 * Math.min(1, S.t / TIME)); const g = ai(dt); move(a, b, ux, uz, hit, dt); move(b, a, aim[0] * F, aim[1] * F, g, dt);
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d < RAD * 2) {
        const nx = dx / d, nz = dz / d, gap = RAD * 2 - d, m = a.w + b.w; a.x -= nx * gap * b.w / m; a.z -= nz * gap * b.w / m; b.x += nx * gap * a.w / m; b.z += nz * gap * a.w / m; const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (v > 0) { const p = v * K.e / (1 / a.w + 1 / b.w), ka = a.dash > 0 && b.dash <= 0 ? K.k : 1, kb = b.dash > 0 && a.dash <= 0 ? K.k : 1; a.vx -= nx * p / a.w * ka * (kb < 1 ? K.b : 1); a.vz -= nz * p / a.w * ka * (kb < 1 ? K.b : 1); b.vx += nx * p / b.w * kb * (ka < 1 ? K.b : 1); b.vz += nz * p / b.w * kb * (ka < 1 ? K.b : 1); S.hit = v; }
      }
      const oa = Math.hypot(a.x, a.z) - S.r, ob = Math.hypot(b.x, b.z) - S.r; if (oa > 0 || ob > 0 || S.t >= TIME) S.win = oa > ob ? "b" : "a"; return S;
    }
    return S;
  };
  G.makeRing.TIME = TIME; G.makeRing.K = K;
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
