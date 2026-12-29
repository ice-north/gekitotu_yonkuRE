// 直線レースの試験：node tools/test/drag.cjs [レース数]（描画なし）
globalThis.GAME = {}; const G = globalThis.GAME, R = __dirname + "/../../"; require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8"));
for (const f of ["data/courses.js", "data/straights.js", "data/careerData.js", "data/drivers.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js"]) require(R + "game/" + f);
let bad = 0; const ok = (c, m) => { console.log((c ? "OK " : "NG ") + m); if (!c) bad++; }, n = +process.argv[2] || 20, dt = 1 / 120, CAR = Array.from({ length: 26 }, () => [0, 0]);
const run = (id, cars, sd, o, each) => { const r = new G.Race3(Object.assign({ track: new G.Track3(G.courseOf(id)), seed: sd, cars }, o)); let t = 0; for (; t < 120 * 90 && !r.over; t++) { r.step({}, dt); if (each) each(r); r.ev.length = 0; } return r; };
const V = Object.keys(G.VENUE_TIME).filter(v => v !== "grand"); ok(V.every(v => G.courseOf("st_" + v).venue === v), "会場ごとに1本ずつ（" + V.length + "本）");
ok(G.courseOf("st_beach_r~rain").drag && G.courseOf("st_beach~rain").features.some(f => f.rain), "逆走の指定は無視し、雨では水たまりができる");
for (const d of G.STRAIGHTS) {
  const S = { t: [], gap: [], lead: 0, pad: 0, cell: 0, ko: 0, stuck: 0, fin: 0, close: 0, bst: 0, all: 0, stop: 0, top: 0, wall: 0 };
  for (let sd = 1; sd <= n; sd++) {
    let lead = null, order = ""; const r = run(d.id, G.makeRivals(6, 1, sd * 13 + d.drag), sd, {}, (r) => { for (const e of r.ev) { if (e[0] === "ko") S.ko++; if (e[0] === "respawn") S.stuck++; if (e[0] === "car") { if (e[2] === "pad") S.pad++; if (e[2][0] === "cell") S.cell++; if (e[2][0] === "wall") S.wall++; } } if (r.t > 1.5 && !r.done && r.order[0] !== lead) { if (lead) S.lead++; lead = r.order[0]; } if (r.t > 0 && !r.done) for (const c of r.cars) { S.all++; if (c.boosting) S.bst++; } });
    const q = r.results(); S.fin += q.filter(x => x.time).length; S.t.push(q[0].time); S.gap.push(q[1].time - q[0].time); if (q[2].time - q[0].time < 1.2) S.close++; S.top = Math.max(S.top, q[0].top); q.forEach(x => { CAR[x.model][0] += x.rank + 1; CAR[x.model][1]++; }); for (const c of r.cars) if (c.prog > r.tr.len - 30) S.stop++;
  }
  const a = (l) => l.reduce((s, v) => s + v, 0) / l.length, t = a(S.t); console.log(`${d.id.padEnd(12)} ${d.drag}m 優勝${t.toFixed(1)}秒 2位との差${a(S.gap).toFixed(2)}秒 先頭交代${(S.lead / n).toFixed(1)} 加速${(S.pad / n / 6).toFixed(1)}回 充電${(S.cell / n / 6).toFixed(1)}回 ブースト中${(S.bst / S.all * 100).toFixed(0)}% 最高${(S.top * 3.4).toFixed(0)} 撃破${(S.ko / n).toFixed(1)} 柵${(S.wall / n).toFixed(1)}`);
  if (S.fin !== n * 6 || S.stop || t < 17 || t > 32 || S.lead / n < 1.5 || S.close / n < 0.5) ok(false, `${d.id} 完走${S.fin}/${n * 6} 行きすぎ${S.stop} 3位まで1.2秒以内${S.close}/${n}`);
}
const av = CAR.map(([s, k]) => s / k); ok(Math.min(...av) > 2.2 && Math.max(...av) < 4.8, `車の平均順位 ${Math.min(...av).toFixed(2)}〜${Math.max(...av).toFixed(2)}（だれでも勝てる）`);
// パネルを使う人と使わない人：同じ車・同じ腕で、横に動かずブーストも使わない車は、負ける
{ let w = 0, m = 0; for (let sd = 1; sd <= 30; sd++) { const id = sd % 26, sp = G.specOf(id), T = new G.Track3(G.courseOf(G.STRAIGHTS[sd % 14].id)), r = new G.Race3({ track: T, seed: sd, cars: [{ id, spec: sp, name: "a", ai: { type: "run", skill: 0.95, mood: 0.2 } }, { id, spec: sp, name: "b" }] }); for (let t = 0; t < 120 * 60 && !r.over; t++) { const b = r.cars[1]; r.step({ 1: Object.assign(G.autoDrive(b, T, 1, b.loc.lat), { boost: false }) }, dt); r.ev.length = 0; } const [a, b] = r.cars; if (a.fin < b.fin) w++; m += b.fin - a.fin; } ok(w >= 27, `パネルとブーストを使う車が、使わない車に勝つ ${w}/30（平均 ${(m / 30).toFixed(1)}秒の差）`); }
console.log(bad ? `NG ${bad}件` : "すべて合格"); process.exit(bad ? 1 : 0);
