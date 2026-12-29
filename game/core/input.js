// game/core/input.js - 操作の入力（キーボード・ゲームパッド・タッチ）
// read() は { thr, brk, steer, boost } を 0〜1／-1〜1 のアナログ値で返す。キーボードも押した長さでなめらかに変わる
(function (G) {
  const keys = {}, hit = {}, st = { steer: 0, thr: 0, brk: 0 }, touch = { on: false, steer: 0, brk: 0, boost: 0 };
  const K = G.keymap, once = { tackle: false, item: false };
  addEventListener("keydown", (e) => { if (!e.repeat) hit[e.code] = true; keys[e.code] = true; if (/^(Arrow|Space|Tab|Slash|Quote|Backspace|Page|Home|End)/.test(e.code)) e.preventDefault(); });
  addEventListener("keyup", (e) => { keys[e.code] = false; });
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
  const on = (k) => k === "Shift" ? keys.ShiftLeft || keys.ShiftRight : k !== "" && keys[k], held = (n) => K.keys(n).some(on), dead = (v) => Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88;
  // スティック：遊びを除き、8割5分で全開（端まで届かないパッドや、ななめ倒しでもしっかり曲がる）。引き金は7割で全開
  const bend = (v) => { const a = Math.abs(v); return a < 0.12 ? 0 : Math.sign(v) * Math.min(1, (a - 0.12) / 0.73); }, trig = (v) => v < 0.05 ? 0 : Math.min(1, v / 0.7);
  // 「行きたい方向へ倒す」操作の上下：矢印と W・S。別の操作に割り当てたら、向きには使わない
  const aim = (l, own) => l.some(k => { const o = K.owner("k", k); return keys[k] && (!o || own.includes(o[0])); }), padVal = (p, n) => K.pads(n).reduce((v, i) => i !== "" && p.buttons[i] ? Math.max(v, trig(p.buttons[i].value)) : v, 0);
  let used = "key", had = 0, lost = false, rumbleOn = true, busy = 0; addEventListener("keydown", () => { used = "key"; });
  // 十字キーを軸9番の値で送るパッド（-1＝上 から時計回りに8方向。はなすと1より大きい値）
  let hatOK = false; const hat = (p) => { if (!p || p.mapping === "standard" || p.axes.length < 10) return null; const v = p.axes[9]; if (v > 1.05) { hatOK = true; return null; } return hatOK ? [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][Math.round((v + 1) * 3.5) % 8] : null; };
  // ボタンは画面の描画と別に、こまかく見張る。1コマより短く押しても取りこぼさない。edge＝見張りが見つけた分、tap＝このコマで使う分
  const list = () => { try { return Array.from(navigator.getGamepads()).filter(Boolean); } catch (e) { return []; /* パッドが使えない環境 */ } }, was = {}; let edge = {}, tap = {}, act = -1;
  function poll() { for (const p of list()) { const w = was[p.index] || (was[p.index] = []); p.buttons.forEach((b, i) => { if (b.pressed && !w[i]) { (edge[p.index] || (edge[p.index] = {}))[i] = true; act = p.index; } w[i] = b.pressed; }); } }
  let timer = 0;      // パッドがつながってから動かす
  const tapped = (p, i) => !!(p && tap[p.index] && tap[p.index][i]);
  G.input3 = {
    touch, keys, once,
    // 押した瞬間だけ true
    pressed(code) { const v = hit[code]; hit[code] = false; return !!v; },
    // 割り当てた操作を、押した瞬間だけ true（キーとパッドの両方を見る。padOnly＝パッドだけ）
    act(n, padOnly) { let v = false; if (!padOnly) for (const k of K.keys(n)) for (const c of k === "Shift" ? ["ShiftLeft", "ShiftRight"] : k ? [k] : []) if (this.pressed(c)) v = true; for (const i of K.pads(n)) if (i !== "" && this.padPressed(i)) v = true; return v; },
    flush() { for (const k in hit) hit[k] = false; once.tackle = once.item = false; tap = {}; for (const s of this.two) s.tackle = s.item = false; },
    // 最後にさわったパッド。まだなら1つ目
    pad() { const l = list(); return l.find(p => p.index === act) || l[0] || null; },
    hat() { return hat(this.pad()); },
    // 毎コマ1回呼ぶ。走っている途中でパッドが抜けたら true
    watch() { let n = 0, on = false; poll(); tap = edge; edge = {}; for (const p of list()) { n++; const ax = p.axes.slice(0, 4).some(v => Math.abs(v) > 0.6 && Math.abs(v) <= 1) || !!hat(p); if (ax && act !== p.index && !list().some(q => q.index === act && q.axes.slice(0, 4).some(v => Math.abs(v) > 0.6))) act = p.index; if (ax || p.buttons.some(b => b.pressed)) on = true; } const gone = n < had && used === "pad"; had = n; if (n && !timer) timer = setInterval(() => { if (had) poll(); }, 4); if (on) used = "pad"; return gone; },
    get device() { return used; }, setRumble(v) { rumbleOn = !!v; },
    rumble(k, ms) { const t = Date.now(); if (!rumbleOn || used !== "pad" || (t < busy && k < 0.9)) return; busy = t + ms * 0.6; const p = this.pad(), v = p && p.vibrationActuator; if (v && v.playEffect) try { const r = v.playEffect("dual-rumble", { duration: ms, strongMagnitude: Math.min(1, k), weakMagnitude: Math.min(1, k * 0.7) }); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 振動のないパッド */ } },
    padPressed(i) { const p = this.pad(), r = tapped(p, i); if (r) tap[p.index][i] = false; return r; },
    // このコマで押し始めたか（印は消さない）
    padTap(i) { return tapped(this.pad(), i); },
    // 2人対戦：i=0 は WASD・左Shift・Q・E、i=1 は 矢印・右Shift（/）・,・. 。パッドは2つなら1つずつ、1つなら2人目が使う
    duoPad(i) { let l = []; try { l = Array.from(navigator.getGamepads()).filter(Boolean); } catch (e) { /* パッドが使えない環境 */ } return l.length > 1 ? l[i] : i === 1 ? l[0] || null : null; },
    duo(i, dt, autoThr) {
      const s = this.two[i], K = i ? { u: ["ArrowUp"], l: ["ArrowLeft"], r: ["ArrowRight"], b: ["ArrowDown"], x: ["ShiftRight", "Slash"], t: "Comma", i: "Period" } : { u: ["KeyW"], l: ["KeyA"], r: ["KeyD"], b: ["KeyS"], x: ["ShiftLeft"], t: "KeyQ", i: "KeyE" }, h = (n) => K[n].some(k => keys[k]) ? 1 : 0, go = (v, to, up, dn) => { const r = (Math.abs(to) > Math.abs(v) && Math.sign(to) === Math.sign(v || to) ? up : dn) * dt; return v + Math.max(-r, Math.min(r, to - v)); };
      const t = h("r") - h("l"); s.steer = go(s.steer, t, 6, 11); s.thr = go(s.thr, h("u"), 12, 12); s.brk = go(s.brk, h("b"), 14, 14); const o = { steer: s.steer, thr: s.thr, brk: s.brk, boost: !!h("x"), dx: t, dy: h("u") - h("b"), brkOnly: 0 }; if (this.pressed(K.t)) s.tackle = true; if (this.pressed(K.i)) s.item = true;
      const p = this.duoPad(i); if (p) { const b = (n) => p.buttons[n] ? p.buttons[n].value : 0, ht = hat(p), a = bend(p.axes[0] || 0) + (b(15) > 0.5 ? 1 : 0) - (b(14) > 0.5 ? 1 : 0) + (ht ? ht[0] : 0), ay = -dead(p.axes[1] || 0) + (b(12) > 0.5 ? 1 : 0) - (b(13) > 0.5 ? 1 : 0); if (Math.hypot(a, ay) > 0.1) { o.dx = a; o.dy = ay; } if (Math.abs(a) > Math.abs(o.steer)) o.steer = Math.max(-1, Math.min(1, a)); o.thr = Math.max(o.thr, padVal(p, "up")); o.brkOnly = padVal(p, "brake"); o.brk = Math.max(o.brk, o.brkOnly); o.boost = o.boost || padVal(p, "boost") > 0.5; for (const n of ["tackle", "item"]) if (G.keymap.pads(n).some(i => i !== "" && tapped(p, i))) s[n] = true; }
      if (autoThr && (o.brk < 0.3 || Math.abs(o.steer) > 0.35)) o.thr = 1; return o;
    },
    two: [0, 1].map(() => ({ steer: 0, thr: 0, brk: 0, tackle: false, item: false })),
    read(dt, autoThr) {
      const t = (held("right") ? 1 : 0) - (held("left") ? 1 : 0), go = (v, to, up, dn) => { const r = (Math.abs(to) > Math.abs(v) && Math.sign(to) === Math.sign(v || to) ? up : dn) * dt; return v + Math.max(-r, Math.min(r, to - v)); };
      st.steer = go(st.steer, t, 6, 11); st.thr = go(st.thr, held("up") ? 1 : 0, 12, 12); st.brk = go(st.brk, held("brake") || held("brake2") ? 1 : 0, 14, 14);
      const o = { steer: st.steer, thr: st.thr, brk: st.brk, boost: held("boost") };
      // 「行きたい方向へ倒す」操作用：画面の向き（dx=右、dy=上）と、方向キーを含まないブレーキ
      o.dx = t; o.dy = (aim(["ArrowUp", "KeyW"], ["up"]) ? 1 : 0) - (aim(["ArrowDown", "KeyS"], ["brake", "brake2"]) ? 1 : 0); o.brkOnly = held("brake2") || K.keys("brake").some(k => k !== "ArrowDown" && k !== "KeyS" && on(k)) ? 1 : 0;
      const p = this.pad();
      if (p) {
        const ax = dead(p.axes[0] || 0), ay = -dead(p.axes[1] || 0); if (Math.hypot(ax, ay) > 0.1) { o.dx = ax; o.dy = ay; }
        const ht = hat(p); if (ht) { o.dx = ht[0]; o.dy = -ht[1]; }
        const b = (i) => p.buttons[i] ? p.buttons[i].value : 0, a = bend(p.axes[0] || 0) + (b(15) > 0.5 ? 1 : 0) - (b(14) > 0.5 ? 1 : 0) + (ht ? ht[0] : 0);
        if (Math.abs(a) > Math.abs(o.steer)) o.steer = Math.max(-1, Math.min(1, a));
        const pb = padVal(p, "brake"); o.thr = Math.max(o.thr, padVal(p, "up")); o.brk = Math.max(o.brk, pb); o.brkOnly = Math.max(o.brkOnly, pb); o.boost = o.boost || padVal(p, "boost") > 0.5;
      }
      if (touch.on) { o.brkOnly = Math.max(o.brkOnly, touch.brk); if (Math.abs(touch.steer) + Math.abs(touch.dy || 0) > 0.1) { o.dx = touch.steer; o.dy = touch.dy || 0; } if (Math.abs(touch.steer) > Math.abs(o.steer)) o.steer = touch.steer; o.brk = Math.max(o.brk, touch.brk); o.boost = o.boost || !!touch.boost; }
      if (autoThr && o.brk < 0.3) o.thr = 1;
      if (autoThr && o.brk >= 0.3 && Math.abs(o.steer) > 0.35) o.thr = 1;
      if (this.act("tackle")) once.tackle = true; if (this.act("item")) once.item = true;
      return o;
    },
  };
})(window.GAME = window.GAME || {});
