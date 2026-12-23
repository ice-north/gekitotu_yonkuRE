// src/render/show3d.js - メニューで見せる車（マシン選び・発表・エンディング）を、バトルと同じ立体の車で描く
//   小さな別の画面に描いて、2Dの画面へ貼る。立体が使えないときは false を返し、呼んだ側が今までの絵を描く
(function (G) {
  const CW = 1200, CH = 420, U = 40; let T, R = null, dead = false, scene, cam, wide, floor; const pool = new Map(), march = [];
  function boot() {
    if (R || dead) return !dead; T = window.THREE; if (!T || !G.cars3d) { dead = true; return false; }
    try { R = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { dead = true; return false; }
    R.domElement.addEventListener("webglcontextlost", () => { dead = true; }); R.setPixelRatio(1); R.setSize(CW, CH, false); R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setScissorTest(true);
    scene = new T.Scene(); scene.add(new T.HemisphereLight("#dfe8ff", "#6a5a50", 1.5)); const k = new T.DirectionalLight("#fff0d8", 2.9), b = new T.DirectionalLight("#7ca8ff", 1.6); k.position.set(-3, 5, 3.4); b.position.set(3, 2, -4); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -10, right: 10, top: 2, bottom: -2, near: 0.5, far: 14 }); k.shadow.bias = -0.001; k.shadow.normalBias = 0.01; scene.add(k, b);
    floor = new T.Mesh(new T.PlaneGeometry(40, 8), new T.ShadowMaterial({ opacity: 0.42 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); cam = new T.OrthographicCamera(-0.85, 0.85, 0.85, -0.85, 0.1, 30); wide = cam.clone(); for (const c of [cam, wide]) { c.position.set(0, 6.4, 8); c.lookAt(0, 0.16, 0); } return true;
  }
  const view = (car, color) => { const key = car + "_" + color; let v = pool.get(key); if (!v) { v = G.cars3d.make(car, color); if (!v) return null; pool.set(key, v); if (pool.size > 8) { const o = pool.keys().next().value; pool.get(o).dispose(); pool.delete(o); } } return v; };
  const paint = (c, w, h) => { R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.render(scene, c); };
  const can = () => !dead && !G.OLD && G.hd2d.on && boot();
  G.show3d = {
    // 1台を、(x, y) を中心に描く。scale は ui.showcase と同じ
    car(ctx, car, color, x, y, scale, angle, t) {
      if (!can()) return false; const v = view(car, color); if (!v) return false; v.root.rotation.y = G.cars3d.yaw(angle); v.root.position.set(0, Math.sin(t * 0.05) * 0.008, 0); for (const w of v.wheels) { w.m.rotation.x = -t * 0.05; if (w.w.front) w.st.rotation.y = Math.sin(t * 0.02) * 0.3; } v.lean.rotation.z = Math.sin(t * 0.02) * 0.02; scene.add(v.root); paint(cam, CH, CH); scene.remove(v.root);
      const s = 1.7 * U * scale; ctx.drawImage(R.domElement, 0, 0, CH, CH, x - s / 2, y - s / 2, s, s); return true;
    },
    // エンディングの行進：26台が跳ねながら横切る。ox＝ずらす量（ドット）
    parade(ctx, ox, y, t) {
      if (!can()) return false; if (!march.length) for (let i = 0; i < 26; i++) { const v = G.cars3d.make(i, (i * 3 + 1) % 10); if (!v) { march.length = 0; return false; } march.push(v); }
      const S = 74, half = CW / S / 2; wide.left = -half; wide.right = half; wide.top = 1.6; wide.bottom = -1.6 + 0; wide.updateProjectionMatrix(); march.forEach((v, i) => { const x = ((i * 96 - ox) % 2496 + 2496) % 2496 - 60; if (x > CW + 80) return; const h = Math.max(0, Math.sin(t * 0.13 + i * 1.1)) * 0.3; v.root.position.set((x - CW / 2) / S, h, 0); v.root.rotation.y = G.cars3d.yaw(Math.PI) + Math.sin(t * 0.03 + i) * 0.12; v.lean.rotation.x = Math.cos(t * 0.13 + i * 1.1) * 0.14; for (const w of v.wheels) w.m.rotation.x = -t * 0.3; scene.add(v.root); });
      const h = Math.round(3.2 * S); paint(wide, CW, h); march.forEach(v => scene.remove(v.root)); ctx.drawImage(R.domElement, 0, CH - h, CW, h, 0, y - h / 2, CW, h); return true;
    },
  };
  // 花火（エンディング）
  const FW = []; G.fireworks = function (ctx, t) {
    if (t % 34 === 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const x = 120 + Math.random() * 960, y = 90 + Math.random() * 300, c = ["#ff6078", "#ffd850", "#60e0ff", "#90ff90", "#d090ff", "#ffa050"][Math.random() * 6 | 0]; for (let i = 0; i < 54; i++) { const a = i / 54 * 6.283, v = 2 + (i % 3) * 1.5 + Math.random() * 0.5; FW.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, c: i % 4 ? c : "#ffffff" }); } }
    ctx.save(); ctx.globalCompositeOperation = "lighter"; for (let i = FW.length; i--;) { const p = FW[i]; if (++p.t > 62) { FW.splice(i, 1); continue; } p.x += p.vx; p.y += p.vy; p.vx *= 0.965; p.vy = p.vy * 0.965 + 0.035; ctx.globalAlpha = 1 - p.t / 62; ctx.fillStyle = p.c; const s = Math.round(6 - p.t / 16); ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, s, s); } ctx.restore();
  };
})(window.GAME);
