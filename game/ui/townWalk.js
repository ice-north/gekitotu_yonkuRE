// game/ui/townWalk.js - 町を歩いて出会うもの：住人に話しかける・落とし物・追いかけっこ・はじき出し（絵は view/townLife.js、勝負の計算は sim/ring.js）
(function (G) {
  const C = G.career, T = G.town, $ = (id) => document.getElementById(id), yen = (n) => n.toLocaleString("ja-JP") + " G", R0 = 2.1;
  // H＝ui/town.js の道具 { M, steer, talkNow, setTalk, draw, tell, pick, meet, now, away }
  G.makeTownWalk = function (H) {
    const { M } = H, esc = (k) => G.DRIVERS[k].jp; let aim = null, goal = "", street = "", eyeAt = null, mark = {}, prey = null, told = "", ring = null, ptr = null, tags = {}, wasRide = false, kit = "";
    const life = () => M.life, open = () => ring || H.talkNow();
    // 頭の上の印。順番に、大事なものから
    const signOf = (k, dares) => T.vows(k) ? ["vow", "♥"] : prey && prey.who === k ? ["wow", "！"] : dares.includes(k) ? ["dare", "勝負"] : T.wants(k) ? ["tk", "…"] : null;
    const tagEl = (id, html, cls, k) => { let e = tags[id]; if (!e) { e = tags[id] = document.createElement(k ? "button" : "i"); if (k) { e.dataset.t = "meet"; e.dataset.v = k; e.tabIndex = -1; } $("t_folk").append(e); } if (e.cls !== cls) e.className = e.cls = cls; if (e.html !== html) e.innerHTML = e.html = html; e.live = true; return e; };
    const put = (e, x, y, z, w, h, box) => { const l = life(); l.V.set(x, y, z).project(M.cam); const X = (l.V.x * 0.5 + 0.5) * w, Y = (0.5 - l.V.y * 0.5) * h, off = X < box[0] || X > box[2] || Y < box[1] + 14 || Y > box[3]; if (e.hidden !== off) e.hidden = off; if (!off) e.style.transform = `translate(${X}px,${Y}px) translate(-50%,-100%)`; return [X, Y]; };
    const U = {
      get ring() { return !!ring; }, get street() { return street; }, get aim() { return aim; }, get prey() { return prey; },
      // 時間が変わったり、返事をしたりしたとき：町に出ているものをそろえる
      sync(now) {
        const id = T.data.day * 3 + T.data.slot, nat = T.data.nat.in, dares = T.dares(now.at), Q = nat ? null : T.shine(), here = (p) => !!M.life && !!M.node(p); prey = T.chase(now.at); life().keep(nat ? [] : T.props().filter(q => here(q[1])));
        life().people(now.at, String(id)); life().drop(Q && here(Q.place) ? Q : null, String(id)); life().flee(prey, String(id)); mark = {}; for (const p in now.at) for (const k of now.at[p]) { const s = signOf(k, dares); if (s) mark[k] = s; } aim = null;
      },
      dares: () => T.dares(H.now().at),
      // 歩いている間、毎コマ：いちばん近い人か、残った物。k＝建物の前に立っているなら、その場所。人の方が近ければ、建物の案内は出さない
      look(k) {
        const a = M.at(), L = life(), d0 = k ? Math.hypot(M.node(k)[0] - a[0], M.node(k)[1] - a[1]) : 9; let b = null, bd = 9; for (const q of L.folk) { if (G.DRIVERS[q.k].away && !G.DRIVERS[q.k].nat) continue; const d = Math.hypot(q.x - a[0], q.z - a[1]); if (d < (aim && aim.k === q.k ? 1.65 : 1.35) && d < bd) { bd = d; b = { k: q.k, q }; } }
        if (!b) for (const q of L.props) { const d = Math.hypot(q.x - a[0], q.z - a[1]); if (q.g && d < 1.2 && d < bd) { bd = d; b = { prop: q }; } } if (b && k && (bd > d0 || !M.moving && !aim)) b = null; aim = b; if (aim && aim.k) L.hold(aim.k); return b && b.k ? "" : k;
      },
      // 決定：目の前の人に話しかける
      act() { if (ring) { ring.hit = true; return true; } if (open() || !aim || !aim.k || M.auto) return false; if (G.sound) G.sound.se("ok"); H.meet(aim.k); return true; },
      // 画面で押した所にいる人
      hit(x, y) { let b = "", bd = 34; for (const q of life().folk) { if (G.DRIVERS[q.k].away && !G.DRIVERS[q.k].nat) continue; const V = life().V.set(q.x, 0.9, q.z).project(M.cam), d = Math.hypot((V.x * 0.5 + 0.5) * innerWidth - x, (0.5 - V.y * 0.5) * innerHeight - y); if (d < bd) { bd = d; b = q.k; } } return b; },
      // その人のとなりまで歩いて、話しかける
      visit(k) { const q = life().hold(k, 8), a = M.at(); if (!q) return; const d = Math.hypot(q.x - a[0], q.z - a[1]); if (d < 1.4) { H.meet(k); return; } goal = k; M.walk([q.x + (a[0] - q.x) / d * 0.95, q.z + (a[1] - q.z) / d * 0.95]); }, stop() { goal = ""; },
      // 話している間：2人が画面のまん中に来るようにし、向かい合わせる
      face(k) { street = k; const q = life().hold(k, 99), a = M.at(); if (!q) { eyeAt = a; return; } q.go = null; eyeAt = [(q.x + a[0]) / 2, (q.z + a[1]) / 2 - 0.6]; if (!M.riding) { M.stand(a, Math.atan2(q.x - a[0], q.z - a[1])); M.freeze(true); } },
      // ===== はじき出し =====
      begin(k, vow) {
        const L = life(), q = L.who(k), a = M.at(), c = L.field(q ? [(q.x + a[0]) / 2, (q.z + a[1]) / 2] : a, R0 + 0.35), me = C.car(), X = G.DRIVERS[k], B = G.RIVALS[k], id = B ? B.car : X.car.find(i => i !== me.id) || X.car[0], w = (s) => (s.weight || 1.1) / 1.1, side = (s) => { for (const u of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4]) { const x = c[0] + s * Math.cos(u) * (R0 + 1), z = c[1] + Math.sin(u) * (R0 + 1); if (M.linked(x, z)) return [x, z]; } return [c[0] + s * (R0 + 0.8), c[1]]; };
        wasRide = M.riding; if (wasRide) M.ride(false); const p = side(-1), e = side(1), yaw = (p) => Math.atan2(c[0] - p[0], c[1] - p[1]); M.bare(true); M.stand(p, yaw(p)); M.freeze(true); L.ringOn(c, R0, { id: me.id, color: me.color, parts: C.looks(me) }, { id, color: B ? B.color : null }); L.stand(k, e, yaw(e)); eyeAt = [c[0], c[1] - 0.3];
        ring = { k, a, q0: q && [q.x, q.z], vow: !!vow, S: G.makeRing({ r: R0, wa: w(C.spec()), wb: w(G.specOf(id)), skill: T.ringSkill(k) }), c, wait: 1.1, out: 0, hit: false }; ptr = null; $("town").classList.add("ringing"); $("t_ring").hidden = false; $("t_ring").innerHTML = `<div class="vs"><b>あなた</b><i><s id="rg_t"></s></i><b>${esc(k)}</b></div><p id="rg_m">よーい…</p><small><span class="k">矢印キー：走る　Enter・スペース：体当たり</span><span class="p">スティック：走る　A：体当たり</span><span class="m">押さえた方へ走る　トンと押すと体当たり</span></small>`; $("t_map").focus({ preventScroll: true }); if (G.sound) G.sound.se("ok");
      },
      play(dt) {
        const r = ring, S = r.S, L = life(); if (r.wait > 0) { if ((r.wait -= dt) <= 0) { $("rg_m").textContent = "はじめ！"; r.msg = 0.7; } r.hit = false; L.ringSet(S, 0); return; }
        if (r.msg > 0 && (r.msg -= dt) <= 0) $("rg_m").textContent = ""; let [x, z] = H.steer(), hit = r.hit; r.hit = false; if (ptr && !ptr.up) { ptr.t += dt; if (ptr.t > 0.14) { const g = M.ground(ptr.x / innerWidth, ptr.y / innerHeight); x = g[0] - r.c[0] - S.a.x; z = g[1] - r.c[1] - S.a.z; const n = Math.hypot(x, z) || 1, k = Math.min(1, n / 0.5) / n; x *= k; z *= k; } } else if (ptr) { const g = M.ground(ptr.x / innerWidth, ptr.y / innerHeight); x = g[0] - r.c[0] - S.a.x; z = g[1] - r.c[1] - S.a.z; const n = Math.hypot(x, z) || 1; x /= n; z /= n; hit = true; ptr = null; }
        if (!S.win) { let t = Math.min(dt, 0.1); while (t > 0 && !S.win) { S.step(x, z, hit, Math.min(t, 1 / 60)); hit = false; t -= 1 / 60; if (S.hit > 2.2 && G.sound) G.sound.se("strike", Math.min(1, S.hit / 7)); } $("rg_t").style.width = Math.max(0, 1 - S.t / G.makeRing.TIME) * 100 + "%"; if (S.win) { $("rg_m").textContent = S.win === "a" ? "場外！ あなたの勝ち！" : "場外！ 負け…"; r.msg = 0; if (G.sound) G.sound.se(S.win === "a" ? "cash" : "land"); } }
        else if ((r.out += dt) > 1.25) { U.finish(); return; } L.ringSet(S, r.out);
      },
      finish() {
        const { k, vow, S } = ring, win = S.win === "a", gen = G.DRIVERS[k].gen, W = G.TOWN_DARE[gen] || G.TOWN_DARE.adult; U.close(); let q; if (vow) q = Object.assign({ who: k, i: 0, gift: null }, T.vowEnd(k, win)); else { const e = T.dareEnd(k, win); q = { who: k, i: 0, gift: null, lines: [[k, W[win ? 1 : 2], win ? "" : "win"]], up: e.up, money: e.money }; } if (q.money) q.nice = `${yen(q.money)} をもらった`; H.setTalk(q); U.face(k); H.draw(true);
      },
      close() { if (!ring) return; const { k, a, q0 } = ring; ring = null; life().ringOff(); if (q0) life().stand(k, q0, 0); life().hold(k, 0.5); M.stand(a, 0);      // 勝負の前にいた所へもどる
        M.bare(false); M.freeze(false); $("town").classList.remove("ringing"); $("t_ring").hidden = true; eyeAt = null; street = ""; if (wasRide) M.ride(true); wasRide = false; },
      reset() { U.close(); aim = null; goal = street = ""; eyeAt = null; ptr = null; },
      // 町を出るとき（レース・ガレージ）
      leave() { U.close(); street = goal = ""; eyeAt = null; M.eye(null); M.freeze(false); },
      update(dt, w, h, box, busy) {
        const L = life(); if (ring) { M.eye(eyeAt); U.play(dt); if (ring) M.near(H.calm ? 0.7 : 0.95, false); } else if (street && !H.talkNow()) { L.hold(street, 0.5); street = ""; eyeAt = null; M.freeze(false); } if (!ring) M.eye(eyeAt);
        const a = M.at(); if (!busy && !ring) {
          if (goal && !M.auto) { const k = goal, q = L.who(k); goal = ""; if (q && Math.hypot(q.x - a[0], q.z - a[1]) < 1.9) H.meet(k); }
          if (L.star && Math.hypot(L.star.x - a[0], L.star.z - a[1]) < 0.85) { M.push(0, 0); if (G.sound) G.sound.se("pick3"); H.pick(); return; }
          if (L.run && prey) { const q = L.run, d = Math.hypot(q.x - a[0], q.z - a[1]), id = T.data.day * 3 + T.data.slot + prey.who; if (d < 6.5 && told !== id) { told = id; H.tell(`${prey.jp}を、つかまえろ！<small>${esc(prey.who)}「${prey.ask}」</small>`); } if (d < 0.95) { q.got = true; const Q = prey, e = T.chaseEnd(Q); if (G.sound) G.sound.se("cash"); H.setTalk({ who: Q.who, i: 0, gift: null, lines: Q.got, up: e.up, ttl: `${Q.jp}をつかまえた！`, nice: `お礼に ${yen(e.money)} をもらった` }); U.face(Q.who); eyeAt = a; H.draw(true); return; } }
        }
        for (const k in tags) tags[k].live = false; if (!ring && !busy) {
          for (const q of L.folk) { const near = aim && aim.k === q.k, s = mark[q.k]; if (!near && !s) continue; const e = near ? tagEl("a" + q.k, `${s ? `<em class="${s[0]}">${s[1]}</em>` : ""}<b>${esc(q.k)}</b><kbd class="k">Enter</kbd><kbd class="p">A</kbd><u>話す</u>`, "nm", q.k) : tagEl("m" + q.k, s[1], "mk " + s[0]); put(e, q.x, near ? 2.35 : 2.15, q.z, w, h, box); }
          if (aim && aim.prop && aim.prop.jp) put(tagEl("prop", `<b>${aim.prop.jp}</b><small>${esc(aim.prop.k)}の話で、できた</small>`, "pr"), aim.prop.x, 1.9, aim.prop.z, w, h, box); if (L.run && !L.run.got) put(tagEl("run", "！", "mk wow big"), L.run.x, 1.35, L.run.z, w, h, box);
        } for (const k in tags) if (!tags[k].live) { tags[k].remove(); delete tags[k]; }
      },
    };
    // はじき出しの、マウスと指
    $("town").addEventListener("pointerdown", (e) => { if (ring && !e.button) ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: 0 }; }); addEventListener("pointermove", (e) => { if (ptr && e.pointerId === ptr.id) { ptr.x = e.clientX; ptr.y = e.clientY; } }); addEventListener("pointerup", (e) => { if (ptr && e.pointerId === ptr.id) { if (ring && ptr.t < 0.22) ptr.up = true; else ptr = null; } }); addEventListener("pointercancel", () => { ptr = null; });
    return U;
  };
})(window.GAME);
