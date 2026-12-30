// game/core/town.js - ストーリー「町でくらす」の進行：日付・草レースと大会・住人となかよし度・記録（画面には触らない）
//   お金とマシンと部品は career.js のストーリー用の記録に入れる。町の進みだけを、別の名前で保存する
(function (G) {
  const KEY = "gekitotu.town1", C = G.career; let D = null;
  const store = () => { try { return localStorage; } catch (e) { return null; } }, num = (v, a, b, d) => typeof v === "number" && isFinite(v) ? Math.max(a, Math.min(b, v)) : d, int = (v, a, b, d) => Math.round(num(v, a, b, d));
  const RACE = Object.keys(G.TOWN).filter(k => G.TOWN[k].venue && !G.TOWN[k].hide), WHO = Object.keys(G.TOWNFOLK), LAST = 3, SPOT = Object.keys(G.TOWN).filter(k => k !== "station"), PORTER = Object.keys(G.PORTFOLK), ALL = WHO.concat(PORTER);      // LAST＝いちばん強い段
  // その日・その時間に決まる乱数。同じ日なら、開き直しても同じ中身になる
  const rnd = (...k) => { let h = 2166136261 ^ D.seed; for (const c of k.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619); let s = (h >>> 0) % 2147483646 + 1; for (let i = 0; i < 4; i++) s = s * 16807 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  const mix = (l, r) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[l[i], l[j]] = [l[j], l[i]]; } return l; }, one = (l, r) => l[r() * l.length | 0];
  const RK_TOP = [1230, 1400, 1560, 1750], RK_MAX = 120, BOSS = ["sakura", "tetsu", "nagisa", "himuro"];      // ランキングの点：大会の決勝で待つ4人（段の順）と、ほかの人が動ける幅
  const EVID = { season: (i) => !!G.TOWN_SEASON[i], story: (i) => !!G.TOWN_STORY[i], race: (i) => SPECIAL.includes(i), flash: (i) => !!G.TOWN_FLASH[i] }, SPECIAL = ["pair", "last", "same"];
  function clean(q) {
    if (!q || q.v !== 1) return null; const f = {}, talk = {}, pts = {}, L = (l, ok) => (Array.isArray(l) ? l : []).filter((x, i, a) => ok(x) && a.indexOf(x) === i), who = (x) => WHO.includes(x), any = (x) => ALL.includes(x);
    for (const k of ALL) { const a = int(q.f && q.f[k], 0, 99, 0), b = int(q.talk && q.talk[k], -1, 1e6, -1), c = int(q.pts && q.pts[k], 0, 999, 0); if (a) f[k] = a; if (b >= 0) talk[k] = b; if (c) pts[k] = c; }
    return { v: 1, seed: int(q.seed, 1, 1e9, 1), day: int(q.day, 0, 1e5, 0), slot: int(q.slot, 0, 2, 0), rank: int(q.rank, 0, LAST, 0), slack: int(q.slack, 0, 10, 0), lost: int(q.lost, 0, 10, 0), f, talk, pts, rk: rk(q), gift: L(q.gift, any), paint: L(q.paint, any), cup: (Array.isArray(q.cup) ? q.cup : []).filter(x => x && Number.isInteger(x.d) && [0, 1, 2, 3].includes(x.m)).map(x => x.h ? { d: x.d, m: 0, h: 1 } : { d: x.d, m: x.m }).slice(-60), champ: !!q.champ, job: any(q.job) ? q.job : "", story: L(q.story, x => !!G.TOWN_STORY[x]), sea: L(q.sea, x => !!G.TOWN_SEASON[x]), away: Object.keys(G.TOWN_AWAY).reduce((o, k) => { const n = int(q.away && q.away[k], 0, 999, 0); if (n) o[k] = n; return o; }, {}), ...play(q), port: port(q), nat: nat(q), ev: ((e) => e && Number.isInteger(e.d) && ["season", "race", "story", "flash"].includes(e.kind) && EVID[e.kind](String(e.id)) ? { d: e.d, kind: e.kind, id: String(e.id), done: !!e.done, pal: who(e.pal) ? e.pal : "", mate: who(e.mate) ? e.mate : "" } : null)(q.ev), heat: ((h) => h && Number.isInteger(h.d) && Array.isArray(h.who) && h.who.length === (h.ok ? 2 : 3) && h.who.every(who) ? { d: h.d, ok: !!h.ok, pl: int(h.pl, 0, 5, 0), who: h.who } : null)(q.heat) };
  }
  // 町のランキング。me＝自分の点 d＝レースで動いた、ほかの人の点 up＝前のレースで上がった（下がった）順位
  // ランキングができる前の記録は、大会で勝った段に合わせた所から始まる
  function rk(q) { const r = q.rk || {}, d = {}, n = int(q.rank, 0, LAST, 0); for (const k of ALL) { const v = int(r.d && r.d[k], -RK_MAX, RK_MAX, 0); if (v) d[k] = v; } return { me: int(r.me, 700, 2400, q.champ ? RK_TOP[LAST] + 3 : n ? RK_TOP[n - 1] + 3 : 850), d, up: int(r.up, -99, 99, 0) }; }
  // 港町。open＝切符を持っている in＝いま港町にいる n＝行った回数 w＝港町で1位になった回数 sl＝負けが続いたときの手かげん
  // 切符ができる前の版で大会に優勝していた記録は、もう持っていることにする
  function port(q) { const p = q.port || {}, open = !!p.open || !!q.port === false && (Array.isArray(q.cup) ? q.cup : []).some(x => x && x.m === 3); return { open, in: open && !!p.in && q.slot > 0, n: int(p.n, 0, 1e5, 0), w: int(p.w, 0, 1e5, 0), sl: int(p.sl, 0, 10, 0) }; }
  // 全国大会。in＝いま会場にいる out＝敗れて、もう出番がない pl＝前の組で何位だったか（0〜2） who＝いっしょに勝ち残った2人 log＝年ごとの結果（p＝決勝の順位0〜5、10 予選で敗退、11 準決勝で敗退、12 棄権）
  const YEAR = 112, natDay = (y) => y * YEAR + G.NAT.day, natY = (d) => Math.max(0, Math.floor((d + YEAR - G.NAT.day - 1) / YEAR));      // natY＝その日から見て、次に開かれる（または、きょうの）大会が何年めか
  function nat(q) {
    const n = q.nat || {}, day = int(q.day, 0, 1e5, 0), s = int(q.slot, 0, 2, 0), log = (Array.isArray(n.log) ? n.log : []).filter((x, i, l) => x && Number.isInteger(x.y) && x.y >= 0 && [0, 1, 2, 3, 4, 5, 10, 11, 12].includes(x.p) && l.findIndex(z => z && z.y === x.y) === i).map(x => ({ y: x.y, p: x.p })).slice(-40), here = !!n.in && day === natDay(natY(day)), who = (Array.isArray(n.who) ? n.who : []).filter((k, i, l) => (G.NAT_REP[k] || G.NAT_PORT.includes(k)) && l.indexOf(k) === i).slice(0, 2), out = !!n.out || s > 0 && who.length < 2;
    return { in: here, out: here && out, pl: int(n.pl, 0, 2, 0), who: here && !out ? who : [], sl: int(n.sl, 0, 10, 0), log };
  }
  // epi＝「話したいこと」で選んだ返事（1か2） chat＝聞いた立ち話
  // vow＝親友との2つ目の話（1 相手が勝った 2 あなたが勝った） dare＝その日に「はじき出し」をした人 chased＝最後に追いかけっこをした時
  // swap＝交換の道の進みぐあい（0 まだ聞いていない 1〜 何人めが欲しがっているか 人数+1 地図を持っている 人数+2 掘り当てた） used＝交換に出したたからもの dug＝最後に掘った時
  // 小学生の遊びの記録。box＝たからもの mat＝材料 got＝最後にひろった時 base＝基地の段 deco＝飾りの数 toys・pocket＝おもちゃ gn・kn＝ガチャとくじを引いた数 bro＝お兄ちゃんに勝った数と最後の週 loan＝借りている部品
  function play(q) {
    const N = (o, ref, m) => Object.keys(ref).reduce((r, k) => { const n = int(o && o[k], 0, m, 0); if (n) r[k] = n; return r; }, {}), l = q.loan, s = q.stall, toys = N(q.toys, G.TOYS, 99);
    const sw = {}; for (const R of G.TOWN_SWAP) { const n = int(q.swap && q.swap[R.id], 0, R.step.length + 2, 0); if (n) sw[R.id] = n; }
    const ep = {}; for (const k in G.TOWN_EPI) { const n = int(q.epi && q.epi[k], 0, 2, 0); if (n) ep[k] = n; }
    const vw = {}; for (const k in G.TOWN_VOW) { const n = int(q.vow && q.vow[k], 0, 2, 0); if (n) vw[k] = n; }
    return { vow: vw, dare: q.dare && Number.isInteger(q.dare.d) ? { d: q.dare.d, k: (Array.isArray(q.dare.k) ? q.dare.k : []).filter((k, i, l) => ALL.includes(k) && l.indexOf(k) === i).slice(0, 2) } : null, chased: int(q.chased, -1, 1e6, -1), epi: ep, chat: (Array.isArray(q.chat) ? q.chat : []).filter((x, i, l) => !!G.TOWN_CHAT[x] && l.indexOf(x) === i), swap: sw, used: N(q.used, G.TOWN_BOX, 999), dug: int(q.dug, -1, 1e6, -1), box: N(q.box, G.TOWN_BOX, 999), mat: int(q.mat, 0, 999, 0), got: int(q.got, -1, 1e6, -1), base: int(q.base, 0, G.TOWN_BASE.length - 1, 0), deco: N(q.deco, G.DECO, 999), toys, pocket: Object.keys(toys).includes(q.pocket) ? q.pocket : "", gn: int(q.gn, 0, 1e6, 0), kn: int(q.kn, 0, 1e6, 0), bro: { n: int(q.bro && q.bro.n, 0, 99, 0), w: int(q.bro && q.bro.w, -1, 1e5, -1) }, loan: l && G.part(l.id) && Number.isInteger(l.d) ? { id: l.id, d: l.d } : null, stall: s && Number.isInteger(s.d) ? { d: s.d, n: N(s.n, G.TOWN_STALL, 9) } : null };
  }
  const PLv = (p) => !!G.TOWN[p].venue, MUL = [1, 1.4, 1.9, 2.5];
  const nearV = (p) => PLv(p) ? p : RACE.map(k => [Math.hypot(G.TOWN[k].x - G.TOWN[p].x, G.TOWN[k].z - G.TOWN[p].z), k]).sort((a, b) => a[0] - b[0])[0][1];      // いちばん近い会場
  const late = {};      // 2つ目の話を「あとで」にした日
  const NAT_ADD = [0.002, 0.003, 0.004], homeSpec = (S, h) => { if (h) { S.tyre = Object.assign({}, S.tyre); for (const n in h) S.tyre[n] = (S.tyre[n] || 1) * h[n]; } return S; };      // 全国大会の相手：回を追うごとの強さと、土地ごとに得意な路面
  const T = G.town = {
    KEY, RACE, WHO, PORTER, ALL, get data() { return D; }, clean,
    load() { const s = store(); try { D = s ? clean(JSON.parse(s.getItem(KEY + C.tail()))) : D; } catch (e) { D = null; } return D; },
    has() { if (D) return true; const s = store(); try { return !!(s && clean(JSON.parse(s.getItem(KEY + C.tail())))); } catch (e) { return false; } },
    save() { const s = store(); try { if (s) s.setItem(KEY + C.tail(), JSON.stringify(D)); return true; } catch (e) { return false; } },
    // 記録の番号を変えたら、町の記録も読み直す
    turn() { D = null; for (const k in late) delete late[k]; return T.load(); }, peek(i) { try { return clean(JSON.parse(store().getItem(KEY + C.tailOf(i)))); } catch (e) { return i === C.slot ? D : null; } },
    drop(i) { const s = store(); try { if (s) s.removeItem(KEY + C.tailOf(i)); } catch (e) { return false; } if (i === C.slot) D = null; return true; },
    fresh(seed) { D = clean({ v: 1, seed: seed || 1 + Math.floor(Math.random() * 1e9) }); T.save(); return D; },
    wipe() { D = null; const s = store(); try { if (s) s.removeItem(KEY + C.tail()); } catch (e) { } },
    // ===== 日付 =====
    month: (d) => Math.floor((d == null ? D.day : d) / 28), week: (d) => Math.floor((d == null ? D.day : d) / 7) % 4, dow: (d) => (d == null ? D.day : d) % 7, sunday: (d) => T.dow(d) === 6, left: () => 6 - T.dow(),
    // 天気。大会の日は、昼の天気がそのまま大会の天気になる
    sky(d, s) { d = d == null ? D.day : d; s = s == null ? D.slot : s; const r = rnd("sky", d), k = r(), j = r(); if (d < 2 || T.agenda(d) === "season" || d === natDay(natY(d))) return ""; if (k < 0.2) return "rain"; if (k < 0.3) return j < 0.5 ? s < 2 ? "" : "rain" : s < 1 ? "rain" : ""; if (k < 0.38) return s === 0 ? "fog" : ""; return ""; },
    // 時間を1つ進める。3つで次の日。月がかわると、大会の点を数え直す
    pass(n) { const m = T.month(); for (let i = 0; i < (n || 1); i++) if (++D.slot > 2) { D.slot = 0; D.day++; D.port.in = false; T.natEnd(); } if (T.month() !== m) D.pts = {}; T.giveBack(); T.save(); },
    sleep() { T.pass(3 - D.slot); },
    // ===== コース =====
    // その会場の、きょうのコース。天気と時間を付けた名前にする
    course(p, d, s, other) {
      if (p === "field") return T.natCourse(natY(d), s);
      const v = G.placeOf(p).venue, r = rnd("course", p, d), l = G.COURSES3D.concat(G.HIDDEN3D).filter(c => c.venue === v), c0 = one(l, r), c = other ? l[(l.indexOf(c0) + 1) % l.length] : c0, rev = (v === "base" ? D.base > 2 : d > 6) && r() < 0.35 ? "_r" : "", wx = T.sky(d, s), nt = G.VENUE_TIME[v], tm = G.INDOOR[v] ? "" : s < 2 ? "day" : nt === "night" ? "night" : "dusk";
      return c.id + rev + (wx && !G.INDOOR[v] ? "~" + (v === "snow" && wx === "rain" ? "snow" : wx) : "") + (tm && tm !== nt ? "~" + tm : "");
    },
    // その会場の直線レース。天気と時間は、その日のコースと同じ
    line: (p, d, s) => G.straightOf(G.placeOf(p).venue) + T.course(p, d, s).replace(/^[^~]*/, ""),
    // 日曜の昼の大会：週ごとに会場がかわる
    cupAt(d) { d = d - T.dow(d) + 6; const w = T.week(d), r = rnd("cup", T.month(d)), l = mix(RACE, r); return { d, w, place: l[w], final: w === 3, name: w === 1 && T.season(d) === 1 ? G.NAT.pick : G.TOWN_CUP[w], course: T.course(l[w], d, 1) }; },
    nextCup() { const d = D.day - T.dow() + 6; return T.cupAt(T.sunday() && (D.slot > 1 || D.slot === 1 && T.cupAt(d).final && !T.passed(d)) ? D.day + 1 : d); },
    // ----- 月末の「町の大会」：朝に予選（6台ずつ2組、3位まで）、昼に決勝 -----
    passed: (d) => !!(D.heat && D.heat.d === d && D.heat.ok),
    // a＝自分の組の5人 b＝別の組の6人 go＝別の組を勝ち抜く3人（町の強い人は、かならず残る） lone＝自分が予選に出なかったときの、自分の組の3人
    groups(d) {
      const boss = ["sakura", "tetsu", "nagisa", "himuro"][D.rank], r = rnd("heat", d), l = mix(WHO.filter(k => !G.DRIVERS[k].boss), rnd("cupwho", d)).sort((a, b) => (D.pts[b] || 0) - (D.pts[a] || 0)), [p, q, s, t, ...o] = l, a = [q, s, ...o.slice(0, 3)], b = [boss, p, t, ...o.slice(3, 6)], best = (m, n) => m.map(k => [k, (D.pts[k] || 0) * 0.08 + (G.DRIVERS[k].sk || 0) * 8 + r()]).sort((x, y) => y[1] - x[1]).slice(0, n).map(x => x[0]);
      return { a, b, go: [boss, ...best(b.slice(1), 2)], lone: best(a, 3) };
    },
    // ===== イベント：週に1〜2回。月〜土のどこかで起きる（決まりは data/townEvents.js） =====
    season: (d) => T.month(d) % 4,
    // その日の予定。季節の行事は毎月2週めの土曜。ほかは、週のなかばに1つと、半分の週は金・土にもう1つ
    agenda(d) {
      const w = Math.floor(d / 7), r = rnd("agenda", w), x = d % 7, a = 1 + (r() * 3 | 0), b = r() < 0.5 ? 4 + (r() * 2 | 0) : -1, k = r(), j = r(); if (w === 0) return x === 3 ? "race" : "";
      if (w % 4 === 1) return x === 5 ? "season" : x === a && b > 0 ? k < 0.6 ? "story" : "flash" : ""; return x === a ? k < 0.4 ? "race" : k < 0.65 ? "flash" : "story" : x === b ? j < 0.6 ? "story" : "flash" : "";
    },
    evPlace(d, kind) { return kind === "season" ? G.TOWN_SEASON[T.season(d)].at : one(RACE, rnd("evp", d)); }, special: (d) => SPECIAL[Math.floor(d / 7) % 3],
    // 前もって予定表にのるもの（季節の行事と、変わったレース）
    notice(d) { const k = T.agenda(d); if (k !== "season" && k !== "race") return null; const S = G.TOWN_SEASON[T.season(d)], R = G.TOWN_RULE[k === "season" ? S.rule : T.special(d)]; return { kind: k, tag: k === "season" ? S.tag : R.s, place: T.evPlace(d, k), rule: R }; },
    // きょうのイベント。その日にはじめて見たときに決めて、覚えておく
    today() {
      if (D.ev && D.ev.d === D.day) return D.ev; let kind = T.agenda(D.day), id = ""; if (!kind) return null; const r = rnd("evid", D.day);
      if (kind === "story") { const l = G.TOWN_STORY.filter(s => !D.story.includes(s.i) && s.who.some(k => T.lv(k) >= 3)); if (l.length) id = String(one(l, r).i); else kind = "flash"; }
      if (kind === "flash") id = one(Object.keys(G.TOWN_FLASH).filter(k => !(D.ev && D.ev.kind === "flash" && D.ev.id === k)), r); if (kind === "season") id = String(T.season()); if (kind === "race") id = T.special(D.day);
      const pal = WHO.filter(k => !G.DRIVERS[k].boss && D.f[k]).sort((a, b) => D.f[b] - D.f[a])[0] || ""; D.ev = { d: D.day, kind, id, done: false, pal, mate: "" }; T.save(); return D.ev;
    },
    // ===== 全国大会「ゲキトツ杯」：年に1回、夏の月の3週めの日曜。朝 予選、昼 準決勝、夕方 決勝（中身は data/natData.js） =====
    natDay, natY, year: (d) => Math.floor((d == null ? D.day : d) / YEAR),
    // y年めの大会の代表になっているか：前の大会のあとの「町の大会」か、1週前の「町の代表決定戦」で優勝
    rep(y) { const e = natDay(y == null ? natY(D.day) : y); return D.cup.some(c => c.m === 3 && c.d > e - YEAR && c.d < e && (c.d % 28 === 27 || c.d === e - 7)); },
    natRes: (y) => D.nat.log.find(x => x.y === y) || null, natWon: () => D ? D.nat.log.filter(x => x.p === 0).length : 0,
    // 代表に決まっていて、次の日曜が全国大会のとき、その日
    natSoon() { const d = natDay(natY(D.day)); return !D.nat.in && T.rep() && !T.natRes(natY(D.day)) && d - D.day < 7 && (d > D.day || D.slot === 0) ? d : -1; },
    // ガレージで、性能を見くらべるのに使うコース：次の大会
    goal: () => D.nat.in ? T.natCourse(natY(D.day), D.slot) : T.natSoon() >= 0 ? T.natCourse(natY(D.day), 0) : T.nextCup().course,
    // きょうが大会の日で、代表で、まだ出発していない朝
    natGo: () => !D.nat.in && !D.port.in && D.slot === 0 && D.day === natDay(natY(D.day)) && !T.natRes(natY(D.day)) && T.rep(),
    natCourse(y, s) { const l = G.NAT.courses, rev = Math.floor(y / l.length) % 2 ? "_r" : ""; return l[y % l.length] + rev + (s > 1 ? "~dusk" : ""); },
    // その年の相手：a＝予選の5人 b＝準決勝で、別の組から来る3人 c＝決勝で、別の準決勝から来る3人（都の代表は、かならず決勝まで残る）
    natCast(y) { const l = mix(Object.keys(G.NAT_REP).filter(k => !G.NAT_REP[k].king), rnd("nat", y)), P = G.NAT_PORT[y % G.NAT_PORT.length], K = Object.keys(G.NAT_REP).find(k => G.NAT_REP[k].king); return { a: l.slice(0, 5), b: [P, l[5], l[6]], c: [K, l[7], l[8]] }; },
    natRide() { if (!T.natGo()) return false; Object.assign(D.nat, { in: true, out: false, pl: 0, who: [] }); T.save(); return true; },
    // 会場を出る。まだ勝ち残っているのに帰ると、棄権。敗れたあとは、時間が進まずに町へもどる
    natHome() { if (!D.nat.in) return; T.natEnd(); T.save(); },
    natEnd() { const N = D.nat; if (!N.in) return; const y = natY(D.day - 1); if (!T.natRes(y)) N.log.push({ y, p: 12 }); Object.assign(N, { in: false, out: false, pl: 0, who: [] }); },
    natNow(d, s) {
      const y = natY(d), X = T.natCast(y), N = D.nat, at = { gate: [], pit: [], field: [], stand: [] }, races = {}, who = s === 0 ? X.a : [...N.who, ...(s === 1 ? X.b : X.c)], all = [...X.a, ...X.b, ...X.c];
      const fans = G.NAT_FAN.concat(ALL.filter(k => T.lv(k) >= 3 && !G.NAT_FAN.includes(k) && !all.includes(k)).sort((a, b) => D.f[b] - D.f[a])).slice(0, 10); at.stand = fans;
      if (!N.out) { at.field = who; races.field = { type: "race", place: "field", who, nat: s, name: `${G.NAT.jp} ${G.NAT.stage[s]}`, course: T.natCourse(y, s), grid: s ? [0, 2, 4][N.pl] : undefined }; at.pit = (s === 0 ? [...X.b, ...X.c] : s === 1 ? X.c : []); } else at.pit = all.slice(0, 6);
      return { at, races, jobs: {}, cup: null, live: null, nat: { y, s, out: N.out } };
    },
    // 会場での会話。応援の人とは、1日1回なかよし度が上がる
    natTalk(k) {
      const X = G.NAT_REP[k], r = rnd("nattalk", k, D.day, D.slot), out = { who: k, lines: [], up: 0, gift: null, paint: false }; if (X) { out.lines = [X.meet[D.slot && !D.nat.out && D.nat.who.includes(k) || D.slot > 1 ? 1 : 0]]; return out; }
      const n = T.lv(k), own = T.natCast(natY(D.day)).b[0] === k ? G.NAT_PORT_SAY[k] : G.NAT_CHEER_OWN[k]; if (D.talk[k] !== D.day) { D.talk[k] = D.day; T.like(k, 1); if (T.lv(k) > n) out.up = T.lv(k); T.save(); } if (D.nat.out && T.natCast(natY(D.day)).b[0] !== k) out.lines = [one(G.NAT_YELL.lose, r)]; else out.lines = [one(own || G.NAT_CHEER[G.DRIVERS[k].gen], r)]; return out;
    },
    // いま起きているイベントの中身 { place, who（出る人）, crowd（見に来た人）, race, job }
    live(s) {
      if (D.port.in || D.nat.in) return null; const e = T.today(); if (!e || e.done || !e.kind) return null; const r = rnd("evx", D.day), d = D.day, folk = mix(WHO.filter(k => !G.DRIVERS[k].boss && k !== e.pal), r), near = nearV;
      const make = (place, who, rule, course, crowd) => {
        const R = { type: rule === "last" || rule === "drag" ? rule : "race", place, who, course, ev: { kind: e.kind, id: e.id, rule }, to: near(place) }; const st = e.kind === "story";
        if (rule === "pair") { const free = st ? who.slice(2) : who, m = free.includes(e.mate) ? e.mate : free[0], o = who.filter(k => k !== m); R.mate = m; R.free = free; R.team = who.map(k => k === m ? 0 : 1 + (o.indexOf(k) >> 1)); } else if (rule === "wide") R.team = [0, 0, 1, 1, 1]; return { place, who, crowd: crowd || [], race: R };
      };
      if (e.kind === "season" || e.kind === "race") { if (!s) return null; const p = T.evPlace(d, e.kind), who = (e.pal ? [e.pal] : []).concat(folk).slice(0, 5); return make(p, who, e.kind === "season" ? G.TOWN_SEASON[e.id].rule : e.id, T.course(p, d, s), e.kind === "season" ? folk.slice(5, 9) : []); }
      if (e.kind === "story") { const S = G.TOWN_STORY[e.id]; return make(S.at, S.who.concat(folk.filter(k => !S.who.includes(k)).slice(0, 3)), S.rule, S.rule === "drag" ? T.line(near(S.at), d, s) : T.course(near(S.at), d, s)); }
      if (e.id === "away") { const k = Object.keys(G.TOWN_AWAY)[Math.floor(d / 7) % 3], p = G.TOWN_AWAY[k].at, V = make(p, [k], "duel", T.course(p, d, s)); V.race.type = "duel"; return V; }
      if (e.id === "dark") { if (s < 2) return null; const p = one(RACE.filter(k => !G.INDOOR[G.TOWN[k].venue] && G.VENUE_TIME[G.TOWN[k].venue] !== "night"), r); return make(p, folk.slice(0, 5), "dark", T.course(p, d, s).split("~").filter(x => !G.TM_JP[x]).join("~") + "~night"); }
      if (e.id === "rush") { const k = folk[0], J = G.TOWNFOLK[k].job, p = G.TOWNFOLK[k].at.flat().find(PLv) || "garden"; return { place: p, who: [], crowd: [k], job: { place: p, to: p, who: k, kind: J.kind, what: J.what, course: T.course(p, d, s), rush: 1 } }; }
      return { place: "shop", who: [], crowd: [], sale: T.sales() };
    },
    // 売り出しの4つ。その日のうちは変わらない
    sales() { const e = D && !C.free ? T.today() : null; return e && e.kind === "flash" && e.id === "sale" ? mix(G.PARTS.filter(p => p.lg <= C.stock() && p.price >= 500 && C.shopOf(p.id) === "home"), rnd("sale", D.day)).slice(0, 4).map(p => p.id) : []; },
    // ===== 住人 =====
    lv(k) { const v = D.f[k] || 0; let n = 0; while (n < 5 && v >= G.TOWN_LV[n]) n++; return n; },
    // だれがどこにいるか（場所 → 住人の並び）と、その時間のレース
    now(d, s) {
      if (d == null && s == null && D.nat.in) return T.natNow(D.day, D.slot); if (d == null && s == null && D.port.in) return T.portNow(D.day, D.slot);
      d = d == null ? D.day : d; s = s == null ? D.slot : s; const r = rnd("who", d, s), at = {}, idle = [], sun = T.sunday(d) && s < 2 ? T.cupAt(d) : null, cup = sun && (sun.final ? s === 0 || T.passed(d) : s === 1) ? sun : null, X = sun && sun.final ? T.groups(d) : null; for (const k in G.TOWN) at[k] = [];
      const B = cup || X ? null : T.bro(d, s), rb = rnd("den", d, s); for (const k of mix(WHO, r)) { let p = one(G.TOWNFOLK[k].at[s], r), go = r() < 0.5 || k === "tome" && p === "candy"; if (B && k === B.who) { at[B.place].unshift(k); continue; } if (D.base && s && G.TOWN_KID[k] && rb() < 0.35) { p = "base"; go = true; } if (go && at[p].length < 3) at[p].push(k); else idle.push(k); }
      const races = {}, near = (p) => { if (!idle.length) { const q = Object.keys(at).filter(k => k !== p && !races[k] && !(B && B.place === k) && at[k].length && !(cupLive && cupLive.place === k)).sort((a, b) => at[b].length - at[a].length)[0]; return [at[q].pop()]; } return idle.sort((a, b) => (G.TOWNFOLK[b].at.flat().includes(p) ? 1 : 0) - (G.TOWNFOLK[a].at.flat().includes(p) ? 1 : 0)); };      /* 手のあいている人がいなければ、ほかの場所から来てもらう */ let cupLive = null;
      if (cup) {
        // 大会：週の大会は、町のだれかが5人。月末は、今月の点の多い4人と町の強い人が、2つの組に分かれる
        const heat = cup.final && s === 0, l = !cup.final ? mix(WHO.filter(k => !G.DRIVERS[k].boss), rnd("cupwho", d)).slice(0, 5) : heat ? X.a : [...D.heat.who, ...X.go], all = heat ? [...X.a, ...X.b] : l;
        for (const k in at) at[k] = at[k].filter(x => !all.includes(x)); at[cup.place] = all; races[cup.place] = Object.assign({ type: "race", who: l }, cup, heat ? { final: false, heat: true, name: cup.name + " 予選", course: T.course(cup.place, d, 0), other: X.b } : cup.final ? { grid: [0, 2, 4][D.heat.pl], name: cup.name + " 決勝" } : {}); return { at, races, jobs: {}, cup };
      }
      // 町の大会の昼で、自分が決勝に残っていないとき：決勝は、ほかの6人で行われる。町のほかの場所は、いつもの昼
      const show = X && s === 1 ? { place: sun.place, who: [...(D.heat && D.heat.d === d ? D.heat.who : X.lone), ...X.go] } : null; if (show) { for (const k in at) at[k] = k === show.place ? [] : at[k].filter(x => !show.who.includes(x)); for (let i = idle.length; i--;) if (show.who.includes(idle[i])) idle.splice(i, 1); }
      // 草レース：場所は2〜3か所。そこにいる人が出て、足りない分は近くに住む人が来る
      const V = !show && d === D.day ? T.live(s) : null; cupLive = V; if (V && !V.sale) { const all = V.who.concat(V.crowd); for (const k in at) at[k] = k === V.place ? at[k].filter(x => (V.race ? 0 : 1) && !all.includes(x)) : at[k].filter(x => !all.includes(x)); for (let i = idle.length; i--;) if (all.includes(idle[i])) idle.splice(i, 1); }
      const spots = mix(RACE, r).filter(p => (!B || p !== B.place && p !== nearV(B.place)) && (!show || p !== show.place) && (!V || V.sale || p !== V.place && !(V.race && V.race.to === p))).sort((a, b) => (at[b].length > 0 ? 1 : 0) - (at[a].length > 0 ? 1 : 0)), n = V && V.race && V.race.ev.id === "dark" ? 0 : V && V.race ? 1 : r() < 0.5 ? 2 : 3;
      for (const p of spots.slice(0, n)) {
        const course = T.course(p, d, s), par = G.PAR[course.split("~")[0]] && !/rain|snow|fog/.test(course), q = r(); let type = q < 0.56 ? "race" : q < 0.76 ? "drag" : q < 0.88 ? par ? "time" : "race" : "duel"; if (d === 0 && s === 0) type = "race";
        if (type === "duel" && !at[p].length) at[p].push(near(p).shift()); if (type === "race" || type === "drag") while (at[p].length < 5) at[p].push(near(p).shift());
        races[p] = { type, course: type === "drag" ? T.line(p, d, s) : course, place: p, who: type === "time" ? [] : type === "duel" ? at[p].slice(0, 1) : at[p].slice(0, 5) };
      }
      // 小学生が、そこにいる人をまきこんで「バトルだぜ！」。レースのない場所で、1度に1か所だけ
      if (!(V && V.race) && d * 3 + s > 0) {
        const q = rnd("kid", d, s), l = mix(SPOT, q).flatMap(p => races[p] || V && p === V.place || show && p === show.place || B && B.place === p ? [] : at[p].filter(k => G.TOWN_KID[k]).map(k => [p, k])); const come = (p) => { while (at[p].length < 3) { if (p !== "base") { at[p].push(near(p).shift()); continue; } const o = Object.keys(at).find(x => x !== p && !races[x] && !(B && B.place === x) && !(V && x === V.place) && !(show && x === show.place) && at[x].some(k => G.TOWN_KID[k])); if (!o) return false; at[p].push(...at[o].splice(at[o].findIndex(k => G.TOWN_KID[k]), 1)); } return true; };      // 基地に来るのは、小学生だけ
        if (l.length && q() < 0.3 && come(l[0][0])) { const [p, k] = l[0], to = nearV(p); races[p] = { type: "drag", spar: 1, kid: k, call: one(G.TOWN_KID[k].call, q), course: T.line(to, d, s), place: p, to, who: [k, ...at[p].filter(x => x !== k).slice(0, 2)] }; }
      }
      if (B) { const to = nearV(B.place); races[B.place] = { type: "duel", spar: 1, bro: B.id, last3: B.last3, call: B.call, place: B.place, to, who: [B.who], course: T.course(to, d, s) }; }
      if (V && !V.sale) {
        const busy = Object.assign({ [V.place]: 1 }, V.race ? { [V.race.to]: 1 } : {}, races), jobs = T.jobs(at, busy, d, s); at[V.place] = V.who.concat(V.crowd, at[V.place]); if (V.race) races[V.place] = V.race; else { for (const p in jobs) if (jobs[p].kind === V.job.kind) delete jobs[p]; const l = Object.keys(jobs); if (l.length > 1) delete jobs[l[1]]; jobs[V.place] = V.job; } return { at, races, jobs, cup: null, live: V };
      }
      const jobs = T.jobs(at, show ? Object.assign({ [show.place]: 1 }, races) : races, d, s); if (show) at[show.place] = show.who; return { at, races, jobs, cup: null, show, live: V };
    },
    // ===== 港町 =====
    // 電車に乗る：切符と電車賃がいる。時間が1つ進む。夕方からは行けない。帰りはいつでも（夜になれば自動で）、時間は進まない
    ride() { if (!D.port.open || D.port.in || D.nat.in || D.slot > 1 || !T.spend(G.PORT_RAIL.fare)) return false; D.port.in = true; D.port.n++; T.pass(1); return true; }, goHome() { D.port.in = false; T.save(); },
    // 港町の、いまの時間のようす。レースは、埠頭・商店街・遊園地あとのどこか1か所に、港の4人と、町から来た1人。子どもの「よそ者か？ バトルだぜ！」と、仕事は、ほかの場所
    portNow(d, s) {
      const r = rnd("port", d, s), at = {}, races = {}, jobs = {}, kids = PORTER.filter(k => G.PORT_KID[k]), first = D.port.n < 2, k0 = first ? "umi" : r() < 0.7 ? one(kids, r) : ""; for (const k in G.PORT) at[k] = [];
      const spot = {}; for (const k of PORTER) spot[k] = one(G.PORTFOLK[k].at[s - 1], r); let rest = mix(PORTER.filter(k => k !== k0), r); const bp = k0 ? spot[k0] : "";
      const M = T.portRace(d, s, first, bp), side = (p) => T.portNear(p, M);      // side＝その場所の人が使う会場。レースをしている会場は、さける
      if (k0) { const pals = rest.slice().sort((a, b) => (spot[b] === bp) - (spot[a] === bp)).slice(0, 2), to = side(bp); at[bp] = [k0, ...pals]; rest = rest.filter(k => !pals.includes(k)); races[bp] = { type: "drag", spar: 1, kid: k0, call: first ? G.PORT_KID.umi.call[0] : one(G.PORT_KID[k0].call, r), course: T.line(to, d, s), place: bp, to, who: at[bp].slice(), port: 1 }; }
      const x = r(), type = x < 0.6 ? "race" : x < 0.85 ? "drag" : "duel", guest = mix(WHO.filter(k => !G.DRIVERS[k].boss), r).sort((a, b) => (T.lv(b) >= 3) - (T.lv(a) >= 3))[0]; at[M] = rest.slice(0, 4); if (type !== "duel") at[M].push(guest);
      races[M] = { type, course: type === "drag" ? T.line(M, d, s) : T.course(M, d, s), place: M, who: type === "duel" ? at[M].slice(0, 1) : at[M].slice(), port: 1 }; for (const k of rest.slice(4)) { const p = races[spot[k]] ? Object.keys(at).find(p => p !== "eki" && !races[p] && !at[p].length) : spot[k]; at[p].push(k); }
      const l = rest.slice(4).sort((a, b) => (a === D.job) - (b === D.job)), kinds = []; for (const k of l) { const p = Object.keys(at).find(p => at[p].includes(k)), J = G.PORTFOLK[k].job; if (kinds.length > 1 || kinds.includes(J.kind) || jobs[p]) continue; const to = side(p); kinds.push(J.kind); jobs[p] = { place: p, to, who: k, kind: J.kind, what: J.what, course: T.course(to, d, s, 1) }; }
      return { at, races, jobs, cup: null, live: null, main: M };
    },
    // レースの会場：はじめての日は埠頭。あとは日と時間で回り、昼と夕方は別の会場になる。子どもが待っている場所とは重ならない
    portRace(d, s, first, bp) { const l = ["dock", "arcade", "park"]; if (first) return "dock"; const m = mix(l, rnd("portrace", d)), a = m[(s - 1) % 3]; return a === bp ? m[2] : a; },
    // いちばん近い会場（not は、さける会場）
    portNear(p, not) { const P = G.PORT, l = Object.keys(P).filter(k => P[k].venue && k !== not); return l.includes(p) ? p : l.sort((a, b) => Math.hypot(P[a].x - P[p].x, P[a].z - P[p].z) - Math.hypot(P[b].x - P[p].x, P[b].z - P[p].z))[0]; },
    // 仕事：草レースのない場所にいる人が頼む。1〜2か所で、種類はちがう。前に頼んだ人と同じ種類は、ほかにあれば出さない。乱数は別の種なので、人やレースの並びは変わらない
    jobs(at, races, d, s) {
      const r = rnd("job", d, s), was = D.job && G.folkOf(D.job).job.kind, out = {}, kinds = [], l = mix(Object.keys(at).filter(p => !races[p] && p !== "base" && at[p].length), r).flatMap(p => mix(at[p], r).map(k => [p, k])).sort((a, b) => (G.TOWNFOLK[a[1]].job.kind === was) - (G.TOWNFOLK[b[1]].job.kind === was)), n = r() < 0.45 ? 1 : 2, far = mix(RACE.filter(p => !races[p]), r);
      for (const [p, k] of l) { const J = G.TOWNFOLK[k].job; if (Object.keys(out).length >= n) break; if (out[p] || kinds.includes(J.kind) || k === D.job && l.length > 1) continue; const to = PLv(p) ? p : far.find(q => !out[q]) || far[0]; kinds.push(J.kind); out[p] = { place: p, to, who: k, kind: J.kind, what: J.what, course: T.course(to, d, s) }; }
      return out;
    },
    // 話す：1日1回だけ、なかよし度が上がる
    talk(k) {
      const F = G.folkOf(k), n = T.lv(k), r = rnd("talk", k, D.day), first = D.talk[k] !== D.day, out = { who: k, lines: [], up: 0, gift: null, paint: false }; if (first) { D.talk[k] = D.day; T.like(k, 1); } out.up = T.lv(k) > n ? T.lv(k) : 0;
      const l = T.lv(k), set = F.say[l < 2 ? 0 : l < 4 ? 1 : 2]; out.lines.push(l >= 4 && r() < 0.4 ? one(F.say[1], r) : one(set, r)); if (l >= 2 && r() < 0.6 && WHO.includes(k)) { const h = T.hint(); if (h) out.lines.push(h); }
      if (l >= 3 && !D.gift.includes(k)) { D.gift.push(k); const p = G.part(F.gift), have = C.data.parts.includes(p.id), money = have ? Math.round(p.price * 0.6 / 50) * 50 : 0; if (have) C.data.money = Math.min(9999999, C.data.money + money); else C.data.parts.push(p.id); C.save(); out.lines = [F.give]; out.gift = { id: p.id, money }; }
      else if (l >= 4 && !D.paint.includes(k)) { D.paint.push(k); out.paint = true; }
      T.child(k, out, first); const Q = G.PORT_RAIL; if (k === Q.friend && !D.port.open && !out.gift && l >= Q.lv) { D.port.open = true; out.lines = [Q.say]; out.ticket = true; }
      const plain = !out.gift && !out.paint && !out.base && !out.ticket && !out.memo, e = D.epi[k]; if (plain && T.wants(k)) { out.lines = G.TOWN_EPI[k].pre; out.epi = true; } else if (plain && T.vows(k) && late[k] !== D.day) { const V = G.TOWN_VOW[k]; out.lines = V.lines; out.vow = V.ttl; } else if (plain && e && first && rnd("later", k, D.day)() < 0.25) out.lines[0] = G.TOWN_EPI[k].pick[e - 1].later;      // 選んだ返事を、おぼえている
      T.save(); return out;
    },
    // 「話したいこと」がある人：「話し相手」になっていて、まだ聞いていない
    wants(k) { return !D.nat.in && !!G.TOWN_EPI[k] && !D.epi[k] && T.lv(k) >= 2; },
    // ===== 町を歩いて出会うもの：2つ目の話・はじき出し・追いかけっこ・返事で残る物（中身は data/townMore.js） =====
    // 「親友」になって、1つ目の話を聞いていれば、1人に1回だけ。「あとで」なら、つぎの日にまた話してくれる
    vows(k) { return !D.nat.in && !!G.TOWN_VOW[k] && !D.vow[k] && !!D.epi[k] && T.lv(k) >= 4; }, vowLate(k) { late[k] = D.day; },
    vowEnd(k, win) { if (!T.vows(k)) return null; const V = G.TOWN_VOW[k], n = T.lv(k); D.vow[k] = win ? 2 : 1; T.like(k, 4); const money = Math.round(500 * MUL[D.rank] / 10) * 10; C.data.money = Math.min(9999999, C.data.money + money); C.data.stat.earned += money; C.save(); T.save(); return { ttl: V.ttl, lines: win ? V.win : V.lose, money, up: T.lv(k) > n ? T.lv(k) : 0 }; },
    // はじき出しに誘っている人。1日に2回まで。相手から勝負が始まることはない。at＝いまの時間に、だれがどこにいるか
    dares(at) { if (D.nat.in || D.day * 3 + D.slot === 0) return []; const n = D.dare && D.dare.d === D.day ? D.dare.k : [], r = rnd("dare", D.day), here = new Set(Object.values(at).flat()); return mix(ALL, r).filter(k => here.has(k) && !n.includes(k)).slice(0, Math.max(0, (rnd("daren", D.day)() < 0.5 ? 1 : 2) - n.length)); },
    darePay: () => Math.round(120 * MUL[D.rank] / 10) * 10, ringSkill: (k) => Math.min(0.85, 0.25 + D.rank * 0.15 + (G.DRIVERS[k].boss ? 0.15 : 0) + (G.PORTFOLK[k] ? 0.1 : 0)),
    // 時間は進まない。負けても、何も失わない
    dareEnd(k, win) { const n = T.lv(k), money = win ? T.darePay() : 0; if (!D.dare || D.dare.d !== D.day) D.dare = { d: D.day, k: [] }; D.dare.k.push(k); T.like(k, 1); if (money) { C.data.money = Math.min(9999999, C.data.money + money); C.data.stat.earned += money; C.save(); } T.save(); return { money, up: T.lv(k) > n ? T.lv(k) : 0 }; },
    // 追いかけっこ：4回に1回ほど。逃げたものの持ち主が、町に出ているとき。place＝持ち主のいる場所
    chase(at) { const k = D.day * 3 + D.slot, r = rnd("chase", k); if (D.nat.in || D.port.in || k < 2 || D.chased === k || T.sunday() || r() > 0.28) return null; const l = G.TOWN_CHASE.map((q, i) => ({ i, place: Object.keys(at).find(p => at[p].includes(q.who)) })).filter(q => q.place && q.place !== "base"); if (!l.length) return null; const q = one(l, r); return Object.assign({ place: q.place }, G.TOWN_CHASE[q.i]); },
    chaseEnd(q) { const n = T.lv(q.who), money = Math.round(150 * MUL[D.rank] / 10) * 10; D.chased = D.day * 3 + D.slot; T.like(q.who, 2); C.data.money = Math.min(9999999, C.data.money + money); C.data.stat.earned += money; C.save(); T.save(); return { money, up: T.lv(q.who) > n ? T.lv(q.who) : 0 }; },
    // 返事で町に残った物 [人, 場所, 形, 名前]
    props: () => Object.keys(G.TOWN_PROP).filter(k => D.epi[k]).map(k => [k, G.TOWN_PROP[k][0], ...G.TOWN_PROP[k][D.epi[k]]]),
    // 返事をする（i は 0 か 1）。どちらを選んでも、仲よくなる
    answer(k, i) { if (!T.wants(k)) return null; const n = T.lv(k); D.epi[k] = i ? 2 : 1; T.like(k, 2); T.save(); return { lines: G.TOWN_EPI[k].pick[i ? 1 : 0].lines, up: T.lv(k) > n ? T.lv(k) : 0 }; },
    // その場所で聞ける立ち話。2人とも顔見知りで、いっしょにいるとき
    chatAt(l) { return D.nat.in ? null : G.TOWN_CHAT.find(q => !D.chat.includes(q.i) && q.who.every(k => l.includes(k) && T.lv(k) >= 1)) || null; },
    heard(i) { if (D.chat.includes(i) || !G.TOWN_CHAT[i]) return; D.chat.push(i); for (const k of G.TOWN_CHAT[i].who) T.like(k, 1); T.save(); },
    // 小学生の主人公への話：学校のこと。小学生と「話し相手」になっていれば、ひみつ基地に誘われる
    child(k, out, first) {
      const B = G.TOWN_BASE_SAY[k], Q = G.TOWN_CHILD[k], r = rnd("child", k, D.day); if (B && !D.base && !out.gift && T.lv(k) >= 2) { D.base = 1; out.lines = [B.ask]; out.base = true; return; }
      if (Q && !out.gift && first && r() < 0.55) out.lines.push(T.season() === 1 ? r() < 0.6 ? Q.s : "" : one(Q.l, r)); if (B && !D.base && !out.gift && T.lv(k) === 1 && r() < 0.4) out.lines.push("…もっと仲よくなったら、ないしょの場所を教えてあげる"); out.lines = out.lines.filter(Boolean);
      const R = out.gift ? null : G.TOWN_SWAP.find(R => !D.swap[R.id] && R.step[0][0] === k); if (R) { D.swap[R.id] = 1; out.lines.push(R.step[0][3]); out.memo = true; }      // 交換の道の、はじめの1人
    },
    // ===== たからもの：いまの時間に、町のどこかで光っている物 { place, id } か { place, mat } =====
    shine() {
      if (D.port.in || D.nat.in) return null; const k = D.day * 3 + D.slot, r = rnd("shine", k), wx = T.sky(), P = SPOT.filter(p => p !== "base"); if (!k || D.got === k || k !== 1 && r() > 0.55) return null; if (k > 1 && D.base < G.TOWN_BASE.length - 1 && r() < 0.45) return { place: one(P, r), mat: one(G.TOWN_STUFF, r) };
      const need = G.TOWN_SWAP.filter(R => D.swap[R.id] === 1 && !T.hold(R.step[0][1])).map(R => G.TOWN_BOX[R.step[0][1]]).filter(b => !b.s || b.s.includes(D.slot)), rn = rnd("want", k); if (need.length && rn() < 0.45) { const b = one(need, rn); return { place: one(b.at, rn), id: b.id }; }      // だれかに頼まれている物は、見つかりやすい
      const l = Object.values(G.TOWN_BOX).filter(b => (!b.sea || b.sea.includes(T.season())) && (!b.s || b.s.includes(D.slot)) && (!b.wx || b.wx === wx)), n = l.filter(b => !D.box[b.id]), rare = n.filter(b => b.wx || b.sea || b.s), b = one(rare.length && r() < 0.5 ? rare : n.length && r() < 0.85 ? n : l, r); return { place: one(b.at, r), id: b.id };
    },
    pick() { const q = T.shine(); if (!q) return null; D.got = D.day * 3 + D.slot; const was = T.boxed(); if (q.mat) D.mat++; else { q.first = !D.box[q.id]; D.box[q.id] = (D.box[q.id] || 0) + 1; } q.all = !was && T.boxed(); T.save(); return q; },
    boxed: () => Object.keys(G.TOWN_BOX).every(k => D.box[k]),
    // ===== 物々交換 → 宝の地図 → 掘る =====
    hold: (id) => G.TOWN_BOX[id] ? Math.max(0, (D.box[id] || 0) - (D.used[id] || 0)) : 0,
    // いま進んでいる交換。R＝道 n＝何人めか who・want・give ok＝いま交換できる lv＝もっと仲よくなる必要がある
    swaps() { return G.TOWN_SWAP.filter(R => D.swap[R.id] >= 1 && D.swap[R.id] <= R.step.length).map(R => { const n = D.swap[R.id] - 1, [who, want, give, ask] = R.step[n], have = n > 0 || T.hold(want) > 0, lv = give === "tmap" && T.lv(who) < 2; return { R, n, who, want, give, ask, have, lv, ok: have && !lv }; }); },
    swap(id) { const q = T.swaps().find(q => q.R.id === id); if (!q || !q.ok) return null; if (!q.n) D.used[q.want] = (D.used[q.want] || 0) + 1; D.swap[id]++; T.like(q.who, 1); T.save(); return Object.assign({ say: q.R.step[q.n][4] }, q); },
    maps: () => G.TOWN_SWAP.filter(R => D.swap[R.id] === R.step.length + 1), canDig: () => T.maps().length > 0 && D.dug !== D.day * 3 + D.slot,
    // 掘る：1つの時間に1回だけ。地図と、場所も時間も合っていれば、部品が出る
    dig(p) { if (!T.canDig()) return null; D.dug = D.day * 3 + D.slot; const R = T.maps().find(R => R.dig[0] === p && R.dig[1] === D.slot); if (R) { D.swap[R.id]++; if (!C.data.parts.includes(R.part)) C.data.parts.push(R.part); C.save(); } const near = !R && T.maps().some(R => R.dig[0] === p); T.save(); return R ? { R } : { ng: near ? "場所は、合っている気がする。…時間が、ちがうのかも" : one(G.TOWN_DIG_NG, rnd("dig", D.dug)) }; },
    // ===== ひみつ基地 =====
    build() { const B = G.TOWN_BASE[D.base]; if (!B || !B.n || D.mat < B.n) return false; D.mat -= B.n; D.base++; const full = !G.TOWN_BASE[D.base].n; if (full) T.deco("flag"); T.save(); return { full }; },
    dups: () => Object.keys(G.DECO).reduce((s, k) => s + (G.DECO[k].w ? Math.max(0, (D.deco[k] || 0) - 1) : 0), 0), lack: () => Object.keys(G.DECO).filter(k => G.DECO[k].w && !D.deco[k]),
    // だぶった飾り2つを、持っていない飾り1つと取りかえる
    trade() { const l = T.lack(); if (T.dups() < 2 || !l.length) return null; let n = 2; while (n) { const k = Object.keys(D.deco).filter(k => G.DECO[k].w).sort((a, b) => D.deco[b] - D.deco[a])[0]; D.deco[k]--; n--; } const id = one(l, rnd("trade", D.day, T.dups(), l.length)); T.deco(id); T.save(); return id; },
    deco(id) { const first = !D.deco[id]; D.deco[id] = (D.deco[id] || 0) + 1; return first; },
    // ===== 駄菓子屋 =====
    spend(n) { if (C.data.money < n) return false; C.data.money -= n; C.save(); return true; },
    gacha() { if (!T.spend(G.CANDY.gacha)) return null; const l = Object.values(G.DECO).filter(d => d.w); let x = rnd("gacha", D.gn++)() * l.reduce((s, d) => s + d.w, 0); const d = l.find(d => (x -= d.w) < 0) || l[0], first = T.deco(d.id); T.save(); return { id: d.id, first }; },
    // くじ：大当たり＝持っていない飾り 当たり＝おもちゃ もう1本＝ただでもう1回
    kuji() { if (!T.spend(G.CANDY.kuji)) return null; const r = rnd("kuji", D.kn++), x = r(), o = { again: x >= 0.38 && x < 0.52 }; if (x < 0.06) { o.deco = one(T.lack().length ? T.lack() : ["crown"], r); T.deco(o.deco); } else if (x < 0.38) { o.toy = one(Object.keys(G.TOYS), r); T.toy(o.toy); } else if (o.again) { C.data.money += G.CANDY.kuji; C.save(); } T.save(); return o; },
    toy(id) { D.toys[id] = Math.min(99, (D.toys[id] || 0) + 1); if (!D.pocket) D.pocket = id; }, buyToy(id) { if (!G.TOYS[id] || !T.spend(G.CANDY.toy)) return false; T.toy(id); T.save(); return true; }, pack(id) { D.pocket = D.toys[id] ? id : ""; T.save(); },
    // ===== 祭りの出店：季節の行事の日の、昼と夕方 =====
    // 地図で光らせる場所。big＝イベント（光の柱）。大会の時間は、大会だけ。何もない時間は、草レースの場所をうすく（big＝false）
    //   宝の地図の場所は、自分で探すものなので、ここには入れない
    hot(n) {
      const l = Object.keys(n.races), out = (a, big) => [...new Set(a)].map(place => ({ place, big })), cup = l.filter(p => n.races[p].name || n.races[p].nat != null); if (D.nat.in) return cup.length ? out(cup, true) : out(["gate"], false);
      if (T.natGo()) return out(["station"], true); if (cup.length) return out(cup, true);
      const a = l.filter(p => n.races[p].ev || n.races[p].bro || n.races[p].kid); for (const p in n.jobs) if (n.jobs[p].rush) a.push(p); if (n.live && n.live.sale) a.push("shop"); if (T.stalls()) a.push(T.stalls()); if (!D.port.in && D.port.open && !D.port.n) a.push("station");
      for (const q of T.swaps()) if (q.ok) for (const p in n.at) if (n.at[p].includes(q.who)) a.push(p); return a.length ? out(a, true) : out(l, false);
    },
    stalls() { return !D.port.in && !D.nat.in && T.agenda(D.day) === "season" && D.slot ? T.evPlace(D.day, "season") : null; }, left: (k) => G.STALL_MAX - (D.stall && D.stall.d === D.day && D.stall.n[k] || 0),
    stallIn(k) { if (!T.stalls() || T.left(k) < 1 || !T.spend(G.STALL_COST)) return false; if (!D.stall || D.stall.d !== D.day) D.stall = { d: D.day, n: {} }; D.stall.n[k] = (D.stall.n[k] || 0) + 1; T.save(); return true; },
    stallEnd(k, hits) { const S = G.TOWN_STALL[k], o = { hits }; if (hits > 2 && !D.deco[S.prize]) { o.deco = S.prize; T.deco(o.deco); } else if (hits > 1) { const r = rnd("stall", k, D.day, D.stall.n[k]); o.toy = one(Object.keys(G.TOYS), r); T.toy(o.toy); if (hits > 2) T.toy(o.toy); o.n = hits > 2 ? 2 : 1; } T.save(); return o; },
    // ===== 近所のお兄ちゃん：週に1日、昼と夕方。イベントや大会のない日に来る =====
    bro(d, s) {
      const w = Math.floor(d / 7), Q = G.TOWN_BRO, r = rnd("bro", w), x = r(); if (!s || w < 1 || D.loan || D.bro.w === w || w > 1 && x > 0.7) return null; const l = [1, 2, 3, 4, 5].filter(i => !T.agenda(w * 7 + i)), day = one(l, r); if (d % 7 !== day) return null;
      const gifts = WHO.map(k => G.TOWNFOLK[k].gift), all = G.PARTS.filter(p => p.price >= 2400 && !C.data.parts.includes(p.id) && !gifts.includes(p.id)), top = all.filter(p => p.lg > C.stock()), p = one(top.length ? top : all, r); return p ? { who: Q.who, id: p.id, place: one(Q.at, r), call: one(Q.show, r), last3: D.bro.n % Q.keep === Q.keep - 1 } : null;
    },
    // 借りた部品は、次の大会（日曜）が終わった月曜の朝に返す
    giveBack() { const l = D.loan; if (!l || D.day < l.d) return; D.loan = null; T.returned = l.id; if (C.free || !C.data) return; const q = C.data; q.parts = q.parts.filter(p => p !== l.id); for (const c of [...q.cars, ...q.sets]) if (c) for (const k in c.parts) if (c.parts[k] === l.id) delete c.parts[k]; C.save(); }, returned: "",
    like(k, n) { D.f[k] = Math.min(99, (D.f[k] || 0) + n); },
    // 次の大会のヒント：コースの路面と天気から
    hint() { const c = T.nextCup(), d = G.courseOf(c.course), k = d.wx === "rain" ? "wet" : /snow|ice|deep/.test(d.surf) ? "snow" : /dirt|mud|grass|sand/.test(d.surf) ? "loose" : "hard", H = G.TOWN_HINT[k]; return `${c.name}は、${G.TOWN[c.place].jp}だよね。${H[1]}なら「${G.part(H[0]).jp}」が合うと思う`; },
    // 塗装：親友になった人の色
    hue: (k) => { const F = G.DRIVERS[k].face, a = G.RIVALS[k] ? G.RIVALS[k].color : F.shirt, c = /^#(f[0-9a-f]){3}$|^#ffffff$/i.test(a) ? F.ac : a; return /^#[0-9a-f]{6}$/i.test(c) ? c : F.hair; }, paints: () => D ? D.paint.map(k => [k, T.hue(k)]).concat(D.sea.map(i => ["#" + i, G.TOWN_SEASON[i].hue]), T.boxed() ? [["box", G.BOX_PAINT.hue]] : [], T.natWon() ? [["nat", G.NAT.hue]] : []) : [],
    // ===== レースの組み立て =====
    // R＝now().races の1つ、または ひと勝負 { type:"duel", spar:1, who:[だれ], course, place }
    event(R, seed) {
      const nt = R.nat != null, cup = R.name && !nt ? 1 : 0, lv = R.port || nt ? Math.min(LAST, D.rank + 1) : D.rank, A0 = G.LEAGUES[D.rank], B0 = G.LEAGUES[lv], mx = nt ? [0.5, 0.65, 0.8][R.nat] : 0.5, L = R.port || nt ? { car: A0.car + (B0.car - A0.car) * mx, skill: A0.skill + (B0.skill - A0.skill) * mx, mood: B0.mood } : B0, me = C.car(), sl = Math.min(10, (nt ? D.nat.sl * 1.5 : R.port ? D.port.sl * 1.5 : cup ? D.lost * (R.final || R.heat ? 2 : 1.5) : D.slack) * (lv === 0 ? 2 : 1)), r = rnd("ev", D.day, D.slot, R.place, R.who.join()), used = [me.id], add = nt ? NAT_ADD[R.nat] + (D.rank === LAST ? 0.004 : 0) : R.port ? (D.rank === LAST ? 0.004 : 0) : R.final ? 0 : cup ? -0.004 : -0.01;
      const riv = (k, i) => { const X = G.DRIVERS[k], B = G.RIVALS[k], cars = B ? [B.car] : X.car, id = cars.find(c => !used.includes(c)), car = id == null ? cars[0] : id, twin = id == null; used.push(car); return { id: car, drv: k, color: B ? B.color : twin ? ["#c30f18", "#1f3d9a", "#1c8a45", "#e8b81e", "#7a3cae"][i % 5] : null, name: X.jp, spec: homeSpec(G.specOf(car, null, L.car + add - sl * 0.022), nt && X.home), ai: { type: X.type || B.type, drv: k, err: sl * 0.09, skill: Math.min(0.99, L.skill + add + (r() - 0.5) * 0.05 + (X.sk || 0) + (B && R.final ? 0.03 : 0) + (nt && X.king ? 0.02 : 0)), mood: L.mood * Math.max(0.2, 1 - sl * 0.1) } }; };
      const o = { type: R.type, course: R.course, laps: 3, seed, me: { id: me.id, spec: C.spec(), color: me.color || null, name: "あなた", parts: C.looks(me) }, rivals: R.who.map(riv), grid: R.grid, town: { cup, final: !!R.final, heat: !!R.heat, spar: !!R.spar, place: R.place, vow: R.vow || "", name: R.name || "", port: !!R.port, nat: nt ? R.nat : null } };
      const E = R.ev; if (E) {
        o.town.ev = E; o.town.to = R.to; if (R.type === "last") Object.assign(o, { last: G.TOWN_LAST, laps: 99 }); if (R.team) { o.me.team = 0; o.rivals.forEach((q, i) => { q.team = R.team[i]; }); }
        // 同じマシン：会場で借りた1車種。部品も調整もなし。色だけがちがう
        if (E.rule === "same") { const id = rnd("rent", D.day)() * G.CARS.length | 0; o.me = { rent: 1, id, spec: G.specOf(id), color: "#c30f18", name: "あなた", parts: {} }; o.rivals.forEach((q, i) => { q.id = id; q.spec = G.specOf(id, null, 1 - sl * 0.022); q.ai.skill -= 0.04; q.color = ["#1f3d9a", "#1c8a45", "#e8b81e", "#7a3cae", "#f2f2ef"][i]; }); }
      }
      if (D.pocket && R.type !== "time" && !(E && E.rule === "same")) o.me.item = G.TOYS[D.pocket].item; if (R.bro) { o.town.bro = R.bro; o.town.last3 = R.last3; o.town.call = R.call; }
      if (R.type === "time") return Object.assign(o, { noItems: true, times: C.times(lv, G.recId ? R.course.split("~")[0] : R.course, sl) }); if (R.type === "drag") o.laps = 1; if (R.kid) { o.dmg = 1.6; for (const q of o.rivals) q.ai.mood = Math.max(q.ai.mood, 1.4 * Math.max(0.2, 1 - sl * 0.1)); o.town.kid = R.kid; o.town.call = R.call; }
      if (R.type === "duel") { const X = G.DRIVERS[R.who[0]], B = G.RIVALS[R.who[0]] || X.away && X; o.who = { key: R.who[0], jp: X.jp, win: B ? B.win : X.say.hit, lose: B ? B.lose : X.say.lose }; } if (R.bro) Object.assign(o.who, { win: G.TOWN_BRO.lose, lose: R.last3 ? G.TOWN_BRO.win3 : G.TOWN_BRO.win }); return o;
    },
    // ===== 仕事の組み立て =====
    pay: (g, rush) => Math.round(G.TOWN_JOB_PAY[g] * MUL[D.rank] * (rush ? 2 : 1) * (D.port.in ? G.PORT_RAIL.job : 1) / 10) * 10,
    jobEvent(J, seed) { const me = C.car(), r = rnd("work", D.day, D.slot, J.place); return { type: "job", course: J.course, laps: 1, seed, noItems: true, me: { id: me.id, spec: C.spec(), color: me.color || null, name: "あなた", parts: C.looks(me) }, rivals: [], work: { kind: J.kind, seed: 1 + Math.floor(r() * 1e6) }, town: { job: J, place: J.place } }; },
    // w＝終わった仕事（sim/job.js）、t＝かかった秒数
    jobDone(o, w, t) { const k = o.town.job.who, g = w.grade(), fast = g > 0 && t <= w.quick, base = T.pay(g, o.town.job.rush), kb = fast ? Math.round(base * 0.15 / 10) * 10 : 0, a = T.lv(k); T.like(k, o.town.job.rush ? 4 : 2); if (o.town.job.rush && D.ev) D.ev.done = true; D.job = k; C.data.money = Math.min(9999999, C.data.money + base + kb); C.data.stat.earned += base + kb; C.save(); T.pass(1); return { grade: g, base, kb, ups: T.lv(k) > a ? [[k, T.lv(k)]] : [] }; },
    // 組の点：{ list: [{ t: 組, p: 点, who }]（多い順）, pl: 自分の組の順位 }。同じ点なら、いちばん前の車がいる組が上
    score(o, all) { const l = {}; for (const x of all.slice().sort((a, b) => a.rank - b.rank)) { const q = l[x.team] = l[x.team] || { t: x.team, p: 0, best: x.rank, who: [] }; q.p += G.TEAM_POINT[x.rank]; q.who.push(x.drv || ""); } const list = Object.values(l).sort((a, b) => b.p - a.p || a.best - b.best); return { list, pl: list.findIndex(q => q.t === 0) }; },
    // 全国大会の1つの組が終わった：3位までなら次へ。決勝なら順位を残す
    natDone(st, r, all, m) {
      const N = D.nat, y = natY(D.day), X = T.natCast(y), ok = st < 2 ? m > 0 : r.rank === 0, was = T.natWon(), who = (all || []).filter(x => x.drv).sort((a, b) => a.rank - b.rank).map(x => x.drv).concat(st ? [...N.who, ...(st === 1 ? X.b : X.c)] : X.a).filter((k, i, l) => l.indexOf(k) === i), fans = T.natNow(D.day, st).at.stand, go = st < 2 ? who.slice(0, ok ? 2 : 3) : [], other = st === 0 ? X.b : st === 1 ? X.c : [], top = st === 2 ? ok ? null : who[0] : null;
      if (st < 2 && ok) { N.pl = r.rank; N.who = go; } else { N.out = true; N.who = []; N.log.push({ y, p: st === 2 ? r.rank : 10 + st }); N.sl = ok ? Math.max(0, N.sl - 4) : Math.min(10, N.sl + 2); }
      return { st, ok, go, other, top, fans, first: st === 2 && ok && !was, won: T.natWon() };
    },
    // ===== 町のランキング =====
    //   自分より上の人に勝つほど、点が多く増える。負けると減る。ほかの人の点も、いっしょに走れば動き、週ごとにも少し動く
    //   町の36人。港町へ行ったあとは、港町の8人も入る
    ranking() {
      const w = Math.floor(D.day / 7), base = (l, lo, hi) => l.map(k => [k, (G.DRIVERS[k].sk || 0) * 9 + rnd("rank", k)()]).sort((a, b) => a[1] - b[1]).forEach(([k], i, m) => { P[k] = lo + (hi - lo) * i / Math.max(1, m.length - 1); }), P = {};
      base(WHO.filter(k => !BOSS.includes(k)), 800, 1700); if (D.port.n) base(PORTER, 1000, 1620);
      if (P.hayate) P.hayate = 1640;      // 山の名人は、上のほうに固定
      const l = Object.keys(P).map(k => ({ k, pt: Math.round(P[k] + (D.rk.d[k] || 0) + (rnd("form", k, w)() - 0.5) * 24) })); BOSS.forEach((k, i) => l.push({ k, pt: RK_TOP[i] + (D.rk.d[k] || 0) })); l.push({ k: "me", pt: D.rk.me, me: true });
      return l.sort((a, b) => b.pt - a.pt || (b.me ? 1 : 0) - (a.me ? 1 : 0)).map((q, i) => Object.assign(q, { p: i + 1 }));
    },
    // レースの順位で点を動かす。top＝町の大会の決勝で勝った相手（その人より、かならず上に出る）
    ranked(all, top) {
      const a = T.ranking(), at = (l) => l.find(x => x.me).p, pt = {}, q = []; for (const x of a) pt[x.k] = x.pt; for (const x of all || []) { const k = x.human ? "me" : x.drv; if (k in pt) q.push([k, x.rank]); } if (q.length < 2 || !q.some(x => x[0] === "me")) return null;
      const up = D.rank * 60, low = D.champ ? RK_TOP[LAST] - 150 : D.rank ? RK_TOP[D.rank - 1] - 100 : 700, eff = (k) => pt[k] + (k === "me" ? 0 : up);      // up＝段が上がると、相手の車も速くなる分 low＝大会で勝った所からは、大きく落ちない
      for (const [k, r] of q) { let s = 0; for (const [j, z] of q) if (j !== k) s += (r < z ? 1 : 0) - 1 / (1 + Math.pow(10, (eff(j) - eff(k)) / 400)); const g = s / Math.max(2, q.length - 1); if (k === "me") D.rk.me = Math.max(low, Math.min(2400, Math.round(D.rk.me + g * (g < 0 ? 24 : 44)))); else D.rk.d[k] = Math.max(-RK_MAX, Math.min(RK_MAX, Math.round((D.rk.d[k] || 0) + g * 16))); }
      { const d = {}; for (const k of ALL) if (D.rk.d[k]) d[k] = D.rk.d[k]; D.rk.d = d; }      // 読み直したときと、同じ形にそろえる
      if (top) { const l = T.ranking().filter(x => !x.me), b = top === BOSS[LAST] ? l[0] : l.find(x => x.k === top);      /* いちばん上の大会で勝てば、町で1位 */ D.rk.me = Math.max(D.rk.me, b.pt + 3); }
      const b = T.ranking(), from = at(a), to = at(b), was = new Set(a.slice(0, from - 1).map(x => x.k)); D.rk.up = from - to; return { from, to, n: b.length, pt: D.rk.me, d: D.rk.me - pt.me, past: b.slice(to).filter(x => was.has(x.k)).map(x => x.k), next: to > 1 ? b[to - 2] : null };
    },
    // 終わったレースの記録。all＝全員の成績（大会の点に使う）
    finish(o, r, all) {
      const t = o.town, E = t.ev, tm = E && o.me.team === 0 ? T.score(o, all) : null, m = tm ? tm.pl === 0 ? 3 : tm.pl === 1 && tm.list.length > 2 ? 2 : 0 : C.judge(o, r), mul = MUL[D.rank], big = E ? E.kind === "season" ? 2.5 : E.id === "away" ? 2 : E.kind === "story" ? 1.2 : 1.6 : t.nat != null ? G.NAT.prize[t.nat] : t.final ? 5 : t.heat ? 1 : t.cup ? 2.4 : (t.spar && !(t.port && t.kid) ? 0.45 : 1) * (t.port ? G.PORT_RAIL.prize : 1), base = Math.round(G.TOWN_PRIZE[3 - m] * mul * big / 10) * 10, kb = Math.round(Math.min(12, r.kos) * 25 * mul / 10) * 10, ups = [], was = D.rank, champ0 = D.champ;
      const S = E && E.kind === "story" ? G.TOWN_STORY[E.id] : null; for (const v of o.rivals) { if (!ALL.includes(v.drv)) continue; const a = T.lv(v.drv); T.like(v.drv, S && S.who.includes(v.drv) ? 4 : t.spar || t.cup || E ? 2 : 1); if (T.lv(v.drv) > a) ups.push([v.drv, T.lv(v.drv)]); }
      const rank = o.type === "time" ? null : T.ranked(all, t.cup && t.final && m === 3 ? BOSS[D.rank] : ""), evr = E ? { tm, story: null, paint: null } : null, had = D.port.open, ticket = () => { D.port.open = true; }; if (E) {
        if (D.ev) D.ev.done = true; if (S) { if (!D.story.includes(S.i)) D.story.push(S.i); const pos = (k) => { const x = (all || []).find(x => x.drv === k); return x ? x.rank : 9; }; evr.story = (pos(S.who[0]) < pos(S.who[1]) ? S.a : S.b).concat(r.rank === 0 ? S.me : []); }
        if (E.kind === "season" && m && !D.sea.includes(+E.id)) { D.sea.push(+E.id); evr.paint = G.TOWN_SEASON[E.id]; } if (E.id === "away" && m && o.rivals[0].drv === "daigo") ticket(); if (E.id === "away" && m) D.away[o.rivals[0].drv] = (D.away[o.rivals[0].drv] || 0) + 1;
      }
      if (o.me.item && D.pocket) { const k = D.pocket; if (--D.toys[k] <= 0) { delete D.toys[k]; D.pocket = ""; } }      // ポケットのおもちゃは、1レースで使いきり
      let lend = null; if (t.bro) { D.bro.w = Math.floor(D.day / 7); if (m) { D.bro.n++; if (!C.data.parts.includes(t.bro)) C.data.parts.push(t.bro); lend = { id: t.bro, keep: !!t.last3 }; if (!t.last3) D.loan = { id: t.bro, d: (D.bro.w + 1) * 7 }; } }
      let next = null, ntr = null; const rep0 = T.rep(); if (t.nat != null) ntr = T.natDone(t.nat, r, all, m); else if (t.heat) {
        // 予選：3位までなら、昼の決勝へ。負けたら、この大会はここで終わり
        const X = T.groups(D.day), ok = m > 0, who = (all || []).filter(x => x.drv).sort((a, b) => a.rank - b.rank).map(x => x.drv).concat(X.a).filter((k, i, l) => l.indexOf(k) === i).slice(0, ok ? 2 : 3); D.heat = { d: D.day, ok, pl: Math.min(5, r.rank), who }; if (!ok) { D.cup.push({ d: D.day, m: 0, h: 1 }); D.lost = Math.min(10, D.lost + 1); } next = { ok, who, go: X.go };
      } else if (t.cup) { D.cup.push({ d: D.day, m }); if (!t.final) for (const x of all || []) if (x.drv) D.pts[x.drv] = (D.pts[x.drv] || 0) + Math.max(0, 6 - x.rank); if (m === 3) { D.lost = 0; ticket(); } else D.lost = Math.min(10, D.lost + 1); if (t.final && m === 3) { if (D.rank < LAST) { D.rank++; D.slack = 0; } else D.champ = true; } }
      else if (t.port) { if (r.rank === 0) D.port.w++; D.port.sl = m ? Math.max(0, D.port.sl - (m === 3 ? 2 : 1)) : Math.min(10, D.port.sl + 1); } else if (!t.spar && !E) D.slack = m ? Math.max(0, D.slack - (m === 3 ? 2 : 1)) : Math.min(10, D.slack + 1);
      C.data.money = Math.min(9999999, C.data.money + base + kb); C.data.stat.races++; C.data.stat.kos += r.kos; C.data.stat.earned += base + kb; C.save(); T.pass(1); const vow = t.vow ? T.vowEnd(t.vow, r.rank === 0) : null; return { medal: m, rank, vow, base, kb, ups, next, nat: ntr, rep: !rep0 && !ntr && T.rep(), lend, ev: evr, up: D.rank > was, ticket: D.port.open && !had, champ: D.champ && !champ0 };
    },
  };
  // お店に並ぶ品：町の進みで増える。前の版のキャリアで先に進んでいた記録は、その段のまま
  C.stock = () => { if (C.free) return LAST; if (!D) T.load(); return Math.max(C.league(), D ? D.rank : 0); };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
