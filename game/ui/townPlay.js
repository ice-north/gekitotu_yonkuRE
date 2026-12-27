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
        const q = T.shine(); let h = q && q.place === sel ? `<section class="race shine"><h3>何か、光っている！</h3>${btn("pick", "", "ひろう", "go", "data-first")}</section>` : ""; const S = T.stalls();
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
      // ----- たからばこ -----
      sheet() {
        const X = D().box, n = Object.keys(X).length, L = Object.keys(G.TOWN_BOX), c = C.car(), own = Object.keys(G.DECO).filter(k => D().deco[k]), ty = Object.keys(D().toys);
        return `<h2>たからばこ<small>${n} / ${L.length}種類</small></h2><ul class="box">${L.map(k => { const b = G.TOWN_BOX[k]; return X[k] ? `<li>${pic(k)}<b>${b.jp}${X[k] > 1 ? `<i>×${X[k]}</i>` : ""}</b><small>${b.txt}</small></li>` : `<li class="no"><u>？</u><b>まだ見つけていない</b></li>`; }).join("")}</ul><p class="tip">${T.boxed() ? `全部そろった！ 「${G.BOX_PAINT.hjp}」の塗装が、ガレージの「色」で使えます。` : "町のどこかで、ときどき光っています。季節や時間、天気で、見つかる物がちがいます。"}</p>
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
        pick: () => { const q = T.pick(); if (!q) return H.draw(); if (q.mat) return show({ ico: "stuff", h: q.mat, t: D().base ? "基地の材料に、ちょうどいい！" : "なにかに使えそう。…秘密の、なにかに", more: `<p class="up">材料 ${D().mat}個</p>` }); const b = G.TOWN_BOX[q.id]; show({ ico: q.id, h: b.jp + (q.first ? "" : "（また見つけた）"), t: b.txt, more: q.all ? `<p class="up">たからばこが、全部うまった！ 「${G.BOX_PAINT.hjp}」の塗装が使えるようになった</p>` : `<p class="up">たからばこ ${Object.keys(D().box).length} / ${Object.keys(G.TOWN_BOX).length}種類</p>`, act: btn("pclose", "", "たからばこへ", "go", "data-first") }); },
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
