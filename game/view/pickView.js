// game/view/pickView.js - 最初の1台を選ぶ画面の3D：丸い舞台に4台が乗り、選んだ車が手前へ回ってくる
(function (G) {
  G.makePickView = function (R, pmrem, ids, tint) {
    const T = THREE, n = ids.length, RAD = 1.95, scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 16 / 9, 0.1, 60), M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75 }, o)), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const back = new T.Color("#1a2030"), want = new T.Color(); scene.background = back; scene.fog = new T.Fog(back, 9, 19);
    // 床と、放射状のしま（奥の車が暗がりに沈みすぎないよう、うっすら光る）
    const floor = new T.Mesh(new T.CircleGeometry(16, 64), M("#e9e4d6", { roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.34, 0); floor.receiveShadow = true; scene.add(floor);
    const rays = new T.Group(), rm = new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.13, depthWrite: false }); for (let i = 0; i < 18; i++) { const m = new T.Mesh(new T.CircleGeometry(16, 3, i / 18 * Math.PI * 2, Math.PI / 18), rm); m.rotation.x = -Math.PI / 2; m.position.y = -0.33; rays.add(m); } scene.add(rays);
    const stage = new T.Group(); scene.add(stage); const cyl = (r, h, y, m, p) => { const q = new T.Mesh(new T.CylinderGeometry(r, r, h, 72), m); q.position.y = y; q.castShadow = q.receiveShadow = true; (p || stage).add(q); return q; };
    cyl(RAD + 1.22, 0.2, -0.24, M("#22252b")); cyl(RAD + 1.12, 0.08, -0.13, M("#f6f1e3")); const edge = new T.Mesh(new T.TorusGeometry(RAD + 1.2, 0.035, 8, 96), M("#cf2b2b")); edge.rotation.x = Math.PI / 2; edge.position.y = -0.14; stage.add(edge); cyl(0.62, 0.1, -0.08, M("#22252b"));
    // まわりの豆電球
    const bulbs = []; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(0.034, 8, 6), new T.MeshBasicMaterial({ color: "#ffd64a" })); b.position.set(Math.sin(a) * (RAD + 1.14), -0.075, Math.cos(a) * (RAD + 1.14)); stage.add(b); bulbs.push(b); }
    const seats = ids.map((id, i) => { const g = new T.Group(), a = i / n * Math.PI * 2, plate = new T.Group(); g.position.set(Math.sin(a) * RAD, 0, Math.cos(a) * RAD); g.rotation.y = a; stage.add(g); g.add(plate); cyl(0.98, 0.09, -0.045, M(tint[id], { roughness: 0.45 }), plate); cyl(0.9, 0.012, 0.004, M("#2b2f37", { roughness: 0.6 }), plate); const car = G.carMesh.create(id, null, 0, {}); car.scale.setScalar(0.01); car.position.y = 0.01; plate.add(car); plate.rotation.y = 0.7; return { g, plate, car, id, yaw: 0.7 }; });
    const key = new T.SpotLight("#fff4de", 70, 16, 0.36, 0.55, 1.5); key.position.set(-2, 5.4, RAD + 3.2); key.target.position.set(0, 0, RAD); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; const rim = new T.DirectionalLight("#bcd2ff", 1.3); rim.position.set(4, 3, -3); scene.add(key, key.target, rim, new T.HemisphereLight("#dbe4f5", "#6a5a48", 0.85));
    { const E = new T.Scene(); E.background = new T.Color("#4a5260"); const q = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); }; q("#fff3da", 8, 5, 1.6, -3, 8, 3); q("#cfe0ff", 5, 1.4, 6, 8, 4, 2); q("#b9a27c", 0.8, 30, 30, 0, -6, 0); scene.environment = pmrem.fromScene(E, 0.04).texture; }
    let sel = 0, rot = 0, goal = 0, t = 0, drag = null, vel = 0, pop = 0, gone = -1; const near = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)), turnTo = () => -sel / n * Math.PI * 2;
    const V = {
      scene, cam, seats, get gone() { return gone; }, get turning() { return Math.abs(goal - rot) > 0.02; },
      open(i) { gone = -1; sel = i; rot = goal = turnTo(); back.set(tint[ids[i]]).multiplyScalar(0.32); for (const s of seats) { s.car.position.set(0, 0.01, 0); s.car.rotation.set(0, 0, 0); s.yaw = 0.7; } },
      // dir＝押した向き（1 右、-1 左）。続けて押しても、その向きのまま回る。なければ近いほうへ
      pick(i, dir) { if (i === sel) return; sel = i; goal += dir ? -dir / n * Math.PI * 2 : near(turnTo() - goal); pop = 1; vel = 0; },
      // 決めた：手前の車が、横へ走り去る
      leave() { gone = 0; },
      // 画面の rect（空いている所）の真ん中に、手前の車が来る
      update(dt, w, h, r) {
        t += dt; rot += (goal - rot) * (calm ? 1 : Math.min(1, 7 * dt)); stage.rotation.y = rot; pop = Math.max(0, pop - dt * 2.6); if (!calm) rays.rotation.y += dt * 0.05; want.set(tint[ids[sel]]).multiplyScalar(0.32); back.lerp(want, Math.min(1, 6 * dt)); scene.fog.color.copy(back);
        bulbs.forEach((b, i) => { b.material.color.set(calm || (i + Math.floor(t * 3)) % 2 ? "#ffd64a" : "#8a6a20"); });
        seats.forEach((s, i) => {
          if (i === sel && gone < 0) { if (!drag && !calm) s.yaw += (0.5 + vel) * dt; vel *= Math.exp(-2 * dt); } else if (i === sel) { const to = Math.PI / 2 + Math.PI * 2 * Math.round((s.yaw - Math.PI / 2) / (Math.PI * 2)); s.yaw += (to - s.yaw) * Math.min(1, 14 * dt); } else s.yaw += near(0.7 - s.yaw) * Math.min(1, 4 * dt);
          s.plate.rotation.y = s.yaw; s.car.position.y = 0.01 + (i === sel ? Math.sin(pop * Math.PI) * 0.14 : 0); const W = s.car.userData.wheels || [];
          if (i === sel && gone >= 0) { gone += dt; const k = Math.max(0, gone - 0.3); s.car.position.z = k * k * 13; s.car.rotation.x = -Math.min(0.16, k * 1.4) * Math.exp(-k * 3); for (const q of W) if (q.spin) q.spin.rotation.x = q.side * gone * gone * 40; }
        });
        cam.aspect = w / h; const tn = Math.tan(14 * Math.PI / 180), d = Math.max(2.7 / 2 / (tn * r.width / h), 1.75 / 2 / (tn * r.height / h), 3.4); scene.fog.near = d + 3.4; scene.fog.far = d + 13; cam.position.set(0, 0.3 + d * 0.33, RAD + d * 0.94); cam.lookAt(0, 0.3, RAD - 0.1); cam.setViewOffset(w, h, w / 2 - (r.left + r.width / 2), h / 2 - (r.top + r.height / 2), w, h); cam.updateProjectionMatrix();
      },
      // 舞台の上：横になぞると車が回る。押した車を選ぶ
      bind(el, cb) {
        let tap = null; el.addEventListener("pointerdown", (e) => { drag = [e.pointerId, e.clientX]; tap = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); });
        el.addEventListener("pointermove", (e) => { if (!drag || drag[0] !== e.pointerId || gone >= 0) return; if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 9) tap = null; const d = (e.clientX - drag[1]) * 0.011; seats[sel].yaw += d; vel = d * 30; drag[1] = e.clientX; });
        for (const k of ["pointerup", "pointercancel"]) el.addEventListener(k, (e) => { drag = null; if (k !== "pointerup" || !tap || gone >= 0) return; const q = new T.Raycaster(); q.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let b = -1, l = 1e9; seats.forEach((s, i) => { const h = q.intersectObject(s.plate, true)[0]; if (h && h.distance < l) { l = h.distance; b = i; } }); if (b >= 0) cb(b); });
      },
    };
    return V;
  };
})(window.GAME);
