// game/core/keymap.js - ボタンの割り当て：どの操作に、どのキー・どのパッドのボタンを使うか。1つの操作に2つずつ
//   キーは押す場所の名前（KeyboardEvent.code）で覚える。"Shift" は左右どちらでも。パッドはボタンの番号。""＝空き
//   メニューの操作（矢印・Enter・Esc、パッドの十字・A・B・START）と、2人対戦のキーは、いつも同じ
(function (G) {
  const KEY = "gekitotu.race.keys", ACTS = [
    { id: "up", jp: "アクセル", k: ["ArrowUp", "KeyW"], p: [7, 0] }, { id: "left", jp: "左に曲がる", k: ["ArrowLeft", "KeyA"] }, { id: "right", jp: "右に曲がる", k: ["ArrowRight", "KeyD"] },
    { id: "brake", jp: "ブレーキ・ドリフト", k: ["ArrowDown", "KeyS"], p: [6, ""] }, { id: "brake2", jp: "ブレーキ（予備）", k: ["Space", ""], sub: 1 },
    { id: "boost", jp: "ブースト", k: ["Shift", "KeyX"], p: [2, 5] }, { id: "tackle", jp: "タックル", k: ["KeyZ", ""], p: [1, 4] }, { id: "item", jp: "アイテム", k: ["KeyC", "Enter"], p: [3, ""] },
    { id: "respawn", jp: "コースに戻る", k: ["KeyR", ""], p: [8, ""], sub: 1 }, { id: "cam", jp: "カメラを変える", k: ["KeyV", ""], p: ["", ""], sub: 1 }, { id: "pause", jp: "中断", k: ["Escape", ""], p: [9, ""], lock: 1 },
  ];
  const by = Object.fromEntries(ACTS.map(a => [a.id, a])), map = { k: {}, p: {} };
  // 使えないキー：ブラウザやゲームの、ほかの働きとぶつかる
  const why = (c) => c === "KeyM" ? "Mは、音を消すキーです" : c === "Escape" ? "Escは、中断のキーです" : !c || /^(Control|Alt|Meta|OS|Tab|F\d|CapsLock|ContextMenu|PrintScreen|Delete|Lang|Convert|NonConvert|KanaMode|Unidentified)/.test(c) ? "そのキーは使えません" : "";
  const norm = (c) => /^Shift/.test(c) ? "Shift" : c, okKey = (c) => typeof c === "string" && c.length < 24 && /^\w+$/.test(c) && !why(c), okPad = (i) => Number.isInteger(i) && i >= 0 && i < 32 && !(i > 11 && i < 17);
  const std = () => { for (const a of ACTS) { map.k[a.id] = a.k.slice(); if (a.p) map.p[a.id] = a.p.slice(); } };
  // 覚えた割り当てを読む。おかしな値や、同じボタンの二重登録は空きにする
  function load(q) { std(); for (const t of ["k", "p"]) { const S = q && q[t], seen = new Set(); if (!S || typeof S !== "object") continue; for (const a of ACTS) { if (!a[t]) continue; const l = S[a.id]; map[t][a.id] = [0, 1].map(i => { if (t === "k" && a.lock && i === 0) return "Escape"; const v = Array.isArray(l) ? l[i] : a[t][i]; if (!(t === "k" ? okKey(v) : okPad(v)) || seen.has(v)) return ""; seen.add(v); return v; }); } } }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(map)); } catch (e) { /* 覚えられなくても、閉じるまでは使える */ } };
  { let q = null; try { q = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* はじめの割り当て */ } load(q); }
  // ----- 名前 -----
  const NAME = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Space: "スペース", Escape: "Esc", Slash: "/", Period: ".", Comma: ",", Semicolon: ";", Quote: ":", BracketLeft: "@", BracketRight: "[", Backslash: "]", IntlRo: "＼", IntlYen: "￥", Minus: "-", Equal: "^", Backquote: "半角/全角", PageUp: "PageUp", PageDown: "PageDown", NumpadAdd: "テンキー +", NumpadSubtract: "テンキー -", NumpadMultiply: "テンキー *", NumpadDivide: "テンキー /", NumpadDecimal: "テンキー .", NumpadEnter: "テンキー Enter" };
  const keyName = (c) => NAME[c] || c.replace(/^Key|^Digit/, "").replace(/^Numpad/, "テンキー "), XB = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "BACK", "START", "Lスティック押し", "Rスティック押し"], PS = ["×", "○", "□", "△", "L1", "R1", "L2", "R2", "SHARE", "OPTIONS", "L3", "R3"];
  const padName = (i) => { const p = G.input3 && G.input3.pad(); return p && p.mapping !== "standard" ? `ボタン${i + 1}` : (p && /054c|playstation|dualsense|dualshock/i.test(p.id) ? PS : XB)[i] || `ボタン${i + 1}`; };
  const K = G.keymap = {
    ACTS, map, why, norm, okPad, load, name: (t, v) => v === "" ? "" : t === "k" ? keyName(v) : padName(v),
    keys: (id) => map.k[id], pads: (id) => map.p[id] || [],
    // 案内に出す名前。「↑ / W」
    label(id, t) { return (t === "p" ? K.pads(id) : K.keys(id)).filter(v => v !== "").map(v => K.name(t === "p" ? "p" : "k", v)).join(" / ") || "（未設定）"; },
    owner(t, v) { for (const a of ACTS) { const i = (map[t][a.id] || []).indexOf(v); if (i >= 0) return [a.id, i]; } return null; },
    // 割り当てる。ほかの操作で使っていたら、入れかえる。戻り値＝入れかえた相手の操作
    set(t, id, i, v) { const a = by[id]; if (!a || !a[t] || t === "k" && a.lock && i === 0) return null; const o = v === "" ? null : K.owner(t, v); if (o && o[0] === id && o[1] === i) return null; if (o) map[t][o[0]][o[1]] = map[t][id][i]; map[t][id][i] = v; save(); return o && o[0] !== id ? o[0] : null; },
    // 1つも割り当てがない、走るのに要る操作（t＝k キー、p パッド）
    empty: (t) => ACTS.filter(a => a[t] && !a.sub && !a.lock && map[t][a.id].every(v => v === "")).map(a => a.id),
    reset() { std(); save(); }, jp: (id) => by[id].jp,
  };
})(window.GAME = window.GAME || {});
