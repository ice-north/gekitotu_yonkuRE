// game/ui/first.js - ストーリーのはじめ：最初の1台を選ぶ画面。舞台は pickView.js
//   左右で車を選び、決定で「このマシンで始める」へ。そこでもう一度決定すると、走り去って町へ
(function (G) {
  const $ = (id) => document.getElementById(id), P = G.play, C = G.career, ids = G.STARTERS, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const say = { 18: "出足と曲がりがよい。迷ったらこれ", 19: "加速とドリフトが得意。最高速は低め", 1: "カーブが得意。滑らせて充電しやすい", 0: "くせがなく、少し頑丈" }, tint = { 18: "#d2352f", 19: "#e0a21c", 1: "#2f79c4", 0: "#3b9a63" };
  const all = ids.map(id => G.statsOf(G.specOf(id))), avg = all[0].map((_, k) => all.reduce((s, l) => s + l[k], 0) / all.length), SV = G.makeStatView($("f_st"), document.createElement("div"));
  let V = null, sel = 0, busy = 0;
  $("f_cs").innerHTML = ids.map((id, i) => `<button data-i="${i}" style="--c:${tint[id]}"><img alt=""><b>${G.CAR_JP[id]}</b></button>`).join(""); const cards = [...$("f_cs").children];
  function paint() {
    const id = ids[sel], I = G.CAR_INFO[id], S = G.CAR_SOUL[id]; cards.forEach((b, i) => { b.classList.toggle("on", i === sel); b.setAttribute("aria-pressed", i === sel); b.toggleAttribute("data-first", i === sel); }); $("first").style.setProperty("--c", tint[id]);
    $("f_nm").textContent = G.CAR_JP[id]; $("f_kd").textContent = `${I.drive === 2 ? "後輪駆動" : "四輪駆動"}・${I.cls}量級`; $("f_say").textContent = say[id]; $("f_soul").innerHTML = `<i class="gd">○ ${S.good}</i><i class="bd">× ${S.bad}</i>`; SV.show({ id: "f" + id, std: avg, now: all[sel], next: null });
  }
  function pick(i, dir) { if (busy || i === sel) return; sel = i; V.pick(i, dir); paint(); }
  function start() { if (busy) return; const id = ids[sel], go = () => { busy = 0; C.fresh(id); P.show("town"); }; busy = 1; $("first").classList.add("bye"); if (calm) return go(); V.leave(); G.raceSound.rev(""); busy = setTimeout(go, 1150); }
  cards.forEach((b, i) => { b.addEventListener("focus", () => pick(i)); b.addEventListener("click", () => { pick(i); if (document.body.classList.contains("bykey")) $("f_go").focus({ preventScroll: true }); }); });
  $("f_go").onclick = start; $("f_b").onclick = () => P.show("slots");
  G.firstUI = {
    open() { if (!V) { V = G.makePickView(P.R, P.pmrem, ids, tint); V.bind($("f_v"), (i) => pick(i)); } clearTimeout(busy); busy = 0; sel = 0; $("first").classList.remove("bye"); V.open(0); paint(); let k = 0; const ic = () => { if (k >= ids.length) return; const e = cards[k].querySelector("img"); if (!e.src) e.src = P.icon("#" + ids[k]); k++; setTimeout(ic, 0); }; setTimeout(ic, 0); },
    // 左右：端まで行ったら、反対の端へ続けて回る。「このマシンで始める」にいるときも、車だけ替えられる
    step(d) { const a = document.activeElement; if (a === $("f_b")) return false; const i = (sel + d + ids.length) % ids.length; pick(i, d); if (a !== $("f_go")) cards[i].focus({ preventScroll: true }); return true; },
    // 走り去っているあいだは、もどれない
    back() { return !!busy; }, update(dt, w, h) { V.update(dt, w, h, $("f_v").getBoundingClientRect()); }, get view() { return V; }, get sel() { return ids[sel]; },
  };
})(window.GAME);
