// game/core/drive.js - 走りの試作：1コースを自由に走って、操作の手ざわりを確かめる
(function (G) {
  const T = THREE, $ = (id) => document.getElementById(id), DT = 1 / 120, KEY = "gekitotu_re2_drive2";
  const cfg = Object.assign({ car: 18, color: "", cam: "fixed", ctrl: "rc", assist: 1, auto: 0, quality: "auto", demo: 1, dist: 1 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* 保存できない環境ではそのまま */ } };

  const R = new T.WebGLRenderer({ canvas: $("gl"), antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: /shot/.test(location.hash) });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.outputColorSpace = T.LinearSRGBColorSpace; R.info.autoReset = true;
  const tr = new G.Track3(G.COURSES3D[0]), scene = new T.Scene(), world = G.buildWorld(tr), V = world.V, post = G.makePost(R); scene.add(world.root);
  scene.background = new T.Color(V.sky); scene.fog = new T.Fog(V.sky, 48, 150);
  scene.add(new T.HemisphereLight(V.hemi[0], V.hemi[1], V.hemi[2]));
  const sun = new T.DirectionalLight(V.sun, V.sunI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 5, far: 120 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  { const E = new T.Scene(); E.background = new T.Color("#8fa6b4"); const q = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); }; q("#fff4dc", 6, 7, 7, -5, 10, 4); q("#cfe4ff", 2, 20, 9, 0, 6, -12); q("#5f7a3a", 0.7, 40, 40, 0, -8, 0); scene.environment = new T.PMREMGenerator(R).fromScene(E, 0.04).texture; }
  const fx = G.makeEffects(scene), cam = new T.PerspectiveCamera(35, 16 / 9, 1, 220);

  // ===== 車 =====
  let me, view, demo, dview;
  const spec = () => G.carSpec(G.CARS[cfg.car]);
  function setCar() { if (view) view.dispose(); view = G.makeCarView(scene, cfg.car, cfg.color || null); if (!me) me = G.newCar(spec()); else me.spec = spec(); view.snap(me); }
  function setDemo() { if (dview) { dview.dispose(); dview = demo = null; } if (!cfg.demo) return; const id = cfg.car === 1 ? 19 : 1; demo = G.newCar(G.carSpec(G.CARS[id])); dview = G.makeCarView(scene, id); G.placeCar(demo, tr, 4, 2.2); demo.prog = 4; }
  const lap = { n: 0, t: 0, last: 0, best: cfg.best || 0 };
  function reset() { G.placeCar(me, tr, tr.len - 5, -1.6); me.prog = -5; me.battery = 40; view.snap(me); lap.n = 0; lap.t = 0; camYaw = tr.dir[0]; if (demo) { G.placeCar(demo, tr, 0.5, 2); demo.prog = 0.5; dview.snap(demo); } say("GO!", 1); }
  // コースに戻す（その場のいちばん近い所へ）
  function recover(c, v) { const s = c.loc.s, p = c.prog, b = c.battery; G.placeCar(c, tr, s, 0); c.prog = p; c.battery = b * 0.8; v.snap(c); }

  // ===== カメラ：コースの進む向きへゆっくり回る（向き固定も選べる） =====
  let camYaw = 0, shake = 0, zoom = 0; const focus = new T.Vector3(), look = new T.Vector3(); let focusOK = false;
  function camera(dt) {
    const v = me.speed || 0, s = me.loc.s;
    if (cfg.cam === "course") { const a = tr.lerpAt(tr.tx, s + 4) + tr.lerpAt(tr.tx, s + 9), b = tr.lerpAt(tr.tz, s + 4) + tr.lerpAt(tr.tz, s + 9); camYaw += G.wrapPi(Math.atan2(a, b) - camYaw) * Math.min(1, (1.7 + v * 0.07) * dt); } else camYaw = Math.PI;
    zoom += ((v * 0.24 + (me.boosting ? 1.6 : 0)) - zoom) * Math.min(1, 2 * dt);
    // 進む先を少し広く映す。向き固定では、ずらす量をゆっくり変えて画面が振り回されないようにする
    const fixed = cfg.cam !== "course", p = view.root.position, k = Math.min(1, (fixed ? 1.6 : 7) * dt), lx = fixed ? me.vx * 0.3 : Math.sin(camYaw) * (2 + v * 0.17), lz = fixed ? me.vz * 0.24 : Math.cos(camYaw) * (2 + v * 0.17), ty = Math.max(tr.height(s, me.loc.lat), p.y - 1.2) * 0.8 + p.y * 0.2;
    if (!focusOK) { look.set(lx, 0, lz); focus.y = ty; focusOK = true; } look.x += (lx - look.x) * k; look.z += (lz - look.z) * k;
    focus.x = p.x + look.x; focus.z = p.z + look.z; focus.y += (ty - focus.y) * Math.min(1, 4 * dt);
    const el = fixed ? 0.88 : 0.7, d = (fixed ? 29 + zoom * 0.35 : 12.6 + zoom) * cfg.dist, side = fixed ? 0 : 0.4, c = [Math.sin(camYaw + side), Math.cos(camYaw + side)]; shake *= Math.exp(-7 * dt); const j = () => (Math.random() - 0.5) * shake;   // side＝少し斜めから見て、車の横も見せる
    cam.position.set(focus.x - c[0] * Math.cos(el) * d + j(), focus.y + Math.sin(el) * d + j(), focus.z - c[1] * Math.cos(el) * d + j()); cam.lookAt(focus.x, focus.y, focus.z);
    const L = V.dir, sx = focus.x + c[0] * 3, sz = focus.z + c[1] * 3, g = 64 / 2048 * 4, qx = Math.round(sx / g) * g, qz = Math.round(sz / g) * g; sun.position.set(qx + L[0] * 46, focus.y + L[1] * 46, qz + L[2] * 46); sun.target.position.set(qx, focus.y, qz);
  }

  // ===== 進行 =====
  const fmt = (t) => t ? `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}` : "-:--.--"; let msgT = 0, comboT = 0;
  function say(t, k) { const e = $("msg"); e.textContent = t; e.className = "on" + (k === 2 ? " gold" : ""); msgT = k ? 1.3 : 0.9; }
  function events(c, v, mine) {
    const k = (G.SURFACES[c.surf] || {}).dust;
    for (const e of c.ev) {
      if (e[0] === "land") { const h = Math.min(1.6, e[1] / 9); if (h > 0.25) { fx.burst(c.x, c.y, c.z, 6 + h * 9 | 0, k, 0.5 + h * 0.6); v.hit(e[1]); } if (mine) { shake = Math.max(shake, h * 0.4); if (e[2] > 0.45) say(e[3] ? "ナイスジャンプ！ +" + Math.round(Math.min(16, e[2] * 18)) : "ななめ着地…", 0); } }
      else if (e[0] === "wall") { const L = c.loc, n = [-L.tz * e[2], L.tx * e[2]]; fx.sparks(c.x + n[0] * 0.5, c.y, c.z + n[1] * 0.5, Math.min(12, 3 + e[1])); v.b.vr += e[2] * e[1] * 0.25; if (mine) shake = Math.max(shake, Math.min(0.55, e[1] * 0.05)); }
      else if (e === "driftEnd" && mine && c.driftLen > 9) say((c.driftLen > 28 ? "スーパードリフト！ +" : "ドリフト +") + Math.round(c.driftLen), c.driftLen > 28 ? 2 : 0);
    }
    c.ev.length = 0;
  }
  let paused = false, acc = 0, time = 0, stuck = 0, last = { thr: 0, brk: 0, steer: 0 };
  function sim(inp) {
    const A = cfg.ctrl === "dir" ? 0 : cfg.assist;
    if (cfg.ctrl === "dir") {                                  // 倒した方向（画面の上下左右）へ車が向かう
      const m = Math.min(1, Math.hypot(inp.dx, inp.dy)); inp = Object.assign({}, inp, { steer: 0, thr: Math.max(inp.thr, m > 0.2 ? 1 : 0), brk: inp.brkOnly });
      if (m > 0.2) { const c = camYaw, wx = Math.sin(c) * inp.dy - Math.cos(c) * inp.dx, wz = Math.cos(c) * inp.dy + Math.sin(c) * inp.dx; inp.steer = Math.max(-1, Math.min(1, (G.wrapPi(me.yaw - Math.atan2(wx, wz)) + (me.drift ? me.drift * me.B : 0)) * 2.4)); }
    }
    if (A && me.ground && !me.drift && me.speed > 3) { const au = G.autoDrive(me, tr, 1), k = A === 2 ? 0.85 : 0.34; inp = Object.assign({}, inp, { steer: Math.max(-1, Math.min(1, inp.steer + au.steer * k * (1 - Math.min(1, Math.abs(inp.steer) * 1.15)))) }); if (A === 2 && me.speed > au.vt + 1) inp.thr = Math.min(inp.thr, 0.15); }
    view.save(me); if (dview) dview.save(demo);
    for (let i = 0; i < 2; i++) { G.stepCar3(me, inp, tr, DT); if (demo) G.stepCar3(demo, G.autoDrive(demo, tr, 0.97), tr, DT); }
    const d = 2 * DT; time += d; if (me.prog > 0) lap.t += d; const n = Math.floor(me.prog / tr.len);
    if (n > lap.n) { lap.n = n; lap.last = lap.t; lap.t = 0; if (!lap.best || lap.last < lap.best) { lap.best = cfg.best = lap.last; save(); say("ベストラップ！ " + fmt(lap.last), 2); } else say("ラップ " + fmt(lap.last), 1); }
    stuck = inp.thr > 0.5 && me.speed < 0.8 ? stuck + d : 0; if (stuck > 2.5) { stuck = 0; recover(me, view); }
    view.fx.brk = inp.brk > 0.3 && me.u > 2; fx.car(me, tr, view.fx, d); if (demo) fx.car(demo, tr, dview.fx, d); events(me, view, true); if (demo) events(demo, dview, false); last = inp;
  }
  function draw(a, dt) {
    view.update(me, a, dt); if (dview) dview.update(demo, a, dt); fx.update(dt); camera(dt); world.tick(time);
    post.fin.uniforms.boost.value += ((me.boosting ? 1 : 0) - post.fin.uniforms.boost.value) * Math.min(1, 6 * dt);
    if (Q.post) { R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; post.render(scene, cam); } else { R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace; R.setRenderTarget(null); R.render(scene, cam); }
    hud(dt);
  }

  // ===== 画質 =====
  const LV = { high: { pr: 2, sh: 2048, grass: 1, post: true }, mid: { pr: 1.25, sh: 2048, grass: 0.55, post: true }, low: { pr: 0.85, sh: 1024, grass: 0.22, post: false } }; let Q = LV.high, lvName = "high";
  function setQuality(n) { lvName = n; Q = LV[n]; R.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr)); world.blades.count = world.blades.userData.full * Q.grass | 0; if (sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.set(Q.sh, Q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } size(); }
  function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); const b = new T.Vector2(); R.getDrawingBufferSize(b); post.size(b.x, b.y); cam.aspect = w / h; cam.fov = w < h ? 52 : 35; cam.updateProjectionMatrix(); fx.U.px.value = b.y / 2 / Math.tan(cam.fov * Math.PI / 360); }
  addEventListener("resize", size);

  // ===== 画面の表示 =====
  const map = $("map"), mc = map.getContext("2d"), B = (() => { let a = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < tr.N; i++) a = [Math.min(a[0], tr.x[i]), Math.max(a[1], tr.x[i]), Math.min(a[2], tr.z[i]), Math.max(a[3], tr.z[i])]; return a; })(), mk = Math.min(156 / (B[1] - B[0]), 116 / (B[3] - B[2])), mp = (x, z) => [88 + (x - (B[0] + B[1]) / 2) * mk, 68 + (z - (B[2] + B[3]) / 2) * mk];
  const mbg = document.createElement("canvas"); mbg.width = 176 * 2; mbg.height = 136 * 2; { const c = mbg.getContext("2d"); c.scale(2, 2); for (const [w, k] of [[9, "rgba(0,0,0,.45)"], [5.5, "#f3efe2"]]) { c.beginPath(); for (let i = 0; i <= tr.N; i += 3) c.lineTo(...mp(tr.x[i % tr.N], tr.z[i % tr.N])); c.closePath(); c.lineWidth = w; c.strokeStyle = k; c.lineJoin = "round"; c.stroke(); } const p = mp(tr.x[0], tr.z[0]); c.fillStyle = "#d2302c"; c.fillRect(p[0] - 1.5, p[1] - 5, 3, 10); }
  function hud(dt) {
    $("spd").textContent = Math.round(me.speed * 3.4); $("bat").style.width = me.battery + "%"; $("batbox").className = me.boosting ? "use" : me.drift ? "charge" : ""; $("lapt").textContent = fmt(lap.t); $("last").textContent = fmt(lap.last); $("best").textContent = fmt(lap.best); $("lapn").textContent = lap.n + 1; $("surf").textContent = me.ground ? (G.SURFACES[me.surf] || {}).jp : "空中";
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, 352, 272); mc.drawImage(mbg, 0, 0); mc.scale(2, 2); const dot = (c, k, r) => { const p = mp(c.x, c.z); mc.fillStyle = "#14161b"; mc.beginPath(); mc.arc(p[0], p[1], r + 1.5, 0, 7); mc.fill(); mc.fillStyle = k; mc.beginPath(); mc.arc(p[0], p[1], r, 0, 7); mc.fill(); }; if (demo) dot(demo, "#4a9be8", 3); dot(me, "#ff4a3a", 4);
    if (msgT > 0 && (msgT -= dt) <= 0) $("msg").className = "";
  }

  // ===== 設定 =====
  const NAMES = ["ブーメラン", "フォックス", "ファルコン", "スーパーセイバー", "サンダーショット", "スーパードラゴン", "ファイヤードラゴン", "サンダードラゴン", "皇帝", "太陽", "流星", "弾丸", "ダンシングドール", "ドラゴンSP1", "ドラゴンSP2", "ドラゴンSP3", "サンダーSP", "アバンテSP", "ホットショット", "ホーネット", "ビッグウイッグ", "グラスホッパーII", "ライジングバード", "バンキッシュ", "セイントドラゴン", "スコーチャー"];
  const OPT = { cam: [["fixed", "向き固定で追う"], ["course", "コースに合わせて回る"]], ctrl: [["rc", "ラジコン式（左右に切る）"], ["dir", "行きたい方向へ倒す"]], assist: [[0, "なし"], [1, "弱"], [2, "強"]], auto: [[0, "手動"], [1, "自動"]], demo: [[1, "あり"], [0, "なし"]], quality: [["auto", "自動"], ["high", "高"], ["mid", "中"], ["low", "低"]], dist: [[0.7, "近い"], [1, "標準"], [1.35, "遠い"]] };
  $("car").innerHTML = NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join(""); $("car").value = cfg.car; $("car").onchange = (e) => { cfg.car = +e.target.value; cfg.color = ""; save(); setCar(); setDemo(); draw(1, 0); };
  const COL = ["", "#c30f18", "#e87a1c", "#e8b81e", "#1c8a45", "#1f86bd", "#1f3d9a", "#7a3cae", "#e07aa8", "#f2f2ef", "#1a1b20"]; $("cols").innerHTML = COL.map(c => `<button data-c="${c}" aria-label="${c ? "色 " + c : "実車の色"}" style="background:${c || "linear-gradient(135deg,#d33,#eee 50%,#36c)"}"></button>`).join("");
  $("cols").onclick = (e) => { const b = e.target.closest("button"); if (b) { cfg.color = b.dataset.c; save(); setCar(); paint(); draw(1, 0); } };
  for (const k in OPT) { const e = $("o_" + k); e.innerHTML = OPT[k].map(([v, t]) => `<button data-v="${v}">${t}</button>`).join(""); e.onclick = (ev) => { const b = ev.target.closest("button"); if (!b) return; cfg[k] = isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v; save(); paint(); if (k === "quality") setQuality(cfg.quality === "auto" ? "high" : cfg.quality); if (k === "demo") setDemo(); focusOK = false; draw(1, 0); }; }
  function paint() { for (const k in OPT) for (const b of $("o_" + k).children) b.className = String(cfg[k]) === b.dataset.v ? "on" : ""; for (const b of $("cols").children) b.className = b.dataset.c === cfg.color ? "on" : ""; }
  function menu(on) { paused = on; $("menu").hidden = !on; G.input3.flush(); if (on) { paint(); $("go").focus(); } }
  $("go").onclick = () => { menu(false); $("gl").focus(); }; $("again").onclick = () => { reset(); menu(false); }; $("gear").onclick = () => menu(true);

  // ===== タッチ =====
  const tc = G.input3.touch; function useTouch() { if (tc.on) return; tc.on = true; cfg.auto = 1; $("pad").hidden = false; document.body.classList.add("touch"); }
  addEventListener("touchstart", useTouch, { once: true, passive: true }); { const s = $("tsteer"); let id = null, x0 = 0, y0 = 0; s.addEventListener("pointerdown", e => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; s.setPointerCapture(id); }); s.addEventListener("pointermove", e => { if (e.pointerId === id) { tc.steer = Math.max(-1, Math.min(1, (e.clientX - x0) / 62)); tc.dy = Math.max(-1, Math.min(1, (y0 - e.clientY) / 62)); } }); const up = e => { if (e.pointerId === id) { id = null; tc.steer = tc.dy = 0; } }; s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up); for (const [b, k] of [["tbrk", "brk"], ["tbst", "boost"]]) { $(b).addEventListener("pointerdown", e => { tc[k] = 1; $(b).setPointerCapture(e.pointerId); }); for (const n of ["pointerup", "pointercancel"]) $(b).addEventListener(n, () => { tc[k] = 0; }); } }

  // ===== 起動 =====
  setCar(); setDemo(); reset(); setQuality(cfg.quality === "auto" ? "high" : cfg.quality); paint();
  let lastT = 0, fpsT = 0, fpsN = 0, slow = 0;
  function loop(t) {
    requestAnimationFrame(loop); const dt = Math.min(0.1, (t - lastT) / 1000 || 0); lastT = t; const I = G.input3;
    if (I.pressed("Escape") || I.padPressed(9)) menu(!paused); fpsT += dt; fpsN++;
    if (fpsT > 1) { const f = fpsN / fpsT; $("fps").textContent = Math.round(f) + " コマ/秒・画質" + { high: "高", mid: "中", low: "低" }[lvName]; fpsT = fpsN = 0; if (!paused && cfg.quality === "auto" && document.hasFocus()) { slow = f < 48 ? slow + 1 : 0; if (slow >= 3 && lvName !== "low") { slow = 0; setQuality(lvName === "high" ? "mid" : "low"); } } }
    if (paused) return;
    if (I.pressed("KeyR") || I.padPressed(8)) recover(me, view); if (I.pressed("KeyC") || I.padPressed(3)) { cfg.cam = cfg.cam === "course" ? "fixed" : "course"; focusOK = false; save(); }
    const inp = I.read(dt, cfg.auto); acc += dt; while (acc >= 2 * DT) { acc -= 2 * DT; sim(inp); } draw(acc / (2 * DT), dt);
  }
  if (!/shot/.test(location.hash)) { menu(true); draw(1, 0); requestAnimationFrame(loop); } else $("menu").hidden = true;
  // 確認用：時間を手で進める
  G.dev = { me: () => me, tr, cfg, setCar, setDemo, reset, setQuality, menu, demo: () => demo, R, post, run(n, f, every) { for (let i = 0; i < n; i++) { sim(f ? f(me, i) : G.autoDrive(me, tr, 1)); fx.update(1 / 60); view.update(me, 1, 1 / 60); if (dview) dview.update(demo, 1, 1 / 60); camera(1 / 60); } }, draw: () => draw(1, 0) };
})(window.GAME);
