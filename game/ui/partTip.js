// game/ui/partTip.js - 部品の説明の吹き出し：カーソルを合わせる（またはキーやパッドで選ぶ）と、何がどれだけ変わるかを出す
//   中身は部品のデータ（data/careerData.js）から作るので、数字を変えれば説明も変わる
(function (G) {
  // 掛け算で効く性能：[名前, 上がると, 下がると, 上がるとよいか（1 よい -1 悪い 0 どちらとも）]
  const M = {
    vmax: ["最高速", "直線でのびる", "直線でのびない", 1], acc: ["加速", "出足と、カーブの立ち上がりが速い", "出足と、カーブの立ち上がりが鈍い", 1], grip: ["カーブ", "速いまま曲がれる", "外へふくらみやすい", 1], drift: ["ドリフト", "すべらせて、小さく曲がれる", "すべらせると、大回りになる", 1], brake: ["ブレーキ", "カーブの直前まで飛ばせる", "早めに止める必要がある", 1],
    bst: ["ブーストの強さ", "使ったときに、ぐんと伸びる", "使っても、あまり伸びない", 1], charge: ["バッテリーのたまり", "ドリフトやせり合いで、早くたまる", "なかなか、たまらない", 1], use: ["バッテリーの減り", "ブーストがすぐ切れる", "ブーストが長く続く", -1],
    tough: ["頑丈さ", "ぶつかっても、傷つきにくい", "ぶつかると、傷つきやすい", 1], power: ["タックルの威力", "相手を大きく傷つける", "相手をあまり傷つけない", 1], push: ["押し合い", "せり合いで押し勝つ", "せり合いで押される", 1], weight: ["重さ", "押し負けないが、止まりにくい", "きびきび動くが、押し負ける", 0],
  };
  // 特別な効き目のくわしい説明
  const X = {
    df: "速く走っているときほど、カーブで路面に押しつけられて曲がれる。ゆっくりのカーブでは効かない", stab: "ジャンプの着地で速さが落ちず、バッテリーがふつうの1.4倍たまる。はねにくくもなる", slip: "前の車のすぐ後ろにつくと、ふつうの2倍引っぱられて加速する。一人で走っているときは効かない", airbrk: "ブレーキで立ち上がる板。カーブの手前で、ほかの車より遅く止まり始められる",
flap: "ブレーキやカーブで板が立ち、止まる力と曲がる力が増える。まっすぐ走ると寝て、最高速がのびる。立ち上がるのに少しかかり、右左に素早く切り返すと間に合わない", bare: "空気の抵抗がへって、直線がのびる。速く走るほど車が浮きぎみになり、カーブでふくらむ。ゆっくりのカーブでは変わらない", windup: "アクセルを全開にしているあいだ、7秒かけて最高速と加速がのびていく。アクセルを離すか、ブレーキをかけると、すぐに最初へもどる。ふだんの速さは標準より遅い", trickle: "走っているあいだ、いつも少しずつ電池がたまる。ドリフトやせり合い、着地ではほとんどたまらない",
    paddle: "砂・泥・深い雪でも、速さがあまり落ちない。水たまりの上でも浮かずに、水をかいて進む", lift: "水たまりで浮きにくく、荒れた道の揺れも受け流す", slide: "柵をこすっても速さがほとんど落ちず、そのまま沿ってすべる。当たったときの傷も半分になる", two: "低いギアは力強く、高いギアはよくのびる。速さに合わせて自動で切り替わり、切り替わる一瞬だけ加速が止まる",
    gyro: "着地や、押されたとき、水たまりでも、車が自分で向きを立て直す。はねるサスで斜めに降りても、ハンドルを取られにくい。その代わりドリフトの角度が浅くなり、電池がたまりにくい",
    dturbo: "ドリフトをきれいに終えると、電池を使わずに飛び出す。長くすべるほど、長く加速する（0.7〜1.7秒）。後輪の火花が青、橙、紫と変わるほど強い。短すぎるドリフトや、押されて途切れたときは出ない", rescue: "ブーストで電池を使い切った瞬間に、3分の1ほどもどる。働くのは1周に1回だけで、次の周に入るとまた使える。まだ使えるあいだは、車のランプが緑に光る",
    coast: "登り坂で速さがほとんど落ちず、下り坂では、ふつうの1.5倍のいきおいがつく。坂のないコースでは、この力は出ない",
    spring: "ジャンプしてまっすぐ着地すると、ゼンマイが巻かれて電池が一気にたまる。長く飛ぶほど多い。ドリフトやせり合いでは、ふつうの半分しかたまらない", moon: "走っているあいだ、電池がたまり続ける。屋外の夜がいちばん強く、夕方がその次。昼、雨、ふぶき、室内でも、ためておいた光でゆっくりたまる",
    solar: "屋根の板に日が当たっているあいだ、電池がたまり続ける。昼の屋外がいちばん強く、夕方は半分、霧ではさらに弱い。夜、雨、ふぶき、室内のコースでは、まったくたまらない", regen: "カーブの手前でブレーキをかけるか、アクセルを離すと、その勢いで電池がたまる。下り坂でもたまる。ドリフトでたまる量は半分になる", cata: "スタートは、タイミングに関係なくロケットスタートになる。撃破されたり川に落ちたりしたあとも、ブーストで走り出す", thrust: "ジャンプ中にブーストすると、前へ押されて遠くまで飛ぶ。空中でも電池は減る", last: "ボディの残りが7割を切ると、速さと加速が上がりはじめ、残りわずかで最大になる。応急テープで直すと、もとの速さにもどる", over: "電池がなくなっても、ボタンを押しているあいだブーストが続く。そのあいだボディが減っていく。残りわずかになると止まるので、これで壊れることはない", flash: "後ろについた車が、スリップストリームで加速できなくなる",
  };
  const pct = (v) => (v > 0 ? "+" : "−") + (Math.abs(v) < 0.05 ? (Math.abs(v) * 100).toFixed(1).replace(/\.0$/, "") : Math.round(Math.abs(v) * 100)) + "%", ROAD = [["dirt", "土"], ["mud", "泥"], ["sand", "砂"], ["grass", "芝"], ["asphalt", "舗装・室内・板"], ["snow", "雪"], ["deep", "深い雪"], ["ice", "氷"]];
  // 1つの部品で変わること：[{ k: 名前, v: 数字, t: どうなるか, s: 1 よい -1 悪い 0 どちらとも }]
  G.partRows = function (p) {
    const o = []; for (const k in M) { const v = (p.m || {})[k]; if (!v || Math.abs(v - 1) < 0.002 || k === "brake" && p.x && p.x.airbrk) continue; const up = v > 1, q = M[k]; o.push({ k: q[0], v: pct(v - 1), t: up ? q[1] : q[2], s: q[3] * (up ? 1 : -1), w: Math.abs(v - 1) * (k === "vmax" ? 6 : k === "grip" ? 2 : 1) }); }
    if (p.rough) o.push({ k: "悪路", v: p.rough > 0 ? "＋" : "−", t: p.rough > 0 ? "土や砂、雪で速さが落ちにくい" : "土や砂、雪で速さを取られる", s: Math.sign(p.rough), w: Math.abs(p.rough) * 2 });
    const u = p.su || {}; if (u.soak >= 0.4) o.push({ k: "デコボコ", v: "＋", t: "荒れた道の揺れを吸いこみ、続けて跳べる", s: 1, w: 0.3 }); if (u.flat) o.push({ k: "平らなカーブ", v: pct(u.flat), t: u.flat > 0 ? "舗装や室内で、ふんばって曲がる" : "舗装や室内で、傾いてふくらむ", s: Math.sign(u.flat), w: 0.4 }); if (u.belly) o.push({ k: "車高", v: "−", t: "荒れた道や着地で、腹をこすって遅くなる", s: -1, w: 0.3 });
    if (p.ty) { const g = {}; for (const [k, n] of ROAD) { const v = p.ty[k] || 1; if (Math.abs(v - 1) > 0.015) (g[v] = g[v] || []).push(n); } for (const v of Object.keys(g).sort((a, b) => b - a)) o.push({ k: g[v].length === ROAD.length ? "すべての路面" : g[v].join("・"), v: pct(v - 1), t: v > 1 ? "しっかり食いつく" : "すべりやすい", s: v > 1 ? 1 : -1, w: Math.abs(v - 1) * 2 }); }
    if (p.wet && Math.abs(p.wet - 1) > 0.02) o.push({ k: "雨・水たまり", v: pct(p.wet - 1), t: p.wet > 1 ? "ぬれた道に食いつく" : "ぬれた道ですべる", s: p.wet > 1 ? 1 : -1, w: 0.1 });
    return o.sort((a, b) => b.s - a.s || b.w - a.w);
  };
  // 特別な効き目（★）の説明。なければ ""
  G.partX = function (p) {
    const x = p.x || {}, o = Object.keys(X).filter(k => x[k]).map(k => X[k]); if (x.sight && x.sight !== 1) o.push(`夜に、前を照らす距離が${x.sight > 1 ? "のびる" : "ちぢむ"}（${pct(x.sight - 1)}）`); if (x.fogsight && x.fogsight !== 1) o.push(`霧や吹雪で、先まで見える（${pct(x.fogsight - 1)}）`); return o.join("。") + (o.length ? "。" : "");
  };
  G.partNote = function (p) {
    const f = p.f || {}, o = []; if (p.slot === "susp" && f.hd > 0.3) o.push("硬いサス。軽い車だと着地ではねるので、重い車に合う"); if (p.slot === "susp" && f.hd < -0.4) o.push("柔らかいサス。重い車だと着地で底を打つので、軽い車に合う"); if (p.slot === "tyre" && f.sl >= 0.7) o.push("水たまりでは、すぐに浮いて曲がれなくなる"); if (p.slot === "tyre" && f.sk >= 0.6) o.push("砂や泥で、うまりやすい"); if (p.slot === "tyre" && f.sl === 0) o.push("水たまりを、突っ切っても曲がれる"); return o.join("。") + (o.length ? "。" : "");
  };
  const row = (r) => `<li class="${r.s > 0 ? "u" : r.s < 0 ? "d" : ""}"><b>${r.k}</b><em>${r.v}</em><span>${r.t}</span></li>`;
  G.partCard = (p, more) => { const x = G.partX(p), n = G.partNote(p); return `<h3>${p.jp}<small>${p.kind}</small></h3>${x ? `<p class="x"><b>★ 特別な効き目</b>${x}</p>` : ""}<ul>${G.partRows(p).map(row).join("")}</ul>${n ? `<p class="n">${n}</p>` : ""}${more || ""}`; };
  G.slotCard = (s, p) => `<h3>${s.jp}<small>${s.main}</small></h3><p>${s.d}</p>${p ? `<p class="now">いま付けている物：<b>${p.jp}</b></p><ul>${G.partRows(p).map(row).join("")}</ul>${G.partX(p) ? `<p class="x">★ ${G.partX(p)}</p>` : ""}` : `<p class="now">いまは標準品。得意も弱点もない</p>`}`;
  // root＝画面 card(ボタン)＝中身（なければ ""）。指でさわったときは出さない（画面の下に説明が出るため）
  // panel＝部品の一覧。左に空きがあれば、一覧にかぶらないよう、その外側に出す
  G.makeTip = function (root, card, panel, keepOff) {
    const e = document.createElement("div"); e.id = "ptip"; e.setAttribute("role", "tooltip"); e.hidden = true; root.append(e); let on = null, timer = 0, key = false, down = -999, mx = -1, my = -1;
    const hide = () => { clearTimeout(timer); if (on) on.removeAttribute("aria-describedby"); on = null; e.hidden = true; };
    const show = (b) => {
      if (!b.isConnected) return; const h = card(b); if (!h) return hide(); if (on && on !== b) on.removeAttribute("aria-describedby"); on = b; b.setAttribute("aria-describedby", "ptip"); e.innerHTML = h; e.hidden = false;
      const r = b.getBoundingClientRect(), L = panel.getBoundingClientRect().left, w = e.offsetWidth, t = e.offsetHeight, W = innerWidth, H = innerHeight, g = 10; let x, y; if (L - w - g >= 6) { x = L - w - g; y = r.top + r.height / 2 - t / 2; } else { x = r.left; y = r.top - t - g >= 6 ? r.top - t - g : r.bottom + g; }
      x = Math.max(6, Math.min(W - w - 6, x)); if (keepOff) { const k = keepOff.getBoundingClientRect(); if (k.width && x < k.right && x + w > k.left && y + t > k.top - 6 && y < k.bottom) { if (k.top - t - 6 >= 6) y = k.top - t - 6; else if (k.right + 6 + w <= W - 6 && k.right + 6 + w <= L) x = k.right + 6; } }      // 能力のグラフには重ねない
      e.style.left = x + "px"; e.style.top = Math.max(6, Math.min(H - t - 6, y)) + "px";
    };
    const find = (ev) => ev.target.closest ? ev.target.closest("button[data-a]") : null;
    root.addEventListener("pointerover", (ev) => { if (ev.pointerType === "touch") return; key = false; const b = find(ev); if (b === on && b) return; clearTimeout(timer); if (!b || !card(b)) return hide(); timer = setTimeout(() => show(b), e.hidden ? 160 : 40); });
    root.addEventListener("pointerdown", () => { down = performance.now(); }, true); root.addEventListener("pointerleave", hide); root.addEventListener("focusin", (ev) => { const b = find(ev); if (b && performance.now() - down > 500 && card(b)) { key = true; show(b); } else if (on && b !== on) hide(); });
    root.addEventListener("click", hide, true); root.addEventListener("pointermove", (ev) => { mx = ev.pointerType === "touch" ? -1 : ev.clientX; my = ev.clientY; });
    // 一覧が動いているあいだは消し、止まったら、いま合わせている物の説明を出し直す
    root.addEventListener("scroll", () => { hide(); timer = setTimeout(() => { const q = key ? document.activeElement : mx >= 0 ? document.elementFromPoint(mx, my) : null, b = q && q.closest && q.closest("button[data-a]"); if (b && card(b)) show(b); }, 140); }, true); addEventListener("keydown", (ev) => { if (ev.key === "Escape") hide(); });
    return { hide, show, el: e };
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
