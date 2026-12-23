// キャリアの試験：腕前の違う「人の代わり」が最初から決勝まで進む。node tools/test/career.cjs [腕前…]（省略すると3人を並列で）
const cp = require("child_process"), R = __dirname + "/../../"; globalThis.GAME = {}; const G = globalThis.GAME;
require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8")); for (const f of ["data/carInfo.js", "data/courses.js", "data/careerData.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js", "core/career.js"]) require(R + "game/" + f);
const P = { "初心者": [0.8, 0], "ふつう": [0.88, 0.02], "上手い": [0.97, 0.06], "強化なし": [0.88, 0.02] }, C = G.career, who = process.argv[2];
if (!who) { let n = 0; for (const k in P) { n++; cp.execFile("node", [__filename, k], (e, o) => { process.stdout.write(o); if (e) process.exitCode = 1; }); } return; }
const trs = {}, tr = (id) => trs[id] || (trs[id] = new G.Track3(G.courseOf(id))), [sk, tk] = P[who]; let bad = 0; const ng = (c, m) => { if (!c) { bad++; console.log("NG", m); } };
function run(o) {
  const cars = o.rivals.slice(0, 3).concat([o.me], o.rivals.slice(3)), r = new G.Race3(Object.assign({ track: tr(o.course) }, o, { cars })), m = r.cars.find(c => c.human), t0 = r.tr; let q = {};
  for (let t = 0; t < 120 * 210 && !m.fin; t++) { if (t % 6 === 0) { const a = G.autoDrive(m, t0, sk), c = r.cars.find(c => c !== m && c.dead <= 0 && Math.abs(c.prog - m.prog) < 1.2 && Math.abs(c.loc.lat - m.loc.lat) < 3); q = { steer: a.steer, thr: a.thr, brk: a.brk, boost: a.boost && m.battery > 35, tackle: !!c && m.battery > 30 && r.rnd() < tk * (o.ko ? 6 : 4), tackSteer: c ? Math.sign(c.loc.lat - m.loc.lat) : 0, item: !!m.item && r.rnd() < 0.03 }; } else q = Object.assign({}, q, { tackle: false, item: false }); r.step({ [m.id]: q }, 1 / 120); r.ev.length = 0; }
  return r.results().find(x => x.human);
}
// 買い物：いま買える中で、付いているものより上のパーツを安い順に買う。雪・土・舗装でタイヤを選ぶ
const TY = { garden: ["t4", "t1"], gym: ["t4", "t2"], beach: ["t4", "t2"], snow: ["t3", "t4", "t1"], room: ["t4", "t2"], site: ["t4", "t1"], roof: ["t4", "t2"], festival: ["t4", "t2"] };
function shop() { if (who === "強化なし") return; const cur = (s) => C.car().parts[s]; for (const p of G.PARTS.filter(p => p.lg <= C.league()).sort((a, b) => a.price - b.price)) { if (p.id === "d3" || p.id === "d1") continue; const c = cur(p.slot); if (!c || G.part(c).lg < p.lg || p.slot === "tyre") C.buyPart(p.id); } }
C.fresh(18); let four = 0, races = 0, seed = 1; const log = [], tries = {};
loop: for (let l = 0; l < G.LEAGUES.length; l++) { const line = []; if (l === 4) four = races; for (let e = 0; e < G.LEAGUES[l].ev.length; e++) { let n = 0, got = 0; while (!got) { shop(); const v = G.courseOf(G.LEAGUES[l].ev[e][1]).venue; for (const t of TY[v]) if (C.fit(t)) break; ng(C.open(l, e), "開いていない " + l + "-" + e); const o = C.event(l, e, seed++), r = run(o), f = C.finish(o, r); n++; races++; got = f.medal; if (n >= 14) { log.push(G.LEAGUES[l].jp + " " + line.join(" ") + " " + G.EVENT_JP[o.type] + "で足止め"); break loop; } } line.push(G.EVENT_JP[G.LEAGUES[l].ev[e][0]] + "金銀銅"["金銀銅".length - got] + (n > 1 ? "(" + n + "回)" : "")); } log.push("  " + G.LEAGUES[l].jp + "：" + line.join(" ") + `　パーツ${C.data.parts.length} 残金${C.data.money}`); }
console.log(`${who}：${C.data.champ ? "優勝まで" : "途中まで"} ${races}レース  稼ぎ ${C.data.stat.earned}G  撃破 ${C.data.stat.kos}\n` + log.join("\n"));
ng(who === "強化なし" ? true : C.data.champ, "決勝まで進めない"); if (who === "ふつう") ng(four <= 45, "ふつうの人で4リーグを45レース以内"); if (who === "上手い") ng(C.gold(), "エクストラカップを勝ち抜けない"); process.exit(bad ? 1 : 0);
