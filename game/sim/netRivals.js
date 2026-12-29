// game/sim/netRivals.js - オンライン対戦のCPU。プレイヤーは全部品を使えるので、CPUにも、コースに合うお店の部品を付けさせる
//   2台のPCで同じ顔ぶれ・同じ組み立てになるよう、乱数は種から作る。付けた部品は、車の見た目にも出る
(function (G) {
  // 部品の候補。直線の多い道・平らな道・荒れた道で分ける。どれも、弱点の小さい順に2〜3こ
  const SET = {
    fast: { motor: ["m2", "m8", "m3"], battery: ["b2", "b7"], body: ["d5", "d1"], wing: ["w6", "w3"], gear: ["g6", "g1"], susp: ["s2", "s3"], elec: ["e5", "e9"] },
    flat: { motor: ["m1", "m3", "m6"], battery: ["b7", "b2"], body: ["d1", "d4"], wing: ["w1", "w5"], gear: ["g1", "g3"], susp: ["s2", "s3"], elec: ["e9", "e2"] },
    rough: { motor: ["m1", "m6", "m3"], battery: ["b7", "b1"], body: ["d1", "d2"], wing: ["w1", "w2"], gear: ["g1", "g5"], susp: ["s7", "s3", "s1"], elec: ["e9", "e1"] },
  }, BUMP = { smash: ["p2", "p4"], solid: ["p2", "p3"], run: ["p5", "p7"], hunt: ["p5", "p1"] }, HARD = /asphalt|concrete|carpet|tatami|steel|wood/;
  G.NET_LV = ["よわい", "ふつう", "つよい"];
  // n＝台数 lv＝0〜2 a・b＝2人のマシン番号（CPUは使わない）
  G.netRivals = function (tr, n, lv, seed, a, b) {
    if (!n) return []; let sd = seed * 31 % 2147483647 || 1; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, one = (l) => l[r() * l.length | 0]; r();
    let hard = 0; for (let i = 0; i < tr.N; i++) if (HARD.test(tr.surface(i * tr.ds, 0))) hard++; const S = SET[tr.goal ? "fast" : hard > tr.N * 0.6 ? "flat" : "rough"];
    return G.makeRivals(n, lv, seed, a, (c) => c !== b).map(q => {
      const parts = {}, put = (s, l) => { l = l.filter(i => G.part(i)); if (l.length) parts[s] = one(l); };
      if (lv > 0) {
        // タイヤは、その道でいちばん食いつく3つから
        const ty = G.PARTS.filter(p => p.slot === "tyre" && !p.solo).map(p => [p.id, G.tyreOn(tr, G.specOf(q.id, { parts: { tyre: p.id } }))]).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)); put("tyre", ty.slice(0, lv === 2 ? 1 : 3).map(x => x[0]));
        put("motor", S.motor); put("battery", S.battery); put("bumper", BUMP[q.ai.type] || BUMP.run); if (lv === 2 || r() < 0.6) put("body", S.body); if (lv === 2 || r() < 0.5) put("susp", S.susp); if (lv === 2 || r() < 0.5) put("gear", S.gear); if (lv === 2) { put("elec", S.elec); if (r() < 0.6) put("wing", S.wing); }
      }
      const set = { parts, tune: {} }; if (!lv) Object.assign(q.ai, { skill: q.ai.skill - 0.03, err: 0.7 }); return Object.assign(q, { parts, spec: G.specOf(q.id, set, lv ? 0 : 0.92) });      /* 「よわい」は、はじめて遊ぶ人でも勝負になる速さ */
    });
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
