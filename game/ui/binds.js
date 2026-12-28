// game/ui/binds.js - 「ボタンの割り当て」の画面。欄を選んで、使いたいキーかパッドのボタンを押すと決まる
(function (G) {
  const $ = (id) => document.getElementById(id), K = G.keymap, I = G.input3; let wait = null, note = "", eat = "";      // wait＝いま待っている欄 { t: k/p, id, i, st } st: "off" ボタンをはなすのを待つ "on" 待っている "end" 決めたボタンをはなすのを待つ
  const cell = (a, t, i) => { const v = (t === "k" ? K.keys(a.id) : K.pads(a.id))[i], me = wait && wait.t === t && wait.id === a.id && wait.i === i, lock = t === "k" && a.lock && i === 0; return `<button data-b="${t},${a.id},${i}" class="${me && wait.st !== "end" ? "wait" : v === "" ? "no" : ""}" ${lock ? "disabled" : ""} aria-label="${a.jp}：${t === "k" ? "キー" : "パッド"}${i + 1}つめ ${K.name(t, v) || "空き"}">${me && wait.st !== "end" ? "押して！" : K.name(t, v) || "－"}</button>`; };
  function draw() {
    const f = document.activeElement, key = f && f.dataset ? f.dataset.b : null, none = { k: K.empty("k"), p: K.empty("p") }, W = wait && wait.st !== "end";
    $("bd_t").innerHTML = `<div class="hd"><span></span><b>キーボード</b><b>パッド</b></div>` + K.ACTS.map(a => `<div class="${none.k.includes(a.id) ? "ng" : ""}"><span>${a.jp}</span><p>${cell(a, "k", 0)}${cell(a, "k", 1)}</p><p>${a.p ? cell(a, "p", 0) + cell(a, "p", 1) : a.id === "brake2" ? `<small>－</small>` : `<small>スティック・十字キー</small>`}</p></div>`).join("");
    $("bd_n").innerHTML = W ? `<b>「${K.jp(wait.id)}」に使う${wait.t === "k" ? "キー" : "パッドのボタン"}を押してください</b>` : note || (none.k.length ? `<b class="ng">「${none.k.map(K.jp).join("」「")}」のキーがありません</b>` : "変えたい欄を選んで、使いたいボタンを押します");
    $("bd_w").hidden = !W; $("bd_a").hidden = W; if (key) { const b = [...$("bd_t").querySelectorAll("button")].find(b => b.dataset.b === key); if (b) b.focus({ preventScroll: true }); }
  }
  const pads = () => { const p = I.pad(); return p ? p.buttons.map((b, i) => b.pressed || b.value > 0.5 ? i : -1).filter(i => i >= 0) : []; };
  function stop(msg) { if (!wait) return; note = msg || ""; wait.st = "end"; draw(); }
  function put(v) { const { t, id, i } = wait, o = K.set(t, id, i, v), n = v === "" ? `「${K.jp(id)}」の欄を空きにしました` : `「${K.jp(id)}」を ${K.name(t, v)} にしました`, e = K.empty(t); G.sound.se("ok"); stop(`${n}${o ? `。「${K.jp(o)}」と入れかえました` : ""}${e.length ? `<b class="ng">　「${e.map(K.jp).join("」「")}」の${t === "k" ? "キー" : "ボタン"}がありません</b>` : ""}`); }
  // 待っているあいだのキーは、ここで全部受け取って、メニューやほかの操作へは渡さない
  addEventListener("keydown", (e) => { if (!wait) return; e.preventDefault(); e.stopImmediatePropagation(); eat = e.code; if (e.repeat || wait.st === "end") return; if (e.code === "Escape") return stop("やめました"); if (e.code === "Delete") return put(""); if (wait.t !== "k") return; const bad = K.why(e.code); if (bad) { $("bd_n").innerHTML = `<b class="ng">${bad}。ほかのキーを押してください</b>`; return; } put(K.norm(e.code)); }, true);
  addEventListener("keyup", (e) => { if (e.code !== eat) return; eat = ""; e.preventDefault(); e.stopPropagation(); }, true);
  $("bd_t").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.disabled || wait) return; const [t, id, i] = b.dataset.b.split(","); if (t === "p" && !I.pad()) { note = `<b class="ng">パッドが見つかりません。つないで、どれかボタンを押してください</b>`; return draw(); } b.focus({ preventScroll: true }); note = ""; wait = { t, id, i: +i, st: "off" }; draw(); });
  $("bd_x").onclick = () => stop("やめました"); $("bd_c").onclick = () => put("");
  $("bd_r").onclick = () => { K.reset(); note = "はじめの割り当てに戻しました"; draw(); };
  G.binds = {
    open() { wait = null; note = ""; draw(); },
    // 毎コマ。待っているあいだは true（メニューの操作を止める）
    step() {
      if (!wait) return false; const l = pads();
      if (wait.st === "end") { if (!l.length && !eat) { wait = null; I.flush(); } return true; } if (wait.st === "off") { if (!l.length) wait.st = "on"; return true; }
      if (l.length) { if (wait.t === "k") stop("やめました"); else if (!K.okPad(l[0])) $("bd_n").innerHTML = `<b class="ng">十字キーは、ハンドルで使っています。ほかのボタンを押してください</b>`; else put(l[0]); } return true;
    },
    get waiting() { return !!wait; }, stop() { wait = null; eat = ""; },
  };
})(window.GAME);
