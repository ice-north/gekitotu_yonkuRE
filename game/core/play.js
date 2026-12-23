// game/core/play.js - レースの画面：進行・カメラ・演出・表示・設定
(function (G) {
  const T = THREE, $ = (id) => document.getElementById(id), DT = 1 / 120, KEY = "gekitotu_re2_drive2", SHOT = /shot/.test(location.hash);
  const cfg = Object.assign({ car: 18, color: "", cam: "fixed", ctrl: "rc", assist: 1, auto: 0, quality: "auto", dist: 1, level: 1, rumble: 1, course: "garden1", best: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* 保存できない環境ではそのまま */ } };

  const R = new T.WebGLRenderer({ canvas: $("gl"), antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: SHOT });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.outputColorSpace = T.LinearSRGBColorSpace;
  let tr = null, world = null, V = null; const scene = new T.Scene(), post = G.makePost(R);
  const hemi = new T.HemisphereLight("#fff", "#888", 1), sun = new T.DirectionalLight("#fff", 1), pmrem = new T.PMREMGenerator(R); let envT = null; scene.add(hemi); scene.background = new T.Color(); scene.fog = new T.Fog("#fff", 48, 150);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 5, far: 120 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  const fx = G.makeEffects(scene), rv = G.makeRaceView(scene, fx), cam = new T.PerspectiveCamera(35, 16 / 9, 1, 220);
  // コースを読み込む：前の景色を片付けて、道・景色・光・小さな地図を作り直す
  function load(def) {
    if (tr && tr.def === def) return; if (world) world.dispose(); tr = new G.Track3(def); world = G.buildWorld(tr); V = world.V; scene.add(world.root); fx.reset(V);
    scene.background.set(V.sky); scene.fog.color.set(V.sky); scene.fog.near = V.fog[0]; scene.fog.far = V.fog[1]; hemi.color.set(V.hemi[0]); hemi.groundColor.set(V.hemi[1]); hemi.intensity = V.hemi[2]; sun.color.set(V.sun); sun.intensity = V.sunI;
    const E = new T.Scene(), [a, b, g] = V.env3; E.background = new T.Color(a); const q = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); };
    if (V.lamps) for (const x of [-7, 0, 7]) for (const z of [-6, 4]) q(b, 7, 3, 1.4, x, 9, z); else q(b, 6, 7, 7, -5, 10, 4); q("#cfe4ff", V.lamps ? 0.5 : 2, 20, 9, 0, 6, -12); q(g, 0.7, 40, 40, 0, -8, 0);
    if (envT) envT.dispose(); envT = pmrem.fromScene(E, 0.04); scene.environment = envT.texture; E.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); drawMap(); if (Q) grass();
  }

  // ===== レースの用意 =====
  let race = null, views = [], me, view, mode = "race", freeze = 0, shown = false, seedN = SHOT ? 7 : (Date.now() % 99991) + 1;
  const courseDef = (id) => G.COURSES3D.find(c => c.id === (id || cfg.course)) || G.COURSES3D[0], RACING = { race: 1, ko: 1, duel: 1, final: 1 };
  // いまのレースの中身。type … race=通常 solo=練習 time=タイムアタック ko=撃破数勝負 duel=一騎打ち final=決勝 demo=タイトルの後ろで流す見本
  let job = null;
  function begin(m) {
    if (m === "demo") { const r = G.makeRivals(6, 2, seedN); return start({ type: "demo", course: G.COURSES3D[seedN % 8].id, laps: 99, rivals: r.slice(1), me: r[0], demo: true }); }
    start({ type: m, course: cfg.course, laps: m === "race" ? 3 : 999, rivals: m === "race" ? G.makeRivals(5, cfg.level, seedN, cfg.car).map(r => Object.assign(r, { name: G.CAR_JP[r.id] })) : [], me: { id: cfg.car, spec: G.specOf(cfg.car), color: cfg.color || null, name: "あなた" } });
  }
  function start(o) {
    job = o; mode = o.type; load(courseDef(o.course)); for (const v of views) v.dispose();
    const riv = o.rivals, cars = riv.slice(0, 3).concat([o.me], riv.slice(3)), at = Math.min(3, riv.length); race = new G.Race3({ track: tr, laps: o.laps, seed: o.seed || seedN++, cars, ko: o.ko, dmg: o.dmg, noItems: o.noItems }); if (o.demo) seedN++; if (mode === "solo") race.t = -1.4;
    views = race.cars.map(c => { const v = G.makeCarView(scene, c.model, c.color); v.snap(c); return v; }); me = race.cars[at]; view = views[me.id]; rv.set(race); focusOK = false; camYaw = Math.PI; freeze = 0; shown = false; pops.length = 0; endT = goT = msgT = 0; $("count").textContent = ""; $("msg").className = "hud"; $("feed").innerHTML = ""; $("list").innerHTML = ""; document.body.classList.toggle("demo", !!o.demo); listT = 0;
    $("goal").innerHTML = o.type === "time" ? "目標 " + o.times.map((t, i) => `<span>${"金銀銅"[i]} ${fmt(t)}</span>`).join("") : o.type === "ko" ? "撃破の多い順に順位が決まる" : o.type === "duel" ? `${o.who.jp}より先にゴール` : o.type === "final" ? "1位でゴール" : "";
  }

  // ===== カメラ：向きは固定のまま、遠くから車を追う（コースに合わせて回る形も選べる） =====
  let camYaw = Math.PI, shake = 0, zoom = 0, near1 = 0, fly = 0, kick = 0; const focus = new T.Vector3(), look = new T.Vector3(); let focusOK = false;
  function camera(dt) {
    const v = me.speed || 0, s = me.loc.s, fixed = cfg.cam !== "course";
    if (!fixed) { const a = tr.lerpAt(tr.tx, s + 4) + tr.lerpAt(tr.tx, s + 9), b = tr.lerpAt(tr.tz, s + 4) + tr.lerpAt(tr.tz, s + 9); camYaw += G.wrapPi(Math.atan2(a, b) - camYaw) * Math.min(1, (1.7 + v * 0.07) * dt); } else camYaw = Math.PI;
    zoom += ((v * 0.24 + (me.boosting ? 1.6 : 0)) - zoom) * Math.min(1, 2 * dt);
    const p = view.root.position, k = Math.min(1, (fixed ? 1.6 : 7) * dt), dead = me.dead > 0 ? 0.2 : 1, lx = (fixed ? me.vx * 0.3 : Math.sin(camYaw) * (2 + v * 0.17)) * dead, lz = (fixed ? me.vz * 0.24 : Math.cos(camYaw) * (2 + v * 0.17)) * dead, ty = Math.max(tr.height(s, me.loc.lat), p.y - 1.2) * 0.8 + p.y * 0.2;
    if (!focusOK) { look.set(lx, 0, lz); focus.y = ty; focusOK = true; } look.x += (lx - look.x) * k; look.z += (lz - look.z) * k; focus.x = p.x + look.x; focus.z = p.z + look.z; focus.y += (ty - focus.y) * Math.min(1, 4 * dt);
    near1 += ((me.cl ? 1 : 0) - near1) * Math.min(1, 2.6 * dt); fly += ((!me.ground && me.air > 0.12 && me.dead <= 0 ? 1 : 0) - fly) * Math.min(1, 4 * dt); kick *= Math.exp(-9 * dt); if (me.cl) shake = Math.max(shake, 0.055 + Math.abs(me.cl.p) * 0.05 + (me.cl.pin ? 0.1 : 0));
    const el = (fixed ? 0.88 : 0.7) - fly * 0.09, d = (fixed ? 29 + zoom * 0.35 : 12.6 + zoom) * cfg.dist * (1 - near1 * 0.22 + fly * 0.07), side = fixed ? 0 : 0.4, c = [Math.sin(camYaw + side), Math.cos(camYaw + side)]; shake *= Math.exp(-7 * dt); const j = () => (Math.random() - 0.5) * shake;
    cam.position.set(focus.x - c[0] * Math.cos(el) * d + j(), focus.y + Math.sin(el) * d + j() - kick, focus.z - c[1] * Math.cos(el) * d + j()); cam.lookAt(focus.x, focus.y, focus.z);
    const L = V.dir, g = 64 / 2048 * 4, qx = Math.round((focus.x + c[0] * 3) / g) * g, qz = Math.round((focus.z + c[1] * 3) / g) * g; sun.position.set(qx + L[0] * 46, focus.y + L[1] * 46, qz + L[2] * 46); sun.target.position.set(qx, focus.y, qz);
  }

  // ===== 起きたことの演出 =====
  const fmt = (t) => t ? `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}` : "-:--.--"; let msgT = 0; const jump = { x: 0, on: 0 };
  function say(t, k) { if (job.demo) return; const e = $("msg"); e.textContent = t; e.className = "hud on" + (k === 2 ? " gold" : k === 3 ? " bad" : ""); msgT = k ? 1.3 : 0.9; }
  function feed(t) { if (job.demo) return; const p = document.createElement("p"); p.textContent = t; $("feed").append(p); while ($("feed").children.length > 4) $("feed").firstChild.remove(); setTimeout(() => p.remove(), 3800); }
  const nm = (i) => race.cars[i].name, near = (c) => Math.max(0, 1 - Math.hypot(c.x - me.x, c.z - me.z) / 22);
  const I3 = G.input3; I3.setRumble(cfg.rumble);
  function carEvent(c, v, e) {
    const mine = c === me, k = (G.SURFACES[c.surf] || {}).dust;
    if (e === "takeoff") { const k2 = Math.min(1.4, Math.max(0, c.vy) / 6); if (c.speed > 6 && k2 > 0.35) { rv.launch(c, k2, k); v.b.vh += 60 * k2; if (mine) { jump.x = c.prog; jump.on = 1; } } }
    else if (e[0] === "land") {
      const h = Math.min(1.7, e[1] / 8); if (h > 0.25) { fx.burst(c.x, c.y, c.z, 6 + h * 9 | 0, k, 0.5 + h * 0.6); v.hit(e[1]); if (h > 0.7) { rv.ring(c.x, c.y, c.z, 2 + h * 2.4, "#fff1d6", 0.32); fx.grind(c.x, c.y + 0.12, c.z, c.vx, c.vz, 5 + h * 9 | 0, v.main, "#b9bdc6"); } }
      if (mine) { shake = Math.max(shake, h * 0.45); if (h > 0.4) I3.rumble(h * 0.6, 120); kick = Math.max(kick, h * 0.75); jump.on = 0; if (e[2] > 0.45) say(e[3] ? `ナイスジャンプ！ ${(c.prog - jump.x).toFixed(1)}m  バッテリー +${Math.round(Math.min(16, e[2] * 18))}` : "ななめ着地…", h > 1 && e[3] ? 2 : 0); }
    }
    else if (e === "pad") { if (mine) I3.rumble(0.4, 160); for (let i = 0; i < 10; i++) fx.puff(c.x, c.y + 0.2, c.z, c.vx * 0.2 + (Math.random() - 0.5) * 6, 1 + Math.random() * 2, c.vz * 0.2 + (Math.random() - 0.5) * 6, 0.16, -0.2, 0.3, "#59d8ff", 1, 4); if (mine) say("加速パネル！", 1); }
    else if (e[0] === "wall") { const L = c.loc, n = [-L.tz * e[2], L.tx * e[2]]; fx.sparks(c.x + n[0] * 0.5, c.y, c.z + n[1] * 0.5, Math.min(12, 3 + e[1])); v.b.vr += e[2] * e[1] * 0.25; if (mine) shake = Math.max(shake, Math.min(0.55, e[1] * 0.05)); }
    else if (e === "driftEnd" && mine && c.driftLen > 9) say((c.driftLen > 28 ? "スーパードリフト！ +" : "ドリフト +") + Math.round(c.driftLen), c.driftLen > 28 ? 2 : 0);
  }
  function events() {
    for (const e of race.ev) {
      const c = race.cars[e[1]], v = views[e[1]], k = e[0]; if (!job.demo) G.raceSound.event(e, race, me, near);
      if (k === "car") carEvent(c, v, e[2]);
      else if (k === "go" && !job.demo) { $("count").textContent = "GO!"; goT = 0.8; }
      else if (k === "launch") { if (c === me) say("ロケットスタート！", 2); }
      else if (k === "tackle") { for (let i = 0; i < 9; i++) fx.puff(c.x, c.y + 0.2, c.z, c.vx * 0.3 + (Math.random() - 0.5) * 5, 0.8, c.vz * 0.3 + (Math.random() - 0.5) * 5, 0.4, 1, 0.35, "#ffffff", 0.45); v.b.vr += -e[2] * 1.6; }
      else if (k === "bump") { const b = race.cars[e[2]], vn = e[3]; fx.sparks(e[4], e[5] - 0.2, e[6], Math.min(16, 3 + vn * 1.5 | 0)); v.b.vr += (Math.random() - 0.5) * vn * 0.4; if (c === me || b === me) { shake = Math.max(shake, Math.min(0.7, vn * 0.07)); if (vn > 5.5) freeze = Math.max(freeze, 0.045); } }
      else if (k === "hurt") { const by = race.cars[e[3]]; if (e[2] > 5) rv.debris(c, v, Math.min(10, e[2] * 0.45 | 0), 0.8); if (e[2] > 3) pops.push({ x: c.x, y: c.y + 1, z: c.z, t: 0.8, s: Math.round(e[2]), c: c === me ? "#ff6a5a" : by === me ? "#ffd64a" : "#ffffff" }); if (by === me && e[4] === "slam") say("柵へ押しこんだ！", 2); if (c === me && e[2] > 3) I3.rumble(0.3 + e[2] * 0.03, 140); }
      else if (k === "spin") { rv.ring(c.x, c.y, c.z, 2.2, "#ffffff", 0.35); if (c === me) say("スピン！", 3); else if (race.cars[e[2]] === me) say("スピンを奪った！", 2); }
      else if (k === "clash") { fx.grind(c.x, c.y + 0.35, c.z, c.vx, c.vz, 10, v.main, views[e[2]].main); }
      else if (k === "grind") {
        const o = race.cars[e[2]], mine = c === me || o === me, pin = e[7] >= 0 ? race.cars[e[7]] : null, n = (mine ? 6 : 3) + Math.abs(e[6]) * 4 | 0; fx.grind(e[3], e[4], e[5], (c.vx + o.vx) / 2, (c.vz + o.vz) / 2, n, v.main, views[e[2]].main);
        if (pin) { const L = pin.loc, s2 = Math.sign(L.lat), nx = -L.tz * s2 * 0.5, nz = L.tx * s2 * 0.5; fx.grind(pin.x + nx, pin.y + 0.3, pin.z + nz, pin.vx, pin.vz, n + 5, "#f3f1ea", views[pin.id].main, 8); if (mine && !(pinT > 0)) { pinT = 1.5; say(pin === me ? "柵にはさまれた！" : "柵にはさんだ！ 削れ！", pin === me ? 3 : 2); } }
      }
      else if (k === "rub") { fx.grind(e[3], e[4], e[5], c.vx, c.vz, 2, v.main, views[e[2]].main); }
      else if (k === "strike") { rv.flash(e[3], e[4], e[5], 0.5); if (c === me || race.cars[e[2]] === me) { shake = Math.max(shake, 0.4); freeze = Math.max(freeze, 0.03); } }
      else if (k === "parry") { rv.flash(e[3], e[4], e[5], 1.1); if (c === me || race.cars[e[2]] === me) { shake = Math.max(shake, 0.7); freeze = Math.max(freeze, 0.09); say("相打ち！", 2); I3.rumble(1, 200); } }
      else if (k === "win") { rv.flash(e[3], e[4], e[5], e[6] ? 1.5 : 1.1); const o = race.cars[e[2]]; rv.debris(o, views[e[2]], 12, 1); if (c === me) { shake = Math.max(shake, 0.6); freeze = Math.max(freeze, 0.08); say(e[6] ? "柵へ押しつぶした！" : "押し切った！", 2); I3.rumble(0.9, 200); } else if (o === me) { shake = Math.max(shake, 0.7); freeze = Math.max(freeze, 0.06); say("押し切られた…", 3); } }
      else if (k === "block") { rv.debris(c, { main: "#c99a5b" }, 10, 0.9); if (c === me) say("盾で防いだ！", 1); }
      else if (k === "ko") { if (c === me) jump.on = 0; rv.boom(c, v); const by = race.cars[e[2]]; feed(by ? `${by.name} が ${c.name} を撃破` : `${c.name} がクラッシュ`); shake = Math.max(shake, near(c) * 1.1); if (c === me) { say("撃破された…", 3); freeze = 0.1; I3.rumble(1, 350); } else if (by === me) { say("撃破！ バッテリー +30", 2); freeze = 0.12; } }
      else if (k === "respawn") { v.snap(c); rv.ring(c.x, c.y, c.z, 2, "#8fe3ff", 0.5); if (c === me) focusOK = focusOK && true; }
      else if (k === "crate") { const b = e[3]; for (let i = 0; i < 12; i++) fx.stone(b.x, b.y + 0.7, b.z, (Math.random() - 0.5) * 9, 2 + Math.random() * 5, (Math.random() - 0.5) * 9, 0.1 + Math.random() * 0.14, i % 2 ? "#c08a4c" : "#8a5f2f", 0.9); if (c === me) say(e[2] ? G.ITEMS3[e[2]].jp + " を手に入れた" : "バッテリー +12", 0); }
      else if (k === "use") { const it = e[2]; if (it === "noise") { rv.ring(c.x, c.y, c.z, 15, "#c07bff", 0.7); rv.ring(c.x, c.y, c.z, 10, "#e6c9ff", 0.55); } if (it === "tape") rv.ring(c.x, c.y, c.z, 2.4, "#7be07b", 0.5); if (it === "cell") rv.ring(c.x, c.y, c.z, 2.4, "#4fd3ff", 0.5); }
      else if (k === "jam") { if (c === me) say("混信！ ハンドルが乱れる", 3); }
      else if (k === "trap") { fx.sparks(c.x, c.y, c.z, 12); if (c === me) say("パンク！", 3); }
      else if (k === "pop") { for (let i = 0; i < 10; i++) fx.puff(e[1], e[2], e[3], (Math.random() - 0.5) * 9, Math.random() * 4, (Math.random() - 0.5) * 9, 0.25, -0.5, 0.3, "#ffb060", 1, 3); }
      else if (k === "prop") { rv.smash(e[2], c); if (c === me) shake = Math.max(shake, 0.12); }
      else if (k === "lap") { if (c === me && !job.demo && (!cfg.best[tr.def.id] || e[3] < cfg.best[tr.def.id])) { cfg.best[tr.def.id] = Math.round(e[3] * 1000) / 1000; if (!SHOT) save(); } if (c === me && e[2] < race.laps) { const b = c.best === e[3] && c.laps.length > 1; say(race.laps - e[2] === 1 && RACING[mode] ? "最終周！" : `ラップ ${fmt(e[3])}${b ? " ベスト！" : ""}`, b || race.laps - e[2] === 1 ? 2 : 1); } }
      else if (k === "finish") { if (c === me) { say(mode === "time" ? "ゴール！" : mode === "ko" ? `終了！ ${e[2] + 1}位` : `${e[2] + 1}位でゴール！`, e[2] < 3 ? 2 : 1); endT = mode === "time" ? 1.8 : 2.6; } }
    }
    race.ev.length = 0;
  }

  // ===== 進行 =====
  let Q = null, lvName = "high", paused = true, acc = 0, time = 0, goT = 0, endT = 0, pinT = 0; const pops = [];
  function shape(inp) { if (job.demo) return inp;                                        // 操作の手助けと「行きたい方向へ倒す」の変換
    const A = cfg.ctrl === "dir" ? 0 : cfg.assist;
    if (cfg.ctrl === "dir" && inp.dx != null) { const m = Math.min(1, Math.hypot(inp.dx, inp.dy)); inp = Object.assign({}, inp, { steer: 0, thr: Math.max(inp.thr, m > 0.2 ? 1 : 0), brk: inp.brkOnly }); if (m > 0.2) { const c = camYaw, wx = Math.sin(c) * inp.dy - Math.cos(c) * inp.dx, wz = Math.cos(c) * inp.dy + Math.sin(c) * inp.dx; inp.steer = Math.max(-1, Math.min(1, (G.wrapPi(me.yaw - Math.atan2(wx, wz)) + (me.drift ? me.drift * me.B : 0)) * 2.4)); } }
    if (A && me.ground && !me.drift && me.speed > 3) { const vt = A === 2 ? G.autoDrive(me, tr, 0.88).vt : 99, as = G.laneAssist(me, tr, A); inp = Object.assign({}, inp, { tackSteer: inp.steer, steer: Math.max(-1, Math.min(1, inp.steer + as * (1 - Math.min(1, Math.abs(inp.steer) * 1.15)))) }); if (me.speed > vt + 1) inp.thr = Math.min(inp.thr, 0.15); }
    return inp;
  }
  function sim(raw) {
    const inp = shape(raw), d = 2 * DT; views.forEach((v, i) => v.save(race.cars[i]));
    for (let i = 0; i < 2; i++) race.step({ [me.id]: i ? Object.assign({}, inp, { tackle: false, item: false }) : inp }, DT);
    time += d; race.cars.forEach((c, i) => { if (c.dead <= 0) { views[i].fx.brk = c.ctl.brk > 0.3 && c.u > 2; fx.car(c, tr, views[i].fx, d); } }); events();
    if (pinT > 0) pinT -= d; if (endT > 0 && (endT -= d) <= 0) results();
  }
  // 砂煙の中でも車が見えるように、画面上の車の位置を煙の描画へ渡す
  const V3 = new T.Vector3(), V2 = new T.Vector2();
  function cuts() { cam.updateMatrixWorld(); R.getDrawingBufferSize(V2); const u = fx.U2.cut.value; for (let i = 0; i < 6; i++) { const v = views[i], c = race.cars[i]; if (!v || c.dead > 0) { u[i].set(-999, -999, 1, 1); continue; } const p = v.root.position, d = V3.set(p.x, p.y + 0.35, p.z).distanceTo(cam.position); V3.project(cam); u[i].set((V3.x + 1) / 2 * V2.x, (V3.y + 1) / 2 * V2.y, 0.95 * fx.U.px.value / d, c === me ? 0.1 : 0.34); } }
  function breath(dt) { for (const h of world.heads) if (Math.random() < dt * 0.35 && Math.abs(h.x - focus.x) < 26) { const a = h.dir; fx.cloud(h.x + (Math.random() - 0.5), h.y + 4.4, h.z, (Math.random() - 0.5), 0.5, (Math.random() - 0.5), 0.5, 1.1, 1.3, "#ffffff", 0.4); } }
  function draw(a, dt) {
    race.cars.forEach((c, i) => views[i].update(c, a, dt)); rv.update(dt, views); { const p = view.root.position, f = 2.8 + me.speed * 0.1, l = Math.hypot(me.vx, me.vz) || 1; fx.U2.me.value.set(p.x, p.y, p.z); fx.U2.ah.value.set(p.x + me.vx / l * f, p.y, p.z + me.vz / l * f); } fx.update(dt); camera(dt); cuts(); world.tick(time, focus); world.fade(view.root.position, dt); if (V.breath && dt > 0) breath(dt);
    post.fin.uniforms.boost.value += ((me.boosting ? 1 : 0) - post.fin.uniforms.boost.value) * Math.min(1, 6 * dt);
    paintTo(scene, cam); if (!job.demo) { hud(dt); if (!paused && dt > 0) G.raceSound.frame(dt, race, me); }
  }
  function paintTo(scene, cam) {
    if (Q.post) { R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; post.render(scene, cam); } else { R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace; R.setRenderTarget(null); R.render(scene, cam); }
  }

  // ===== 画質 =====
  const LV = { high: { pr: 2, sh: 2048, grass: 1, post: true, dens: 1 }, mid: { pr: 1.25, sh: 2048, grass: 0.55, post: true, dens: 0.7 }, low: { pr: 0.85, sh: 1024, grass: 0.22, post: false, dens: 0.38 } }; const grass = () => { if (world.blades) world.blades.count = world.blades.userData.full * Q.grass | 0; };
  function setQuality(n) { lvName = n; Q = LV[n]; fx.dens = Q.dens; R.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr)); grass(); if (sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.set(Q.sh, Q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } size(); }
  const ov = $("ov"), oc = ov.getContext("2d"); let OW = 1, OH = 1;
  function size() { const w = innerWidth, h = innerHeight, k = Math.min(2, devicePixelRatio || 1); R.setSize(w, h, false); const b = new T.Vector2(); R.getDrawingBufferSize(b); post.size(b.x, b.y); cam.aspect = w / h; cam.fov = w < h ? 52 : 35; cam.updateProjectionMatrix(); fx.U.px.value = b.y / 2 / Math.tan(cam.fov * Math.PI / 360); ov.width = w * k; ov.height = h * k; oc.setTransform(k, 0, 0, k, 0, 0); OW = w; OH = h; }
  addEventListener("resize", () => { size(); if (paused && race && screen !== "hub") draw(1, 0); });

  // ===== 表示 =====
  const map = $("map"), mc = map.getContext("2d"), mbg = document.createElement("canvas"); mbg.width = 352; mbg.height = 272; let mp = () => [0, 0];
  // コースの形を枠の中に描く（小さな地図と、コース選択の図）
  function shape2(c, t, W, H, pad, wide, face) {
    const a = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < t.N; i++) { a[0] = Math.min(a[0], t.x[i]); a[1] = Math.max(a[1], t.x[i]); a[2] = Math.min(a[2], t.z[i]); a[3] = Math.max(a[3], t.z[i]); } const k = Math.min((W - pad * 2) / (a[1] - a[0]), (H - pad * 2) / (a[3] - a[2])), f = (x, z) => [W / 2 + (x - (a[0] + a[1]) / 2) * k, H / 2 + (z - (a[2] + a[3]) / 2) * k];
    c.lineJoin = "round"; c.lineCap = "round"; const line = (i0, i1, w, col) => { c.beginPath(); for (let i = i0; i <= i1; i += 2) c.lineTo(...f(t.x[i % t.N], t.z[i % t.N])); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
    line(0, t.N + 2, wide + 3.5, "rgba(0,0,0,.45)"); line(0, t.N + 2, wide, face); for (let i = 0; i < t.N; i++) if (t.over[i] && !t.over[t.I(i - 1)]) { let j = i; while (t.over[j % t.N]) j++; line(i, j, wide + 3, "#14161b"); line(i, j, wide, face); }
    const p = f(t.x[0], t.z[0]); c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(t.tz[0], t.tx[0])); c.fillStyle = "#d2302c"; c.fillRect(-1.5, -wide * 0.9, 3, wide * 1.8); c.restore(); return f;
  }
  function drawMap() { const c = mbg.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 352, 272); c.scale(2, 2); mp = shape2(c, tr, 176, 136, 10, 5.5, "#f3efe2"); }
  const P3 = new T.Vector3(), scr = (x, y, z) => { P3.set(x, y, z).project(cam); return P3.z < 1 ? [(P3.x + 1) / 2 * OW, (1 - P3.y) / 2 * OH] : null; };
  let listT = 0, key = "";
  function hud(dt) {
    $("spd").textContent = Math.round(me.dead > 0 ? 0 : me.speed * 3.4); $("bat").style.width = me.battery + "%"; $("batbox").className = me.boosting ? "use" : me.drift || me.draft > 0.3 ? "charge" : ""; $("hp").style.width = Math.max(0, me.hp) + "%"; $("hp").className = me.hp < 32 ? "low" : "";
    $("lapt").textContent = fmt(Math.max(0, me.fin || race.t)); $("lapk").textContent = mode === "ko" ? "撃破 " : "周 "; $("lapn").textContent = mode === "ko" ? me.kos : mode === "solo" ? me.laps.length + 1 : `${Math.min(race.laps, Math.max(1, me.laps.length + 1))}/${race.laps}`; if (mode === "ko") $("lapt").textContent = "残り " + fmt(Math.max(0.001, race.ko - Math.max(0, race.t))); else if (mode === "time" && me.best) $("lapt").textContent += "　最速 " + fmt(me.best); $("rank").textContent = me.rank + 1; $("rk").style.visibility = RACING[mode] ? "" : "hidden"; $("lapt").className = mode === "ko" && race.ko - race.t < 10 ? "hot" : "";
    const it = me.item && G.ITEMS3[me.item], ks = it ? me.item : ""; if (ks !== key) { key = ks; $("item").className = it ? "on" : ""; $("item").style.setProperty("--c", it ? it.c : ""); $("itn").textContent = it ? it.jp : "アイテムなし"; $("itd").textContent = it ? it.d : ""; }
    if ((listT -= dt) <= 0) { listT = 0.25; if (shown) table(); $("list").innerHTML = RACING[mode] ? race.order.map((c, i) => `<li class="${c === me ? "me" : ""}${c.dead > 0 ? " out" : ""}">${i + 1}<i style="background:${views[c.id].main}"></i>${c.name}<em>${c.kos ? "撃破" + c.kos : ""}</em></li>`).join("") : ""; }
    if (race.t < 0) $("count").textContent = race.t > -3 ? Math.ceil(-race.t) : ""; else if (goT > 0 && (goT -= dt) <= 0) $("count").textContent = "";
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, 352, 272); mc.drawImage(mbg, 0, 0); mc.scale(2, 2); const dot = (c, k, r) => { const p = mp(c.x, c.z); mc.fillStyle = "#14161b"; mc.beginPath(); mc.arc(p[0], p[1], r + 1.5, 0, 7); mc.fill(); mc.fillStyle = k; mc.beginPath(); mc.arc(p[0], p[1], r, 0, 7); mc.fill(); }; for (const c of race.cars) if (c !== me && c.dead <= 0) dot(c, views[c.id].main, 2.6); dot(me, "#ffd64a", 4);
    // 車の上の印：自分は▼、相手は残りのボディ
    oc.clearRect(0, 0, OW, OH); for (const c of race.cars) { if (c.dead > 0) continue; const p = views[c.id].root.position, q = scr(p.x, p.y + 1.15, p.z); if (!q || q[0] < -30 || q[0] > OW + 30 || q[1] < -20 || q[1] > OH + 20) continue; if (c === me) { oc.fillStyle = "#ffd64a"; oc.strokeStyle = "#14161b"; oc.lineWidth = 3; oc.beginPath(); oc.moveTo(q[0] - 8, q[1] - 15); oc.lineTo(q[0] + 8, q[1] - 15); oc.lineTo(q[0], q[1] - 3); oc.closePath(); oc.stroke(); oc.fill(); } else { oc.fillStyle = "#14161bcc"; oc.fillRect(q[0] - 19, q[1] - 9, 38, 7); oc.fillStyle = c.hp < 32 ? "#ff4a3a" : "#62d26f"; oc.fillRect(q[0] - 17.5, q[1] - 7.5, 35 * c.hp / 100, 4); } }
    oc.textAlign = "center"; oc.lineJoin = "round";
    for (const k of race.clashes) { const mine = k.a === me || k.b === me, A = views[k.a.id].root.position, Bp = views[k.b.id].root.position, q = scr((A.x + Bp.x) / 2, Math.max(A.y, Bp.y) + 1.75, (A.z + Bp.z) / 2); if (!q || k.t < 0.12) continue; const left = scr(A.x, A.y, A.z)[0] <= scr(Bp.x, Bp.y, Bp.z)[0] ? k.a : k.b, p = left === k.a ? k.p : -k.p, w = mine ? 104 : 46, h = mine ? 11 : 5, x = q[0] - w / 2, y = q[1] - (mine ? 16 : 6), m = x + w * (0.5 + p * 0.46), col = (c) => c === me ? "#ffd64a" : views[c.id].main; oc.fillStyle = "#14161b"; oc.fillRect(x - 2.5, y - 2.5, w + 5, h + 5); oc.fillStyle = col(left); oc.fillRect(x, y, m - x, h); oc.fillStyle = col(left === k.a ? k.b : k.a); oc.fillRect(m, y, x + w - m, h); oc.fillStyle = "#fff"; oc.fillRect(m - 1.5, y - 3, 3, h + 6); if (mine) { const adv = k.a === me ? k.p : -k.p, go = adv > 0.12 && me.battery > 16 && me.tackCd <= 0; oc.font = "900 15px sans-serif"; oc.lineWidth = 4; oc.strokeStyle = "#14161b"; const t = go ? "今だ！タックル" : "せり合い"; oc.strokeText(t, q[0], y - 9); oc.fillStyle = go ? "#ffd64a" : "#fff"; oc.fillText(t, q[0], y - 9); } }
    if (jump.on && me.air > 0.3 && !me.ground) { const p = view.root.position, q = scr(p.x, p.y + 1.7, p.z); if (q) { oc.font = "italic 900 19px sans-serif"; oc.lineWidth = 4; oc.strokeStyle = "#14161b"; oc.fillStyle = "#fff"; const t = `${me.air.toFixed(1)}秒  ${Math.max(0, me.prog - jump.x).toFixed(0)}m`; oc.strokeText(t, q[0], q[1] - 12); oc.fillText(t, q[0], q[1] - 12); } }
    for (const o of pops) { o.t -= dt; const q = scr(o.x, o.y + (0.8 - o.t) * 1.6, o.z); if (!q) continue; oc.globalAlpha = Math.min(1, o.t * 3); oc.font = `italic 900 ${17 + Math.min(16, o.s * 0.5)}px sans-serif`; oc.lineWidth = 4; oc.strokeStyle = "#14161b"; oc.strokeText(o.s, q[0], q[1]); oc.fillStyle = o.c; oc.fillText(o.s, q[0], q[1]); } oc.globalAlpha = 1; for (let i = pops.length; i--;) if (pops[i].t <= 0) pops.splice(i, 1);
    if (msgT > 0 && (msgT -= dt) <= 0) $("msg").className = "hud";
  }
  function results() {
    if (shown || mode === "solo" || job.demo) return; shown = true; const q = race.results(), i = q.findIndex(x => x.human), my = q[i], cr = job.l != null;
    $("rh").textContent = i === 0 ? "優勝！" : `${i + 1}位`; $("rs").textContent = `撃破 ${my.kos}回・撃破された ${my.outs}回・ベストラップ ${fmt(my.best)}`; $("rew").innerHTML = "";
    if (cr) G.hub.reward(job, my); $("rt").hidden = mode === "time"; table(); $("nextc").hidden = cr; $("tomenu").textContent = cr ? "ガレージへ" : "設定を変える"; show("res"); $(cr && my.rank < 3 ? "tomenu" : "again2").focus();
  }
  function table() {
    const q = race.results(); $("rt").innerHTML = `<tr><th>順位</th><th>マシン</th><th>${mode === "ko" ? "撃破された" : "タイム"}</th><th>ベスト</th><th>撃破</th></tr>` + q.map(x => `<tr class="${x.human ? "me" : ""}"><td>${x.rank + 1}</td><td>${x.human ? "あなた（" + G.CAR_JP[x.model] + "）" : x.name}</td><td>${mode === "ko" ? x.outs : x.time ? fmt(x.time) : "走行中"}</td><td>${fmt(x.best)}</td><td>${x.kos}</td></tr>`).join("");
  }

  // ===== 設定 =====
  const OPT = { level: [[0, "やさしい"], [1, "ふつう"], [2, "つよい"]], cam: [["fixed", "向き固定で追う"], ["course", "コースに合わせて回る"]], ctrl: [["rc", "ラジコン式（左右に切る）"], ["dir", "行きたい方向へ倒す"]], assist: [[0, "なし"], [1, "弱"], [2, "強"]], auto: [[0, "手動"], [1, "自動"]], quality: [["auto", "自動"], ["high", "高"], ["mid", "中"], ["low", "低"]], dist: [[0.7, "近い"], [1, "標準"], [1.35, "遠い"]], rumble: [[1, "あり"], [0, "なし"]] };
  const again = () => { begin("race"); draw(1, 0); }, turnCar = (d) => { cfg.car = (cfg.car + d + 26) % 26; cfg.color = ""; save(); paint(); again(); }; $("carp").onclick = () => turnCar(-1); $("carn").onclick = () => turnCar(1);
  $("courses").innerHTML = G.COURSES3D.map(c => `<button data-id="${c.id}"><canvas width="216" height="128"></canvas><b>${c.name}</b><small>${G.VENUES[c.venue].jp}</small></button>`).join("");
  G.COURSES3D.forEach((d, i) => { const c = $("courses").children[i].firstChild.getContext("2d"); c.scale(2, 2); shape2(c, new G.Track3(d), 108, 64, 7, 4, "#fff"); });
  $("courses").onclick = (e) => { const b = e.target.closest("button"); if (b) { cfg.course = b.dataset.id; save(); paint(); again(); } };
  const COL = ["", "#c30f18", "#e87a1c", "#e8b81e", "#1c8a45", "#1f86bd", "#1f3d9a", "#7a3cae", "#e07aa8", "#f2f2ef", "#1a1b20"]; $("cols").innerHTML = COL.map(c => `<button data-c="${c}" aria-label="${c ? "色 " + c : "実車の色"}" style="background:${c || "linear-gradient(135deg,#d33,#eee 50%,#36c)"}"></button>`).join("");
  $("cols").onclick = (e) => { const b = e.target.closest("button"); if (b) { cfg.color = b.dataset.c; save(); paint(); again(); } };
  for (const k in OPT) { const e = $("o_" + k); e.innerHTML = OPT[k].map(([v, t]) => `<button data-v="${v}">${t}</button>`).join(""); e.onclick = (ev) => { const b = ev.target.closest("button"); if (!b) return; cfg[k] = isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v; save(); paint(); if (k === "quality") setQuality(cfg.quality === "auto" ? "high" : cfg.quality); if (k === "level") again(); if (k === "rumble") { G.input3.setRumble(cfg.rumble); G.input3.rumble(1, 200); } focusOK = false; if (screen !== "hub") draw(1, 0); }; }
  function paint() { $("car").textContent = G.CAR_JP[cfg.car]; for (const k in OPT) for (const b of $("o_" + k).children) b.className = String(cfg[k]) === b.dataset.v ? "on" : ""; const cd = courseDef(), bt = cfg.best[cd.id]; for (const b of $("courses").children) { b.className = "v-" + G.COURSES3D.find(c => c.id === b.dataset.id).venue + (b.dataset.id === cd.id ? " on" : ""); b.setAttribute("aria-pressed", b.dataset.id === cd.id); } $("ctip").textContent = `${cd.name}：${cd.tip}　自己ベスト ${bt ? fmt(bt) : "まだありません"}`; for (const b of $("cols").children) b.className = b.dataset.c === cfg.color ? "on" : ""; }
  // 音量：2本のゲームで共通（sound.js が覚える）
  const VOL = [[0, "なし"], [3, "小"], [7, "中"], [10, "大"]]; function volume() { for (const k of ["bgm", "se"]) { const v = G.sound.set.mute ? 0 : G.sound.set[k], best = VOL.reduce((a, b) => Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a)[0]; for (const b of $("o_" + k).children) b.className = +b.dataset.v === best ? "on" : ""; } }
  for (const k of ["bgm", "se"]) { $("o_" + k).innerHTML = VOL.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join(""); $("o_" + k).addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { G.sound.volume(k, +b.dataset.v); volume(); } }); } volume(); G.sound.onmute = volume;
  // ===== 画面の切り替え =====
  //   home=タイトル menu=クイックレース settings=設定 hub=キャリア pause=中断 res=結果 ""=走っている
  const SC = ["home", "menu", "settings", "hub", "pause", "res"]; let screen = "", back = "home";
  function show(n) {
    if (n === "settings") back = screen; const was = screen; screen = n; paused = !!n; for (const k of SC) $(k).hidden = k !== n; $("gear").hidden = !!n; $("p_msg").hidden = true; document.body.classList.toggle("inmenu", !!n && n !== "res" && n !== "pause"); G.input3.flush(); lastPad = null;
    if (n === "home") { $("tocar").textContent = G.career.has() ? "キャリアの続き" : "キャリアを始める"; begin("demo"); } else if (n === "menu") { paint(); if (was !== "settings") again(); } else if (n === "settings") paint(); else if (n === "hub") { document.body.classList.remove("demo"); G.hub.open(); }
    G.raceSound.screen(n, tr.def.venue, !race.t || race.t < -3.3); if (!n) $("gl").focus(); else { const f = $(n).querySelector("[data-first]:not([hidden])") || $(n).querySelector("button:not([hidden])"); if (f && n !== "hub") f.focus({ preventScroll: true }); $(n).scrollTop = 0; }
  }
  const play = (m) => { begin(m); show(""); }, run = (o) => { start(o); show(""); }, redo = () => { if (job.l != null) run(G.career.event(job.l, job.e, seedN++)); else play(mode); }, quit = () => show(job.l != null ? "hub" : "menu");
  $("start").onclick = () => play("race"); $("solo").onclick = () => play("solo"); $("gear").onclick = () => show("pause"); $("again2").onclick = redo; $("nextc").onclick = () => { const i = G.COURSES3D.indexOf(courseDef()); cfg.course = G.COURSES3D[(i + 1) % G.COURSES3D.length].id; save(); play("race"); };
  $("tomenu").onclick = quit; $("p_go").onclick = () => show(""); $("p_re").onclick = redo; $("p_quit").onclick = quit; $("p_set").onclick = $("h_set").onclick = () => show("settings"); $("s_back").onclick = () => goBack(); $("quick").onclick = () => show("menu"); $("tocar").onclick = () => show("hub"); $("m_back").onclick = () => show("home");
  // 入口（モード選択）へもどる。1ファイル版では画面ごと読み直す
  const toModes = () => { if (window.GK_BUNDLE) { history.replaceState(null, "", "#mode"); location.reload(); } else location.href = "index.html#mode"; }; $("h_modes").onclick = toModes;
  function goBack() { if (screen === "home") toModes(); else if (screen === "settings") { const b = back; show(b === "settings" ? "home" : b); } else if (screen === "pause") show(""); else if (screen === "menu") show("home"); else if (screen === "hub") { if (!G.hub.back()) show("home"); } else if (screen === "res") quit(); else if (!screen) show("pause"); }
  // 矢印キー・十字ボタン・スティックで、近くのボタンへ移る
  let lastPad = null, padT = 0;
  function move(dx, dy) {
    const root = $(screen); if (!root) return; const all = [...root.querySelectorAll("button:not([hidden]):not([disabled])")].filter(b => b.offsetParent), a = document.activeElement, r0 = root.contains(a) && a !== root ? a.getBoundingClientRect() : null; if (!r0) { if (all[0]) all[0].focus(); return; }
    let best = null, bs = 1e9; for (const b of all) { if (b === a) continue; const r = b.getBoundingClientRect(), x = dx ? (dx > 0 ? r.left - r0.right : r0.left - r.right) : Math.max(0, r.left - r0.right, r0.left - r.right), y = dy ? (dy > 0 ? r.top - r0.bottom : r0.top - r.bottom) : Math.max(0, r.top - r0.bottom, r0.top - r.bottom), f = dx ? x : y, c = dx ? y : x; if (f < -4) continue; const s = f + c * 3 + Math.abs(dx ? r.top + r.height / 2 - r0.top - r0.height / 2 : r.left + r.width / 2 - r0.left - r0.width / 2) * 0.2; if (s < bs) { bs = s; best = b; } }
    if (best) { best.focus(); best.scrollIntoView({ block: "nearest" }); }
  }
  addEventListener("keydown", (e) => { if (!screen) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) move(...d); });
  function padMenu(dt) { const I = G.input3, p = I.pad(); if (!p) return; const b = (i) => p.buttons[i] && p.buttons[i].pressed, ht = I.hat() || [0, 0], x = ht[0] || (p.axes[0] > 0.6 || b(15) ? 1 : 0) - (p.axes[0] < -0.6 || b(14) ? 1 : 0), y = ht[1] || (p.axes[1] > 0.6 || b(13) ? 1 : 0) - (p.axes[1] < -0.6 || b(12) ? 1 : 0), k = x + "," + y; if (!x && !y) lastPad = null; else if (k !== lastPad || (padT -= dt) < 0) { padT = k === lastPad ? 0.12 : 0.38; lastPad = k; move(x, x ? 0 : y); } if (I.padPressed(0) && document.activeElement && document.activeElement.click && document.activeElement !== document.body) document.activeElement.click(); if (I.padPressed(1)) goBack(); }

  // ===== タッチ =====
  const tc = G.input3.touch; function useTouch() { if (tc.on) return; tc.on = true; cfg.auto = 1; $("pad").hidden = false; document.body.classList.add("touch"); }
  addEventListener("touchstart", useTouch, { once: true, passive: true });
  { const s = $("tsteer"); let id = null, x0 = 0, y0 = 0; s.addEventListener("pointerdown", e => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; s.setPointerCapture(id); }); s.addEventListener("pointermove", e => { if (e.pointerId === id) { tc.steer = Math.max(-1, Math.min(1, (e.clientX - x0) / 62)); tc.dy = Math.max(-1, Math.min(1, (y0 - e.clientY) / 62)); } }); const up = e => { if (e.pointerId === id) { id = null; tc.steer = tc.dy = 0; } }; s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up);
    for (const [b, k] of [["tbrk", "brk"], ["tbst", "boost"]]) { $(b).addEventListener("pointerdown", e => { tc[k] = 1; $(b).setPointerCapture(e.pointerId); }); for (const n of ["pointerup", "pointercancel"]) $(b).addEventListener(n, () => { tc[k] = 0; }); } $("ttck").addEventListener("pointerdown", () => { G.input3.once.tackle = true; }); $("titm").addEventListener("pointerdown", () => { G.input3.once.item = true; }); }

  // ===== 起動 =====
  const garage = G.makeGarage(R, pmrem);
  begin("race"); setQuality(cfg.quality === "auto" ? "high" : cfg.quality); paint();
  let lastT = 0, fpsT = 0, fpsN = 0, slow = 0;
  function loop(t) {
    requestAnimationFrame(loop); const dt = Math.min(0.1, (t - lastT) / 1000 || 0); lastT = t; const I = G.input3;
    if (I.watch() && !screen && !job.demo) { show("pause"); $("p_msg").hidden = false; }
    if (I.pressed("Escape") || I.padPressed(9)) { goBack(); } fpsT += dt; fpsN++;
    if (fpsT > 1) { const f = fpsN / fpsT; $("fps").textContent = Math.round(f) + " コマ/秒・画質" + { high: "高", mid: "中", low: "低" }[lvName]; fpsT = fpsN = 0; if (!paused && cfg.quality === "auto" && document.hasFocus()) { slow = f < 48 ? slow + 1 : 0; if (slow >= 3 && lvName !== "low") { slow = 0; setQuality(lvName === "high" ? "mid" : "low"); } } }
    if (screen) padMenu(dt);
    if (screen === "hub") { garage.update(dt, OW, OH); paintTo(garage.scene, garage.cam); return; }
    if (job.demo) { acc = Math.min(acc + dt, 0.1); while (acc >= 2 * DT) { acc -= 2 * DT; sim({ steer: 0, thr: 1, brk: 0 }); } draw(1, dt); if (race.t > 40) begin("demo"); return; }
    if (paused) return;
    if ((I.pressed("KeyR") || I.padPressed(8)) && me.dead <= 0 && race.t > 0) race.respawn(me, true); if (I.pressed("KeyV")) { cfg.cam = cfg.cam === "course" ? "fixed" : "course"; focusOK = false; save(); }
    const inp = I.read(dt, cfg.auto); if (freeze > 0) freeze -= dt; else { acc += dt; let first = true; while (acc >= 2 * DT) { acc -= 2 * DT; sim(Object.assign({}, inp, { tackle: first && I.once.tackle, item: first && I.once.item })); if (first) I.once.tackle = I.once.item = false; first = false; } } draw(Math.min(1, acc / (2 * DT)), dt);
  }
  if (!SHOT) { show("home"); draw(1, 0); requestAnimationFrame(loop); } else { show(""); }
  G.play = { run, show, fmt, shape2, garage, redraw() { if (SHOT) { garage.update(0.016, OW, OH); paintTo(garage.scene, garage.cam); } }, seed: () => seedN++, COL };
  // 確認用：時間を手で進める
  G.dev = { show, start, job: () => job, screen: () => screen, garage, views: () => views, me: () => me, race: () => race, get tr() { return tr; }, get world() { return world; }, scene, load, cam, cfg, begin, setQuality, results, R, post, run(n, f) { for (let i = 0; i < n; i++) { const a = f ? f(me, i) : null, A = a || Object.assign(G.autoDrive(me, tr, 0.98), {}); if (!a && me.battery > 40 && A.tight < 0.03) A.boost = true; sim(A); race.cars.forEach((c, k) => views[k].update(c, 1, 1 / 60)); rv.update(1 / 60, views); fx.update(1 / 60); camera(1 / 60); world.fade(view.root.position, 1 / 60); hud(1 / 60); } }, draw: () => draw(1, 0) };
})(window.GAME);
