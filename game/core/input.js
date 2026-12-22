// game/core/input.js - 操作の入力（キーボード・ゲームパッド・タッチ）
// read() は { thr, brk, steer, boost } を 0〜1／-1〜1 のアナログ値で返す。キーボードも押した長さでなめらかに変わる
(function (G) {
  const keys = {}, hit = {}, st = { steer: 0, thr: 0, brk: 0 }, touch = { on: false, steer: 0, brk: 0, boost: 0 };
  const MAP = { up: ["ArrowUp", "KeyW"], left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], brake: ["ArrowDown", "KeyS", "Space"], boost: ["ShiftLeft", "ShiftRight", "KeyX"] }, once = { tackle: false, item: false };
  addEventListener("keydown", (e) => { if (!e.repeat) hit[e.code] = true; keys[e.code] = true; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); });
  addEventListener("keyup", (e) => { keys[e.code] = false; });
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
  const held = (n) => MAP[n].some(k => keys[k]), dead = (v) => Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88;
  const prevPad = {};
  G.input3 = {
    touch, keys, once,
    // 押した瞬間だけ true
    pressed(code) { const v = hit[code]; hit[code] = false; return !!v; },
    flush() { for (const k in hit) hit[k] = false; once.tackle = once.item = false; },
    pad() { try { return Array.from(navigator.getGamepads()).find(Boolean) || null; } catch (e) { return null; } },
    padPressed(i) { const p = this.pad(), v = !!(p && p.buttons[i] && p.buttons[i].pressed), r = v && !prevPad[i]; prevPad[i] = v; return r; },
    read(dt, autoThr) {
      const t = (held("right") ? 1 : 0) - (held("left") ? 1 : 0), go = (v, to, up, dn) => { const r = (Math.abs(to) > Math.abs(v) && Math.sign(to) === Math.sign(v || to) ? up : dn) * dt; return v + Math.max(-r, Math.min(r, to - v)); };
      st.steer = go(st.steer, t, 6, 11); st.thr = go(st.thr, held("up") ? 1 : 0, 12, 12); st.brk = go(st.brk, held("brake") ? 1 : 0, 14, 14);
      const o = { steer: st.steer, thr: st.thr, brk: st.brk, boost: held("boost") };
      // 「行きたい方向へ倒す」操作用：画面の向き（dx=右、dy=上）と、方向キーを含まないブレーキ
      o.dx = t; o.dy = (held("up") ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0); o.brkOnly = keys.Space ? 1 : 0;
      const p = this.pad();
      if (p) {
        const ax = dead(p.axes[0] || 0), ay = -dead(p.axes[1] || 0); if (Math.hypot(ax, ay) > 0.1) { o.dx = ax; o.dy = ay; }
        const b = (i) => p.buttons[i] ? p.buttons[i].value : 0, a = dead(p.axes[0] || 0) + (b(15) > 0.5 ? 1 : 0) - (b(14) > 0.5 ? 1 : 0);
        if (Math.abs(a) > Math.abs(o.steer)) o.steer = Math.max(-1, Math.min(1, Math.sign(a) * Math.abs(a) ** 1.25));     // 中央付近は細かく切れる
        o.thr = Math.max(o.thr, b(7), b(0)); o.brk = Math.max(o.brk, b(6)); o.boost = o.boost || b(2) > 0.5 || b(5) > 0.5;
        if (this.padPressed(1) || this.padPressed(4)) once.tackle = true; if (this.padPressed(3)) once.item = true;
      }
      if (p) o.brkOnly = Math.max(o.brkOnly, o.brk);
      if (touch.on) { o.brkOnly = Math.max(o.brkOnly, touch.brk); if (Math.abs(touch.steer) + Math.abs(touch.dy || 0) > 0.1) { o.dx = touch.steer; o.dy = touch.dy || 0; } if (Math.abs(touch.steer) > Math.abs(o.steer)) o.steer = touch.steer; o.brk = Math.max(o.brk, touch.brk); o.boost = o.boost || !!touch.boost; }
      if (autoThr && o.brk < 0.3) o.thr = 1;
      if (autoThr && o.brk >= 0.3 && Math.abs(o.steer) > 0.35) o.thr = 1;
      if (this.pressed("KeyZ")) once.tackle = true; if (this.pressed("KeyC") || this.pressed("Enter")) once.item = true;
      return o;
    },
  };
})(window.GAME = window.GAME || {});
