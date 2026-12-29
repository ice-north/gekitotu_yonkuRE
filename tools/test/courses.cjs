// 全コースの試験：node tools/test/courses.cjs [レース数] [コースid …]（描画なし。省略すると全コースを並列で）
const cp = require("child_process"), R = __dirname + "/../../"; globalThis.GAME = {}; const G = globalThis.GAME;
require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8")); for (const f of ["data/courses.js", "data/straights.js", "data/careerData.js", "data/drivers.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js", "sim/check.js"]) require(R + "game/" + f);
const n = +process.argv[2] || 10, ids = process.argv.slice(3);
if (!ids.length) { const all = G.COURSES3D.flatMap(c => [c.id, c.id + "_r"]); let bad = 0, run = 0; const next = () => { const id = all.shift(); if (!id) { if (!run) process.exit(bad ? 1 : 0); return; } run++; cp.execFile("node", [__filename, n, id], (e, o) => { process.stdout.write(o); if (e) bad++; run--; next(); }); }; for (let i = 0; i < 4; i++) next(); return; }
const dt = 1 / 120, mid = G.carSpec({ speed: 7, accel: 6, brake: 5, offroad: 6, attack: 6, durability: 6, handling: 6 }); let bad = 0;
for (const id of ids) {
  const def = G.courseOf(id), q = G.checkCourse(def), tr = q.tr, L = G.testLap(tr, mid), out = [`■ ${def.name}（${id}） 長さ${tr.len.toFixed(0)} 橋${tr.cross.length ? "あり" : "なし"} 1周 ${L.ok ? L.lap.toFixed(1) + "秒" : "完走できず s=" + L.s.toFixed(0)}`], ng = (c, m) => { if (!c) { bad++; out.push("  NG " + m); } };
  for (const i of q.issues) out.push(`  ${i.lv === "bad" ? "NG" : "注意"} ${i.msg}（点${tr.cp[i.i].toFixed(1)}付近）`); if (q.bad) bad++;
  ng(L.ok && L.lap >= (def.fast ? 28 : def.rev ? 33.5 : 34.5) && L.lap <= (def.wx ? 56 : 50), "1周35〜50秒");
  const S = { fin: 0, ko: 0, cl: 0, stuck: 0, t: 0, lead: 0, wall: 0, r: [0, 0], cross: 0, at: {} };
  for (let sd = 1; sd <= n; sd++) {
    const r = new G.Race3({ track: tr, laps: 3, seed: sd, cars: G.makeRivals(6, 1, sd) }); let lead = -1; const seen = {};
    for (let k = 0; k < 120 * 260 && !r.over; k++) {
      r.step({}, dt);
      for (const e of r.ev) { if (e[0] === "ko") S.ko++; if (e[0] === "respawn") { S.stuck++; const p = Math.floor(tr.cp[r.cars[e[1]].loc.i]); S.at[p] = (S.at[p] || 0) + 1; } if (e[0] === "part" && e[4] > 0.6) S.cl++; if (e[0] === "bump") { const a = r.cars[e[1]], b = r.cars[e[2]]; if (Math.abs(a.y - b.y) > 1.5) S.cross++; } if (e[0] === "car" && e[2][0] === "wall" && e[2][1] > 5) S.wall++; } r.ev.length = 0;
      if (tr.isles.length && k % 10 === 0) for (const c of r.cars) { const u = tr.isleAt(c.loc.s), key = c.id + "_" + Math.floor(c.prog / tr.len); if (u && u.d > u.f.len / 2 && !seen[key]) { seen[key] = 1; S.r[Math.sign(c.loc.lat - u.c) === u.f.short ? 1 : 0]++; } }
      if (r.t > 5 && r.order[0].id !== lead) { lead = r.order[0].id; S.lead++; }
    }
    S.fin += r.cars.filter(c => c.fin).length; S.t += r.results()[0].time / n;
  }
  out.push(`  ${n}レース：完走 ${S.fin}/${n * 6} 優勝 ${S.t.toFixed(0)}秒 せり合い ${(S.cl / n).toFixed(0)} 撃破 ${(S.ko / n).toFixed(1)} 先頭交代 ${(S.lead / n).toFixed(1)} 柵に激突 ${(S.wall / n).toFixed(0)} 立ち往生 ${((S.stuck - S.ko) / n).toFixed(2)}${tr.isles.length ? ` 近道 ${(S.r[1] / (S.r[0] + S.r[1]) * 100).toFixed(0)}%` : ""}`);
  ng(S.fin === n * 6, "全車完走"); ng((S.stuck - S.ko) / n < 0.8, "立ち往生が多い 点" + JSON.stringify(S.at)); ng(S.cl / n >= 5, "せり合いが少ない"); ng(S.ko / n <= (def.rev ? 8 : 7) * Math.max(1, tr.len / 690), "撃破が多すぎる"); ng(!S.cross, "上下の道で接触している"); if (tr.isles.length) ng(S.r[0] && S.r[1] && S.r[1] / (S.r[0] + S.r[1]) > 0.15, "分岐の両方が使われる");
  console.log(out.join("\n"));
}
process.exit(bad ? 1 : 0);
