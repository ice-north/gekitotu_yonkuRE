// ゴーストの試験：node tools/test/ghost.cjs （描画なし）
globalThis.GAME = {}; globalThis.window = globalThis; const G = GAME, R = __dirname + "/../../", mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8")); for (const f of ["data/courses.js", "data/careerData.js", "data/drivers.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js", "core/ghost.js"]) require(R + "game/" + f);
let bad = 0; const ok = (c, m) => { console.log((c ? "OK  " : "NG  ") + m); if (!c) bad++; };
for (const d of G.COURSES3D) {
  const tr = new G.Track3(d), g = G.ghost.sample(tr, 3), g2 = G.ghost.sample(tr, 3); G.ghost.put(d.id, g); const q = G.ghost.get(d.id), kb = (JSON.stringify(mem).length / 1024).toFixed(0); let e = 0; for (let i = 0; i < g.data.length; i++) e = Math.max(e, Math.abs(g.data[i] - q.data[i]));
  let off = 0, jump = 0, p = null; for (let t = 0; t < g.t; t += 1 / 60) { const o = G.ghost.at(q.data, t), l = tr.locate(o.x, o.z, null); off = Math.max(off, Math.abs(l.lat) - tr.lerpAt(tr.half, l.s)); if (p) jump = Math.max(jump, Math.hypot(o.x - p.x, o.z - p.z)); p = o; }
  const m = G.ghost.at(q.data, 50), w = G.ghost.when(q.data, m.prog);
  ok(g.t > 88 && g.t < 145 && g.t === g2.t && e === 0 && off < 1.8 && jump < 0.7 && Math.abs(w - 50) < 0.02, `${d.name}：見本 ${g.t.toFixed(2)}秒、保存して読んでも同じ、道の上をなめらかに動く（1コマ最大${jump.toFixed(2)}）、差の計算 ${w.toFixed(2)}、保存量の合計 ${kb}KB`);
}
const id = "garden1"; for (const v of [null, 5, { t: 1 }, { t: 90, car: 99, d: "" }, { t: 90, car: 1, d: "x,y,z" }, { t: 90, car: 1, d: ("9".repeat(9) + ",").repeat(400) }]) { const s = JSON.parse(mem.gekitotu_re2_ghosts); s[id] = v; G.ghost.put("zz", G.ghost.get("gym1")); Object.keys(s); const L = JSON.parse(mem.gekitotu_re2_ghosts); void L; let r = "x"; try { G.ghost.put(id, { t: 1, car: 0, data: [] }); r = G.ghost.get(id); } catch (e) { r = e; } if (r !== null) bad++; }
ok(!bad, "こわれた記録は無視する"); process.exit(bad ? 1 : 0);
