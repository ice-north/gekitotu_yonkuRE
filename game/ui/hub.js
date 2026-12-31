// game/ui/hub.js - ガレージの画面（ストーリーとフリー大会で共通）：レース選び・マシン・パーツ・調整・色。左に3Dのマシンと性能を出す
(function (G) {
  const $ = (id) => document.getElementById(id), C = G.career, P = G.play, fmt = P.fmt, yen = (n) => n.toLocaleString("ja-JP") + " G", MED = ["", "銅", "銀", "金"], TABS = [["race", "レース"], ["shop", "ショップ"], ["car", "マシン"], ["part", "パーツ"], ["tune", "調整"], ["color", "色と飾り"]];
  let tab = "race", lg = 0, ev = 0, slot = 0, pick = null, carPick = null, sure = false, top0 = false, seek = false, note = "", tr3 = {}, aisle = 0, store = false;      // store＝お店に入っている（わが家のガレージでは、お店のページを出さない）
  // 部品の効きを調べるコースと形式：フリー大会では選んでいるレース、町では次の大会
  // まだ買えない品の案内。町では、町の大会で優勝した回数で品がふえる
  const lockAt = G.lockAt = (l) => G.hub.town ? `町の大会${l}勝` : G.LEAGUES[l].jp, lockTo = G.lockTo = (l) => G.hub.town ? `町の大会で${l}回優勝する` : G.LEAGUES[l].jp + "に進む";
  const toRace = () => G.hub.net ? btn("nok", 1, "このセッティングで確定する", "go") : G.hub.town ? btn("home", "", G.town.data && G.town.data.nat.in ? "会場へもどる" : C.shop() === "port" ? "港町へもどる" : "町へもどる", "go") : btn("tab", "race", "レースを選ぶ", "go");
  const evNow = () => G.hub && G.hub.net ? ["race", G.hub.net.course] : G.hub && G.hub.town && G.town.data ? ["race", G.town.goal()] : G.LEAGUES[lg].ev[ev];
  const forWhat = () => G.hub.net ? "これから走るレース" : G.hub.town ? "次の大会" : "選んでいるレース";      // 部品の効きを、どのレースで見ているか
  const btn = (act, v, html, cls, more) => `<button data-a="${act}" data-v="${v}" class="${cls || ""}" ${more || ""}>${html}</button>`, med = (m) => m ? `<i class="md m${m}">${MED[m]}</i>` : `<i class="md">－</i>`;
  // いま選んでいるレースのコースで、1周が何秒変わるか（コンピューターが実際に走って計る。1つ数十ミリ秒）
  const laps = {}, trk = {}, lapT = (cid, id, st) => { const k = [cid, id, JSON.stringify(st.parts), JSON.stringify(st.tune), evNow()[0] === "time"].join("|"); if (!(k in laps)) laps[k] = G.lapOf(trk[cid] = trk[cid] || new G.Track3(course(cid)), G.specOf(id, st), evNow()[0] === "time"); return laps[k]; };
  const trackOf = (cid) => trk[cid] = trk[cid] || new G.Track3(course(cid));
  const diff = (d) => { const v = Math.round(d * 10) / 10; return `<span class="${v < 0 ? "up" : v > 0 ? "dn" : ""}">${v < 0 ? "−" : v > 0 ? "+" : "±"}${Math.abs(v).toFixed(1)}秒</span>`; }, std = () => ({ parts: {}, tune: {} }), mine = () => { const c = C.car(); return { parts: c.parts, tune: c.tune }; };
  // パーツの絵。まだ撮っていないものは、画面を出したあとに1枚ずつ作って入れる（一度作れば覚えている）
  const seenIc = {}, ic = (id, cls) => `<img class="ic ${cls || ""}" data-ic="${id}" alt="" ${seenIc[id] ? `src="${seenIc[id]}"` : ""}>`; let icT = 0; function fillIcons() { clearTimeout(icT); const e = $("hub").querySelector("img[data-ic]:not([src])"); if (!e) return; const id = e.dataset.ic; seenIc[id] = seenIc[id] || P.icon(id); for (const q of $("hub").querySelectorAll(`img[data-ic="${id}"]:not([src])`)) q.src = seenIc[id]; icT = setTimeout(fillIcons, 0); }
  const face = () => { const c = C.car(); return c; };
  // 能力の表示。id のマシンが st の状態で、next があれば「変えたあと」と比べる。タイヤは、選んでいるコースの路面での効き目
  const SV = G.makeStatView($("stats"), $("pops")), track = (cid) => trk[cid] = trk[cid] || new G.Track3(course(cid)), here = () => evNow()[1], stat = (id, st) => { const S = G.specOf(id, st); return G.statsOf(S, G.tyreOn(track(here()), S), G.susOn(track(here()), S)); };
  let shown = null; const bars = (...a) => { shown = a; barsNow(...a); }, barsNow = (id, st, nx, nid) => SV.show({ id: id + here(), std: stat(id, null), now: stat(id, st), next: nx ? stat(nid == null ? id : nid, nx) : null });
  const pic = (id) => { if (!tr3[id]) { const c = document.createElement("canvas"); c.width = 216; c.height = 128; const x = c.getContext("2d"); x.scale(2, 2); P.shape2(x, new G.Track3(G.courseOf(id)), 108, 64, 7, 4, "#fff"); tr3[id] = c.toDataURL(); } return tr3[id]; }, course = (id) => G.courseOf(id);

  // ----- レース -----
  function races() {
    const L = G.LEAGUES[lg], [type, cid, who] = L.ev[ev], d = course(cid), o = C.event(lg, ev, 1), m = C.medal(lg, ev), W = who && G.RIVALS[who], lv = C.level(lg, ev), LV = G.LEAGUES[lv], RU = C.rule(lg, ev), un = C.unfit(lg, ev), star = (e) => `<i class="st" aria-label="強さ${C.level(lg, e) + 1}">${"★".repeat(C.level(lg, e) + 1)}</i>`, best = C.data.best[C.evId(lg, ev)];
    const rule = { race: "CPU5台と3周。3位までにメダル", time: `3周走り、いちばん速い1周で決まる<br>${o.times ? o.times.map((t, i) => `${"金銀銅"[i]} ${fmt(t)}`).join("　") : ""}`, drag: "まっすぐな道の1本勝負。青いパネルで加速し、緑のパネルで充電する。3位までにメダル", duel: `${W ? W.jp : ""}と1対1で3周。勝てばメダル`, final: L.rules ? "5人のライバルが、あなたと同じマシン・同じ性能で走る。差は腕だけ" : L.side ? "ハヤテと歴代のライバルが、夜のオーバルに集まる" : L.extra ? "歴代のライバルと、花火の下の最終戦" : "歴代のライバルが勢ぞろい。優勝すればメダル" }[type], left = L.ev.filter((_, e) => !C.medal(lg, e)).length, prize = L.rules ? "黒いメッキの車体色" : L.side ? "銀の車体色" : L.extra ? "金の車体色" : "";
    $("body").innerHTML = `<div class="lgs">${G.LEAGUES.map((q, i) => { return btn("lg", i, `<b>${q.jp}</b><small>${q.ev.map((_, e) => med(C.medal(i, e))).join("")}</small>`, i === lg ? "on" : "", `style="--c:${q.c}"`); }).join("")}</div>
      <div class="evs">${L.ev.map(([t, c, w], e) => btn("ev", e, `<img src="${pic(c)}" alt=""><span><b>${G.EVENT_JP[t]}${w ? "・" + G.RIVALS[w].jp : ""}</b><small>${course(c).name + (L.side ? star(e) : "") + (C.rule(lg, e) ? `<i class="ru">${G.ruleText(C.rule(lg, e))}</i>` : "")}</small></span>${med(C.medal(lg, e))}`, e === ev ? "on" : "", `style="--c:${{ garden: "#5d7a41", gym: "#2c4964", beach: "#a4583c", snow: "#50779c", room: "#8a6a34", site: "#8c4a24", roof: "#3b3568", festival: "#7c2c3c", mountain: "#4a6b3a", stadium: "#34506a" }[course(c).venue]}"`)).join("")}</div>
      <div class="det"><h2>${d.name}</h2>${RU ? cond(RU, un) : ""}${C.slack(lg, ev) ? `<div class="cond"><p>再挑戦${C.data.lost[C.evId(lg, ev)]}回目：${type === "time" ? "銅の目標が少しゆるんでいます" : "相手が少しゆるんでいます"}。メダルを取ると元にもどります。</p></div>` : ""}<p>${rule}</p>${W ? `<blockquote>${ic("@" + W.key, "qf")}<b>${W.jp}</b>「${m ? W.lose : W.hi}」</blockquote>` : ""}<p>${L.side ? `相手の強さ：${LV.jp}くらい　` : ""}路面：${surf(d)}　${best ? "自己ベスト " + fmt(best) : ""}</p>${left ? `<p>${L.jp}：あと${left}種目で、全種目のメダルがそろう${prize ? `。そろうと「${prize}」がもらえる` : ""}</p>` : `<p>${L.jp}：全種目のメダルがそろいました</p>`}</div>`;
    $("foot").innerHTML = un === "car" ? btn("tab", "car", "条件に合うマシンを選ぶ", "go") : un ? btn("tab", "part", "部品を外しに行く", "go") : btn("run", 0, "出走する", "go");
  }
  // 出場条件と、いまのマシンが合っているか。合わなければ、持っている合うマシンへその場で乗りかえられる
  function cond(R, un) {
    const c = C.car(), n = Object.keys(c.parts).length, sum = Object.values(c.parts).reduce((s, i) => s + G.part(i).price, 0), own = C.fitCars(lg, ev).filter(i => i !== c.id);
    return `<div class="cond ${un ? "ng" : ""}"><b>条件：${G.ruleText(R)}</b>${un === "car" ? `<p>${G.CAR_JP[c.id]}では出られません。乗りかえる：</p><div class="sw">${own.map(i => btn("swap", i, G.CAR_JP[i])).join("")}</div>` : un === "parts" ? `<p>いま${n}つ付いています。あと${n - R.parts}つ外してください。</p>` : un === "cost" ? `<p>いまの合計は${yen(sum)}。あと${yen(sum - R.cost)}分、外すか替えてください。</p>` : `<p>◎ ${G.CAR_JP[c.id]}で出られます。${R.parts === 0 && n ? "部品は、このレースのあいだだけ外れます。" : R.parts ? `部品 ${n}／${R.parts}` : R.cost ? `部品の合計 ${yen(sum)}` : ""}</p>`}</div>`;
  }
  const surf = (d) => [...new Set([d.surf, ...d.features.filter(f => f.type === "surf").map(f => f.to)])].map(s => G.SURFACES[s].jp).join("・");
  // ----- マシン -----
  function cars() {
    const D = C.data, id = C.car().id, now = id;
    const list = G.CAR_ORDER.filter(i => C.owned(i) >= 0);
    $("body").innerHTML = `<p class="fit soul">${G.CAR_JP[id]}<small>${soul(id)}</small></p><div class="cars">${list.map(i => { const q = G.CAR_INFO[i], ow = C.owned(i) >= 0; return btn("car", i, `<b>${G.CAR_JP[i]}</b><small>${i === now ? "使用中" : C.free ? "" : ow ? "所有" : q.lg > C.stock() ? lockAt(q.lg) + "から" : yen(q.price)}</small><small class="chips">${carChips(i)}</small>`, (i === id ? "on " : "") + (ow ? "own " : "") + (q.lg > C.stock() && !ow ? "lock" : "")); }).join("")}</div>${C.free ? `<p class="say">全${G.CARS.length}台を、自由に選べます。${C.net ? "付けた部品と調整は、マシンを替えてもそのまま残ります。" : "組み立ては、マシンごとに覚えます。"}</p>` : `<p class="say">パーツは一度買えば、どのマシンにも付けられます。</p>${store && C.shop() !== "port" ? btn("goshop", "car", "ショップで、ほかのマシンを見る", "toshop") : ""}`}`;
    $("foot").innerHTML = toRace();
  }
  // ----- パーツ -----
  function parts() {
    const S = G.SLOTS[slot], on = C.car().parts[S.id] || "", id = on, p = G.part(id), D = C.data, st = mine();
    const TS = ["dirt", "mud", "grass", "sand", "asphalt", "concrete", "stone", "steel", "carpet", "tatami", "wood", "snow", "deep", "ice"], c0 = C.car(), base = stat(c0.id, mine()), withP = (q) => { const o = Object.assign({}, c0.parts); if (q) o[S.id] = q.id; else delete o[S.id]; return stat(c0.id, { parts: o, tune: c0.tune }).map((v, i) => v - base[i]); };
    const cid = here(), run = new Set([course(cid).surf, ...course(cid).features.filter(f => f.type === "surf").map(f => f.to)]), t0 = lapT(cid, c0.id, mine());
    $("body").innerHTML = `<div class="sets"><b>${G.buildName(c0.id, mine())}</b>${[0, 1, 2].map(i => { const q = D.sets[i], same = q && JSON.stringify([q.parts, q.tune]) === JSON.stringify([c0.parts, c0.tune]); return `<span class="${same ? "on" : ""}">${btn("recall", i, `<small>組み合わせ${i + 1}</small>${q ? G.buildName(c0.id, q) : "（空き）"}${q ? `<span class="mini">${G.SLOTS.map(s => q.parts[s.id] ? ic(q.parts[s.id]) : "").join("")}</span>` : ""}`, "", q ? "" : "disabled")}${btn("keep", i, "保存", "", `aria-label="いまの組み合わせを${i + 1}に保存"`)}</span>`; }).join("")}</div>
      <p class="fit">${course(cid).name}（${forWhat()}）：標準とくらべて${G.courseOf(cid).goal || trackOf(cid).goal ? "" : "1周"} ${diff(t0 - lapT(cid, c0.id, std()))}<span id="fitd"></span><small>コンピューターが走った目安。体当たりの強さは入っていません</small></p>
      ${fits(cid, st)}<div class="slots">${G.SLOTS.map((s, i) => { const q = G.part(C.car().parts[s.id]); return btn("slot", i, `${ic(q ? q.id : s.id)}<small>${s.jp}</small><b>${q ? q.jp : "標準"}</b>`, i === slot ? "on" : q ? "own" : ""); }).join("")}</div>
      <p class="role"><b>${S.jp}：${S.main}</b>${S.d}</p>
      <div class="opts">${[null, ...G.PARTS.filter(q => q.slot === S.id && D.parts.includes(q.id))].map(q => { const i = q ? q.id : "", ow = !q || D.parts.includes(i); return btn("part", i, `${ic(q ? q.id : S.id)}<span><b>${q ? q.jp : "標準の" + S.jp}</b>${q ? `<q>${q.kind}</q>` : ""}<small>${q ? `<i class="gd">○ ${q.good}</i><i class="bd">× ${q.bad}</i>` : `<i class="gd">○ 弱点がない</i><i class="bd">× 得意もない</i>`}</small><small class="chips">${q && q.sp ? `<i class="sp">★ ${q.sp}</i>` : ""}${i === on ? "" : G.statChips(withP(q))}</small></span><em>${i === on ? "使用中" : C.free ? "" : ow ? "所有" : q.lg > C.stock() ? lockAt(q.lg) + "から" : yen(q.price)}</em>`, (i === id ? "on " : "") + (ow ? "own " : "") + (q && q.lg > C.stock() ? "lock" : "")); }).join("")}${C.free || !store ? "" : btn("goshop", slot, `ショップで、ほかの${S.jp}を見る`, "toshop")}</div>${p && p.slot === "tyre" ? `<div class="ty"><h2>${p.jp}の食いつき<small>赤い枠＝${course(cid).name}の路面</small></h2>${TS.concat("wet").map(k => { const v = Math.round(((k === "wet" ? p.wet || 1 : p.ty && p.ty[k] || 1) - 1) * 100), w = Math.min(50, Math.abs(v) * 1.7); return `<div class="${(k === "wet" ? track(cid).wet : run.has(k)) ? "on" : ""}"><span>${k === "wet" ? "雨の日" : G.SURFACES[k].jp}</span><p><b class="${v > 0 ? "up" : "dn"}" style="width:${w}%;left:${v > 0 ? 50 : 50 - w}%"></b></p><em class="${v > 0 ? "up" : v < 0 ? "dn" : ""}">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}%</em></div>`; }).join("")}</div>` : ""}`;
    $("foot").innerHTML = revBtn(S.id, id) + toRace();
  }
  // ----- 調整 -----
  // ----- 増えていくガレージ -----
  const stock = () => { const D = C.data, now = C.car().id; if (C.free) return { cars: [], n: 1, parts: [], cups: [] };      /* フリー大会では、作業場だけ。増えていくガレージはストーリーの楽しみ */ return { cars: D.cars.filter(c => c.id !== now).map(c => ({ id: c.id, color: c.color, parts: C.looks(c) })), n: D.cars.length, parts: D.parts, nat: G.town && G.town.data ? G.town.natWon() : 0, cups: G.LEAGUES.map((L, l) => (l === 4 ? C.gold() : l === C.SIDE ? C.silver() : l === C.RULES ? C.chrome() : C.cleared(l)) ? L.rules ? "chrome" : L.side ? "silver" : "gold" : "") }; };
  let eye = null, fresh = "";      // eye＝見わたしていて、触れたマシン
  function room() {
    const D = C.data, n = D.cars.length, r = G.garageRank(n), nx = G.GARAGE_RANKS[r + 1], S = stock(), cup = S.cups.filter(Boolean).length, id = eye == null ? C.car().id : eye;
    $("rmh").innerHTML = `<h1>${fresh ? `<small>ガレージが広がった！</small>` : ""}${G.GARAGE_RANKS[r].jp}</h1><p>マシン <b>${n}</b>/${G.CARS.length}　部品 <b>${D.parts.length}</b>/${G.PARTS.filter(p => p.lg < 9 || D.parts.includes(p.id)).length}　トロフィー <b>${cup}</b>/${G.LEAGUES.length}</p>${nx ? `<p class="nx">あと${nx.n - n}台で「${nx.jp}」に広がります</p>` : `<p class="nx">${n < G.CARS.length ? `あと${G.CARS.length - n}台で、全車がそろいます` : `全${n}台がそろいました。おめでとうございます！`}</p>`}`;
    $("rmf").innerHTML = `<p><b>${G.CAR_JP[id]}</b>${eye == null || eye === C.car().id ? "いま乗っているマシン" : `<small>${soul(id)}</small>`}</p>${btn("ride", -1, "◀ 前のマシン")}${btn("ride", 1, "次のマシン ▶")}${eye != null && eye !== C.car().id ? btn("mount", eye, "このマシンに乗る", "go") : ""}${btn("unwide", "", "もどる")}`;
  }
  function wide(on, why) { fresh = why || ""; eye = null; $("hub").classList.toggle("wide", on); $("roomui").hidden = !on; P.garage.look(on, (id) => { eye = id; P.garage.glow(id == null ? -1 : id); room(); }); if (on) { room(); const b = $("rmf").querySelector("[data-a=unwide]"); if (b) b.focus({ preventScroll: true }); } }
  // モーターとタイヤ：選んでいるコースの路面で、走る音を試し聞きする
  const revBtn = (s, id) => s === "motor" || s === "tyre" ? btn("rev", s + "," + (id || ""), `▶ ${id ? G.part(id).jp : s === "tyre" ? "標準のタイヤ" : "標準のモーター"}の音を聞く`, "rev") : "";
  // ----- ショップ -----
  const SH = G.makeShop({ out: () => toRace(), $, C, P, btn, ic, yen, rev: (p) => p.slot === "motor" || p.slot === "tyre" ? btn("rev", p.slot + "," + p.id, "▶ 音を聞く", "rev", `aria-label="${p.jp}の音を聞く"`) : "", course: (c) => course(c), here: () => here(), type: () => G.LEAGUES[lg].ev[ev][0], soul: (i) => soul(i), carChips: (i) => carChips(i), chips(p) { const c = C.car(), o = Object.assign({}, c.parts); if (o[p.slot] === p.id) return ""; const a = stat(c.id, mine()); o[p.slot] = p.id; return G.statChips(stat(c.id, { parts: o, tune: c.tune }).map((v, i) => v - a[i])); } });
  function shop() {
    const c = C.car(); if (aisle === "car") { const id = carPick; if (id != null && id !== c.id) { const o = C.owned(id), q = o >= 0 ? C.data.cars[o] : c; P.garage.set(id, o >= 0 ? q.color : "", q.parts); bars(c.id, mine(), q, id); head(id); } SH.draw("car", id == null ? "" : id); }
    else { if (pick) { const o = Object.assign({}, c.parts); o[G.SLOTS[slot].id] = pick; if (c.parts[G.SLOTS[slot].id] !== pick) bars(c.id, mine(), { parts: o, tune: c.tune }); } SH.draw(aisle, pick || ""); }
  }
  // そのコースで、いまの組み立てがどう乱れるか。b を渡すと、付け替えたあとの見立てにする
  const fits = (cid, st) => `<div class="fits"><h2>${course(cid).name}での走り</h2>${G.fitOf(trackOf(cid), G.specOf(C.car().id, st)).map(f => `<p class="l${f.l}"><b>${["◎", "△", "×"][f.l]} ${f.k}</b><span>${f.t}${f.h ? `<small>→ ${f.h}</small>` : ""}</span></p>`).join("")}</div>`;
  function tune() {
    const c = C.car(), cid = here(); $("body").innerHTML = `<p class="fit">${course(cid).name}（${forWhat()}）：標準とくらべて${trackOf(cid).goal ? "" : "1周"} ${diff(lapT(cid, c.id, mine()) - lapT(cid, c.id, std()))}<span id="fitd"></span><small>${G.buildName(c.id, mine())}</small></p>${fits(cid, mine())}<div class="tunes">${G.TUNES.map(t => { const v = c.tune[t.id] || 0; return `<div><h2>${t.jp}</h2><div class="step"><span>${t.lo}</span>${[-2, -1, 0, 1, 2].map(k => btn("tn", t.id + "," + k, k > 0 ? "+" + k : k, k === v ? "on" : "", `aria-label="${t.jp} ${k}"`)).join("")}<span>${t.hi}</span></div></div>`; }).join("")}</div><p class="say">${tip()}</p>`;
    $("foot").innerHTML = toRace();
  }
  const tip = () => "調整はいつでもタダです。直線の長いコースはギア比を最高速へ。土や雪が多いコースはサスを悪路へ。カーブで滑らせて充電したいなら、バランスをドリフトへ。";
  // 屋根の飾りと、ドアのシール：もらった物を、ここで付け外しする。どれか1つずつ
  function decos() {
    const c = C.car(), has = (G.town.data && G.town.data.deco) || {}, row = (k, h) => { const l = Object.keys(G.DECO).filter(d => !!G.DECO[d].seal === (k === "seal") && (has[d] || c[k] === d)); return `<h2 class="dh">${h}</h2>${l.length ? `<div class="deco">${btn("undeco", k, `<u>なし</u><small>${c[k] ? "外す" : "付けていない"}</small>`, c[k] ? "" : "on", `aria-pressed="${!c[k]}"`)}${l.map(d => btn("deco", d, `${ic(d)}<small>${G.DECO[d].jp}</small>`, c[k] === d ? "on" : "", `aria-pressed="${c[k] === d}"`)).join("")}</div>` : `<p class="say">まだ持っていません。駄菓子屋のガチャガチャや、お祭りの出店で手に入ります。</p>`}`; };
    return row("deco", "屋根の飾り") + row("seal", "ドアのシール") + `<p class="say">飾りとシールで、速さは変わりません。マシンごとに付けられます。</p>`;
  }
  function colors() { const c = C.car(); $("body").innerHTML = `<div class="pal">${P.COL.concat(C.gold() ? [G.GOLD] : [], C.silver() ? [G.SILVER] : [], C.chrome() ? [G.CHROME] : [], G.town.paints().map(q => q[1])).map(k => btn("col", k, "", k === c.color ? "on" : "", `aria-label="${k === G.GOLD ? "金の車体色" : k === G.SILVER ? "銀の車体色" : k === G.CHROME ? "黒いメッキの車体色" : k === G.NAT.hue ? "日本一の紅の車体色" : k ? "色 " + k : "実車の色"}" style="background:${k === G.GOLD ? "linear-gradient(135deg,#8a5a10,#ffe9a0 45%,#d8a21c 60%,#7a4c0c)" : k === G.SILVER ? "linear-gradient(135deg,#6a727c,#ffffff 45%,#c2c9d1 60%,#58606a)" : k === G.CHROME ? "linear-gradient(135deg,#14161b,#9aa2b0 45%,#3a3f49 60%,#0c0d10)" : k === G.NAT.hue ? "linear-gradient(135deg,#5a060e,#ff8a7a 45%,#c8141f 60%,#4a040a)" : k || "linear-gradient(135deg,#d33,#eee 50%,#36c)"}"`)).join("")}</div><p class="say">左上は実車の色です。色はいつでもタダで替えられます。</p>${decos()}`; $("foot").innerHTML = toRace(); }

  // ガレージに出す姿：部品を選んでいる間は、付ける前でも、付けた姿を見せる
  const look = () => { const o = C.looks(); if (tab === "shop" && aisle !== "car" && pick != null) { const s = G.SLOTS[slot].id; if (pick) o[s] = pick; else delete o[s]; } return o; };
  const soul = (id) => `<i class="gd">○ ${G.CAR_SOUL[id].good}</i><i class="bd">× ${G.CAR_SOUL[id].bad}</i>`;
  // 全車の平均と比べて、目立つ能力の札（上から2つと、いちばん低いもの）
  const carChips = (id) => { const A = carChips.a = carChips.a || G.CARS.map((_, i) => G.statsOf(G.specOf(i))), d = A[id].map((v, k) => v - A.reduce((s, q) => s + q[k], 0) / A.length), o = d.map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]), keep = new Set([o[0][1], o[1][1], o[7][1]]); return G.statChips(d.map((v, k) => keep.has(k) && Math.abs(v) > 3 ? v : 0)); };
  function head(id) { const I = G.CAR_INFO[id]; $("cname").innerHTML = `${G.CAR_JP[id]}<small>${I.drive === 2 ? "後輪駆動" : "四輪駆動"}・${I.cls}量級</small>`; }
  function draw() {
    const a = document.activeElement, keep = a && a.dataset && a.dataset.a ? [a.dataset.a, a.dataset.v] : null, sy = $("body").scrollTop; peekB = null; clearTimeout(peekT);
    if (!C.data) return P.show("first");      // まだ1台も持っていない
    {
      const c = C.car(), D = C.data; P.garage.set(c.id, c.color, look()); P.garage.room(stock()); head(c.id); if (!(tab === "shop" && aisle === "car" && carPick != null && carPick !== c.id)) bars(c.id, mine());
      $("htop").innerHTML = `<h1>${G.hub.net ? "対戦のセッティング" : G.hub.town && G.town.data && G.town.data.nat.in ? tab === "shop" ? "ゲキトツ堂の出張店" : "選手ひかえ室" : G.hub.town ? C.shop() === "port" ? tab === "shop" ? "いかり屋" : "いかり屋の作業台" : tab === "shop" ? "ゲキトツ堂" : store ? "ゲキトツ堂の作業台" : "わが家のガレージ" : D.champ ? "フリー大会のチャンピオン" : "フリー大会"}</h1>${C.free ? "" : `<p class="money">${yen(D.money)}</p>`}`; $("tabs").hidden = !!(G.hub.net && G.hub.net.ready); $("tabs").innerHTML = TABS.filter(q => q[0] === "race" ? C.free && !G.hub.net : q[0] !== "shop" || store && !C.free).map(([k, n]) => btn("tab", k, n, k === tab ? "on" : "", `aria-pressed="${k === tab}"`)).join("");
      if (G.hub.net) G.hub.net.bar(); $("nbar").hidden = !G.hub.net; if (G.hub.net && G.hub.net.ready) { $("body").innerHTML = `<div class="nwait"><h2>確定しました</h2><p>相手が確定すると、すぐにレースが始まります。</p></div>`; $("foot").innerHTML = btn("nok", 0, "確定を取り消して、組み直す", "go"); } else ({ race: races, shop, car: cars, part: parts, tune, color: colors })[tab]();
    }
    $("look").hidden = !C.data || C.free || store; $("test").innerHTML = G.TEST && C.data && !G.hub.net ? `<small>テスト用</small>${C.free ? "" : btn("rich", "", "お金最大")}${btn("wipe", "", sure ? "本当に消す？" : "データリセット", sure ? "sure" : "")}` : ""; fillIcons(); $("hnote").textContent = note; $("body").scrollTop = top0 ? 0 : sy; top0 = false; if (seek) { seek = false; const b = $("body").querySelector(".it.on"); if (b) b.scrollIntoView({ block: "center" }); } if (keep) { const f = [...$("hub").querySelectorAll("button")].find(b => b.dataset.a === keep[0] && b.dataset.v === keep[1] && !b.disabled) || $("foot").querySelector(".go:not([disabled])") || $("tabs").firstChild; if (f) f.focus({ preventScroll: true }); } P.redraw();
  }
  // 確認の画面で「買う」を押したあと。やめたときは、下の「買う」にもどる
  const paid = v => { const m = C.data.money, p = G.part(v); if (!C.buyPart(v, true)) return; SH.cheer(v, p.jp, m, "さっそく付ける", "あとで付ける", y => { if (y) { C.fit(v); SV.badge(P.icon(v)); note = p.jp + " を付けた！"; P.garage.turn(9); } else note = p.jp + " を手に入れた！ パーツ画面で付けられます"; pick = null; draw(); }); }, paidCar = v => { const m = C.data.money, old = C.car().id; if (!C.buyCar(+v)) return; SH.cheer("#" + v, G.CAR_JP[v], m, "乗って帰る", "いまのマシンで帰る", y => { if (!y) C.use(old); note = G.CAR_JP[v] + (y ? " に乗りかえた！" : " を手に入れた！"); carPick = null; P.garage.turn(9); draw(); const r = G.garageRank(C.data.cars.length); if (r > G.garageRank(C.data.cars.length - 1)) wide(true, "up"); }); };
  const buyBtn = () => { const b = $("foot").querySelector(".buy"); if (b) b.focus({ preventScroll: true }); };
  const ACT = {
    nok: v => { G.hub.net.set(!!+v); pick = carPick = null; top0 = true; }, tab: v => { tab = v; pick = carPick = null; if (v === "shop") { SH.greet(); if (aisle !== "car") slot = aisle; } }, goshop: v => { tab = "shop"; pick = carPick = null; aisle = v === "car" ? v : slot = +v; top0 = true; }, aisle: v => { pick = carPick = null; aisle = v === "car" ? v : slot = +v; },
    goto: v => { const p = G.part(v); aisle = slot = G.SLOTS.findIndex(s => s.id === p.slot); pick = v; seek = true; }, spart: v => { pick = v; P.garage.turn(3); }, scar: v => { carPick = +v; P.garage.turn(3); },
    // 買う：かならず確認の画面をはさむ
    sbuy: v => { const p = G.part(v), price = C.price(v); if (!p || C.data.parts.includes(v) || p.lg > C.stock() || C.data.money < price) return; SH.ask({ icon: v, name: p.jp, kind: p.kind, text: `<i class="gd">○ ${p.good}</i><i class="bd">× ${p.bad}</i>`, price, old: price < p.price ? p.price : 0 }, y => { if (y) paid(v); else buyBtn(); }); return true; },
    sbuyc: v => { const I = G.CAR_INFO[v]; if (!I || C.owned(+v) >= 0 || I.lg > C.stock() || C.data.money < I.price) return; SH.ask({ car: 1, icon: "#" + v, name: G.CAR_JP[v], kind: `${I.drive === 2 ? "後輪駆動" : "四輪駆動"}・${I.cls}量級`, text: soul(v), price: I.price }, y => { if (y) paidCar(v); else buyBtn(); }); return true; },
    rich: () => { C.rich(); note = "お金を最大にした（テスト用）"; },
    wipe: () => { if (!sure) { sure = true; note = C.free ? "もう一度押すと、フリー大会のメダルと組み立てが消えます" : "もう一度押すと、ストーリーの記録がすべて消えます"; return; } sure = false; C.wipe(); if (!C.free) { G.town.wipe(); G.townUI.reset(); } G.hub.reset(); },
    wide: () => { wide(true); return true; }, unwide: () => { wide(false); draw(); $("look").focus({ preventScroll: true }); return true; }, mount: v => { C.use(+v); eye = null; draw(); P.garage.glow(-1); room(); P.garage.turn(9); return true; },
    ride: v => { const l = C.data.cars.map(c => c.id), i = l.indexOf(eye == null ? C.car().id : eye); eye = l[(i + +v + l.length) % l.length]; P.garage.glow(eye); room(); const b = $("rmf").querySelector(`[data-a=ride][data-v="${v}"]`); if (b) b.focus({ preventScroll: true }); return true; }, lg: v => { lg = +v; ev = next(lg); }, ev: v => { ev = +v; },
    swap: v => { C.use(+v); note = G.CAR_JP[v] + " に乗りかえた"; P.garage.turn(6); }, run: () => { if (!C.unfit(lg, ev)) { P.run(C.event(lg, ev, P.seed())); return true; } },
    car: v => { if (+v !== C.car().id && C.use(+v)) P.garage.turn(6); },      /* 選んだら、すぐ乗る */
    rev: v => { const [s, id] = v.split(","), p = Object.assign({}, C.car().parts, { [s]: id }), tr = track(here()); G.raceSound.rev(p.motor || "", { tyre: p.tyre || "", surf: course(here()).surf, wet: tr.wet, drift: s === "tyre" }); return true; },
    slot: v => { slot = +v; pick = null; }, /* 選んだら、すぐ付ける */ part: v => { const s = G.SLOTS[slot].id; if ((C.car().parts[s] || "") === v) return; if (v) C.fit(v); else C.strip(s); SV.badge(P.icon(v || s)); P.garage.turn(6); },
    tn: v => { const [k, n] = v.split(","); C.tune(k, +n); }, recall: v => { if (C.recall(+v)) { note = `組み合わせ${+v + 1}に付け替えた`; pick = null; P.garage.turn(6); } }, keep: v => { C.keep(+v); note = `いまの組み合わせを${+v + 1}に保存した`; }, col: v => { C.car().color = v; C.save(); }, deco: v => { const c = C.car(); if (c.deco !== v && c.seal !== v) { C.dress(v); P.garage.turn(6); } }, undeco: k => { const c = C.car(); if (c[k]) C.dress(c[k]); }, home: () => { P.show(G.hub.net ? "net" : G.hub.town ? C.data ? "town" : "slots" : "menu"); return true; }, set: () => { P.show("settings"); return true; }, x: () => {},
  };
  const next = (l) => { const n = G.LEAGUES[l].ev.length; for (let e = 0; e < n; e++) if (!C.medal(l, e)) return e; return 0; };
  $("hub").addEventListener("click", (e) => { const b = e.target.closest("button[data-a]"); if (!b || b.disabled) return; note = ""; if (b.dataset.a !== "rev") G.raceSound.rev(null); if (b.dataset.a !== "wipe") sure = false; if (!ACT[b.dataset.a](b.dataset.v)) draw(); });
  // カーソルを合わせた物（部品・調整・組み合わせ・マシン）に替えると、能力がどう変わるかを、左下のグラフに出す
  let peekB = null, peekT = 0;
  function peekSet(b) {
    if (!b || !C.data || G.hub.net && G.hub.net.ready) return null; const { a, v } = b.dataset, c = C.car(), st = { parts: Object.assign({}, c.parts), tune: Object.assign({}, c.tune) }; let id = c.id;
    if (a === "part" || a === "spart") { const s = a === "part" ? G.SLOTS[slot].id : G.part(v).slot; if (v) st.parts[s] = v; else delete st.parts[s]; } else if (a === "tn") { const [k, n] = v.split(","); st.tune[k] = +n; } else if (a === "recall" && C.data.sets[v]) Object.assign(st, C.data.sets[v]);
    else if (a === "car" || a === "scar") { id = +v; const i = C.owned(id); if (i >= 0 && !C.net) Object.assign(st, { parts: C.data.cars[i].parts, tune: C.data.cars[i].tune }); } else return null;
    return id === c.id && G.SLOTS.every(s => (st.parts[s.id] || "") === (c.parts[s.id] || "")) && G.TUNES.every(t => (st.tune[t.id] || 0) === (c.tune[t.id] || 0)) ? null : { id, st };
  }
  function peek(b) {
    if (b === peekB) return; const had = peekB; peekB = null; clearTimeout(peekT); const q = peekSet(b), d = $("fitd"); if (d) d.textContent = ""; const c = C.data && C.car();
    if (!q) { if (had && c && shown) { barsNow(...shown); head(shown[3] == null ? shown[0] : shown[3]); } return; }      // 離れたら、合わせる前の表示へ戻す
    peekB = b; barsNow(c.id, mine(), q.st, q.id); head(q.id);
    if (d) peekT = setTimeout(() => { if (peekB !== b || !d.isConnected) return; const cid = here(); d.innerHTML = `　→　替えると ${diff(lapT(cid, q.id, q.st) - lapT(cid, c.id, mine()))}`; }, 220);      // 秒数は、実際に走らせて計るので、止まってから
  }
  { const at = (e) => e.target.closest ? e.target.closest("button[data-a]") : null; $("hub").addEventListener("pointerover", (e) => { if (e.pointerType !== "touch") peek(at(e)); }); $("hub").addEventListener("pointerleave", () => peek(null)); $("hub").addEventListener("focusin", (e) => { if (document.body.classList.contains("bykey")) peek(at(e)); }); }
  // カーソルを合わせた部品の説明。ほかの部品と比べた変化は、いま付けている物との差で出す
  G.makeTip($("hub"), (b) => {
    if (!C.data) return ""; const { a, v } = b.dataset, i = a === "slot" || a === "aisle" ? G.SLOTS[v] : null; if (i) return G.slotCard(i, G.part(C.car().parts[i.id])); if (a !== "part" && a !== "spart") return "";
    const p = G.part(v), s = p ? p.slot : G.SLOTS[slot].id, on = G.part(C.car().parts[s]), c = C.car(), o = Object.assign({}, c.parts); if (p) o[s] = p.id; else delete o[s]; const x = stat(c.id, mine()), y = stat(c.id, { parts: o, tune: c.tune }), ch = G.statChips(y.map((q, k) => q - x[k])), sm = (on ? on.id : "") === (p ? p.id : "");
    const more = sm ? `<p class="now">いま付けている</p>` : `<p class="now">いまの${on ? "<b>" + on.jp + "</b>" : "標準品"}から付け替えると</p><p class="chips">${ch || (s === "elec" ? "性能の数字はそのまま。能力だけが変わる" : "能力の大きな変化はない")}</p>`; return p ? G.partCard(p, more) : `<h3>標準の${G.SLOTS[slot].jp}</h3><p>得意も弱点もない。どのコースでも、ふつうに走る。</p>${more}`;
  }, $("panel"), $("stats"));
  P.garage.bind($("turn"));
  G.hub = {
    reset() { tab = "race"; lg = ev = slot = aisle = 0; pick = carPick = null; eye = null; top0 = true; P.garage.room({ cars: [], n: 1, parts: [], cups: [] }); },
    // 町から入る。v＝はじめに開く所
    //   net＝オンライン対戦のセッティング中（net/ui の netRoom が入れる）{ course, ready, set(確定か), bar() }
    town: false, net: null, online(n) { this.net = n; this.town = store = false; tab = "car"; pick = carPick = null; top0 = true; P.show("hub"); }, enter(v) { this.town = true; this.net = null; store = v === "shop"; tab = v; pick = carPick = null; if (C.shop() === "port" && aisle === "car") aisle = slot; if (v === "shop") { SH.greet(); if (aisle !== "car") slot = aisle; } P.show("hub"); },
    open() { if (P.garage.wide) wide(false); C.mode(this.net ? "net" : !this.town); if (C.free && tab === "shop") tab = "race"; if (this.net && tab === "race") tab = "car"; if (!this.town && !tab) tab = "race"; if (this.town && tab === "race") tab = "part"; $("hub").querySelector("[data-a=home]").textContent = this.net ? "部屋へもどる" : this.town && C.data ? G.town.data && G.town.data.nat.in ? "会場へ" : "町へ" : "もどる"; note = ""; sure = false; pick = null; carPick = null; if (C.free && !this.net && !this.seen) { this.seen = true; lg = C.league(); ev = next(lg); } draw(); const f = this.net && !this.net.ready ? $("tabs").firstChild : $("foot").querySelector(".go:not([disabled])"); if (f) f.focus({ preventScroll: true }); },
    back() { if (SH.open) { SH.end(""); return true; } if (P.garage.wide) { wide(false); draw(); return true; } if (sure) { sure = false; note = ""; draw(); return true; } if (!C.data || tab === "race" || G.hub.town || G.hub.net) return false; tab = "race"; pick = carPick = null; draw(); return true; }, draw,
    // 結果の画面に、メダルを出す
    reward(o, r) {
      const q = C.finish(o, r), W = o.who; $("rh").innerHTML = q.champ ? "チャンピオン！" : o.type === "time" ? (q.medal ? MED[q.medal] + "メダル！" : "目標にとどかず") : (o.type === "duel" ? (q.medal ? o.who.jp + "に勝った！" : o.who.jp + "に負けた") : r.rank === 0 ? "優勝！" : `${r.rank + 1}位`);
      if (o.type === "time") $("rs").textContent = `いちばん速い1周 ${fmt(r.best)}　目標 ` + o.times.map((t, i) => "金銀銅"[i] + " " + fmt(t)).join("・");
      $("rew").innerHTML = `<div class="rwd">${med(q.medal)}<dl><div><dt>${G.LEAGUES[o.l].jp}のメダル</dt><dd>${G.LEAGUES[o.l].ev.filter((_, e) => C.medal(o.l, e)).length} / ${G.LEAGUES[o.l].ev.length}</dd></div></dl></div>${W ? `<blockquote><img class="qf" alt="" src="${P.icon("@" + W.key + (q.medal ? ":sad" : ":win"))}"><b>${W.jp}</b>「${q.medal ? W.lose : W.win}」</blockquote>` : ""}${q.full ? `<p class="big">${G.LEAGUES[o.l].jp}の、全種目のメダルがそろいました！</p>` : ""}${q.champ ? `<p class="big">ビギナーカップからスノーグランプリまで、4つの大会を制覇しました。おめでとうございます！</p>` : ""}${q.gold ? `<p class="big">「金の車体色」を、すべてのマシンで使えます。</p>` : ""}${q.silver ? `<p class="big">「銀の車体色」を、すべてのマシンで使えます。</p>` : ""}${q.chrome ? `<p class="big">「黒いメッキの車体色」を、すべてのマシンで使えます。</p>` : ""}`;
      if (q.medal) ev = next(lg);
    },
  };
})(window.GAME);
