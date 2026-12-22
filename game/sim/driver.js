// game/sim/driver.js - 自動運転（お手本の車・試験用）。先の曲がり具合から出してよい速さを決めて走る
(function (G) {
  G.autoDrive = function (c, tr, skill) {
    const v = Math.max(3, c.speed || 0), S = c.spec, k = skill || 1, L = c.loc;
    // ラインどり：カーブの内側へ寄る
    const ahead = 2.5 + v * 0.34, kA = tr.lerpAt(tr.curv, L.s + ahead * 1.1), half = tr.lerpAt(tr.half, L.s + ahead);
    const lat = Math.max(-1, Math.min(1, kA * 16)) * (half - 1.5) * 0.75, p = tr.at(L.s + ahead, lat);
    const err = G.wrapPi(c.yaw - Math.atan2(p.x - c.x, p.z - c.z));
    let vt = 99;
    for (let d = 2; d < 24; d += 2) {
      const kk = Math.abs(tr.lerpAt(tr.curv, L.s + d)); if (kk < 0.02) continue;
      const vc = Math.sqrt(S.grip * 0.98 / kk) * k; vt = Math.min(vt, Math.sqrt(vc * vc + 2 * 15 * Math.max(0, d - 3)));
    }
    const sharp = Math.abs(tr.lerpAt(tr.curv, L.s + 3)) > 0.085, st = Math.max(-1, Math.min(1, err * 2.6));
    return { vt, err, steer: st, thr: v < vt ? 1 : 0, brk: v > vt + 1.5 || (sharp && !c.drift && v > 9 && Math.abs(st) > 0.45) ? 1 : 0, boost: Math.abs(tr.lerpAt(tr.curv, L.s + 8)) < 0.03 && Math.abs(err) < 0.15 && c.battery > 35 };
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
