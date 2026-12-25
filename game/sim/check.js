// game/sim/check.js - コースの自動チェック（コース試験で使う）
(function (G) {
  // 形の問題を { lv: "bad"（直さないと走れない）/"warn", msg, i（場所の番号） } の列で返す
  G.checkCourse = function (def) {
    const out = [], add = (lv, msg, i) => { if (out.filter(o => o.msg === msg).length < 3) out.push({ lv, msg, i }); };
    if (!def.pts || def.pts.length < 4) { add("bad", "点を4つ以上置いてください", 0); return { issues: out, tr: null }; }
    const tr = new G.Track3(def), N = tr.N;
    if (tr.len < 150) add("bad", "短すぎます（1周150以上にしてください）", 0); if (tr.len > 1400) add("bad", "長すぎます（1周1400まで）", 0);
    for (let i = 0; i < N; i++) {
      const r = 1 / Math.max(1e-6, Math.abs(tr.curv[i])); if (r < tr.half[i] + 0.8) add("bad", "カーブがきつすぎて内側がつぶれます", i); else if (r < 6.3) add("warn", "とてもきついカーブです", i);
      const sl = Math.abs(tr.y[tr.I(i + 2)] - tr.y[tr.I(i - 2)]) / (4 * tr.ds); if (sl > 0.5) add("bad", "坂が急すぎます", i); else if (sl > 0.36) add("warn", "かなり急な坂です", i);
      if (i % 2) continue; const need = tr.half[i] + tr.runoff;
      for (let j = i + 24; j < N; j += 2) {
        if (N - j + i < 24) break; const d = Math.hypot(tr.x[i] - tr.x[j], tr.z[i] - tr.z[j]); if (d > need + tr.half[j] + tr.runoff + 0.6) continue;
        const arc = Math.min(j - i, N - j + i) * tr.ds; if (arc < d * 1.5) continue;
        const dy = Math.abs(tr.y[i] - tr.y[j]); if (dy < 3) add("bad", dy < 0.8 ? "道が重なっています（離すか、高さを3以上変えてください）" : "交差する道の高さの差が足りません（3以上必要）", i);
      }
    }
    for (const f of tr.shapes) if (f.type !== "bumps" && f.type !== "mogul") { const p = tr.I(Math.round((f.s0 + f.len) / tr.ds)); let c = 0; for (let k = 0; k < 14; k++) c = Math.max(c, Math.abs(tr.curv[tr.I(p + k)])); if (c > 0.075) add("warn", "ジャンプの着地がカーブです", p); const h = f.h / f.up; if (h > 0.62) add("bad", "ジャンプ台が急すぎます", tr.I(Math.round(f.s0 / tr.ds))); }
    for (const f of tr.isles) { const p = tr.I(Math.round((f.s0 + f.len / 2) / tr.ds)), a = f.c - f.w + tr.half[p], b = tr.half[p] - f.c - f.w; if (Math.min(a, b) < 1.6) add("bad", "分岐の道が狭すぎます（幅を広げるか島を細く）", p); }
    { let c = 0; for (let k = -14; k < 8; k++) c = Math.max(c, Math.abs(tr.curv[tr.I(k)])); if (c > 0.06) add("warn", "スタート地点がカーブです", 0); if (tr.over[0] || tr.half[0] < 3.4) add("warn", "スタート地点の道幅は7以上がおすすめです", 0); }
    return { issues: out, tr, bad: out.some(o => o.lv === "bad") };
  };
  // CPU1台で走らせて、完走できるかと1周の秒数を調べる
  G.testLap = function (tr, spec) {
    const c = G.newCar(spec), dt = 1 / 120; G.placeCar(c, tr, 2, 0); c.prog = 2; const lim = tr.len / 5; let t = 0, slow = 0, t1 = 0;
    while (t < lim) { G.stepCar3(c, G.autoDrive(c, tr, 0.95), tr, dt); c.ev.length = 0; t += dt; if (!isFinite(c.x + c.y)) return { ok: false, s: 0 }; slow = c.speed < 0.8 ? slow + dt : 0; if (slow > 3) return { ok: false, s: c.loc.s }; if (!t1 && c.prog > tr.len) t1 = t; if (c.prog > tr.len * 2) return { ok: true, lap: t - t1 }; }
    return { ok: false, s: c.loc.s };
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
