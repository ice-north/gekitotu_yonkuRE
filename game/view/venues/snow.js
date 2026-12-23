// game/view/venues/snow.js - 雪の広場（朝）。降る雪、かまくら、もみの木、氷のアーチ
(function (G) {
  G.VENUES.snow = { wind: 0.3,
    jp: "雪の広場", sky: "#c3d6e8", sun: "#ffe7cf", sunI: 2.5, hemi: ["#cfe0f5", "#a9b8cc", 0.8], dir: [-0.7, 0.86, 0.3], fog: [44, 135], env3: ["#b4c8dc", "#fff0dc", "#c8d6e4"], dust: 0.97, breath: true,
    ground: ["#d6e1ec", "#e4ecf4", "#c6d5e3"], isle: ["#eef3f8", "#9ccbe2"], grass: 0, grain: 0.9, side: "#8a6a48", post: "#6d4e33", skid: [0.22, 0.32, 0.46],
    pipe: ["#f6f8fb", "#d2302c", "#2f62b8", "#2a3140"],
    road(c, s, lat, half, tr) { const u = tr.surface(s, lat); if (u === "ice") { const k = Math.sin(s * 1.9 + lat * 2.7) * Math.sin(s * 0.7 - lat * 3.3); if (k > 0.72) c.multiplyScalar(1.18); } else if (u === "snow") { const l = Math.sin(lat * 5.2 + Math.sin(s * 0.08) * 1.5); c.multiplyScalar(0.94 + 0.07 * l); } },
    isleTop({ f, tr, box, group, r, h }) { for (let s = f.s0 + 5; s < f.s0 + f.len - 5; s += 2.6) { const w = tr.isleAt(s).w, q = tr.at(s, f.c + (r() - 0.5) * w * 0.8), g = group(q.x, tr.lerpAt(tr.y, s) + h, q.z, r() * 6), k = 0.6 + r() * 0.6; if (r() < 0.55) for (let j = 0; j < 3; j++) { const a = j * 2.1, m = 0.8 + r() * 1.3; g(j ? "#8fcbe4" : "#c9ebf8", Math.cos(a) * 0.3, m / 2 - 0.1, Math.sin(a) * 0.3, 0.3, m, 0.3, r(), Math.sin(a) * 0.35, -Math.cos(a) * 0.35); } else for (const a of [0, 0.785]) { g("#f3f7fb", 0, k * 0.2, 0, k * 1.9, k * 0.6, k * 1.9, a); g("#fbfdff", 0, k * 0.6, 0, k * 1.2, k * 0.4, k * 1.2, a); } } },
    dress(k) {
      const { T, tr, root, r, box, group, clear, nearest, landY, tick, x0, x1, z0, z1 } = k; k.stand(); k.crowd(32); k.tents(3);
      const spot = (n, H, W, f, far) => { for (let i = 0, q = 0; i < 700 && q < n; i++) { const x = x0 - 32 + r() * (x1 - x0 + 64), z = z0 - 32 + r() * (z1 - z0 + 64), u = nearest(x, z); if (u[1] - tr.half[u[0]] - tr.runoff < W + (far || 0.8) || !clear(x, z, H, W)) continue; f(group(x, landY(x, z), z, r() * 6.28), q++, x, z); } };
      // もみの木（雪をかぶっている）
      spot(46, 15, 4.4, (g) => { const h = 9 + r() * 5; g("#6d4e33", 0, 1.2, 0, 1, 2.6, 1); for (let i = 0; i < 6; i++) { const w = 6.6 - i * 1.05, y = 2.6 + i * h / 7; for (const a of [0, 0.785]) { g(i % 2 ? "#4c7258" : "#426650", 0, y, 0, w, 1.05, w, a); g("#f2f6fa", 0, y + 0.62, 0, w * 0.82, 0.3, w * 0.82, a); } } }, 2);
      // かまくら・雪だるま・雪のかたまり
      spot(5, 6, 4.6, (g) => { for (let i = 0; i < 6; i++) { const q = Math.cos(i / 6 * 1.4) * 4.3; for (const a of [0, 0.52, 1.05]) g(i % 2 ? "#e9eff6" : "#f6f9fc", 0, 0.45 + i * 0.85, 0, q * 1.75, 0.9, q * 1.75, a); } g("#3c4a60", 0, 1.3, 4.1, 2.2, 2.6, 0.8); g("#ffd890", 0, 1.2, 4.5, 1.6, 2, 0.1); });
      spot(9, 4, 1.5, (g, i) => { for (const a of [0, 0.785]) { g("#f6f9fc", 0, 1, 0, 2.2, 1.9, 2.2, a); g("#f6f9fc", 0, 2.6, 0, 1.6, 1.4, 1.6, a); } g("#e8792a", 0, 2.6, 1.1, 0.24, 0.24, 0.8); for (const s of [-1, 1]) { g("#22252b", s * 0.36, 2.9, 0.82, 0.18, 0.18, 0.1); g("#6d4e33", s * 1.6, 1.6, 0, 1.4, 0.13, 0.13, 0, 0, s * 0.5); } g(["#c42a30", "#2f62b8", "#3f9a57"][i % 3], 0, 1.95, 0, 1.75, 0.3, 1.75); g("#2b3038", 0, 3.4, 0, 1.5, 0.12, 1.5); g("#2b3038", 0, 3.8, 0, 1, 0.8, 1); });
      spot(48, 1.4, 1, (g) => { const s = 0.7 + r() * 1.3; g("#f3f7fb", 0, s * 0.2, 0, s * 1.8, s * 0.7, s * 1.3); g("#fbfdff", s * 0.4, s * 0.5, 0.1, s, s * 0.4, s * 0.8, 0.5); });
      // 氷のアーチ：コースをまたぐ細い門（車を隠さないよう薄くする）
      for (const at of tr.def.arches || []) { const s = tr.sAt(at), p = tr.at(s, 0), w = tr.lerpAt(tr.half, s) + tr.runoff + 0.5, g = group(p.x, tr.lerpAt(tr.y, s), p.z, p.dir); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, c = Math.cos(a) * w, y = Math.sin(a) * 6.4; g(i % 2 ? "#bfe2f2" : "#e4f4fb", c, y, 0, 1.5, 1.3, 0.8, 0, 0, a + Math.PI / 2); } }
      // 降る雪：カメラのまわりでくり返す
      const n = 900, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(a, 3)); const U = { t: { value: 0 }, c: { value: new T.Vector3() } };
      const m = new T.Points(g, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: "uniform float t; uniform vec3 c; varying float a; void main(){ vec3 b = vec3(46., 24., 46.), q = position * b; q.y -= t * (2.2 + position.x * 1.6); q.x += sin(t * .8 + position.z * 40.) * .8 + t * .9; q = mod(q - c, b) - b * .5 + c; vec4 v = viewMatrix * vec4(q, 1.); gl_PointSize = clamp((.13 + position.z * .1) * 620. / -v.z, 1.5, 9.); a = .85; gl_Position = projectionMatrix * v; }", fragmentShader: "varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(1., 1., 1.02, a * smoothstep(1., .3, d)); }" })); m.frustumCulled = false; m.renderOrder = 6; root.add(m); tick.push((t, f) => { U.t.value = t; if (f) U.c.value.set(f.x, f.y + 6, f.z + 6); });
    },
  };
})(window.GAME);
