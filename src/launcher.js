// src/launcher.js - 入口：タイトルとモード選択。battle.html（バトルモード リメイク）と race.html（RCレースモード）へ進む
// 1ファイル版（tools/bundle.cjs）では、window.GK_BUNDLE に2本のゲームの中身が入っていて、選ばれたほうに画面ごと入れ替える
(function () {
  const $ = (id) => document.getElementById(id), B = window.GK_BUNDLE, FILE = { battle: "battle.html", race: "race.html" }; let gone = false;
  // ゲームは、入口の上に重ねた枠（iframe）の中で開く。入口のページが残るので、曲が途切れない
  //   ファイルのまま開く火狐などは、枠の中だと記録が別になるおそれがあるので、前のとおりページごと移る
  const INNER = !!B || location.protocol !== "file:" || /Chrom(e|ium)\//.test(navigator.userAgent); let frame = null, loadT = 0;
  function leave(m) { if (!B) { location.href = FILE[m] + (m === "battle" ? location.search : ""); return; } history.replaceState(null, "", "#" + m); const html = B[m]; if (window.GAME && window.GAME.sound) window.GAME.sound.close(); document.open(); document.write(html); document.close(); }
  function open(m) {
    if (gone) return; gone = true; try { localStorage.setItem("gekitotu.last", m); } catch (e) { /* 保存できなくても進める */ }
    if (!INNER) return leave(m);
    const f = frame = document.createElement("iframe"); f.name = "gekitotu"; f.title = m === "race" ? "RCレースモード" : "バトルモード リメイク"; f.id = "game"; f.allow = "autoplay *; gamepad *; fullscreen *; clipboard-read *; clipboard-write *"; f.allowFullscreen = true; { const c = [...document.querySelectorAll("#load .cr")], n = Math.random() * 6 | 0; c.forEach((q, i) => q.style.setProperty("--r", (n + i * (1 + (Math.random() * 5 | 0))) % 6)); }      /* 走る2台は、開くたびに変わる */ $("load").hidden = false; if (location.hash !== "#" + m) history.pushState(null, "", "#" + m);
    if (!B) f.src = FILE[m] + (m === "battle" ? location.search : ""); f.addEventListener("load", () => { clearTimeout(loadT); loadT = setTimeout(ready, 2500); }); document.body.append(f);
    if (B) setTimeout(() => { if (frame !== f) return; const w = f.contentWindow, d = w.document; d.open(); for (const k of ["GK_SE", "GK_BGM", "GK_RC", "GK_BUNDLE"]) if (window[k]) w[k] = window[k]; d.write(B[m]); d.close(); }, 60); else setTimeout(() => { if (frame === f) ready(); }, 12000);
  }
  function ready() { clearTimeout(loadT); if (!frame) return; $("load").hidden = true; $("title").hidden = $("modes").hidden = true; frame.classList.add("on"); frame.focus(); try { frame.contentWindow.focus(); } catch (e) { /* 別あつかいのページでも、枠には焦点が入っている */ } }
  // ゲームから「モード選択へ」：枠を片づけて、選ぶ画面へもどる
  function back() { if (!frame) return; clearTimeout(loadT); clearTimeout(stopT); frame.remove(); frame = null; gone = false; was = null; $("load").hidden = true; $("fade").className = ""; if (location.hash) history.replaceState(null, "", location.pathname + location.search); window.focus(); show("modes"); requestAnimationFrame(loop); }
  let stopT = 0; addEventListener("message", (e) => {
    if (!frame || e.source !== frame.contentWindow || !e.data) return; const k = e.data.gekitotu, S = window.GAME.sound;
    if (k === "play") { clearTimeout(stopT); S.bgm("mode"); ready(); } else if (k === "stop") { clearTimeout(stopT); stopT = setTimeout(() => S.bgm(null), 120); } else if (k === "set") S.adopt(e.data.v); else if (k === "modes") back(); else if (k === "wake") { S.wake(); $("mute").hidden = true; }
  });
  addEventListener("popstate", () => { if (frame && location.hash !== "#battle" && location.hash !== "#race") back(); });
  // 前からあるリンク（古いモード・オンラインの招待）は、そのままバトル側へ渡す
  if (/[?&](old|room)=/.test(location.search) && location.hash !== "#mode") { if (B) { gone = true; leave("battle"); } else { gone = true; location.replace(FILE.battle + location.search); } return; }
  const direct = location.hash === "#battle" || location.hash === "#race" ? location.hash.slice(1) : "";      // 読み直したときは、開いていたゲームへ
  let was = null, last = 0;

  // ===== 進みぐあい（それぞれのゲームの記録を読むだけ） =====
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, int = (v, m) => Number.isInteger(v) && v >= 0 ? Math.min(m, v) : 0;
  function progress() {
    const b = read("gekitotu.battle2"), r = read("gekitotu_re2_v1"); let t = "はじめて遊ぶ", u = t;
    if (b && int(b.reach, 7)) { const n = Array.isArray(b.won) ? b.won.filter(v => v === 127).length : 0; t = `ステージ ${int(b.reach, 7)} / 7 クリア　トロフィー ${n} / 26`; }
    if (r && Array.isArray(r.cars) && r.cars.length) { const E = [4, 5, 5, 5], M = r.medals && typeof r.medals === "object" ? r.medals : {}, L = ["ビギナーカップ", "ナイトカップ", "サンセットカップ", "スノーグランプリ"]; let l = 0, n = 0; E.forEach((c, i) => { for (let e = 0; e < c; e++) if ([1, 2, 3].includes(M[i + "-" + e])) n++; }); while (l < 3 && [1, 2, 3].includes(M[l + "-" + (E[l] - 1)])) l++; u = `${r.champ ? "チャンピオン" : L[l] + "に挑戦中"}　メダル ${n} / 19`; let x = 0; for (let e = 0; e < 9; e++) if ([1, 2, 3].includes(M["4-" + e])) x++; if (l === 3 && [1, 2, 3].includes(M["3-4"])) u += `　エクストラ ${x} / 9`; }
    $("pB").textContent = t; $("pR").textContent = u;
  }

  const snd = window.GAME.sound, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ===== 画面 =====
  const cards = [$("mBattle"), $("mRace")]; let screen = "title", sel = 0, seen = false; const tall = () => innerWidth <= innerHeight;
  function pick(i) { if (screen === "modes" && i !== sel) snd.se("swish"); sel = i; cards.forEach((c, k) => c.classList.toggle("on", k === i)); $("back").classList.toggle("on", i === 2); (cards[i] || $("back")).focus({ preventScroll: false }); }
  function show(n) { if (n === "modes" && screen !== n) snd.se("jan"); screen = n; snd.bgm("mode"); $("flash").style.opacity = 0; $("bg").style.filter = ""; $("title").hidden = n !== "title"; $("modes").hidden = n !== "modes"; if (n === "modes") { progress(); let l = "battle"; try { l = localStorage.getItem("gekitotu.last") || l; } catch (e) { /* 既定はバトル */ } pick(l === "race" ? 1 : 0); } else { $("title").focus(); play(!seen); seen = true; } }
  function go(m) { if (gone || $("fade").className) return; snd.se("ok"); snd.se("kime"); cards[m === "race" ? 1 : 0].classList.add("go"); $("fade").className = "on"; setTimeout(() => { cards.forEach(c => c.classList.remove("go")); open(m); }, still ? 240 : 760); }
  // タイトルの前の1画面：ブラウザは、クリックかキーを押すまで音を出させない（コントローラーのボタンは数えない）。ここで押してもらい、タイトルを曲つきで始める
  let padded = false; function begin() { if (screen !== "gate") return; $("gate").hidden = true; show("title"); }
  function gate() { screen = "gate"; $("title").hidden = $("modes").hidden = true; $("gate").hidden = false; snd.bgm("mode"); $("gate").focus(); const t0 = performance.now(), w = setInterval(() => { if (screen !== "gate") return clearInterval(w); if (snd.on) { clearInterval(w); begin(); } else if (performance.now() - t0 > 350) $("gate").classList.add("on"); }, 50); }
  function act(k, byPad) {
    if (screen === "gate") { if (!byPad || snd.on || padded) { if (byPad && !snd.on) $("mute").hidden = false; begin(); } else if (k === "ok") { padded = true; $("gate").classList.add("on", "pad"); } return; }
    if (screen === "title") { if (k === "ok") show("modes"); return; }
    if (k === "back") return show("title"); if (k === "ok") { if (sel === 2) { snd.se("ok"); show("title"); } else go(sel ? "race" : "battle"); return; }
    if (sel === 2) { if (k === "up") pick(tall() ? 1 : 0); else if (k === "left" || k === "right") pick(k === "right" ? 1 : 0); return; }
    if (tall() ? k === "down" : k === "right") { if (sel === 0) pick(1); else if (tall()) pick(2); } else if (tall() ? k === "up" : k === "left") pick(0); else if (k === "down") pick(2);
  }
  addEventListener("pointerdown", () => { $("mute").hidden = true; }, true); addEventListener("keydown", () => { $("mute").hidden = true; if (screen === "gate") setTimeout(begin, 60); }, true); $("gate").addEventListener("click", () => begin());
  $("title").addEventListener("click", () => act("ok")); $("back").addEventListener("click", () => { snd.se("ok"); show("title"); }); cards.forEach((c, i) => c.addEventListener("click", () => { pick(i); go(c.dataset.go); }));
  const KEYS = { Enter: "ok", " ": "ok", z: "ok", Z: "ok", Escape: "back", Backspace: "back", x: "back", X: "back", ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
  addEventListener("keydown", (e) => { if (gone) return; const k = KEYS[e.key]; if (k) { e.preventDefault(); if (!e.repeat) act(k); } });

  // ===== タイトルの絵：2台が飛び込んで激突 → ロゴが叩きつけられる。そのまま置いておくと、ときどきもう一度ぶつかる =====
  const cx = $("fx").getContext("2d"), HIT = 0.42, SLAM = 0.78, AGAIN = 9; let T = 0, first = true, shake = 0, flash = 0, W = 0, H = 0, U = 1, IX = 0, IY = 0; const bits = [], lines = [];
  function size() { const d = Math.min(1.5, devicePixelRatio || 1), c = $("fx"), q = getComputedStyle(document.documentElement), v = (n) => parseFloat(q.getPropertyValue(n)); W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); U = tall() ? W / 100 : Math.min(W / 100, H * 0.0178); IX = W / 2 + v("--ix") * U; IY = H * (tall() ? 0.47 : 0.5) + v("--iy") * U; }
  addEventListener("resize", size); size();
  const COL = ["#fff6d0", "#ffd84a", "#ff9a28", "#ff5a1c"], rnd = Math.random;
  function burst(n, pow) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = (0.25 + rnd() ** 2) * pow * U, k = rnd(); bits.push({ x: IX, y: IY, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 14 * U, t: 0, l: 0.45 + rnd() * 0.9, s: (k < 0.3 ? 0.7 + rnd() * 0.9 : 0.16 + rnd() * 0.22) * U, chip: k < 0.3, r: rnd() * 6, w: rnd() * 12 - 6, c: k < 0.3 ? (rnd() < 0.4 ? "#d5201a" : rnd() < 0.5 ? "#e9ecf4" : "#1c4fa8") : COL[rnd() * 4 | 0] }); } }
  function play(all) { T = all ? 0 : -0.35; first = all; bits.length = 0; $("push").className = all ? "" : "on"; if (still) { T = 5; $("push").className = "on"; } }
  const out = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3, at = (e, x, y, r, s) => { e.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) translate(-50%,-50%) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`; };
  function art(dt) {
    const a = T; T += dt; const passed = (q) => a < q && T >= q; if (T > AGAIN && !still) play(false);
    if (passed(HIT)) { burst(150, 62); snd.se("boom", first ? 1.2 : 0.5); snd.se("parry", first ? 1 : 0.4); shake = 1; flash = first ? 0.95 : 0.4; } if (first && passed(SLAM)) { snd.se("strike", 1.4); shake = 0.8; burst(40, 46); } if (first && passed(1.35)) $("push").className = "on";
    shake *= Math.exp(-5.5 * dt); flash *= Math.exp(-7 * dt); if (flash < 0.004) flash = 0; $("flash").style.opacity = flash.toFixed(3);
    // 車：遠くから突っ込む（2回目からは少し下がって、もう一度）→ ぶつかって跳ね返り、押し合って小刻みに震える
    const inn = Math.max(0, 1 - Math.max(0, T) / HIT) ** 1.6, far = first ? 95 : 9 * out((T + 0.35) / 0.3), back = T < HIT ? 0 : Math.exp(-(T - HIT) * 5) * Math.sin(Math.min(3.14, (T - HIT) * 11)) * 3.2, w = T * 6.283, tr = still || T < HIT ? 0 : 0.12, dx = still ? 0 : Math.sin(T * 0.9) * 0.45, sx = (Math.sin(w * 13.1) + Math.sin(w * 7.7)) * shake * 1.1, sy = Math.sin(w * 11.3 + 1) * shake * 1.3, far2 = T < 0 ? 9 * out((T + 0.35) / 0.35) : far * inn;
    at($("hero"), (-far2 - back + dx + sx + Math.sin(w * 9) * tr) * U, (far2 * 0.12 + sy + Math.sin(w * 7.3) * tr) * U, -back * 0.7 + Math.sin(T * 1.3) * 0.25, 1 + back * 0.006);
    at($("rival"), (far2 + back * 1.3 - dx + sx + Math.sin(w * 8.1 + 2) * tr) * U, (-far2 * 0.4 - back * 0.9 + sy + Math.sin(w * 6.7) * tr) * U, back * 1.1 + Math.sin(T * 1.1 + 1) * 0.3, 1);
    const L = first ? (T - SLAM + 0.16) / 0.16 : 1, z = L < 1 ? 1 + (1 - Math.max(0, L)) * 2.4 : 1 + 0.035 * Math.exp(-(T - SLAM) * 9) * Math.cos((T - SLAM) * 40) * (first ? 1 : 0); $("logo").style.opacity = L <= 0 ? 0 : Math.min(1, L * 1.4); at($("logo"), sx * 0.7 * U, sy * 0.7 * U, 0, z);
    $("bg").style.transform = `translate(${(-sx * 0.8 * U).toFixed(1)}px,${(-sy * 0.8 * U).toFixed(1)}px) scale(${(1.02 + shake * 0.05 + 0.012 * Math.sin(T * 0.7)).toFixed(4)})`; $("bg").style.filter = first && T < HIT ? "brightness(.28)" : "";
    cx.clearRect(0, 0, W, H); if (still) return; const R = Math.hypot(W, H) * 0.62;
    // 中心から流れる光のすじ
    if (lines.length < 34) lines.push({ a: rnd() * 6.283, d: rnd() * 0.5 + 0.2, v: 0.7 + rnd() * 1.1, w: rnd() }); cx.lineCap = "butt";
    for (const l of lines) { l.d += l.v * dt * (0.4 + l.d) * (1 + shake * 2); if (l.d > 1.15) { l.d = 0.22 + rnd() * 0.15; l.a = rnd() * 6.283; } const r0 = l.d * R, r1 = r0 + (0.06 + l.v * 0.09) * R * l.d, c = Math.cos(l.a), q = Math.sin(l.a); cx.globalAlpha = Math.min(1, (l.d - 0.2) * 1.8) * 0.34; cx.strokeStyle = c > 0.1 ? "#a9c8ff" : "#ffc58a"; cx.lineWidth = (0.08 + l.w * 0.2) * U; cx.beginPath(); cx.moveTo(IX + c * r0, IY + q * r0); cx.lineTo(IX + c * r1, IY + q * r1); cx.stroke(); }
    // 衝撃の輪、火花、飛び散るボクセルのかけら
    const k = (T - HIT) / 0.5; if (k > 0 && k < 1) { cx.globalAlpha = (1 - k) * 0.8; cx.strokeStyle = "#fff3c8"; cx.lineWidth = (1 - k) * 2.4 * U; cx.beginPath(); cx.ellipse(IX, IY, out(k) * 52 * U, out(k) * 30 * U, -0.12, 0, 6.29); cx.stroke(); }
    if (T > HIT && rnd() < dt * 26) burst(2, 34);
    for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t > b.l) { bits.splice(i, 1); continue; } b.vy += 62 * U * dt; b.x += b.vx * dt; b.y += b.vy * dt; const f = 1 - b.t / b.l; cx.fillStyle = cx.strokeStyle = b.c; if (b.chip) { cx.globalAlpha = Math.min(1, f * 3); cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r + b.w * b.t); cx.fillRect(-b.s / 2, -b.s / 2, b.s, b.s); cx.globalAlpha *= 0.35; cx.fillStyle = "#000"; cx.fillRect(-b.s / 2, b.s * 0.1, b.s, b.s * 0.4); cx.restore(); } else { cx.globalAlpha = f; cx.lineWidth = b.s; cx.beginPath(); cx.moveTo(b.x, b.y); cx.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035); cx.stroke(); } }
    cx.globalAlpha = 1;
  }

  // ===== パッド。ボタンを押した瞬間だけ拾う。入ってきた時に押されたままのボタンは、一度はなすまで無視する =====
  function pad() {
    let n = {}; try { for (const p of navigator.getGamepads()) if (p) { const b = (i) => p.buttons[i] && p.buttons[i].pressed, x = p.axes[0] || 0, y = p.axes[1] || 0; if (b(0) || b(9)) n.ok = 1; if (b(1)) n.back = 1; if (b(14) || x < -0.6) n.left = 1; if (b(15) || x > 0.6) n.right = 1; if (b(12) || y < -0.6) n.up = 1; if (b(13) || y > 0.6) n.down = 1; } } catch (e) { /* パッドが使えない環境 */ }
    if (was) for (const k in n) if (!was[k]) act(k, true); was = n;
  }
  function loop(t) { if (gone) return; requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; pad(); if (!gone && screen === "title") art(dt); }
  if (direct) { $("title").hidden = true; open(direct); return; }
  snd.find("mode");      // 押したらすぐ鳴らせるように、用意しておく
  if (location.hash === "#mode") show("modes"); else gate(); if (location.hash) history.replaceState(null, "", location.pathname + location.search.replace(/[?&](old|room)=[^&]*/g, "")); requestAnimationFrame(loop);
  // 画面を戻るボタンで帰ってきたとき（ページが凍ったまま残っている場合）
  addEventListener("pageshow", (e) => { if (e.persisted) { gone = false; was = null; $("fade").className = ""; progress(); requestAnimationFrame(loop); } });
})();
