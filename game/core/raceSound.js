// game/core/raceSound.js - レースの音。起きたこと（race.ev）と画面の切り替えを、sound.js の音につなぐ
(function (G) {
  const S = G.sound; let grind = 0, count = 9, last = "", brk = false, beat = 0, bt = 0; const MAT = { ramune: "glass", marble: "glass", can: "can", cola: "can", helmet: "soft", cone: "soft", eraser: "soft", ball: "soft", cup: "paper", carton: "paper", pencil: "wood", block: "wood", barrier: "wood", balloon: "pop", snowman: "snow" };
  // near(c) … 自分からの近さ 0〜1。遠くの出来事ほど小さく鳴らす
  function event(e, race, me, near) {
    const k = e[0], c = race.cars[e[1]], o = race.cars[e[2]], p2 = this.p2; if (p2 && (c === p2 || o === p2) && c !== me && o !== me) me = p2; const mine = c === me || o === me, far = c ? c === me ? 1 : near(c) * 0.6 : 0.4, two = mine ? 1 : far;
    if (k === "car") { const q = e[2]; if (q === "takeoff") { if (c === me && c.speed > 6 && c.vy > 2) S.se("jump"); } else if (q === "pad") S.se("pad", far); else if (q === "drift") { if (c === me) S.se("brake"); } else if (q === "driftEnd") { if (c === me && c.driftLen > 9) S.se("charge"); } else if (q[0] === "land") { if (q[1] > 2.5) S.se("land", Math.min(1.2, q[1] / 8) * far); } else if (q[0] === "wall") { S.se("bump", Math.min(1, 0.25 + q[1] * 0.08) * far); if (c === me) grind = Math.max(grind, 0.12); } }
    else if (k === "go") S.se("go"); else if (k === "launch") { if (c === me) S.se("pad"); } else if (k === "tackle") S.se("tackle", far); else if (k === "bump") S.se("bump", Math.min(1.2, 0.3 + e[3] * 0.12) * two); else if (k === "clash") S.se("bump", 0.7 * two); else if (k === "grind" || k === "rub") { if (mine) grind = 0.16; }
    else if (k === "strike") S.se("strike", 0.7 * two); else if (k === "parry") S.se("parry", two); else if (k === "win") S.se("strike", 1.2 * two); else if (k === "ko") { S.se("boom", c === me ? 1.2 : Math.max(0.25, near(c))); if (o === me) S.se("lap"); } else if (k === "spin") S.se("spin", far); else if (k === "block") S.se("bump", far);
    else if (k === "crate") { S.se("smash", far); if (c === me && e[2]) S.se("item"); } else if (k === "use") S.se(e[2] === "noise" ? "noise" : e[2] === "cell" ? "pad" : e[2] === "tape" ? "charge" : "use", far); else if (k === "jam") { if (c === me) S.se("noise"); } else if (k === "trap") S.se("down", far); else if (k === "prop") S.se(MAT[e[2].kind] || "smash", far * 0.8); else if (k === "pop") S.se("smash", 0.3); else if (k === "respawn") { if (c === me) S.se("respawn"); }
    else if (k === "lap") { if (c === me && e[2] < race.laps) S.se("lap"); } else if (k === "finish") { if (c === me) { S.bgm(e[2] === 0 ? "win" : "goal", { once: true }); if (e[2] === 0) S.se("fanfare"); } }
  }
  // 走っている間、毎コマ
  function frame(dt, race, me, world) {
    venue(dt, race, me, world);
    if (race.t < 0) { const n = Math.ceil(-race.t); if (n !== count && n <= 3 && n > 0) S.se("beep"); count = n; } else count = 9; grind = Math.max(0, grind - dt);
    if (me.dead > 0) { S.engine(null); return; } let nr = null, nd = 14; for (const c of race.cars) if (c !== me && c.dead <= 0) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < nd) { nd = d; nr = c; } }
    S.engine({ v: me.speed, thr: me.ctl && me.ctl.thr > 0.1, boost: me.boosting, air: !me.ground, slip: me.drift ? 1 : me.ctl && me.ctl.brk > 0.3 && me.speed > 6 ? 0.5 : 0, grind: Math.min(1, grind / 0.12), surf: me.surf, near: nr && { v: nr.speed, k: 1 - nd / 14 } });
    S.rate(!race.ko && race.laps > 1 && me.laps.length === race.laps - 1 && !me.fin ? 1.1 : 1);                                    // 最後の周は曲が速くなる
  }
  // 会場の音：近い物ほど大きく。world.sounds＝[{ k: 種類, x, z, r: 届く距離 }]、world.cues＝いま起きたこと
  function venue(dt, race, me, world) {
    if (!world) return; const L = {}, near = {}; for (const q of world.sounds) { const d = q.line ? Math.max(0, q.line(me.x, me.z)) : Math.hypot(q.x - me.x, q.z - me.z), v = (q.v || 1) * Math.pow(Math.max(0, 1 - d / q.r), 1.4); if (v > (near[q.k] || 0)) near[q.k] = v; }
    for (const k of ["wave", "wind", "motor", "fan"]) L[k] = near[k] || 0; L.wind = Math.min(1, Math.max(L.wind, world.V.wind || 0)); const w = race.tr.windAt && race.tr.windAt(me.loc.s); if (w) L.wind = Math.min(1, L.wind + w[2] * 0.8); S.amb(L);
    for (const q of world.cues) S.se(q[0], q[1]); world.cues.length = 0;
    bt -= dt; if (bt <= 0) { bt += 0.21; beat = (beat + 1) % 32; if (near.taiko) { if ("x..x..x.x..x.xx."[beat % 16] === "x") S.se("taiko", near.taiko * 0.8); else if (beat % 4 === 2) S.se("rim", near.taiko * 0.6); } if (near.backup && beat % 8 < 1) S.se("backup", near.backup); if (near.tick && beat % 5 === 0) S.se("tick", near.tick); if (bt < -1) bt = 0; }
    const b = me.ctl && me.ctl.brk > 0.6 && me.speed > 8 && me.ground && !me.drift; if (b && !brk) S.se("brake", 0.8); brk = !!b;
  }
  // 画面： "" … 走っている（venue の曲）
  function screen(n, venue, fresh) {
    if (n) { S.engine(null); S.amb(null); } S.duck(n === "pause" ? 0.35 : 1); if (n === "home") S.bgm("title"); else if (n === "menu" || n === "hub" || n === "duo") S.bgm("hub"); else if (n === "" && (fresh || !S.now)) { count = 9; S.bgm(venue, { again: last !== venue || S.now !== venue }); last = venue; }
  }
  // メニューのボタン
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("button")) S.se("ok"); }); let foc = null; document.addEventListener("focusin", (e) => { if (e.target.tagName === "BUTTON" && foc && foc !== e.target && document.body.classList.contains("inmenu")) S.se("cursor"); foc = e.target; });
  G.raceSound = { event, frame, screen };
})(window.GAME);
