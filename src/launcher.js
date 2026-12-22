// src/launcher.js - 入口：タイトルとモード選択。battle.html（バトルモード リメイク）と race.html（RCレースモード）へ進む
// 1ファイル版（tools/bundle.cjs）では、window.GK_BUNDLE に2本のゲームの中身が入っていて、選ばれたほうに画面ごと入れ替える
(function () {
  const $ = (id) => document.getElementById(id), B = window.GK_BUNDLE, FILE = { battle: "battle.html", race: "race.html" }; let gone = false;
  function open(m) {
    if (gone) return; gone = true; try { localStorage.setItem("gekitotu.last", m); } catch (e) { /* 保存できなくても進める */ }
    if (!B) { location.href = FILE[m] + (m === "battle" ? location.search : ""); return; }
    history.replaceState(null, "", "#" + m); const html = B[m]; document.open(); document.write(html); document.close();
  }
  // 前からあるリンク（古いモード・オンラインの招待）は、そのままバトル側へ渡す
  if (/[?&](old|room)=/.test(location.search) && location.hash !== "#mode") { if (B) open("battle"); else { gone = true; location.replace(FILE.battle + location.search); } return; }
  if (B && (location.hash === "#battle" || location.hash === "#race")) { open(location.hash.slice(1)); return; }

  // ===== 進みぐあい（それぞれのゲームの記録を読むだけ） =====
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, int = (v, m) => Number.isInteger(v) && v >= 0 ? Math.min(m, v) : 0;
  function progress() {
    const b = read("gekitotu.battle2"), r = read("gekitotu_re2_v1"); let t = "はじめて遊ぶ", u = t;
    if (b && int(b.reach, 7)) { const n = Array.isArray(b.won) ? b.won.filter(v => v === 127).length : 0; t = `ステージ ${int(b.reach, 7)} / 7 クリア　トロフィー ${n} / 26`; }
    if (r && Array.isArray(r.cars) && r.cars.length) { const E = [4, 5, 5, 5], M = r.medals && typeof r.medals === "object" ? r.medals : {}, L = ["ビギナーカップ", "ナイトカップ", "サンセットカップ", "スノーグランプリ"]; let l = 0, n = 0; E.forEach((c, i) => { for (let e = 0; e < c; e++) if ([1, 2, 3].includes(M[i + "-" + e])) n++; }); while (l < 3 && [1, 2, 3].includes(M[l + "-" + (E[l] - 1)])) l++; u = `${r.champ ? "チャンピオン" : L[l] + "に挑戦中"}　メダル ${n} / 19`; }
    $("pB").textContent = t; $("pR").textContent = u;
  }

  // ===== 画面 =====
  const cards = [$("mBattle"), $("mRace")]; let screen = "title", sel = 0, idle = 0, mid = 50; const tall = () => innerWidth <= innerHeight;
  function pick(i) { sel = i; cards.forEach((c, k) => c.classList.toggle("on", k === i)); $("back").classList.toggle("on", i === 2); (cards[i] || $("back")).focus({ preventScroll: false }); }
  function show(n) { screen = n; idle = 0; $("title").hidden = n !== "title"; $("modes").hidden = n !== "modes"; if (n === "modes") { progress(); let l = "battle"; try { l = localStorage.getItem("gekitotu.last") || l; } catch (e) { /* 既定はバトル */ } pick(l === "race" ? 1 : 0); } else $("title").focus(); }
  function go(m) { if (gone || $("fade").className) return; $("fade").className = "on"; setTimeout(() => open(m), 240); }
  function act(k) {
    idle = 0; if (screen === "title") { if (k === "ok") show("modes"); return; }
    if (k === "back") return show("title"); if (k === "ok") { if (sel === 2) show("title"); else go(sel ? "race" : "battle"); return; }
    if (sel === 2) { if (k === "up") pick(tall() ? 1 : 0); else if (k === "left" || k === "right") pick(k === "right" ? 1 : 0); return; }
    if (tall() ? k === "down" : k === "right") { if (sel === 0) pick(1); else if (tall()) pick(2); } else if (tall() ? k === "up" : k === "left") pick(0); else if (k === "down") pick(2);
  }
  $("title").addEventListener("click", () => act("ok")); $("back").addEventListener("click", () => show("title")); cards.forEach((c, i) => c.addEventListener("click", () => { pick(i); go(c.dataset.go); }));
  const KEYS = { Enter: "ok", " ": "ok", z: "ok", Z: "ok", Escape: "back", Backspace: "back", x: "back", X: "back", ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
  addEventListener("keydown", (e) => { const k = KEYS[e.key]; if (k) { e.preventDefault(); if (!e.repeat) act(k); } }); addEventListener("pointermove", () => { idle = 0; });
  for (let i = 0; i < 14; i++) { const s = document.createElement("i"), a = i / 14 * 6.28 + 0.2, r = 90 + (i * 53) % 120; s.style.setProperty("--x", Math.cos(a) * r + "px"); s.style.setProperty("--y", Math.sin(a) * r + "px"); if (i % 3 === 0) s.style.background = "#fff"; $("spark").append(s); }

  // ===== パッド。ボタンを押した瞬間だけ拾う。入ってきた時に押されたままのボタンは、一度はなすまで無視する =====
  let was = null, last = 0;
  function pad() {
    let n = {}; try { for (const p of navigator.getGamepads()) if (p) { const b = (i) => p.buttons[i] && p.buttons[i].pressed, x = p.axes[0] || 0, y = p.axes[1] || 0; if (b(0) || b(9)) n.ok = 1; if (b(1)) n.back = 1; if (b(14) || x < -0.6) n.left = 1; if (b(15) || x > 0.6) n.right = 1; if (b(12) || y < -0.6) n.up = 1; if (b(13) || y > 0.6) n.down = 1; } } catch (e) { /* パッドが使えない環境 */ }
    if (was) for (const k in n) if (!was[k]) act(k); was = n;
  }
  // 何もしないでいると、境目が左右に動いて2本の画面を見せる
  function loop(t) { if (gone) return; requestAnimationFrame(loop); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; pad(); if (gone) return; idle += dt; const to = screen === "title" && idle > 8 ? 50 + 42 * Math.sin((idle - 8) * 0.55) : 50; mid += (to - mid) * Math.min(1, 3 * dt); document.documentElement.style.setProperty("--m", mid.toFixed(2) + "%"); }
  document.documentElement.style.setProperty("--m", "50%"); show(location.hash === "#mode" ? "modes" : "title"); if (location.hash) history.replaceState(null, "", location.pathname + location.search.replace(/[?&](old|room)=[^&]*/g, "")); requestAnimationFrame(loop);
  // 画面を戻るボタンで帰ってきたとき（ページが凍ったまま残っている場合）
  addEventListener("pageshow", (e) => { if (e.persisted) { gone = false; was = null; $("fade").className = ""; progress(); requestAnimationFrame(loop); } });
})();
