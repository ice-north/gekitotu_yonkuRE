// game/view/carView.js - 走っている車の見た目。位置と向き、タイヤの回転、サスペンションの揺れ
(function (G) {
  // 黒ずんだ車体の材質（元の材質ごとに1つ）
  const burnt = (m, deep) => { const k = deep ? "burnt" : "scar"; if (!m.userData[k]) { const b = m.clone(); b.onBeforeCompile = m.onBeforeCompile; b.customProgramCacheKey = m.customProgramCacheKey; b.color = deep ? new THREE.Color(0.5, 0.46, 0.43) : new THREE.Color(0.77, 0.74, 0.71); b.roughness = 0.75; m.userData[k] = b; } return m.userData[k]; };
  G.makeCarView = function (scene, id, color, parts) {
    const o = G.carMesh.create(id, color, 0, parts), S = 0.01, root = new THREE.Group(); root.rotation.order = "YXZ"; o.scale.setScalar(S); root.add(o); scene.add(root);
    const b = { r: 0, vr: 0, p: 0, vp: 0, h: 0, vh: 0 }, u = o.userData; let spin = 0, pv = 0, prev = null;
    return {
      root, b, fx: {}, body: u.body,
      dispose() { scene.remove(root); u.off(); },
      snap(c) { prev = null; b.r = b.vr = b.p = b.vp = b.h = b.vh = 0; this.fx = {}; },
      save(c) { prev = [c.x, c.y, c.z, c.yaw, c.pitch, c.roll]; },
      // a=前の計算と今の計算のあいだ（0〜1）。なめらかに動かすため補間する
      update(c, a, dt) {
        const q = prev || [c.x, c.y, c.z, c.yaw, c.pitch, c.roll], L = (i, v) => q[i] + (v - q[i]) * a;
        root.position.set(L(0, c.x), L(1, c.y), L(2, c.z)); root.rotation.set(-L(4, c.pitch), q[3] + G.wrapPi(c.yaw - q[3]) * a, -L(5, c.roll));
        // 車体のばね：横Gで外へ傾き、加減速で前後に沈む
        const latG = c.ground ? c.om * c.u : 0, acc = dt > 0 ? Math.max(-30, Math.min(30, (c.u - pv) / dt)) : 0; pv = c.u;
        const sp = (x, v, to, k, d) => { v += ((to - x) * k - v * d) * Math.min(dt, 0.033); return [x + v * Math.min(dt, 0.033), v]; };
        [b.r, b.vr] = sp(b.r, b.vr, Math.max(-0.13, Math.min(0.13, -latG * 0.0042)), 260, 15); [b.p, b.vp] = sp(b.p, b.vp, c.ground ? Math.max(-0.07, Math.min(0.07, -acc * 0.0035)) : 0, 220, 14);
        const rough = c.ground ? (G.noise2(c.x * 2.6, c.z * 2.6) - 0.5) * Math.min(1, c.speed / 8) * 1.6 : 2.2; [b.h, b.vh] = sp(b.h, b.vh, rough, 420, 17); b.h = Math.max(-6, Math.min(4, b.h));
        // せり合い：相手の方へ車体を預けて細かく震える
        const lean = c.cl ? (c.cl.a === c ? 1 : -1) * (c.cl.sd || 0) : 0; this.ln = (this.ln || 0) + (lean - (this.ln || 0)) * Math.min(1, 9 * dt); const jit = c.cl ? (Math.random() - 0.5) * 0.045 : 0;
        const up = c.ground ? 0 : Math.max(-0.1, Math.min(0.16, c.vy * 0.018)); this.up = (this.up || 0) + (up - (this.up || 0)) * Math.min(1, 10 * dt);
        u.body.rotation.set(b.p - this.up, jit * 0.5, b.r + this.ln * 0.13 + jit); { const a = u.parts && u.parts.antenna; if (a) { const w = this.an = this.an || [0, 0, 0, 0]; [w[0], w[1]] = sp(w[0], w[1], Math.max(-0.5, Math.min(0.5, -acc * 0.02 - c.speed * 0.006 + (c.ground ? 0 : 0.2))), 90, 5); [w[2], w[3]] = sp(w[2], w[3], Math.max(-0.45, Math.min(0.45, latG * 0.006)), 90, 5); a.rotation.set(w[0], 0, w[2]); } }      // アンテナのしなり
        u.body.position.y = u.ride + b.h + (c.cl ? Math.random() * 0.8 : 0);
        spin += (c.ground ? c.u : c.u + 16) * dt / 0.156;                                        // 空中ではタイヤが空転
        u.wheels.forEach((w, i) => { w.spin.rotation.x = w.side * spin; const st = i < 2 ? -(c.drift ? -c.drift * 0.35 + c.steer * 0.25 : c.steer * 0.5) : 0; w.steer.rotation.y = (w.side < 0 ? Math.PI : 0) + st; const dy = c.ground ? 0 : -3.2; w.dy = (w.dy || 0) + (dy - (w.dy || 0)) * Math.min(1, 12 * dt); w.steer.position.y = w.y0 == null ? (w.y0 = w.steer.position.y) : w.y0 + w.dy; });   // 浮くと足が伸びる
      },
      // 傷み具合：0=無傷 1=ウイングが取れる 2=煙が出て黒ずむ
      stage: 0,
      setStage(n, scar) {
        if (n === this.stage && scar === this.scar) return; this.stage = n; this.scar = scar; const cut = (m) => { const g = m.userData.full || (m.userData.full = m.geometry); m.geometry = n < 1 ? g : G.carMesh.noWing(g); };
        if (!G.CAR_MODELS[id].tail) { cut(u.body); cut(u.body.children[0]); }
        const P = u.parts; if (P) { if (P.wing) P.wing.visible = n < 1; if (P.fixed) { const m = G.partMesh.material("part"); P.fixed.material = n >= 2 || scar ? burnt(m, n >= 2) : m; } }
        if (n >= 2 || scar) { u.body.material = burnt(u.body.userData.mat || (u.body.userData.mat = u.body.material), n >= 2); } else if (u.body.userData.mat) u.body.material = u.body.userData.mat;
      },
      main: color || G.CAR_MODELS[id].palette.main,
      hit(h) { b.vh -= h * 26; b.vp += h * 0.07; },
    };
  };
})(window.GAME);
