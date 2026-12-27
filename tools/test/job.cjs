// 町の仕事の試験：全コースで、人の代わり3人が3種類の仕事をする。node tools/test/job.cjs [腕前]（省略すると3人を並列で）
const cp = require("child_process"), R = __dirname + "/../../"; globalThis.GAME = {}; const G = globalThis.GAME, who = process.argv[2]; if (!who) { for (const k of ["初心者", "ふつう", "上手い"]) cp.execFile("node", [__filename, k], (e, o) => { process.stdout.write(o); if (e) process.exitCode = 1; }); return; }
require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8")); for (const f of ["data/carInfo.js", "data/courses.js", "data/careerData.js", "data/drivers.js", "data/townData.js", "data/townEvents.js", "data/townPlay.js", "data/townSwap.js", "data/portData.js", "data/natData.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js", "sim/job.js", "core/career.js"]) require(R + "game/" + f);
const pilot = require("./pilot.cjs"), ids = G.COURSES3D.flatMap((c, i) => [c.id, i % 2 ? c.id + "_r" : c.id + (G.INDOOR[c.venue] ? "" : c.venue === "snow" ? "~snow" : "~rain")]).filter((x, i, a) => a.indexOf(x) === i); let bad = 0; const ng = (m) => { bad++; console.log("NG " + who, m); }, S = {};
for (const id of ids) {
  const tr = new G.Track3(G.courseOf(id)); G.racingLine(tr);
  for (const kind of ["carry", "pick", "sweep"]) {
    const w = G.makeJob(kind, tr, 77), r = new G.Race3({ track: tr, laps: 1, seed: 5, noItems: true, cars: [{ id: 18, spec: G.specOf(18, { parts: process.argv[3] ? { susp: process.argv[3] } : {}, tune: {} }), name: "x" }] }), m = r.cars[0], dr = pilot.make(G, who, 9); if (kind !== "carry" && w.items.length !== w.n) ng(id + kind + " 数 " + w.items.length); for (const q of w.items) if (Math.abs(q.lat) > tr.lerpAt(tr.half, q.s) - 0.9 || !isFinite(q.y)) ng(id + kind + " 道の外");
    for (let t = 0; t < 120 * 150 && !m.fin; t++) {
      const o = dr(m, tr, r, 0); if (kind === "carry") { o.tackle = false; o.boost = false; const lim = { "初心者": 13.5, "ふつう": 12, "上手い": 11 }[who]; if (m.speed > lim && tr.shapes.some(f => [0, 4, 8, 12].some(d => tr.into(f, (m.loc.s + d) % tr.len) >= 0))) { o.thr = 0; if (m.speed > lim + 2) o.brk = 0.5; } }
      else { const nx = w.items.filter(q => q.on).map(q => [((q.s - m.loc.s) % tr.len + tr.len) % tr.len, q]).filter(q => q[0] > 1 && q[0] < 16).sort((a, b) => a[0] - b[0])[0]; if (nx && m.ground && Math.abs(m.loc.lat) < m.loc.half) { const e = G.wrapPi(Math.atan2(nx[1].x - m.x, nx[1].z - m.z) - m.yaw), sk = pilot.TYPE[who].sk; o.steer = Math.max(-1, Math.min(1, -e * 3 * sk + (who === "上手い" ? 0 : Math.sin(r.t * 2.1) * (who === "ふつう" ? 0.12 : 0.25)))); o.boost = false; if (Math.abs(e) > 0.5) o.thr = 0.4; } }
      r.step({ 0: o }, 1 / 120); const g0 = w.got; w.step(1 / 120, m, r.ev); if (w.got !== g0 && !w.ev.length) ng("知らせなしに数が変わる"); r.ev.length = 0;
    }
    if (!m.fin) ng(id + " " + kind + " 終わらない"); else if (m.fin > 75) ng(id + " " + kind + " 長すぎる " + m.fin.toFixed(0)); (S[kind] = S[kind] || []).push([w.rate(), w.grade(), m.fin, m.fin <= w.quick, id]);
  }
}
for (const k in S) { const l = S[k], g = [0, 1, 2].map(n => l.filter(x => x[1] === n).length); console.log(`${who} ${G.TOWN_JOB[k].jp}：もう少し/ふつう/上出来 ${g.join("/")}　平均${(l.reduce((s, x) => s + x[0], 0) / l.length * 100).toFixed(0)}%　${Math.min(...l.map(x => x[2])).toFixed(0)}〜${Math.max(...l.map(x => x[2])).toFixed(0)}秒（平均${(l.reduce((s, x) => s + x[2], 0) / l.length).toFixed(0)}）　速い${l.filter(x => x[3]).length}/${l.length}　低い：${l.sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[4] + (x[0] * 100).toFixed(0)).join(" ")}`); }
console.log(who, bad ? "NG " + bad : "OK"); process.exitCode = bad ? 1 : 0;
