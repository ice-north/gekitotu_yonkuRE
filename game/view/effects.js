// game/view/effects.js - 土けむり・小石・火花・ブーストの炎・タイヤ痕
(function (G) {
  G.makeEffects = function (scene) {
    const T = THREE, N = 700, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), siz = new Float32Array(N), P = Array.from({ length: N }, () => ({ life: 0 })); let head = 0;
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("tint", new T.BufferAttribute(col, 4)); g.setAttribute("size", new T.BufferAttribute(siz, 1));
    const U = { px: { value: 600 } }, m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: "attribute vec4 tint; attribute float size; uniform float px; varying vec4 c; void main(){ c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = size * px / -p.z; gl_Position = projectionMatrix * p; }", fragmentShader: "varying vec4 c; void main(){ vec2 q = gl_PointCoord - .5; float d = length(q) * 2.; if (d > 1.) discard; gl_FragColor = vec4(c.rgb, c.a * smoothstep(1., .35, d)); }" });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    // 小石・破片（小さな箱）
    const K = 90, cubes = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.9 }), K), Q = Array.from({ length: K }, () => ({ life: 0 })), D = new T.Object3D(); let kh = 0; cubes.castShadow = true; cubes.frustumCulled = false; const white = new T.Color("#fff"); for (let i = 0; i < K; i++) cubes.setColorAt(i, white); scene.add(cubes);
    // タイヤ痕：車ごとに左右の帯
    const SK = 1600, sp = new Float32Array(SK * 12), sa = new Float32Array(SK * 4), ix = []; for (let i = 0; i < SK; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setAttribute("al", new T.BufferAttribute(sa, 1)); sg.setIndex(ix); let sh = 0;
    const skid = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: "attribute float al; varying float a; void main(){ a = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying float a; void main(){ gl_FragColor = vec4(.045, .025, .012, a); }" })); skid.frustumCulled = false; skid.renderOrder = 1; scene.add(skid);
    const C = new T.Color(), R = () => Math.random() - 0.5;
    const fx = {
      U,
      puff(x, y, z, vx, vy, vz, size, grow, life, color, a, hot) { const p = P[head]; head = (head + 1) % N; C.set(color); Object.assign(p, { x, y, z, vx, vy, vz, size, grow, life, max: life, r: C.r * (hot || 1), g: C.g * (hot || 1), b: C.b * (hot || 1), a, hot: !!hot }); },
      stone(x, y, z, vx, vy, vz, s, color, life) { const p = Q[kh]; cubes.setColorAt(kh, C.set(color)); cubes.instanceColor.needsUpdate = true; kh = (kh + 1) % K; Object.assign(p, { x, y, z, vx, vy, vz, s, life: life || 0.9, r: Math.random() * 6, fl: y - 0.25 }); },
      burst(x, y, z, n, color, k) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R(); fx.puff(x + Math.cos(a) * 0.4, y + 0.12, z + Math.sin(a) * 0.4, Math.cos(a) * 3.2 * k, 0.7 + Math.random() * k, Math.sin(a) * 3.2 * k, 0.5, 1.7, 0.6 + Math.random() * 0.4, color, 0.5); } for (let i = 0; i < n * 0.5; i++) fx.stone(x + R(), y + 0.1, z + R(), R() * 6 * k, 2 + Math.random() * 4 * k, R() * 6 * k, 0.07 + Math.random() * 0.09, color); },
      sparks(x, y, z, n) { for (let i = 0; i < n; i++) fx.puff(x, y + 0.3, z, R() * 9, 1 + Math.random() * 4, R() * 9, 0.13, -0.15, 0.25 + Math.random() * 0.2, "#ffb040", 1, 5); },
      // 1台ぶん。o は車ごとの記録（前の輪の位置など）
      car(c, tr, o, dt) {
        const f = [Math.sin(c.yaw), Math.cos(c.yaw)], rr = [-f[1], f[0]], dust = (G.SURFACES[c.surf] || {}).dust, slide = c.ground ? Math.max(c.drift ? 0.55 : 0, Math.min(1, c.slip * 2.2)) * Math.min(1, c.speed / 8) : 0;
        o.t = (o.t || 0) + dt; const rate = c.ground ? c.speed * 1.5 + slide * 85 : 0; o.q = (o.q || 0) + rate * dt;
        while (o.q > 1) { o.q--; const sd = Math.random() < 0.5 ? 1 : -1, x = c.x - f[0] * 0.42 + rr[0] * 0.42 * sd, z = c.z - f[1] * 0.42 + rr[1] * 0.42 * sd; fx.puff(x, c.y + 0.12, z, c.vx * 0.18 + R() * 1.4, 0.6 + Math.random() * 0.9, c.vz * 0.18 + R() * 1.4, 0.28 + slide * 0.3, 1.1 + slide * 1.4, 0.45 + Math.random() * 0.5 + slide * 0.35, dust, 0.26 + slide * 0.26); if (Math.random() < 0.1 + slide * 0.16) fx.stone(x, c.y + 0.1, z, c.vx * 0.2 + R() * 3, 1.5 + Math.random() * 3, c.vz * 0.2 + R() * 3, 0.05 + Math.random() * 0.07, dust, 0.6); }
        if (c.boosting) for (const s of [-0.12, 0.12]) for (let i = 0; i < 2; i++) fx.puff(c.x - f[0] * (0.7 + i * 0.12) + rr[0] * s, c.y + 0.32, c.z - f[1] * (0.7 + i * 0.12) + rr[1] * s, c.vx * 0.7 - f[0] * 2, 0.1, c.vz * 0.7 - f[1] * 2, 0.24, -1.1, 0.16, Math.random() < 0.4 ? "#ffe9a0" : "#ff7a1c", 0.95, 4.5);
        // タイヤ痕
        const al = c.ground ? 0.1 + slide * 0.42 + (o.brk ? 0.2 : 0) : 0, w = 0.085;
        for (const [k, sd] of [[0, 1], [1, -1]]) { const x = c.x - f[0] * 0.4 + rr[0] * 0.38 * sd, z = c.z - f[1] * 0.4 + rr[1] * 0.38 * sd, last = o["w" + k]; if (!al || c.speed < 0.6) { o["w" + k] = null; continue; } if (last && Math.hypot(x - last[0], z - last[2]) < 0.35) continue; const L = tr.locate(x, z, c.loc.i, o.tmp || (o.tmp = {})), y = tr.height(L.s, L.lat) + 0.025, now = [x, y, z, al]; if (last) { const i = sh * 12, a = [last, now]; a.forEach((q, j) => { sp.set([q[0] + rr[0] * w, q[1], q[2] + rr[1] * w, q[0] - rr[0] * w, q[1], q[2] - rr[1] * w], i + j * 6); sa[sh * 4 + j * 2] = sa[sh * 4 + j * 2 + 1] = q[3]; }); sh = (sh + 1) % SK; sg.attributes.position.needsUpdate = sg.attributes.al.needsUpdate = true; } o["w" + k] = now; }
      },
      update(dt) {
        for (let i = 0; i < N; i++) { const p = P[i]; if (p.life > 0) { p.life -= dt; const t = Math.max(0, p.life / p.max); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const dr = Math.exp(-2.2 * dt); p.vx *= dr; p.vz *= dr; p.vy *= dr; p.size = Math.max(0, p.size + p.grow * dt); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; siz[i] = p.size; col[i * 4] = p.r; col[i * 4 + 1] = p.g; col[i * 4 + 2] = p.b; col[i * 4 + 3] = p.a * (p.hot ? 1 : t * Math.min(1, (1 - t) * 8)); } else siz[i] = 0; }
        g.attributes.position.needsUpdate = g.attributes.tint.needsUpdate = g.attributes.size.needsUpdate = true;
        for (let i = 0; i < K; i++) { const p = Q[i]; if (p.life > 0) { p.life -= dt; p.vy -= 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.fl) { p.y = p.fl; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; } p.r += dt * 9; D.position.set(p.x, p.y, p.z); D.rotation.set(p.r, p.r * 0.7, 0); D.scale.setScalar(p.s * Math.min(1, p.life * 5)); } else D.scale.setScalar(0); D.updateMatrix(); cubes.setMatrixAt(i, D.matrix); } cubes.instanceMatrix.needsUpdate = true;
      },
    };
    return fx;
  };
})(window.GAME);
