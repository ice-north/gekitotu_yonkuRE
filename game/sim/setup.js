// game/sim/setup.js - マシン＋パーツ＋調整 → 走りの数値
(function (G) {
  // 26台を走らせ比べて出した微調整（tools/test/balance.cjs）
  const TRIM = { 25: 0.982, 5: 1.022, 6: 1.012, 12: 1.012, 20: 1.012, 0: 1.006, 4: 1.006 };
  G.newSetup = () => ({ parts: {}, tune: { gear: 0, susp: 0, bal: 0 } });
  // id=マシン番号  st=付けているパーツと調整（なければ素のまま）  k=全体の底上げ（相手用）
  G.specOf = function (id, st, k) {
    const S = G.carSpec(G.CARS[id]), I = G.CAR_INFO[id], mul = (o) => { for (const n in o) S[n] *= o[n]; };
    if (I.cls === "軽") mul({ acc: 1.03, weight: 0.95 }); else if (I.cls === "重") mul({ vmax: 1.012, acc: 0.97, weight: 1.07 });
    if (I.drive === 2) { mul({ acc: 0.975, vmax: 1.008, drift: 1.04, charge: 1.2 }); S.rough -= 0.04; }                    // 後輪駆動：滑らせて充電するのが得意
    if (TRIM[id]) mul({ vmax: TRIM[id], acc: TRIM[id] });
    if (st) {
      for (const s of G.SLOTS) { const p = G.part(st.parts[s.id]); if (!p) continue; mul(p.m || {}); S.rough += p.rough || 0; if (p.ty) S.tyre = p.ty; }
      const t = st.tune || {}, on = (n) => { const q = G.TUNES.find(x => x.id === n); return st.parts[q.slot] ? t[n] || 0 : 0; }, g = on("gear"), s = on("susp"), b = on("bal");
      mul({ vmax: 1 + 0.011 * g, acc: 1 - 0.03 * g, grip: (1 + 0.012 * s) * (1 - 0.012 * b), drift: 1 + 0.02 * b, charge: 1 + 0.05 * b }); S.rough -= 0.045 * s;
    }
    if (k) mul({ vmax: k, acc: k, grip: k, drift: k });
    return S;
  };
  // 画面に出す8つの性能（0〜100）
  const R = (v, a, b) => Math.max(3, Math.min(100, (v - a) / (b - a) * 100));
  G.STATS3 = ["最高速", "加速", "カーブ", "ドリフト", "悪路", "体当たり", "頑丈さ", "バッテリー"];
  G.statsOf = (S) => [R(S.vmax, 15.6, 19.4), R(S.acc, 10.4, 18.6), R(S.grip, 19, 29), R(S.drift * (0.7 + 0.3 * S.charge), 21, 33), R(S.rough, 0.45, 1.08), R(S.power * (0.5 + 0.5 * S.push) * S.weight, 0.75, 1.95), R(S.tough * S.weight, 0.85, 1.95), R(S.charge * (0.6 + 0.4 * S.bst) / S.use, 0.75, 1.75)];
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
