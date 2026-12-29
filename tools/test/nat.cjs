// 全国大会「ゲキトツ杯」の試験：node tools/test/nat.cjs（決まり） / node tools/test/nat.cjs 上手い 段 回数 部品 マシン（人の代わりに走らせて、強さを見る）
const R = __dirname + "/../../"; globalThis.GAME = {}; const G = globalThis.GAME, M = {}; globalThis.localStorage = { getItem: (k) => k in M ? M[k] : null, setItem: (k, v) => { M[k] = v; }, removeItem: (k) => { delete M[k]; } };
require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8")); for (const f of ["data/carInfo.js", "data/courses.js", "data/straights.js", "data/careerData.js", "data/drivers.js", "data/townData.js", "data/townEvents.js", "data/townPlay.js", "data/townSwap.js", "data/townTalk.js", "data/townMore.js", "data/portData.js", "data/natData.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js", "sim/job.js", "core/career.js", "core/town.js", "core/replay.js"]) require(R + "game/" + f);
const C = G.career, T = G.town, who = process.argv[2]; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log("NG  " + m); } else console.log("OK  " + m); };
if (who) {
  const pilot = require("./pilot.cjs"), rank = +process.argv[3] || 0, n = +process.argv[4] || 6, h = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], w = {}; C.fresh(+process.argv[6] || 18); T.fresh(5); T.data.rank = rank;
  for (const [id, lg] of [["m1", 0], ["t1", 0], ["b1", 0], ["m2", 1], ["b3", 2]]) if (lg <= rank && G.part(id)) { C.data.parts.push(id); C.fit(id); }
  for (const id of (process.argv[5] || "").split(",").filter(Boolean)) { C.data.parts.push(id); C.fit(id); }
  for (let y = 0; y < n; y++) for (let s = 0; s < 3; s++) {
    T.data.day = T.natDay(y); T.data.slot = s; T.data.nat = { in: true, out: false, pl: 1, who: T.natCast(y).a.slice(0, 2), sl: 0, log: [] };
    const o = T.event(T.now().races.field, 40 + y), cars = o.rivals.slice(0, 2).concat([o.me], o.rivals.slice(2)), q = new G.Race3(Object.assign({ track: new G.Track3(G.courseOf(o.course)) }, o, { cars })), m = q.cars.find(c => c.human), dr = pilot.make(G, who, o.seed);
    for (let t = 0; t < 120 * 220 && !m.fin && !q.over; t++) { q.step({ [m.id]: dr(m, q.tr, q, 0) }, 1 / 120); q.ev.length = 0; } const R = q.results(), me = R.find(x => x.human); h[s][Math.min(3, me.rank)]++; const top = R.find(x => x.drv); w[top.drv] = (w[top.drv] || 0) + 1;
  }
  console.log(`${who} 段${rank}　1位/2位/3位/それ以下　予選 ${h[0].join("/")}　準決勝 ${h[1].join("/")}　決勝 ${h[2].join("/")}　先頭の相手 ${Object.entries(w).map(([k, v]) => G.DRIVERS[k].jp + v).join(" ")}`); return;
}
const N = G.NAT, Q = G.NAT_REP, F = Object.keys(Q), me = (rank) => ({ rank, kos: 1, best: 30, human: true }), res = (o, rank) => { const l = o.rivals.map(x => ({ drv: x.drv })); l.splice(rank, 0, { human: true }); return l.map((x, i) => Object.assign(x, { rank: i })); };
const go = (rank) => { const o = T.event(T.now().races.field, 3); return Object.assign(T.finish(o, me(rank), res(o, rank)), { o }); };
const start = (y, log) => { C.fresh(18); T.fresh(9 + y); T.data.day = T.natDay(y); T.data.cup = [{ d: T.natDay(y) - 7, m: 3 }]; T.data.nat.log = log || []; };
// ----- 日程 -----
ok([0, 1, 2, 9].every(y => { const d = T.natDay(y); return T.sunday(d) && T.season(d) === 1 && T.week(d) === 2 && T.natY(d) === y && T.natY(d + 1) === y + 1; }), "毎年、夏の月の3週めの日曜");
C.fresh(18); T.fresh(4); const D = () => T.data; ok(!T.agenda(48) && T.sky(48, 0) === "" && T.sky(48, 2) === "", "その日は晴れで、町のほかの行事と重ならない"); ok(T.cupAt(41).name === N.pick && T.cupAt(13).name === "商店街カップ" && T.cupAt(27).final, "1週前は、町の代表決定戦");
// ----- 代表 -----
{
  const at = (d, m, day) => { D().day = day; D().cup = [{ d, m }]; return T.rep(); }; ok(at(27, 3, 30) && at(41, 3, 44) && !at(27, 2, 30) && !at(34, 3, 44) && !at(20, 3, 30) && !at(27, 3, 60) && at(55, 3, 100) && at(139, 3, 150), "町の大会か、代表決定戦の優勝だけが代表。次の年には、もう一度");
  T.fresh(4); D().day = 41; D().slot = 1; let n = T.now(), o = T.event(n.races[n.cup.place], 1), q = T.finish(o, me(0), res(o, 0)); ok(q.rep && T.rep(), "代表決定戦で優勝すると、代表に選ばれる"); D().day = 47; D().slot = 1; ok(T.natSoon() === 48 && T.goal() === "nat1", "前の週から、次の大会として出る");
  D().day = 48; D().slot = 0; ok(T.natGo() && Object.keys(T.now().races).length, "当日の朝は、町から出発できる"); D().slot = 1; ok(!T.natGo() && !T.natRide() && T.now().cup, "昼になると、もう行けない。町のカップは開かれる"); D().slot = 0; D().cup = []; ok(!T.natGo() && !T.natRide(), "代表でなければ行けない");
}
// ----- 出る人 -----
{
  let same = true, uni = true; const first = new Set(); for (let y = 0; y < 12; y++) { start(y); const X = T.natCast(y), l = [...X.a, ...X.b, ...X.c]; uni = uni && l.length === 11 && new Set(l).size === 11 && l.every(k => G.DRIVERS[k]) && X.c[0] === "miyabi" && G.NAT_PORT.includes(X.b[0]); same = same && JSON.stringify(T.natCast(y)) === JSON.stringify(X); first.add(T.natCourse(y, 0)); } ok(uni && same, "11人がかぶらず、都の代表は決勝で待つ。開き直しても同じ"); ok(first.size === 6 && T.natCourse(0, 2) === "nat1~dusk", "コースの組み方は、6年で6通り。決勝は夕方");
  ok(F.length === 10 && F.every(k => { const d = Q[k]; return d.from && d.car.every(c => G.CARS[c]) && Object.keys(d.home).every(s => G.SURFACES[s]) && d.meet.length === 2 && d.meet.every(s => s.length < 50) && ["hi", "ko", "out", "hit", "lose"].every(s => d.say[s]) && !/\d+歳/.test(d.bio + d.job); }), "10人の代表に、土地・マシン・得意な道・せりふの抜けがない"); ok(new Set(Object.values(G.DRIVERS).map(d => d.jp)).size === Object.keys(G.DRIVERS).length && T.WHO.length === 36 && T.PORTER.length === 8 && !G.DRIVER_OF.flat().some(k => Q[k]), "名前がかぶらず、ほかのモードの相手は変わらない"); ok(["kid", "teen", "adult", "mid", "old"].every(g => G.NAT_CHEER[g].length > 2) && G.NAT_PORT.every(k => G.NAT_PORT_SAY[k]), "応援の言葉");
  const s0 = G.specOf(22, null, 1).tyre || {}, o = (start(0), T.natRide(), T.event(T.now().races.field, 1)), f = o.rivals.find(x => x.drv === "fubuki"); ok(!f || f.spec.tyre.ice > (s0.ice || 1) * 1.3, "雪国の代表は、氷に強い");
}
// ----- 3回勝って、日本一 -----
{
  start(0); const m0 = C.data.money; ok(T.natRide() && D().nat.in && D().slot === 0 && C.data.money === m0, "電車賃はかからず、朝のまま会場に着く"); T.save(); T.load(); ok(D().nat.in && T.now().races.field.nat === 0, "開き直しても、会場にいる"); ok(!T.ride() && !T.stalls() && !T.shine() && !T.live(0), "会場では、町の出来事は起きない");
  const like = T.lv("sakura"); T.natTalk("sakura"); T.natTalk("miyabi"); ok(D().f.sakura === 1 && !D().f.miyabi && T.lv("sakura") >= like, "応援の人とは仲よくなり、代表には、なかよし度がない"); const a = T.now().races.field.who, q = go(2); ok(q.nat.ok && q.medal === 1 && D().slot === 1 && D().nat.pl === 2 && D().nat.who.join() === a.slice(0, 2).join(), "予選3位で通過。先に着いた2人も残る");
  T.save(); T.load(); const s = T.now().races.field; ok(s.nat === 1 && s.who.length === 5 && s.grid === 4 && s.who.slice(0, 2).join() === a.slice(0, 2).join() && s.who[2] === "umi", "昼は準決勝。港町の代表もいる"); const e = go(0); ok(e.nat.ok && D().slot === 2, "準決勝を通過"); const f = T.now().races.field; ok(f.nat === 2 && f.who.includes("miyabi") && f.grid === 0 && /dusk/.test(f.course) && f.who.length === 5, "夕方の決勝に、都の代表");
  const z = go(0); ok(z.nat.ok && z.nat.first && z.base > e.base * 2 && T.natWon() === 1 && !D().nat.in && D().day === 49 && D().slot === 0, "日本一。夜には町へ帰っている"); ok(T.paints().some(p => p[1] === N.hue) && T.natRes(0).p === 0 && !T.rep(), "塗装がもらえ、次の年は、また町の代表から"); T.save(); T.load(); ok(T.natWon() === 1 && D().slack === 0 && D().lost === 0, "記録が残り、町の手かげんは変わらない");
}
// ----- 敗れたとき・棄権 -----
for (const [st, code] of [[0, 10], [1, 11], [2, 3]]) { start(1); T.natRide(); for (let i = 0; i < st; i++) go(1); const q = go(3); ok(!q.nat.ok && T.natRes(1).p === code && D().nat.sl === 2 && !T.paints().some(p => p[1] === N.hue) && (st === 2 ? !D().nat.in && q.nat.top : D().nat.in && D().nat.out && !Object.keys(T.now().races).length && T.now().at.pit.length), N.stage[st] + "で敗れたとき"); if (st < 2) { const s = D().slot; T.natHome(); ok(!D().nat.in && D().slot === s && T.natRes(1).p === code && !T.natGo(), "　時間を進めずに町へ帰る"); } }
start(2); T.natRide(); T.natHome(); ok(T.natRes(2).p === 12 && !T.natGo() && !D().nat.in, "とちゅうで帰ると、棄権"); start(2); T.natRide(); T.pass(3); ok(!D().nat.in && T.natRes(2).p === 12, "夜になれば、町へ帰る");
{ start(3, [{ y: 2, p: 10 }]); D().nat.sl = 4; T.natRide(); const o = T.event(T.now().races.field, 1); D().nat.sl = 0; const p = T.event(T.now().races.field, 1); ok(o.rivals[0].spec.vmax < p.rivals[0].spec.vmax, "負けた次の年は、少し手かげん"); }
// ----- 強さ：町・港町より上 -----
{ let up = true; const av = (o) => o.rivals.reduce((a, x) => a + x.ai.skill, 0) / 5; for (let r = 0; r < 4; r++) { let v = [0, 0, 0], g = 0; for (let y = 0; y < 30; y++) { start(y); D().rank = r; T.natRide(); for (let s = 0; s < 3; s++) { D().slot = s; D().nat.who = T.natCast(y).a.slice(0, 2); v[s] += av(T.event(T.now().races.field, 1)) / 30; } D().nat.in = false; g += av(T.event({ type: "race", place: "dock", course: "pier1", who: T.PORTER.slice(y % 4, y % 4 + 5), port: 1 }, 1)) / 30; } up = up && v[0] > g && v[2] > v[0]; } ok(up, "どの段でも、港町の人より強く、決勝がいちばん強い"); }
// ----- おかしな記録 -----
ok([null, "x", { in: 1, who: 3, log: "a", sl: -9, pl: 7 }, { in: 1, who: ["zzz", "umi"], log: [{ y: 0, p: 9 }, { y: 1, p: 0 }, { y: 1, p: 1 }, null] }].every(n => { const q = T.clean({ v: 1, seed: 1, day: 48, slot: 1, nat: n }); return q && q.nat.sl >= 0 && q.nat.pl <= 2 && (!q.nat.in || q.nat.out || q.nat.who.length === 2) && q.nat.log.length < 2; }) && !T.clean({ v: 1, seed: 1, day: 50, slot: 0, nat: { in: 1 } }).nat.in && T.clean({ v: 1, seed: 1, day: 500, slot: 0 }).nat.log.length === 0, "おかしな値や、前の版の記録を直す");
console.log(bad ? `NG ${bad}件` : "すべてOK"); process.exit(bad ? 1 : 0);
