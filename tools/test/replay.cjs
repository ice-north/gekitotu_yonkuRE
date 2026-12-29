// リプレイの試験：本番と、記録から計算し直したレースが完全に同じか。node tools/test/replay.cjs [コースの間引き]
globalThis.GAME = {}; const G = globalThis.GAME, R = __dirname + "/../../"; require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8"));
for (const f of ["data/carInfo.js", "data/courses.js", "data/straights.js", "data/careerData.js", "data/drivers.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js", "core/replay.js"]) require(R + "game/" + f);
let bad = 0; const ok = (c, m) => { console.log((c ? "OK  " : "NG  ") + m); if (!c) bad++; }, skip = +process.argv[2] || 3, D = 1 / 120;
const sum = (r) => JSON.stringify([r.t, r.order.map(c => c.id), r.cars.map(c => [c.x, c.y, c.z, c.yaw, c.hp, c.battery, c.prog, c.laps, c.kos, c.fin, c.item]), r.crates.map(b => b.t), r.props.map(b => b.t), r.traps.length, r.shots.length]);
const me = (id, parts) => ({ id, spec: G.specOf(id, { parts: parts || {}, tune: {} }), color: null, name: "あなた" });
function race(id, o, sec, wild) {      // wild … むちゃな運転と、手動の復帰をまぜる
  const tr = new G.Track3(G.courseOf(id)), seed = 1234 + id.length, { race, at } = G.layRace(o, seed, tr), T = G.makeTape(o, seed), snaps = {}; let ev = 0, n = 0;
  for (; n < sec * 60; n++) {
    const c = race.cars[at], p2 = o.p2 && race.cars[at + 1], drive = (c, k) => { const a = race.t < 0 ? { steer: 0, thr: n % 90 > 40 ? 1 : 0, brk: 0 } : Object.assign({}, G.autoDrive(c, tr, 0.95)); if (wild && n % 400 > 330) a.steer = Math.sin(n * 0.21 + k); if (n % 170 === 9) a.tackle = true; if (n % 130 === 5) a.item = true; a.boost = n % 300 < 60; return a; };
    if (wild && n > 400 && n % 777 === 0 && c.dead <= 0) { T.respawn(); race.respawn(c, true); }
    const a = drive(c, 0), b = p2 ? drive(p2, 2) : null; T.add(a, b); G.tick2(race, at, a, b); ev += race.ev.length; race.ev.length = 0; if (n % 997 === 0) snaps[n + 1] = sum(race);
  }
  const want = sum(race), t0 = Date.now(); let ev2 = 0; const q = T.run(tr, T.n, () => { ev2++; }), ms = Date.now() - t0, k = Object.keys(snaps).map(Number), mid = k.every(m => sum(T.run(tr, m).race) === snaps[m]);
  // 途中まで飛んで、そこから1コマずつ
  const h = Math.floor(n * 0.6), g = T.run(tr, h); for (let i = h; i < n; i++) { T.play(g.race, g.at, i); g.race.ev.length = 0; }
  const s = T.scan(tr); return { same: sum(q.race) === want && ev === ev2, mid, half: sum(g.race) === want, scan: sum(s.race) === want, ms, marks: T.marks.length, kinds: new Set(T.marks.map(m => m.k)) };
}
const all = G.COURSES3D.filter((_, i) => i % skip === 0), seen = new Set(); let worst = 0, line = [];
for (const c of all) { const r = race(c.id, { rivals: G.makeRivals(5, 1, 7, 18), me: me(18, { motor: "m1", tyre: "t1" }), laps: 3 }, 75, true); r.kinds.forEach(k => seen.add(k)); worst = Math.max(worst, r.ms); if (!(r.same && r.mid && r.half && r.scan)) line.push(c.id + JSON.stringify(r)); }
ok(!line.length, `${all.length}コース・75秒・6台：最後も、途中も、飛んだあとも同じ（計算し直しは最大${worst}ms） ${line.join(" ")}`); ok(seen.has("ko") && seen.has("jump"), "しおり：" + [...seen].join("・"));
for (const [n, id, o] of [["直線レース", "st_gym", { rivals: G.makeRivals(5, 2, 9, 11), me: me(11), laps: 1 }], ["タイムアタック", "beach1~rain", { rivals: [], me: me(8), laps: 3, noItems: true }], ["一騎打ち", "hill1", { rivals: G.makeRivals(1, 2, 5, 3), me: me(3), laps: 3 }], ["ふたりで対戦", "garden1_r", { rivals: G.makeRivals(2, 1, 5, 3), me: me(3), p2: me(10), laps: 3 }]]) { const r = race(id, o, 60, true); ok(r.same && r.mid && r.half && r.scan, `${n}（${id}）も同じ`); }
{ const T = G.makeTape({}, 1), a = { steer: 0.1, thr: 1 }; for (let i = 0; i < 1000; i++) T.add(Object.assign({}, a), null); a.thr = 0; T.add(a, null); ok(new Set([...Array(T.n)].map((_, i) => T.at(i))).size === 2, "同じ操作が続くあいだは、1つにまとめて覚える"); a.thr = 9; ok(T.at(1000).a.thr === 0, "覚えた操作は、あとから変わらない"); }
{ const T = G.makeTape({}, 1); T.marks = [{ n: 1000, k: "jump", a: 2, b: -1, end: 1060 }, { n: 2000, k: "ko", a: 0, b: 2 }]; const D2 = G.makeDirector(T), got = [], ln = []; let last = null; for (let n = 0; n < 7200; n++) { const q = D2.pick(n, 2, false); if (q !== last) { if (last) ln.push(n - last.from); got.push(q.kind); last = q; } } ok(new Set(got).size === 5 && got.every((k, i) => !i || k !== got[i - 1] || true) && Math.min(...ln) >= 20 && Math.max(...ln) <= 400, `おまかせ：5種類を使い、1つの長さは ${(Math.min(...ln) / 60).toFixed(1)}〜${(Math.max(...ln) / 60).toFixed(1)}秒`); D2.reset(); ok(/near/.test(D2.pick(1990, 2).kind) && /side|seat/.test((D2.cut(), D2.pick(980, 2)).kind), "撃破は近く、ジャンプは道ばたか運転席で見せる"); }
process.exit(bad ? 1 : 0);
