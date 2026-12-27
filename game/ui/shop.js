// game/ui/shop.js - ショップ「ゲキトツ堂」：棚に品物を並べ、値札を下げる。店長のおすすめ、本日の特売、買ったときの演出
// 画面の部品（ボタン・絵など）は hub.js から H で受け取る
(function (G) {
  G.FACE_KEEPER = { skin: "#e8b98f", hair: "#8a3a2a", style: "crop", eye: "#4a3a2a", brow: 0.05, mouth: "smile", shirt: "#2f6fc4", acc: ["apron", "pencil", "hairband"], ac: "#ffcf40", mid: 1 };
  const HARD = ["asphalt", "concrete", "steel", "carpet", "tatami", "wood", "stone"];
  // 次に走るコースに合う品：[部品, すすめるわけ] をよい順に
  function tips(def, type) {
    const f = def.features || [], n = (t) => f.filter(x => x.type === t).length, sf = new Set([def.surf, ...f.filter(x => x.type === "surf").map(x => x.to)]), night = def.tm ? def.tm === "night" : G.VENUE_TIME[def.venue] === "night", o = [];
    if (def.wx === "rain") o.push(["t7", "雨だからね。食いつきが段ちがいだよ"]); if (def.venue === "snow") o.push(["t3", "氷と雪には、これがないと始まらないよ"]); if (type === "ko") o.push(["d6", "ぶつけ合いなら、トゲだね"], ["p4", "撃破をねらうなら、これで決まり"], ["p1", "角は、安くて頼りになるよ"]);
    if (def.steep) o.push(["m1", "あの登り坂は、力のあるモーターで行きな"]); if (n("gap") || n("table") > 2) o.push(["w2", "ジャンプが多いから、着地で差がつくよ"], ["s1", "着地をやわらかく受け止めてくれるよ"]); if (n("mogul")) o.unshift(["s1", "デコボコがあるんだ。これなら、ポンポン続けて跳べるよ"]); if (n("tilt")) o.push(["m2", "ずっと全開のコースだからね"], ["w1", "速いカーブで、ぐっと食いつくよ"]);
    if (def.wx === "fog") o.push(["l2", "霧の中でも、よく見えるようになるよ"]); if (night && def.wx !== "rain") o.push(["l1", "夜だからね。ずっと先まで見えるよ"]);
    if (HARD.includes(def.surf) && def.wx !== "rain") o.push(["t2", "平らで固い道には、つるつるがいちばん"], ["s2", "平らなカーブで、地面に吸いつくよ"]); if (sf.has("mud") || sf.has("sand") || def.surf === "dirt") o.push(["t1", "土や砂を、しっかりつかむよ"]); o.push(["b2", "迷ったら、電池から強くするといいよ"], ["s4", "どこを走っても、足もとが決まるよ"], ["m3", "速さも加速も、そつなく上がる一品さ"]); return o;
  }
  G.makeShop = function (H) {
    const { $, C, P, btn, ic, yen } = H; let hello = 0;
    const HI = ["いらっしゃい！ ゆっくり見ていってね", "おっ、来たね。今日もいい品がそろってるよ", "棚のものは、付けた姿を試せるからね", "さわってごらん。買わなくても大丈夫だよ"];
    const S = {
      // おすすめ：次のコースに合って、まだ持っておらず、もう売っている品
      pick() { const D = C.data; for (const [id, why] of tips(H.course(H.here()), H.type())) { const p = G.part(id); if (p && !D.parts.includes(id) && p.lg <= C.stock()) return [id, why]; } return null; },
      // 棚1枚ぶんの品物
      item(o) {
        const tag = o.lock ? `<span class="wait">入荷待ち<small>${o.lock}から</small></span>` : o.own ? `<span class="sold">お買い上げ<br>ずみ</span><span class="have">持っている</span>` : `<span class="tag${o.sale ? " sale" : ""}">${o.sale ? `<s>${o.old.toLocaleString()}</s>` : ""}<b>${o.price.toLocaleString()}</b>G</span>`;
        return btn(o.act, o.id, `${o.sale ? `<i class="rb hot">特売</i>` : o.tip ? `<i class="rb tip">おすすめ</i>` : o.fresh && !o.own && !o.lock ? `<i class="rb">新入荷</i>` : ""}<span class="card">${ic(o.icon)}<em>${o.name}</em>${tag}</span>`, `it ${o.on ? "on " : ""}${o.lock ? "lock2 " : ""}${o.own ? "own2 " : ""}${!o.lock && !o.own && C.data.money < o.price ? "dear" : ""}`);
      },
      draw(aisle, id) {
        const D = C.data, lg = C.stock(), rec = S.pick(), sale = C.sale(), car = aisle === "car", list = car ? G.CARS.map((_, i) => i).sort((a, b) => G.CAR_INFO[a].lg - G.CAR_INFO[b].lg || G.CAR_INFO[a].price - G.CAR_INFO[b].price || a - b) : G.PARTS.filter(p => p.lg < 9 && p.slot === G.SLOTS[aisle].id).sort((a, b) => a.lg - b.lg || a.price - b.price);
        const goods = list.map(q => { const l = car ? G.CAR_INFO[q].lg : q.lg, own = car ? C.owned(q) >= 0 : D.parts.includes(q.id), k = car ? q : q.id; return S.item({ act: car ? "scar" : "spart", id: k, icon: car ? "#" + q : q.id, name: car ? G.CAR_JP[q] : q.jp, own, lock: !own && l > lg ? G.lockAt(l) : "", price: car ? G.CAR_INFO[q].price : C.price(q.id), old: car ? 0 : q.price, sale: !car && !own && C.price(q.id) < q.price, tip: !car && rec && rec[0] === q.id, fresh: l === lg && lg > 0, on: String(k) === String(id) }); });
        const p = !car && id ? G.part(id) : null, I = car && id !== "" && id != null ? G.CAR_INFO[id] : null, price = p ? C.price(id) : I ? I.price : 0, own = p ? D.parts.includes(id) : I ? C.owned(+id) >= 0 : false, l = p ? p.lg : I ? I.lg : 0;
        const say = p || I ? own ? "それは、もうあんたの相棒だよ" : l > lg ? `それは、${G.lockTo(l)}と入ってくるよ。お楽しみに` : D.money < price ? `あと ${yen(price - D.money)}。次のレースで、もうひとかせぎだね！` : p && rec && rec[0] === id ? rec[1] : p && price < p.price ? "お目が高い！ 今日だけのお値段だよ" : car ? "いいマシンだろう？ 仕入れるのに苦労したんだ" : "いい品だよ。左で、付けた姿を見てごらん" : rec ? `次は${H.course(H.here()).name}だろう？ ${G.part(rec[0]).jp}がおすすめ。${rec[1]}` : HI[hello % HI.length];
        const jump = sale && !(p && p.id === sale) ? btn("goto", sale, `${ic(sale)}<span><b>本日の特売！</b>${G.part(sale).jp}　<s>${yen(G.part(sale).price)}</s> → <u>${yen(C.price(sale))}</u></span>`, "flyer") : "", to = rec && !(p && p.id === rec[0]) ? btn("goto", rec[0], "おすすめを見る", "mini2") : "";
        $("body").innerHTML = `<div class="shop"><div class="awning" aria-hidden="true"></div><div class="signb"><b>ラジコンの店　ゲキトツ堂</b></div><div class="keeper">${ic("@keeper", "kp")}<p>${say}${to}</p></div>${jump}
          <nav class="aisles">${G.SLOTS.map((s, i) => btn("aisle", i, `${ic(s.id)}<small>${s.jp}</small>`, i === aisle ? "on" : "")).join("")}${btn("aisle", "car", `${ic("#18")}<small>マシン</small>`, car ? "on" : "")}</nav>
          <div class="rack${car ? " wide" : ""}">${goods.join("")}</div></div>`;
        // カウンター：選んだ品のくわしい説明と、買うボタン
        const info = p ? `<div class="ctr">${H.rev(p)}<b>${p.jp}<q>${p.kind}</q></b><p><i class="gd">○ ${p.good}</i><i class="bd">× ${p.bad}</i></p><p class="chips">${p.sp ? `<i class="sp">★ ${p.sp}</i>` : ""}${H.chips(p)}</p></div>` : I ? `<div class="ctr"><b>${G.CAR_JP[id]}<q>${I.drive === 2 ? "後輪駆動" : "四輪駆動"}・${I.cls}量級</q></b><p>${H.soul(id)}</p><p class="chips">${H.carChips(id)}</p></div>` : "";
        $("foot").innerHTML = info + (!(p || I) ? btn("tab", "race", "レースを選ぶ", "go") : own ? btn("x", 0, "持っています", "go", "disabled") : l > lg ? btn("x", 0, `${G.lockTo(l)}と入荷します`, "go", "disabled") : btn(car ? "sbuyc" : "sbuy", id, D.money < price ? `お金が足りません（あと ${yen(price - D.money)}）` : `買う（${yen(price)}）`, "go buy", D.money < price ? "disabled" : ""));
      },
      greet() { hello++; },
      // 買う前の確認：最初に選ばれているのは「やめる」。開いてすぐの押し込みは受け付けないので、連打しても買わない
      ask(o, done) {
        const e = $("buyfx"), m = C.data.money, t0 = performance.now(); e.innerHTML = `<div class="ask" role="dialog" aria-modal="true" aria-labelledby="askh"><h2 id="askh">${o.car ? "このマシン" : "この品"}を買いますか？</h2><div class="it2"><img src="${P.icon(o.icon)}" alt=""><div><b>${o.name}</b><q>${o.kind}</q><p>${o.text}</p></div></div><dl><div><dt>値段</dt><dd>${o.old ? `<s>${yen(o.old)}</s> ` : ""}<strong>${yen(o.price)}</strong></dd></div><div><dt>所持金</dt><dd>${yen(m)} → 残り <strong>${yen(m - o.price)}</strong></dd></div></dl><div class="act"><button class="no" data-y="">やめる</button><button class="yes" data-y="1">買う</button></div></div>`;
        e.hidden = false; S.open = true; e.querySelector(".no").focus({ preventScroll: true }); S.end = (y) => { e.hidden = true; e.innerHTML = ""; S.open = false; S.end = null; done(!!y); };
        e.onclick = (ev) => { if (performance.now() - t0 < 350 || !S.end) return; const q = ev.target.closest("button"); if (q) S.end(q.dataset.y); else if (!ev.target.closest(".ask")) S.end(""); };
      },
      // 買った！：品物が光の中に出て、紙ふぶき。所持金は数字がくるくる減る
      cheer(icon, name, from, yes, no, done) {
        const e = $("buyfx"), quiet = matchMedia("(prefers-reduced-motion:reduce)").matches; e.innerHTML = `<div class="rays"></div>${quiet ? "" : `<div class="conf">${[...Array(36)].map((_, i) => `<i style="left:${(i * 37) % 100}%;background:${["#ffd23a", "#e0483c", "#3aa0e8", "#4cc06a", "#ff8ab0", "#ffffff"][i % 6]};animation-delay:${(i % 9) * 0.07}s;animation-duration:${1.5 + (i % 5) * 0.22}s"></i>`).join("")}</div>`}<div class="got"><h2>お買い上げ！</h2><img src="${P.icon(icon)}" alt=""><b>${name}</b><p>残り <span class="cnt">${from.toLocaleString()}</span> G</p><div class="act"><button data-y="1">${yes}</button><button data-y="">${no}</button></div></div>`; e.hidden = false; S.open = true; if (G.sound) G.sound.se("cash");
        const to = C.data.money, t0 = performance.now(), n = e.querySelector(".cnt"), step = () => { const t = quiet ? 1 : Math.min(1, (performance.now() - t0) / 900); n.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 3)).toLocaleString(); if (t < 1 && !e.hidden) requestAnimationFrame(step); }; step(); const b = e.querySelector("[data-y='1']"); b.focus({ preventScroll: true });
        S.end = (y) => { e.hidden = true; e.innerHTML = ""; S.open = false; S.end = null; done(!!y); }; e.onclick = (ev) => { const q = ev.target.closest("button"); if (q && S.end) S.end(q.dataset.y); };
      },
    };
    return S;
  };
})(window.GAME);
