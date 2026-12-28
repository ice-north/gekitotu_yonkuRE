// game/ui/slots.js - ストーリーのデータ選び：3つの記録から、つづき・はじめから・消す
(function (G) {
  const $ = (id) => document.getElementById(id), P = G.play, C = G.career, T = G.town; let ask = -1, note = "";      // ask＝「本当に消す？」を出している番号
  const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`, name = (i) => "データ" + (i + 1);
  function card(i) {
    const c = C.peek(i), t = c && !c.bad ? T.peek(i) : null, first = i === C.slot && ask < 0 ? " data-first" : "", b = (a, s, x) => `<button data-s="${a}" data-v="${i}" ${x || ""}>${s}</button>`;
    if (!c) return `<section class="sl" aria-label="${name(i)}"><h2>${name(i)}</h2><div class="pic"><span>あき</span></div><div class="bt">${b("go", "はじめから", first)}</div></section>`;
    const del = ask === i ? `<p>${name(i)}を消しますか？ 元にはもどせません。</p>${b("yes", "消す")}${b("no", "やめる", 'class="sub" data-first')}` /* 「データを消す」と同じ場所には「やめる」を置く（続けて押しても消えない） */ + `` : (c.bad ? "" : b("go", "つづきから", first)) + b("del", "データを消す", 'class="sub"' + (c.bad ? first : ""));
    if (c.bad) return `<section class="sl${ask === i ? " del" : ""}" aria-label="${name(i)}"><h2>${name(i)}</h2><div class="pic"><span>こわれていて、読めません</span></div><div class="bt">${del}</div></section>`;
    const car = c.cars[c.active], win = t ? t.cup.filter(x => x.m === 3).length : 0, nat = t ? t.nat.log.some(x => x.p === 0) : false;
    return `<section class="sl${ask === i ? " del" : ""}" aria-label="${name(i)}"><h2>${name(i)}${i === C.slot ? "<i>前回</i>" : ""}</h2><div class="pic"><img src="${P.icon("#" + car.id)}" alt=""></div><div class="day">${t ? `${T.month(t.day) + 1}か月目 ${T.week(t.day) + 1}週 ${G.TOWN_DOW[T.dow(t.day)]}曜の${G.TOWN_SLOT[t.slot]}` : "町に着いたところ"}</div><dl>${row("マシン", G.CAR_JP[car.id])}${row("お金", c.money.toLocaleString("ja-JP") + " G")}${row("持っている物", `車${c.cars.length}台・部品${c.parts.length}個`)}${row("大会の優勝", win + "回" + (nat ? "・全国優勝" : ""))}</dl><div class="bt">${del}</div></section>`;
  }
  function draw(to) { $("sl_n").textContent = note || "データは3つまで作れます。遊んだ内容は、自動で記録されます。"; $("sl_l").innerHTML = Array.from({ length: C.SLOTS }, (_, i) => card(i)).join(""); const e = to && $("sl_l").querySelector(to); if (e) e.focus({ preventScroll: true }); }
  const cancel = () => { const i = ask; ask = -1; draw(`[data-s=del][data-v="${i}"]`); };
  $("sl_l").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-s]"); if (!b) return; const i = +b.dataset.v, a = b.dataset.s;
    if (a === "go") { if (i !== C.slot || !C.data || C.free) { C.pick(i); T.turn(); G.townUI.reset(); G.hub.reset(); } P.show("town"); }
    else if (a === "del") { ask = i; note = ""; draw("[data-s=no]"); }
    else if (a === "no") cancel();
    else if (a === "yes") { const ok = [C.drop(i), T.drop(i)].every(Boolean); if (i === C.slot) { G.townUI.reset(); G.hub.reset(); } ask = -1; note = ok ? name(i) + "を消しました。" : "消せませんでした。ブラウザの設定を確かめてください。"; draw(`[data-v="${i}"]`); }
  });
  $("sl_b").onclick = () => { ask = -1; P.show("home"); };
  G.slotUI = { open() { ask = -1; note = ""; C.mode(false); draw(); }, back() { if (ask < 0) return false; cancel(); return true; } };
})(window.GAME);
