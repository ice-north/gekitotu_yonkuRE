// game/view/carDecal.js - マシンに貼る絵（数字・線・マーク）
// ボクセルの細かさに関係なく、くっきりした絵を上・左右・ウイング・正面から投影して貼る。
// 透明な所は車体の色がそのまま出るので、色替えとも両立する。絵の設計は game/data/carModels.js の decal(d)
// 座標はすべて mm。top/wing は [x, z]（前に立つ人が読める向き）、side は [z, y]、front は [x, y]
(function (G) {
  const SIZE = 2048, X0 = 48, Y1 = 57, Z0 = 78, Z1 = 63;
  const BOX = { top: [0, 0, 8], left: [800, 0, 8], right: [800, 480, 8], wing: [800, 1000, 16], front: [0, 1200, 8] };   // 画像の中の置き場所と 1mm あたりの点数
  const LAYER = ["none", "top", "left", "right", "wing", "front", "hub"];
  const FONT = '"Arial Black", "Helvetica Neue", Arial, sans-serif';

  // 図形を描く道具。pt = [a,b](mm) → 画像の座標
  function tools(c, pal, pt, k) {
    const col = (m) => pal[m] || m, path = (pts, close) => { c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](...pt(p))); if (close) c.closePath(); };
    const g = {
      poly(m, pts) { c.fillStyle = col(m); path(pts, true); c.fill(); },
      line(m, pts, w) { c.strokeStyle = col(m); c.lineWidth = w * k; c.lineJoin = "round"; c.lineCap = "butt"; path(pts); c.stroke(); },
      box(m, a, b, r) {
        const p = pt(a), q = pt(b), x = Math.min(p[0], q[0]), y = Math.min(p[1], q[1]);
        c.fillStyle = col(m); c.beginPath(); c.roundRect(x, y, Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), (r || 0) * k); c.fill();
      },
      circle(m, a, r) { const p = pt(a); c.fillStyle = col(m); c.beginPath(); c.arc(p[0], p[1], r * k, 0, 7); c.fill(); },
      // 文字。size＝文字の高さ(mm)
      text(m, s, a, size, o) {
        o = o || {}; const p = pt(a);
        c.save(); c.translate(p[0], p[1]); if (o.italic) c.transform(1, 0, -0.2, 1, 0, 0); c.scale(o.space || 1, 1);
        c.font = `900 ${size * k * 1.36}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
        const b = c.measureText(s), y = (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2;
        if (o.edge) { c.strokeStyle = col(o.edge); c.lineWidth = (o.ew || 1) * k; c.strokeText(s, 0, y); }
        c.fillStyle = col(m); c.fillText(s, 0, y); c.restore();
      },
      star(m, a, r) { const p = pt(a); c.fillStyle = col(m); c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, d = (i % 2 ? 0.45 : 1) * r * k; c.lineTo(p[0] + Math.cos(q) * d, p[1] + Math.sin(q) * d); } c.fill(); },
      arc(m, a, r, w) { const p = pt(a); c.strokeStyle = col(m); c.lineWidth = w * k; c.beginPath(); c.arc(p[0], p[1] - r * k * 0.35, r * k * 0.95, 0.95, Math.PI - 0.95); c.stroke(); },
      // 自作のマーク：羽の付いた炎・ハチ・キツネの顔
      wings(m, a, w, h) {
        const p = pt(a), W = w * k / 2, H = h * k / 2; c.fillStyle = col(m);
        for (const s of [1, -1]) for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(p[0] + s * W * 0.16, p[1] + H * (i * 0.3 - 0.35)); c.quadraticCurveTo(p[0] + s * W * 0.7, p[1] + H * (i * 0.35 - 1.1), p[0] + s * W * (1 - i * 0.14), p[1] + H * (i * 0.42 - 0.9)); c.quadraticCurveTo(p[0] + s * W * 0.6, p[1] + H * (i * 0.42 - 0.1), p[0] + s * W * 0.16, p[1] + H * (i * 0.3 - 0.05)); c.fill(); }
        c.beginPath(); c.moveTo(p[0], p[1] - H * 1.2); c.bezierCurveTo(p[0] + W * 0.42, p[1] - H * 0.2, p[0] + W * 0.26, p[1] + H, p[0], p[1] + H); c.bezierCurveTo(p[0] - W * 0.26, p[1] + H, p[0] - W * 0.42, p[1] - H * 0.2, p[0], p[1] - H * 1.2); c.fill();
      },
      // 炎：a=根元の中心、w=長さ(mm、マイナスで後ろ向き)、h=太さ。m2 は縁の色
      flame(m, a, w, h, m2) {
        const draw = (col2, g) => { c.fillStyle = col(col2); c.beginPath(); const P = (u, v) => pt([a[0] + u * w, a[1] + v * h]);
          const q = [[-0.02 - g, 0], [0.1, 0.42 + g], [0.34, 0.5 + g], [0.28, 0.24], [0.62, 0.46 + g], [0.55, 0.14], [1 + g, 0.3], [0.72, 0], [0.86 + g, -0.24], [0.5, -0.12], [0.56, -0.48 - g], [0.26, -0.22], [0.2, -0.5 - g], [0.06, -0.3 - g]];
          c.moveTo(...P(...q[0])); for (let i = 1; i < q.length; i += 1) { const e = P(...q[i]); c.lineTo(e[0], e[1]); } c.closePath(); c.lineJoin = "round"; if (g) { c.strokeStyle = col(col2); c.lineWidth = 1.2 * k; c.stroke(); } c.fill(); };
        if (m2) draw(m2, 0.03); draw(m, 0);
      },
      // 稲妻
      bolt(m, a, w) { const p = pt(a), u = w * k / 10; c.fillStyle = col(m); c.beginPath(); [[1, -8], [-4, 1], [-0.6, 1], [-2, 8], [4, -2], [0.6, -2], [3, -8]].forEach(q => c.lineTo(p[0] + q[0] * u, p[1] + q[1] * u)); c.fill(); },
      bee(a, w) {
        const p = pt(a), u = w * k / 22; c.save(); c.translate(p[0], p[1]); c.rotate(-0.35);
        const e = (m, x, y, rx, ry, q) => { c.fillStyle = m; c.beginPath(); c.ellipse(x * u, y * u, rx * u, ry * u, q || 0, 0, 7); c.fill(); };
        e("#2a2a2e", -2.5, -5.5, 6.5, 2.6, 0.7); e("#2a2a2e", 3.5, -6, 6, 2.4, -0.5); e("#9fc4d6", -2.5, -5.5, 5.4, 1.7, 0.7); e("#9fc4d6", 3.5, -6, 4.9, 1.5, -0.5);
        e("#1a1a1c", 4.5, 1.5, 7.2, 4.6, 0.12); e("#ffc21c", 4.5, 1.5, 6.4, 3.8, 0.12);
        c.fillStyle = "#1a1a1c"; for (const x of [1.4, 4.6, 7.8]) c.fillRect(x * u, -2.3 * u, 1.5 * u, 7.6 * u);
        c.beginPath(); c.moveTo(11 * u, 0.6 * u); c.lineTo(15 * u, 2.4 * u); c.lineTo(11 * u, 3.6 * u); c.fill();
        e("#1a1a1c", -3.8, 0.8, 3.2, 3.4); e("#ffc21c", -8, 0.8, 2.8, 2.8); e("#c8202a", -9, 0.2, 1.1, 1.5); c.restore();
      },
      fox(m, a, w) {
        const p = pt(a), u = w * k / 20, P = (pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach(q => c.lineTo(p[0] + q[0] * u, p[1] + q[1] * u)); c.closePath(); c.fill(); };
        P([[-9, -8], [-4, -4.6], [4, -4.6], [9, -8], [9.4, 0], [3, 7.6], [0, 9], [-3, 7.6], [-9.4, 0]], col(m));
        P([[-7.6, -5.4], [-4.6, -3.2], [-7.6, -1]], "#7a3a12"); P([[7.6, -5.4], [4.6, -3.2], [7.6, -1]], "#7a3a12");
        P([[-6, 0.4], [-1.8, 2.6], [-5, 2.8]], "#1a1a1c"); P([[6, 0.4], [1.8, 2.6], [5, 2.8]], "#1a1a1c"); P([[-1.6, 6.6], [1.6, 6.6], [0, 9]], "#1a1a1c");
      },
    };
    return g;
  }

  // 画像（貼っていない所は透明）→ テクスチャ
  function texture(cv) {
    const T = window.THREE, t = new T.CanvasTexture(cv);
    t.premultiplyAlpha = true; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  }

  G.carDecal = {
    // どの面にどの向きの絵を貼るか（車体の主な色の面と、ライトの白い面だけ）
    // n＝形の向き、d/s＝ボクセルの面の軸と向き
    layerOf(m, n, d, s, x, y, z) {
      if (m === "white" || m === "silver") return d === 2 && s > 0 && Math.abs(x) > 8 ? 5 : 0;
      if (m !== "main" && m !== "sub") return 0;
      const ax = Math.abs(n[0]);
      if (z < -41 && y > 38.6) return d === 0 && s * x > 0 ? (x > 0 ? 2 : 3) : 0;          // ウイング：翼端板の外側だけ
      if (y > 38 && z > -41 && Math.abs(x) < 13) return d === 2 && s > 0 ? 5 : 0;                              // 屋根：正面だけ
      if (d === 1 && s < 0) return 0;
      if (Math.abs(x) > 8 && ax > 0.33 && (d !== 2 || ax > 0.6)) return x > 0 ? 2 : 3;
      return d === 2 && s > 0 && z > 44 ? 5 : 0;
    },
    hubLayer(m, n, d, s) { return (m === "white" || m === "silver" || m === "metal") && d === 0 && s > 0 ? 6 : 0; },
    uv(ly, p, n, c) {
      const name = LAYER[ly], b = BOX[name];
      if (name === "none") return [0.9995, 0.0005];                                 // 右下のすみは必ず透明
      if (name === "hub") return [(p[2] + 18) / 36, (p[1] + 18) / 36];
      let y = p[1];
      const z = p[2];
      if (name === "left" || name === "right") {                               // 側面：その場所の傾きに沿って投影
        const l = Math.hypot(n[0], n[1]) || 1, nx = n[0] / l, nn = Math.max(0, n[1] / l);
        y -= nn * ((p[0] - c[0]) * nx + (p[1] - c[1]) * nn);
      }
      const u = name === "left" ? Z1 - z : name === "right" ? z + Z0 : name === "wing" ? p[0] + 30 : p[0] + X0;
      const v = name === "top" ? z + Z0 : name === "wing" ? z + 66 : Y1 - y;
      return [(b[0] + u * b[2]) / SIZE, 1 - (b[1] + v * b[2]) / SIZE];
    },
    // ステッカーの形：車体の上のふちに沿って張った帯（ボンネット・屋根・ウイング）
    sheets(k, M) {
      const T = window.THREE, pos = [], uv = [], idx = [], { nx, ny, nz, grid, mats, b, VX } = k;
      const okM = mats.map(m => m === "main" || m === "sub" || m === "silver" || m === "white");
      const strip = (name, half, z0, z1, yMin) => {
        const pts = [];                                                             // 前後の位置ごとの、いちばん高い所
        for (let q = 0; q < nz; q++) {
          const z = b.z0 + (q + 0.5) * VX, o = k.back ? k.back(z, name === "wing" ? 42 : 38.8) : z; if (o < z0 || o > z1) continue;
          let top = -1;
          for (let i = 0; i < nx; i++) if (Math.abs(b.x0 + (i + 0.5) * VX) <= half) for (let j = ny - 1; j > top; j--) if (okM[grid[(q * ny + j) * nx + i]]) { top = j; break; }
          const y = b.y0 + (top + 1) * VX;
          if (top >= 0 && y > yMin) pts.push([z - VX / 2, y], [z + VX / 2, y]);
        }
        const hull = [];                                                            // 上側の凸なふち（段の角をなぞる）
        for (const p of pts) { while (hull.length > 1) { const u = hull[hull.length - 2], v = hull[hull.length - 1]; if ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]) >= 0) hull.pop(); else break; } hull.push(p); }
        const w = name === "wing" ? 27 : M.sheetW || 15;
        for (let i = 0; i < hull.length; i++) {
          const n = pos.length / 3;
          for (const x of [-w, w]) { const P = [x, hull[i][1] + 0.18, hull[i][0]]; pos.push(...P); uv.push(...G.carDecal.uv(name === "wing" ? 4 : 1, k.back ? [P[0], P[1], k.back(P[2], hull[i][1] - VX / 2)] : P)); }
          if (i) idx.push(n - 2, n, n - 1, n - 1, n, n + 1);
        }
      };
      strip("top", M.sheetHalf || 7, M.cockpit, 70, 10); strip("top", M.roofHalf || 6, M.tail ? -76 : -41, M.cockpit, M.roofMin || 38.6);
      if (!M.tail) strip("wing", 22, -76, -41, 39);
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    },
    sheetMaterial(map) {
      const m = new window.THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.55, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "vec4 dc = texture2D(map, vMapUv); if (dc.a < 0.01) discard; diffuseColor = vec4(pow(dc.rgb / dc.a, vec3(2.2)), dc.a);"); };
      m.customProgramCacheKey = () => "carSheet";
      return m;
    },
    body(id, pal) {
      const M = G.CAR_MODELS[id], cv = document.createElement("canvas"); cv.width = cv.height = SIZE;
      const c = cv.getContext("2d");
      const area = (name, w, h, pt, fn) => {                                        // 置き場所からはみ出さないように切り抜いて描く
        const b = BOX[name]; c.save(); c.beginPath(); c.rect(b[0], b[1], w * b[2], h * b[2]); c.clip(); c.translate(b[0], b[1]);
        fn(tools(c, pal, (p) => pt(p).map(v => v * b[2]), b[2])); c.restore();
      };
      const rec = (name, w, h, pt) => new Proxy({}, { get: (_, f) => (...a) => area(name, w, h, pt, g => g[f](...a)) });
      const front = rec("front", 96, 57, p => [p[0] + X0, Y1 - p[1]]);
      if (M.decal) M.decal({
        top: rec("top", 96, 141, p => [p[0] + X0, p[1] + Z0]),
        wing: rec("wing", 60, 27, p => [p[0] + 30, p[1] + 66]),
        front: new Proxy(front, { get: (t, f) => f !== "lamp" ? t[f] : (a, r, fn) => { for (const s of [1, -1]) { const q = [a[0] * s, a[1]]; front.circle("white", q, r); fn(front, q); } } }),
        side(fn) {
          area("left", 141, 57, p => [Z1 - p[0], Y1 - p[1]], fn);
          area("right", 141, 57, p => [p[0] + Z0, Y1 - p[1]], fn);
        },
      });
      return texture(cv);
    },
    // ホイール：丸い穴6つ（spoke なら6本スポーク）と中心のナット
    hub(spoke) {
      const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d"), k = 256 / 36;
      const dot = (f, x, y, r) => { c.fillStyle = f; c.beginPath(); c.arc(128 + x * k, 128 + y * k, r * k, 0, 7); c.fill(); };
      c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 9 * k, 0, 7); c.stroke();
      if (spoke) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3, b = a + 0.62; c.fillStyle = "#26282d"; c.beginPath(); c.arc(128, 128, 8.8 * k, a, b); c.arc(128, 128, 3.6 * k, b - 0.18, a + 0.18, true); c.fill(); }
      else for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; dot("#26282d", Math.cos(a) * 5.6, Math.sin(a) * 5.6, 1.6); }
      dot("rgba(0,0,0,.35)", 0, 0, 2.5); dot("#c9ccd2", 0, 0, 1.7);
      return texture(cv);
    },
    // 頂点の色（車体・陰り）の上に、絵を不透明度ぶんだけ重ねる材質
    material(o, map) {
      const m = new window.THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, map }, o));
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float ao; varying float vAo;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAo = ao;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vAo;").replace("#include <map_fragment>", "")
          .replace("#include <color_fragment>", "#include <color_fragment>\nvec4 dc = texture2D(map, vMapUv);\nif (dc.a > 0.004) diffuseColor.rgb = mix(diffuseColor.rgb, pow(dc.rgb / dc.a, vec3(2.2)) * vAo, dc.a);");
      };
      m.customProgramCacheKey = () => "carDecal";
      return m;
    },
  };
})(window.GAME);
