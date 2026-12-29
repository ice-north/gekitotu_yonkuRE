// game/core/raceSound.js - レースの音。起きたこと（race.ev）と画面の切り替えを、sound.js の音につなぐ
(function (G) {
  const S = G.sound; let grind = 0, count = 9, brk = false, wetIn = false, beat = 0, bt = 0; const MAT = { ramune: "glass", marble: "glass", can: "can", cola: "can", helmet: "soft", cone: "soft", eraser: "soft", ball: "soft", cup: "paper", carton: "paper", pencil: "wood", block: "wood", barrier: "wood", balloon: "pop", snowman: "snow" };
  // near(c) … 自分からの近さ 0〜1。遠くの出来事ほど小さく鳴らす。gap＝同じ種類の音を続けて鳴らさない間隔（秒）
  const at = {}, once = (k, gap, t) => { if (t - (at[k] == null ? -9 : at[k]) < gap && t >= at[k]) return false; at[k] = t; return true; };
  function event(e, race, me, near) {
    const k = e[0], c = race.cars[e[1]], o = race.cars[e[2]], p2 = this.p2, T = race.t, H = S.kit ? S.kit.hit : 2.2; if (p2 && (c === p2 || o === p2) && c !== me && o !== me) me = p2;
    const mine = c === me || o === me, far = c ? c === me ? 1 : near(c) * 0.45 : 0.3, two = mine ? 1 : far, src = c === me && o && o.x != null ? o : c, pan = src && src !== me && src.x != null ? (src.x - me.x) / 16 : 0, se = (n, v) => S.se(n, v == null ? 1 : v, pan);
    if (k === "car") {
      const q = e[2], my = c === me; if (q === "takeoff") { if (my && c.speed > 6 && c.vy > 2) se("jump", 0.9); } else if (q === "pad") se("pad", far); else if (q[0] === "cell") { if (my) se("charge"); } else if (q === "drift") { if (my) se("brake"); } else if (q === "driftEnd") { if (my && c.driftLen > 9 && !c.spec.dturbo) se("charge"); }
      else if (q[0] === "hop") { if (my) se("land", 0.5); } else if (q[0] === "skid") { if (my) se("brake"); } else if (q[0] === "bog") { if (my) se("wall", 0.4); } else if (q[0] === "wheelie") { if (my) se("jump", 0.6); }
      else if (q[0] === "water") { const p = Math.min(1.1, q[1] / 18) * (0.7 + 0.3 * q[2]); if (once(my ? "wat" : "wat2", my ? 0.2 : 0.5, T)) se("plash", my ? p : p * far); }
      else if (q[0] === "dturbo") se("pad", (my ? 0.5 : far * 0.4) + q[1] * 0.4 * far); else if (q === "rescue") { se("charge", my ? 1.2 : far); if (my) se("pad", 0.5); }
      else if (q[0] === "shift") { if (my) se(q[1] ? "bump" : "land", q[1] ? 0.35 : 0.2); }
      else if (q[0] === "splash") { if (my) S.se("splash", 1); else se("splash", far * 0.8); } else if (q === "refloat") { if (my) S.se("respawn"); }
      else if (q[0] === "pop") { if (my) se("land", 0.3 + 0.07 * Math.min(4, q[1])); }
      else if (q[0] === "land") { const p = Math.min(1.2, q[1] / 9) * (race.tr.mogulAt(c.loc.s) ? 0.5 : 1); if (q[1] > 4.2 && (my || p * far > 0.3) && once(my ? "land" : "land2", my ? 0.3 : 0.7, T)) se("land", p * far); }
      else if (q[0] === "wall") { if (q[1] > H + 0.6 && (my || q[1] * far > 2.5) && once(my ? "wall" : "wall2", my ? 0.4 : 0.9, T)) se("wall", Math.min(1.1, 0.25 + q[1] * 0.08) * far); if (my) grind = Math.max(grind, 0.12); }
    }
    else if (k === "go") S.se("go"); else if (k === "launch") { if (c === me) se("pad"); } else if (k === "tackle") se("tackle", far);
    // 軽い当たりは鳴らさず、せり合いは続いて鳴るこすれ音（grind）にまかせる
    else if (k === "bump") { if (mine) grind = Math.max(grind, 0.14); if (e[3] > (mine ? H : H + 1.5) && once(mine ? "bump" : "bump2", mine ? 0.45 : 1, T)) se("bump", Math.min(1.2, 0.35 + e[3] * 0.1) * two); }
    else if (k === "clash" || k === "grind" || k === "rub") { if (mine) grind = 0.16; }
    else if (k === "strike") { if (mine || once("st2", 0.6, T)) se("strike", 0.75 * two); } else if (k === "parry") se("parry", two); else if (k === "win") se("strike", 1.15 * two); else if (k === "ko") { se("boom", c === me ? 1.15 : Math.max(0.22, near(c))); if (o === me) S.se("lap"); } else if (k === "spin") se("spin", far); else if (k === "block") se("bump", far);
    else if (k === "crate") { se("smash", far * 0.9); if (c === me && e[2]) S.se("item"); } else if (k === "use") se(e[2] === "noise" ? "noise" : e[2] === "cell" ? "pad" : e[2] === "tape" ? "charge" : "use", far); else if (k === "jam") { if (c === me) S.se("noise"); } else if (k === "trap") se("down", far); else if (k === "prop") se(MAT[e[2].kind] || "smash", far * 0.8); else if (k === "pop") S.se("smash", 0.3); else if (k === "respawn") { if (c === me) S.se("respawn"); }
    else if (k === "lap") { if (c === me && e[2] < race.laps) S.se("lap"); } else if (k === "finish") { if (c === me) S.bgm(e[2] === 0 ? "win" : "goal", { once: true }); }
  }
  // 走っている間、毎コマ
  function frame(dt, race, me, world) {
    if (want && race.t >= 0.7) { play(want); want = ""; }      // 「GO!」の音が消えてから曲を始める
    venue(dt, race, me, world);
    if (race.t < 0) { const n = Math.ceil(-race.t); if (n !== count && n <= 3 && n > 0) S.se("beep"); count = n; } else count = 9; grind = Math.max(0, grind - dt);
    if (me.dead > 0) { S.engine(null); return; } let nr = null, nd = 14; for (const c of race.cars) if (c !== me && c.dead <= 0) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < nd) { nd = d; nr = c; } }
    S.engine({ v: me.speed, thr: me.ctl && me.ctl.thr > 0.1, boost: me.boosting, air: !me.ground, slip: me.drift ? 1 : me.ctl && me.ctl.brk > 0.3 && me.speed > 6 ? 0.5 : 0, grind: Math.min(1, grind / 0.12), surf: me.surf, motor: me.parts && me.parts.motor || "", tyre: me.parts && me.parts.tyre || "", wet: !!race.tr.wet, aq: me.aq || 0, ratio: (me.spec.two ? me.gearN ? 0.82 : 1.3 : 1) * (1 + 0.16 * (me.wind || 0)), near: nr && { v: nr.speed, k: 1 - nd / 14 } });
    S.rate(race.laps > 1 && me.laps.length === race.laps - 1 && !me.fin ? 1.1 : 1);                                    // 最後の周は曲が速くなる
  }
  // 会場の音：近い物ほど大きく。world.sounds＝[{ k: 種類, x, z, r: 届く距離 }]、world.cues＝いま起きたこと
  function venue(dt, race, me, world) {
    if (!world) return; const L = {}, near = {}; for (const q of world.sounds) { const d = q.line ? Math.max(0, q.line(me.x, me.z)) : Math.hypot(q.x - me.x, q.z - me.z), v = (q.v || 1) * Math.pow(Math.max(0, 1 - d / q.r), 1.4); if (v > (near[q.k] || 0)) near[q.k] = v; }
    if (race.tr.river) { const v = Math.max(0, 1 - race.tr.riverD(me.x, me.z) / 34); near.wave = Math.max(near.wave || 0, v * 0.8); } for (const k of ["wave", "wind", "motor", "fan"]) L[k] = near[k] || 0; L.wind = Math.min(1, Math.max(L.wind, world.V.wind || 0)); const w = race.tr.windAt && race.tr.windAt(me.loc.s); if (w) L.wind = Math.min(1, L.wind + w[2] * 0.8); L.rain = world.V.rain || 0; { const p = me.surf === "puddle" && me.ground; if (p && !wetIn && me.speed > 5) S.se("splash", Math.min(1, 0.3 + me.speed / 22)); wetIn = p; } S.amb(L);
    for (const q of world.cues) S.se(q[0], q[1]); world.cues.length = 0;
    bt -= dt; if (bt <= 0) { bt += 0.21; beat = (beat + 1) % 32; if (near.taiko) { if ("x..x..x.x..x.xx."[beat % 16] === "x") S.se("taiko", near.taiko * 0.8); else if (beat % 4 === 2) S.se("rim", near.taiko * 0.6); } if (near.backup && beat % 8 < 1) S.se("backup", near.backup); if (near.tick && beat % 5 === 0) S.se("tick", near.tick); if (bt < -1) bt = 0; }
    const b = me.ctl && me.ctl.brk > 0.6 && me.speed > 8 && me.ground && !me.drift; if (b && !brk) S.se("brake", 0.8); brk = !!b;
  }
  // モーターの試し聞き（ガレージとショップ。o＝走る路面とタイヤ）：空ぶかし → 全開 → ブースト → もどす。id ""＝標準、null＝止める
  let rv = 0; function rev(id, o) {
    if (rv) { clearInterval(rv); rv = 0; S.engine(null); S.duck(1); } if (id == null) return; const t0 = performance.now(); S.duck(0.25);
    const step = () => { const t = (performance.now() - t0) / 1000; if (t > 3.1) return rev(null); const on = t < 0.28 || t > 0.6 && t < 2.6, v = t < 0.28 ? t * 22 : t < 0.6 ? 6 - (t - 0.28) * 16 : t < 1.7 ? 1 + (t - 0.6) * 20 : t < 2.6 ? 23 + (t - 1.7) * 4 : 26 - (t - 2.6) * 44; S.engine({ v: Math.max(0, v), thr: on, boost: t > 1.7 && t < 2.6, air: false, slip: o && o.drift && t > 1.15 && t < 1.75 ? 1 : 0, grind: 0, surf: o && o.surf || "dirt", wet: !!(o && o.wet), tyre: o && o.tyre || "", motor: id, near: null }); };
    step(); rv = setInterval(step, 16);
  }
  // レースの曲：自分の曲が選んであれば、そこからランダムに。終わったら、また別の曲へ。なければ会場の曲
  function play(venue) { const n = G.raceMusic && G.raceMusic.next(); if (n) S.bgm(n, { again: true, once: true, alt: venue, then: () => play(venue) }); else S.bgm(venue, { again: true }); }
  // 画面： "" … 走っている（venue の曲）
  let want = "", ran = null;      // want＝合図が終わったら始める曲
  function screen(n, venue, race) {
    rev(null);
    if (n) { S.engine(null); S.amb(null); } S.duck(n === "pause" ? 0.35 : 1); if (n && n !== "pause") want = "";
    if (n === "home") S.bgm("title"); else if (n === "menu" || n === "first" || n === "hub" || n === "duo") S.bgm("hub"); else if (n === "town") S.bgm("town"); else if (n === "res") S.bgm("result");
    else if (n === "") { if (race !== ran) { ran = race; count = 9; S.bgm(null); S.prep(venue); want = venue; } else if (!S.now && !want) play(venue); }
  }
  // メニューのボタン
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("button")) S.se("ok"); }); let foc = null; document.addEventListener("focusin", (e) => { if (e.target.tagName === "BUTTON" && foc && foc !== e.target && document.body.classList.contains("inmenu")) S.se("cursor"); foc = e.target; });
  const KEY = "gekitotu.raceSound"; let style = "rc"; try { const q = localStorage.getItem(KEY); if (G.RACE_SOUND.includes(q)) style = q; } catch (e) { /* 既定 */ }
  function setStyle(n, keep) { style = n; S.useKit(G.makeRaceKit(n)); if (!keep) try { localStorage.setItem(KEY, n); } catch (e) { /* 覚えられなくても鳴る */ } } setStyle(style, true);
  setTimeout(() => { S.find("town"); S.find("hub"); S.find("result"); }, 1500);      // 町の曲は、町へ行く前に用意しておく（行ってから探すと、しばらく無音になる）
  G.raceSound = { event, frame, screen, rev, get revving() { return !!rv; }, setStyle, get style() { return style; } };
})(window.GAME);
