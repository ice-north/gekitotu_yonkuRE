// game/view/raceView.js - レースの見た目：部品箱・ネジ・輪ゴム弾・盾・ノイズの輪・破片と煙
(function (G) {
  G.makeRaceView = function (scene, fx) {
    const T = THREE, M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, envMapIntensity: 0.5 }, o)), root = new T.Group(); scene.add(root);
    const part = (g, geo, m, x, y, z, rx, ry, rz) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx || 0, ry || 0, rz || 0); q.castShadow = q.receiveShadow = true; g.add(q); return q; }, B = (x, y, z) => new T.BoxGeometry(x, y, z);
    const wood = M("#c08a4c"), dark = M("#7d5226"), white = M("#f4efe2"), red = M("#d2302c"), steel = M("#c3c9d3", { metalness: 0.6, roughness: 0.35 }), card = M("#c99a5b"), tape = M("#e6d3a8"), rubber = M("#f08a2a", { emissive: "#6a2a00" });
    const gb = B(0.78, 0.78, 0.78), edge = B(0.86, 0.13, 0.13);
    const crateG = () => { const g = new T.Group(), q = new T.Group(); g.add(q); part(q, gb, wood, 0, 0, 0); for (const y of [-0.37, 0.37]) for (const s of [-0.37, 0.37]) { part(q, edge, dark, 0, y, s); part(q, edge, dark, s, y, 0, 0, Math.PI / 2); } for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const f = new T.Group(); f.rotation.y = r; q.add(f); part(f, B(0.34, 0.12, 0.03), white, 0, 0, 0.4); part(f, B(0.12, 0.34, 0.03), white, 0, 0, 0.4); } g.userData.q = q; return g; };
    const screwsG = () => { const g = new T.Group(); for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.18 + (i / 15) * 0.95, h = new T.Group(); h.position.set(Math.cos(a) * r, 0.09, Math.sin(a) * r); h.rotation.set(Math.PI / 2 + (i % 3 - 1) * 0.3, 0, i * 1.7); part(h, new T.CylinderGeometry(0.045, 0.03, 0.3, 6), steel, 0, 0, 0); part(h, new T.CylinderGeometry(0.1, 0.1, 0.06, 6), steel, 0, 0.16, 0); g.add(h); } return g; };
    const bandG = () => { const g = new T.Group(); part(g, new T.TorusGeometry(0.36, 0.085, 8, 18), rubber, 0, 0, 0, Math.PI / 2); return g; };
    const shieldG = () => { const g = new T.Group(); for (let i = 0; i < 4; i++) { const f = new T.Group(); f.rotation.y = i * Math.PI / 2; g.add(f); part(f, B(0.95, 0.62, 0.05), card, 0, 0, 1.02); part(f, B(0.95, 0.1, 0.06), tape, 0, 0, 1.025); } return g; };
    // 壊せる小物
    const orange = M("#f07a22"), snowM = M("#f4f8fc", { roughness: 0.95 }), black = M("#22252b"), blue = M("#2f6fc4"), PROP = {
      cone: (g) => { part(g, B(0.7, 0.08, 0.7), orange, 0, 0.04, 0); part(g, new T.CylinderGeometry(0.08, 0.27, 0.85, 8), orange, 0, 0.48, 0); part(g, new T.CylinderGeometry(0.15, 0.2, 0.2, 8), white, 0, 0.55, 0); },
      can: (g) => { part(g, new T.CylinderGeometry(0.24, 0.24, 0.72, 10), red, 0, 0.36, 0); part(g, new T.CylinderGeometry(0.245, 0.245, 0.2, 10), white, 0, 0.38, 0); part(g, new T.CylinderGeometry(0.21, 0.21, 0.05, 10), steel, 0, 0.74, 0); },
      cup: (g) => { part(g, new T.CylinderGeometry(0.3, 0.2, 0.72, 10), white, 0, 0.36, 0); part(g, new T.CylinderGeometry(0.285, 0.245, 0.24, 10), blue, 0, 0.42, 0); },
      ball: (g) => { part(g, new T.SphereGeometry(0.42, 12, 9), orange, 0, 0.42, 0); part(g, new T.TorusGeometry(0.42, 0.018, 5, 18), black, 0, 0.42, 0); part(g, new T.TorusGeometry(0.42, 0.018, 5, 18), black, 0, 0.42, 0, Math.PI / 2); },
      snowman: (g) => { part(g, new T.SphereGeometry(0.42, 9, 7), snowM, 0, 0.36, 0); part(g, new T.SphereGeometry(0.29, 9, 7), snowM, 0, 0.92, 0); part(g, B(0.09, 0.09, 0.3), orange, 0, 0.93, -0.34); part(g, new T.CylinderGeometry(0.17, 0.2, 0.26, 8), red, 0, 1.22, 0); for (const s of [-0.1, 0.1]) part(g, B(0.06, 0.06, 0.06), black, s, 1.02, -0.26); },
    }, PCOL = { cone: ["#f07a22", "#f4f4f0"], can: ["#d2302c", "#c3c9d3"], cup: ["#f4efe2", "#2f6fc4"], ball: ["#f07a22", "#f07a22"], snowman: ["#f4f8fc", "#ffffff"] };
    let R = null, props = [], crates = [], traps = new Map(), shots = new Map(), shields = [], rings = [], t = 0;
    const ringMat = (c) => new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: T.DoubleSide });
    const drop = (g) => { root.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };
    const V = {
      set(race) { for (const g of [...props, ...crates, ...traps.values(), ...shots.values(), ...shields]) drop(g); for (const q of rings) { drop(q.m); q.m.material.dispose(); } rings = []; traps.clear(); shots.clear(); R = race; props = race.props.map(o => { const g = new T.Group(); PROP[o.kind](g); g.position.set(o.x, o.y, o.z); g.rotation.y = o.dir; root.add(g); return g; }); crates = race.crates.map(b => { const g = crateG(); g.position.set(b.x, b.y + 0.8, b.z); root.add(g); return g; }); shields = race.cars.map(() => { const g = shieldG(); g.visible = false; root.add(g); return g; }); },
      ring(x, y, z, r, c, life) { const m = new T.Mesh(new T.RingGeometry(0.9, 1, 48), ringMat(c)); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.2, z); root.add(m); rings.push({ m, r, t: 0, life: life || 0.5 }); },
      debris(c, v, n, k) { const f = c.y + 0.4; for (let i = 0; i < n; i++) fx.stone(c.x + (Math.random() - 0.5) * 0.6, f, c.z + (Math.random() - 0.5) * 0.6, c.vx * 0.5 + (Math.random() - 0.5) * 9 * k, 3 + Math.random() * 6 * k, c.vz * 0.5 + (Math.random() - 0.5) * 9 * k, 0.09 + Math.random() * 0.13 * k, [v.main, v.main, "#26272b", "#b9bdc6"][i % 4], 1.4); },
      smash(o, c) { const col = PCOL[o.kind]; for (let i = 0; i < 9; i++) fx.stone(o.x, o.y + 0.4, o.z, c.vx * 0.7 + (Math.random() - 0.5) * 6, 2 + Math.random() * 5, c.vz * 0.7 + (Math.random() - 0.5) * 6, 0.1 + Math.random() * 0.14, col[i % 2], 1); if (o.kind === "snowman") for (let i = 0; i < 6; i++) fx.cloud(o.x, o.y + 0.5, o.z, c.vx * 0.3 + (Math.random() - 0.5) * 3, 1, c.vz * 0.3 + (Math.random() - 0.5) * 3, 0.7, 2, 0.8, "#ffffff", 0.5); },
      // 閃光：押し切り・相打ち
      flash(x, y, z, k) { fx.puff(x, y, z, 0, 0, 0, 2.2 * k, 5 * k, 0.09, "#fff6dc", 1, 3.5); V.ring(x, y - 0.3, z, 3.6 * k, "#fff0c8", 0.3); for (let i = 0; i < 26 * k; i++) { const a = Math.random() * 6.28, s = 5 + Math.random() * 11 * k; fx.puff(x, y, z, Math.cos(a) * s, 1 + Math.random() * 6, Math.sin(a) * s, 0.14 + Math.random() * 0.12, -0.2, 0.28 + Math.random() * 0.25, i % 3 ? "#ffa030" : "#fff2c4", 1, 6); } },
      // 踏み切り：台のふちから砂が後ろ上へ噴き出す
      launch(c, k, color) { const f = [Math.sin(c.yaw), Math.cos(c.yaw)], r = [-f[1], f[0]]; for (let i = 0; i < 12 + 14 * k; i++) { const l = (Math.random() - 0.5) * 1.5; fx.puff(c.x - f[0] * 0.5 + r[0] * l, c.y + 0.1, c.z - f[1] * 0.5 + r[1] * l, c.vx * 0.3 + r[0] * l * 2, 2.5 + Math.random() * 4.5 * k, c.vz * 0.3 + r[1] * l * 2, 0.14, 0.3, 0.4 + Math.random() * 0.25, color, 0.8); } for (let i = 0; i < 5 + 5 * k; i++) { const l = (Math.random() - 0.5) * 1.8; fx.cloud(c.x - f[0] * 0.6 + r[0] * l, c.y + 0.2, c.z - f[1] * 0.6 + r[1] * l, c.vx * 0.2 + r[0] * l, 1 + Math.random() * 1.6 * k, c.vz * 0.2 + r[1] * l, 0.7, 2.1, 1 + Math.random() * 0.4, color, 0.45); } },
      boom(c, v) { V.debris(c, v, 26, 1.3); fx.burst(c.x, c.y, c.z, 22, "#6b6258", 1.6); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, s = 2 + Math.random() * 6; fx.puff(c.x, c.y + 0.5, c.z, Math.cos(a) * s, 1 + Math.random() * 5, Math.sin(a) * s, 0.5 + Math.random() * 0.5, -0.9, 0.35 + Math.random() * 0.25, i % 3 ? "#ff8a2a" : "#ffe28a", 1, 4); } for (let i = 0; i < 12; i++) fx.puff(c.x, c.y + 0.6, c.z, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.8, 1.6, 1.1, "#2c2826", 0.6); V.ring(c.x, c.y, c.z, 6, "#ffd58a", 0.45); },
      update(dt, views) {
        t += dt; if (!R) return;
        props.forEach((g, i) => { const o = R.props[i]; g.visible = o.t <= 0.35; g.scale.setScalar(o.t > 0 ? Math.max(0.01, 1 - o.t / 0.35) : 1); });
        crates.forEach((g, i) => { const b = R.crates[i], on = b.t <= 0; g.visible = on || b.t < 0.3; const s = on ? 1 : 1 - b.t / 0.3; g.scale.setScalar(Math.max(0.01, s)); g.userData.q.rotation.y = t * 1.3 + i; g.position.y = b.y + 0.72 + Math.sin(t * 2.4 + i) * 0.09; });
        const sync = (list, map, mk, up) => { for (const o of list) { let g = map.get(o); if (!g) { g = mk(); map.set(o, g); root.add(g); } up(g, o); } for (const [o, g] of map) if (!list.includes(o)) { drop(g); map.delete(o); } };
        sync(R.traps, traps, screwsG, (g, o) => { g.position.set(o.x, o.y, o.z); g.visible = o.t > 3 || Math.floor(o.t * 8) % 2 === 0; });
        sync(R.shots, shots, bandG, (g, o) => { g.position.set(o.x, o.y, o.z); g.rotation.y = t * 22; g.rotation.z = Math.sin(t * 18) * 0.3; if (Math.random() < 0.7) fx.puff(o.x, o.y, o.z, 0, 0, 0, 0.3, -0.7, 0.3, "#ffb060", 0.7, 2); });
        R.cars.forEach((c, i) => {
          const v = views[i], p = v.root.position, s = shields[i]; s.visible = c.shield > 0 && c.dead <= 0 && (c.shield > 1.5 || Math.floor(c.shield * 10) % 2 === 0); if (s.visible) { s.position.set(p.x, p.y + 0.42, p.z); s.rotation.y = t * 1.8; }
          v.root.visible = c.dead <= 0 && !(c.inv > 0.5 && R.t > 1 && Math.floor(t * 14) % 2); if (c.dead > 0) return;
          v.setStage(c.hp < 32 ? 2 : c.hp < 62 ? 1 : 0, c.scar > 0.22);
          if (c.hp < 32 && Math.random() < dt * 22) fx.puff(c.x - Math.sin(c.yaw) * 0.4, c.y + 0.5, c.z - Math.cos(c.yaw) * 0.4, c.vx * 0.3, 1.6, c.vz * 0.3, 0.32, 1.1, 0.7, "#2c2826", 0.5);
          if (c.jam > 0 && Math.random() < dt * 34) fx.puff(c.x + (Math.random() - 0.5) * 1.2, c.y + 0.8 + Math.random() * 0.5, c.z + (Math.random() - 0.5) * 1.2, c.vx, 0.4, c.vz, 0.17, -0.4, 0.25, Math.random() < 0.5 ? "#c07bff" : "#f4e8ff", 1, 3);
          if (c.flat > 0 && c.ground && Math.random() < dt * 30) fx.sparks(c.x, c.y - 0.15, c.z, 1);
          if (!c.ground && c.air > 0.12 && Math.random() < dt * 55) { const f = [Math.sin(c.yaw), Math.cos(c.yaw)], s2 = (Math.random() - 0.5) * 2.4; fx.puff(c.x + f[0] * 1 - f[1] * s2, c.y + 0.1 + Math.random() * 1, c.z + f[1] * 1 + f[0] * s2, -c.vx * 0.25, 0, -c.vz * 0.25, 0.11, -0.1, 0.28, "#ffffff", 0.8, 1.6); }   // 空中の風の線
          if (R.tr.winds.length && Math.random() < dt * 40) { const q = R.tr.windAt(c.loc.s); if (q && q[2] > 0.3) fx.puff(c.x + (Math.random() - 0.5) * 12 - q[0] * 0.4, c.y + 0.4 + Math.random() * 2, c.z + (Math.random() - 0.5) * 12 - q[1] * 0.4, q[0] * 2.4, 0, q[1] * 2.4, 0.1, 0, 0.55, "#ffffff", 0.85, 1.5); }
          if (c.draft > 0.45 && Math.random() < dt * 26) { const s2 = Math.random() < 0.5 ? 1 : -1, f = [Math.sin(c.yaw), Math.cos(c.yaw)]; fx.puff(c.x + f[0] * 0.8 - f[1] * 0.6 * s2, c.y + 0.5, c.z + f[1] * 0.8 + f[0] * 0.6 * s2, c.vx * 0.2, 0, c.vz * 0.2, 0.13, -0.15, 0.3, "#ffffff", 0.7, 1.5); }
        });
        for (const q of rings) { q.t += dt; const k = q.t / q.life; q.m.scale.setScalar(0.5 + q.r * (1 - (1 - k) ** 2)); q.m.material.opacity = Math.max(0, 1 - k) * 0.9; if (k >= 1) { root.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); } } rings = rings.filter(q => q.t < q.life);
      },
    };
    return V;
  };
})(window.GAME);
