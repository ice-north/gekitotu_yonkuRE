// キャリアの試験：腕前の違う「人の代わり」が最初から決勝まで進む。node tools/test/career.cjs [腕前…]（省略すると3人を並列で）
const cp = require("child_process"), R = __dirname + "/../../"; globalThis.GAME = {}; const G = globalThis.GAME;
require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8")); for (const f of ["data/carInfo.js", "data/courses.js", "data/careerData.js", "data/drivers.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js", "core/career.js"]) require(R + "game/" + f);
const P = { "初心者": [0.8, 0], "ふつう": [0.88, 0.02], "上手い": [0.97, 0.06], "強化なし": [0.88, 0.02] }, C = G.career, who = process.argv[2];
if (!who) { let n = 0; for (const k in P) { n++; cp.execFile("node", [__filename, k], (e, o) => { process.stdout.write(o); if (e) process.exitCode = 1; }); } return; }
const trs = {}, tr = (id) => trs[id] || (trs[id] = new G.Track3(G.courseOf(id))), [sk, tk] = P[who]; let bad = 0; const ng = (c, m) => { if (!c) { bad++; console.log("NG", m); } };
function run(o) {
  const cars = o.rivals.slice(0, 3).concat([o.me], o.rivals.slice(3)), r = new G.Race3(Object.assign({ track: tr(o.course) }, o, { cars })), m = r.cars.find(c => c.human), t0 = r.tr; let q = {};
  for (let t = 0; t < 120 * 210 && !m.fin; t++) { if (t % 6 === 0) { const a = G.autoDrive(m, t0, sk), c = r.cars.find(c => c !== m && c.dead <= 0 && Math.abs(c.prog - m.prog) < 1.2 && Math.abs(c.loc.lat - m.loc.lat) < 3); q = { steer: a.steer, thr: a.thr, brk: a.brk, boost: a.boost && m.battery > 35, tackle: !!c && m.battery > 30 && r.rnd() < tk * (o.ko ? 6 : 4), tackSteer: c ? Math.sign(c.loc.lat - m.loc.lat) : 0, item: !!m.item && r.rnd() < 0.03 }; } else q = Object.assign({}, q, { tackle: false, item: false }); r.step({ [m.id]: q }, 1 / 120); r.ev.length = 0; }
  return r.results().find(x => x.human);
}
// 買い物：上手い人は、そのコースで速い部品（撃破数勝負では強い部品）を調べて選ぶ。ほかの人は、路面に合うタイヤと、好みで決めた部品をためていく
const LIKE = ["m1", "b1", "s1", "g1", "d1", "p1", "m3", "b3", "s4", "g3", "d5", "p2"], SOIL = { garden: 0, site: 0, mountain: 0, snow: 2 }, tab = {};
const gainOf = (id, cid) => { const k = id + cid; if (tab[k] == null) { const c = C.car(), t = tr(cid); tab[cid] = tab[cid] || G.lapOf(t, G.specOf(c.id)); const p = G.part(id); tab[k] = G.lapOf(t, G.specOf(c.id, { parts: { [p.slot]: id }, tune: {} })) - tab[cid]; } return tab[k]; };
function shop(type, cid) {
  if (who === "強化なし") return; const D = C.data, can = (p) => D.parts.includes(p.id) || p.lg <= C.league() && p.price <= D.money, put = (p) => D.parts.includes(p.id) ? C.fit(p.id) : C.buyPart(p.id);
  if (who === "上手い") { for (const s of G.SLOTS) { let b = null, bs = -0.05; for (const p of G.PARTS) { if (p.slot !== s.id || !can(p)) continue; const m = p.m || {}, v = gainOf(p.id, cid) - (type === "ko" ? 1.2 : 0.35) * (type === "time" ? 0 : Math.log((m.power || 1) * (m.push || 1) * (m.tough || 1) * (m.weight || 1))); if (v < bs) { bs = v; b = p; } } if (b) put(b); else C.strip(s.id); } return; }
  const wet = /rain/.test(cid) && can(G.part("t7"));      // 雨の日は、ガレージの見立てのとおり雨用のタイヤにする
  const t = wet ? G.part("t7") : G.part(["t1", "t2", "t3"][SOIL[G.courseOf(cid).venue] == null ? 1 : SOIL[G.courseOf(cid).venue]]); if (can(t)) put(t); for (const id of LIKE) { const p = G.part(id); if (!D.parts.includes(id) && can(p)) { put(p); break; } }
}
// チャレンジカップだけを、いまの車で1戦ずつ。from〜to 番目の種目に、メダルが取れるまで最大 lim 回
const side = [], S = C.SIDE; function challenge(from, to, lim) { for (let e = from; e < to; e++) { let n = 0, got = 0; while (!got && n < lim) { shop(...G.LEAGUES[S].ev[e]); ng(C.open(S, e), "開いていない チャレンジ" + e); const o = C.event(S, e, 5000 + seed++); got = C.finish(o, run(o)).medal; n++; } side.push(G.EVENT_JP[G.LEAGUES[S].ev[e][0]] + (got ? "金銀銅"[3 - got] : "×") + (n > 1 ? "(" + n + "回)" : "")); if (!got) return false; } return true; }
C.fresh(18); let four = 0, races = 0, seed = 1; const log = [], tries = {};
if (process.argv[3] === "side") { ng(challenge(0, 2, 6), "始めたばかりの車で、1・2戦目のメダルが取れない"); console.log(who + " 始めてすぐ：" + side.join(" ")); C.fresh(18); side.length = 0; }
const AT = [[0, 2], [2, 4], [4, 6], [6, 8]];      // 本編のリーグを1つ終えるごとに、同じ強さの種目に出る
loop: for (let l = 0; l < S; l++) { const line = []; if (l === 4) four = races; for (let e = 0; e < G.LEAGUES[l].ev.length; e++) { let n = 0, got = 0; while (!got) { shop(...G.LEAGUES[l].ev[e]); ng(C.open(l, e), "開いていない " + l + "-" + e); const o = C.event(l, e, seed++), r = run(o), f = C.finish(o, r); n++; races++; got = f.medal; if (n >= 14) { log.push(G.LEAGUES[l].jp + " " + line.join(" ") + " " + G.EVENT_JP[o.type] + "で足止め"); break loop; } } line.push(G.EVENT_JP[G.LEAGUES[l].ev[e][0]] + "金銀銅"["金銀銅".length - got] + (n > 1 ? "(" + n + "回)" : "")); } if (process.argv[3] === "side" && l < 4 && !challenge(...AT[l], 14)) { ng(false, "チャレンジカップで足止め"); break loop; } log.push("  " + G.LEAGUES[l].jp + "：" + line.join(" ") + `　パーツ${C.data.parts.length} 残金${C.data.money}`); }
console.log(`${who}：${C.data.champ ? "優勝まで" : "途中まで"} ${races}レース  稼ぎ ${C.data.stat.earned}G  撃破 ${C.data.stat.kos}\n` + log.join("\n"));
if (process.argv[3] === "side") { const w = challenge(8, 9, 14); console.log("  チャレンジカップ：" + side.join(" ")); ng(w && C.silver(), "チャレンジカップの決勝に勝てない"); }
ng(who === "強化なし" ? true : C.data.champ, "決勝まで進めない"); if (who === "ふつう") ng(four <= 45, "ふつうの人で4リーグを45レース以内"); if (who === "上手い") ng(C.gold(), "エクストラカップを勝ち抜けない"); process.exit(bad ? 1 : 0);
