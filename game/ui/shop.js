// game/ui/shop.js - ショップ（町の「ゲキトツ堂」と、港町の「いかり屋」）：棚に品物を並べ、値札を下げる。店長のおすすめ、本日の特売、買ったときの演出
// 画面の部品（ボタン・絵など）は hub.js から H で受け取る
(function (G) {
  G.FACE_KEEPER = { skin: "#e8b98f", hair: "#8a3a2a", style: "crop", eye: "#4a3a2a", brow: 0.05, mouth: "smile", shirt: "#2f6fc4", acc: ["apron", "pencil", "hairband"], ac: "#ffcf40", mid: 1 };
  G.FACE_KEEPER2 = { skin: "#a86e48", hair: "#e4e2da", style: "swept", eye: "#2a4a5a", brow: 0.25, mouth: "smirk", shirt: "#27435e", acc: ["phones", "apron", "round"], ac: "#d86f2c", mid: 1 };
  // 店ごとの、名前・店主・言葉
  const SHOP = {
    home: { name: "ラジコンの店　ゲキトツ堂", face: "@keeper", hi: ["いらっしゃい！ ゆっくり見ていってね", "おっ、来たね。今日もいい品がそろってるよ", "棚のものは、付けた姿を試せるからね", "さわってごらん。買わなくても大丈夫だよ"], own: "それは、もうあんたの相棒だよ", lock: (l) => `それは、${l}と入ってくるよ。お楽しみに`, poor: (d) => `あと ${d}。次のレースで、もうひとかせぎだね！`, cut: "お目が高い！ 今日だけのお値段だよ", good: "いい品だよ。左で、付けた姿を見てごらん", rec: (c, p, w) => `次は${c}だろう？ ${p}がおすすめ。${w}`, other: (n) => `うちは定番の品が専門。ほかの${n}つは、港町の店「いかり屋」が扱ってるよ` },
    port: { name: "船具と模型　いかり屋", face: "@keeper2", hi: ["よう、いらっしゃい。うちの品は、クセが強いぞ", "船の無線を直して30年。ラジコンも、電波は同じさ", "万能な品はないよ。そのかわり、はまると速い", "となり町から来たのか。むこうにない品を見ていきな"], own: "そいつは、もうあんたの船に積んであるよ", lock: (l) => `そいつは、まだ船の上だ。${l}と、とどくよ`, poor: (d) => `あと ${d}。埠頭で、ひとかせぎしてきな`, cut: "荷がだぶついてな。今日だけ安くしとくよ", good: "クセはあるが、使いこなせば武器になる。左で見てみな", rec: (c, p, w) => `次は${c}だって？ なら、${p}だ。${w}`, other: (n) => `ほかの${n}つとマシンは、あんたの町の「ゲキトツ堂」で買えるよ` },
  };
  const HARD = ["asphalt", "concrete", "steel", "carpet", "tatami", "wood", "stone"];
  // 次に走るコースに合う品：[部品, すすめるわけ] をよい順に
  function tips(def, type) {
    const f = def.features || [], n = (t) => f.filter(x => x.type === t).length, sf = new Set([def.surf, ...f.filter(x => x.type === "surf").map(x => x.to)]), night = def.tm ? def.tm === "night" : G.VENUE_TIME[def.venue] === "night", o = [];
    if (def.wx === "rain") o.push(["t7", "雨だからね。食いつきが段ちがいだよ"]); if (def.venue === "snow") o.push(["t3", "氷と雪には、これがないと始まらないよ"]); if (type === "drag") o.push(["m2", "直線の勝負は、のびるモーターが強いよ"], ["m8", "直線の勝負は、のびるモーターが強いよ"], ["w6", "まっすぐ走るだけなら、空気の抵抗はいらないよ"], ["t9", "細いタイヤは、直線でよくころがるよ"], ["g6", "まっすぐ走るほど、差がつくよ"], ["b1", "ブーストを長く使えるのが、直線では大きいね"]);
    if (def.steep) o.push(["m1", "あの登り坂は、力のあるモーターで行きな"]); if (n("gap") || n("table") > 2) o.push(["w2", "ジャンプが多いから、着地で差がつくよ"], ["s1", "着地をやわらかく受け止めてくれるよ"]); if (n("mogul")) o.unshift(["s1", "デコボコがあるんだ。これなら、ポンポン続けて跳べるよ"]); if (n("tilt")) o.push(["m2", "ずっと全開のコースだからね"], ["m8", "ずっと全開のコースだからね"]);
    if (def.wx === "fog") o.push(["l2", "霧の中でも、よく見えるようになるよ"]); if (night && def.wx !== "rain") o.push(["l1", "夜だからね。ずっと先まで見えるよ"]);
    if (HARD.includes(def.surf) && def.wx !== "rain") o.push(["t2", "平らで固い道には、つるつるがいちばん"], ["s2", "平らなカーブで、地面に吸いつくよ"], ["w6", "平らな道なら、空気の抵抗を減らすと速いよ"]); if (sf.has("mud") || sf.has("sand") || def.surf === "dirt") o.push(["t1", "土や砂を、しっかりつかむよ"]); o.push(["b2", "迷ったら、電池から強くするといいよ"], ["s4", "どこを走っても、足もとが決まるよ"], ["m3", "速さも加速も、そつなく上がる一品さ"]); return o;
  }
  // 港町の店のおすすめ。扱う品がちがうので、別に決める
  function tips2(def, type) {
    const f = def.features || [], n = (t) => f.filter(x => x.type === t).length, sf = new Set([def.surf, ...f.filter(x => x.type === "surf").map(x => x.to)]), hard = HARD.includes(def.surf) && def.wx !== "rain", o = [];
    if (def.wx === "fog") o.push(["l2", "霧の海で使うのと、同じ色の明かりさ"]); if (type === "drag") o.push(["g6", "長い直線で、だんだん効いてくるぞ"], ["b3", "ここぞの一発なら、こいつのブーストだ"]); if (sf.has("sand") || sf.has("mud") || def.surf === "snow" || def.wx === "rain") o.push(["t8", "砂も泥も水も、かき分けて進むぞ"]); if (n("mogul")) o.push(["s7", "車高が高いから、デコボコをまたいで行ける"]);
    if (n("tilt")) o.push(["w1", "速いカーブで、路面にぐっと食いつく"], ["m7", "全開のまま走れる道なら、どこまでも伸びる"], ["g6", "長い直線で、だんだん効いてくるぞ"]); if (hard) o.push(["t5", "固い道なら、転がりの軽さがものを言う"], ["s6", "平らな道なら、固い足がふんばる"]); else o.push(["g5", "悪い道でも、4つの車輪がしっかり押すぞ"]);
    o.push(["e2", "ブレーキのたびに、電池がもどる。船の上じゃ、むだは禁物だ"], ["b7", "ほうっておいても、電池がたまっていく"], ["e9", "電池を使い切っても、もうひとふんばりできる"], ["m7", "踏み続けられる腕があるなら、こいつだ"]); return o;
  }
  G.makeShop = function (H) {
    const { $, C, P, btn, ic, yen } = H; let hello = 0;
    const S = {
      // おすすめ：次のコースに合って、まだ持っておらず、もう売っている品
      pick() { const D = C.data; for (const [id, why] of (C.shop() === "port" ? tips2 : tips)(H.course(H.here()), H.type())) { const p = G.part(id); if (p && !D.parts.includes(id) && p.lg <= C.stock() && C.sells(id)) return [id, why]; } return null; },
      // 棚1枚ぶんの品物
      item(o) {
        const tag = o.lock ? `<span class="wait">入荷待ち<small>${o.lock}から</small></span>` : o.own ? `<span class="sold">お買い上げ<br>ずみ</span><span class="have">持っている</span>` : `<span class="tag${o.sale ? " sale" : ""}">${o.sale ? `<s>${o.old.toLocaleString()}</s>` : ""}<b>${o.price.toLocaleString()}</b>G</span>`;
        return btn(o.act, o.id, `${o.sale ? `<i class="rb hot">特売</i>` : o.tip ? `<i class="rb tip">おすすめ</i>` : o.fresh && !o.own && !o.lock ? `<i class="rb">新入荷</i>` : ""}<span class="card">${ic(o.icon)}<em>${o.name}</em>${tag}</span>`, `it ${o.on ? "on " : ""}${o.lock ? "lock2 " : ""}${o.own ? "own2 " : ""}${!o.lock && !o.own && C.data.money < o.price ? "dear" : ""}`);
      },
      draw(aisle, id) {
        const port = C.shop() === "port", W = SHOP[C.shop()], D = C.data, lg = C.stock(), rec = S.pick(), sale = C.sale(), car = aisle === "car", list = car ? G.CARS.map((_, i) => i).sort((a, b) => G.CAR_INFO[a].lg - G.CAR_INFO[b].lg || G.CAR_INFO[a].price - G.CAR_INFO[b].price || a - b) : G.PARTS.filter(p => p.lg < 9 && p.slot === G.SLOTS[aisle].id && C.sells(p.id)).sort((a, b) => a.lg - b.lg || a.price - b.price);
        const goods = list.map(q => { const l = car ? G.CAR_INFO[q].lg : q.lg, own = car ? C.owned(q) >= 0 : D.parts.includes(q.id), k = car ? q : q.id; return S.item({ act: car ? "scar" : "spart", id: k, icon: car ? "#" + q : q.id, name: car ? G.CAR_JP[q] : q.jp, own, lock: !own && l > lg ? G.lockAt(l) : "", price: car ? G.CAR_INFO[q].price : C.price(q.id), old: car ? 0 : q.price, sale: !car && !own && C.price(q.id) < q.price, tip: !car && rec && rec[0] === q.id, fresh: l === lg && lg > 0, on: String(k) === String(id) }); });
        const p = !car && id ? G.part(id) : null, I = car && id !== "" && id != null ? G.CAR_INFO[id] : null, price = p ? C.price(id) : I ? I.price : 0, own = p ? D.parts.includes(id) : I ? C.owned(+id) >= 0 : false, l = p ? p.lg : I ? I.lg : 0;
        const say = p || I ? own ? W.own : l > lg ? W.lock(G.lockTo(l)) : D.money < price ? W.poor(yen(price - D.money)) : p && rec && rec[0] === id ? rec[1] : p && price < p.price ? W.cut : car ? "いいマシンだろう？ 仕入れるのに苦労したんだ" : W.good : rec ? W.rec(H.course(H.here()).name, G.part(rec[0]).jp, rec[1]) : W.hi[hello % W.hi.length], rest = car || !G.PORT_GOODS ? 0 : G.PARTS.filter(q => q.lg < 9 && q.slot === G.SLOTS[aisle].id && !C.sells(q.id)).length;
        const jump = sale && !(p && p.id === sale) ? btn("goto", sale, `${ic(sale)}<span><b>本日の特売！</b>${G.part(sale).jp}　<s>${yen(G.part(sale).price)}</s> → <u>${yen(C.price(sale))}</u></span>`, "flyer") : "", to = rec && !(p && p.id === rec[0]) ? btn("goto", rec[0], "おすすめを見る", "mini2") : "";
        $("body").innerHTML = `<div class="shop${port ? " port" : ""}"><div class="awning" aria-hidden="true"></div><div class="signb"><b>${W.name}</b></div><div class="keeper">${ic(W.face, "kp")}<p>${say}${to}</p></div>${jump}
          <nav class="aisles">${G.SLOTS.map((s, i) => btn("aisle", i, `${ic(s.id)}<small>${s.jp}</small>`, i === aisle ? "on" : "")).join("")}${port ? "" : btn("aisle", "car", `${ic("#18")}<small>マシン</small>`, car ? "on" : "")}</nav>
          <div class="rack${car ? " wide" : ""}">${goods.join("")}</div>${rest ? `<p class="oth">${W.other(rest)}</p>` : ""}</div>`;
        // カウンター：選んだ品のくわしい説明と、買うボタン
        const info = p ? `<div class="ctr">${H.rev(p)}<b>${p.jp}<q>${p.kind}</q></b><p><i class="gd">○ ${p.good}</i><i class="bd">× ${p.bad}</i></p><p class="chips">${p.sp ? `<i class="sp">★ ${p.sp}</i>` : ""}${H.chips(p)}</p></div>` : I ? `<div class="ctr"><b>${G.CAR_JP[id]}<q>${I.drive === 2 ? "後輪駆動" : "四輪駆動"}・${I.cls}量級</q></b><p>${H.soul(id)}</p><p class="chips">${H.carChips(id)}</p></div>` : "";
        $("foot").innerHTML = info + (!(p || I) ? H.out() : own ? btn("x", 0, "持っています", "go", "disabled") : l > lg ? btn("x", 0, `${G.lockTo(l)}と入荷します`, "go", "disabled") : btn(car ? "sbuyc" : "sbuy", id, D.money < price ? `お金が足りません（あと ${yen(price - D.money)}）` : `買う（${yen(price)}）`, "go buy", D.money < price ? "disabled" : ""));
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
