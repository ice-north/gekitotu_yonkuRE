// game/view/townTex.js - 町の模型の材質。芝・瓦・板壁・舗装などの模様を1組にまとめ、箱1つずつに貼り分ける
//   模様は明るさの倍率（まん中の灰色＝そのまま）なので、箱の色・季節の色・夕方の光は、いままでどおりに効く
(function (G) {
  const S = 128, NAMES = ["plain", "grass", "road", "tile", "board", "stucco", "metal", "stone", "sand", "leaf", "wood", "soil", "snow", "brick", "wave", "window", "door"];
  // 模様1回分の長さ（ます）。0＝面いっぱいに1枚
  const SIZE = [2.4, 1.7, 1.5, 0.62, 0.7, 1.1, 0.5, 1, 2.2, 0.9, 0.8, 1.4, 2, 0.6, 1.6, 0, 0], ID = {}; NAMES.forEach((n, i) => { ID[n] = i; });
  let atlas = null;
  const make = (T) => {
    let sd = 41; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, all = new Uint8Array(S * S * 4 * NAMES.length), g = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
    const spot = (x, n, w, h, lo, hi, a) => { for (let i = 0; i < n; i++) { const X = r() * S, Y = r() * S, W = w * (0.6 + r() * 0.8), H = h * (0.6 + r() * 0.8), v = lo + r() * (hi - lo); x.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},${a})`; for (const u of [0, -S]) for (const k of [0, -S]) if (X + u + W > 0 && Y + k + H > 0) x.fillRect(X + u, Y + k, W, H); } };      // はしをまたぐ分は、反対がわにも描く
    const paint = {
      plain: (x) => { spot(x, 220, 5, 5, 112, 144, 0.25); },
      grass: (x) => { spot(x, 60, 22, 18, 100, 150, 0.14); spot(x, 1500, 1.6, 4.5, 78, 182, 0.5); spot(x, 26, 2.4, 2.4, 205, 235, 0.6); },
      road: (x) => { spot(x, 30, 26, 20, 104, 146, 0.18); spot(x, 1400, 1.7, 1.7, 84, 176, 0.5); x.strokeStyle = "rgba(66,66,70,.5)"; x.lineWidth = 1; for (let i = 0; i < 2; i++) { x.beginPath(); let a = 20 + r() * 80, b = 14 + r() * 20; x.moveTo(a, b); for (let j = 0; j < 7; j++) { a += r() * 14 - 7; b += 6 + r() * 6; x.lineTo(a, b); } x.stroke(); } },
      // 瓦：1段ごとに下の影、1枚ごとに丸み
      tile: (x) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 118 + r() * 26; for (let k = 0; k < 16; k++) { x.fillStyle = g(v * (0.76 + 0.4 * Math.sin((k + 0.5) / 16 * Math.PI))); x.fillRect(i * 16 + k, j * 16, 1, 16); } x.fillStyle = "rgba(28,26,32,.62)"; x.fillRect(i * 16, j * 16 + 13, 16, 3); x.fillStyle = "rgba(255,255,255,.24)"; x.fillRect(i * 16 + 3, j * 16, 10, 2); } },
      board: (x) => { for (let j = 0; j < 8; j++) { x.fillStyle = g(118 + r() * 20); x.fillRect(0, j * 16, S, 16); x.fillStyle = "rgba(60,50,44,.55)"; x.fillRect(0, j * 16 + 14, S, 2); x.fillStyle = "rgba(255,255,255,.2)"; x.fillRect(0, j * 16, S, 2); } spot(x, 130, 20, 1, 96, 150, 0.3); },
      stucco: (x) => { spot(x, 24, 30, 26, 112, 142, 0.22); spot(x, 500, 2, 2, 104, 150, 0.35); spot(x, 9, 2.5, 34, 88, 104, 0.22); },
      metal: (x) => { for (let i = 0; i < S; i++) { x.fillStyle = g(126 + 34 * Math.sin(i / S * Math.PI * 16)); x.fillRect(i, 0, 1, S); } spot(x, 14, 3, 30, 84, 110, 0.2); x.fillStyle = "rgba(50,50,56,.35)"; x.fillRect(0, 126, S, 2); },
      stone: (x) => { spot(x, 26, 30, 26, 108, 146, 0.22); spot(x, 700, 1.8, 1.8, 98, 156, 0.4); x.fillStyle = "rgba(64,64,68,.55)"; for (const k of [0, 64]) { x.fillRect(k, 0, 2, S); x.fillRect(0, k, S, 2); } x.fillStyle = "rgba(255,255,255,.22)"; for (const k of [2, 66]) { x.fillRect(k, 0, 1, S); x.fillRect(0, k, S, 1); } },
      sand: (x) => { for (let j = 0; j < S; j++) for (let i = 0; i < S; i += 2) { x.fillStyle = g(127 + 9 * Math.sin(j / S * Math.PI * 14 + 1.3 * Math.sin(i / S * Math.PI * 4))); x.fillRect(i, j, 2, 1); } spot(x, 1100, 1.5, 1.5, 96, 164, 0.4); },
      leaf: (x) => { x.fillStyle = g(104); x.fillRect(0, 0, S, S); for (let i = 0; i < 520; i++) { const v = 74 + i / 520 * 100 + r() * 24, a = r() * S, b = r() * S, q = 4 + r() * 5; x.fillStyle = g(v); for (const u of [0, -S, S]) for (const k of [0, -S, S]) { x.beginPath(); x.arc(a + u, b + k, q, 0, 7); x.fill(); } } },
      wood: (x) => { for (let i = 0; i < 6; i++) { x.fillStyle = g(114 + r() * 28); x.fillRect(i * 22, 0, 22, S); x.fillStyle = "rgba(44,34,28,.6)"; x.fillRect(i * 22, 0, 2, S); } spot(x, 150, 1.4, 26, 84, 160, 0.3); },
      soil: (x) => { spot(x, 34, 20, 14, 98, 152, 0.3); spot(x, 520, 3.4, 2.6, 82, 176, 0.45); },
      snow: (x) => { spot(x, 30, 32, 20, 120, 140, 0.22); spot(x, 90, 1.6, 1.6, 150, 180, 0.6); },
      brick: (x) => { x.fillStyle = g(158); x.fillRect(0, 0, S, S); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { x.fillStyle = g(108 + ((i + 4) % 4 * 13 + j * 29) % 34); x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } },
      wave: (x) => { for (let i = 0; i < 90; i++) { const a = r() * S, b = r() * S, w = 10 + r() * 22, v = r() < 0.5 ? 172 : 92; x.fillStyle = `rgba(${v},${v},${v},.3)`; for (const u of [0, -S]) { x.beginPath(); x.ellipse(a + u, b, w / 2, 1.5, 0, 0, 7); x.fill(); } } },
      // 窓：白いわく、空を映すガラス、上の影、下のレースのカーテン
      window: (x) => { x.fillStyle = "rgb(136,146,168)"; x.fillRect(0, 0, S, S); const p = (a, b, w, h) => { const q = x.createLinearGradient(0, b, 0, b + h); q.addColorStop(0, "rgb(34,48,88)"); q.addColorStop(0.5, "rgb(66,92,146)"); q.addColorStop(1, "rgb(92,116,172)"); x.fillStyle = q; x.fillRect(a, b, w, h); x.fillStyle = "rgba(210,228,255,.34)"; x.beginPath(); x.moveTo(a + w * 0.2, b + h); x.lineTo(a + w * 0.7, b); x.lineTo(a + w, b); x.lineTo(a + w * 0.5, b + h); x.fill(); }; p(13, 13, 47, 102); p(68, 13, 47, 102); x.fillStyle = "rgba(20,22,34,.5)"; x.fillRect(13, 13, 102, 9); },
      door: (x) => { x.fillStyle = g(132); x.fillRect(0, 0, S, S); x.strokeStyle = "rgb(62,58,56)"; x.lineWidth = 9; x.strokeRect(5, 5, S - 10, S - 10); x.lineWidth = 5; x.strokeStyle = "rgb(86,82,80)"; x.strokeRect(26, 74, S - 52, 38); x.fillStyle = "rgb(150,176,205)"; x.fillRect(26, 22, S - 52, 38); x.fillStyle = "rgb(250,225,150)"; x.fillRect(100, 62, 10, 10); },
    };
    const c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d", { willReadFrequently: true });
    NAMES.forEach((n, l) => { x.fillStyle = g(128); x.fillRect(0, 0, S, S); paint[n](x); const d = x.getImageData(0, 0, S, S).data; for (let j = 0; j < S; j++) all.set(d.subarray((S - 1 - j) * S * 4, (S - j) * S * 4), (l * S + j) * S * 4); });      // 絵の下を、面の下に
    const t = new T.DataArrayTexture(all, S, S, NAMES.length); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  };
  // ----- 色と形から、材質を決める -----
  const set = (s) => new Set(s.split(" ").map(c => "#" + c));
  const GRASS = set("7fae58 77a552 8c9a6a 7f8d62 7f9466 748a5e 86ad66 7da45f 86b862 7cae5a 74b45c 68a852 6fae58"), SNOW = set("eef3f6 e2eaf0 dfe9ee b8cfcf eef4f7 ffffff fff"), SAND = set("e6d3a0 dfca94 e8d29a"), LEAF = set("3f7440 4a8248 3a6c3c 4f8f45 5c9f50 5a8f4c 4a8a40 5fa052"), ROAD = set("6f7480 8d929c 5a5f6c 3c4250"), WOOD = set("6b4a2e 8a5a34 7a6a58 a87c48 c79a62 8a6236 6b4f36 8a5a3a a87848 a5713a c98a50 c79a66 bf9160 6f4526 b98a54 8a6238 c89a64"), SOIL = set("c08a4c b98d5a a5845a 93744e 82663f b8946a a87c4a 8a6240 64452b 77716a b7ad97"), STONE = set("c9c6bb b9bab4 b1b2ad d2dae2 b4c8dc 8fa3bc a4b6cb a8a29a b0aca2 c4c0b4"), ROOF = set("b5493a 3f6fa0 55606c 8a5a3a 4a7a68 4a5a6c 56687c a8463a b8503f 3f5a4c 4a6a5a 7a4634 8a5240 7a4c2c 2a5446 b32424"), WALL = set("f1e6cf e9d5c0 dfe5e6 f3dfa9 d8c4b0 e8eef0 e9d5b0 efe0bd efe6d2 f1ead8 e8d8c0 c8d4d8 e4dccb"), BOARD = set("3a6f5c c9a06a"), METAL = set("d8dce2 2f62b8 3a72cc 4a82da 8a98a4 c24a3a d0584a 2f6ca8 3a7cba 4a8cca c23f2e e0a02c 3f8a68 d8dcdc 7a4c8c d86f2c 5d6470 98a4b0"), DOOR = set("6b4a2e 7a4c2c 4a5260 5a4632 4a5a6c 3f8a6a"), BRICK = set("c9a08a c0957e 6a7688");
  const kind = (b, glow) => {
    if (b[8]) return ID[b[8]]; const [x, , z, w, h, d, c] = b; if (glow) return d <= 0.05 && h >= 0.13 && h <= 0.7 && w <= 1.5 ? ID.window : 0;
    if (d <= 0.05 && h >= 0.28 && h < 1 && w >= 0.12 && w < 1 && DOOR.has(c)) return ID.door; if (ROOF.has(c) && h <= 0.3 && w > 0.5) return ID.tile; if (METAL.has(c) && Math.max(w, d) > 0.8 && h > 0.05) return ID.metal; if (WALL.has(c)) return Math.abs(Math.round(x * 7 + z * 13)) % 5 < 2 ? ID.board : ID.stucco;
    return GRASS.has(c) ? ID.grass : SNOW.has(c) && w > 0.3 ? ID.snow : SAND.has(c) ? ID.sand : LEAF.has(c) ? ID.leaf : ROAD.has(c) ? ID.road : WOOD.has(c) ? ID.wood : SOIL.has(c) ? ID.soil : STONE.has(c) ? ID.stone : BOARD.has(c) ? ID.board : BRICK.has(c) ? ID.brick : c === "#4f94bd" ? ID.wave : 0;
  };
  // l＝箱の並び（[中心x,y,z, 幅,高さ,奥行, 色, 向き, 材質の名前]）に合う形を返す
  // 風：t＝時間 a＝強さ（雨の日は強め、動きをひかえる設定なら0）
  const wind = { t: { value: 0 }, a: { value: 1 } };
  // 影のふちのぼかしを、4か所を読んで混ぜるだけにする（もとの式は、1点ごとに20回以上読む）
  const soft = (s) => {
    const c = THREE.ShaderChunk.shadowmap_pars_fragment, i = c.indexOf("#if defined( SHADOWMAP_TYPE_PCF )"), j = c.indexOf("#endif", i) + 6; if (i < 0) return;
    s.fragmentShader = s.fragmentShader.replace("#include <shadowmap_pars_fragment>", () => c.slice(0, i) + `
      vec2 tS = shadowCoord.xy * shadowMapSize - .5, tF = fract(tS), tD = 1. / shadowMapSize, tU = (floor(tS) + .5) * tD; float tZ = shadowCoord.z;
      shadow = mix(mix(texture2DCompare(shadowMap, tU, tZ), texture2DCompare(shadowMap, tU + vec2(tD.x, 0.), tZ), tF.x), mix(texture2DCompare(shadowMap, tU + vec2(0., tD.y), tZ), texture2DCompare(shadowMap, tU + tD, tZ), tF.x), tF.y);
` + c.slice(j));
  };
  G.townTex = {
    wind,
    kind: (b, glow) => NAMES[kind(b, glow)], names: NAMES,
    geo(T, base, l, glow) { const g = base.clone(), a = new Float32Array(l.length * 2); l.forEach((b, i) => { a[i * 2] = kind(b, glow); a[i * 2 + 1] = SIZE[a[i * 2]]; }); g.setAttribute("aTx", new T.InstancedBufferAttribute(a, 2)); if (l.some(b => b[9])) g.setAttribute("aSw", new T.InstancedBufferAttribute(Float32Array.from(l, b => b[9] || 0), 1)); return g; },
    // m（MeshLambertMaterial。てかりの計算がない分、軽い）に、模様を貼る仕組みを足す。big＝机など、大きい物は模様も大きく
    dress(T, m, big) {
      m.onBeforeCompile = (s) => {
        s.uniforms.tAt = { value: atlas || (atlas = make(T)) }; s.uniforms.uWt = wind.t; s.uniforms.uWa = wind.a;
        s.vertexShader = "attribute vec2 aTx; attribute float aSw; uniform float uWt; uniform float uWa; varying vec3 vTu; varying vec3 vTg;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          { vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), q = position * sc + instanceMatrix[3].xyz, n = abs(normal);
            vec2 u = n.y > .4 ? (n.z > .2 ? vec2(q.x, -q.z * 1.25) : q.xz * vec2(1., -1.)) : n.x > .7 ? vec2(q.z, q.y) : q.xy;
            if (aTx.y > 0.) u /= aTx.y * ${big ? big.toFixed(1) : "1."}; else { u = (n.x > .7 ? vec2(position.z, position.y) : position.xy) + .5; if (aTx.x < 15.5) u.x *= max(1., floor((n.x > .7 ? sc.z : sc.x) / .34 + .5)); }
            if (aTx.x > ${ID.wave - 0.5} && aTx.x < ${ID.wave + 0.5}) u.x -= uWt * uWa * .05;      // 川は流れる
            if (aSw > .5) { float hy = max(0., q.y - aSw + 1.), ph = instanceMatrix[3].x * .32 + instanceMatrix[3].z * .21, gu = .45 + .55 * sin(uWt * .43 - ph * .6), sw = (sin(uWt * 1.5 - ph) * gu + sin(uWt * 3.1 - ph * 2.3) * .22) * uWa * .085 * hy; transformed.xz += vec2(sw, sw * .35) / sc.xz; }      // 木は、上ほど大きく揺れる。風は町を左から右へ渡る
            vTu = vec3(u, aTx.x); vTg = vec3(q.y, n.y > .4 ? 0. : 1., q.x * .37 + q.z * .23); }`);
        s.fragmentShader = "precision highp sampler2DArray; uniform sampler2DArray tAt; varying vec3 vTu; varying vec3 vTg; vec3 tK;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          float tL = floor(vTu.z + .5); tK = texture(tAt, vec3(vTu.xy, tL)).rgb * 2.;
          if (tL == 1. || tL == 2. || tL == 7. || tL == 8. || tL == 11. || tL == 12.) tK *= mix(1., texture(tAt, vec3(vTu.yx * .21 + .3, 5.)).r * 2., 1.3);      // 広い地面は、くり返しが見えないよう、ゆっくりした濃淡を重ねる
          diffuseColor.rgb *= tK; ${big ? "" : "if (vTg.y > .5) diffuseColor.rgb *= mix(.66, 1., smoothstep(-.02, .26, vTg.x));"}      // 壁の足もとは、うす暗く`)
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n if (tL == 15.) totalEmissiveRadiance *= tK.b > 1.32 && tK.r > .95 ? .25 : 1.15;");
        soft(s);
      }; m.customProgramCacheKey = () => "townTex" + (big || 0); return m;
    },
    // ----- 看板：文字を1枚の絵にまとめて、板に貼る。l＝{ t 文字, x, y（下）, z, w, h, bg, fg, tip 上向きの角度 } -----
    signs(T, l) {
      if (!l.length) return null; const W = 1024, R = 64, c = document.createElement("canvas"), key = {}, put = []; let X = 0, Y = 0; for (const s of l) { const k = [s.t, s.bg, s.fg, (s.w / s.h).toFixed(2)].join(); if (!key[k]) { const w = Math.min(W, Math.round(R * s.w / s.h)); if (X + w > W) { X = 0; Y += R; } key[k] = [X, Y, w, s]; X += w; } put.push(key[k]); }
      c.width = W; c.height = T.MathUtils.ceilPowerOfTwo(Y + R); const x = c.getContext("2d"), H = c.height; x.textAlign = "center"; x.textBaseline = "middle"; for (const [a, b, w, s] of Object.values(key)) { x.fillStyle = s.bg; x.fillRect(a, b, w, R); x.strokeStyle = s.fg; x.globalAlpha = 0.55; x.lineWidth = 3; x.strokeRect(a + 5, b + 5, w - 10, R - 10); x.globalAlpha = 1; x.fillStyle = s.fg; x.font = "800 42px 'Gekitotu Dot','Hiragino Sans','Yu Gothic','Noto Sans JP',sans-serif"; x.fillText(s.t, a + w / 2, b + R / 2 + 2, w - 18); }
      const p = [], u = [], n = [], ix = []; l.forEach((s, i) => { const a = s.tip || 0, dy = Math.cos(a) * s.h, dz = -Math.sin(a) * s.h, [cx, cy, w] = put[i]; for (const [e, f] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { p.push(s.x + e * s.w, s.y + f * dy, s.z + f * dz); n.push(0, Math.sin(a), Math.cos(a)); u.push((cx + 1 + (e + 0.5) * (w - 2)) / W, 1 - (cy + 1 + (1 - f) * (R - 2)) / H); } const q = i * 4; ix.push(q, q + 1, q + 2, q, q + 2, q + 3); });
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: "#fff", emissiveIntensity: 0, roughness: 0.7 })); m.receiveShadow = true; m.frustumCulled = false; return m;
    },
    // 海：沖はゆるくうねり、2枚の波もようがすれちがって光がゆらぐ
    swell(m) {
      m.onBeforeCompile = (s) => {
        s.uniforms.uWt = wind.t; s.uniforms.uWa = wind.a;
        s.vertexShader = "attribute float aDp; uniform float uWt; uniform float uWa;\n" + s.vertexShader.replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
          float s1 = position.x * .55 + position.y * .8 + uWt * .8, s2 = position.x * -.9 + position.y * .4 + uWt * .55, sA = aDp * uWa; objectNormal.xy -= vec2(cos(s1) * .55 - cos(s2) * .9, cos(s1) * .8 + cos(s2) * .4) * .07 * sA;`)
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed.z += (sin(s1) + sin(s2)) * .045 * sA;");
        s.fragmentShader = "uniform float uWt; uniform float uWa;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= mix(1., texture2D(map, vMapUv * vec2(.61, .73) + vec2(.37 - uWt * .007 * uWa, .21 + uWt * .004 * uWa)).r * 1.22, .75);");
      }; m.customProgramCacheKey = () => "townSea"; return m;
    },
    // 海の波もよう
    ripple(T) { let k = 9; const r = () => (k = k * 16807 % 2147483647) / 2147483647, c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 512; x.fillStyle = "#e4e4e4"; x.fillRect(0, 0, 512, 512); x.lineCap = "round"; for (let i = 0; i < 520; i++) { const a = r() * 512, b = r() * 512, w = 8 + r() * 26, up = r() < 0.5; x.strokeStyle = up ? "rgba(255,255,255,.55)" : "rgba(150,170,190,.38)"; x.lineWidth = 1.5 + r() * 2; for (const u of [0, -512]) for (const v of [0, -512]) { x.beginPath(); x.moveTo(a + u, b + v); x.quadraticCurveTo(a + u + w / 2, b + v - 5, a + u + w, b + v); x.stroke(); } } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(7, 5); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; },
    // 三角屋根（棟は左右。幅・高さ・奥行を1とした形）
    gable(T) { const g = new T.BufferGeometry(), p = [], n = [], ix = [], quad = (v, nn) => { const q = p.length / 3; for (const a of v) { p.push(...a); n.push(...nn); } for (let i = 2; i < v.length; i++) ix.push(q, q + i - 1, q + i); }, k = Math.SQRT1_2; quad([[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, 0], [-.5, .5, 0]], [0, k, k]); quad([[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, 0], [.5, .5, 0]], [0, k, -k]); quad([[.5, -.5, .5], [.5, -.5, -.5], [.5, .5, 0]], [1, 0, 0]); quad([[-.5, -.5, -.5], [-.5, -.5, .5], [-.5, .5, 0]], [-1, 0, 0]); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; },
  };
})(window.GAME);
