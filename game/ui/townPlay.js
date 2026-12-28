// game/ui/townPlay.js - 町の「ワクワク」の画面：ひろう・ひみつ基地・駄菓子屋・祭りの出店・お兄ちゃん・たからばこ（決まりは core/town.js、中身は data/townPlay.js）
(function (G) {
  const C = G.career, T = G.town, D = () => T.data, yen = (n) => n.toLocaleString("ja-JP") + " G";
  // H＝ui/town.js の道具 { btn, pic, draw, tell, pathOf }。板に足す文字・押したときの動き・上に重ねる札を返す
  G.makeTownPlay = function (H) {
    const { btn, pic } = H, $ = (id) => document.getElementById(id); let pop = null, game = null;      // pop＝もらった物などの札 game＝出店の遊び
    const cant = (n) => C.data.money < n ? "disabled" : "", toyName = (k) => G.TOYS[k].jp, itemOf = (k) => G.ITEMS3[G.TOYS[k].item];
    const show = (o) => { pop = o; H.draw(true); };
    const decoBtn = (id) => btn("pw", id, "マシンに付ける", "go", "data-first") + btn("pclose", "", "しまっておく");
    const U = {
      // ----- 場所の板に足すもの -----
      card(sel) {
        if (D().nat.in) return "";
        const q = T.shine(); let h = q && q.place === sel ? `<section class="race shine"><h3>この近くで、何か光っている！</h3><p class="rule">歩いてさがしてみよう。さわると、ひろえる</p></section>` : ""; const S = T.stalls();
        h += U.swapCard(sel); const mp = T.maps().filter(R => !!G.PORT[R.dig[0]] === D().port.in); if (mp.length && !["station", "home", "shop", "candy", "cafe", "room", "eki", "yu"].includes(sel)) h += `<section class="race dig"><h3>宝の地図<small>${mp.length}枚</small></h3><p class="lead">${mp.map(R => `「${R.hint}」`).join("<br>")}</p>${btn("dig", sel, T.canDig() ? "ここを掘ってみる" : "手がいたい。次の時間に、また掘ろう", "", T.canDig() ? "" : "disabled")}${btn("sheet", "box", "地図を見る")}</section>`; if (D().port.in) return h;
        if (S === sel) h += `<section class="race stall"><h3>お祭りの出店<small>1回 ${yen(G.STALL_COST)}</small></h3><ul class="toys">${Object.entries(G.TOWN_STALL).map(([k, s]) => { const n = T.left(k); return `<li>${pic(s.prize)}<div><b>${s.jp}</b><small>${D().deco[s.prize] ? "景品：おもちゃ" : `3回とも成功で「${G.DECO[s.prize].jp}」`}</small></div>${btn("stall", k, n ? `遊ぶ<small>あと${n}回</small>` : "またね", "", n && !cant(G.STALL_COST) ? "" : "disabled")}</li>`; }).join("")}</ul></section>`;
        if (sel === "candy") h += U.candy(); if (sel === "base") h += U.base(); if (sel === "home" && D().loan) h += `<p class="tip"><b>${G.part(D().loan.id).jp}</b>を、${G.DRIVERS[G.TOWN_BRO.who].jp}から借りています。日曜の大会が終わったら返します。</p>`; return h;
      },
      candy() {
        const P = G.CANDY, here = H.now().at.candy.includes("tome"), l = G.TOWN_TOME, all = T.lack().length, pk = D().pocket;
        return `<section class="race candy"><div class="jask">${here ? pic("@tome") : pic("ame")}<p>${here ? `「${l[D().day % l.length]}」<small>トメ（店番）</small>` : "店番は、おでかけ中。お代は木の箱へ、と書いてある"}</p></div>
          <ul class="toys"><li>${pic("capsule")}<div><b>ガチャガチャ</b><small>マシンの飾りとシール。${all ? `まだ持っていないもの ${all}種類` : "全部そろった！"}</small></div>${btn("gacha", "", `回す<small>${yen(P.gacha)}</small>`, "", "data-first " + cant(P.gacha))}</li><li>${pic("ame")}<div><b>くじ引き</b><small>当たりは、おもちゃ。もう1本もあるよ</small></div>${btn("kuji", "", `引く<small>${yen(P.kuji)}</small>`, "", cant(P.kuji))}</li></ul>
          <h4>おもちゃ<small>1つだけポケットに入れて、レースのはじめから使える</small></h4><ul class="toys">${Object.keys(G.TOYS).map(k => `<li>${pic(k)}<div><b>${toyName(k)}</b><small>${itemOf(k).d}${D().toys[k] ? `・${D().toys[k]}個持っている` : ""}${pk === k ? "・ポケットの中" : ""}</small></div>${btn("toy", k, `買う<small>${yen(P.toy)}</small>`, "", cant(P.toy))}</li>`).join("")}</ul></section>`;
      },
      base() {
        const B = G.TOWN_BASE[D().base], n = B.n, dup = T.dups(), kid = H.now().at.base.some(k => G.TOWN_KID[k]);
        return `<section class="race den"><h3>${B.jp}<small>${D().base}段め / ${G.TOWN_BASE.length - 1}</small></h3><p class="lead">${B.txt}</p>${n ? `<div class="mat">${pic("stuff")}<p>材料 <b>${D().mat}</b> / ${n}<small>町で光っている物をひろうと、見つかることがある</small></p></div>${btn("build", "", D().mat >= n ? "みんなで、基地を作る！" : `材料が、あと${n - D().mat}個`, "go", (D().mat >= n ? "data-first" : "disabled"))}` : ""}${dup ? `<p class="rule">だぶった飾り ${dup}個。2つで、持っていない飾り1つと取りかえっこ${kid ? "" : "（小学生のだれかがいるときに）"}</p>${btn("trade", "", "取りかえっこする", "", kid && dup > 1 && T.lack().length ? "" : "disabled")}` : ""}</section>`;
      },
      broCard(r) { const p = G.part(r.bro), Q = G.TOWN_BRO, d = G.courseOf(r.course); return `<section class="race bro"><h3>近所のお兄ちゃん<small>一騎打ち</small></h3><div class="jask">${pic("@" + Q.who)}<p>「${r.call}」<small>${G.DRIVERS[Q.who].jp}（${G.DRIVERS[Q.who].job}）</small></p></div><div class="gift">${pic(p.id)}<p><b>${p.jp}</b><small>○ ${p.good}<br>× ${p.bad}</small></p></div><p class="lead">「${r.last3 ? Q.ask3 : Q.ask}」</p><div class="crs"><img src="${H.pathOf(r.course)}" alt=""><p><b>${d.name}</b><small>${r.to !== r.place ? G.TOWN[r.to].jp + "で走る。" : ""}${d.tip}</small></p></div>${btn("race", r.place, "勝負する！", "go", "data-first")}</section>`; },
      lent: (q) => q ? `<p class="big">${pic(q.id)}<b>${G.part(q.id).jp}</b>${q.keep ? "を、もらった！" : "を、次の大会まで貸してもらった！"} ガレージのパーツで付けられます。</p>` : "",
      // ----- 物々交換 -----
      goods: (id) => G.TOWN_BOX[id] ? G.TOWN_BOX[id].jp : G.TOWN_GOODS[id],
      swapCard(sel) { const w = H.now().at[sel] || []; return T.swaps().filter(q => w.includes(q.who)).map(q => `<section class="race swap"><h3>交換しない？<small>${G.DRIVERS[q.who].jp}</small></h3><div class="jask">${pic("@" + q.who)}<p>「${q.ask}」</p></div><div class="swp"><span>${pic(q.want)}<b>${U.goods(q.want)}</b></span><i>→</i><span>${pic(q.give)}<b>${U.goods(q.give)}</b></span></div>${btn("swap", q.R.id, !q.have ? `${U.goods(q.want)}を、まだ持っていない` : q.lv ? "もう少し仲よくなると、交換できる" : "交換する！", "go", q.ok ? "data-first" : "disabled")}</section>`).join(""); },
      // 港町の人なら、名前に「港町の」を付ける
      from: (k) => (G.PORTFOLK[k] ? "港町の" : "") + G.DRIVERS[k].jp,
      // 宝の地図：掘る町の形を、古い紙に描く。家（港町は駅）から×印まで、点線が続く。場所の名前は書いていない
      mapSvg(R) {
        const pt = !!G.PORT[R.dig[0]], P = pt ? G.PORT : G.TOWN, X = (x) => 150 + x * (pt ? 6.8 : 7.7), Y = (z) => pt ? 98 + z * 7 : 104 + z * 6.4, t = P[R.dig[0]], h = pt ? P.eki : P.home, r = (i) => { const v = Math.sin(i * 91.3 + R.step.length * 7) * 4375.5; return v - Math.floor(v); }; let s = `<rect width="300" height="200" fill="#e6cd98"/>`; for (let i = 0; i < 26; i++) s += `<circle cx="${r(i) * 300}" cy="${r(i + 40) * 200}" r="${4 + r(i + 80) * 16}" fill="#c9a765" opacity=".18"/>`;
        const ink = 'fill="none" stroke="#6a4522" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'; for (let i = 0; i < 9; i++) { const x = 108 + i * 22; s += `<path ${ink} opacity=".55" d="M${x - 9} 24l9 -${10 + r(i) * 8}l9 ${10 + r(i) * 6}"/>`; } for (let i = 0; i < 5; i++) s += `<path ${ink} opacity=".55" d="M${214 + i * 14} ${188 - i * 13}q5 -6 10 0t10 0t10 0"/>`; for (let i = 0; i < 7; i++) s += `<path ${ink} opacity=".45" d="M${14 + i * 11} ${20 + r(i) * 26}m-4 0h8m-4 -4v8m-3 -7l6 6m0 -6l-6 6"/>`;
        if (pt) for (let j = 0; j < 2; j++) for (let i = 0; i < 9 - j * 2; i++) s += `<path ${ink} opacity=".5" d="M${16 + j * 14 + i * 24} ${184 - j * 9}q5 -6 10 0t10 0"/>`;
        for (const k in P) if (!P[k].hide && P[k] !== h && k !== R.dig[0]) s += `<path ${ink} fill="#f2dfb2" d="M${X(P[k].x) - 7} ${Y(P[k].z) + 6}v-8l7 -6l7 6v8z"/>`;
        const a = [X(h.x), Y(h.z)], b = [X(t.x), Y(t.z)], m = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.22, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.22]; s += `<path d="M${a}Q${m} ${b}" fill="none" stroke="#8a2a18" stroke-width="3" stroke-dasharray="7 6"/><circle cx="${a[0]}" cy="${a[1]}" r="11" fill="#f2dfb2" stroke="#6a4522" stroke-width="2"/><text x="${a[0]}" y="${a[1] + 5}" font-size="13" font-weight="900" text-anchor="middle" fill="#6a4522">${pt ? "駅" : "家"}</text><path d="M${b[0] - 9} ${b[1] - 9}l18 18m0 -18l-18 18" stroke="#c8281c" stroke-width="6" stroke-linecap="round"/>`;
        return `<figure class="tmap"><svg viewBox="0 0 300 200" role="img" aria-label="${R.jp}。${pt ? "港町の駅" : "家"}から×印まで、点線が続いている">${s}</svg><figcaption><b>${R.jp}${pt ? "（港町）" : ""}</b>「${R.hint}」</figcaption></figure>`;
      },
      swapSheet() {
        const l = T.swaps(), m = T.maps(), done = G.TOWN_SWAP.filter(R => D().swap[R.id] > R.step.length + 1); if (!l.length && !m.length && !done.length) return "";
        return `<h2>交換メモと、宝の地図<small>掘り当てた宝 ${done.length} / ${G.TOWN_SWAP.length}</small></h2>${m.length ? `<div class="maps">${m.map(R => U.mapSvg(R)).join("")}</div><p class="tip">×印の場所へ、言葉に合う時間に行って、掘ってみよう。</p>` : ""}${l.length ? `<ul class="memo">${l.map(q => { const p = H.at(q.who); return `<li>${pic("@" + q.who)}<p><b>${U.from(q.who)}が、「${U.goods(q.want)}」をほしがっている</b><small>${q.have ? "持っている！" : "まだ持っていない"}${q.lv ? "・もう少し仲よくなってから" : ""}${p ? `・いま：${p}` : G.PORTFOLK[q.who] ? D().port.open ? "・駅から電車で会いに行ける" : "・港町へ行くには、駅の切符がいる" : D().port.in ? "・町へ帰ると会える" : ""}</small></p>${pic(q.want)}</li>`; }).join("")}</ul>` : ""}${done.length ? `<ul class="box">${done.map(R => `<li>${pic(R.part)}<b>${G.part(R.part).jp}</b><small>${R.jp}の宝</small></li>`).join("")}</ul>` : ""}`;
      },
      // ----- たからばこ -----
      sheet() {
        const X = D().box, n = Object.keys(X).length, L = Object.keys(G.TOWN_BOX), c = C.car(), own = Object.keys(G.DECO).filter(k => D().deco[k]), ty = Object.keys(D().toys);
        return U.swapSheet() + `<h2>たからばこ<small>${n} / ${L.length}種類</small></h2><ul class="box">${L.map(k => { const b = G.TOWN_BOX[k]; return X[k] ? `<li>${pic(k)}<b>${b.jp}${X[k] > 1 ? `<i>×${X[k]}</i>` : ""}</b><small>${b.txt}</small></li>` : `<li class="no"><u>？</u><b>まだ見つけていない</b></li>`; }).join("")}</ul><p class="tip">${T.boxed() ? `全部そろった！ 「${G.BOX_PAINT.hjp}」の塗装が、ガレージの「色」で使えます。` : "町のどこかで、ときどき光っています。季節や時間、天気で、見つかる物がちがいます。"}</p>
          <h2>飾り<small>${own.length} / ${Object.keys(G.DECO).length}種類　速さは変わりません</small></h2>${own.length ? `<ul class="box">${own.map(k => { const on = c.deco === k || c.seal === k; return `<li class="${on ? "on" : ""}">${pic(k)}<b>${G.DECO[k].jp}${D().deco[k] > 1 ? `<i>×${D().deco[k]}</i>` : ""}</b>${btn("deco", k, on ? "外す" : "付ける", on ? "" : "new")}</li>`; }).join("")}</ul>` : `<p class="tip">駄菓子屋のガチャガチャや、お祭りの出店で手に入ります。</p>`}
          <h2>おもちゃ<small>レースに持っていけるのは、1つ</small></h2>${ty.length ? `<ul class="box">${ty.map(k => { const on = D().pocket === k; return `<li class="${on ? "on" : ""}">${pic(k)}<b>${toyName(k)}<i>×${D().toys[k]}</i></b><small>${itemOf(k).d}</small>${btn("pocket", on ? "" : k, on ? "ポケットから出す" : "ポケットに入れる", on ? "" : "new")}</li>`; }).join("")}</ul>` : `<p class="tip">駄菓子屋で買えます。くじで当たることもあります。</p>`}`;
      },
      // ----- 上に重ねる札 -----
      get modal() { return !!(pop || game); },
      over() {
        if (game) { const S = G.TOWN_STALL[game.k]; return `<div class="bx play"><div><h3>${S.jp}<small>${game.end ? "" : `${game.i + 1}回め / 3回`}</small></h3><p class="ln">${game.msg || S.how}</p><div class="bar ${game.k}"><i class="zone" style="width:${S.zone[game.i] * 100}%"></i><span id="pl_m">${pic({ shot: "target", fish: "fish", cut: "needle" }[game.k])}</span></div><p class="cnt">${[0, 1, 2].map(i => `<i class="${game.r[i] === 1 ? "o" : game.r[i] === 0 ? "x" : ""}">${game.r[i] === 1 ? "○" : game.r[i] === 0 ? "×" : "・"}</i>`).join("")}</p><div class="act">${btn("hit", "", S.go, "go", "data-first")}</div></div></div>`; }
        const q = pop; return `<div class="bx pl">${q.ico ? pic(q.ico) : ""}<div><h3>${q.h}</h3><p class="ln">${q.t}</p>${q.more || ""}<div class="act">${q.act || btn("pclose", "", "やった！", "go", "data-first")}</div></div></div>`;
      },
      back() { if (game) return true; if (pop) { pop = null; H.draw(); return true; } return false; }, reset() { pop = game = null; },
      // 借りた部品を返した朝の知らせ
      opened() { if (!T.returned) return; const id = T.returned; T.returned = ""; pop = { ico: "@" + G.TOWN_BRO.who, h: `${G.part(id).jp}を返した`, t: `「${G.TOWN_BRO.back}」`, act: btn("pclose", "", "ありがとう！", "go", "data-first") }; },
      // 出店の印：左右に動く。wave＝行ったり来たり
      at(t) { const S = G.TOWN_STALL[game.k], v = t * S.sp[game.i] + 0.1; return S.wave ? 0.5 - Math.cos(v * Math.PI) * 0.44 : (v % 1) * 1.16 - 0.08; },
      update(dt) { if (!game || game.end) return; if (game.wait > 0) { if ((game.wait -= dt) <= 0) U.next(); return; } game.t += dt; const e = $("pl_m"); if (e) e.style.left = U.at(game.t) * 100 + "%"; },
      next() { if (game.r.length < 3) { game.i++; game.msg = ""; game.t = Math.random() * 0.4; H.draw(true); return; } const k = game.k, n = game.r.filter(Boolean).length, o = T.stallEnd(k, n); game = null; show(o.deco ? { ico: o.deco, h: "3回とも成功！", t: `景品の「${G.DECO[o.deco].jp}」をもらった！`, act: decoBtn(o.deco) } : o.toy ? { ico: o.toy, h: `${n}回成功！`, t: `「${toyName(o.toy)}」${o.n > 1 ? "を2つ" : "を"}もらった！` } : { ico: "ame", h: n ? "1回成功！" : "ざんねん！", t: "はい、参加賞。あめ玉ひとつ", act: btn("pclose", "", "つぎこそ！", "go", "data-first") }); },
      ACT: {
        pclose: () => { pop = null; H.draw(); }, pw: (v) => { const c = C.car(); if (c.deco !== v && c.seal !== v) C.dress(v); pop = null; H.mine(); H.draw(); H.tell(G.DECO[v].jp + "を付けた！"); }, deco: (v) => { C.dress(v); H.mine(); H.draw(); }, pocket: (v) => { T.pack(v); H.draw(); },
        pick: () => { const q = T.pick(); if (!q) return H.draw(); if (q.mat) return show({ ico: "stuff", h: q.mat, t: D().base ? "基地の材料に、ちょうどいい！" : "なにかに使えそう。…秘密の、なにかに", more: `<p class="up">材料 ${D().mat}個</p>` }); const b = G.TOWN_BOX[q.id]; show({ ico: q.id, h: b.jp + (q.first ? "" : "（また見つけた）"), t: b.txt, more: q.all ? `<p class="up">たからばこが、全部うまった！ 「${G.BOX_PAINT.hjp}」の塗装が使えるようになった</p>` : `<p class="up">たからばこ ${Object.keys(D().box).length} / ${Object.keys(G.TOWN_BOX).length}種類</p>`, act: btn("pclose", "", "たからばこへ", "go", "data-first") }); if (G.TOWN_SWAP.some(R => D().swap[R.id] === 1 && R.step[0][1] === q.id)) { pop.more += `<p class="up">だれかが、ほしがっていたぞ…！</p>`; H.draw(true); } },
        swap: (v) => { const q = T.swap(v); if (!q) return H.draw(); const R = q.R, last = q.give === "tmap"; show({ ico: "@" + q.who + ":win", h: `${last ? R.jp : U.goods(q.give)}を手に入れた！`, t: `「${q.say}」`, more: last ? U.mapSvg(R) : `<div class="gift">${pic(q.give)}<p><b>${U.goods(q.give)}</b><small>次は、${U.from(R.step[q.n + 1][0])}に会いに行こう</small></p></div>`, act: btn("pclose", "", last ? "宝さがしだ！" : "ありがとう！", "go", "data-first") }); },
        dig: (v) => { const q = T.dig(v); if (!q) return H.draw(); show(q.R ? { ico: "chest", h: "カチン！ 何かに当たった！", t: "土の中から、古い宝箱が出てきた…！", act: btn("open", q.R.id, "ふたを開ける", "go", "data-first") } : { ico: "stuff", h: "何も出ない…", t: q.ng, act: btn("pclose", "", "また来よう", "go", "data-first") }); },
        open: (v) => { const R = G.TOWN_SWAP.find(R => R.id === v), p = G.part(R.part); show({ ico: p.id, h: `お宝発見！ ${p.jp}`, t: R.found, more: `<div class="gift"><p><b>${G.SLOTS.find(s => s.id === p.slot).jp}・${p.kind}</b><small>○ ${p.good}<br>× ${p.bad}</small></p></div>`, act: btn("putp", p.id, "さっそく付ける", "go", "data-first") + btn("pclose", "", "しまっておく") }); }, putp: (v) => { C.fit(v); pop = null; H.mine(); H.draw(); H.tell(G.part(v).jp + "を付けた！"); },
        gacha: () => { const q = T.gacha(); if (!q) return H.draw(); const d = G.DECO[q.id], more = `<p class="up">${q.first ? "はじめて出た！" : `だぶった…（${D().deco[q.id]}個め）`}</p>`; show({ ico: q.id, h: (d.rare ? "大当たり！ " : "") + d.jp, t: d.seal ? "ドアに貼るシール" : "屋根にのせる飾り", more, act: (q.first ? btn("pw", q.id, "マシンに付ける", "go", "data-first") : "") + btn("gacha", "", `もう1回（${yen(G.CANDY.gacha)}）`, "", (q.first ? "" : "data-first ") + cant(G.CANDY.gacha)) + btn("pclose", "", "おしまい") }); },
        kuji: () => { const q = T.kuji(); if (!q) return H.draw(); show(q.deco ? { ico: q.deco, h: "大当たりー！", t: `「${G.DECO[q.deco].jp}」が当たった！`, act: decoBtn(q.deco) } : q.toy ? { ico: q.toy, h: "当たり！", t: `「${toyName(q.toy)}」をもらった！`, more: `<p class="up">${itemOf(q.toy).d}</p>` } : { ico: "ame", h: q.again ? "もう1本！" : "はずれ", t: q.again ? "お代はいらないよ。もう1回、引いていいって！" : "はずれの、あめ玉。…おいしい", act: btn("kuji", "", q.again ? "もう1回引く" : `もう1回（${yen(G.CANDY.kuji)}）`, "go", "data-first " + cant(G.CANDY.kuji)) + btn("pclose", "", "おしまい") }); },
        toy: (v) => { T.buyToy(v); H.draw(); H.tell(`${toyName(v)}を買った！${D().pocket === v ? "<small>ポケットに入れた</small>" : "<small>たからばこで、ポケットに入れかえられる</small>"}`); },
        build: () => { const q = T.build(); if (!q) return; const B = G.TOWN_BASE[D().base], l = H.now().at.base.filter(k => G.TOWN_BASE_SAY[k]), k = l[0] || Object.keys(G.TOWN_BASE_SAY)[D().base % 4]; H.camp(); show({ ico: "@" + k + ":win", h: B.jp, t: `「${G.TOWN_BASE_SAY[k].up}」`, more: `<p class="up">${B.txt}</p>${q.full ? `<p class="up">「${G.DECO.flag.jp}」をもらった！</p>` : ""}`, act: q.full ? decoBtn("flag") : "" }); },
        trade: () => { const id = T.trade(), k = H.now().at.base.find(k => G.TOWN_KID[k]); if (id) show({ ico: id, h: "取りかえっこ成立！", t: `${G.DRIVERS[k].jp}と交換して、「${G.DECO[id].jp}」を手に入れた！`, act: decoBtn(id) }); },
        stall: (v) => { if (!T.stallIn(v)) return H.draw(); game = { k: v, i: 0, r: [], t: 0, wait: 0, msg: "" }; H.draw(true); },
        hit: () => { if (!game || game.wait > 0) return; const S = G.TOWN_STALL[game.k], x = U.at(game.t), ok = Math.abs(x - 0.5) <= S.zone[game.i] / 2 + 0.012; game.r.push(ok ? 1 : 0); game.msg = ok ? S.ok : S.ng; game.wait = 0.9; H.draw(true); const e = $("pl_m"); if (e) e.style.left = x * 100 + "%"; },
      },
    };
    // 指やマウスでは、離したときではなく、触れたときに決まる
    addEventListener("pointerdown", (e) => { if (game && game.wait <= 0 && e.target.closest && e.target.closest("[data-t=hit]")) { e.preventDefault(); U.ACT.hit(); } }); return U;
  };
})(window.GAME);
