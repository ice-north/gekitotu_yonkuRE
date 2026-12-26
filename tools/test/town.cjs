// ストーリー「町でくらす」の試験。node tools/test/town.cjs（決まりと記録） ／ node tools/test/town.cjs 初心者 [何か月] [種]（人の代わりが遊ぶ）
const R = __dirname + "/../../"; globalThis.GAME = {}; const G = globalThis.GAME, M = {}; globalThis.localStorage = { getItem: (k) => k in M ? M[k] : null, setItem: (k, v) => { M[k] = v; }, removeItem: (k) => { delete M[k]; } };
require("vm").runInThisContext(require("fs").readFileSync(R + "src/data/cars.js", "utf8")); for (const f of ["data/carInfo.js", "data/courses.js", "data/careerData.js", "data/drivers.js", "data/townData.js", "sim/track.js", "sim/car.js", "sim/setup.js", "sim/driver.js", "sim/race.js", "core/career.js", "core/town.js"]) require(R + "game/" + f);
const C = G.career, T = G.town, who = process.argv[2]; let bad = 0; const ok = (c, m) => { console.log(c ? "OK " : "NG ", m); if (!c) bad++; };
if (!who) {
  ok(T.WHO.length === 36 && T.WHO.every(k => G.DRIVERS[k]) && Object.keys(G.DRIVERS).every(k => G.TOWNFOLK[k]), "36人全員が町にいる"); ok(T.WHO.every(k => { const F = G.TOWNFOLK[k]; return G.part(F.gift) && F.at.length === 3 && F.at.flat().every(p => G.TOWN[p]) && F.say.flat().concat(F.give).every(s => s && s.length < 50) && F.say.flat().length === 5; }), "居場所・言葉・贈り物に抜けがない");
  ok(T.WHO.every(k => /^#[0-9a-f]{6}$/i.test(T.hue(k))), "塗装の色が正しい"); ok(new Set(T.RACE.map(p => G.TOWN[p].venue)).size === new Set(G.COURSES3D.map(c => c.venue)).size, "10の会場がすべて町にある");
  for (const q of ["", "{", "null", "[]", "{\"v\":3}"]) { M[T.KEY] = q; if (T.load() !== null) ok(false, "壊れた記録を読んだ " + q); } M[T.KEY] = JSON.stringify({ v: 1, seed: -4, day: "x", slot: 9, rank: 99, slack: NaN, f: { go: 1e9, zz: 3 }, gift: ["go", "go", 5], cup: [{ d: 1, m: 9 }, null], pts: 7 }); let D = T.load(); ok(D && D.seed === 1 && D.day === 0 && D.slot === 2 && D.rank === 3 && D.slack === 0 && D.f.go === 99 && !D.f.zz && D.gift.length === 1 && !D.cup.length, "おかしな値を直す");
  for (const seed of [1, 77, 4242]) {
    C.fresh(18); D = T.fresh(seed); const met = new Set(), venues = new Set(), types = {}, wx = { "": 0, rain: 0, fog: 0 }; let cups = 0, grands = 0, e = "";
    for (let i = 0; i < 28 * 3 * 3; i++) {
      const n = T.now(), a = JSON.stringify(n), N = Object.keys(n.races); T.save(); T.load(); if (JSON.stringify(T.now()) !== a) e = "開き直すと中身が変わる"; const all = Object.values(n.at).flat(); if (new Set(all).size !== all.length) e = "同じ人が2か所にいる " + T.data.day; if (all.includes(undefined)) e = "空の人"; if (!N.length) e = "レースのない時間がある";
      if ((T.dow() === 6 && T.data.slot === 1) !== !!n.cup) e = "大会の日がちがう"; if (n.cup) { cups++; if (n.cup.final) grands++; if (N.length !== 1 || T.nextCup().d !== T.data.day) e = "大会の組み立て"; } all.forEach(k => met.add(k)); wx[T.sky()]++;
      for (const p of N) { const r = n.races[p]; types[r.type] = (types[r.type] || 0) + 1; venues.add(p); const d = G.courseOf(r.course); if ((d.full || d.id) !== r.course || d.venue !== G.TOWN[p].venue) e = "コース名 " + r.course; const o = T.event(r, 5); if (o.rivals.length !== { race: 5, ko: 5, time: 0, duel: 1 }[r.type]) e = "相手の数 " + r.type; if (o.times && !o.times.every(t => t > 10 && t < 99)) e = "目標タイム"; if (o.rivals.some(q => !G.CARS[q.id] || !(q.ai.skill > 0.5))) e = "相手の車"; }
      const day = T.data.day; T.pass(1); if (i % 3 === 2 && T.data.day !== day + 1) e = "日付";
    }
    ok(!e && met.size === 36 && venues.size === 10 && cups === 12 && grands === 3, `種${seed}：3か月で36人に会い、10会場で走り、大会12回${e ? "　" + e : ""}（会えた人${met.size}・会場${venues.size}）`); console.log("   ", JSON.stringify(types), JSON.stringify(wx));
  }
  C.fresh(18); T.fresh(9); let gifts = 0, paints = 0, levels = []; for (let d = 0; d < 45; d++) { const q = T.talk("gen"), z = T.talk("gen"); if (z.up || z.gift) ok(false, "同じ日に2回上がる"); if (q.gift) { gifts++; ok(q.gift.id === "t7" && C.data.parts.includes("t7"), "ゲンが部品をくれる"); } if (q.paint) paints++; levels.push(T.lv("gen")); T.sleep(); } ok(gifts === 1 && paints === 1 && T.lv("gen") === 5, "贈り物と塗装は1回ずつ、最後まで仲よくなれる"); const m0 = C.data.money; T.like("tome", 20); C.data.parts.push("t3"); const g = T.talk("tome").gift; ok(g.money > 0 && C.data.money === m0 + g.money && C.data.parts.filter(p => p === "t3").length === 1, "持っている部品は、お金になる");
  T.fresh(3); for (let i = 0; i < 27 * 3 + 1; i++) T.pass(1); let n = T.now(), o = T.event(n.races[n.cup.place], 1); ok(n.cup.final && o.town.final, "28日めは町の大会"); const st = C.stock(), f = T.finish(o, { rank: 0, kos: 2, best: 30 }, []); ok(f.up && T.data.rank === 1 && C.stock() === st + 1 && C.league() === 0, "優勝すると段が上がり、お店の品がふえる。キャリアの進みは変わらない");
  const c0 = JSON.stringify(C.data.medals); ok(c0 === "{}", "キャリアのメダルは変わらない"); console.log(bad ? "NG " + bad : "すべてOK"); process.exitCode = bad ? 1 : 0; return;
}
// ----- 人の代わりが町で遊ぶ -----
const pilot = require("./pilot.cjs"), trs = {}, tr = (id) => trs[id] || (trs[id] = new G.Track3(G.courseOf(id))), months = +process.argv[3] || 3, seed = +process.argv[4] || 5;
function run(o) { const cars = o.rivals.slice(0, 3).concat([o.me], o.rivals.slice(3)), r = new G.Race3(Object.assign({ track: tr(o.course) }, o, { cars })), m = r.cars.find(c => c.human), dr = pilot.make(G, who, o.seed); for (let t = 0; t < 120 * 260 && !m.fin; t++) { r.step({ [m.id]: dr(m, r.tr, r, o.ko) }, 1 / 120); r.ev.length = 0; } return r.results(); }
C.fresh(18); T.fresh(seed); let k = 0, log = [], h = [0, 0, 0, 0], day0 = -1; const line = () => { console.log(`${who} ${log.join(" ")}`); log = []; }, SKIP = { "初心者": 0.45, "ふつう": 0.45, "上手い": 0.45 }[who]; let sd = seed; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
while (T.month() < months) {
  const n = T.now(); if (day0 !== T.data.day) { day0 = T.data.day; for (const p of ["cafe", "shop"]) for (const w of n.at[p].slice(0, 1)) { const g = T.talk(w); if (g.gift) { C.fit(g.gift.id); log.push("★" + G.part(g.gift.id).jp); } } }
  if (!n.cup && rn() < SKIP) { T.pass(1); continue; }
  // 買い物：次の大会の路面に合うタイヤ、つぎに好みの部品
  for (const p of G.PARTS.filter(p => p.lg <= C.stock() && !C.data.parts.includes(p.id)).sort((a, b) => (G.TOWN_HINT.loose[0] === b.id) - (G.TOWN_HINT.loose[0] === a.id) || a.price - b.price)) if (["m1", "m5", "t1", "t2", "b1", "g1", "w1", "s1", "p1", "d2", "m2", "t6", "m3", "s3", "b3", "g3", "m4", "b4", "t4", "s4"].includes(p.id) && C.data.money >= C.price(p.id)) { C.buyPart(p.id); break; }
  const p = Object.keys(n.races).sort((a, b) => (n.races[b].type === "race") - (n.races[a].type === "race"))[0], o = T.event(n.races[p], 100 + k++), all = run(o), me = all.find(x => x.human), f = T.finish(o, me, all); h[f.medal]++;
  if (o.town.cup) { log.push(`${T.data.day}日 ${o.town.name}${["－", "銅", "銀", "金"][f.medal]}(${me.rank + 1}位) 部品${C.data.parts.length} 金${C.data.money}${f.up ? " 段↑" + T.data.rank : ""}${f.champ ? " 制覇！" : ""}`); if (o.town.final) line(); }
}
console.log(`${who} まとめ：${k}戦 なし/銅/銀/金 ${h.join("/")}　段${T.data.rank}　部品${C.data.parts.length}　稼ぎ${C.data.stat.earned}　友だち以上${T.WHO.filter(w => T.lv(w) >= 3).length}人`);
