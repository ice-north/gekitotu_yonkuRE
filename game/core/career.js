// game/core/career.js - マシンと部品の記録と、大会（リーグ）の組み立て（画面には触らない）
//   ストーリーの記録は3つまで持てる（at＝いま使っている番号。1つめは、前からある記録の名前のまま）
//   記録は2つ。ストーリー用（お金をためて集める）と、フリー大会用（全マシン・全部品がそろい、どの大会にも出られる）。mode() で切り替える
(function (G) {
  const KEY = "gekitotu_re2_v1", FKEY = "gekitotu_re2_free_v1", NKEY = "gekitotu_re2_net_v1", N = 6, MAX = 9999999; let D = null, S0 = null, F0 = null, N0 = null, free = false, net = false;      // D＝いま使う方の記録 S0＝ストーリー F0＝フリー大会
  G.TEST = true;      // ガレージのテスト用ボタン（お金最大・データリセット）。公開するときは false にする
  const store = () => { try { return localStorage; } catch (e) { return null; } };
  const SKEY = "gekitotu.slot", SLOTS = 3, tail = (i) => i ? "_d" + (i + 1) : ""; let at = (() => { try { const n = +store().getItem(SKEY); return Number.isInteger(n) && n > 0 && n < SLOTS ? n : 0; } catch (e) { return 0; } })(); const key = () => net ? NKEY : free ? FKEY : KEY + tail(at);
  const evId = (l, e) => l + "-" + e, num = (v, a, b, d) => typeof v === "number" && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  // 売るのをやめた部品（前の電子装備）：持っていた記録は、買ったときの値段で引き取る
  const GONE = { a4: 1200, a1: 1500, a2: 2600, a3: 3600 }, refund = (l) => Array.isArray(l) ? Object.keys(GONE).reduce((s, k) => s + (l.includes(k) ? GONE[k] : 0), 0) : 0;
  // 読み込んだ記録を確かめる。おかしい所は捨てて、続けられる形に直す
  function clean(q) {
    if (!q || q.v !== 1 || !Array.isArray(q.cars)) return null; const own = [], seen = {};
    const parts = (Array.isArray(q.parts) ? q.parts : []).filter((p, i, a) => G.part(p) && a.indexOf(p) === i);
    for (const c of q.cars) { if (!c || !Number.isInteger(c.id) || !G.CARS[c.id] || seen[c.id]) continue; seen[c.id] = 1; const s = G.newSetup(); for (const k of G.SLOTS) { const p = c.parts && c.parts[k.id]; if (parts.includes(p) && G.part(p).slot === k.id) s.parts[k.id] = p; } for (const t of G.TUNES) s.tune[t.id] = Math.round(num(c.tune && c.tune[t.id], -2, 2, 0)); own.push({ id: c.id, color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "", parts: s.parts, tune: s.tune }); const o = own[own.length - 1]; for (const k of ["deco", "seal"]) if (G.DECO && G.DECO[c[k]] && !!G.DECO[c[k]].seal === (k === "seal")) o[k] = c[k]; }
    if (!own.length) return null; const medals = {}, best = {}; G.LEAGUES.forEach((L, l) => L.ev.forEach((_, e) => { const k = evId(l, e), m = q.medals && q.medals[k], b = q.best && q.best[k]; if ([1, 2, 3].includes(m)) medals[k] = m; if (typeof b === "number" && b > 5 && b < 9999) best[k] = b; }));
    const st = q.stat || {}; return { v: 1, money: Math.min(MAX, Math.round(num(q.money, 0, MAX, 0)) + refund(q.parts)), active: Math.round(num(q.active, 0, own.length - 1, 0)), cars: own, parts, medals, best, stat: { races: num(st.races, 0, 1e6, 0), kos: num(st.kos, 0, 1e6, 0), earned: num(st.earned, 0, 1e9, 0) }, champ: !!q.champ, sold: Number.isInteger(q.sold) ? q.sold : -1, lost: (() => { const o = {}; G.LEAGUES.forEach((L, l) => { L.ev.forEach((_, e) => { const k = evId(l, e), v = q.lost && q.lost[k]; if (Number.isInteger(v) && v > 0) o[k] = Math.min(10, v); }); }); return o; })(), sets: [0, 1, 2].map(i => { const s = Array.isArray(q.sets) && q.sets[i]; if (!s || typeof s !== "object") return null; const o = G.newSetup(); for (const k of G.SLOTS) { const p = s.parts && s.parts[k.id]; if (parts.includes(p) && G.part(p).slot === k.id) o.parts[k.id] = p; } for (const t of G.TUNES) o.tune[t.id] = Math.round(num(s.tune && s.tune[t.id], -2, 2, 0)); return o; }) };
  }
  const read = (s, k) => { try { return clean(JSON.parse(s.getItem(k))); } catch (e) { return null; } }, put = (q) => { D = q; if (net) N0 = q; else if (free) F0 = q; else S0 = q; return q; };
  // フリー大会の記録を、全マシン・全部品がそろった形にする。はじめて作るときは、いまのマシンの組み立て・メダル・自己ベストを引き継ぐ
  function stockUp(q) {
    const c = JSON.parse(JSON.stringify(q || S0 || { v: 1, active: 0, cars: [Object.assign({ id: 18, color: "" }, G.newSetup())], medals: {}, best: {} })), on = c.cars[c.active].id;
    const tre = new Set(); for (let i = 0; i < SLOTS; i++) { const z = C.peek(i); if (z && z.parts) for (const p of z.parts) tre.add(p); }
    c.parts = G.PARTS.filter(p => p.lg < 9 || S0 && S0.parts.includes(p.id) || tre.has(p.id)).map(p => p.id);      /* 宝の地図の部品は、ストーリーで見つけた物だけ */ c.cars = G.CARS.map((_, i) => c.cars.find(x => x.id === i) || Object.assign({ id: i, color: "" }, G.newSetup())); c.active = on; if (!q) c.stat = null; return clean(c);
  }
  // オンライン対戦用：全マシンと、お店の全部品。ストーリーの宝物は入れない（付いていた物も clean で外れる）
  function netUp(q) {
    const c = JSON.parse(JSON.stringify(q || { v: 1, money: 0, active: 18, cars: [], medals: {}, best: {} })); if (!Array.isArray(c.cars)) c.cars = []; const on = c.cars[c.active] ? c.cars[c.active].id : 18;
    c.parts = G.PARTS.filter(p => !p.solo).map(p => p.id); c.cars = G.CARS.map((_, i) => c.cars.find(x => x && x.id === i) || Object.assign({ id: i, color: "" }, G.newSetup())); c.active = on; return clean(c);
  }
  const all = (d, l) => !!d && G.LEAGUES[l].ev.every((_, e) => d.medals[evId(l, e)] > 0), won = (l) => all(F0, l) || all(S0, l);      // その大会の、全種目でメダルを取ったか
  const C = G.career = {
    get data() { return D; }, get free() { return free; }, get net() { return net; }, evId, full: (l) => all(D, l),
    // どちらの記録を使うか
    //   f＝false ストーリー true フリー大会 "net" オンライン対戦
    mode(f) { if (!S0 && !F0) C.load(); net = f === "net"; free = !!f; if (net) { const s = store(); D = N0 = netUp(N0 || s && read(s, NKEY)); C.save(); return D; } if (free) F0 = stockUp(F0); D = free ? F0 : S0; if (free) C.save(); return D; },
    load() { const s = store(); if (s) { S0 = read(s, KEY + tail(at)); F0 = read(s, FKEY); if (net) return D = N0; if (free) F0 = stockUp(F0); D = free ? F0 : S0; } return D; },
        save() { const s = store(); try { if (s) s.setItem(key(), JSON.stringify(D)); return true; } catch (e) { return false; } },
    set(q) { return put(clean(q)); },
    // ===== ストーリーの3つの記録 =====
    SLOTS, get slot() { return at; }, tail: () => tail(at), tailOf: tail,
    // のぞくだけ。null＝空き {bad}＝こわれていて読めない
    peek(i) { const s = store(); let t = null; try { t = s && s.getItem(KEY + tail(i)); } catch (e) { /* 読めない環境 */ } if (!t) return i === at && S0 || null; return read(s, KEY + tail(i)) || { bad: true }; },
    pick(i) { if (!(i >= 0 && i < SLOTS)) return false; free = net = false; at = i; S0 = D = null; const s = store(); try { if (s) s.setItem(SKEY, String(i)); } catch (e) { /* 覚えられなくても遊べる */ } C.load(); return true; },
    // 1つだけ消す。ほかの番号と、フリー大会の記録には触らない
    drop(i) { const s = store(); try { if (s) s.removeItem(KEY + tail(i)); } catch (e) { return false; } if (i === at) { S0 = null; if (!free) D = null; } return true; },
    fresh(id) { free = false; put({ v: 1, money: 500, active: 0, cars: [Object.assign({ id, color: "" }, G.newSetup())], parts: [], medals: {}, best: {}, stat: { races: 0, kos: 0, earned: 0 }, champ: false, sold: -1, lost: {}, sets: [null, null, null] }); C.save(); return D; },
    // テスト用。wipe は、いま使っている方の記録だけを消す
    rich() { D.money = MAX; C.save(); }, wipe() { put(null); const s = store(); try { if (s) s.removeItem(key()); if (free) { const c = S0; S0 = null; F0 = stockUp(null); S0 = c; D = F0; C.save(); } return true; } catch (e) { return false; } },
    // 見た目に出る物：部品と、屋根の飾り・ドアのシール
    looks(c) { c = c || C.car(); return Object.assign({}, c.parts, c.deco ? { deco: c.deco } : null, c.seal ? { seal: c.seal } : null); }, dress(id) { const c = C.car(), k = G.DECO[id].seal ? "seal" : "deco"; if (c[k] === id) delete c[k]; else c[k] = id; C.save(); },
    car() { return D.cars[D.active]; }, spec(c) { c = c || C.car(); return G.specOf(c.id, c); },
    // ===== 進みぐあい =====
    medal: (l, e) => D.medals[evId(l, e)] || 0,                    // 3=金 2=銀 1=銅
    cleared: (l) => C.medal(l, G.LEAGUES[l].ev.length - 1) > 0,
    gold: () => won(4),                                 // 金の車体色を使えるか
    SIDE: G.LEAGUES.findIndex(L => L.side), silver: () => won(C.SIDE),      // 銀の車体色を使えるか
    stock: () => C.league(),                                          // お店に並ぶ段。町の進み（town.js）が先なら、そちらに合わせる
    league() { let l = 0; while (l < C.SIDE - 1 && (free ? C.full(l) : C.cleared(l))) l++; return l; },      // 本編の進みぐあい（別の大会は数えない）
    RULES: G.LEAGUES.findIndex(L => L.rules), chrome: () => won(C.RULES),      // 黒いメッキの車体色を使えるか
    rule: (l, e) => G.LEAGUES[l].ev[e][4] || null,
    // いまの車で条件に合うか。合えば ""、合わなければわけ。部品なしのレースは、部品を外した状態で走る（付けたままでよい）
    unfit(l, e, c) { const R = C.rule(l, e); c = c || C.car(); if (!R) return ""; if (!G.ruleCar(R, c.id)) return "car"; const p = Object.values(c.parts); if (R.parts && p.length > R.parts) return "parts"; if (R.cost && p.reduce((s, i) => s + G.part(i).price, 0) > R.cost) return "cost"; return ""; },
    // 同じ種目で負けるたびに、相手が少しゆるむ（10回まで）。メダルを取ると元にもどる
    slack: (l, e) => Math.min(10, (D.lost || {})[evId(l, e)] || 0),
    // 条件に合う、持っているマシン
    fitCars: (l, e) => D.cars.filter(c => G.ruleCar(C.rule(l, e), c.id)).map(c => c.id),
    can: (l) => free || !!G.LEAGUES[l].side || l <= C.league(),               // その大会に出られるか
    level(l, e) { const v = G.LEAGUES[l].ev[e][3]; return v == null ? l : v; },      // 相手の強さ＝何番目のリーグ相当か
    open(l, e) { const L = G.LEAGUES[l]; if (free) return true; if (!C.can(l)) return false; return e < L.ev.length - 1 || L.ev.every((_, i) => i === e || C.medal(l, i) > 0); },      // 最後の相手は、ほかの全部でメダルを取ると出てくる
    // ===== 買い物 =====
    // 店は2つ。町の「ゲキトツ堂」（"home"）と、港町にいるあいだの「いかり屋」（"port"）。部品は、どちらか片方でだけ売る（分け方は data/portData.js の PORT_GOODS）
    shop: () => !free && G.town && G.town.data && G.town.data.port.in ? "port" : "home", shopOf: (id) => G.PORT_GOODS && G.PORT_GOODS.has(id) ? "port" : "home", sells: (id) => C.shopOf(id) === C.shop(),
// 本日の特売：もう売っている部品から、走ったレースの数で1品だけ決まる。買うと、次のレースを走るまで特売はなし
    sale() { if (D.sold === D.stat.races) return null; const l = G.PARTS.filter(p => p.lg <= C.stock() && p.price >= 700 && C.sells(p.id)), p = l[(Math.imul(D.stat.races + 5, 2654435761) >>> 8) % l.length]; return p && !D.parts.includes(p.id) ? p.id : null; },
    price(id) { const p = G.part(id); return !C.free && G.town && G.town.sales().includes(id) ? Math.round(p.price * 0.7 / 50) * 50 : C.sale() === id ? Math.round(p.price * 0.75 / 50) * 50 : p.price; },
    // hold＝買うだけで、まだ付けない
    buyPart(id, hold) { const p = G.part(id); if (!p || D.parts.includes(id) || p.lg > C.stock() || !C.sells(id)) return false; const c = C.price(id); if (D.money < c) return false; if (C.sale() === id) D.sold = D.stat.races; D.money -= c; D.parts.push(id); if (hold) C.save(); else C.fit(id); return true; },
    fit(id) { const p = G.part(id); if (!p || !D.parts.includes(id)) return false; C.car().parts[p.slot] = id; C.save(); return true; },
    // 組み合わせ（パーツと調整）を3つまで覚えて、いまのマシンに付け直す
    keep(i) { const c = C.car(); D.sets[i] = { parts: Object.assign({}, c.parts), tune: Object.assign({}, c.tune) }; C.save(); }, recall(i) { const s = D.sets[i]; if (!s) return false; const c = C.car(); c.parts = Object.assign({}, s.parts); c.tune = Object.assign({}, s.tune); C.save(); return true; },
    strip(slot) { delete C.car().parts[slot]; C.save(); },
    tune(id, v) { C.car().tune[id] = Math.max(-2, Math.min(2, Math.round(v) || 0)); C.save(); },
    owned: (id) => D.cars.findIndex(c => c.id === id),
    buyCar(id) { const I = G.CAR_INFO[id]; if (!I || C.owned(id) >= 0 || I.lg > C.stock() || C.shop() !== "home" || D.money < I.price) return false; D.money -= I.price; const s = G.newSetup(); s.parts = Object.assign({}, C.car().parts); D.cars.push(Object.assign({ id, color: "" }, s)); D.active = D.cars.length - 1; C.save(); return true; },
    use(id) { const i = C.owned(id); if (i < 0) return false; if (net && i !== D.active) { const a = C.car(); D.cars[i].parts = Object.assign({}, a.parts); D.cars[i].tune = Object.assign({}, a.tune); }      /* オンライン対戦では、組んだ部品と調整を、乗りかえた車へ持っていく */ D.active = i; C.save(); return true; },
    // ===== レースの組み立て =====
    times(l, course, sl) { return G.TT[l].map((k, i) => Math.round(G.PAR[course] * k * (i === 2 ? 1 + (sl || 0) * 0.02 : 1) * 10) / 10); },      // 再挑戦でゆるむのは、銅の目標だけ
    event(l, e, seed) {
      const lv = C.level(l, e), L = G.LEAGUES[lv], [type, course, who] = G.LEAGUES[l].ev[e], me = C.car(), RU = C.rule(l, e), raw = RU && RU.parts === 0, sl = Math.min(10, C.slack(l, e) * (lv === 0 ? 2.5 : 1)),      /* いちばんやさしい強さの種目は、2.5倍の速さでゆるむ */ W = who && G.RIVALS[who], o = { type, course, l, e, laps: 3, seed, me: { id: me.id, spec: raw ? G.specOf(me.id, { parts: {}, tune: me.tune }) : C.spec(), color: me.color || null, name: "あなた", parts: raw ? null : C.looks(me) }, rivals: [], who: W };
      const ease = G.LEAGUES[l].side ? G.SIDE_EASE : 0, boss = (r, add) => ({ id: r.car, color: r.color, name: r.jp, drv: r.key, spec: G.specOf(r.car, null, L.car + 0.012 + add + ease - sl * 0.022), ai: { type: r.type, drv: r.key, err: sl * 0.09, skill: Math.min(0.99, L.skill + 0.045 + add + ease), mood: L.mood * Math.max(0.2, 1 - sl * 0.1) } });
      if (type === "time") return Object.assign(o, { noItems: true, times: C.times(lv, course, sl) });
      if (type === "duel") return Object.assign(o, { rivals: [boss(W, 0)] });
      const pack = (n, skip) => G.makeRivals(n, 1, seed * 3 + l * 7 + e, me.id, RU ? (c) => G.ruleCar(RU, c) : null).filter(r => !(skip || []).includes(r.id)).map(r => Object.assign(r, { spec: G.specOf(r.id, null, L.car - sl * 0.022 - (RU ? G.RULE_EASE : 0)), ai: Object.assign(r.ai, { err: sl * 0.09, skill: r.ai.skill - 0.9 + L.skill, mood: L.mood * Math.max(0.2, 1 - sl * 0.1) }) }));
      // 決勝（全員が同じ車・部品なし）：5人のライバルが、あなたと同じ車・同じ性能で走る。差は腕だけ
      if (RU && RU.one) { o.rivals = Object.values(G.RIVALS).map((r, i) => ({ id: me.id, color: r.color, name: r.jp, drv: r.key, spec: G.specOf(me.id), ai: { type: r.type, drv: r.key, skill: G.ONE_SKILL + i * 0.006, mood: L.mood, err: Math.min(1.35, G.ONE_ERR + sl * 0.14) } })); return o; }
      if (type === "final") { const R = G.RIVALS; o.rivals = [boss(R.sakura, -0.03), boss(R.tetsu, -0.03), boss(R.nagisa, -0.025), ...pack(5, [12, 11, 22, 23]).slice(0, 1), boss(W, 0)]; return o; }
      o.rivals = pack(N - 1); if (type === "drag") o.laps = 1; return o;
    },
    // 成績 → メダル（0〜3）
    judge(o, r) { if (o.type === "time") { const i = o.times.findIndex(t => r.best && r.best <= t); return i < 0 ? 0 : 3 - i; } if (o.type === "duel" || o.type === "final") return r.rank === 0 ? 3 : 0; return r.rank < 3 ? 3 - r.rank : 0; },
    // 終わったレースの記録と賞金
    finish(o, r) {
      const k = evId(o.l, o.e), L = G.LEAGUES[C.level(o.l, o.e)], last = G.LEAGUES[o.l].ev.length - 1, m = C.judge(o, r), old = D.medals[k] || 0, lg0 = C.league(), again = old > 0 && m <= old, base = Math.round(G.PRIZE[3 - m] * L.mul * (o.type === "duel" || o.type === "final" ? m ? 1.5 : 1 : 1) * (again ? 0.6 : 1) / 10) * 10, kb = Math.round(r.kos * 80 * L.mul / 10) * 10, had = C.full(o.l);
      const was = D.champ, wasG = C.gold(), wasS = C.silver(), wasK = C.chrome(); if (m > old) D.medals[k] = m; if (r.best && (!D.best[k] || r.best < D.best[k])) D.best[k] = r.best; D.lost = D.lost || {}; if (m) delete D.lost[k]; else D.lost[k] = Math.min(10, (D.lost[k] || 0) + 1); if (free) D.champ = [0, 1, 2, 3].every(C.full); else { if (o.type === "final" && m && !G.LEAGUES[o.l].side) D.champ = true; D.money += base + kb; D.stat.earned += base + kb; } D.stat.races++; D.stat.kos += r.kos; C.save();
      return { medal: m, base, kb, again, full: free && C.full(o.l) && !had, up: !free && C.league() > lg0 ? C.league() : -1, champ: D.champ && !was, gold: C.gold() && !wasG, silver: C.silver() && !wasS, chrome: C.chrome() && !wasK, bossOpen: !free && o.e < last && !old && m > 0 && C.open(o.l, last) && !C.medal(o.l, last) };
    },
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
