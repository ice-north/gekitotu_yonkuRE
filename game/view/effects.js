// game/view/effects.js - 土けむり・小石・火花・ブーストの炎・タイヤ痕
(function (G) {
  // 路面ごとのはね：[色1, 色2, 量, 大きさ]
  const SPLASH = { wet: ["#d4e2ec", "#a4bccc", 13, 0.05], mud: ["#4a3622", "#5d4326", 42, 0.12], grass: ["#7fa04a", "#97b75c", 24, 0.075], sand: ["#e2c48c", "#cfae74", 26, 0.08], snow: ["#ffffff", "#e3edf6", 26, 0.1], deep: ["#ffffff", "#e3edf6", 40, 0.13], ice: ["#dff4ff", "#a9dcf0", 22, 0.08] };
  const WATER = G.WATER_TINT = { water: ["#e8f5fc", "#a9cfe2"], wave: ["#ffffff", "#bfe6ee"], mud: ["#8a6440", "#5f4227"], tea: ["#e8c06a", "#b57f26"] };      // 水の種類ごとの、しぶきの色
  G.makeEffects = function (scene) {
    const T = THREE, N = 700, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), siz = new Float32Array(N), P = Array.from({ length: N }, () => ({ life: 0 })); let head = 0;
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("tint", new T.BufferAttribute(col, 4)); g.setAttribute("size", new T.BufferAttribute(siz, 1));
    const U = { px: { value: 600 } }, m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: "attribute vec4 tint; attribute float size; uniform float px; varying vec4 c; void main(){ c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = size * px / -p.z; gl_Position = projectionMatrix * p; }", fragmentShader: "varying vec4 c; void main(){ vec2 q = gl_PointCoord - .5; float d = length(q) * 2.; if (d > 1.) discard; gl_FragColor = vec4(c.rgb, c.a * smoothstep(1., .35, d)); }" });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    // もくもくした砂煙：丸い塊の集まりに、上から光・下に影をつけた煙。広がりながら風で流れる
    const DN = 760, dp = new Float32Array(DN * 3), dc = new Float32Array(DN * 4), dd = new Float32Array(DN * 3), Dq = Array.from({ length: DN }, () => ({ life: 0 })); let dh = 0;
    const tex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); let sd = 5; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
      const im = x.createImageData(128, 128), bl = Array.from({ length: 15 }, (_, i) => { const a = r() * 6.28, d = i ? 13 + r() * 20 : 0; return [64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 13 + r() * 12]; });
      for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { let a = 0, h = 0; for (const b of bl) { const q = 1 - ((i - b[0]) ** 2 + (j - b[1]) ** 2) / (b[2] * b[2] * 1.5); if (q > 0) { a = 1 - (1 - a) * (1 - q * 0.75); h = Math.max(h, q * (1 - (j - b[1]) / b[2] * 0.75)); } } const o = (j * 128 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = Math.min(255, 62 + h * 205); im.data[o + 3] = Math.min(1, a) * 255; }
      x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); return t; })();
    const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(dp, 3)); dg.setAttribute("tint", new T.BufferAttribute(dc, 4)); dg.setAttribute("dat", new T.BufferAttribute(dd, 3));
    const U2 = { px: U.px, map: { value: tex }, me: { value: new T.Vector3(0, -99, 0) }, ah: { value: new T.Vector3(0, -99, 0) }, cut: { value: Array.from({ length: 6 }, () => new T.Vector4(-999, -999, 1, 1)) } };
    // me / ah：自分の車とその先。この近くでは塊を薄くする
    // cut：画面上の車の位置（x, y, 半径, 残す濃さ）。煙が車に重なる所だけくり抜いて、必ず車が見えるようにする
    const smoke = new T.Points(dg, new T.ShaderMaterial({ uniforms: U2, transparent: true, depthWrite: false, vertexShader: "attribute vec4 tint; attribute vec3 dat; uniform float px; uniform vec3 me, ah; varying vec4 c; varying vec2 rot; void main(){ c = tint; rot = vec2(cos(dat.y), sin(dat.y)); float d1 = distance(position.xz, me.xz), d2 = distance(position.xz, ah.xz); c.a *= mix(.22, 1., smoothstep(.7, 2.6, d1)) * mix(.3, 1., smoothstep(1., 4.5, d2)); vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = min(dat.x * px / -p.z, 420.); gl_Position = projectionMatrix * p; }",
      fragmentShader: "uniform sampler2D map; uniform vec4 cut[6]; varying vec4 c; varying vec2 rot; void main(){ float keep = 1.; for (int i = 0; i < 6; i++) keep = min(keep, mix(cut[i].w, 1., smoothstep(cut[i].z * .75, cut[i].z * 2., distance(gl_FragCoord.xy, cut[i].xy)))); vec2 q = gl_PointCoord - .5; vec2 s = vec2(q.x * rot.x - q.y * rot.y, q.x * rot.y + q.y * rot.x) + .5; if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) discard; vec4 t = texture2D(map, vec2(s.x, 1. - s.y)); float lit = mix(t.r, 1.1 - gl_PointCoord.y * .85, .4); gl_FragColor = vec4(c.rgb * mix(vec3(.5, .46, .47), vec3(1.16, 1.12, 1.05), clamp(lit, 0., 1.)), c.a * t.a * keep); }" })); smoke.frustumCulled = false; smoke.renderOrder = 4; scene.add(smoke);
    // 小石・破片（小さな箱）
    const K = 90, cubes = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.9 }), K), Q = Array.from({ length: K }, () => ({ life: 0 })), D = new T.Object3D(); let kh = 0; cubes.castShadow = true; cubes.frustumCulled = false; const white = new T.Color("#fff"); for (let i = 0; i < K; i++) cubes.setColorAt(i, white); scene.add(cubes);
    // タイヤ痕：車ごとに左右の帯
    const SK = 1600, sp = new Float32Array(SK * 12), sa = new Float32Array(SK * 4), ix = []; for (let i = 0; i < SK; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setAttribute("al", new T.BufferAttribute(sa, 1)); sg.setIndex(ix); let sh = 0;
    const skid = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: "attribute float al; varying float a; void main(){ a = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", uniforms: { col: { value: new T.Vector3(0.045, 0.025, 0.012) } }, fragmentShader: "varying float a; uniform vec3 col; void main(){ gl_FragColor = vec4(col, a); }" })); skid.frustumCulled = false; skid.renderOrder = 1; scene.add(skid);
    const C = new T.Color(), R = () => Math.random() - 0.5;
    const fx = {
      U,
      puff(x, y, z, vx, vy, vz, size, grow, life, color, a, hot) { const p = P[head]; head = (head + 1) % N; C.set(color); Object.assign(p, { x, y, z, vx, vy, vz, size, grow, life, max: life, r: C.r * (hot || 1), g: C.g * (hot || 1), b: C.b * (hot || 1), a, hot: !!hot }); },
      dens: 1, U2, lit: 1,
      // コースを替えるとき：残っている煙とタイヤ痕を消し、会場の明るさと痕の色を合わせる
      reset(V) { for (const l of [P, Dq, Q]) for (const p of l) p.life = 0; sa.fill(0); sg.attributes.al.needsUpdate = true; fx.lit = V.dust || 1; skid.material.uniforms.col.value.set(...(V.skid || [0.045, 0.025, 0.012])); },
      // 砂煙の塊をひとつ。life 秒かけて広がって消える
      cloud(x, y, z, vx, vy, vz, size, grow, life, color, a) { if (Math.random() > fx.dens) return; const p = Dq[dh]; dh = (dh + 1) % DN; C.set(color); const k = (0.94 + Math.random() * 0.14) * fx.lit; Object.assign(p, { x, y, z, vx, vy, vz, size, grow, life, max: life, r: C.r * k, g: C.g * k, b: C.b * k, a, ro: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.9 }); },
      stone(x, y, z, vx, vy, vz, s, color, life) { const p = Q[kh]; cubes.setColorAt(kh, C.set(color)); cubes.instanceColor.needsUpdate = true; kh = (kh + 1) % K; Object.assign(p, { x, y, z, vx, vy, vz, s, life: life || 0.9, r: Math.random() * 6, fl: y - 0.25 }); },
      // 着地・踏み切りの砂。k＝強さ。輪になって広がる低い煙と、跳ね上がる砂つぶ
      burst(x, y, z, n, color, k) {
        for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R() * 0.4, sp = (3.4 + Math.random() * 1.6) * k; fx.cloud(x + Math.cos(a) * 0.5, y + 0.16, z + Math.sin(a) * 0.5, Math.cos(a) * sp, 0.35 + Math.random() * 0.5 * k, Math.sin(a) * sp, 0.6 + 0.3 * k, 1.9 * k, 0.75 + Math.random() * 0.45 * k, color, 0.42); }
        for (let i = 0; i < n * 1.6; i++) { const a = Math.random() * 6.28, sp = 2 + Math.random() * 5 * k; fx.puff(x + R() * 0.8, y + 0.1, z + R() * 0.8, Math.cos(a) * sp, 2 + Math.random() * 4 * k, Math.sin(a) * sp, 0.13, 0.2, 0.35 + Math.random() * 0.25, color, 0.75); }
        for (let i = 0; i < n * 0.6; i++) fx.stone(x + R(), y + 0.1, z + R(), R() * 7 * k, 2 + Math.random() * 5 * k, R() * 7 * k, 0.06 + Math.random() * 0.09, color);
      },
      // せり合いの火花：後ろへ流れる線と、塗装の色のかけら
      grind(x, y, z, vx, vz, n, c1, c2, hot) { for (let i = 0; i < n; i++) fx.puff(x + R() * 0.7, y + R() * 0.25, z + R() * 0.7, vx * (0.15 + Math.random() * 0.5) + R() * 6, 0.6 + Math.random() * 4.4, vz * (0.15 + Math.random() * 0.5) + R() * 6, 0.09 + Math.random() * 0.1, -0.15, 0.2 + Math.random() * 0.25, Math.random() < 0.35 ? "#fff0c0" : "#ff9a30", 1, hot || 6); if (Math.random() < 0.4) fx.stone(x, y, z, vx * 0.4 + R() * 6, 1.5 + Math.random() * 3.5, vz * 0.4 + R() * 6, 0.05 + Math.random() * 0.07, Math.random() < 0.5 ? c1 : c2, 0.8); },
      sparks(x, y, z, n) { for (let i = 0; i < n; i++) fx.puff(x, y + 0.3, z, R() * 9, 1 + Math.random() * 4, R() * 9, 0.13, -0.15, 0.25 + Math.random() * 0.2, "#ffb040", 1, 5); },
      // 1台ぶん。o は車ごとの記録（前の輪の位置など）
      car(c, tr, o, dt) {
        const f = [Math.sin(c.yaw), Math.cos(c.yaw)], rr = [-f[1], f[0]], dust0 = tr.surf(c.surf).dust, slide = c.ground ? Math.max(c.drift ? 0.55 : 0, Math.min(1, c.slip * 2.2)) * Math.min(1, c.speed / 8) : 0;
        const SF = tr.surf(c.surf), sm = SF.smoke, dirty = SF.dirty == null ? 1 : SF.dirty, spl = tr.wet && !SPLASH[c.surf] && c.surf !== "puddle" ? SPLASH.wet : SPLASH[c.surf], spd = c.speed, pool = c.surf === "puddle" && c.ground ? WATER[(tr.waterAt(c.loc.s, c.loc.lat, tr.now) || {}).look] || WATER.water : null, v0 = o.v == null ? spd : o.v, push = Math.max(0, (spd - v0) / dt), dust = pool ? pool[0] : dust0; o.v = spd; o.acc = (o.acc || 0) + (push - (o.acc || 0)) * Math.min(1, 6 * dt);
        const kick = Math.min(1, o.acc / 9) * (spd < 11 ? 1 : 0.35), hard = c.ground ? Math.max(slide, kick, c.boosting ? 0.45 : 0) : 0, B = (sd, k) => [c.x - f[0] * (0.45 + (k || 0)) + rr[0] * 0.42 * sd, c.z - f[1] * (0.45 + (k || 0)) + rr[1] * 0.42 * sd];
        if (c.ground && spd > 1.5) {
          // 水たまり：速いほど高く広いしぶき。浮いている間は、左右へ水の幕が上がる
          if (pool) { o.wq = (o.wq || 0) + (spd * 3.2 + c.aq * 85) * dt * fx.dens; while (o.wq > 1) { o.wq--; const sd = Math.random() < 0.5 ? 1 : -1, k = Math.random(), [x, z] = B(sd, k * 0.4 - 0.5), up = 1.6 + (spd / 18) * 2.6 * Math.random() + c.aq * 2.4, l = 1.2 + (spd / 18) * 2.6 * k + c.aq * 3; fx.puff(x + rr[0] * sd * 0.2, c.y + 0.12, z + rr[1] * sd * 0.2, c.vx * 0.42 + rr[0] * sd * l, up, c.vz * 0.42 + rr[1] * sd * l, 0.16 + Math.random() * 0.16 + c.aq * 0.1, 0.75 + c.aq * 0.7, 0.32 + Math.random() * 0.26, pool[k < 0.6 ? 0 : 1], 0.62); } }
          // 1) 後ろに残る大きな煙
          o.q = (o.q || 0) + (Math.min(1, spd / 14) * 17 * sm + hard * 30 * Math.max(dirty, sm)) * dt;
          while (o.q > 1) { o.q--; const [x, z] = B(Math.random() < 0.5 ? 1 : -1, 0.15), k = 0.55 + hard * 0.75; fx.cloud(x, c.y + 0.18, z, c.vx * 0.12 + R() * 1.1, 0.5 + Math.random() * 0.6 + hard * 0.7, c.vz * 0.12 + R() * 1.1, 0.8 + hard * 0.55, 1.75 + hard * 1.5, 1.05 + Math.random() * 0.55 + hard * 0.6, dust, 0.33 * Math.min(1, sm) + hard * 0.26 * k); }
          // 2) 後輪がかき上げる砂：加速は真後ろへ、ドリフトは曲がる外側へ扇形に飛ぶ
          if (hard > 0.12 && sm > 0.35) { o.s = (o.s || 0) + hard * 95 * dt * fx.dens; const out = c.drift ? c.drift : 0; while (o.s > 1) { o.s--; const sd = Math.random() < 0.5 ? 1 : -1, [x, z] = B(sd), a = 3 + Math.random() * 4.5 * hard, l = -out * (2 + Math.random() * 4.5) + R() * 2.2; fx.puff(x, c.y + 0.1, z, c.vx * 0.35 - f[0] * a + rr[0] * l, 1.6 + Math.random() * 3.6 * hard, c.vz * 0.35 - f[1] * a + rr[1] * l, 0.13 + Math.random() * 0.1, 0.25, 0.35 + Math.random() * 0.25, dust, 0.75); if (Math.random() < 0.16) fx.stone(x, c.y + 0.1, z, c.vx * 0.3 - f[0] * a + rr[0] * l, 2 + Math.random() * 4 * hard, c.vz * 0.3 - f[1] * a + rr[1] * l, 0.05 + Math.random() * 0.08, dust, 0.7); } }
          // 3) 路面ごと：泥はねと、ちぎれた芝
          if (spl && spd > 4) { o.m = (o.m || 0) + spl[2] * (0.4 + hard) * dt * fx.dens; while (o.m > 1) { o.m--; const sd = Math.random() < 0.5 ? 1 : -1, [x, z] = B(sd); fx.stone(x, c.y + 0.1, z, c.vx * 0.35 + rr[0] * sd * (1 + Math.random() * 3.5) + R() * 2, 2.4 + Math.random() * 3.6, c.vz * 0.35 + rr[1] * sd * (1 + Math.random() * 3.5) + R() * 2, spl[3] * (0.6 + Math.random() * 0.8), spl[Math.random() * 2 | 0], 0.65); } }
          // 4) 波板：乗り越えるたびに両輪からポンと出る
          if (Math.abs(c.vy) > 1.1 && !(o.bp > 0)) { o.bp = 0.1; for (const sd of [1, -1]) { const [x, z] = B(sd); fx.cloud(x, c.y + 0.15, z, rr[0] * sd * 1.6 + c.vx * 0.15, 0.8, rr[1] * sd * 1.6 + c.vz * 0.15, 0.45, 1.6, 0.7, dust, 0.3); } } o.bp = (o.bp || 0) - dt;
        }
        if (c.boosting) for (const s of [-0.12, 0.12]) for (let i = 0; i < 2; i++) fx.puff(c.x - f[0] * (0.7 + i * 0.12) + rr[0] * s, c.y + 0.32, c.z - f[1] * (0.7 + i * 0.12) + rr[1] * s, c.vx * 0.7 - f[0] * 2, 0.1, c.vz * 0.7 - f[1] * 2, 0.24, -1.1, 0.16, Math.random() < 0.4 ? "#ffe9a0" : "#ff7a1c", 0.95, 4.5);
        // 電子装備の特性が効いているあいだ：削れる火花と煙・青い噴射・充電の光・傷ついた勢い
        if (c.burn) { if (Math.random() < dt * 26) fx.puff(c.x + R() * 0.6, c.y + 0.4, c.z + R() * 0.6, c.vx * 0.3 + R() * 4, 1.5 + Math.random() * 3, c.vz * 0.3 + R() * 4, 0.12, -0.15, 0.3, "#c070ff", 1, 5); if (Math.random() < dt * 16) fx.cloud(c.x, c.y + 0.6, c.z, c.vx * 0.2, 1.3, c.vz * 0.2, 0.5, 1.4, 0.7, "#4a4450", 0.4); }
        if (!c.ground && c.boosting && c.spec.thrust) for (const s of [-0.32, 0.32]) for (let i = 0; i < 2; i++) fx.puff(c.x - f[0] * (0.7 + i * 0.25) + rr[0] * s, c.y + 0.4, c.z - f[1] * (0.7 + i * 0.25) + rr[1] * s, c.vx * 0.55 - f[0] * 5, -0.8, c.vz * 0.55 - f[1] * 5, 0.32, -1.1, 0.2, Math.random() < 0.5 ? "#e8fbff" : "#40c0ff", 0.95, 5);
        if (c.wind > 0.55 && c.ground && Math.random() < dt * 60 * c.wind) { const sd = Math.random() < 0.5 ? 1 : -1; fx.puff(c.x - f[0] * 0.6 + rr[0] * sd * 0.5, c.y + 0.35 + Math.random() * 0.3, c.z - f[1] * 0.6 + rr[1] * sd * 0.5, c.vx * 0.25, 0.1, c.vz * 0.25, 0.1, -0.12, 0.3, "#a0e8ff", 0.8, 3); }
        if (c.regen > 4 && Math.random() < dt * 40) { const sd = Math.random() < 0.5 ? 1 : -1, [x, z] = B(sd); fx.puff(x, c.y + 0.2, z, c.vx * 0.7 + R() * 2, 1 + Math.random() * 2, c.vz * 0.7 + R() * 2, 0.13, -0.15, 0.3, "#60ff90", 1, 4.5); }
        if (c.spec.last && c.hp < 55 && c.dead <= 0 && c.speed > 6 && Math.random() < dt * (55 - c.hp) * 0.7) fx.puff(c.x - f[0] * 0.5 + R() * 0.8, c.y + 0.35, c.z - f[1] * 0.5 + R() * 0.8, c.vx * 0.35, 1.2 + Math.random() * 1.6, c.vz * 0.35, 0.2, -0.3, 0.35, Math.random() < 0.5 ? "#ff4a30" : "#ffd040", 1, 4);
        // タイヤ痕
        const al = c.ground ? 0.1 + slide * 0.42 + (o.brk ? 0.2 : 0) : 0, w = 0.085;
        for (const [k, sd] of [[0, 1], [1, -1]]) { const x = c.x - f[0] * 0.4 + rr[0] * 0.38 * sd, z = c.z - f[1] * 0.4 + rr[1] * 0.38 * sd, last = o["w" + k]; if (!al || c.speed < 0.6) { o["w" + k] = null; continue; } if (last && Math.hypot(x - last[0], z - last[2]) < 0.35) continue; const L = tr.locate(x, z, c.loc.i, o.tmp || (o.tmp = {})), y = tr.height(L.s, L.lat) + 0.025, now = [x, y, z, al]; if (last) { const i = sh * 12, a = [last, now]; a.forEach((q, j) => { sp.set([q[0] + rr[0] * w, q[1], q[2] + rr[1] * w, q[0] - rr[0] * w, q[1], q[2] - rr[1] * w], i + j * 6); sa[sh * 4 + j * 2] = sa[sh * 4 + j * 2 + 1] = q[3]; }); sh = (sh + 1) % SK; sg.attributes.position.needsUpdate = sg.attributes.al.needsUpdate = true; } o["w" + k] = now; }
      },
      update(dt) {
        for (let i = 0; i < N; i++) { const p = P[i]; if (p.life > 0) { p.life -= dt; const t = Math.max(0, p.life / p.max); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const dr = Math.exp(-2.2 * dt); p.vx *= dr; p.vz *= dr; p.vy *= dr; p.size = Math.max(0, p.size + p.grow * dt); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; siz[i] = p.size; col[i * 4] = p.r; col[i * 4 + 1] = p.g; col[i * 4 + 2] = p.b; col[i * 4 + 3] = p.a * (p.hot ? 1 : t * Math.min(1, (1 - t) * 8)); } else siz[i] = 0; }
        for (let i = 0; i < DN; i++) { const p = Dq[i]; if (p.life > 0) { p.life -= dt; const t = Math.max(0, p.life / p.max), dr = Math.exp(-1.9 * dt); p.vx = p.vx * dr + 0.55 * dt; p.vz = p.vz * dr - 0.3 * dt; p.vy *= Math.exp(-1.5 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt * (0.4 + t); p.ro += p.vr * dt; dp[i * 3] = p.x; dp[i * 3 + 1] = p.y + p.size * 0.18; dp[i * 3 + 2] = p.z; dd[i * 3] = p.size; dd[i * 3 + 1] = p.ro; dc[i * 4] = p.r; dc[i * 4 + 1] = p.g; dc[i * 4 + 2] = p.b; dc[i * 4 + 3] = p.a * Math.min(1, (1 - t) * 7) * t ** 0.8; } else dd[i * 3] = 0; }
        dg.attributes.position.needsUpdate = dg.attributes.tint.needsUpdate = dg.attributes.dat.needsUpdate = true;
        g.attributes.position.needsUpdate = g.attributes.tint.needsUpdate = g.attributes.size.needsUpdate = true;
        for (let i = 0; i < K; i++) { const p = Q[i]; if (p.life > 0) { p.life -= dt; p.vy -= 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.fl) { p.y = p.fl; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; } p.r += dt * 9; D.position.set(p.x, p.y, p.z); D.rotation.set(p.r, p.r * 0.7, 0); D.scale.setScalar(p.s * Math.min(1, p.life * 5)); } else D.scale.setScalar(0); D.updateMatrix(); cubes.setMatrixAt(i, D.matrix); } cubes.instanceMatrix.needsUpdate = true;
      },
    };
    return fx;
  };
})(window.GAME);
