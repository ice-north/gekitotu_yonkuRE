// src/render/stage3d.js - バトルの舞台（HD-2D）：ドット絵の床・壁・岩を立体の箱庭に置き、斜めのカメラ・本物の光と影で見せる
//   計算（battle/arena.js）には触らない。読むのは R（いまの状態）と R.ev（起きたこと）だけ。できた絵は今までの2Dの画面に貼る
//   座標：計算側の (x, y) ドット → 立体の (x/40, 高さ, y/40)
(function (G) {
  const A = G.ARENA, U = 1 / A.T, KEY = "gekitotu.look", TAU = Math.PI * 2; let opt = { fx: 2, q: "auto" };
  try { const q = JSON.parse(localStorage.getItem(KEY)); if (q) opt = { fx: [0, 1, 2].includes(q.fx) ? q.fx : 2, q: ["auto", "high", "mid", "low"].includes(q.q) ? q.q : "auto" }; } catch (e) { /* 既定 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(opt)); } catch (e) { /* 保存できなくても続ける */ } }, calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LV = { high: [1, 2048, true], mid: [0.75, 1024, true], low: [0.55, 1024, false] }; let lv = "high", slow = 0, fpsN = 0, fpsT = 0;
  let T, R3 = null, dead = false, scene, cam, post, sun, hemi, glowTex, puffTex, world = null, forTrack = null; const V = {};
  let sd = 3; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);      // 見た目だけの乱数（計算側の乱数を使わない）
  const tex = (w, h, f, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); f(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

  function boot() {
    if (R3 || dead) return !dead; T = window.THREE; if (!T || !G.makePost) { dead = true; return false; }
    try { const c = document.createElement("canvas"); R3 = new T.WebGLRenderer({ canvas: c, antialias: false, powerPreference: "high-performance" }); } catch (e) { dead = true; return false; }
    R3.domElement.addEventListener("webglcontextlost", () => { dead = true; });
    R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFSoftShadowMap; R3.outputColorSpace = T.LinearSRGBColorSpace; R3.setPixelRatio(1); R3.info.autoReset = false; post = G.makePost(R3, "pixel"); post.fin.uniforms.tilt.value = 1; post.fin.uniforms.focus.value = 0.5;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(30, 4 / 3, 1, 120); hemi = new T.HemisphereLight("#fff", "#888", 1); sun = new T.DirectionalLight("#fff", 1); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 2, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.025; scene.add(hemi, sun, sun.target);
    // ドットのままの、ふわっとした光と煙の絵
    glowTex = tex(64, 64, (x) => { for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const d = Math.hypot(i - 31.5, j - 31.5) / 32, a = Math.max(0, 1 - d) ** 2; x.fillStyle = `rgba(255,255,255,${a})`; x.fillRect(i, j, 1, 1); } });
    puffTex = tex(16, 16, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const d = Math.hypot(i - 7.5, j - 7.5) + Math.sin(i * 1.7) * 0.6 + Math.sin(j * 2.3) * 0.6; if (d < 7.2) { x.fillStyle = `rgba(255,255,255,${d < 4.6 ? 1 : d < 6 ? 0.75 : 0.4})`; x.fillRect(i, j, 1, 1); } } }); puffTex.minFilter = T.NearestFilter;
    parts(); lamps(); size(); return true;
  }
  function size() { const q = LV[lv]; R3.setSize(Math.round(G.W * q[0]), Math.round(G.H * q[0]), false); post.size(R3.domElement.width, R3.domElement.height); if (sun.shadow.mapSize.x !== q[1]) { sun.shadow.mapSize.set(q[1], q[1]); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } if (puffs) puffs.mat.uniforms.px.value = R3.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360); }

  // ===== 粒：かけら（影のつく立方体）・火花（光る立方体）・煙（ドットの丸）・光 =====
  const eye = [0, 0]; let bits, sparks, puffs, glows; const NB = 1500, NS = 1500, NP = 900, NG = 220;
  function parts() {
    const box = new T.BoxGeometry(1, 1, 1), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), Sc = new T.Vector3(), Cc = new T.Color();
    const cubes = (n, mat, shadow) => { const m = new T.InstancedMesh(box, mat, n); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, Cc.set("#fff")); m.instanceColor.setUsage(T.DynamicDrawUsage); m.count = 0; scene.add(m); const l = [];
      return { l, add(o) { if (l.length >= n) l.shift(); l.push(o); }, step(dt) { for (let i = l.length; i--;) { const p = l[i]; p.t += dt; if (p.t > p.life) { l[i] = l[l.length - 1]; l.pop(); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.s * 0.5 && p.vy < 0) { p.y = p.s * 0.5; p.vy *= -p.b; p.vx *= 0.62; p.vz *= 0.62; p.w *= 0.6; if (p.b === 0) p.vy = 0; } } let k = 0; for (const p of l) { const f = Math.min(1, (p.life - p.t) / (p.life * 0.35)), a = p.s * f; if (p.line) { const v = Math.hypot(p.vx, p.vy, p.vz) || 1; Q.setFromUnitVectors(P.set(1, 0, 0), Sc.set(p.vx / v, p.vy / v, p.vz / v)); Sc.set(a + v * 0.028, a, a); } else { Q.setFromEuler(E.set(p.a + p.w * p.t, p.a * 2 + p.w * p.t * 0.7, 0)); Sc.set(a, a, a); } M.compose(P.set(p.x, p.y, p.z), Q, Sc); m.setMatrixAt(k, M); m.setColorAt(k++, Cc.copy(p.c).multiplyScalar(p.hot ? 1 + p.hot * f : 1)); } m.count = k; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }; };
    bits = cubes(NB, new T.MeshLambertMaterial(), true); sparks = cubes(NS, new T.MeshBasicMaterial(), false);
    const cloud = (n, map, blend) => { const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), siz = new Float32Array(n); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("tint", new T.BufferAttribute(col, 4)); g.setAttribute("siz", new T.BufferAttribute(siz, 1)); g.setDrawRange(0, 0);
      const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { map: { value: map }, px: { value: 600 } }, vertexShader: "attribute vec4 tint; attribute float siz; uniform float px; varying vec4 c; void main(){ c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(400., siz * px / -p.z); }", fragmentShader: "uniform sampler2D map; varying vec4 c; void main(){ vec4 q = texture2D(map, gl_PointCoord); if (q.a < .05) discard; gl_FragColor = vec4(c.rgb, c.a * q.a); }" });
      const m = new T.Points(g, mat); m.frustumCulled = false; m.renderOrder = blend === T.AdditiveBlending ? 5 : 4; scene.add(m); const l = [];
      return { l, mat, add(o) { if (l.length >= n) l.shift(); l.push(o); }, step(dt) { let k = 0; for (let i = 0; i < l.length; i++) { const p = l[i]; p.t += dt; if (p.t > p.life) continue; l[k] = p; const f = p.t / p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy *= d; pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; siz[k] = p.s + p.grow * f; let a = p.a * (f < 0.1 ? f * 10 : 1) * (1 - f) ** 0.8; if (blend === T.NormalBlending && p.k <= 1) { const q = Math.hypot(p.x - eye[0], (p.z - eye[1]) * 0.8 - 0.2); if (q < 1.3) a *= 0.12 + 0.88 * (q / 1.3) ** 2; } /* 自分の車のまわりは煙を薄くして、いつも見えるように */ col[k * 4] = p.c.r * p.k; col[k * 4 + 1] = p.c.g * p.k; col[k * 4 + 2] = p.c.b * p.k; col[k * 4 + 3] = a; k++; } l.length = k; g.setDrawRange(0, k); for (const n of ["position", "tint", "siz"]) g.attributes[n].needsUpdate = true; } }; };
    puffs = cloud(NP, puffTex, T.NormalBlending); glows = cloud(NG, glowTex, T.AdditiveBlending);
  }
  const colors = {}, C = (s) => colors[s] || (colors[s] = new T.Color(s));
  const bit = (x, y, z, vx, vy, vz, s, c, life, o) => bits.add(Object.assign({ x, y, z, vx, vy, vz, s, c: C(c), life, t: 0, g: 16, b: 0.42, w: rr(-14, 14), a: rr(0, 6) }, o));
  const spark = (x, y, z, vx, vy, vz, s, c, life, o) => sparks.add(Object.assign({ x, y, z, vx, vy, vz, s, c: C(c), life, t: 0, g: 13, b: 0.3, w: 0, a: 0, line: true, hot: 2.4 }, o));
  const puff = (x, y, z, vx, vy, vz, s, grow, c, a, life, o) => puffs.add(Object.assign({ x, y, z, vx, vy, vz, s, grow, c: C(c), a, life, t: 0, k: 1, drag: 1.6 }, o));
  const glow = (x, y, z, s, grow, c, a, life, k) => glows.add({ x, y, z, vx: 0, vy: 0, vz: 0, s, grow, c: C(c), a, life, t: 0, k: k || 1.4, drag: 0 });

  // ===== 動く光：同時に7つまで。まわりの床や車を実際に照らす =====
  const L = []; let lastFlash = -9;
  function lamps() { for (let i = 0; i < 7; i++) { const l = new T.PointLight("#fff", 0, 9, 1.7); l.position.y = -50; scene.add(l); L.push({ l, p: 0, t: 1, life: 1 }); } }
  function lit(x, y, z, c, p, life, far) { let b = L[0]; for (const q of L) { const v = q.p * (1 - q.t / q.life); if (v < b.p * (1 - b.t / b.life)) b = q; } if (p < b.p * (1 - b.t / b.life)) return; b.l.position.set(x, y, z); b.l.color.set(c); b.l.distance = far || 8; b.p = p; b.t = 0; b.life = life; b.l.intensity = p; }

  // ===== 舞台を組み立てる（中身は world3d.js と scenery3d.js） =====
  function build(R) {
    const M = R.track.map, S = G.scenery3d[M.id]; if (world) { scene.remove(world.root); world.dispose(); } forTrack = R.track; sd = 77 + M.id;
    scene.background = new T.Color(S.sky); scene.fog = new T.Fog(S.sky, 27, 46); hemi.color.set(S.hemi[0]); hemi.groundColor.set(M.theme.road[1]); hemi.intensity = S.hemi[1]; sun.color.set(S.sun[0]); sun.intensity = S.sun[1]; sunAt = S.sun[2]; Object.assign(DUST, DUST0, S.dust);
    world = G.world3d(R, { U, V, tex, rr, rnd, puff, spark, bit, glow, lit }); scene.add(world.root); marks.clear(); marks.m.material.color.set(S.mark[0]); marks.m.material.opacity = S.mark[1];
  }
  let sunAt = [-15, 17, 5];

  // ===== タイヤ痕：床の上に、細い四角を順番に置いていく =====
  const marks = { n: 1600, i: 0, m: null, clear() { if (!this.m) { const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: "#1c0e06", transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), this.n); this.m.frustumCulled = false; this.m.renderOrder = 1; scene.add(this.m); this.o = new T.Object3D(); } this.o.scale.set(0, 0, 0); this.o.updateMatrix(); for (let i = 0; i < this.n; i++) this.m.setMatrixAt(i, this.o.matrix); this.m.instanceMatrix.needsUpdate = true; this.i = 0; }, add(x0, z0, x1, z1, w) { const l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.02 || l > 1) return; const o = this.o; o.position.set((x0 + x1) / 2, 0.008, (z0 + z1) / 2); o.rotation.set(0, Math.atan2(x1 - x0, z1 - z0), 0); o.scale.set(w, 1, l + 0.03); o.updateMatrix(); this.m.setMatrixAt(this.i, o.matrix); this.i = (this.i + 1) % this.n; this.m.instanceMatrix.needsUpdate = true; } };

  // ===== 車 =====
  const cars = new Map(), wrecks = [], tyres = []; let shake = 0, punch = 0, kick = 0, time = 0, combo = 0;
  function drop(c, v) { scene.remove(v.root); v.dispose(); cars.delete(c); }
  function carView(c) { let v = cars.get(c); if (v) return v; v = G.cars3d.make(c.carIdx, c.colorIdx); if (!v) return null; scene.add(v.root); Object.assign(v, { roll: 0, vr: 0, pitch: 0, vp: 0, hop: 0, vh: 0, pa: c.angle, spin: 0, wx: null, em: 0, hp: c.hp }); cars.set(c, v); return v; }
  const DUST0 = { road: ["#e0b878", "#c89858", "#f0d0a0"], offroad: ["#7c5430", "#5c3c1c", "#9c7040"], ice: ["#e8f8ff", "#a8e0f8", "#ffffff"], lava: ["#ffb040", "#ff6020", "#fff0a0"], air: ["#ffffff", "#ffffff", "#ffffff"] }, DUST = Object.assign({}, DUST0);
  function drive(c, v, R, dt, P) {
    const t = R.track, me = c === R.me, x = c.x * U, z = c.y * U, sp = Math.hypot(c.vx, c.vy), k = Math.min(1, c.speed / 3.4), fx = Math.cos(c.angle), fz = Math.sin(c.angle), da = Math.atan2(Math.sin(c.angle - v.pa), Math.cos(c.angle - v.pa)); v.pa = c.angle;
    // 車体のばね：急に曲がると大きく傾いて、内側のタイヤが浮く
    const amp = [0.5, 1, 1.5][opt.fx]; v.turn = (v.turn || 0) * Math.exp(-9 * dt) + da * 0.9; v.vr += ((-Math.max(-1, Math.min(1, v.turn * 0.55)) * 0.36 * amp * k - v.roll) * 190 - v.vr * 11) * dt; v.roll += v.vr * dt; const want = c.dashTime > 0 ? 0.24 : c.ctrl.brake && c.speed > 0.5 ? -0.13 : c.ctrl.accel && c.speed < c.maxSpeed ? 0.07 : 0; v.vp += ((want * amp - v.pitch) * 170 - v.vp * 12) * dt; v.pitch += v.vp * dt;
    v.vh -= 26 * dt; v.hop += v.vh * dt; if (v.hop < 0) { v.hop = 0; v.vh = v.vh < -2 ? -v.vh * 0.3 : 0; } const s = t.surface(c), rough = s === "offroad" ? 0.05 : 0.022; if (v.hop === 0 && c.speed > 1 && rnd() < dt * 14) v.vh = rr(0.3, 1) * rough * 34 * amp;
    v.root.position.set(x, v.hop + (c.body.z || 0) * U, z); v.root.rotation.y = G.cars3d.yaw(c.angle); v.lean.rotation.set(v.pitch, 0, v.roll); v.lean.position.y = Math.abs(Math.sin(v.roll)) * 0.24;
    v.spin += c.speed * U * 60 * dt / 0.17; for (const w of v.wheels) { w.m.rotation.x = -v.spin; if (w.w.front) w.st.rotation.y = -Math.max(-0.5, Math.min(0.5, v.turn * 1.4)); }
    // 点滅・光り方
    v.em *= Math.exp(-9 * dt); if (c.hp < v.hp - 0.5) v.em = Math.max(v.em, 1); v.hp = c.hp; const hue = (R.time * 5 % 360) / 360; if (c.star > 0) { v.mat.emissive.setHSL(hue, 1, 0.5); v.mat.emissiveIntensity = 0.75; if (rnd() < dt * 40) spark(x + rr(-0.4, 0.4), 0.3, z + rr(-0.4, 0.4), 0, rr(1, 3), 0, 0.05, ["#ff5050", "#ffe050", "#50ff90", "#50b0ff"][rnd() * 4 | 0], 0.6, { g: 2 }); if (me) lit(x, 0.9, z, "#fff0c0", 3, 0.12, 5); } else { v.mat.emissive.set("#ffffff"); v.mat.emissiveIntensity = v.em * 0.8; } v.root.visible = !(c.invincible > 6 && !me && c.type == null && (R.time >> 2) % 2);
    if (c.countdown || R.countdown > 0 && !me) return;
    // 足もと：砂の柱・泥はね・タイヤ痕。速いほど、すべるほど多い
    const side = Math.abs(-Math.sin(c.angle) * c.vx + Math.cos(c.angle) * c.vy), slip = Math.min(1, side / 1.6 + Math.min(1, Math.abs(v.turn) * 1.3) * k), bx = x - fx * 0.42, bz = z - fz * 0.42, D = DUST[s] || DUST.road, on = v.hop < 0.05 && c.speed > 0.6, m = P * (me ? 1 : 0.5);
    if (on) {
      const wx = [bx - fz * 0.27, bz + fx * 0.27, bx + fz * 0.27, bz - fx * 0.27]; if (v.wx) { const w = slip > 0.3 ? 0.13 : 0.085; marks.add(v.wx[0], v.wx[1], wx[0], wx[1], w); marks.add(v.wx[2], v.wx[3], wx[2], wx[3], w); } v.wx = wx;
      let q = (k * 16 + slip * 46 + (c.dashTime > 0 ? 80 : 0)) * m * dt; while (rnd() < q--) { const e = rnd() < 0.5 ? 0 : 2; puff(wx[e] + rr(-0.06, 0.06), 0.1, wx[e + 1] + rr(-0.06, 0.06), -fx * rr(0.4, 2) + rr(-0.4, 0.4), rr(0.5, 1.6 + slip), -fz * rr(0.4, 2) + rr(-0.4, 0.4), rr(0.16, 0.34), rr(0.5, 1.1), D[rnd() * 3 | 0], 0.62, rr(0.5, 1.2)); }
      q = (k * 14 + slip * 60) * m * dt * (s === "offroad" ? 1.8 : 1); while (rnd() < q--) { const e = rnd() < 0.5 ? 0 : 2, u = Math.sign(da || rnd() - 0.5); bit(wx[e], 0.08, wx[e + 1], -fx * rr(1, 4) - fz * u * slip * rr(0, 3), rr(1.4, 3.6 + slip * 2), -fz * rr(1, 4) + fx * u * slip * rr(0, 3), rr(0.03, 0.085), D[rnd() * 3 | 0], rr(0.4, 0.9), { b: 0.2 }); }
      if (slip > (world.S.sparky ? 0.3 : 0.55) && s !== "ice" && rnd() < dt * 50 * (world.S.sparky || 1) * m) spark(wx[0], 0.05, wx[1], -fx * 3 + rr(-1, 1), rr(1, 3), -fz * 3 + rr(-1, 1), 0.035, "#ffc850", 0.35);
    } else v.wx = null;
    // 炎：アクセル全開・ダッシュ・ターボ
    const hot = c.dashTime > 0 ? 1 : c.turbo > 0 ? 0.8 : me && c.pad && c.pad.gas && !c.pad.brake && c.speed > c.maxSpeed ? 0.45 : 0; if (hot && R.countdown <= 0) { for (let q = 90 * hot * dt * P + rnd(); q >= 1; q--) { puff(bx, 0.22, bz, -fx * rr(2, 5) + rr(-0.3, 0.3), rr(0, 0.8), -fz * rr(2, 5) + rr(-0.3, 0.3), rr(0.14, 0.28), -0.1, ["#fff2a0", "#ffb030", "#ff5a18"][rnd() * 3 | 0], 0.95, rr(0.12, 0.3), { k: 1.5, drag: 3 }); } glow(bx - fx * 0.25, 0.25, bz - fz * 0.25, 0.7 * hot + rr(0, 0.3), 0, "#ff8028", 0.4, 0.06, 1); if (me || rnd() < 0.3) lit(bx, 0.7, bz, "#ff8a30", 3.4 * hot, 0.1, 4); }
    if (c.dashTime > 0 && !v.dash) { boomRing(x, z, "#fff4d0", 0.4, 2.6); for (let i = 0; i < 26 * P; i++) { const a = rnd() * TAU; puff(x + Math.cos(a) * 0.3, 0.1, z + Math.sin(a) * 0.3, Math.cos(a) * rr(1.5, 4), rr(0.2, 1), Math.sin(a) * rr(1.5, 4), 0.3, 0.9, D[0], 0.55, rr(0.4, 0.8)); } if (me) punch = Math.max(punch, 0.7); v.vh = 2.2; } v.dash = c.dashTime > 0;
    if (v.dash && R.time % 2 === 0) trail(c, v);
    if (c.hp < 35 && rnd() < dt * (c.hp < 18 ? 34 : 16)) puff(x + rr(-0.1, 0.1), 0.45, z + rr(-0.1, 0.1), rr(-0.3, 0.3), rr(0.9, 1.8), rr(-0.3, 0.3), 0.18, 0.7, c.hp < 18 ? "#282428" : "#686068", 0.6, 1);
  }
  // 残像：同じ形の、光る影絵
  const ghosts = []; function trail(c, v) { const q = G.cars3d.geo(c.carIdx, c.colorIdx), m = new T.Mesh(q.body, new T.MeshBasicMaterial({ color: G.BODY_COLORS[c.colorIdx].color, transparent: true, opacity: 0.4, depthWrite: false, blending: T.AdditiveBlending })); m.position.copy(v.root.position); m.rotation.y = v.root.rotation.y; scene.add(m); ghosts.push({ m, t: 0 }); }
  // 地面を走る輪
  const rings = []; let ringGeo = null; function boomRing(x, z, c, life, r, y) { ringGeo = ringGeo || new T.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2); const m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, y || 0.05, z); m.renderOrder = 3; scene.add(m); rings.push({ m, t: 0, life, r }); }

  // ===== 起きたこと =====
  const FXM = () => [0.45, 1, 1.7][opt.fx];
  const flash = (x, y, z, s, c) => { if (calm()) return; const ok = time - lastFlash > 0.34; if (s > 3) { if (!ok) s = 2; else lastFlash = time; } glow(x, y, z, s, s * 0.6, c, 0.8, 0.13, 1.3); };
  function hit(x, y, k) { const X = x * U, Z = y * U, n = FXM(); for (let i = 0; i < (10 + 20 * k) * n; i++) { const a = rnd() * TAU, v = rr(2, 5 + k * 4); spark(X, 0.3, Z, Math.cos(a) * v, rr(1, 5 + k * 2), Math.sin(a) * v, rr(0.03, 0.06), ["#fff8c0", "#ffd040", "#ff9020"][rnd() * 3 | 0], rr(0.25, 0.6)); } flash(X, 0.4, Z, 0.6 + k * 0.6, "#ffe0a0"); lit(X, 1, Z, "#ffb050", 4 + k * 4, 0.22, 6); boomRing(X, Z, "#fff0c0", 0.28, 0.8 + k * 0.7, 0.3); }
  function boom(X, Y, Z, k, col) {
    const n = FXM(); flash(X, Y + 0.4, Z, 2 * k, "#ffc070"); lit(X, Y + 1.5, Z, "#ff8a30", 15 * k, 0.6, 9); boomRing(X, Z, "#ffe0a0", 0.5, 3.4 * k); boomRing(X, Z, "#ffffff", 0.3, 2.2 * k, 0.2);
    for (let i = 0; i < 34 * k * n; i++) { const a = rnd() * TAU, v = rr(0.5, 4.4) * k; puff(X, Y + 0.3, Z, Math.cos(a) * v, rr(0.6, 4), Math.sin(a) * v, rr(0.4, 0.8) * k, rr(0.3, 1.2), ["#fff4b0", "#ffb838", "#ff6a1c", "#e03a10"][rnd() * 4 | 0], 0.95, rr(0.25, 0.6), { k: 1.35, drag: 3.4 }); }
    for (let i = 0; i < 20 * k * n; i++) { const a = rnd() * TAU, v = rr(0.2, 1.6); puff(X + Math.cos(a) * 0.3, Y + 0.4, Z + Math.sin(a) * 0.3, Math.cos(a) * v, rr(0.8, 2.6), Math.sin(a) * v, rr(0.5, 0.9) * k, rr(0.9, 1.9) * k, ["#38302c", "#524640", "#241e1c"][rnd() * 3 | 0], 0.7, rr(0.8, 1.9), { drag: 1.2 }); }
    for (let i = 0; i < 40 * k * n; i++) { const a = rnd() * TAU, v = rr(2, 9) * k; spark(X, Y + 0.3, Z, Math.cos(a) * v, rr(2, 9), Math.sin(a) * v, rr(0.035, 0.075), ["#fff8c0", "#ffc040", "#ff7020"][rnd() * 3 | 0], rr(0.4, 1)); }
    for (let i = 0; i < 26 * k * n; i++) { const a = rnd() * TAU, v = rr(1, 6); bit(X, Y + 0.3, Z, Math.cos(a) * v, rr(3, 9), Math.sin(a) * v, rr(0.06, 0.17), i % 3 ? col || "#c8a060" : ["#c0c0cc", "#38383e"][i & 1], rr(0.8, 1.6)); }
  }
  function events(R) {
    for (const e of R.ev) { const X = e.x * U, Z = e.y * U; if (e.k === "prop") { const c = world.S.props[e.kind].c, vx = e.vx * U * 60, vz = e.vy * U * 60, n = (10 + 8 * FXM()); for (let i = 0; i < n; i++) bit(X + rr(-0.15, 0.15), rr(0.1, 0.4), Z + rr(-0.15, 0.15), vx * rr(0.5, 1.4) + rr(-2, 2), rr(2, 6.5), vz * rr(0.5, 1.4) + rr(-2, 2), rr(0.06, 0.17), c[i % 3], rr(0.7, 1.4)); for (let i = 0; i < 4; i++) puff(X, 0.2, Z, rr(-1, 1), rr(0.3, 1), rr(-1, 1), 0.3, 0.6, DUST.road[2], 0.5, 0.5); } else if (e.k === "blast") { boom(X, 0.1, Z, 1.35, "#d82c20"); shake = Math.max(shake, 0.5); punch = Math.max(punch, 0.4); } }
    R.ev.length = 0;
  }
  // 壊れた車：きりもみしながら宙へ飛び、はずんでから大爆発。タイヤは転がっていく
  function wreck(c, v, R) {
    cars.delete(c); const kx = c.kbx * U * 60 * 0.75 + c.vx * U * 20, kz = c.kby * U * 60 * 0.75 + c.vy * U * 20, kl = Math.hypot(kx, kz) || 1, cap = Math.min(1, 6.5 / kl), h = [4, 6.5, 8.5][opt.fx] * (c.boss ? 0.85 : 1); wrecks.push({ v, x: c.x * U, y: 0.1, z: c.y * U, vx: kx * cap, vy: h, vz: kz * cap, r: [rr(-13, 13), rr(-5, 5), rr(-13, 13)], t: 0, n: 0, col: G.BODY_COLORS[c.colorIdx].color, big: c.boss ? 1.5 : 1 });
    v.wheels.forEach((w, i) => { if (i % 2 && opt.fx < 1) return; const a = rnd() * TAU; w.st.parent.remove(w.st); scene.add(w.st); w.st.position.set(c.x * U, 0.4, c.y * U); w.st.rotation.set(0, a, 0); tyres.push({ w, x: c.x * U, y: 0.4, z: c.y * U, vx: -Math.sin(a) * rr(2, 5), vz: -Math.cos(a) * rr(2, 5), vy: rr(4, 8), t: 0 }); });
    const X = c.x * U, Z = c.y * U; hit(c.x, c.y, 1.6); boom(X, 0.1, Z, 0.6, G.BODY_COLORS[c.colorIdx].color); shake = Math.max(shake, 0.42); if (R.combo >= 2) { combo = Math.min(1, combo + 0.25 + R.combo * 0.04); punch = Math.max(punch, Math.min(1, 0.25 + R.combo * 0.09)); }
  }
  function flying(R, dt) {
    for (let i = wrecks.length; i--;) { const w = wrecks[i], o = w.v; w.t += dt; w.vy -= 17 * dt; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; const sol = R.track.isSolid(w.x / U, w.z / U); if (sol && w.y < 0.8) { w.vx *= -0.5; w.vz *= -0.5; w.x += w.vx * dt * 2; w.z += w.vz * dt * 2; }
      o.root.position.set(w.x, w.y + 0.2, w.z); o.root.rotation.x += w.r[0] * dt; o.root.rotation.y += w.r[1] * dt; o.root.rotation.z += w.r[2] * dt; o.mat.color.setScalar(0.45); o.mat.emissive.set("#ff5a18"); o.mat.emissiveIntensity = 0.5; o.root.visible = true; if (rnd() < dt * 60) puff(w.x, w.y + 0.2, w.z, 0, 0.6, 0, 0.3, 0.7, rnd() < 0.4 ? "#ff8a28" : "#3a3230", 0.8, rr(0.4, 0.8), rnd() < 0.4 ? { k: 2 } : null);
      if (w.y < 0 && w.vy < 0) { w.y = 0; if (w.n++ < 1 && opt.fx) { w.vy *= -0.42; w.vx *= 0.6; w.vz *= 0.6; for (let k = 0; k < 10; k++) puff(w.x, 0.1, w.z, rr(-2, 2), rr(0.3, 1), rr(-2, 2), 0.3, 0.8, DUST.road[0], 0.6, 0.6); shake = Math.max(shake, 0.16); } else { boom(w.x, 0.05, w.z, 1.15 * w.big, w.col); const d = Math.hypot(w.x - R.me.x * U, w.z - R.me.y * U); shake = Math.max(shake, 0.55 * Math.max(0, 1 - d / 14)); if (R.snd && d < 11) G.sound.se("destroy", 0.9); scene.remove(o.root); o.dispose(); wrecks.splice(i, 1); } } }
    for (let i = tyres.length; i--;) { const w = tyres[i]; w.t += dt; w.vy -= 17 * dt; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; const r = w.w.w.r; if (w.y < r) { w.y = r; w.vy = w.vy < -1.5 ? -w.vy * 0.5 : 0; w.vx *= Math.exp(-0.7 * dt); w.vz *= Math.exp(-0.7 * dt); } if (R.track.isSolid(w.x / U, w.z / U) && w.y < 0.7) { w.vx *= -0.6; w.vz *= -0.6; } const s = w.w.st; s.position.set(w.x, w.y, w.z); s.rotation.y = Math.atan2(-w.vx, -w.vz); w.w.m.rotation.x -= Math.hypot(w.vx, w.vz) * dt / r; if (w.t > 2.6) s.scale.setScalar(Math.max(0.01, 1 - (w.t - 2.6) * 2.5)); if (w.t > 3) { scene.remove(s); tyres.splice(i, 1); } }
    for (let i = ghosts.length; i--;) { const g = ghosts[i]; g.t += dt; g.m.material.opacity = 0.4 * (1 - g.t / 0.28); if (g.t > 0.28) { scene.remove(g.m); g.m.material.dispose(); ghosts.splice(i, 1); } }
    for (let i = rings.length; i--;) { const g = rings[i], f = (g.t += dt) / g.life; if (f >= 1) { scene.remove(g.m); g.m.material.dispose(); rings.splice(i, 1); continue; } const s = g.r * (1 - (1 - f) ** 3); g.m.scale.set(s, 1, s); g.m.material.opacity = (1 - f) * 0.9; }
  }
  function clear() { for (const [c, v] of [...cars]) drop(c, v); for (const w of wrecks) { scene.remove(w.v.root); w.v.dispose(); } for (const w of tyres) scene.remove(w.w.st); for (const g of ghosts.concat(rings)) { scene.remove(g.m); g.m.material.dispose(); } wrecks.length = tyres.length = ghosts.length = rings.length = 0; for (const p of [bits, sparks, puffs, glows]) p.l.length = 0; shake = punch = kick = combo = 0; for (const q of L) { q.p = 0; q.l.intensity = 0; } V.ok = false; }

  // ===== カメラ：斜め上から。向きは固定なので、上を押せば画面の上へ進む =====
  const EL = 0.84, DIST = 18.6; let W2 = null;
  function camera(R, dt) {
    V.snd = !!R.snd; const m = R.me, cx = V.x = m.x * U, cz = V.z = m.y * U; V.ok = true;      // 自分の車を、いつも画面の真ん中に置く（向きや速さでずらさない）
    shake *= Math.exp(-6 * dt); punch *= Math.exp(-4.5 * dt); const amp = calm() ? 0 : [0.35, 0.8, 1.25][opt.fx], j = () => (rnd() - 0.5) * shake * amp, d = DIST - punch * amp * 2.4 + 0.9; cam.position.set(cx + j(), Math.sin(EL) * d + j(), cz + Math.cos(EL) * d + j()); cam.up.set(Math.sin(j() * 0.12), 1, 0); cam.lookAt(cx + j() * 0.4, 0, cz); cam.updateMatrixWorld(); const g = 30 / 1024 * 4, sx = Math.round(cx / g) * g, sz = Math.round(cz / g) * g; sun.position.set(sx + sunAt[0], sunAt[1], sz + sunAt[2]); sun.target.position.set(sx, 0, sz);
  }
  // 計算側の位置 → 画面の位置（1200×900）
  function proj(x, y, h) { W2 = W2 || new T.Vector3(); W2.set(x * U, h || 0, y * U).project(cam); return [(W2.x + 1) / 2 * G.W, (1 - W2.y) / 2 * G.H]; }

  // 夜の灯りと、ビルを透かす処理
  function night(R, dt) {
    const w = world, me = R.me; if (w.beams.length) {
      const E = [me].concat(R.enemies()); w.beams.forEach((l, i) => { const c = E[i]; if (!c || c.crashed > 0) { l.intensity = 0; return; } const fx = Math.cos(c.angle), fz = Math.sin(c.angle), x = c.x * U, z = c.y * U; l.intensity = i ? 13 : 30; l.position.set(x + fx * 0.3, 0.75, z + fz * 0.3); l.target.position.set(x + fx * 4, 0, z + fz * 4); l.target.updateMatrixWorld(); if (rnd() < dt * 26) for (const s of [-1, 1]) glow(x + fx * 0.46 - fz * 0.16 * s, 0.3, z + fz * 0.46 + fx * 0.16 * s, 0.6, 0, "#fff0b0", 0.5, 0.08, 1.2); });
      const q = w.lampAt.slice().sort((a, b) => Math.hypot(a[0] - V.x, a[2] - V.z) - Math.hypot(b[0] - V.x, b[2] - V.z)); w.near.forEach((l, i) => { l.position.set(...q[i]); l.intensity = 11; });
    }
    if (w.builds.length) { const hid = new Set(); for (const c of R.cars) if (c.crashed <= 0) { const b = w.behind(c.x, c.y); if (b) hid.add(b); } for (const l of [R.pits.filter(q => q.wait <= 0), R.kegs.filter(q => q.gone <= 0), R.drops]) for (const q of l) { const b = w.behind(q.x, q.y); if (b) hid.add(b); } for (const b of w.builds) { const to = hid.has(b) ? 0.3 : 1; b.o += (to - b.o) * Math.min(1, 9 * dt); const tr = b.o < 0.985; for (const m of b.mats) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? b.o : 1; m.depthWrite = !tr; } } }
  }
  // 夜に、その車が明るい所にいるか（体力の棒を出すか）
  function seen(c, R) { if (!world.beams.length) return 1; const m = R.me, d = Math.hypot(c.x - m.x, c.y - m.y); if (d < 105) return 1; const a = Math.atan2(c.y - m.y, c.x - m.x) - m.angle; if (d < 300 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.55) return 1; return R.map0.lights.some(([x, y]) => Math.hypot(x * A.T - c.x, y * A.T - c.y) < 125) ? 1 : 0; }

  let last = 0, lastR = null, lastTime = -1;
  function draw(ctx, R, bare) {
    const now = performance.now(), real = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (R !== lastR || forTrack !== R.track) { if (forTrack !== R.track) build(R); clear(); marks.clear(); lastR = R; }
    const paused = R.snd && G.battlePaused && G.battlePaused(), dt = paused ? 0 : real * (R.hitStop > 0 ? 0.18 : 1), P = FXM(); time += dt;
    eye[0] = R.me.x * U; eye[1] = R.me.y * U; if (dt > 0) {
      for (const c of R.cars) { if (c.crashed > 0) { const v = cars.get(c); if (v) wreck(c, v, R); continue; } const v = carView(c); if (v) drive(c, v, R, dt, P); } for (const [c, v] of [...cars]) if (!R.cars.includes(c)) drop(c, v); events(R); flying(R, dt); for (const p of [bits, sparks, puffs, glows]) p.step(dt); for (const q of L) { q.t += dt; q.l.intensity = q.t < q.life ? q.p * (1 - q.t / q.life) : 0; }
      for (const [x, y, z] of world.fires) { if (Math.abs(x - V.x) > 13 || Math.abs(z - V.z) > 11) continue; if (rnd() < dt * 16) puff(x + rr(-0.08, 0.08), y, z + rr(-0.08, 0.08), rr(-0.1, 0.1), rr(0.7, 1.5), 0, rr(0.16, 0.3), -0.12, ["#fff0a0", "#ffb030", "#ff6418"][rnd() * 3 | 0], 0.95, rr(0.25, 0.5), { k: 2.1 }); if (rnd() < dt * 9) { glow(x, y + 0.1, z, rr(1.2, 1.7), 0, "#ff9a40", 0.32, 0.16); } }
      if (rnd() < dt * 9) puff(V.x + rr(-9, 9), rr(0.5, 3), V.z + rr(-7, 7), rr(0.2, 0.7), rr(-0.05, 0.2), 0, 0.05, 0, world.S.mote, 0.55, rr(2, 4), { k: 1.5, drag: 0 });
      if (world.ct) { world.ct.offset.x = time * 0.012; world.ct.offset.y = time * -0.004; } for (const f of world.tick) f(dt, time, R); night(R, dt);
      R.track.rocks.forEach((r, i) => { const g = world.rocks[i], a = r.broken ? 0 : r.appear == null ? 1 : Math.max(0.01, r.appear); g.visible = a > 0; if (a > 0) g.scale.setScalar(a); }); const pop = (g, q) => { g.visible = q.gone <= 0; if (g.visible) { g.k = Math.min(1, (g.k == null ? 1 : g.k) + dt * 3); g.scale.setScalar(g.k); } else g.k = 0.01; }; R.props.forEach((q, i) => pop(world.props[i], q)); R.kegs.forEach((q, i) => { pop(world.kegs[i], q); if (q.fuse > 0) world.kegs[i].scale.setScalar(1.2); });
      R.pits.forEach((q, i) => { const p = world.pits[i], on = q.wait <= 0; p.cr.visible = on; p.cr.rotation.set(-0.5, Math.sin(time * 1.7 + i) * 0.55, 0); p.cr.position.y = 0.62 + Math.sin(time * 3 + i) * 0.07; p.on.color.set(on ? "#3cf090" : "#4a5a52"); if (on) { p.on.color.multiplyScalar(1.2 + Math.sin(time * (R.me.hp < 50 ? 11 : 4)) * 0.5); if (rnd() < dt * 5) puff(q.x * U + rr(-0.4, 0.4), 0.05, q.y * U + rr(-0.4, 0.4), 0, rr(0.6, 1.2), 0, 0.07, 0, "#60ffa8", 0.9, 0.9, { k: 1.8, drag: 0 }); } });
    }
    camera(R, dt); const uB = post.fin.uniforms.boost, w = R.me.dashTime > 0 ? 1 : 0; uB.value += ((w ? 0.45 : 0) * (opt.fx ? 1 : 0) - uB.value) * Math.min(1, 9 * real);
    R3.info.reset(); if (LV[lv][2]) { R3.outputColorSpace = T.LinearSRGBColorSpace; post.render(scene, cam); } else { R3.outputColorSpace = T.SRGBColorSpace; R3.setRenderTarget(null); R3.render(scene, cam); }
    ctx.save(); ctx.imageSmoothingEnabled = lv !== "high"; ctx.globalAlpha = 1; ctx.drawImage(R3.domElement, 0, 0, G.W, G.H); over(ctx, R, bare, dt); ctx.restore(); tune(real, paused);
  }
  // 立体の上に重ねるもの：正面の弧・アイテム・体力の棒・数字と文字（いつも手前に見える）
  function over(ctx, R, bare, dt) {
    const me = R.me; for (const o of R.drops) { if (!(o.t > 180 || o.t % 16 < 10)) continue; const [X, Y] = proj(o.x, o.y, 0.45 + Math.sin(R.time * 0.1 + o.x) * 0.06); if (X < -40 || Y < -40 || X > G.W + 40 || Y > G.H + 40) continue; const g = proj(o.x, o.y); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(g[0], g[1], 21, 11, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(X, Y); ctx.scale(1.75, 1.75); ctx.imageSmoothingEnabled = false; const I = G.ITEMS[o.kind]; ctx.fillStyle = "#101018"; ctx.fillRect(-15, -15, 30, 30); ctx.fillStyle = I.color; ctx.fillRect(-13, -13, 26, 26); ctx.fillStyle = "#181820"; ctx.fillRect(-11, -11, 22, 22); if (I.sprite) G.drawSprite(ctx, I.sprite, 0, 0, 0.62); else G.drawBombIcon(ctx, 0, 2, 1.1, false); ctx.restore(); }
    if (me.crashed <= 0 && R.state === "play") { const g = Math.max(0, me.guardT || 0) / 14, a = 50 * Math.PI / 180, r = 31 + g * 5, path = (q) => { ctx.beginPath(); for (let i = 0; i <= 14; i++) { const b = me.angle - a - q + (a + q) * 2 * i / 14, p = proj(me.x + Math.cos(b) * r, me.y + Math.sin(b) * r, 0.16); i ? ctx.lineTo(...p) : ctx.moveTo(...p); } }; ctx.lineCap = "round"; path(0.05); ctx.strokeStyle = "rgba(10,24,60,.8)"; ctx.lineWidth = 11 + g * 8; ctx.stroke(); path(0); ctx.strokeStyle = g > 0 ? "#fffbe0" : "#48dcff"; ctx.lineWidth = 6 + g * 8; ctx.stroke(); }
    // 自分の体力：金色の枠で、ほかの車より大きく。減った分は白く残り、少なくなると赤く点めつする
    const mine = () => { if (bare || me.crashed > 0 || R.state !== "play") return; const [X, Y0] = proj(me.x, me.y, 0.95), Y = Y0 - 8, w = 74, k = Math.max(0, me.hp / G.RULES.maxHp), low = k <= 0.25, on = low && !calm() && R.time % 24 < 12; ctx.fillStyle = "rgba(8,10,20,.9)"; ctx.fillRect(X - w / 2 - 5, Y - 5, w + 10, 19); ctx.fillStyle = on ? "#ff5a5a" : "#ffd34a"; ctx.fillRect(X - w / 2 - 3, Y - 3, w + 6, 15); ctx.fillStyle = "#101420"; ctx.fillRect(X - w / 2, Y, w, 9); ctx.fillStyle = "#fff"; ctx.fillRect(X - w / 2, Y, w * Math.max(k, me.uiHp || 0), 9); ctx.fillStyle = k > 0.5 ? "#4ee08a" : low ? "#ff4a4a" : "#ffb02e"; ctx.fillRect(X - w / 2, Y, w * k, 9); };
    for (const c of R.cars) { if (c === me || c.crashed > 0 || !seen(c, R)) continue; const [X, Y] = proj(c.x, c.y, 0.95); if (X < -40 || Y < -40 || X > G.W + 40 || Y > G.H + 40) continue; const w = c.boss ? 78 : 50, k = Math.max(0, c.hp / G.RULES.maxHp); ctx.fillStyle = "rgba(8,10,20,.8)"; ctx.fillRect(X - w / 2 - 2, Y - 2, w + 4, 9); ctx.fillStyle = k > 0.5 ? "#5cf09a" : k > 0.25 ? "#ffd34a" : "#ff5a5a"; ctx.fillRect(X - w / 2, Y, w * k, 5); if (c.boss) { ctx.fillStyle = c.last ? "#ff5040" : G.FC.YELLOW; ctx.beginPath(); for (const [a, b] of [[-17, 6], [-17, -11], [-8, -2], [0, -14], [8, -2], [17, -11], [17, 6]]) ctx.lineTo(X + a, Y - 14 + b); ctx.fill(); } } mine();
    // 集中線（ダッシュと連続撃破）
    const f = Math.max(punch * 0.8, combo * 0.7) * (calm() ? 0 : [0, 0.6, 1][opt.fx]); combo *= Math.exp(-1.1 * dt); if (f > 0.06) { const p = proj(me.x, me.y, 0.2); ctx.fillStyle = `rgba(255,250,225,${Math.min(0.5, f * 0.55)})`; const n = 46; for (let i = 0; i < n; i++) { const a = (i + rnd() * 0.8) / n * TAU, r0 = 420 + rnd() * 150 - f * 70, w = 0.006 + rnd() * 0.012 * f; ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(a) * r0, p[1] + Math.sin(a) * r0); ctx.lineTo(p[0] + Math.cos(a - w) * 1300, p[1] + Math.sin(a - w) * 1300); ctx.lineTo(p[0] + Math.cos(a + w) * 1300, p[1] + Math.sin(a + w) * 1300); ctx.fill(); } }
    // 左上から差し込む光の筋
    const Y3 = world.S.ray; if (Y3) { const g = ctx.createLinearGradient(0, 0, 760, 620), c3 = Y3.slice(0, 3).join(); g.addColorStop(0, `rgba(${c3},.5)`); g.addColorStop(1, `rgba(${c3},0)`); ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.fillStyle = g; for (let i = 0; i < 5; i++) { const o = i * 170 - 120 + Math.sin(time * 0.17 + i * 2) * 26, w = 34 + i % 3 * 26; ctx.globalAlpha = (0.17 + 0.07 * Math.sin(time * 0.4 + i * 1.7)) * Y3[3]; ctx.beginPath(); ctx.moveTo(o, -10); ctx.lineTo(o + w, -10); ctx.lineTo(o + w + 620 + w, 800); ctx.lineTo(o + 520, 800); ctx.fill(); } ctx.restore(); }
    G.fx.drawTexts(ctx, (x, y) => proj(x, y, 0.5));
  }
  // コマ数が落ちたら、画質だけを下げる
  function tune(dt, paused) { if (opt.q !== "auto") { if (lv !== opt.q) { lv = opt.q; size(); } return; } if (paused || document.hidden || !document.hasFocus()) { fpsN = fpsT = 0; return; } fpsN++; fpsT += dt; if (fpsT > 1.5) { const f = fpsN / fpsT; slow = f < 46 ? slow + 1 : 0; fpsN = fpsT = 0; if (slow >= 2 && lv !== "low") { slow = 0; lv = lv === "high" ? "mid" : "low"; size(); } } }

  // バトルの計算側が呼ぶ G.fx を、立体の演出に差しかえる（立体で描いている間だけ）
  const F = G.fx, swap = (n, f) => { const o = F[n]; F[n] = function (...a) { return G.stage3d.live ? f(...a) : o.apply(F, a); }; };
  swap("sparks", (x, y, k) => hit(x, y, Math.min(2, k))); swap("explosion", (x, y) => boom(x * U, 0.1, y * U, 0.9)); swap("bigExplosion", () => {}); swap("debris", (x, y, col, n) => { for (let i = 0; i < Math.min(34, n * 1.3 * FXM()); i++) { const a = rnd() * TAU, v = rr(1, 5); bit(x * U, 0.35, y * U, Math.cos(a) * v, rr(2, 6.5), Math.sin(a) * v, rr(0.05, 0.13), i % 3 ? col : ["#c0c0c8", "#808088"][i & 1], rr(0.6, 1.3)); } }); swap("flash", (x, y, r) => flash(x * U, 0.4, y * U, r / 22, "#fff4d0")); swap("dust", () => {}); swap("landRing", (x, y, k) => boomRing(x * U, y * U, "#b0ffd0", 0.45, 1.2 * k)); swap("wallSparks", (x, y) => { for (let i = 0; i < 5; i++) spark(x * U, 0.2, y * U, rr(-2, 2), rr(1, 4), rr(-2, 2), 0.035, "#ffc850", 0.35); }); swap("dashBurst", () => {}); swap("speedLine", () => {}); swap("sparkle", (x, y, c) => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; spark(x * U, 0.4, y * U, Math.cos(a) * 3, rr(2, 5), Math.sin(a) * 3, 0.05, i % 2 ? "#ffffff" : c, 0.7, { g: 7 }); } flash(x * U, 0.5, y * U, 1.6, c); }); swap("boxBreak", (x, y, c) => { for (let i = 0; i < 16; i++) { const a = rnd() * TAU, v = rr(1, 4); bit(x * U, 0.4, y * U, Math.cos(a) * v, rr(2, 6), Math.sin(a) * v, rr(0.05, 0.12), i % 2 ? c : "#ffffff", 0.9); } }); swap("rubble", (x, y) => { for (let i = 0; i < 30 * FXM(); i++) { const a = rnd() * TAU, v = rr(0.6, 5); bit(x * U, 0.3, y * U, Math.cos(a) * v, rr(2, 7), Math.sin(a) * v, rr(0.06, 0.2), world.S.rocks[i % 3], rr(0.7, 1.4)); } for (let i = 0; i < 8; i++) puff(x * U, 0.2, y * U, rr(-1.6, 1.6), rr(0.4, 1.2), rr(-1.6, 1.6), 0.4, 0.8, DUST.road[1], 0.6, 0.8); });
  const cs = G.cam.shake; G.cam.shake = (m) => { cs.call(G.cam, m); if (G.stage3d.live) shake = Math.max(shake, Math.min(0.6, m * 0.05)); };

  G.stage3d = {
    get opt() { return opt; }, live: false, proj, get level() { return lv; }, set(k, v) { opt[k] = v; if (k === "q" && v === "auto") lv = "high"; save(); if (R3 && k === "q") { if (v !== "auto") lv = v; size(); } },
    // このステージを立体で描けるか
    can: (R) => !dead && G.hd2d.on && !!G.scenery3d[R.map0.id] && boot(), draw, hidden: (c) => !!world && !!world.behind(c.x, c.y), get cam() { return cam; }, get scene() { return scene; }, get gl() { return R3; }, clear() { if (R3) { clear(); lastR = null; } }, get info() { return R3 ? { tris: R3.info.render.triangles, calls: R3.info.render.calls, geos: R3.info.memory.geometries, tex: R3.info.memory.textures } : null; },
  };
})(window.GAME);
