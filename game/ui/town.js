// game/ui/town.js - ストーリーの町の画面：地図の印・場所の案内・会話・予定表・なかま帳・レースのあと
(function (G) {
  const $ = (id) => document.getElementById(id), C = G.career, T = G.town, P = G.play, PL = G.TOWN, yen = (n) => n.toLocaleString("ja-JP") + " G", fmt = P.fmt, WX = { "": "晴れ", rain: "雨", fog: "霧" }, MED = ["", "銅", "銀", "金"];
  const KIND = { last: "勝ち残り", race: "レース", ko: "撃破数勝負", time: "タイムアタック", duel: "一騎打ち" }, RULE = { race: "3周。3位までに入賞", ko: "100秒間で撃破の多い順", time: "3周走り、いちばん速い1周で決まる", duel: "1対1で3周" };
  const M = new Proxy({}, { get: (_, k) => P.map[k] });      // 町の模型は、はじめて町に入るときに作る
  let sel = "home", now = null, sure = "", note = "", noteT = 0, talk = null, sheet = "", last = -1, box = [0, 0, 0, 0], tight = false, goT = 0, from = null;      // goT=車が出発するまで from=会話や予定表を開いたボタン
  const btn = (a, v, h, c, more) => `<button data-t="${a}" data-v="${v}" class="${c || ""}" ${more || ""}>${h}</button>`, hearts = (k) => { const n = T.lv(k); return `<i class="hts" aria-label="なかよし度${n}">${"♥".repeat(n)}<s>${"♥".repeat(5 - n)}</s></i>`; }, wx = (w, snow) => `<i class="wx ${w || "sun"}">${snow && w === "rain" ? "雪" : WX[w]}</i>`;
  // 絵は、画面を出したあとに1枚ずつ作る
  const seen = {}, pic = (id, c) => `<img class="${c || ""}" data-pic="${id}" alt="" ${seen[id] ? `src="${seen[id]}"` : ""}>`; let picT = 0;
  function fill() { clearTimeout(picT); const e = $("town").querySelector("img[data-pic]:not([src])"); if (!e || P.screen() !== "town") return; const id = e.dataset.pic; seen[id] = seen[id] || P.icon(id); for (const q of $("town").querySelectorAll("img[data-pic]")) if (q.dataset.pic === id) q.src = seen[id]; picT = setTimeout(fill, 0); }
  const shape = {}, pathOf = (id) => { const k = id.split("~")[0]; if (!shape[k]) { const c = document.createElement("canvas"); c.width = 216; c.height = 128; const x = c.getContext("2d"); x.scale(2, 2); P.shape2(x, new G.Track3(G.courseOf(k)), 108, 64, 7, 4, "#fff"); shape[k] = c.toDataURL(); } return shape[k]; };
  const when = (d, s) => `${T.month(d) + 1}か月目・${T.week(d) + 1}週　${G.TOWN_DOW[T.dow(d)]}曜の${G.TOWN_SLOT[s]}`;
  // ----- 上の帯：日付・天気・お金・次の大会まで -----
  function top() {
    const D = T.data, c = T.nextCup(), left = c.d - D.day, soon = left === 0 ? c.final ? D.slot === 0 ? "いま、予選の受付中" : "予選を通過！ いま、決勝の受付中" : D.slot === 0 ? "このあと、昼から" : "いま受付中" : `あと${left}日`;
    $("t_top").innerHTML = `<div class="day"><b>${T.month() + 1}<small>か月目</small> ${T.week() + 1}<small>週</small> ${G.TOWN_DOW[T.dow()]}<small>曜</small></b><span>${G.TOWN_SLOT.map((n, i) => `<i class="${i === D.slot ? "on" : i < D.slot ? "past" : ""}">${n}</i>`).join("")}</span>${wx(T.sky())}</div>${btn("sheet", "plan", `<small>${c.name}（${PL[c.place].jp}）</small><b>${soon}</b>`, "next" + (left < 2 ? " hot" : ""))}<p class="money">${yen(C.data.money)}</p><nav>${btn("sheet", "plan", "予定表")}${btn("sheet", "folk", "なかま帳")}${btn("home", "", "タイトル")}</nav>`;
  }
  // ----- 地図の印 -----
  const tag = (r) => r.ev ? evTag(r.ev) : r.name || KIND[r.type];
  function marks() {
    $("t_map").innerHTML = Object.keys(PL).map(k => { const r = now.races[k], w = now.at[k], J = now.jobs[k]; return btn("go", k, `${J ? `<em class="job${J.rush ? " ev" : ""}">${J.rush ? "急ぎの仕事" : "仕事"}</em>` : ""}${now.live && now.live.sale && k === "shop" ? `<em class="ev">売り出し</em>` : ""}${r ? `<em class="${r.ev ? "ev" : r.name ? "cup" : r.type}">${tag(r)}</em>` : ""}<b>${PL[k].jp}</b><b class="s">${PL[k].s}</b>${w.length ? `<span>${w.slice(0, 3).map(q => pic("@" + q)).join("")}${w.length > 3 ? `<u>+${w.length - 3}</u>` : ""}</span>` : ""}`, (k === sel ? "on" : "") + (r || J ? " has" : ""), `aria-label="${PL[k].jp}${J ? "　仕事" : ""}${r ? "　" + tag(r) : ""}${w.length ? "　" + w.length + "人" : ""}"`); }).join("");
  }
  // ----- 選んでいる場所の案内 -----
  const evTtl = (E) => E.kind === "season" ? G.TOWN_SEASON[E.id].ttl : E.kind === "story" ? G.TOWN_STORY[E.id].ttl : E.kind === "flash" ? G.TOWN_FLASH[E.id].ttl : G.TOWN_RULE[E.id].jp + (E.id === "same" ? "で走るレース" : "のレース"), evTag = (E) => E.kind === "season" ? G.TOWN_SEASON[E.id].tag : E.kind === "story" ? "できごと" : E.kind === "flash" ? G.TOWN_FLASH[E.id].tag : G.TOWN_RULE[E.id].s;
  // イベントの案内
  const evCard = (r) => {
    const E = r.ev, d = G.courseOf(r.course), o = T.event(r, 1), Q = G.TOWN_RULE[E.rule], S = E.kind === "season" ? G.TOWN_SEASON[E.id] : null, st = E.kind === "story" ? G.TOWN_STORY[E.id] : null, V = E.id === "away" ? G.TOWN_AWAY[r.who[0]] : null, side = (n) => r.who.filter((k, i) => r.team[i] === n).map(k => G.DRIVERS[k].jp).join("・"), P1 = G.TOWN_PRIZE[0] * [1, 1.4, 1.9, 2.5][T.data.rank] * (S ? 2.5 : V ? 2 : st ? 1.2 : 1.6);
    return `<section class="race ev ${E.kind}"><h3>${evTtl(E)}${Q && !S && !st ? "" : Q ? `<small>${Q.jp}</small>` : ""}</h3>${st ? `<div class="jask">${pic("@" + st.who[0])}${pic("@" + st.who[1])}<p>${G.DRIVERS[st.who[0]].jp}と${G.DRIVERS[st.who[1]].jp}が、何か話している</p></div>` : V ? `<div class="jask">${pic("@" + V.id)}<p>「${V.come}」<small>${V.jp}（${V.job}）${T.data.away[V.id] ? `　これまでに${T.data.away[V.id]}回勝った` : ""}</small></p></div>` : S || E.id === "dark" ? `<p class="lead">${(S || G.TOWN_FLASH.dark).txt}</p>` : ""}
      ${E.rule === "same" ? `<div class="crs">${pic("#" + o.me.id)}<p><b>${G.CAR_JP[o.me.id]}</b><small>きょう借りるマシン。自分のマシンは使いません</small></p></div>` : ""}<div class="crs"><img src="${pathOf(r.course)}" alt=""><p><b>${d.name}</b><small>${r.to !== r.place ? PL[r.to].jp + "で走る。" : ""}${d.tip}</small></p></div><p class="rule">${Q ? Q.how : V ? RULE.duel : E.id === "dark" ? G.TOWN_FLASH.dark.rule : RULE[r.type]}</p>
      ${r.team ? `<div class="teams">${[...new Set([0, ...r.team])].sort().map(n => `<p class="t${G.teamOf(n, !r.team.includes(2)).k}"><b>${G.teamOf(n, !r.team.includes(2)).jp}</b>${n ? "" : "あなた・"}${side(n)}</p>`).join("")}${r.free ? btn("mate", "", "組む相手をかえる") : ""}</div>` : V ? "" : `<ul class="who">${r.who.map(k => `<li>${pic("@" + k)}<span>${G.DRIVERS[k].jp}</span></li>`).join("")}</ul>`}
      <p class="prize">${r.team ? "勝てば" : V ? "勝てば" : "1位"} <b>${yen(Math.round(P1 / 10) * 10)}</b>${S && !T.data.sea.includes(+E.id) ? `<br><i class="sw" style="background:${S.hue}"></i>メダルを取ると「${S.hjp}」の塗装がもらえる` : ""}</p>${st ? btn("hear", "", "話を聞く", "go", "data-first") : btn("race", r.place, V ? "勝負する" : "出場する", "go", "data-first")}</section>`;
  };
  const saleCard = (l) => `<section class="race ev flash"><h3>${G.TOWN_FLASH.sale.ttl}</h3><p class="lead">${G.TOWN_FLASH.sale.txt}</p><ul class="sale">${l.map(id => { const p = G.part(id), own = C.data.parts.includes(id); return `<li>${pic(id)}<b>${p.jp}</b>${own ? "<small>持っている</small>" : `<s>${yen(p.price)}</s><u>${yen(C.price(id))}</u>`}</li>`; }).join("")}</ul></section>`;
  const raceCard = (r) => { if (r.ev) return evCard(r); const d = G.courseOf(r.course), o = T.event(r, 1), cup = !!r.name; return `<section class="race ${cup ? "cup" : ""}"><h3>${r.name || "草レース"}<small>${KIND[r.type]}</small></h3><div class="crs"><img src="${pathOf(r.course)}" alt=""><p><b>${d.name}</b><small>${d.tip}</small></p></div><p class="rule">${r.heat ? "3周。3位までに入ると、昼の決勝に進める" : r.final ? `スタートは、予選${T.data.heat.pl + 1}位の${r.grid + 1}番め。3周。優勝すると、来月から相手が一段強くなり、お店の品も増える` : RULE[r.type]}${o.times ? `<br>${o.times.map((t, i) => "金銀銅"[i] + " " + fmt(t)).join("　")}` : ""}</p>${r.who.length ? `<ul class="who">${r.who.map(k => `<li>${pic("@" + k)}<span>${G.DRIVERS[k].jp}</span></li>`).join("")}</ul>` : ""}${r.other ? `<p class="oth">別の組：${r.other.map(k => G.DRIVERS[k].jp).join("・")}<br>この中の3人も、決勝に進みます</p>` : ""}<p class="prize">1位 <b>${yen(Math.round(G.TOWN_PRIZE[0] * [1, 1.4, 1.9, 2.5][T.data.rank] * (r.final ? 5 : r.heat ? 1 : cup ? 2.4 : 1) / 10) * 10)}</b></p>${btn("race", r.place, r.heat ? "予選に出る" : r.final ? "決勝に出る" : cup ? "大会に出る" : "出場する", "go", "data-first")}</section>`; };
  // 仕事の案内：頼む人・頼みごと・すること・もらえるお金
  const jobCard = (J) => { const Q = G.TOWNFOLK[J.who].job, K = G.TOWN_JOB[J.kind], d = G.courseOf(J.course), wd = J.kind === "sweep" ? G.TOWN_DUST[J.to][0] + "の片づけ" : J.what; return `<section class="race job"><h3>${J.rush ? "急ぎの仕事" : "仕事"}<small>${K.jp}：${wd}</small></h3><div class="jask">${pic("@" + J.who)}<p>「${Q.ask}」<small>${G.DRIVERS[J.who].jp}</small></p></div><div class="crs"><img src="${pathOf(J.course)}" alt=""><p><b>${d.name}</b><small>${J.to === J.place ? "" : PL[J.to].jp + "で走る。"}相手はいません</small></p></div><p class="rule">${J.rush ? `<b>${G.TOWN_FLASH.rush.txt}</b><br>` : ""}${K.how}</p><p class="prize">お礼 <b>${yen(T.pay(0, J.rush))}</b> ～ <b>${yen(T.pay(2, J.rush))}</b></p>${btn("job", J.place, "引き受ける", "go", "data-first")}</section>`; };
  function panel() {
    const p = PL[sel], r = now.races[sel], w = now.at[sel], D = T.data, cup = now.cup, fans = cup && cup.place === sel ? T.WHO.filter(k => T.lv(k) >= 5 && !r.who.includes(k) && !(r.other || []).includes(k)) : [], toC = T.nextCup(), wait = (toC.d - D.day) * 3 + (toC.final ? 0 : 1) - D.slot; let h = `<h2>${p.jp}</h2>${note ? `<p class="note" role="status">${note}</p>` : ""}`;
    if (r) h += raceCard(r); if (now.jobs[sel]) h += jobCard(now.jobs[sel]); if (sel === "shop" && now.live && now.live.sale) h += saleCard(now.live.sale);
    if (now.show && now.show.place === sel) h += `<p class="fans"><b>いま、町の大会の決勝</b><br>${D.heat && D.heat.d === D.day ? "予選で敗れたので、見る側です。" : "予選に出なかったので、見る側です。"}決勝の6人：${now.show.who.map(k => G.DRIVERS[k].jp).join("・")}</p>`;
    if (fans.length) h += `<p class="fans">応援に来ている：${fans.map(k => G.DRIVERS[k].jp).join("・")}</p>`;
    if (sel === "home") h += `<div class="do">${btn("hub", "part", "ガレージに入る", "go", "data-first")}${btn("rest", 1, sure === "rest1" ? "大会に出ないで休む" : `${D.slot < 2 ? G.TOWN_SLOT[D.slot + 1] + "まで" : "明日の朝まで"}休む`)}${D.slot < 2 ? btn("rest", 3 - D.slot, sure === "rest" + (3 - D.slot) ? "大会に出ないで休む" : "明日の朝まで休む") : ""}${wait <= 0 ? "" : btn("tocup", "", "大会の時間まで休む")}</div><p class="tip">レースか仕事を1回すると、時間が1つ進みます。買い物・整備・おしゃべりでは進みません。</p>`;
    if (sel === "shop") h += `<div class="do">${btn("hub", "shop", "お店に入る", "go", "data-first")}</div>`;
    if (w.length) h += `<h4>ここにいる人</h4><ul class="here">${w.map(k => { if (G.DRIVERS[k].away) return `<li>${pic("@" + k)}<div><b>${G.DRIVERS[k].jp}</b><small>${G.DRIVERS[k].age}歳・${G.DRIVERS[k].job}</small><small>${G.DRIVERS[k].bio}</small></div></li>`; const q = G.DRIVERS[k], done = D.talk[k] === D.day; return `<li>${pic("@" + k)}<div><b>${q.jp}</b>${hearts(k)}<small>${q.job}</small></div>${btn("talk", k, done ? "また話す" : "話す", done ? "" : "new")}${p.venue || !cup ? btn("spar", k, "ひと勝負") : ""}</li>`; }).join("")}</ul>`; else if (!r && sel !== "home" && sel !== "shop") h += `<p class="tip">いまは、だれもいません。</p>`;
    if (p.venue) h += `<div class="do">${btn("solo", sel, "ここで練習する")}</div><p class="tip">練習では、時間は進みません。きょうは「${G.courseOf(T.course(sel, D.day, D.slot)).name}」です。</p>`;
    $("t_body").innerHTML = h;
  }
  // ----- 予定表 -----
  function plan() {
    const D = T.data, m0 = T.month() * 28, c = T.nextCup(); let h = `<h2>${T.month() + 1}か月目の予定<small>季節は${G.TOWN_SEASON[T.season()].jp}</small></h2><div class="cal">${G.TOWN_DOW.map(d => `<b>${d}</b>`).join("")}`;
    for (let i = 0; i < 28; i++) { const d = m0 + i, q = T.sunday(d) ? T.cupAt(d) : null, nt = T.notice(d), res = q && D.cup.find(x => x.d === d), s = [0, 1, 2].map(j => T.sky(d, j)), w = q ? s[1] : s.find(x => x) || ""; h += `<div class="${d === D.day ? "today" : d < D.day ? "past" : ""}${q ? " cup" : nt ? " evd" : ""}"><small>${i + 1}日</small>${wx(w, q && PL[q.place].venue === "snow")}${nt ? `<b>${nt.tag}</b><span>${PL[nt.place].s}</span>` : ""}${q ? `<b>${q.name}</b><span>${PL[q.place].jp}${q.final ? "<br>朝 予選・昼 決勝" : ""}</span>${res ? `<em class="m${res.m}">${res.m ? MED[res.m] + "メダル" : res.h ? "予選で敗退" : "入賞ならず"}</em>` : ""}` : ""}</div>`; }
    const cd = G.courseOf(c.course), sf = [...new Set([cd.surf, ...cd.features.filter(f => f.type === "surf").map(f => f.to)])].map(s => G.SURFACES[s].jp).join("・"), rk = Object.entries(D.pts).sort((a, b) => b[1] - a[1]).slice(0, 4);
    return h + `</div><p class="tip">行事や変わったレースは、その日の昼か夕方に。このほかにも、町を歩いていると出来事が起きることがあります。</p><div class="nx"><img src="${pathOf(c.course)}" alt=""><p><b>次は ${c.name}：${cd.name}</b><br>${PL[c.place].jp}・路面は${sf}<br>${cd.tip}</p></div>${rk.length ? `<p class="tip">町の大会は、朝の予選で3位までに入ると、昼の決勝に進めます。今月の成績のよい人が出てきます。いまの上位：${rk.map(([k, v]) => `${G.DRIVERS[k].jp}（${v}点）`).join("・")}</p>` : ""}`;
  }
  // ----- なかま帳 -----
  function folk() {
    const at = {}; for (const p in now.at) for (const k of now.at[p]) at[k] = p; const met = T.WHO.filter(k => T.data.f[k]).sort((a, b) => (T.data.f[b] - T.data.f[a]) || G.DRIVERS[a].age - G.DRIVERS[b].age), un = T.WHO.length - met.length;
    return `<h2>なかま帳<small>${met.length} / ${T.WHO.length}人</small></h2>${met.length ? `<ul class="folk">${met.map(k => { const q = G.DRIVERS[k], g = T.data.gift.includes(k); return `<li>${pic("@" + k)}<div><b>${q.jp}</b>${hearts(k)}<small>${G.TOWN_LV_JP[T.lv(k)]}・${q.job}</small><p>${q.ex}</p>${at[k] ? `<p class="at">いま：${PL[at[k]].jp}</p>` : ""}${g ? `<p class="gv">もらった物：${G.part(G.TOWNFOLK[k].gift).jp}</p>` : ""}</div></li>`; }).join("")}</ul>` : ""}<p class="tip">${un ? `まだ会っていない人が${un}人います。` : "町のみんなに会いました。"}いっしょに走る、話す、ひと勝負をすると仲よくなります。友だちになると、部品をくれます。</p>`;
  }
  // ----- 会話 -----
  function say() {
    const q = talk, ln = q.lines[q.i], pair = Array.isArray(ln), k = pair ? ln[0] : q.who, d = G.DRIVERS[k], g = q.gift, end = q.i >= q.lines.length - 1; let more = "", act = btn("say", "", end ? "またね" : "つぎへ", "go", "data-first");
    if (end) { if (g) { const p = G.part(g.id); more = `<div class="gift">${pic(g.id)}<p>${g.money ? `<b>${p.jp}</b>はもう持っているので、お礼に ${yen(g.money)} をもらった` : `<b>${p.jp}</b>をもらった！<small>○ ${p.good}<br>× ${p.bad}</small>`}</p></div>`; act = g.money ? btn("say", "", "ありがとう", "go", "data-first") : btn("wear", g.id, "さっそく付ける", "go", "data-first") + btn("say", "", "しまっておく"); } else if (q.paint) more = `<div class="gift"><i class="sw" style="background:${T.hue(k)}"></i><p><b>${d.jp}の色</b>の塗装を教えてもらった！<small>ガレージの「色」で使えます</small></p></div>`; if (q.up) more += `<p class="up">${d.jp}と「${G.TOWN_LV_JP[q.up]}」になった</p>`; }
    if (q.story && end) act = btn("race", q.story, "いっしょに走る", "go", "data-first") + btn("say", "", "あとで");
    $("t_talk").innerHTML = `<div class="bx">${pic("@" + k + (q.gift || q.up ? ":win" : ""))}<div><h3>${d.jp}${hearts(k)}</h3><p class="ln">${pair ? ln[1] : ln}</p>${more}<div class="act">${act}</div></div></div>`; $("t_talk").hidden = false;
  }
  // ----- 十字キー：地図の札・右の板・上の帯の3つを行き来する -----
  const onMark = () => $("t_map").querySelector(".on"), zone = () => ["t_map", "t_panel", "t_top"].find(i => $(i).contains(document.activeElement)) || "", first = () => $("t_body").querySelector("[data-first]") || $("t_body").querySelector("button"), put = (b) => { if (!b) return false; b.style.visibility = ""; b.focus({ preventScroll: true }); return true; };
  // 札を選ぶ：動かしただけで板も変わる。車は、少し止まったら向かう
  function hover(k) {
    if (noteT > 0) noteT = 0.001;      // 「月曜の昼」などの表示が、矢印にかぶらないように
    if (k !== sel) { sel = k; note = sure = ""; panel(); $("t_panel").scrollTop = 0; fill(); lay(); M.look(k); goT = 0.3; for (const b of $("t_map").children) b.classList.toggle("on", b.dataset.v === k); }
    put(onMark());
  }
  // 地図の中で、押した向きのいちばん近い場所。札の大きさではなく、町の中の位置で決める
  function toward(dx, dy) {
    const [x0, y0] = M.where(sel), as = innerWidth / innerHeight; let best = null, bs = 1e9; for (const k in PL) { if (k === sel) continue; const [x, y] = M.where(k), X = (x - x0) * as, Y = y - y0, f = dx ? X * dx : Y * dy, c = Math.abs(dx ? Y : X); if (f < 0.012 || c > f * 2.6) continue; const s = f + c * 1.6; if (s < bs) { bs = s; best = k; } } return best;
  }
  const leave = () => { if (goT > 0) { goT = 0; M.go(sel, () => { }); } M.skip(); };
  function draw(f) {
    const a = document.activeElement, keep = a && a.dataset && a.dataset.t ? [a.dataset.t, a.dataset.v] : null; now = T.now(); top(); marks(); panel(); $("t_sheet").hidden = !sheet; if (sheet) $("t_sheet").innerHTML = `<div class="bx">${sheet === "plan" ? plan() : folk()}<div class="act">${btn("sheet", "", "とじる", "go", "data-first")}</div></div>`; else $("t_sheet").innerHTML = ""; $("t_talk").hidden = true; if (talk) say(); else $("t_talk").innerHTML = ""; fill(); lay();
    const root = talk ? $("t_talk") : sheet ? $("t_sheet") : $("town"), b = !f && keep && root.querySelector(`[data-t="${keep[0]}"][data-v="${keep[1]}"]`) || (root === $("town") ? !f && from && root.querySelector(`[data-t="${from[0]}"][data-v="${from[1]}"]`) || onMark() : root.querySelector("[data-first]")); if (root === $("town")) from = null; if (b) b.focus({ preventScroll: true });
  }
  // 地図の、板にかくれない範囲
  function lay() { const w = innerWidth, h = innerHeight, t = $("t_top").getBoundingClientRect(), p = $("t_panel").getBoundingClientRect(); tight = p.width > w * 0.7; box = tight ? [0, t.bottom, w, p.top] : [0, t.bottom, p.left, h]; }
  const tell = (s) => { $("t_note").innerHTML = s; $("t_note").className = "on"; noteT = 2.6; };
  // 時間が変わったときの知らせに、起きていることを1つ添える
  const news = () => { const v = T.live(T.data.slot), N = T.notice(T.data.day); return v ? `<small>${v.sale ? "お店で売り出し" : PL[v.place].s + "で、" + (v.job ? "急ぎの仕事" : v.race.ev.kind === "story" ? "何か起きている" : v.race.ev.id === "away" ? "よその町の人が待っている" : evTtl(v.race.ev))}</small>` : N && T.data.slot === 0 ? `<small>きょうの昼から、${N.tag}</small>` : ""; };
  const solo = (p) => { const c = C.car(); P.run({ type: "solo", course: T.course(p, T.data.day, T.data.slot), noItems: true, laps: 999, rivals: [], me: { id: c.id, spec: C.spec(), color: c.color || null, name: "あなた", parts: Object.assign({}, c.parts) }, town: { practice: 1, place: p } }); };
  const rest = (n) => { T.pass(n); note = ""; look(); draw(); tell(when(T.data.day, T.data.slot) + news()); }, look = () => { const e = T.today(), v = T.live(T.data.slot), dark = !!(v && v.race && v.race.ev.id === "dark"); M.sky(T.data.slot, T.sky(), dark); M.season(T.season()); M.fest(v && v.race && v.race.ev.kind !== "story" ? v.place : v && v.sale ? "shop" : null, e && e.kind === "season" && T.data.slot ? T.season() : -1, T.data.slot); };
  const ACT = {
    go: v => { note = ""; sel = v; goT = 0; M.go(v, () => { }); draw(); $("t_panel").scrollTop = 0; }, home: () => P.show("home"), sheet: v => { if (v) from = ["sheet", v]; sheet = v; draw(!!v); }, hub: v => { leave(); G.hub.enter(v); },
    hear: () => { const l = now.live, S = G.TOWN_STORY[l.race.ev.id]; from = ["hear", ""]; talk = { who: S.who[0], i: 0, lines: S.pre, up: 0, gift: null, story: l.place }; draw(true); }, mate: () => { const r = now.races[sel], e = T.today(); e.mate = r.free[(r.free.indexOf(r.mate) + 1) % r.free.length]; T.save(); draw(); },
    race: v => { talk = null; leave(); P.run(T.event(now.races[v], P.seed())); }, job: v => { leave(); P.run(T.jobEvent(now.jobs[v], P.seed())); }, solo: v => { leave(); solo(v); }, spar: v => { leave(); const p = PL[sel].venue ? sel : T.RACE.map(k => [Math.hypot(PL[k].x - PL[sel].x, PL[k].z - PL[sel].z), k]).sort((a, b) => a[0] - b[0])[0][1]; P.run(T.event({ type: "duel", spar: 1, who: [v], place: p, course: T.course(p, T.data.day, T.data.slot) }, P.seed())); },
    talk: v => { from = ["talk", v]; talk = Object.assign(T.talk(v), { i: 0 }); draw(true); }, say: () => { if (++talk.i >= talk.lines.length) talk = null; draw(!!talk); }, wear: v => { C.fit(v); talk = null; note = G.part(v).jp + " を付けた！"; mine(); draw(); },
    rest: v => { const D = T.data; const c = T.nextCup(), at = c.final ? D.slot : 1; if (c.d === D.day && D.slot + +v > at && sure !== "rest" + v) { sure = "rest" + v; note = `きょうは${T.nextCup().name}の日です。もう一度押すと、出ないで休みます。`; draw(); return; } sure = ""; rest(+v); }, tocup: () => { const c = T.nextCup(); rest((c.d - T.data.day) * 3 + (c.final ? 0 : 1) - T.data.slot); sel = c.place; goT = 0; M.go(sel, () => { }); draw(true); },
  };
  $("town").addEventListener("click", (e) => { const b = e.target.closest("button[data-t]"); if (!b || b.disabled) return; if (b.dataset.t !== "rest") sure = ""; ACT[b.dataset.t](b.dataset.v); if (b.dataset.t === "go" && document.body.classList.contains("bykey")) put(first()); });      // キーとパッドの決定は、板の中へ進む
  const mine = () => { const c = C.car(); M.set(c.id, c.color, c.parts); };
  G.townUI = {
    evTitle: evTtl,
    open() {
      C.mode(false); if (!T.data) T.load(); if (!C.data) return G.hub.enter("car"); const first = !T.data; if (first) { T.fresh(); talk = { who: "sakura", i: 0, lines: ["ようこそ、この町へ！ わたしはサクラ。ここでは、みんなラジコンで走ってるの", "ふだんは、あちこちで草レースをやってるよ。日曜の昼は、大会の日。月末の町の大会だけは、朝に予選があるよ", "賞金で部品をそろえて、大会にそなえよう。町の人と仲よくなると、いいことがあるかもね"], up: 0, gift: null }; }
      sheet = first ? "" : sheet; mine(); look(); const t = T.data.day * 3 + T.data.slot; if (last < 0) M.place(sel); draw(true); $("t_panel").scrollTop = 0; if (last >= 0 && t !== last) tell(when(T.data.day, T.data.slot) + news()); last = t;
    },
    back() { if (talk) { talk = null; draw(); return true; } if (sheet) { sheet = ""; draw(); return true; } if (document.body.classList.contains("bykey") && zone() !== "t_map") return put(onMark()); return false; },
    // 十字キー。地図の中はここで動かし、板と帯の中は、動ける先のボタンを返す
    step(dx, dy) { const z = zone(); if (!z) { put(onMark()); return null; } if (z === "t_map") { const k = toward(dx, dy); if (k) hover(k); else if (tight ? dy > 0 : dx > 0) put(first()); else if (dy < 0) put($("t_top").querySelector("button")); return null; } return [...$(z).querySelectorAll("button:not([disabled])")]; },
    // 板や帯のはしまで来たとき
    edge(dx, dy) { const z = zone(); if (z === "t_top" ? dy > 0 : tight ? dy < 0 : dx < 0) put(onMark()); else if (z === "t_panel" && dy < 0) put($("t_top").querySelector("nav button")); }, get modal() { return talk ? $("t_talk") : sheet ? $("t_sheet") : null; }, reset() { talk = from = null; goT = 0; sheet = ""; sel = "home"; last = -1; },
    // 毎コマ：模型を動かし、印を場所に合わせる
    update(dt, w, h) {
      if (goT > 0 && (goT -= dt) <= 0) M.go(sel, () => { }); M.update(dt, w, h, box); if (noteT > 0 && (noteT -= dt) <= 0) $("t_note").className = ""; const W = box[2] - box[0], Hh = box[3] - box[1], q = [];
      for (const b of $("t_map").children) { const [x, y] = M.where(b.dataset.v), X = x * w, Y = y * h, off = X < box[0] - 10 || X > box[2] + 10 || Y < box[1] || Y > box[3] + 20; b.style.visibility = off ? "hidden" : ""; if (!off) q.push([b, X, Y]); }
      for (const [b, X, Y] of q) { const on = b.classList.contains("on"), k = on ? 1.14 : 1, bw = b.offsetWidth * k / 2 + 5, up = on && document.body.classList.contains("bykey") ? 40 : 5; b.style.transform = `translate(${Math.max(box[0] + bw, Math.min(box[2] - bw, X))}px,${Math.max(box[1] + b.offsetHeight * k + up, Y)}px) translate(-50%,-100%)${on ? ` scale(${k})` : ""}`; }
    }, lay,
    // 仕事のあと
    worked(o, w, t) {
      const J = o.town.job, q = T.jobDone(o, w, t), Q = G.TOWNFOLK[J.who].job, K = G.TOWN_JOB[J.kind]; $("rh").textContent = ["仕事おわり", "よい仕事！", "上出来！"][q.grade]; $("rs").textContent = `${K.unit} ${J.kind === "sweep" ? Math.round(w.rate() * 100) + "%" : `${w.got} / ${w.n}`}　かかった時間 ${fmt(t)}`;
      $("rew").innerHTML = `<div class="rwd"><dl><div><dt>お礼</dt><dd>${yen(q.base)}</dd></div>${q.kb ? `<div><dt>早く終えた</dt><dd>+${yen(q.kb)}</dd></div>` : ""}<div><dt>所持金</dt><dd>${yen(C.data.money)}</dd></div></dl></div><blockquote><img class="qf" alt="" src="${P.icon("@" + J.who + (q.grade ? ":win" : ""))}"><b>${G.DRIVERS[J.who].jp}</b>「${q.grade ? Q.end : "ここまでで、じゅうぶん。ありがとう"}」</blockquote>${q.ups.map(u => `<p class="mate">${G.DRIVERS[u[0]].jp}と「${G.TOWN_LV_JP[u[1]]}」になった</p>`).join("")}`;
    },
    // 結果の画面
    reward(o, r, all) {
      const q = T.finish(o, r, all), t = o.town, W = o.who, nm = (l) => l.map(k => G.DRIVERS[k].jp).join("・"); $("rh").textContent = q.next ? `${r.rank + 1}位　${q.next.ok ? "予選通過！" : "予選敗退"}` : o.type === "time" ? (q.medal ? MED[q.medal] + "メダル！" : "目標にとどかず") : o.type === "duel" ? W.jp + (q.medal ? "に勝った！" : "に負けた") : q.ev && q.ev.tm ? q.ev.tm.pl === 0 ? (q.ev.tm.list.length < 3 ? "紅組" : "あなたの組") + "の勝ち！" : q.ev.tm.list.length > 2 ? `あなたの組は${q.ev.tm.pl + 1}位` : "紅組の負け" : o.type === "last" && r.rank === 0 ? "最後まで残った！" : q.champ ? "町のチャンピオン！" : r.rank === 0 ? t.cup ? t.name.split(" ")[0] + " 優勝！" : "優勝！" : `${r.rank + 1}位`;
      if (o.type === "time") $("rs").textContent = `いちばん速い1周 ${fmt(r.best)}　目標 ` + o.times.map((v, i) => "金銀銅"[i] + " " + fmt(v)).join("・");
      $("rew").innerHTML = `<div class="rwd"><i class="md ${q.medal ? "m" + q.medal : ""}">${MED[q.medal] || "－"}</i><dl><div><dt>賞金</dt><dd>${yen(q.base)}</dd></div>${q.kb ? `<div><dt>撃破 ${r.kos}回</dt><dd>+${yen(q.kb)}</dd></div>` : ""}<div><dt>所持金</dt><dd>${yen(C.data.money)}</dd></div></dl></div>${W ? `<blockquote><img class="qf" alt="" src="${P.icon("@" + W.key + (q.medal ? ":sad" : ":win"))}"><b>${W.jp}</b>「${q.medal ? W.lose : W.win}」</blockquote>` : ""}${q.ev ? evRes(q.ev) : ""}${q.next ? `<p class="big">${q.next.ok ? "昼の決勝に進みます。それまでに、ガレージで調整できます。" : "決勝には進めませんでした。来月の町の大会で、また挑戦できます。"}</p><p class="mate">決勝に残った人：${nm([...q.next.who, ...q.next.go])}</p>` : ""}${q.up ? `<p class="big">来月から、相手が一段強くなります。お店には新しい品が入りました。</p>` : ""}${q.champ ? `<p class="big">町でいちばん速いのは、あなたです。これからも、毎月の大会は続きます。</p>` : ""}${q.ups.length ? `<p class="mate">${[1, 2, 3, 4, 5].map(n => [n, q.ups.filter(u => u[1] === n)]).filter(x => x[1].length).map(([n, l]) => `${l.map(u => G.DRIVERS[u[0]].jp).join("・")}と「${G.TOWN_LV_JP[n]}」になった`).join("<br>")}</p>` : ""}`;
    },
  };
  // イベントの結果：組の点・もらった塗装・2人の会話
  const evRes = (e) => `${e.tm ? `<div class="teams">${e.tm.list.map((l, i) => `<p class="t${G.teamOf(l.t, e.tm.list.length < 3).k}"><b>${i + 1}位 ${G.teamOf(l.t, e.tm.list.length < 3).jp}　${l.p}点</b>${l.who.map(k => k ? G.DRIVERS[k].jp : "あなた").join("・")}</p>`).join("")}</div>` : ""}${e.paint ? `<p class="big"><i class="sw" style="background:${e.paint.hue}"></i>「${e.paint.hjp}」の塗装をもらった！ ガレージの「色」で使えます。</p>` : ""}${e.story ? `<div class="lines">${e.story.map(([k, s]) => `<blockquote><img class="qf" alt="" src="${P.icon("@" + k)}"><p><b>${G.DRIVERS[k].jp}</b><br>「${s}」</p></blockquote>`).join("")}</div>` : ""}`;
  addEventListener("resize", () => { if (P.screen() === "town") lay(); });
})(window.GAME);
