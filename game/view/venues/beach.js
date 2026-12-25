// game/view/venues/beach.js - 海辺の駐車場（夕方）。奥に海、長い影
(function (G) {
  const shore = (tr, x, z0) => (tr.def.sea == null ? z0 - 9 : tr.def.sea * (tr.def.scale || 1)) + Math.sin(x * 0.05) * 3.2 + Math.sin(x * 0.13 + 1) * 1.1;
  G.beachShore = shore;
  // 海。q … 浅瀬の色・沖の色・きらめきの色（縁日の会場でも使う）
  G.makeSea = function (k, shore, sky, q) {
    const { T, tr, root, tick, x0, x1, z0, z1 } = k;
      const w = x1 - x0 + 260, U = { t: { value: 0 }, s: { value: shore(tr, 0, z0) }, fogC: { value: new T.Color(sky) } };
      const g = new T.PlaneGeometry(w, 150); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, vertexShader: "varying vec3 p; varying float d; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; vec4 v = viewMatrix * w; d = -v.z; gl_Position = projectionMatrix * v; }",
        fragmentShader: `varying vec3 p; varying float d; uniform float t, s; uniform vec3 fogC;
          void main(){ float sh = s + sin(p.x * .05) * 3.2 + sin(p.x * .13 + 1.) * 1.1, e = sh - p.z - 1.; if (e < -3.4) discard; vec2 q = p.xz;      // 岸より内側の、くぼんだ砂からは海をのぞかせない
            float a = sin(q.x * .55 + q.y * 1.3 + t * 1.3) + sin(q.x * -.8 + q.y * .9 - t * 1.1) + sin(q.x * .23 + q.y * 2.1 + t * 1.9) * .7, b = sin(q.x * 2.3 + t * 2.) * sin(q.y * 3.1 - t * 1.6) + a * .35;
            vec3 c = mix(vec3(${q[0]}), vec3(${q[1]}), smoothstep(0., 26., e)) + vec3(.05, .05, .045) * a * ${q[4] || '1.'}; c = max(c, vec3(0.)) + vec3(${q[2]}) * pow(max(0., b * .62), 5.);
            float f = e - 1.2 - sin(t * .8 + p.x * .12) * 1.3 + sin(p.x * 1.7 + t) * .22; c = mix(c, vec3(${q[3] || '.95, .9, .84'}), smoothstep(.9, 0., abs(f)) * .85 + smoothstep(1.6, 0., abs(f - 5.5 - a * .4)) * .22);
            gl_FragColor = vec4(mix(c, fogC, smoothstep(50., 165., d)), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }` })); m.position.set((x0 + x1) / 2, -0.42, U.s.value + 6 - 75); root.add(m); tick.push(t => { U.t.value = t; }); k.sea((x, z) => z - shore(tr, x, z0));
  };
  G.VENUES.beach = {
    jp: "海辺", sky: "#f0b48c", sun: "#ffc88a", sunI: 3.3, hemi: ["#f3c9b0", "#8f7a6e", 1.05], dir: [-0.95, 0.74, -0.28], fog: [50, 165], env3: ["#e0a890", "#ffd9a0", "#a08a68"], dust: 1.02,
    ground: ["#dcc08c", "#e6cd9c", "#cfb27e"], blade: ["#a8a860", "#b8b270", "#c8bf84", "#98985a"], grass: 2600, isle: ["#d9bf8c", "#f3f1ea"], pier: "wood", post: "#7d5c3c", side: "#8a6844",
    line: { c: "#f6f1e4", w: 0.2, in: 0.35, on: "asphalt" }, pipe: ["#f3f1ea", "#e0563a", "#2a9d9a", "#2b3038"],
    hills: ({ tr, noise, z0 }) => (x, z) => { const d = z - shore(tr, x, z0), s = G.smooth01((d + 6) / 9); return -2.4 + s * (2.25 + noise(x * 0.07, z * 0.07) * 0.9 * G.smooth01(d / 14)); },
    dry: (p) => p.y > -0.05,
    // 舗装の白線（駐車のます目）
    road(c, s, lat, half, tr) { if (tr.surface(s, 0) === "wood") { c.multiplyScalar([1.12, 0.8, 1, 0.88][Math.floor(s / 1.5) % 4]); return; } },
    paint(c, x, z, y, noise, tr) { if (y < 0) c.multiplyScalar(0.62 + 0.38 * G.smooth01((y + 0.7) / 0.7)); if (tr.def.lot && y > -0.4) { const n = noise(x * 0.4, z * 0.4); c.setRGB(0.14, 0.2, 0.31).multiplyScalar(0.85 + n * 0.3); const k = G.smooth01((noise(x * 0.09 + 4, z * 0.09) - 0.66) * 7 + (n - 0.5) * 0.5); c.r += (0.62 - c.r) * k; c.g += (0.48 - c.g) * k; c.b += (0.28 - c.b) * k; } },
    isleTop({ f, tr, group, h }) { for (let s = f.s0 + 5; s < f.s0 + f.len - 4; s += 4) { const q = tr.at(s, f.c), g = group(q.x, tr.lerpAt(tr.y, s) + h, q.z, q.dir); g("#f07a22", 0, 0.06, 0, 0.9, 0.12, 0.9); g("#f07a22", 0, 0.45, 0, 0.5, 0.7, 0.5); g("#f4f4f0", 0, 0.85, 0, 0.36, 0.24, 0.36); g("#f07a22", 0, 1.12, 0, 0.22, 0.34, 0.22); } },
    dress(k) {
      const { T, tr, root, r, box, group, beside, clear, nearest, landY, hills, tick, x0, x1, z0, z1, SH } = k;
      k.stand(); k.crowd(30); k.tents(3);
      // 海：波のしま、浅瀬、夕日のきらめき、波打ちぎわの泡
      G.makeSea(k, shore, this.sky, this.seaCol || ['.13, .42, .42', '.04, .17, .26', '1.6, .82, .4']);
      const spot = (n, H, W, f, pad) => { for (let i = 0, q = 0; i < 500 && q < n; i++) { const x = x0 - 30 + r() * (x1 - x0 + 60), z = z0 - 16 + r() * (z1 - z0 + 46), u = nearest(x, z), y = landY(x, z); if (u[1] - tr.half[u[0]] - tr.runoff < W + (pad || 0.8) || y < 0 || !clear(x, z, H, W)) continue; f(group(x, y, z, r() * 6.28), q++, x, y, z); } };
      // 駐車している本物の車（ラジコンから見ると巨大）
      spot(tr.def.lot ? 12 : 5, 5, 7.6, (g, i) => { const c = ["#c9cdd2", "#8c2f2f", "#2f4a6e", "#e8e4da", "#3b3f45", "#5f7f68"][i % 6]; g(c, 0, 2.1, 0, 5.6, 1.8, 14); g(c, 0, 3.05, 0.4, 5.3, 0.5, 13); g("#26303a", 0, 4.0, -0.7, 4.9, 1.7, 7.4); g(c, 0, 4.95, -0.8, 4.7, 0.3, 6.4); for (const u of [-1, 1]) { for (const v of [-4.2, 4.4]) { g("#1c1d21", u * 2.6, 1.15, v, 0.9, 2.2, 2.3); g("#a9afb8", u * 3.02, 1.15, v, 0.1, 1.2, 1.2); } g("#fff0c0", u * 1.9, 2.4, 7.02, 1.2, 0.6, 0.1); g("#d0302c", u * 2, 2.5, -7.02, 1, 0.6, 0.1); } g("#e8e4da", 0, 1.6, 7.05, 1.8, 0.6, 0.1); });
      // 駐車のます目（白線）
      if (tr.def.lot) for (let x = x0 - 20; x < x1 + 20; x += 6.4) for (const z of [z1 + 13, (z0 + z1) / 2 + 4]) { const u = nearest(x, z); if (u[1] - tr.half[u[0]] - tr.runoff < 9) continue; box("#f1ecdd", x, landY(x, z) + 0.03, z, 0.28, 0.06, 13); }
      // やしの木
      spot(16, 17, 4.6, (g) => { const h = 12 + r() * 3; for (let i = 0; i < 9; i++) g(i % 2 ? "#96724a" : "#85633f", Math.sin(i * 0.22) * 1.1, (i + 0.5) * h / 9, 0, 1.05 - i * 0.045, h / 9 + 0.05, 1.05 - i * 0.045); for (let a = 0; a < 8; a++) for (let j = 0; j < 5; j++) { const c = a * 0.785; g(j % 2 ? "#5d8a4a" : "#6d9a52", 1 + Math.cos(c) * (0.8 + j * 1.15), h + 0.8 + j * 0.3 - j * j * 0.24, Math.sin(c) * (0.8 + j * 1.15), 1.5, 0.22, 1.1 - j * 0.13, -c); } }, 1.5);
      // パラソルと浮き輪、流木
      spot(12, 5, 2.6, (g, i) => { g("#f0eee6", 0, 2.4, 0, 0.18, 4.8, 0.18); for (let j = 0; j < 3; j++) for (let a = 0; a < 8; a++) { const c = a * 0.785, q = 0.7 + j * 0.85; g(a % 2 ? SH[i % 8] : "#f4f1e6", Math.cos(c) * q, 4.9 - j * 0.35, Math.sin(c) * q, 1, 0.18, 0.62 + j * 0.5, -c); } g(SH[(i + 3) % 8], 2.2, 0.08, 0.6, 2, 0.12, 4.2); });
      spot(26, 1, 1, (g) => { if (r() < 0.5) { const s = 0.5 + r(); g("#a59c8c", 0, s * 0.25, 0, s * 1.4, s * 0.8, s); g("#b6ad9c", s * 0.4, s * 0.5, 0, s * 0.7, s * 0.5, s * 0.7, 0.6); } else { g("#a88a66", 0, 0.2, 0, 3.4, 0.4, 0.45); g("#97795a", 0.8, 0.45, 0.3, 1.4, 0.26, 0.3, 0.7); } });
      // 灯台と沖のボート
      { const x = x1 + 6, z = shore(tr, x, z0) - 26, q = group(x, -1, z, 0); for (let i = 0; i < 9; i++) q(i % 2 ? "#d8433a" : "#f4f1e6", 0, 1.5 + i * 2.4, 0, 6 - i * 0.34, 2.42, 6 - i * 0.34); q("#2b3038", 0, 23, 0, 4.6, 0.5, 4.6); q("#ffe9a0", 0, 24.4, 0, 2.4, 2.4, 2.4); q("#d8433a", 0, 26, 0, 3.2, 0.9, 3.2); q("#8a8378", 0, 0, 0, 12, 1.8, 12, 0.3); }
      for (let i = 0; i < 4; i++) { const x = x0 + (i + 0.6) * (x1 - x0) / 4, z = shore(tr, x, z0) - 20 - r() * 14, q = group(x, -0.5, z, r() * 6); q(SH[i], 0, 0.6, 0, 2.4, 1.2, 7); q("#f4f1e6", 0, 1.3, 0, 2.6, 0.25, 7.2); q("#8c6a42", 0, 4.4, 0.4, 0.2, 7, 0.2); for (let j = 0; j < 6; j++) q("#f4f1e6", 0, 2.2 + j, -1.3 + j * 0.2, 0.08, 1, 3.4 - j * 0.5); }
      // 横風の吹き流し
      for (const f of tr.winds) for (let s = f.s0 + 3; s < f.s0 + f.len; s += 14) { const p = beside(s, -1, 0.9); if (!clear(p.x, p.z, 4.6, 0.3)) Object.assign(p, beside(s, 1, 0.9)); const q = group(p.x, p.y, p.z, Math.atan2(f.x || 0, f.z || 0)); q("#f0eee6", 0, 2.2, 0, 0.14, 4.4, 0.14); for (let j = 0; j < 5; j++) q(j % 2 ? "#f4f1e6" : "#e0563a", 0, 4.1 - j * 0.1, 0.35 + j * 0.55, 0.7 - j * 0.08, 0.7 - j * 0.08, 0.56); }
    },
  };
})(window.GAME);
