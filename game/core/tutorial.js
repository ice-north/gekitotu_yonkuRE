// game/core/tutorial.js - 走り方の練習：1つずつやってみると次へ進む
(function (G) {
  const nm = (a, d) => G.keymap.label(a, d === "pad" ? "p" : "k"), key = (d, k, p, t) => `<b>${d === "touch" ? t : d === "pad" ? p : k}</b>`;
  //  text(d) … d は使っている操作（key / pad / touch）  on … 始まるとき  ok(m, S, dt) … できたら true（S は、その段だけのメモ）
  const STEPS = [
    { t: "走り出す", text: (d) => d === "touch" ? "アクセルは自動。そのままスピードを上げよう" : `${key(d, nm("up", "key"), nm("up", "pad"))} で アクセル。スピードを上げよう`, ok: (m) => m.speed > 12 },
    { t: "曲がる", text: (d) => `${key(d, nm("left", "key") + "・" + nm("right", "key"), "左スティック", "左のハンドル")} で 左にも右にも曲がってみよう`, ok(m, S, dt) { if (m.steer > 0.35) S.r = (S.r || 0) + dt; if (m.steer < -0.35) S.l = (S.l || 0) + dt; return S.r > 0.3 && S.l > 0.3; } },
    { t: "ドリフト", text: (d) => `カーブで曲がりながら ${key(d, nm("brake", "key"), nm("brake", "pad"), "ドリフト")}。すべるほど、バッテリーがたまる`, ok: (m) => m.drift && m.driftLen > 6 },
    { t: "ブースト", text: (d) => `直線で ${key(d, nm("boost", "key"), nm("boost", "pad"), "ブースト")} を押している間、加速する`, on(m) { m.battery = 100; }, ok(m, S, dt) { if (m.boosting) S.t = (S.t || 0) + dt; else if (m.battery < 20) m.battery = 60; return S.t > 0.9; } },
    { t: "ジャンプ", text: () => "ジャンプ台で飛ぼう。まっすぐ着地すると、バッテリーが回復する", ok: (m, S) => { if (!m.ground && m.air > 0.4) S.up = 1; return S.up && m.ground; } },
    { t: "せり合い", text: (d) => `相手に並んでぶつかろう。せり合いになったら ${key(d, nm("tackle", "key"), nm("tackle", "pad"), "タックル")} で決める`, rival: 1, on(m) { m.battery = 100; }, ok: (m, S, dt, r, ev) => { if (m.battery < 30) m.battery = 70; if (ev.some(e => (e[0] === "tackle" && e[1] === m.id) || ((e[0] === "strike" || e[0] === "win" || e[0] === "parry") && (e[1] === m.id || e[2] === m.id)))) S.hit = 1; if (m.cl || r.cl) S.touch = 1; return S.hit && S.touch; } },
    { t: "アイテム", text: (d) => `前の相手に ${key(d, nm("item", "key"), nm("item", "pad"), "アイテム")} で 輪ゴム弾を飛ばそう`, rival: 1, on(m) { m.item = "band"; }, ok: (m) => !m.item },
  ];
  G.tutorial = {
    count: STEPS.length,
    make(box, tr, say) {
      let i = -1, S = {}, wait = 0, over = 0, seen = ""; const T = {
        get i() { return i; }, get done() { return i >= STEPS.length; },
        // 相手を、自分の少し前に出す
        bring(race, m) { const r = race.cars.find(c => c !== m), s = (m.loc.s + 7) % tr.len; if (r.cl) return; G.placeCar(r, tr, s, Math.max(-2.4, Math.min(2.4, m.loc.lat + (m.loc.lat > 0 ? -1.6 : 1.6)))); r.prog = m.prog + 7; r.hp = 100; r.dead = 0; r.inv = 0; const v = Math.max(6, m.speed * 0.85); r.vx = Math.sin(r.yaw) * v; r.vz = Math.cos(r.yaw) * v; r.speed = v; },
        // 進めて、全部終わって少したったら true
        step(dt, race, m, ev, dev) {
          if (race.t < 0) { if (i < 0) this.next(race, m, dev); return false; } if (over > 0) return (over -= dt) <= 0; const q = STEPS[i], r = race.cars.find(c => c !== m);
          if (dev !== seen) this.paint(dev); if (q.rival) { const gap = r.prog - m.prog; if (r.dead > 0 || gap < -9 || gap > 22) { wait += dt; if (wait > 0.8 && m.ground && m.dead <= 0) { wait = 0; this.bring(race, m); } } else wait = 0; }
          if (m.dead <= 0 && q.ok(m, S, dt, r, ev)) { G.sound.se("lap"); this.next(race, m, dev); if (i >= STEPS.length) over = 4; else say("できた！", 2); } return false;
        },
        next(race, m, dev) { i++; S = {}; wait = 1; const q = STEPS[i]; if (q && q.on) q.on(m); if (!(q && q.rival)) { const r = race.cars.find(c => c !== m); if (!r.cl) r.dead = 1e9; } this.paint(dev); },
        paint(dev) { seen = dev; const q = STEPS[i]; box.innerHTML = q ? `<small>${i + 1} / ${STEPS.length}　${q.t}</small><p>${q.text(dev)}</p>` : "<small>練習おわり</small><p><b>ぜんぶできた！</b> レースでためしてみよう</p>"; },
      }; return T;
    },
  };
})(window.GAME);
