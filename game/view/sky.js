// game/view/sky.js - 天気と時間の見た目：空と光の色、街灯、ヘッドライト、雨・吹雪・霧、水たまり、いなずま
(function (G) {
  const T = THREE, mixC = (a, b, k) => "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString();
  // 時間ごとの空と光。g＝会場の地面の照り返し（もとの色を使う）
  const TIME = {
    day: { sky: "#a9c8de", sun: "#fff2d8", sunI: 2.9, hemi: ["#d6e6f5", 1.22], dir: [-0.5, 1, 0.4], env: ["#9fb8cc", "#fff6e0"], fog: [52, 162], dust: 1 },
    dusk: { sky: "#eaa87c", sun: "#ffb674", sunI: 3.2, hemi: ["#f2c4a4", 1.02], dir: [-0.95, 0.74, 0.12], env: ["#dc9c80", "#ffd49a"], fog: [52, 162], dust: 1.02 },
    night: { sky: "#10172f", sun: "#a9bdf4", sunI: 1.35, hemi: ["#7688cc", 1.05], dir: [-0.5, 1, 0.35], env: ["#1e2748", "#b8c6f0"], fog: [54, 150], dust: 0.6 },
  };
  // 会場 V に、そのコースの天気と時間を重ねたもの（もとの会場は変えない）
  G.skyOf = function (V0, tr) {
    const d = tr.def, wx = d.wx, tm = d.tm, venue = d.venue, base = G.VENUE_TIME[venue], now = tm || base; if (!wx && !tm) { if (now !== "night" || G.INDOOR[venue]) return V0; const N = Object.create(V0); N.lights = 1; return N; } const V = Object.create(V0), in_ = G.INDOOR[venue];
    if (tm) {
      const t = TIME[tm]; Object.assign(V, { sky: in_ ? mixC(V0.sky, t.sky, tm === "night" ? 0.8 : 0.45) : t.sky, sun: t.sun, sunI: t.sunI, hemi: [t.hemi[0], tm === "night" || base !== "night" ? V0.hemi[1] : mixC(V0.hemi[1], "#a89878", 0.6), t.hemi[1]], dir: t.dir, env3: [t.env[0], t.env[1], V0.env3[2]], fog: t.fog, dust: t.dust });
      V.bright = tm !== "night"; if (base === "night" && venue === "gym") V.lamps = tm === "night";
      // 家の中の夜は、窓の光のかわりに電灯の光だまり。体育館の昼は、窓からの明るさ
      if (venue === "room" && tm === "night") { const L = 48; V.light = (x, z) => { const a = x - Math.round(x / L) * L, b = z - Math.round(z / L) * L; return 0.66 + 0.75 * Math.exp(-(a * a + b * b) / 260); }; V.sunI = 1.9; V.sun = "#ffd9a0"; V.hemi = ["#c8a888", V0.hemi[1], 0.95]; }
      if (venue === "gym") { V.light = (x) => 0.95 + 0.25 * G.smooth01((Math.sin(x * 0.14) + 0.2) * 2); V.hemi = ["#dfe6f0", V0.hemi[1], 1.35]; }
    }
    const grey = now === "night" ? "#1c2434" : now === "dusk" ? "#86787a" : "#8896a2";
    if (wx === "rain") { Object.assign(V, { sky: mixC(V.sky, grey, 0.72), sun: mixC(V.sun, now === "night" ? "#8ea4d8" : "#c4d0da", 0.7), sunI: V.sunI * (now === "night" ? 0.75 : 0.5), hemi: [mixC(V.hemi[0], now === "night" ? "#7080b0" : "#a4b2c0", 0.7), V.hemi[1], V.hemi[2] * 1.2], env3: [mixC(V.env3[0], grey, 0.6), mixC(V.env3[1], "#dfe8f0", 0.6), V.env3[2]], fog: [V.fog[0] * 0.72, V.fog[1] * 0.72], rough: 0.24, env: 1.25, dust: Math.min(0.85, V.dust || 1) }); const l = V.light || (() => 1); V.light = (x, z) => l(x, z) * 0.74; V.rain = 1; }
    if (wx === "snow") { Object.assign(V, { sky: mixC(V.sky, now === "night" ? "#2a3550" : "#c6d2de", 0.7), sunI: V.sunI * 0.5, hemi: [V.hemi[0], V.hemi[1], V.hemi[2] * 1.35], fog: [27, 74], wind: 0.85 }); V.blizzard = 1; }
    if (wx === "fog") { const c = now === "night" ? "#2c364c" : now === "dusk" ? "#d2b8a6" : "#c3ccd2"; Object.assign(V, { sky: c, sunI: V.sunI * 0.5, hemi: [mixC(V.hemi[0], c, 0.6), V.hemi[1], V.hemi[2] * 1.3], fog: [24, 63] }); V.mist = 1; }
    V.lights = now === "night" && (tm === "night" || !in_) || wx === "fog" ? now === "night" ? 1 : 0.35 : 0;
    // 街灯：もともと夜の会場には、すでに明かりがある
    if (tm === "night" && !in_) {
      const L = [], n = Math.max(8, Math.round(tr.len / 25)); for (let i = 0; i < n; i++) { const s = (i + 0.5) * tr.len / n, sd = i % 2 ? 1 : -1, lat = sd * (tr.lerpAt(tr.half, s) + tr.runoff + 1.3), p = tr.at(s, lat); L.push([p.x, p.z, s, sd, p.dir, p.y]); } V.poles = L;
      V.tone = (c, x, z) => { let k = 0; for (const q of L) { const dx = q[0] - x, dz = q[1] - z, d = dx * dx + dz * dz; if (d < 420) k += Math.exp(-d / 62); } k = Math.min(1.25, k); c.r *= 0.72 + k * 2.3; c.g *= 0.74 + k * 1.65; c.b *= 0.86 + k * 0.8; };
    }
    // 海の色：夜は暗く、雨と霧の日は灰色
    if (venue === "beach" || venue === "festival" || venue === "pier") V.seaCol = now === "night" ? [".035, .1, .2", ".012, .035, .1", ".6, .6, .55", ".3, .38, .5", ".25"] : wx === "rain" || wx === "fog" ? [".2, .3, .33", ".12, .19, .23", ".25, .28, .3", ".62, .66, .68"] : now === "day" ? [".1, .46, .5", ".03, .2, .36", ".9, .95, 1."] : null;
    // 海辺の舗装は夕日に合わせて青くしてあるので、ほかの光では灰色へもどす
    if (venue === "beach" && (tm || wx === "rain")) { const t0 = V.tone; V.tone = (c, x, z) => { if (c.b > c.r * 1.2) { const m = (c.r + c.g + c.b) / 3; const w = V.sunI < 1.6 ? 0.8 : 1; c.r += (m * 1.06 - c.r) * 0.95; c.g += (m - c.g) * 0.95; c.b += (m * w - c.b) * 0.95; } if (t0) t0(c, x, z); }; }
    return V;
  };
  // 景色に足す物：街灯の柱と、水たまり
  G.skyDress = function (kit) {
    const { V, tr, box, root, clear, nearest, landY } = kit, lit = [];
    for (const [x, z, , , dir, y] of V.poles || []) { const q = nearest(x, z); if (q[1] < tr.half[q[0]] + tr.runoff + 0.5) continue; const tall = clear(x, z, 5.6, 0.4), h = tall ? 5.4 : 1.5, y0 = Math.min(y, landY(x, z)); box("#3a4048", x, (y0 + y + h) / 2, z, 0.2, y + h - y0, 0.2); box("#2a2e36", x, y + h + 0.1, z, 0.8, 0.16, 0.8, dir); lit.push(["#ffd9a0", x, y + h - 0.1, z, 0.56, 0.26, 0.56, dir, 3.2]); }
    kit.glow(lit);
    // 水たまり：空と明かりを映す、うすい水の面
    // 色で種類が分かるようにする。[水の色, 濃さ, さざ波の光の強さ]
    V.waves = []; const night = V.sunI < 1.6, TINT = { water: ["#3f9ad0", 0.86, 0.6], mud: ["#a5713a", 0.95, 0.2], tea: ["#d8860f", 0.86, 0.5], wave: ["#3dbdd2", 0.88, 0.6] }, U = V.pool = { value: 0 };
    const mat = (k) => { const m = new T.MeshStandardMaterial({ color: TINT[k][0], emissive: TINT[k][0], emissiveIntensity: night ? 0.2 : k === "mud" ? 0.16 : 0.34, vertexColors: true, transparent: true, opacity: TINT[k][1], roughness: 0.62, metalness: 0, envMapIntensity: 0.35, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), g = TINT[k][2] * (night ? 0.75 : 1);
      // さざ波：網の目のような細い光が、ゆっくりゆれる
      m.onBeforeCompile = (h) => { h.uniforms.pt = U; h.vertexShader = h.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 pw;").replace("#include <begin_vertex>", "#include <begin_vertex>\npw = position.xz;"); h.fragmentShader = h.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 pw; uniform float pt;").replace("#include <color_fragment>", `#include <color_fragment>
        vec2 a = pw * 1.15 + vec2(sin(pw.y * 1.3 + pt * .9), sin(pw.x * 1.1 - pt * .7)) * .55; float n = sin(a.x + pt * .8) + sin(a.y * 1.2 - pt * .6) + sin((a.x + a.y) * .8 + pt * .5);
        float l = smoothstep(.34, .0, abs(n)) * (.55 + .45 * sin(a.x * .6 - a.y * .5 + pt)); diffuseColor.rgb += l * ${g.toFixed(2)} * vec3(.85, .97, 1.);${k === "wave" ? " float fm = clamp((vColor.r - 1.) / 9., 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), fm);" : ""}`); if (k === "wave") h.fragmentShader = h.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.4), fm);"); }; m.customProgramCacheKey = () => "pool" + (k === "wave") + g.toFixed(2); return m; };
    for (const look of ["water", "mud", "tea", "wave"]) {
      const pd = tr.water.filter(f => (f.look || "water") === look); if (!pd.length) continue; const wave = look === "wave", p = [], c = [], ix = [], NL = wave ? 60 : 40, NW = wave ? 24 : 26;
      for (const f of pd) { const o = p.length / 3, full = f.l0 == null, l0 = full ? -1 : f.l0, l1 = full ? 1 : f.l1; for (let i = 0; i <= NL; i++) for (let j = 0; j <= NW; j++) { const u = i / NL * 2 - 1, v = j / NW * 2 - 1, s = f.s0 + f.len * (i / NL), h = tr.lerpAt(tr.half, s) + (wave ? tr.runoff : 0), lat = (l0 + (l1 - l0) * j / NW) * h, q = tr.at(s, lat), w = 0.09 * Math.sin(s * 0.9 + lat * 1.1) + 0.06 * Math.sin(s * 1.7 - lat * 1.3), r = (full ? Math.pow(Math.abs(u) ** 5 + Math.abs(v) ** 14, 1 / 5) : Math.pow(Math.abs(u) ** 3.4 + Math.abs(v) ** 3.4, 1 / 3.4)) + w, e = G.smooth01((1.03 - r) * 11), rim = 1 + 0.55 * G.smooth01((r - 0.84) * 9); p.push(q.x, q.y + 0.035, q.z); c.push(rim, rim, rim, wave ? 0 : e); } for (let i = 0; i < NL; i++) for (let j = 0; j < NW; j++) { const a = o + i * (NW + 1) + j, b = a + NW + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 4)); g.setAttribute("normal", new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
      const m = new T.Mesh(g, mat(look)); m.receiveShadow = true; root.add(m); if (wave) V.waves.push({ f: pd[0], g, NL, NW });
    }
  };
  // 寄せては引く波：とどいている所までを水にし、先に白い泡を立てる。引いたあとは、ぬれた跡が残る
  const waves = (V, tr) => {
    for (const w of V.waves || []) {
      const { f, NL, NW } = w, t = tr.now || 0, a = w.g.attributes.color, back = G.tide(f, t + 0.1) < G.tide(f, t), C = a.array; for (let i = 0; i <= NL; i++) { const d = i / NL * f.len, s = f.s0 + d, h = tr.lerpAt(tr.half, s), W = h + tr.runoff, F = tr.wash(f, d, t) * h - 0.45 * Math.sin(s * 0.8 + t * 0.9) - 0.3 * Math.sin(s * 1.7 - t * 1.3), end = G.smooth01(Math.min(d, f.len - d) / 2.5); for (let j = 0; j <= NW; j++) {
        const e = (j / NW * 2 - 1) * W * f.sea - F, k = (i * (NW + 1) + j) * 4, on = G.smooth01(e * 1.6 + 0.5) * end, foam = on * Math.max(G.smooth01(1 - Math.abs(e - 0.45) / 0.85), back ? 0 : 0.5 * G.smooth01(1 - Math.abs(e - 2.6 - 0.5 * Math.sin(s * 0.6)) / 0.45)), b = foam * 0.9;
        C[k] = 1 + b * 15; C[k + 1] = 1 + b * 0.9; C[k + 2] = 1 + b * 0.6; C[k + 3] = Math.max(on * (0.72 + 0.28 * foam), 0.06 * end);
      }       } a.needsUpdate = true;
    }
  };

  // 走っているあいだの天気：雨つぶ・雪・もや・ヘッドライト・いなずま
  G.makeSky = function (scene, fx, sun) {
    const root = new T.Group(); scene.add(root); let V = null, tr = null, drops = null, beam = null, spots = [], bolt = 0, next = 6, sunI = 1, acc = 0; const U = { t: { value: 0 }, c: { value: new T.Vector3() }, col: { value: new T.Vector4() }, v: { value: new T.Vector3() }, w: { value: 0.03 } };
    const drop = (o) => { root.remove(o); o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); };
    // 雨つぶ・雪：カメラのまわりの箱の中を落ち続ける。1つ1つは細い板
    function fall(n, col, vel, width, len) {
      const g = new T.BufferGeometry(), p = [], q = [], ix = []; for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { p.push(...a); q.push(x, y); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("q", new T.Float32BufferAttribute(q, 2)); g.setIndex(ix); U.col.value.set(...col); U.v.value.set(...vel); U.w.value = width;
      const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: Object.assign({ L: { value: len } }, U), transparent: true, depthWrite: false, side: T.DoubleSide,
        vertexShader: "attribute vec2 q; uniform float t, w, L; uniform vec3 c, v; varying float a; void main(){ vec3 B = vec3(62., 19., 52.), h = position * B + v * t * (.85 + .3 * position.x); vec3 o = vec3(c.x - B.x * .5, 0., c.z - B.z * .5); vec3 r = mod(h - o, B) + o; r.y += c.y - 1.; r -= v * L * q.y; vec4 e = viewMatrix * vec4(r, 1.); e.x += q.x * w; a = 1. - q.y * .8; gl_Position = projectionMatrix * e; }",
        fragmentShader: "uniform vec4 col; varying float a; void main(){ gl_FragColor = vec4(col.rgb, col.a * a); }" })); m.frustumCulled = false; m.renderOrder = 6; root.add(m); return m;
    }
    const cone = () => { const c = document.createElement("canvas"); c.width = 64; c.height = 128; const x = c.getContext("2d"), im = x.createImageData(64, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const d = 1 - j / 127, w = 0.16 + d * 0.8, u = Math.abs(i / 31.5 - 1) / w, k = Math.max(0, 1 - u * u) * Math.pow(1 - d, 1.3) * Math.min(1, d * 14), o = (j * 64 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255 * k; im.data[o + 3] = 255; } x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); return t; };
    return {
      set(v, track, n, low) {
        V = v; tr = track; sunI = V.sunI; bolt = 0; next = 5 + Math.random() * 5; if (drops) drop(drops); if (beam) drop(beam); drops = beam = null; for (const s of spots) { scene.remove(s, s.target); s.dispose(); } spots = [];
        const night = V.sunI < 1.6; if (V.rain) drops = fall(low ? 700 : 1500, night ? [0.55, 0.66, 0.85, 0.34] : [0.82, 0.88, 0.94, 0.4], [-3.4, -27, 1.5], 0.022, 0.04); if (V.blizzard) drops = fall(low ? 900 : 2200, [0.96, 0.98, 1, 0.85], [-15, -6.5, 3.4], 0.055, 0.012);
        if (V.lights) {
          const g = new T.PlaneGeometry(6.4, 12); g.translate(0, 6, 0); g.rotateX(Math.PI / 2); beam = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map: cone(), color: new T.Color("#ffe9bc").multiplyScalar(0.36 * V.lights), transparent: true, fog: false, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), n); beam.frustumCulled = false; beam.renderOrder = 3; root.add(beam);
          if (!low && V.lights > 0.5) { const s = new T.SpotLight("#ffedc8", 70, 24, 0.5, 0.7, 1.4); scene.add(s, s.target); spots.push(s); }
        }
      },
      // dt＝進んだ時間、f＝画面の中心、cars＝車、me＝自分。cue(名前, 大きさ)＝音
      tick(dt, t, f, race, me, cue) {
        if (!V) return; U.t.value = t % 600; U.c.value.copy(f);
        if (beam) { const D = this.D = this.D || new T.Object3D(); D.rotation.order = "YXZ"; race.cars.forEach((c, i) => { if (c.dead > 0) D.scale.setScalar(0); else { const z = V.mist ? c.spec.fogsight || 1 : c.spec.sight || 1; D.scale.set(0.6 + z * 0.4, 1, z); beam.setColorAt(i, (this.K = this.K || new T.Color()).set(c.spec.amber ? "#ffc040" : "#ffffff").multiplyScalar(z < 1 ? 0.7 : 1)); D.position.set(c.x + Math.sin(c.yaw) * 0.5, c.y + 0.1, c.z + Math.cos(c.yaw) * 0.5); D.rotation.set(-(c.slope ? Math.atan(c.slope) : c.pitch || 0), c.yaw, 0); } D.updateMatrix(); if (i < beam.count) beam.setMatrixAt(i, D.matrix); }); beam.instanceMatrix.needsUpdate = true; if (beam.instanceColor) beam.instanceColor.needsUpdate = true; }
        if (V.pool) V.pool.value = t % 600; waves(V, tr);
        for (const s of spots) { const F = [Math.sin(me.yaw), Math.cos(me.yaw)], z = me.spec.sight || 1; s.intensity = 70 * z; s.distance = 24 * z; s.position.set(me.x + F[0] * 0.4, me.y + 1, me.z + F[1] * 0.4); s.target.position.set(me.x + F[0] * 12, me.y - 0.6, me.z + F[1] * 12); }
        if (dt <= 0) return;
        if (V.rain) {      // 路面にはねる雨
          acc += dt * 70 * fx.dens; while (acc > 1) { acc--; const s = me.loc.s - 14 + Math.random() * 40, h = tr.lerpAt(tr.half, s) + tr.runoff, p = tr.at(s, (Math.random() * 2 - 1) * h); fx.puff(p.x, p.y + 0.06, p.z, 0, 0.9, 0, 0.07, 0.75, 0.16, "#dfeaf4", 0.5); }
          next -= dt; if (next < 0) { next = 9 + Math.random() * 14; bolt = 1; cue("thunder", 0.35 + Math.random() * 0.4); } if (bolt > 0) { bolt = Math.max(0, bolt - dt * 2.6); sun.intensity = sunI + (bolt > 0.55 || bolt > 0.2 && bolt < 0.36 ? 2.4 : bolt * 0.8); }
        }
        if (V.mist) { acc += dt * 1.7; while (acc > 1) { acc--; fx.cloud(f.x + (Math.random() - 0.5) * 46, f.y + 0.6 + Math.random() * 1.6, f.z - 14 + Math.random() * 26, 0.8, 0.02, -0.3, 5, 1.3, 5.5, V.sky, 0.1); } }
        if (V.blizzard) { acc += dt * 7 * fx.dens; while (acc > 1) { acc--; fx.cloud(f.x + 10 + Math.random() * 24, f.y + 0.4 + Math.random() * 1.4, f.z - 16 + Math.random() * 28, -13, 0.1, 2.6, 1.6, 2.6, 1.7, "#f2f7fc", 0.13); } }
      },
    };
  };
})(window.GAME);
