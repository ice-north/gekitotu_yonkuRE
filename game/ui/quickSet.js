// game/ui/quickSet.js - レース前の軽いセッティング：タイヤ・サスペンション・モーターの付け替えと、3つの調整だけを、出走の直前に変える
//   大会と町のレースでは、ガレージと同じ記録を変える（C.car()）。フリーレースでは、店の部品を自由に使い、設定（cfg.set）に覚える
(function (G) {
  const $ = (id) => document.getElementById(id), PART = ["tyre", "susp", "motor"], TUNE = ["gear", "susp", "bal"], C = () => G.career, copy = (s) => ({ parts: Object.assign({}, s.parts), tune: Object.assign({}, s.tune) });
  let job = null, tr = null, cfg = null, save = null, SV = null, was = null, note = "", dirty = false, slotOf = {};
  const own = () => !!(job.town || job.l != null), rule = () => job.l != null ? C().rule(job.l, job.e) : null, raw = () => { const R = rule(); return !!R && R.parts === 0; }, st = () => own() ? C().car() : cfg.set;
  const eff = () => raw() ? { parts: {}, tune: st().tune } : st();      // 「部品なし」の種目では、調整だけが効く
  // 覚えていた組み合わせを読み直す。ない部品や、ストーリーの宝物は外す
  const tidy = (s) => { const o = G.newSetup(), f = G.fairSet({ parts: (s && s.parts) || {} }).parts; Object.assign(o.parts, f); for (const t of G.TUNES) o.tune[t.id] = Math.max(-2, Math.min(2, Math.round(+(s && s.tune && s.tune[t.id])) || 0)); return o; };
  const list = (slot) => [""].concat(G.PARTS.filter(p => p.slot === slot && (own() ? C().data.parts.includes(p.id) : !p.solo)).map(p => p.id));
  const row = (k, jp, small) => `<div class="qr" data-k="${k}"><span><b>${jp}</b><small>${small}</small></span><button data-k="${k}" data-d="-1" aria-label="${jp}を前へ">◀</button><p aria-live="polite"></p><button data-k="${k}" data-d="1" aria-label="${jp}を次へ">▶</button></div>`;
  function paint() {
    const S = st(), id = job.me.id, sp = G.specOf(id, eff()), stat = (s) => G.statsOf(s, G.tyreOn(tr, s), G.susOn(tr, s)); SV.show({ id: "q" + id + tr.def.id, std: stat(G.specOf(id, null)), now: stat(sp) });
    $("q_nm").textContent = G.buildName(id, eff()); $("q_n").textContent = note; $("q_un").disabled = JSON.stringify([S.parts, S.tune]) === JSON.stringify([was.parts, was.tune]);
    for (const k of PART) { const e = $("q_l").querySelector(`[data-k="p_${k}"]`), p = G.part(S.parts[k]), l = list(k); e.hidden = raw(); e.querySelector("p").innerHTML = `<b>${p ? p.jp : "標準"}</b><small>${p ? `<i class="gd">○ ${p.good}</i><i class="bd">× ${p.bad}</i>` : l.length > 1 ? "弱点がなく、得意もない" : "ほかの物は、まだ持っていない"}</small>`; for (const b of e.querySelectorAll("button")) b.disabled = l.length < 2; }
    for (const k of TUNE) { const e = $("q_l").querySelector(`[data-k="t_${k}"]`), t = G.TUNES.find(q => q.id === k), v = S.tune[k] || 0; e.querySelector("p").innerHTML = `<b class="dots" role="img" aria-label="${v === 0 ? "まん中" : (v < 0 ? t.lo : t.hi) + "へ" + Math.abs(v)}">${[-2, -1, 0, 1, 2].map(i => `<i class="${i === v ? "on" : ""}"></i>`).join("")}</b><small class="ends"><i>${t.lo}</i><i>${t.hi}</i></small>`; const [a, b] = e.querySelectorAll("button"); a.disabled = v <= -2; b.disabled = v >= 2; }
    $("q_f").innerHTML = G.fitOf(tr, sp).map(f => `<p class="l${f.l}"><b>${["◎", "△", "×"][f.l]} ${f.k}</b><span>${f.t}${f.h ? `<small>→ ${f.h}</small>` : ""}</span></p>`).join("");
  }
  const put = (s) => { const S = st(); S.parts = Object.assign({}, s.parts); S.tune = Object.assign({}, s.tune); if (own()) C().save(); else save(); };
  function step(k, d) {
    const S = st(), id = k.slice(2), before = copy(S); note = "";
    if (k[0] === "t") { S.tune[id] = Math.max(-2, Math.min(2, (S.tune[id] || 0) + d)); }
    else {      // 出場条件に合わない部品は、飛ばして次へ
      const l = list(id), n = l.length; let i = Math.max(0, l.indexOf(S.parts[id] || "")), ok = false, hop = 0; for (let c = 1; c < n && !ok; c++) { i = (i + d + n) % n; if (l[i]) S.parts[id] = l[i]; else delete S.parts[id]; ok = !(job.l != null && C().unfit(job.l, job.e)); if (!ok) hop++; }
      if (!ok) S.parts = before.parts; if (hop) note = "出場条件に合わない部品は、飛ばしました";
    }
    put(S); dirty = true; paint();
  }
  G.quickSet = {
    tidy, get dirty() { return dirty; },
    // このレースで使えるか。オンライン・2人対戦・借り物のマシン・タイムアタックでは、出さない
    can: (o) => !!o && !o.net && !o.p2 && !!o.me && !o.me.rent && (o.l != null || !!o.town || o.type === "race"),
    name: (o) => { job = o; return G.buildName(o.me.id, eff()); },
    setup(o) { cfg = o.cfg; save = o.save; cfg.set = tidy(cfg.set); },
    open(o, track) {
      job = o; tr = track; note = ""; dirty = false; was = copy(st()); if (!SV) { SV = G.makeStatView($("q_st"), $("q_pop")); $("q_l").innerHTML = PART.map(k => { const s = G.SLOTS.find(q => q.id === k); return row("p_" + k, s.jp, s.main); }).join("") + TUNE.map(k => row("t_" + k, G.TUNES.find(t => t.id === k).jp, "調整")).join(""); }
      const d = tr.def, R = rule(); $("q_c").textContent = `${d.name}　路面：${[...new Set([d.surf, ...d.features.filter(f => f.type === "surf").map(f => f.to)])].map(s => G.SURFACES[s].jp).join("・")}${d.full ? "　" + [G.WX_JP[d.wx], G.TM_JP[d.tm]].filter(Boolean).join("・") : ""}${R ? "　条件：" + G.ruleText(R) : ""}`; $("q_t").textContent = own() ? "ここで変えると、ガレージのセッティングも変わります。" : "店の部品を、すべて使えます。次のフリーレースでも同じセッティングです。"; paint();
    },
    // 変えたあとの、自分の車（レースの組み立てに渡す形）
    me() { const m = Object.assign({}, job.me, { spec: G.specOf(job.me.id, eff()), parts: raw() ? null : own() ? C().looks() : Object.assign({}, cfg.set.parts) }); dirty = false; return m; },
  };
  $("q_l").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; step(b.dataset.k, +b.dataset.d); if (b.disabled) { const o = [...b.parentNode.querySelectorAll("button")].find(q => !q.disabled); if (o) o.focus({ preventScroll: true }); }
  });
  $("q_un").onclick = () => { put(was); note = "開いたときのセッティングに、もどしました"; dirty = true; paint(); $("q_go").focus({ preventScroll: true }); };
})(window.GAME);
