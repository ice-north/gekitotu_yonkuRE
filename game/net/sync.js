// game/net/sync.js - オンライン対戦の、レースのそろえ方。画面にも通信の種類にも依存しない（tools/test/net.cjs で、遅い回線を再現して試す）
//   2台のPCで同じレースを計算し、操作だけを送り合う。親の計算が正。
//   親  … 自分の操作と、届いている相手の操作で1コマ進める。使った操作を、そのまま相手へ送る
//   相手 … 届いた分までを「確かなレース」として進め、そこから自分の操作で「いま」までを予想して見せる。だから自分の車は遅れない
(function (G) {
  // ===== レースの状態を写す =====
  const FIX = new Set(["spec", "parts", "ev", "name", "drv", "color", "model", "human", "id", "team"]), RFIX = new Set(["tr", "laps", "dmg", "last", "rnd", "ev", "cars", "order", "props", "crates", "traps", "shots", "clashes"]);
  function pack(R) {
    const F = R.tr.features, enc = (v) => {
      if (v === null || typeof v !== "object") return v; if (v.spec && v.loc) return { $c: v.id }; const k = R.clashes.indexOf(v); if (k >= 0) return { $k: k }; const f = F.indexOf(v); if (f >= 0) return { $f: f };
      if (Array.isArray(v)) return v.map(enc); const o = {}; for (const k in v) if (typeof v[k] !== "function" && v[k] !== undefined) o[k] = enc(v[k]); return o;
    }, flat = (v) => { const o = {}; for (const k in v) if (v[k] !== undefined) o[k] = enc(v[k]); return o; };
    const o = { cars: R.cars.map(c => { const q = {}; for (const k in c) if (!FIX.has(k) && c[k] !== undefined) { if (k === "ai") { q.ai = c.ai ? enc(Object.assign({}, c.ai, { T: null })) : null; } else q[k] = enc(c[k]); } return q; }), order: R.order.map(c => c.id), props: R.props.map(p => p.t), crates: R.crates.map(p => p.t), traps: R.traps.map(flat), shots: R.shots.map(flat), clashes: R.clashes.map(flat) };
    for (const k in R) if (!RFIX.has(k) && typeof R[k] !== "function" && R[k] !== undefined) o[k] = enc(R[k]); return o;
  }
  // 同じ並びで作ったレース R を、写した状態にする。車・箱・置き物は、同じ物のまま中身だけ変える（画面側が目じるしにしているため）
  function unpack(R, o) {
    const F = R.tr.features, K = o.clashes.map(() => ({})), dec = (v) => { if (v === null || typeof v !== "object") return v; if (v.$c != null) return R.cars[v.$c]; if (v.$k != null) return K[v.$k]; if (v.$f != null) return F[v.$f]; if (Array.isArray(v)) return v.map(dec); return fill({}, v); }, fill = (t, v) => { for (const k in v) if (k !== "__proto__") t[k] = dec(v[k]); return t; };
    o.clashes.forEach((q, i) => fill(K[i], q)); R.clashes = K;
    R.cars.forEach((c, i) => { const q = o.cars[i]; for (const k in c) if (!FIX.has(k) && !(k in q)) delete c[k]; for (const k in q) if (!FIX.has(k) && k !== "__proto__") c[k] = dec(q[k]); c.ev.length = 0; });
    R.order = o.order.map(i => R.cars[i]); R.props.forEach((p, i) => { p.t = o.props[i]; }); R.crates.forEach((p, i) => { p.t = o.crates[i]; });
    for (const n of ["traps", "shots"]) { const old = new Map(R[n].map(q => [q.n, q])); R[n] = o[n].map(q => fill(old.get(q.n) || {}, q)); }
    for (const k of Object.keys(R)) if (!RFIX.has(k) && typeof R[k] !== "function" && !(k in o)) delete R[k];      // 予想だけで付いた印（全車ゴールなど）を残さない
    for (const k in o) if (!RFIX.has(k) && k !== "__proto__") R[k] = dec(o[k]); return R;
  }
  // 状態の目じるし：1/1000まで同じなら、同じ数になる
  function hash(R) { let h = 7; const m = (v) => { h = Math.imul(h ^ Math.round(v * 1000), 16777619) ^ h >>> 13; }; for (const c of R.cars) { m(c.x); m(c.z); m(c.yaw); m(c.hp); m(c.battery); m(c.prog); m(c.dead > 1e6 ? 1 : c.dead); } m(R.sd / 1000); return h >>> 0; }

  // ===== 操作の入れ物：5バイト。どちらのPCでも同じ値になるよう、送る前にこの細かさへそろえる =====
  const c1 = (v, a, b) => Math.max(a, Math.min(b, Math.round(v * 100) || 0));
  const quant = (i) => [c1(i.steer, -100, 100), c1(i.thr, 0, 100), c1(+i.brk, 0, 100), (i.boost ? 1 : 0) | (i.tackle ? 2 : 0) | (i.item ? 4 : 0) | (i.back ? 8 : 0) | (i.tackSteer != null ? 16 : 0), c1(i.tackSteer || 0, -100, 100)], ONCE = 14, NONE = [0, 0, 0, 0, 0];
  const real = (q) => { const o = { steer: q[0] / 100, thr: q[1] / 100, brk: q[2] / 100, boost: !!(q[3] & 1), tackle: !!(q[3] & 2), item: !!(q[3] & 4), back: !!(q[3] & 8) }; if (q[3] & 16) o.tackSteer = q[4] / 100; return o; }, hold = (q) => [q[0], q[1], q[2], q[3] & ~ONCE, q[4]];
  const wr = (D, p, q) => { D.setInt8(p, q[0]); D.setUint8(p + 1, q[1]); D.setUint8(p + 2, q[2]); D.setUint8(p + 3, q[3]); D.setInt8(p + 4, q[4]); }, lim = (v, a, b) => Math.max(a, Math.min(b, v)), rd = (D, p) => [lim(D.getInt8(p), -100, 100), lim(D.getUint8(p + 1), 0, 100), lim(D.getUint8(p + 2), 0, 100), D.getUint8(p + 3) & 31, lim(D.getInt8(p + 4), -100, 100)];
  // 1コマ：コースに戻る操作を先に。相手がいなくなった車は、自動で走る
  const one = (R, at, a, b) => { [a, b].forEach((q, i) => { const c = R.cars[at + i]; if (q.back && c.dead <= 0 && R.t > 0 && !c.fin) R.respawn(c, true); }); G.tick2(R, at, a, b); };
  const auto = (R, i) => { const a = G.autoDrive(R.cars[i], R.tr, 0.88); return quant({ steer: a.steer, thr: a.thr, brk: a.brk }); };

  // 終わり：2人ともゴールしてから2.6秒。片方だけなら、30秒待って終わる。どちらのPCでも同じコマになる
  const TAIL = 156, WAIT = 30;
  const LATE = new Set(["ko", "lap", "finish", "respawn", "crate", "use", "drop", "block", "jam", "trap", "spin", "win", "parry", "strike", "launch", "go"]);      // 予想がはずれると困る知らせは、確かになってから出す
  const MAXN = 60, AHEAD = 45;
  // o: { race: 画面に出すレース, sure: 相手側だけ・確かなレース用のもう1つ, at: 親の車の番号, host: 親か, send(バイト列), ask(): 状態を丸ごと頼む, give(n, 状態): 状態を丸ごと渡す }
  G.netRace = function (o) {
    const L = o.race, C = o.sure, at = o.at, me = at + (o.host ? 0 : 1); let n = 0, f = 0, got = 0, sent = 0, carry = 0, alone = false, quiet = 0, ms = [], margin = 2, jumped = 0, lastPeer = NONE, asked = 0, extra = [], hs = new Map(), fixes = 0, seen = 0, P = C ? pack(C) : null; const mine = new Map(), done = new Map(), peer = new Map(), log = new Map(), err = L.cars.map(() => [0, 0, 0, 0]);
    // n … 確かに決まったコマ数  f … 相手側が操作を作り終えたコマ数（親では n と同じ）  got … 相手が受け取り終えたコマ数
    const packet = () => { const a = o.host ? got : sent, m = Math.min(MAXN, Math.max(0, (o.host ? n : f) - a)), w = o.host ? 10 : 5, B = new ArrayBuffer(18 + m * w), D = new DataView(B); D.setUint8(0, o.host ? 2 : 1); D.setUint32(1, a); D.setUint8(5, m); if (!o.host) D.setUint32(6, n); else { D.setInt8(6, lim(margin, -100, 100)); const k = Math.floor(n / 30) * 30; D.setUint32(10, k); D.setUint32(14, hs.get(k) || 0); } for (let i = 0; i < m; i++) { const q = (o.host ? log : mine).get(a + i); if (o.host) { wr(D, 18 + i * 10, q[0]); wr(D, 23 + i * 10, q[1]); } else wr(D, 18 + i * 5, q); } return B; };
    let endN = 0; const judge = (R) => { if (endN) return; const a = R.cars[at].fin, b = R.cars[at + 1].fin; if (a && b || (a || b) && R.t > (a || b) + WAIT || R.over) endN = n + TAIL; };
    const mark = (R) => { if (n % 30 === 0) { hs.set(n, hash(R)); hs.delete(n - 600); } };
    const N = {
      me, get done() { return endN > 0 && n >= endN; }, get acked() { return alone || !o.host || got >= n; },
      // 相手だけが、まだ走っているときの残り秒数（なければ0）
      get left30() { const R = o.host || alone ? L : C, a = R.cars[at].fin, b = R.cars[at + 1].fin; return endN || !(a || b) ? 0 : Math.max(0, Math.ceil((a || b) + WAIT - R.t)); },
      // 結果を出す前に、画面のレースを、確かなレースに合わせる
      settle() { if (!o.host && !alone) unpack(L, P); },
      get n() { return n; }, get lead() { return f - n; }, get margin() { return margin; }, get alone() { return alone; }, get fixes() { return fixes; }, get quiet() { return quiet; },
      // 時間の進め方の倍率：相手側が、親よりちょうどよい分だけ先を走るように、ごくわずかに速めたり遅くしたりする
      get rate() { return o.host || alone ? 1 : 1 + lim((2 - margin) * 0.012, -0.04, 0.08); },
      // 進めてよいか。相手から便りがないときは、少し待つ
      ready(dt) { quiet += dt; if (alone) return true; return o.host ? quiet < 0.7 : f - n < AHEAD; }, get waiting() { return !alone && (o.host ? quiet >= 0.7 : f - n >= AHEAD && quiet > 0.4); },
      poke() { if (!alone) o.send(packet()); },
      // 相手がいなくなった：残りは1人で走る
      left() { if (alone) return; if (C) { unpack(L, P); } alone = true; for (const e of err) e.fill(0); },
      frame(raw) {
        const q = quant(raw); L.ev.length = 0;
        if (N.done) return; if (o.host || alone) {
          let b; if (alone) { b = auto(L, o.host ? at + 1 : at); } else { b = peer.get(n); peer.delete(n); if (b) lastPeer = hold(b); else b = lastPeer; if (carry) { b = b.slice(); b[3] |= carry; carry = 0; } }
          const p = o.host ? [q, b] : [b, q]; one(L, at, real(p[0]), real(p[1])); n++; f = n; judge(L); if (o.host && !alone) { log.set(n - 1, p); mark(L); o.send(packet()); } return;
        }
        mine.set(f, q); f++;
        const old = L.cars.map(c => [c.x - 0, c.y, c.z, c.yaw]), of = f - 1; for (let i = 0; i < old.length; i++) for (let k = 0; k < 4; k++) old[i][k] -= err[i][k];
        L.ev.length = 0; unpack(L, P); let last = null; const guess = hold(lastPeer);
        for (let k = n; k < f; k++) { if (k === of) { last = L.cars.map(c => [c.x, c.y, c.z, c.yaw]); L.ev.length = 0; } const a = mine.get(k) || NONE; one(L, at, real(guess), real(a)); if (k < f - 1) L.ev.length = 0; }
        // 予想のはずれは、いきなり直さず、なめらかに寄せる（遠すぎるときは、すぐ直す）
        if (last) L.cars.forEach((c, i) => { const e = err[i], b = L.t < 0 || c.dead > 0; for (let k = 0; k < 4; k++) { let d = old[i][k] + e[k] - last[i][k]; if (k === 3) d = G.wrapPi(d); e[k] = b ? 0 : d * 0.86; } if (Math.hypot(e[0], e[1], e[2]) > 4) e.fill(0); c.x += e[0]; c.y += e[1]; c.z += e[2]; c.yaw += e[3]; });
        const now = L.ev.filter(e => !LATE.has(e[0])); L.ev.length = 0; L.ev.push(...now, ...extra); extra = []; o.send(packet());
      },
      // 届いたバイト列
      take(B) {
        if (alone || !(B instanceof ArrayBuffer) || B.byteLength < 18) return; const D = new DataView(B), k = D.getUint8(0), a = D.getUint32(1), m = D.getUint8(5), w = o.host ? 10 : 5; if (k !== (o.host ? 1 : 2) || B.byteLength < 18 + m * (o.host ? 5 : 10)) return; quiet = 0;
        if (o.host) {
          const ack = D.getUint32(6); if (ack > got && ack <= n) { for (let i = got; i < ack; i++) log.delete(i); got = ack; }
          ms.push(a + m - n); if (ms.length > 40) ms.shift(); margin = Math.min(...ms);
          for (let i = 0; i < m; i++) { const t = a + i; if (t < seen || t > n + 200) continue; const q = rd(D, 18 + i * 5); if (t >= n) peer.set(t, q); else { carry |= q[3] & ONCE; if (t === n - 1 || i === m - 1) lastPeer = hold(q); } } seen = Math.max(seen, a + m); return;
        }
        margin = D.getInt8(6); let moved = false;
        for (let i = 0; i < m; i++) if (a + i === n && !N.done) { const p = [rd(D, 18 + i * 10), rd(D, 23 + i * 10)]; one(C, at, real(p[0]), real(p[1])); for (const e of C.ev) if (LATE.has(e[0])) extra.push(e); C.ev.length = 0; mine.delete(n); done.set(n, p); done.delete(n - 600); lastPeer = p[0]; n++; moved = true; judge(C); mark(C); }
        sent = Math.max(sent, n); const hk = D.getUint32(10), hv = D.getUint32(14); if (hk && hs.has(hk) && hs.get(hk) !== hv && n - asked > 90) { asked = n; hs.clear(); o.ask(); }      // 計算がずれていたら、状態を丸ごともらう
        if (moved) { P = pack(C); if (extra.length > 200) extra.length = 0; }
        if (n > f || margin < -5 && f - jumped > 45) { const to = Math.max(n + 2, f - margin + 2), q = mine.get(f - 1) || NONE; for (; f < to && f - n < AHEAD; f++) mine.set(f, hold(q)); jumped = f; }      // 大きく遅れていたら、とばして追いつく
      },
      full() { return { n, s: pack(L) }; },
      // もらった状態に合わせる。その先まで進んでいたら、覚えてある操作で、いまのコマまで進め直す
      fix(q) { if (o.host || alone || !q || !Number.isInteger(q.n) || q.n < 0 || q.n > n + 600 || q.n < n && !done.has(q.n)) return; const to = n; unpack(C, q.s); for (n = q.n; n < to; n++) { const p = done.get(n); one(C, at, real(p[0]), real(p[1])); } C.ev.length = 0; for (const k of mine.keys()) if (k < n) mine.delete(k); if (f < n) f = n + 2; hs.clear(); P = pack(C); fixes++; },
    }; return N;
  };
  G.netState = { pack, unpack, hash, quant, real };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
