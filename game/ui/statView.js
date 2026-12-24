// game/ui/statView.js - 能力の表示：八角形のグラフと8本の棒。付け替えた瞬間に、前の値から新しい値へ動く
//   std＝標準のマシン（点線・目印）  now＝いま（白）  next＝付けたあと（のびる側は緑、へこむ側は赤）
(function (G) {
  const N = 8, R0 = 74, MS = 600, arrow = (d) => (d > 0 ? "▲" : "▼") + (d > 0 ? "+" : "−") + Math.abs(d);
  const ang = (i) => -Math.PI / 2 + i * Math.PI * 2 / N, pt = (r, a) => (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r).toFixed(1), rad = (v) => 5 + (R0 - 5) * Math.pow(Math.max(0, Math.min(100, v)) / 100, 0.72);      // まん中あたりの違いを大きく見せる
  // 八角形の、角度 a での半径（頂点と頂点のあいだは直線）
  function edge(l, a) { let k = (a + Math.PI / 2) / (Math.PI * 2 / N); k = (k % N + N) % N; const i = Math.floor(k), f = (k - i) * Math.PI * 2 / N, p = rad(l[i]), q = rad(l[(i + 1) % N]), w = Math.PI * 2 / N; return p * q * Math.sin(w) / (p * Math.sin(f) + q * Math.sin(w - f)); }
  const poly = (l) => "M" + l.map((v, i) => pt(rad(v), ang(i))).join("L") + "Z", both = (a, b) => { const o = []; for (let i = 0; i < 160; i++) { const t = i / 160 * Math.PI * 2; o.push(pt(Math.min(edge(a, t), edge(b, t)), t)); } return "M" + o.join("L") + "Z"; };
  G.makeStatView = function (el, popEl) {
    const calm = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches, names = G.STATS3;
    const ring = [25, 50, 75, 100].map(v => `<path class="g" d="${poly(Array(N).fill(v))}"/>`).join("") + names.map((_, i) => `<path class="g" d="M0 0L${pt(R0, ang(i))}"/>`).join("");
    el.innerHTML = `<svg viewBox="-119 -91 238 182" aria-hidden="true">${ring}<path class="add"/><path class="cut"/><path class="mid"/><path class="std"/><path class="line"/>${names.map((n, i) => { const a = ang(i), x = Math.cos(a) * (R0 + 7), y = Math.sin(a) * (R0 + 9); return `<text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="${Math.abs(x) < 8 ? "middle" : x > 0 ? "start" : "end"}">${n}</text>`; }).join("")}</svg><div class="rows">${names.map(n => `<div><span>${n}</span><p><b></b><i></i><u></u></p><em></em><s></s></div>`).join("")}</div><p class="key"></p>`;
    const q = (c) => el.querySelector(c), P = { add: q(".add"), cut: q(".cut"), mid: q(".mid"), std: q(".std"), line: q(".line") }, key = q(".key"), row = [...el.querySelectorAll(".rows>div")].map(d => ({ d, bar: d.querySelector("b"), gap: d.querySelector("i"), tick: d.querySelector("u"), num: d.querySelector("em"), dif: d.querySelector("s") }));
    let cur = null, last = null, std = null, next = null, raf = 0, id = "", popT = 0, pic = "";
    function paint(l, stillPop) {
      const b = next || std, up = next ? next : l, lo = next ? l : std;      // 緑＝up が lo より外、赤＝その逆
      P.add.setAttribute("d", poly(up)); P.cut.setAttribute("d", poly(lo)); P.mid.setAttribute("d", both(up, lo)); P.std.setAttribute("d", poly(std)); P.line.setAttribute("d", poly(l)); if (!b) return;
      row.forEach((r, i) => {
        const a = l[i], c = next ? next[i] : std[i], d = next ? next[i] - a : a - std[i], x = Math.min(a, c), w = Math.abs(a - c), n = Math.round(next ? next[i] : a), k = Math.round(next ? next[i] - last[i] : d);      // 動いている途中でも、差の数字は本当の値で出す
        r.bar.style.width = x + "%"; r.gap.style.left = x + "%"; r.gap.style.width = w + "%"; r.gap.className = d > 0 ? "up" : "dn"; r.tick.style.left = std[i] + "%"; r.num.textContent = n;
        if (!stillPop) { r.dif.textContent = k ? arrow(k) : ""; r.dif.className = k > 0 ? "up" : k < 0 ? "dn" : ""; }
      });
    }
    // 変わった能力を、大きく変わった順に浮かせる
    function pop(d) {
      const l = d.map((v, i) => [Math.round(v), i]).filter(x => Math.abs(x[0]) >= 2).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])); clearTimeout(popT); popEl.innerHTML = (pic ? `<img src="${pic}" alt="">` : "") + l.slice(0, 5).map(([v, i], k) => `<b class="${v > 0 ? "up" : "dn"} z${Math.abs(v) >= 20 ? 3 : Math.abs(v) >= 9 ? 2 : 1}" style="--d:${k * 70}ms">${names[i]} ${arrow(v)}</b>`).join(""); pic = ""; popT = setTimeout(() => { popEl.innerHTML = ""; }, 2600);
      row.forEach((r, i) => { r.d.classList.remove("hit"); if (Math.abs(d[i]) >= 2) { void r.d.offsetWidth; r.d.classList.add("hit"); } });
    }
    return {
      badge(src) { pic = src; },      // 次に浮かせる能力の横に出す、付けた部品の絵
      // o: { id: マシン番号, std, now, next? }
      show(o) {
        const moved = last && o.now.some((v, i) => Math.abs(v - last[i]) > 0.4), same = o.id === id; std = o.std; next = o.next || null; id = o.id; key.innerHTML = next ? "白＝いま　<b class=\"up\">緑＝のびる</b>　<b class=\"dn\">赤＝へこむ</b>" : "点線と目印＝標準。<b class=\"up\">緑</b>と<b class=\"dn\">赤</b>は標準との差"; const from = cur || o.now; if (moved && same) pop(o.now.map((v, i) => v - last[i])); last = o.now.slice(); cancelAnimationFrame(raf);
        if (!moved && !raf || calm || !cur) { cur = o.now.slice(); paint(cur); raf = 0; return; }
        const a = from.slice(), t0 = performance.now(), go = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / MS)), e = 1 - Math.pow(1 - k, 3); cur = a.map((v, i) => v + (last[i] - v) * e); if (k >= 1) cur = last.slice(); paint(cur); raf = k < 1 ? requestAnimationFrame(go) : 0; }; raf = requestAnimationFrame(go); paint(cur);
      },
      get state() { return { cur, last, std, next, moving: !!raf }; },
    };
  };
  // 部品の一覧に付ける札：上がる能力と下がる能力。三角の数が変化の大きさ
  G.statChips = function (d) {
    const l = d.map((v, i) => [Math.round(v), i]).filter(x => Math.abs(x[0]) >= 2).sort((a, b) => b[0] - a[0]), f = ([v, i]) => `<i class="${v > 0 ? "up" : "dn"}" aria-label="${G.STATS3[i]} ${v > 0 ? "+" : "−"}${Math.abs(v)}">${G.STATS3[i]}${(v > 0 ? "▲" : "▼").repeat(Math.abs(v) >= 20 ? 3 : Math.abs(v) >= 9 ? 2 : 1)}</i>`;
    return l.length ? l.map(f).join("") : "";
  };
})(window.GAME);
