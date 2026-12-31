// game/ui/netRoom.js - 「オンライン対戦」の画面：部屋コード（net/meet.js）か、長いコードの送り合いでつなぐ → 親がレースを決める → 2人とも対戦用ガレージで組む → 2人とも確定でスタート
//   対戦用ガレージ（career の mode("net")）には、全マシンと、ストーリーの宝物をのぞく全部品がある
//   相手から届いた物は信用しない：名前は記号を取り、車・部品・コースは、あるものだけを通す。強すぎる部品（ストーリーの宝物）は G.fairSet で外れる
(function (G) {
  const $ = (id) => document.getElementById(id), P = G.play, cfg = P.cfg, O = Object.assign({ name: "", course: "garden1", rev: 0, wx: "", tm: "", fill: 6, lv: 1, rnd: 0 }, cfg.online), keep = () => { cfg.online = O; P.save(); }, cars = G.CARS.length, HUB = ["hub", "settings", "binds"], CPU = [0, 2, 4, 6];
  let M = null, wst = "", K = null, role = 0, at = "top", busy = false, hold = false, peer = null, room = null, step = 0, turn = 0, mineOK = null, last = null, wins = [0, 0], msg = "", bad = false, sure = false, away = false, got = false, ping = 0, pingT = 0;
  const clean = (s) => String(s == null ? "" : s).replace(/[<>&"'`\\\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, "").trim().slice(0, 10), has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k), int = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d;
  // step＝0 親がレースを選ぶ 1 それぞれ組む turn＝何回めの決定か（前の決定への返事を、取りちがえない） mineOK＝自分が確定した車 last＝前のレースの2人の車
  // ゲームの版：走りの計算とデータのファイルから作った番号（tools/stamp.cjs）。ここで関数の文字から計算してはいけない。
  //   Windows の git が改行を変えたり、ブラウザがちがったりするだけで、同じ版なのに番号が変わってしまう
  const VER = "3-" + G.SIM_ID, short = (v) => clean(v).replace(/^\d-/, "") || "前の版", differ = (v) => { say(`ゲームの版がちがうので、対戦できません（あなた ${short(VER)}／相手 ${short(v)}）。2人とも、同じファイルを開いてください`, true); draw(true); };
  // ===== 車：自分の分を作る・届いた分を確かめる =====
  function car(q) {
    q = q && typeof q === "object" ? q : {}; const id = int(q.id, 0, cars - 1, 0), S = G.newSetup(), src = q.parts && typeof q.parts === "object" ? q.parts : {}; for (const s of G.SLOTS) if (typeof src[s.id] === "string" && has(src, s.id)) S.parts[s.id] = src[s.id];
    for (const t of G.TUNES) S.tune[t.id] = int(q.tune && q.tune[t.id], -2, 2, 0); const f = G.fairSet(S), hue = typeof q.color === "string" && /^#[0-9a-f]{6}$/i.test(q.color) ? q.color : ""; return { id, parts: f.parts, tune: S.tune, color: hue, deco: has(G.DECO, q.deco) && !G.DECO[q.deco].seal ? q.deco : "", seal: has(G.DECO, q.seal) && G.DECO[q.seal].seal ? q.seal : "" };
  }
  const mineCar = () => { G.career.mode("net"); const c = G.career.car(); return car({ id: c.id, parts: c.parts, tune: c.tune, color: c.color, deco: c.deco, seal: c.seal }); };
  const entry = (c, name) => { const l = Object.assign({}, c.parts); if (c.deco) l.deco = c.deco; if (c.seal) l.seal = c.seal; return { id: c.id, spec: G.specOf(c.id, { parts: c.parts, tune: c.tune }), color: c.color || null, name, parts: l }; };
  const course = (id) => { const d = G.courseOf(typeof id === "string" ? id : ""); return d.full || d.id; }, own = () => { const d = G.withSky(G.courseOf(O.course, +O.rev === 1), O.wx, O.tm); return d.full || d.id; };
  // 毎回ランダム：1 コース 2 天気 4 時間 の足し算。「このレースに決める」を押すたびに、親が引く。コースは、前と同じ物を続けて出さない
  const any = (l) => l[Math.floor(Math.random() * l.length)]; let drew = "";
  const race0 = (draw) => { const q = { course: own(), cpu: O.fill, lv: O.lv, rnd: O.rnd & 7 }; if (!draw || !q.rnd) return q; const l = G.COURSES3D.concat(G.STRAIGHTS).map(c => c.id), id = q.rnd & 1 ? any(l.filter(c => c !== drew)) : O.course, d = G.withSky(G.courseOf(id, +O.rev === 1), q.rnd & 2 ? any(["", "rain", "fog"]) : O.wx, q.rnd & 4 ? any(["day", "dusk", "night"]) : O.tm); drew = id; q.course = d.full || d.id; return q; };
  const say = (t, b) => { msg = t || ""; bad = !!b; }, send = (o) => { if (K) K.msg(o); };
  // ===== つなぐ =====
  function link() {
    K = G.netLink({
      open() { unmeet(); say("つながりました"); at = "room"; wins = [0, 0]; away = got = peer = last = mineOK = null; step = turn = 0; room = role ? null : race0(); send({ t: "hi", v: VER, name: O.name }); tellRoom(); G.sound.se("lap"); draw(true); },
      down(why) {
        if (!K) return; const was = at; K = null; if (was === "wait") { if (M) M.again(); wst = "つながりませんでした。このまま待つので、相手に、もう一度入れてもらってください"; return draw(); }
        if (was === "enter") { unmeet(); wst = "相手は見つかりましたが、つながりませんでした。もう一度ためすか、「やめる」を押して「長いコード」を使ってください。会社や学校、一部のスマホ回線では、つながらないことがあります"; draw(); return $("n_eg").focus(); }
        lost(); at = "top"; peer = null; say(was === "room" ? "相手との通信が切れました" : "つながりませんでした。コードを作り直して、もう一度ためしてください。会社や学校、一部のスマホ回線では、つながらないことがあります", true); home();
      },
      msg: take, data: (b) => { if (P.net && !hold) P.net.take(b); else if (P.tail) P.tail.take(b); },
    });
  }
  function unmeet() { if (M) { const m = M; M = null; setTimeout(() => m.close(), 400); } }
  function off(t) { unmeet(); if (K) { K.msg({ t: "bye" }); const k = K; K = null; setTimeout(() => k.close(), 150); } lost(); at = "top"; peer = null; busy = false; say(t || ""); }
  function lost() { hold = false; mineOK = null; step = 0; if (P.net) P.net.left(); }
  // 組んでいる途中でも、部屋（つながりが切れたあとは、最初の画面）へもどす。レース中は、そのまま
  function home() { const h = G.hub.net && HUB.includes(P.screen()); G.hub.net = null; if (h) P.show("net"); else draw(true); }
  const tellRoom = () => { if (!role) send({ t: "room", q: Object.assign({ step, n: turn }, room) }); };
  // ===== 組む =====
  const SET = { get course() { return room.course; }, get ready() { return !!mineOK; }, bar, set(on) { if (step !== 1 || !peer) return; mineOK = on ? mineCar() : null; send({ t: "ready", on, n: turn, car: mineOK }); meet(); } };
  const stat = () => peer.away ? "ほかの画面にいます" : peer.ok ? "確定！" : "組んでいます";
  function bar() { if (!room || !peer) return; const d = G.courseOf(room.course); $("nbar").innerHTML = `<p>${room.rnd ? "ランダムで決定：" : ""}${d.name}${room.cpu ? `　${room.cpu + 2}台で勝負（CPU ${room.cpu}台・${G.NET_LV[room.lv]}）` : "　2人だけ"}</p><span class="${mineOK ? "ok" : ""}"><b>あなた</b><i>：${mineOK ? "確定！" : "組んでいます"}</i></span><span class="${peer.ok ? "ok" : ""}"><b>${peer.name}</b><i>：${stat()}</i></span>`; }
  const build = () => { G.hub.online(SET); };
  // 親がレースを決めた（1）、選び直す（0）
  function turnTo(s, n) { step = s; turn = n; mineOK = null; if (peer) peer.ok = null; if (s) { if (P.screen() === "net") build(); } else home(); }
  // 2人とも確定したら、親が合図を出す。1コマ待つのは、確定のボタンの処理を終えてから始めるため
  function meet() { if (role || step !== 1 || !peer || !peer.ok || !mineOK) return; const n = turn; setTimeout(() => { if (step !== 1 || turn !== n || !K || !peer || !peer.ok || !mineOK) return; const q = { n, course: room.course, cpu: room.cpu, lv: room.lv, seed: 1 + Math.floor(Math.random() * 1e9), a: mineOK, b: peer.ok }; send({ t: "go", q }); go(q); }, 0); }
  addEventListener("pagehide", () => { if (M) M.close(); if (K) { K.msg({ t: "bye" }); K.close(); } });
  function take(m) {
    if (!K) return;      // もう切ったあとに届いた知らせで、案内を上書きしない
    if (m.t === "hi") { if (m.v !== VER) { const k = K; k.msg({ t: "ver", v: VER }); off(); return differ(m.v); } peer = { name: clean(m.name) || "あいて", ok: null, away: false }; }
    else if (m.t === "ver") { off(); return differ(m.v); }
    else if (m.t === "bye") { const k = K; K = null; if (k) k.close(); lost(); at = "top"; peer = null; say("相手が部屋を出ました", true); return home(); }
    else if (!peer) return;
    else if (m.t === "room" && role && m.q) { const s = m.q.step === 1 ? 1 : 0, n = int(m.q.n, 0, 1e9, 0); room = { course: course(m.q.course), cpu: CPU.includes(m.q.cpu) ? m.q.cpu : 6, lv: int(m.q.lv, 0, 2, 1), rnd: int(m.q.rnd, 0, 7, 0) }; if (s !== step || n !== turn) turnTo(s, n); }
    else if (m.t === "ready") { if (step !== 1 || m.n !== turn) return; peer.ok = m.on && m.car ? car(m.car) : null; meet(); } else if (m.t === "away") { peer.away = !!m.on; if (m.on) peer.ok = null; }
    // 始まりの合図。取り消しと行きちがいになっても、親が送ってきた「確定した車」で走る
    else if (m.t === "go" && role && m.q && step === 1 && m.q.n === turn) { const q = m.q; go({ course: course(q.course), cpu: CPU.includes(q.cpu) ? q.cpu : 6, lv: int(q.lv, 0, 2, 1), seed: int(q.seed, 1, 2e9, 1), a: car(q.a), b: car(q.b) }); send({ t: "set" }); return; }
    else if (m.t === "set" && !role && hold) { hold = false; send({ t: "run" }); return; } else if (m.t === "run" && role) { hold = false; return; }
    else if (m.t === "need" && !role) { if (P.net) send({ t: "full", q: P.net.full() }); return; } else if (m.t === "full" && role) { if (P.net && !hold) try { P.net.fix(m.q); } catch (e) { P.net.left(); } return; }
    else if (m.t === "quit") { lost(); peer.away = false; return; } else if (m.t === "ping") return send({ t: "pong", n: m.n }); else if (m.t === "pong") { ping = Math.round(performance.now() - pingT); $("n_vs").textContent = `対（往復 ${ping} ミリ秒）`; return; }
    if (G.hub.net && P.screen() === "hub") bar(); draw();
  }
  // ===== レース =====
  function go(q) {
    hold = true; G.hub.net = null; step = 0; mineOK = null; peer.ok = null; last = role ? [q.b, q.a] : [q.a, q.b]; const names = [role ? peer.name : "あなた", role ? "あなた" : peer.name], a = entry(q.a, names[0]), b = entry(q.b, names[1]); if (a.id === b.id && (a.color || "") === (b.color || "")) b.color = b.color === "#1f3d9a" ? "#c30f18" : "#1f3d9a";
    P.run({ type: "race", course: q.course, laps: 3, seed: q.seed, rivals: G.netRivals(new G.Track3(G.courseOf(q.course)), q.cpu, q.lv, q.seed, a.id, b.id), me: a, p2: b, net: { role, send: (x) => { if (K) K.data(x); }, ask: () => send({ t: "need" }) } });
  }
  // ===== 画面 =====
  const pick = (id, l, v) => { $(id).innerHTML = l.map(([k, t]) => `<button data-v="${k}" class="${String(k) === String(v) ? "on" : ""}" ${role || step ? "disabled" : ""}>${t}</button>`).join(""); };
  // 名前・いまの様子・勝ち数と、前のレースで使った車（部品の名前まで）
  function who(e, name, tag, w, c) {
    e.textContent = ""; const add = (n, t, k) => { const x = document.createElement(n); x.textContent = t; if (k) x.className = k; e.append(x); }; add("b", name); add("small", tag, /確定/.test(tag) ? "rd" : ""); add("small", `${w}勝`);
    if (c) { const l = G.SLOTS.map(q => c.parts[q.id]).filter(Boolean).map(i => G.part(i).jp); add("small", `前のレース：${G.CAR_JP[c.id]}`); add("small", l.length ? l.join("・") : "部品なし"); }
  }
  function draw(first) {
    if (P.screen() !== "net") return; const f = document.activeElement, fid = f && f.id, fv = f && f.dataset ? f.dataset.v : null, fp = f && f.parentNode ? f.parentNode.id : "";
    $("n_ver").textContent = "版の番号：" + short(VER) + "　2人が同じ番号なら、対戦できます。";
    for (const k of ["top", "wait", "enter", "host", "guest", "room"]) $("n_" + k).hidden = at !== k; $("n_msg").textContent = msg; $("n_msg").className = bad ? "er" : ""; if (document.activeElement !== $("n_name")) $("n_name").value = O.name;
    $("n_wst").textContent = $("n_est").textContent = wst; $("n_eg").disabled = !!M; $("n_ec").readOnly = !!M; $("n_invc").disabled = busy; $("n_con").disabled = busy; $("n_rep").disabled = busy; $("n_g2").hidden = !got;
    if (at === "room") {
      const me = role ? step ? "" : "待っています" : step ? "" : "レースを選んでいます"; $("n_vs").textContent = ping ? `対（往復 ${ping} ミリ秒）` : "対"; who($("n_a"), O.name || "あなた", mineOK ? "確定！" : me || "組んでいます", wins[0], last && last[0]); if (peer) who($("n_b"), peer.name, peer.away ? "ほかの画面にいます" : step ? stat() : role ? "レースを選んでいます" : "待っています", wins[1], last && last[1]); else $("n_b").textContent = "…";
      const G0 = $("n_go"); G0.textContent = step ? "セッティングへ" : role ? "親がレースを選んでいます" : "このレースに決める"; G0.disabled = !peer || !room || !step && !!role; $("n_re").hidden = !!role || !step; $("n_bye").textContent = sure ? "本当に出る" : "部屋を出る"; [0, 1].forEach(i => { $("n_s" + i).className = step === i ? "on" : ""; });
      const q = room, d = q ? G.courseOf(q.course) : null, C = (role || step) && q ? { rev: /_r(~|$)/.test(q.course) ? 1 : 0, wx: d.wx || "", tm: d.tm || "" } : O; R = q && !step ? q.rnd : 0, blind = (id) => { for (const b of $(id).children) { b.className = ""; b.disabled = true; } }; $("n_k").textContent = R & 1 ? "ランダム" : d ? R & 6 ? G.courseOf(q.course.split("~")[0]).name : d.name : "…"; $("n_kp").disabled = $("n_kn").disabled = !!role || !!step || !!(R & 1);
      $("n_rnd").innerHTML = [[7, "全部"], [1, "コース"], [2, "天気"], [4, "時間"]].map(([k, t]) => { const on = q && (q.rnd & k) === k; return `<button data-v="${k}" class="${on ? "on" : ""}" aria-pressed="${!!on}" ${role || step ? "disabled" : ""}>${t}</button>`; }).join(""); pick("n_rev", [[0, "順走"], [1, "逆走"]], +C.rev); pick("n_wx", P.opt.wx, C.wx); pick("n_tm", P.opt.tm, C.tm); if (R & 2) blind("n_wx"); if (R & 4) blind("n_tm"); pick("n_cpu", CPU.slice().reverse().map(n => [n, n ? n + 2 + "台" : "2人だけ"]), q ? q.cpu : 6); pick("n_lv", G.NET_LV.map((t, i) => [i, t]), q ? q.lv : 1); if (q && !q.cpu) for (const b of $("n_lv").children) b.disabled = true;
      $("n_tip").textContent = step ? "2人とも確定すると、すぐに始まります。" : (role ? "コースと台数は、部屋の親が決めます。決まると、セッティングの画面に移ります。" : (O.rnd ? "決めると、ランダムの物を引いて、" : "決めると、") + "2人ともセッティングの画面に移ります。") + "全" + G.CARS.length + "台と、お店の全部品を使えます。ストーリーの宝物は使えません。";
    }
    const root = $("net"), again = !first && (fid && root.contains($(fid)) && $(fid) || fv != null && fp && [...$(fp).children].find(b => b.dataset.v === fv)); const t = again && !again.disabled ? again : first ? root.querySelector(`#n_${at} [data-first]:not([disabled])`) || root.querySelector(`#n_${at} button:not([disabled])`) : null; if (t && t !== document.activeElement) t.focus({ preventScroll: true });
  }
  const changed = () => { sure = false; keep(); if (!role && !step) { room = race0(); tellRoom(); } draw(); };
  async function copy(id, b) { const e = $(id); try { await navigator.clipboard.writeText(e.value); } catch (x) { e.focus(); e.select(); try { document.execCommand("copy"); } catch (y) { /* 手で写してもらう */ } } b.textContent = "コピーしました"; setTimeout(() => { b.textContent = "コピーする"; }, 1800); }
  const trying = async (f) => { if (busy) return; busy = true; draw(); try { await f(); } catch (e) { const k = K; K = null; if (k) k.close(); at = "top"; say("このブラウザでは、接続の準備ができませんでした。Chrome か Edge の新しい版でためしてください", true); } busy = false; draw(); };
  const named = () => { O.name = clean($("n_name").value) || "プレイヤー"; keep(); };
  // ===== 部屋コード =====
  const SAY = [{ relay: "相手を待っています…", norelay: "中継所につながりません。ためし続けますが、だめなときは「やめる」を押して「長いコード」を使ってください", link: "相手が来ました。つないでいます…" }, { relay: "部屋をさがしています…", norelay: "中継所につながりません。ためし続けますが、だめなときは「やめる」を押して「長いコード」を使ってください", nobody: "部屋が見つかりません。コードと、相手が部屋を開いて待っているかを確かめてください。このまま、さがし続けます", busy: "この部屋は、ほかの人とつないでいるところです。少し待ちます…", link: "部屋が見つかりました。つないでいます…" }];
  const fresh = () => { if (K) { const k = K; K = null; k.close(); } link(); return K; };
  function meetUp(code) { const m = M = G.netMeet(code, !role, { invite: async () => { const k = fresh(), c = await k.invite(); return k === K ? c : ""; }, join: async (c) => { const k = fresh(), r = await k.join(c); return k === K && r && r.code || ""; }, accept: async (c) => { const r = K && await K.accept(c); return !!(r && r.ok); }, state(s) { if (M !== m) return; wst = SAY[role][s] || ""; draw(); } }); m.ready.catch(() => { if (M !== m) return; off("このブラウザでは、部屋コードを使えません。下の「長いコード」でつないでください"); bad = true; draw(true); }); }
  const can = () => { if (G.canMeet()) return true; say("このブラウザでは、部屋コードを使えません。下の「長いコード」でつないでください", true); draw(); return false; }; let rc = "";
  $("n_make").onclick = () => { named(); if (!can()) return; role = 0; at = "wait"; say(""); wst = "中継所につないでいます…"; rc = G.roomCode.make(); $("n_code").textContent = G.roomCode.show(rc); meetUp(rc); draw(true); };
  $("n_join").onclick = () => { named(); if (!can()) return; role = 1; at = "enter"; say(""); wst = ""; $("n_ec").value = ""; draw(); $("n_ec").focus(); };
  $("n_eg").onclick = () => { if (M) return; const c = G.roomCode.read($("n_ec").value); if (!c) { wst = "部屋コードは、英語の文字と数字の8文字です（I・O・0・1は使いません）"; draw(); return $("n_ec").focus(); } $("n_ec").value = G.roomCode.show(c); wst = "中継所につないでいます…"; meetUp(c); draw(); };
  $("n_codec").onclick = async () => { const b = $("n_codec"), t = G.roomCode.show(rc); try { await navigator.clipboard.writeText(t); } catch (x) { const r = document.createRange(); r.selectNodeContents($("n_code")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { document.execCommand("copy"); } catch (y) { /* 手で写してもらう */ } } b.textContent = "コピーしました"; setTimeout(() => { b.textContent = "コピーする"; }, 1800); };
  // ===== 長いコード（中継を使わない） =====
  $("n_mk2").onclick = () => { named(); role = 0; at = "host"; say("招待コードを作っています…"); $("n_inv").value = $("n_ans").value = ""; link(); draw(true); trying(async () => { const k = K, c = await k.invite(); if (k !== K) return; $("n_inv").value = c; say(""); }).then(() => { if (at === "host") $("n_invc").focus(); }); };
  $("n_jn2").onclick = () => { named(); role = 1; at = "guest"; got = false; say(""); $("n_in").value = $("n_out").value = ""; draw(); $("n_in").focus(); };
  $("n_rep").onclick = () => trying(async () => { if (K) { const k = K; K = null; k.close(); } link(); const k = K, r = await k.join($("n_in").value); if (k !== K) return; if (!r || r.wrong) { k.close(); K = null; got = false; say(r ? "これは「返事のコード」です。相手の「招待コード」を貼ってください" : "コードを読み取れません。はじめから終わりまで、全部コピーされているか確かめてください", true); return; } $("n_out").value = r.code; got = true; say(""); }).then(() => { if (got) $("n_outc").focus(); });
  $("n_con").onclick = () => trying(async () => { const r = K && await K.accept($("n_ans").value); if (!r || r.wrong) { say(r ? "これは、あなたが作った側の「招待コード」です。相手から届いた「返事のコード」を貼ってください" : "コードを読み取れません。はじめから終わりまで、全部コピーされているか確かめてください", true); return; } say("つないでいます…"); });
  $("n_invc").onclick = () => copy("n_inv", $("n_invc")); $("n_outc").onclick = () => copy("n_out", $("n_outc")); for (const b of document.querySelectorAll(".n_x")) b.onclick = () => { off(); draw(true); };
  $("n_back").onclick = () => P.show("home"); $("n_bye").onclick = () => { if (!sure) { sure = true; return draw(); } sure = false; off("部屋を出ました"); draw(true); };
  $("n_re").onclick = () => { if (role || !step) return; sure = false; turnTo(0, turn + 1); tellRoom(); };
  const all = G.COURSES3D.concat(G.STRAIGHTS), base = () => Math.max(0, all.findIndex(c => c.id === O.course)), turnC = (d) => { O.course = all[(base() + d + all.length) % all.length].id; changed(); }; $("n_kp").onclick = () => turnC(-1); $("n_kn").onclick = () => turnC(1);
  for (const [id, k, num] of [["n_rev", "rev", 1], ["n_wx", "wx"], ["n_tm", "tm"], ["n_cpu", "fill", 1], ["n_lv", "lv", 1]]) $(id).onclick = (e) => { const b = e.target.closest("button"); if (b && !b.disabled) { O[k] = num ? +b.dataset.v : b.dataset.v; changed(); } };
  $("n_rnd").onclick = (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; const k = +b.dataset.v; O.rnd = (O.rnd & k) === k ? O.rnd & ~k : O.rnd | k; changed(); };
  $("n_go").onclick = () => { sure = false; if (!peer || !room) return; if (step) return build(); if (role) return; room = race0(true); step = 1; turn++; tellRoom(); turnTo(1, turn); };
  // 文字を打っているあいだは、ゲームの操作へ渡さない
  for (const e of $("net").querySelectorAll("input,textarea")) for (const n of ["keydown", "keyup"]) e.addEventListener(n, (ev) => { if (ev.key === "Escape") { if (n === "keydown") e.blur(); return ev.stopPropagation(); } if (n === "keydown" && ev.key === "Tab") return; ev.stopPropagation(); if (n === "keydown" && ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); const b = { n_name: "n_make", n_ec: "n_eg", n_in: "n_rep", n_ans: "n_con" }[e.id]; if (b) $(b).focus(); } });
  setInterval(() => { if (K && at === "room" && P.screen() === "net") { pingT = performance.now(); send({ t: "ping", n: 1 }); } }, 2000);
  G.netRoom = {
    get holding() { return hold; }, version: VER, open() { sure = false; if (away) { away = false; send({ t: "away", on: false }); if (at === "room" && step) return build(); } draw(true); },
    // もどる操作：コードを作っているときは、最初の画面へ。部屋の中では、出るかを確かめる
    back() { if (at === "top") return false; if (at === "room") $("n_bye").focus(); $(at === "room" ? "n_bye" : "n_back"); if (at === "room") $("n_bye").click(); else { off(); draw(true); } return true; },
    ended(w, alone) { if (!alone) wins[w ? 0 : 1]++; away = true; send({ t: "away", on: true }); if (K) say(""); }, quitRace() { hold = false; away = true; send({ t: "quit" }); }, lost() { if (K) { const k = K; K = null; k.close(); } lost(); at = "top"; peer = null; say("相手との通信が切れました", true); home(); },
  };
})(window.GAME);
