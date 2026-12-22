// game/view/carView.js - 走っている車の見た目。位置と向き、タイヤの回転、サスペンションの揺れ
(function (G) {
  // 黒ずんだ車体の材質（元の材質ごとに1つ）
  const burnt = (m) => { if (!m.userData.burnt) { const b = m.clone(); b.onBeforeCompile = m.onBeforeCompile; b.customProgramCacheKey = m.customProgramCacheKey; b.color = new THREE.Color(0.5, 0.46, 0.43); b.roughness = 0.8; m.userData.burnt = b; } return m.userData.burnt; };
  G.makeCarView = function (scene, id, color) {
    const o = G.carMesh.create(id, color), S = 0.01, root = new THREE.Group(); root.rotation.order = "YXZ"; o.scale.setScalar(S); root.add(o); scene.add(root);
    const b = { r: 0, vr: 0, p: 0, vp: 0, h: 0, vh: 0 }, u = o.userData; let spin = 0, pv = 0, prev = null;
    return {
      root, b, fx: {},
      dispose() { scene.remove(root); },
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
        const rough = c.ground ? (G.noise2(c.x * 2.6, c.z * 2.6) - 0.5) * Math.min(1, c.speed / 8) * 1.6 : 2.2; [b.h, b.vh] = sp(b.h, b.vh, rough, 420, 17); b.h = Math.max(-4.5, Math.min(4, b.h));
        u.body.rotation.set(b.p, 0, b.r); u.body.position.y = b.h;
        spin += c.u * dt / 0.156;
        u.wheels.forEach((w, i) => { w.spin.rotation.x = w.side * spin; const st = i < 2 ? -(c.drift ? -c.drift * 0.35 + c.steer * 0.25 : c.steer * 0.5) : 0; w.steer.rotation.y = (w.side < 0 ? Math.PI : 0) + st; });
      },
      // 傷み具合：0=無傷 1=ウイングが取れる 2=煙が出て黒ずむ
      stage: 0,
      setStage(n) {
        if (n === this.stage) return; this.stage = n; const cut = (m) => { const g = m.userData.full || (m.userData.full = m.geometry); if (n < 1) { m.geometry = g; return; } if (!g.userData.cut) { const p = g.attributes.position, ix = g.index.array, out = []; for (let i = 0; i < ix.length; i += 3) { const z = (p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2])) / 3, y = (p.getY(ix[i]) + p.getY(ix[i + 1]) + p.getY(ix[i + 2])) / 3; if (!(z < -40.9 && y > 38.2)) out.push(ix[i], ix[i + 1], ix[i + 2]); } const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(out); g.userData.cut = c; } m.geometry = g.userData.cut; };
        if (!G.CAR_MODELS[id].tail) { cut(u.body); cut(u.body.children[0]); }
        if (n >= 2) { u.body.material = burnt(u.body.userData.mat || (u.body.userData.mat = u.body.material)); } else if (u.body.userData.mat) u.body.material = u.body.userData.mat;
      },
      main: color || G.CAR_MODELS[id].palette.main,
      hit(h) { b.vh -= h * 16; b.vp += h * 0.05; },
    };
  };
})(window.GAME);
