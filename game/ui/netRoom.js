// game/ui/netRoom.js - 「オンライン対戦」の画面：招待コードでつなぐ → 部屋で車とコースを選ぶ → レース
//   相手から届いた物は信用しない：名前は記号を取り、車・部品・コースは、あるものだけを通す。強すぎる部品（ストーリーの宝物）は G.fairSet で外れる
(function (G) {
  const $ = (id) => document.getElementById(id), P = G.play, cfg = P.cfg, O = Object.assign({ name: "", car: 18, own: 0, course: "garden1", rev: 0, wx: "", tm: "", cpu: 4 }, cfg.online), keep = () => { cfg.online = O; P.save(); }, cars = G.CARS.length, CPU = [0, 2, 4];
  let K = null, role = 0, at = "top", busy = false, hold = false, peer = null, room = null, ready = false, wins = [0, 0], msg = "", bad = false, sure = false, away = false, got = false, ping = 0, pingT = 0;
  const clean = (s) => String(s == null ? "" : s).replace(/[<>&"'`\\\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, "").trim().slice(0, 10), has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k), int = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d;
  // ゲームの版：走りの計算とデータが1か所でもちがうと、変わる
  const VER = (() => { let h = 11; const s = [G.Race3, ...Object.values(G.Race3.prototype), G.stepCar3, G.tackle, G.aiThink, G.autoDrive, G.racingLine, G.specOf, G.carSpec, G.makeRivals, G.tick2, G.layRace, ...Object.values(G.Track3.prototype)].join("") + JSON.stringify([G.TUNING, G.CARS, G.CAR_SOUL, G.PARTS, G.COURSES3D, G.STRAIGHTS, G.DRAG, G.DRIVERS, G.ITEMS3]); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return "1-" + (h >>> 0).toString(36); })();
  // ===== 車：自分の分を作る・届いた分を確かめる =====
  function car(q) {
    q = q && typeof q === "object" ? q : {}; const id = int(q.id, 0, cars - 1, 0), S = G.newSetup(), src = q.parts && typeof q.parts === "object" ? q.parts : {}; for (const s of G.SLOTS) if (typeof src[s.id] === "string" && has(src, s.id)) S.parts[s.id] = src[s.id];
    for (const t of G.TUNES) S.tune[t.id] = int(q.tune && q.tune[t.id], -2, 2, 0); const f = G.fairSet(S), hue = typeof q.color === "string" && /^#[0-9a-f]{6}$/i.test(q.color) ? q.color : ""; return { id, parts: f.parts, tune: S.tune, color: hue, deco: has(G.DECO, q.deco) && !G.DECO[q.deco].seal ? q.deco : "", seal: has(G.DECO, q.seal) && G.DECO[q.seal].seal ? q.seal : "" };
  }
  const garage = () => { if (!G.career.data) G.career.load(); return G.career.data ? G.career.car() : null; }, mineCar = () => { const c = O.own && garage(); return car(c ? { id: c.id, parts: c.parts, tune: c.tune, color: c.color, deco: c.deco, seal: c.seal } : { id: O.car }); };
  const entry = (c, name) => { const l = Object.assign({}, c.parts); if (c.deco) l.deco = c.deco; if (c.seal) l.seal = c.seal; return { id: c.id, spec: G.specOf(c.id, { parts: c.parts, tune: c.tune }), color: c.color || null, name, parts: l }; };
  const course = (id) => { const d = G.courseOf(typeof id === "string" ? id : ""); return d.full || d.id; }, own = () => { const d = G.withSky(G.courseOf(O.course, +O.rev === 1), O.wx, O.tm); return d.full || d.id; };
  const say = (t, b) => { msg = t || ""; bad = !!b; }, send = (o) => { if (K) K.msg(o); };
  // ===== つなぐ =====
  function link() {
    K = G.netLink({
      open() { say("つながりました"); at = "room"; wins = [0, 0]; ready = away = got = false; peer = null; room = role ? null : { course: own(), cpu: O.cpu }; send({ t: "hi", v: VER, name: O.name, car: mineCar() }); if (!role) send({ t: "room", q: room }); G.sound.se("lap"); draw(true); },
      down(why) { const was = at; K = null; lost(); at = "top"; peer = null; ready = false; say(was === "room" ? "相手との通信が切れました" : "つながりませんでした。コードを作り直して、もう一度ためしてください。会社や学校、一部のスマホ回線では、つながらないことがあります", true); if (P.screen() === "net") draw(true); },
      msg: take, data: (b) => { if (P.net && !hold) P.net.take(b); else if (P.tail) P.tail.take(b); },
    });
  }
  function off(t) { if (K) { K.msg({ t: "bye" }); const k = K; K = null; setTimeout(() => k.close(), 150); } lost(); at = "top"; peer = null; ready = busy = false; say(t || ""); }
  function lost() { hold = false; if (P.net) P.net.left(); }
  addEventListener("pagehide", () => { if (K) { K.msg({ t: "bye" }); K.close(); } });
  function take(m) {
    if (m.t === "hi") { if (m.v !== VER) { const k = K; off(); k.msg({ t: "ver" }); say("ゲームの版がちがうので、対戦できません。2人とも、同じファイルを開いてください", true); return draw(true); } peer = { name: clean(m.name) || "あいて", car: car(m.car), ready: false, away: false }; }
    else if (m.t === "ver") { off(); say("ゲームの版がちがうので、対戦できません。2人とも、同じファイルを開いてください", true); return draw(true); }
    else if (m.t === "bye") { const k = K; K = null; if (k) k.close(); lost(); at = "top"; peer = null; say("相手が部屋を出ました", true); return draw(true); }
    else if (!peer) return;
    else if (m.t === "car") peer.car = car(m.car); else if (m.t === "room" && role && m.q) room = { course: course(m.q.course), cpu: CPU.includes(m.q.cpu) ? m.q.cpu : 4 }; else if (m.t === "ready") peer.ready = !!m.on; else if (m.t === "away") { peer.away = !!m.on; if (m.on) peer.ready = false; }
    else if (m.t === "go" && role && ready && m.q) { ready = false; const q = m.q; go({ course: course(q.course), cpu: CPU.includes(q.cpu) ? q.cpu : 4, seed: int(q.seed, 1, 2e9, 1), a: car(q.a), b: car(q.b) }); send({ t: "set" }); return; }
    else if (m.t === "set" && !role && hold) { hold = false; send({ t: "run" }); return; } else if (m.t === "run" && role) { hold = false; return; }
    else if (m.t === "need" && !role) { if (P.net) send({ t: "full", q: P.net.full() }); return; } else if (m.t === "full" && role) { if (P.net && !hold) try { P.net.fix(m.q); } catch (e) { P.net.left(); } return; }
    else if (m.t === "quit") { lost(); peer.away = false; return; } else if (m.t === "ping") return send({ t: "pong", n: m.n }); else if (m.t === "pong") { ping = Math.round(performance.now() - pingT); $("n_vs").textContent = `対（往復 ${ping} ミリ秒）`; return; }
    draw();
  }
  // ===== レース =====
  function go(q) {
    hold = true; const names = [role ? peer.name : "あなた", role ? "あなた" : peer.name], a = entry(q.a, names[0]), b = entry(q.b, names[1]); if (a.id === b.id && (a.color || "") === (b.color || "")) b.color = b.color === "#1f3d9a" ? "#c30f18" : "#1f3d9a";
    P.run({ type: "race", course: q.course, laps: 3, seed: q.seed, rivals: q.cpu ? G.makeRivals(q.cpu, 1, q.seed, a.id, (c) => c !== b.id) : [], me: a, p2: b, net: { role, send: (x) => { if (K) K.data(x); }, ask: () => send({ t: "need" }) } });
  }
  // ===== 画面 =====
  const pick = (id, l, v) => { $(id).innerHTML = l.map(([k, t]) => `<button data-v="${k}" class="${String(k) === String(v) ? "on" : ""}" ${id !== "n_own" && role ? "disabled" : ""}>${t}</button>`).join(""); };
  function who(e, name, c, tag, w) { e.textContent = ""; const b = document.createElement("b"), s = document.createElement("small"), n = Object.keys(c.parts).length; b.textContent = name; s.textContent = G.CAR_JP[c.id] + (n ? `　部品${n}つ` : ""); const t = document.createElement("small"); t.textContent = tag; t.className = /OK/.test(tag) ? "rd" : ""; const v = document.createElement("small"); v.textContent = `${w}勝`; e.append(b, s, t, v); }
  function draw(first) {
    if (P.screen() !== "net") return; const f = document.activeElement, fid = f && f.id, fv = f && f.dataset ? f.dataset.v : null, fp = f && f.parentNode ? f.parentNode.id : "";
    for (const k of ["top", "host", "guest", "room"]) $("n_" + k).hidden = at !== k; $("n_msg").textContent = msg; $("n_msg").className = bad ? "er" : ""; if (document.activeElement !== $("n_name")) $("n_name").value = O.name;
    $("n_invc").disabled = busy; $("n_con").disabled = busy; $("n_rep").disabled = busy; $("n_g2").hidden = !got;
    if (at === "room") {
      const mc = mineCar(), g = garage(); $("n_vs").textContent = ping ? `対（往復 ${ping} ミリ秒）` : "対"; who($("n_a"), O.name || "あなた", mc, role ? ready ? "準備OK" : "準備中" : "部屋の親", wins[0]); if (peer) who($("n_b"), peer.name, peer.car, peer.away ? "ほかの画面にいます" : role ? "部屋の親" : peer.ready ? "準備OK" : "準備中", wins[1]); else $("n_b").textContent = "…";
      const G0 = $("n_go"); G0.textContent = role ? ready ? "準備をやめる" : "準備OK！" : "レース開始"; G0.disabled = role ? !room || !peer : !(peer && peer.ready); $("n_bye").textContent = sure ? "本当に出る" : "部屋を出る"; const lock = role && ready;
      $("n_car").textContent = G.CAR_JP[mc.id]; $("n_cp").disabled = $("n_cn").disabled = !!O.own || lock; pick("n_own", [[0, "買ったまま"], [1, "ガレージの自分の車"]], O.own); for (const b of $("n_own").children) b.disabled = lock || b.dataset.v === "1" && !g;
      const q = role ? room : { course: own(), cpu: O.cpu }, d = q ? G.courseOf(q.course) : null, C = role && q ? { rev: /_r(~|$)/.test(q.course) ? 1 : 0, wx: d.wx || "", tm: d.tm || "" } : O; $("n_k").textContent = d ? d.name : "…"; $("n_kp").disabled = $("n_kn").disabled = !!role; pick("n_rev", [[0, "順走"], [1, "逆走"]], +C.rev); pick("n_wx", P.opt.wx, C.wx); pick("n_tm", P.opt.tm, C.tm); pick("n_cpu", [[0, "なし"], [2, "2台"], [4, "4台"]], q ? q.cpu : 4);
      $("n_tip").textContent = (role ? "コースとCPUの車は、部屋の親が選びます。" : peer && !peer.ready ? "相手が「準備OK！」を押すと、始められます。" : "") + "ストーリーで手に入る特別に強い部品は、対戦では外れます。";
    }
    const root = $("net"), again = !first && (fid && root.contains($(fid)) && $(fid) || fv != null && fp && [...$(fp).children].find(b => b.dataset.v === fv)); const t = again && !again.disabled ? again : first ? root.querySelector(`#n_${at} [data-first]:not([disabled])`) || root.querySelector(`#n_${at} button:not([disabled])`) : null; if (t && t !== document.activeElement) t.focus({ preventScroll: true });
  }
  const changed = () => { sure = false; keep(); send({ t: "car", car: mineCar() }); if (!role) { room = { course: own(), cpu: O.cpu }; send({ t: "room", q: room }); } draw(); };
  async function copy(id, b) { const e = $(id); try { await navigator.clipboard.writeText(e.value); } catch (x) { e.focus(); e.select(); try { document.execCommand("copy"); } catch (y) { /* 手で写してもらう */ } } b.textContent = "コピーしました"; setTimeout(() => { b.textContent = "コピーする"; }, 1800); }
  const trying = async (f) => { if (busy) return; busy = true; draw(); try { await f(); } catch (e) { const k = K; K = null; if (k) k.close(); at = "top"; say("このブラウザでは、接続の準備ができませんでした。Chrome か Edge の新しい版でためしてください", true); } busy = false; draw(); };
  const named = () => { O.name = clean($("n_name").value) || "プレイヤー"; keep(); };
  $("n_make").onclick = () => { named(); role = 0; at = "host"; say("招待コードを作っています…"); $("n_inv").value = $("n_ans").value = ""; link(); draw(true); trying(async () => { const k = K, c = await k.invite(); if (k !== K) return; $("n_inv").value = c; say(""); }).then(() => { if (at === "host") $("n_invc").focus(); }); };
  $("n_join").onclick = () => { named(); role = 1; at = "guest"; got = false; say(""); $("n_in").value = $("n_out").value = ""; draw(); $("n_in").focus(); };
  $("n_rep").onclick = () => trying(async () => { if (K) { const k = K; K = null; k.close(); } link(); const k = K, r = await k.join($("n_in").value); if (k !== K) return; if (!r || r.wrong) { k.close(); K = null; got = false; say(r ? "これは「返事のコード」です。相手の「招待コード」を貼ってください" : "コードを読み取れません。はじめから終わりまで、全部コピーされているか確かめてください", true); return; } $("n_out").value = r.code; got = true; say(""); }).then(() => { if (got) $("n_outc").focus(); });
  $("n_con").onclick = () => trying(async () => { const r = K && await K.accept($("n_ans").value); if (!r || r.wrong) { say(r ? "これは、あなたが作った側の「招待コード」です。相手から届いた「返事のコード」を貼ってください" : "コードを読み取れません。はじめから終わりまで、全部コピーされているか確かめてください", true); return; } say("つないでいます…"); });
  $("n_invc").onclick = () => copy("n_inv", $("n_invc")); $("n_outc").onclick = () => copy("n_out", $("n_outc")); for (const b of document.querySelectorAll(".n_x")) b.onclick = () => { off(); draw(true); };
  $("n_back").onclick = () => P.show("home"); $("n_bye").onclick = () => { if (!sure) { sure = true; return draw(); } sure = false; off("部屋を出ました"); draw(true); };
  $("n_cp").onclick = () => { O.car = (O.car + cars - 1) % cars; changed(); }; $("n_cn").onclick = () => { O.car = (O.car + 1) % cars; changed(); }; $("n_own").onclick = (e) => { const b = e.target.closest("button"); if (b && !b.disabled) { O.own = +b.dataset.v; changed(); } };
  const all = G.COURSES3D.concat(G.STRAIGHTS), base = () => Math.max(0, all.findIndex(c => c.id === O.course)), step = (d) => { O.course = all[(base() + d + all.length) % all.length].id; changed(); }; $("n_kp").onclick = () => step(-1); $("n_kn").onclick = () => step(1);
  for (const [id, k, num] of [["n_rev", "rev", 1], ["n_wx", "wx"], ["n_tm", "tm"], ["n_cpu", "cpu", 1]]) $(id).onclick = (e) => { const b = e.target.closest("button"); if (b && !b.disabled) { O[k] = num ? +b.dataset.v : b.dataset.v; changed(); } };
  $("n_go").onclick = () => { sure = false; if (role) { ready = !ready; send({ t: "ready", on: ready }); return draw(); } if (!peer || !peer.ready) return; peer.ready = false; const q = { course: own(), cpu: O.cpu, seed: 1 + Math.floor(Math.random() * 1e9), a: mineCar(), b: peer.car }; send({ t: "go", q }); go(q); };
  // 文字を打っているあいだは、ゲームの操作へ渡さない
  for (const e of $("net").querySelectorAll("input,textarea")) for (const n of ["keydown", "keyup"]) e.addEventListener(n, (ev) => { if (ev.key === "Escape") { if (n === "keydown") e.blur(); return ev.stopPropagation(); } if (n === "keydown" && ev.key === "Tab") return; ev.stopPropagation(); if (n === "keydown" && ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); const b = { n_name: "n_make", n_in: "n_rep", n_ans: "n_con" }[e.id]; if (b) $(b).focus(); } });
  setInterval(() => { if (K && at === "room" && P.screen() === "net") { pingT = performance.now(); send({ t: "ping", n: 1 }); } }, 2000);
  G.netRoom = {
    get holding() { return hold; }, version: VER, open() { sure = false; if (away) { away = false; send({ t: "away", on: false }); } draw(true); },
    // もどる操作：コードを作っているときは、最初の画面へ。部屋の中では、出るかを確かめる
    back() { if (at === "top") return false; if (at === "room") $("n_bye").focus(); $(at === "room" ? "n_bye" : "n_back"); if (at === "room") $("n_bye").click(); else { off(); draw(true); } return true; },
    ended(w, alone) { if (!alone) wins[w ? 0 : 1]++; away = true; send({ t: "away", on: true }); if (K) say(""); }, quitRace() { hold = false; away = true; send({ t: "quit" }); }, lost() { if (K) { const k = K; K = null; k.close(); } lost(); at = "top"; peer = null; say("相手との通信が切れました", true); },
  };
})(window.GAME);
