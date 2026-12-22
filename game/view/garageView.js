// game/view/garageView.js - ガレージの3D：回転台の上のマシン。ドラッグで回せる
(function (G) {
  G.makeGarage = function (R, pmrem) {
    const T = THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 16 / 9, 0.1, 60), M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o)); scene.background = new T.Color("#20242c"); scene.fog = new T.Fog("#20242c", 9, 26);
    const add = (geo, m, x, y, z, ry) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = ry || 0; q.castShadow = q.receiveShadow = true; scene.add(q); return q; }, B = (x, y, z) => new T.BoxGeometry(x, y, z);
    // 作業台：板、カッターマット、回転台、うしろの有孔ボードと道具、部品箱
    for (let i = 0; i < 11; i++) add(B(9, 0.3, 0.62), M(["#8f6a42", "#99734a", "#85613b"][i % 3]), 0, -0.27, -3.1 + i * 0.63);
    add(B(4.2, 0.03, 3), M("#2f6b5c", { roughness: 0.95 }), 0, -0.105, 0); for (let i = 0; i < 9; i++) add(B(0.012, 0.034, 3), M("#5f9a8a"), -2 + i * 0.5, -0.103, 0).castShadow = false; for (let i = 0; i < 7; i++) add(B(4.2, 0.034, 0.012), M("#5f9a8a"), 0, -0.103, -1.5 + i * 0.5).castShadow = false;
    const table = new T.Group(); scene.add(table); const disc = new T.Mesh(new T.CylinderGeometry(1.05, 1.1, 0.09, 48), M("#d9dce2", { roughness: 0.35, metalness: 0.3 })); disc.position.y = -0.045; disc.castShadow = disc.receiveShadow = true; table.add(disc); const rim = new T.Mesh(new T.TorusGeometry(1.06, 0.018, 8, 60), M("#cf2b2b")); rim.rotation.x = Math.PI / 2; table.add(rim);
    add(B(12, 5, 0.2), M("#b9a27c"), 0, 1.9, -3.6); for (let i = 0; i < 22; i++) for (let j = 0; j < 7; j++) { const h = add(B(0.05, 0.05, 0.02), M("#6d5c42"), -5.2 + i * 0.5, 0.4 + j * 0.5, -3.49); h.castShadow = false; }
    const tool = (x, y, c, l) => { add(B(0.1, l * 0.45, 0.1), M(c), x, y, -3.4); add(B(0.045, l * 0.55, 0.045), M("#c3c9d3", { metalness: 0.7, roughness: 0.3 }), x, y - l * 0.5, -3.4); }; [["#cf2b2b", 1], ["#2f62b8", 0.8], ["#e8b31e", 0.9], ["#cf2b2b", 0.7], ["#3f9a57", 0.95]].forEach(([c, l], i) => tool(-1.5 + i * 0.36, 1.45, c, l)); add(new T.TorusGeometry(0.34, 0.09, 8, 24), M("#22252b"), 0.9, 1.15, -3.4); add(new T.TorusGeometry(0.34, 0.09, 8, 24), M("#22252b"), 1.7, 1.15, -3.4);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2 + (i % 2); j++) { add(B(0.72, 0.42, 0.6), M(["#2f62b8", "#cf2b2b", "#e8b31e"][(i + j) % 3]), 1.5 + i * 0.8, 0.12 + j * 0.44, -2.4 + (i % 2) * 0.3); add(B(0.4, 0.2, 0.02), M("#f3f1ea"), 1.5 + i * 0.8, 0.12 + j * 0.44, -2.09 + (i % 2) * 0.3); } for (let i = 0; i < 4; i++) { const w = add(new T.CylinderGeometry(0.17, 0.17, 0.2, 14), M("#22252b"), -2.5 + i * 0.44, -0.01, -2 + (i % 2) * 0.3); w.rotation.x = 0.0; }
    const key = new T.SpotLight("#fff1d8", 60, 16, 0.62, 0.5, 1.6); key.position.set(-2.2, 5, 2.8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; scene.add(key, key.target); const fill = new T.DirectionalLight("#9fc0ff", 0.9); fill.position.set(4, 2.5, 2); scene.add(fill, new T.HemisphereLight("#cfd8e8", "#5a4a3a", 0.75));
    { const E = new T.Scene(); E.background = new T.Color("#38404c"); const q = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); }; q("#fff3da", 9, 5, 1.6, -3, 8, 3); q("#cfe0ff", 5, 1.4, 6, 8, 4, 2); q("#8f6a42", 0.8, 30, 30, 0, -6, 0); scene.environment = pmrem.fromScene(E, 0.04).texture; }
    let car = null, now = "", yaw = 0.6, vel = 0, drag = null, pop = 0, t = 0;
    const g = {
      scene, cam,
      set(id, color) { const k = id + color; if (k === now) return; const same = now && now.split("#")[0] === String(id); now = k; if (car) table.remove(car); car = G.carMesh.create(id, color || null); car.scale.setScalar(0.01); table.add(car); if (!same) pop = 1; },
      turn(d) { vel = d * 0.6; },
      // 左（縦長の画面では上）の空いている所の真ん中に車が来るよう、画角をずらす
      update(dt, w, h) { t += dt; if (!drag) { yaw += (0.35 + vel) * dt; vel *= Math.exp(-2 * dt); } pop = Math.max(0, pop - dt * 3.2); table.rotation.y = yaw; if (car) car.position.y = Math.sin(pop * Math.PI) * 0.16; const tall = w < h * 1.05 || w < 760, p = document.getElementById("panel"), r = p ? p.getBoundingClientRect() : { width: 0, height: 0 }, fw = tall ? w : Math.max(200, w - r.width), cb = document.getElementById("cbox"), fh = Math.max(110, cb && cb.offsetParent ? cb.getBoundingClientRect().top + 14 : h); cam.aspect = w / h; cam.fov = 30; const half = Math.tan(15 * Math.PI / 180), d = Math.max(1.5 / (half * fw / h), 1.15 / (half * fh / h)); cam.position.set(0, 0.34 + d * 0.36, d * 0.93); cam.lookAt(0, 0.2, 0); cam.setViewOffset(w, h, (w - fw) / 2, (h - fh) / 2, w, h); cam.updateProjectionMatrix(); },
      bind(el) { el.addEventListener("pointerdown", e => { drag = [e.pointerId, e.clientX]; el.setPointerCapture(e.pointerId); }); el.addEventListener("pointermove", e => { if (drag && drag[0] === e.pointerId) { const d = (e.clientX - drag[1]) * 0.011; yaw += d; vel = d * 30; drag[1] = e.clientX; } }); for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => { drag = null; }); },
    };
    return g;
  };
})(window.GAME);
