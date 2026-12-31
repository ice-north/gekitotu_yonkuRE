// game/core/play.js - レースの画面：進行・カメラ・演出・表示・設定
(function (G) {
  const T = THREE, $ = (id) => document.getElementById(id), DT = 1 / 120, KEY = "gekitotu_re2_drive2", SHOT = /shot/.test(location.hash);
  const cfg = Object.assign({ car: 18, color: "", cam: "fixed", ctrl: "rc", assist: 1, auto: 0, quality: "auto", dist: 1, level: 1, rumble: 1, lens: 1, course: "garden1", rev: 0, wx: "", tm: "", best: {}, car2: 10, cpu2: 2, tut: 0 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); return true; } catch (e) { return false; } };      // 保存できない環境ではそのまま
  G.quickSet.setup({ cfg, save });      // フリーレースのセッティング（cfg.set）を読み直す
  if (!cfg.ta || typeof cfg.ta !== "object" || Array.isArray(cfg.ta)) cfg.ta = {};      // タイムアタックの記録：コース → { t: 3周の秒, car }
  // 前の形の記録からタイムだけを引き継ぐ。うまく保存できたら、前の記録は片づける
  { const old = "gekitotu_re2_ghosts"; let g = null; try { g = localStorage.getItem(old); } catch (e) { /* 読めない環境 */ } if (g) { let q = null; try { q = JSON.parse(g); } catch (e) { /* 壊れている */ } for (const k in q && typeof q === "object" ? q : {}) { const o = q[k]; if (o && o.t > 5 && o.t < 3600 && Number.isInteger(o.car) && o.car >= 0 && o.car < 26 && !(cfg.ta[k] && cfg.ta[k].t <= o.t)) cfg.ta[k] = { t: o.t, car: o.car }; } if (save()) try { localStorage.removeItem(old); } catch (e) { /* 次に開いたときにまた試す */ } } }
  const taRec = (d) => { const q = cfg.ta[G.recId(d)]; return q && q.t > 5 && q.t < 3600 && G.CAR_JP[q.car] ? q : null; };

  const R = new T.WebGLRenderer({ canvas: $("gl"), antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: SHOT });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.outputColorSpace = T.LinearSRGBColorSpace;
  let tr = null, world = null, V = null; const scene = new T.Scene(), post = G.makePost(R);
  const hemi = new T.HemisphereLight("#fff", "#888", 1), sun = new T.DirectionalLight("#fff", 1), pmrem = new T.PMREMGenerator(R); let envT = null; scene.add(hemi); scene.background = new T.Color(); scene.fog = new T.Fog("#fff", 48, 150);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 5, far: 120 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  const fx = G.makeEffects(scene), wsky = G.makeSky(scene, fx, sun), rv = G.makeRaceView(scene, fx), jobV = G.makeJobView(scene, fx, $("jobn")), camA = new T.PerspectiveCamera(35, 16 / 9, 1, 220), camB = camA.clone(); let cam = camA;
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
  const courseDef = (id) => id ? G.courseOf(id) : G.withSky(G.courseOf(cfg.course, +cfg.rev === 1), cfg.wx, cfg.tm), cid = () => { const d = courseDef(); return d.full || d.id; }, LIST = () => courseDef(cfg.course).drag ? G.STRAIGHTS : G.COURSES3D, stepCourse = (d) => { const l = LIST(), i = Math.max(0, l.findIndex(c => c.id === cfg.course)); cfg.course = l[(i + d + l.length) % l.length].id; }, RACING = { race: 1, drag: 1, duel: 1, final: 1, last: 1 }, TM = (c) => G.teamOf(c.team, !race.cars.some(q => q.team > 1));
  // いまのレースの中身。type … race=通常 solo=練習 time=タイムアタック drag=直線レース duel=一騎打ち final=決勝 demo=タイトルの後ろで流す見本
  let job = null;
  // ===== 2人対戦：カメラなど「その人の状態」を2組持ち、swap で入れ替えて同じ処理を2回使う =====
  let net = null, netTail = null, netT = 0;      /* net=オンライン対戦中の、そろえる係（net/sync.js） netTail=終わったあと、相手に最後まで届ける分 */
  let duo = null, side = 0, bst = 0, duoT = 0; const slot = [null, null], toast = [null, null];
  function swap(i) {
    if (i === side || !duo) return; slot[side] = { me, view, cam, camYaw, shake, zoom, near1, fly, kick, focus, look, focusOK, bst }; const q = slot[i]; side = i;
    me = q.me; view = q.view; cam = q.cam; camYaw = q.camYaw; shake = q.shake; zoom = q.zoom; near1 = q.near1; fly = q.fly; kick = q.kick; focus = q.focus; look = q.look; focusOK = q.focusOK; bst = q.bst;
  }
  // 画面の分け方：横長なら左右、縦長なら上下。[左, 上, 幅, 高さ]
  const panes = () => { const w = innerWidth, h = innerHeight; return w > h * 1.1 ? [[0, 0, Math.floor(w / 2), h], [Math.floor(w / 2), 0, w - Math.floor(w / 2), h]] : [[0, 0, w, Math.floor(h / 2)], [0, Math.floor(h / 2), w, h - Math.floor(h / 2)]]; };
  let tut = null, chore = null, tape = null, RP = null;      /* chore=町の仕事 */      /* tape=いまのレースの記録 RP=リプレイを見ているときの状態 */
  function begin(m) {
    if (m === "demo") { const r = G.makeRivals(6, 2, seedN); return start({ type: "demo", course: G.COURSES3D[seedN % G.COURSES3D.length].id, laps: 99, rivals: r.slice(1), me: r[0], demo: true }); }
    if (m === "duo") return start({ type: m, course: cid(), laps: 3, rivals: cfg.cpu2 ? G.makeRivals(cfg.cpu2, cfg.level, seedN, cfg.car) : [], me: { id: cfg.car, spec: G.specOf(cfg.car), color: cfg.color || null, name: "1P" }, p2: { id: cfg.car2, spec: G.specOf(cfg.car2), color: cfg.car2 === cfg.car && !cfg.color ? "#1f3d9a" : null, name: "2P" } });
    if (m === "tut") return start({ type: m, course: "garden1", laps: 999, noItems: true, rivals: G.makeRivals(1, 0, 3, cfg.car).map(r => Object.assign(r, { name: "練習相手" })), me: { id: cfg.car, spec: G.specOf(cfg.car), color: cfg.color || null, name: "あなた" } });
    start({ type: m, course: cid(), noItems: m === "ta", laps: m === "race" || m === "ta" ? 3 : 999, rivals: m === "race" ? G.makeRivals(5, cfg.level, seedN, cfg.car) : [], me: Object.assign({ id: cfg.car, spec: G.specOf(cfg.car, m === "race" ? cfg.set : null), color: cfg.color || null, name: "あなた" }, m === "race" ? { parts: Object.assign({}, cfg.set.parts) } : null) });
  }
  let raceSeed = 0; function start(o) {
    if (duo) swap(0); duo = null; tut = null; job = o; mode = o.type; load(courseDef(o.course)); for (const v of views) v.dispose();
    const seed = raceSeed = o.seed || seedN++, q0 = G.layRace(o, seed, tr), at = q0.at; race = q0.race; tape = /^(demo|tut|solo|job)$/.test(mode) || o.net ? null : G.makeTape(o, seed); if (o.demo) seedN++; if (mode === "solo" || mode === "job") race.t = -1.4;
    views = race.cars.map(c => { const v = G.makeCarView(scene, c.model, c.color, c.parts); v.snap(c); return v; }); net = netTail = null; if (o.net) { const w = o.net; net = G.netRace({ race, sure: w.role ? G.layRace(o, seed, tr).race : null, at, host: !w.role, send: w.send, ask: w.ask }); netT = 0; } me = race.cars[net ? net.me : at]; view = views[me.id]; rv.set(race); chore = o.work ? G.makeJob(o.work.kind, tr, o.work.seed) : null; jobV.set(chore, view, chore && o.town.job);
    if (o.p2 && !net) { duo = race.cars[at + 1]; duoT = 0; toast[0] = toast[1] = null; slot[1] = { me: duo, view: views[duo.id], cam: camB, camYaw: Math.PI, shake: 0, zoom: 0, near1: 0, fly: 0, kick: 0, focus: new T.Vector3(), look: new T.Vector3(), focusOK: false, bst: 0 }; } G.raceSound.p2 = duo;
    if (mode === "tut") { race.cars.find(c => c !== me).dead = 1e9; tut = G.tutorial.make($("tut"), tr, say); } $("tut").hidden = !tut; document.body.classList.toggle("split", !!duo); document.body.classList.toggle("lesson", !!tut); document.body.classList.toggle("nobox", !!tr.goal); document.body.classList.toggle("alone", mode === "ta" || mode === "tut"); if (Q) size();
    focusOK = false; camYaw = Math.PI; freeze = bst = post.fin.uniforms.boost.value = 0; shown = false; pops.length = 0; endT = goT = msgT = 0; $("count").textContent = ""; $("msg").className = "hud"; $("feed").innerHTML = ""; $("list").innerHTML = ""; $("cut").className = ""; cutT = 0; cutAt = -9; document.body.classList.toggle("demo", !!o.demo); listT = 0;
    wsky.set(V, tr, race.cars.length, Q && Q.pr < 1 || lvName === "low"); $("goal").innerHTML = (tr.def.full ? `<b>${[G.WX_JP[tr.def.wx], G.TM_JP[tr.def.tm]].filter(Boolean).join("・")}</b>　` : "") + (o.type === "time" ? "目標 " + o.times.map((t, i) => `<span>${"金銀銅"[i]} ${fmt(t)}</span>`).join("") : o.type === "last" ? "いちばん後ろの1台が、ぬけていく" : o.me && o.me.team === 0 ? "組の点で決まる" : o.type === "duel" ? `${o.who.jp}より先にゴール` : o.type === "final" ? "1位でゴール" : mode === "ta" ? taRec(tr.def) ? "自己ベスト " + fmt(taRec(tr.def).t) : "はじめての挑戦" : "");
  }

  // ===== カメラ：向きは固定のまま、遠くから車を追う（コースに合わせて回る形も選べる） =====
  let camYaw = Math.PI, shake = 0, zoom = 0, near1 = 0, fly = 0, kick = 0, focus = new T.Vector3(), look = new T.Vector3(), focusOK = false;
  // 操縦台カメラ：高台の1点から動かず、首をふって車を追い、遠いほど寄る（実際の大会で、操縦台から見る形）。場所は G.STAND（なければコースの手前の中央）
  let vpH = 720; const lens = (f, n, r) => { if (cam.fov !== f || cam.near !== n) { cam.fov = f; cam.near = n; cam.far = r; cam.updateProjectionMatrix(); } fx.U.px.value = vpH / 2 / Math.tan(f * Math.PI / 360); };
  const standAt = () => { const id = String(tr.def.id).split("~")[0].replace(/_r$/, ""), q = G.STAND && G.STAND[id]; if (q) return q; let a = 1e9, b = -1e9, z = -1e9; for (let i = 0; i < tr.N; i++) { a = Math.min(a, tr.x[i]); b = Math.max(b, tr.x[i]); z = Math.max(z, tr.z[i]); } return [(a + b) / 2, 38, z + 28]; };
  function standCam(dt, at, near) {
    const v = me.speed || 0, p = view.root.position, O = at || standAt(), k = (n) => Math.min(1, n * dt), s = me.loc.s, go = Math.max(0, me.vx * tr.lerpAt(tr.tx, s) + me.vz * tr.lerpAt(tr.tz, s)), q = tr.at(s + Math.min(24, go * 0.95), me.loc.lat * 0.4), on = (me.dead > 0 ? 0 : me.fin ? 0.4 : 1) * Math.min(1, go / 5) * 0.42 * Math.min(1, 0.35 + cam.aspect * 0.45);
    near1 += ((me.cl ? 1 : 0) - near1) * k(2.6); fly += ((!me.ground && me.air > 0.12 && me.dead <= 0 ? 1 : 0) - fly) * k(4); kick *= Math.exp(-9 * dt); shake *= Math.exp(-7 * dt); if (me.cl) shake = Math.max(shake, 0.055 + Math.abs(me.cl.p) * 0.05);
    let pack = 0; for (const o of race.cars) if (o !== me && o.dead <= 0 && Math.hypot(o.x - me.x, o.z - me.z) < 13) pack++;      // せり合っている相手も画面に入れる
    const far = Math.hypot(p.x - O[0], p.y - O[1], p.z - O[2]), open = race.t < 0 ? 1 + 1.5 * G.smooth01(Math.min(1, (-race.t - 0.4) / 2)) : me.fin ? 1.35 : 1;      // スタート前は引いて全体、合図に合わせて寄る
    const want = Math.max((12 + v * 0.17 + (me.boosting ? 1.2 : 0) + Math.min(3, pack * 1.1) + fly * 1.5 - near1 * 1.2) * Math.pow(far / 85, 0.2), 17 / cam.aspect) * cfg.dist * open;
    const tx = (q.x - p.x) * on, tz = (q.z - p.z) * on, ty = p.y + 0.6; if (!focusOK) { look.set(tx, 0, tz); look.vx = look.vz = 0; focus.y = ty; zoom = want; focusOK = true; }
    zoom += (want - zoom) * k(1.9); focus.y += (ty - focus.y) * k(5); for (const [a, v2, t] of [["x", "vx", tx], ["z", "vz", tz]]) { look[v2] = (look[v2] || 0) + ((t - look[a]) * 9 - 6 * (look[v2] || 0)) * Math.min(dt, 0.1); look[a] += look[v2] * Math.min(dt, 0.1); } focus.x = p.x + look.x; focus.z = p.z + look.z;
    const j = () => (Math.random() - 0.5) * shake, d = Math.hypot(focus.x - O[0], focus.y - O[1], focus.z - O[2]), f = Math.max(4, Math.min(62, Math.atan(zoom / 2 / d) * 360 / Math.PI)); camYaw = Math.atan2(focus.x - O[0], focus.z - O[2]);
    cam.position.set(O[0], O[1], O[2]); cam.lookAt(focus.x + j(), focus.y + j() - kick * 0.6, focus.z + j()); lens(f, near || 6, 460); return d;
  }
  function camera(dt) {
    const kind = RP ? RP.shot(dt) : cfg.cam; if (kind === "seat") return seatCam(dt);
    if ((kind === "stand" && !tr.goal || kind === "side") && !job.demo) { const d = kind === "side" ? standCam(dt, RP.spot, 0.8) : standCam(dt); return around(d, [Math.sin(camYaw), Math.cos(camYaw)]); } if (cam.fov !== cam.userData.fov) { zoom = 0; lens(cam.userData.fov, 1, 220); }
    const v = me.speed || 0, s = me.loc.s, fixed = kind !== "course", far = cfg.dist * (kind === "near" ? 0.62 : 1);
    if (!fixed) { const a = tr.lerpAt(tr.tx, s + 4) + tr.lerpAt(tr.tx, s + 9), b = tr.lerpAt(tr.tz, s + 4) + tr.lerpAt(tr.tz, s + 9); camYaw += G.wrapPi(Math.atan2(a, b) - camYaw) * Math.min(1, (1.7 + v * 0.07) * dt); } else camYaw = Math.PI;
    zoom += ((v * 0.24 + (me.boosting ? 1.6 : 0)) - zoom) * Math.min(1, 2 * dt);
    const p = view.root.position, ty = Math.max(tr.height(s, me.loc.lat), p.y - 1.2) * 0.8 + p.y * 0.2;
    if (!focusOK) focus.y = ty; focus.y += (ty - focus.y) * Math.min(1, 4 * dt);
    near1 += ((me.cl ? 1 : 0) - near1) * Math.min(1, 2.6 * dt); fly += ((!me.ground && me.air > 0.12 && me.dead <= 0 ? 1 : 0) - fly) * Math.min(1, 4 * dt); kick *= Math.exp(-9 * dt); if (me.cl) shake = Math.max(shake, 0.055 + Math.abs(me.cl.p) * 0.05 + (me.cl.pin ? 0.1 : 0));
    const el = (fixed ? V.el || 0.88 : 0.7) - fly * 0.09, d = (fixed ? 35 + zoom * 0.75 : 15.5 + zoom * 1.2) * far * (1 - near1 * 0.11 + fly * 0.07), side = fixed ? 0 : 0.4, c = [Math.sin(camYaw + side), Math.cos(camYaw + side)]; shake *= Math.exp(-7 * dt); const j = () => (Math.random() - 0.5) * shake;
    // 先読み：車から見た、コースの約1秒先の地点へ画面の中心を寄せる。カーブの手前で、曲がった先が見える
    const go = Math.max(0, me.vx * tr.lerpAt(tr.tx, s) + me.vz * tr.lerpAt(tr.tz, s)), D = Math.min(30, go * 1.05), q = tr.at(s + D, me.loc.lat * 0.4), on = (me.dead > 0 ? 0 : me.fin ? 0.5 : 1) * Math.min(1, go / 5), ax = (q.x - p.x) * on, az = (q.z - p.z) * on;
    let f = ax * c[0] + az * c[1], sd = ax * c[1] - az * c[0]; f *= f < 0 ? 0.95 : 0.6; sd *= 0.68;      // f=画面の奥 sd=横。手前は見える範囲がせまいので多めに寄せる
    // 車が画面の端（2割）より外へ出ない範囲におさめる
    const th = Math.tan(cam.fov * Math.PI / 360), edge = (n) => { const a = el - Math.atan(th * n); return Math.sin(el) * d / Math.tan(a) - Math.cos(el) * d; }, F = f < 0 ? edge(0.56) : -edge(-0.56), W = d * th * cam.aspect * 0.52, u = Math.hypot(f / F, sd / W), m = 1 / Math.pow(1 + u ** 4, 0.25); f *= m; sd *= m;
    const lx = c[0] * f + c[1] * sd, lz = c[1] * f - c[0] * sd, w = fixed ? 2.7 : 4.5;      // なめらかに追う（行きすぎないばね）
    if (!focusOK) { look.set(lx, 0, lz); look.vx = look.vz = 0; focusOK = true; } for (const [a, v2, t] of [["x", "vx", lx], ["z", "vz", lz]]) { look[v2] = (look[v2] || 0) + ((t - look[a]) * w * w - 2 * w * (look[v2] || 0)) * Math.min(dt, 0.1); look[a] += look[v2] * Math.min(dt, 0.1); } focus.x = p.x + look.x; focus.z = p.z + look.z;
    cam.position.set(focus.x - c[0] * Math.cos(el) * d + j(), focus.y + Math.sin(el) * d + j() - kick, focus.z - c[1] * Math.cos(el) * d + j()); cam.lookAt(focus.x, focus.y, focus.z);
    around(d, c);
  }
  // 運転席カメラ（リプレイだけ）：車体の動きに合わせて、屋根の前の縁から前を見る。鼻先が下に見える
  const EYE = new T.Vector3(), FWD = new T.Vector3(), UP = new T.Vector3();
  function seatCam(dt) {
    const A = G.partMesh.anchors(me.model), b = view.body, v = me.speed || 0, k = Math.min(1, 5 * dt); view.root.updateMatrixWorld(true); shake *= Math.exp(-7 * dt); kick *= Math.exp(-9 * dt); const j = () => (Math.random() - 0.5) * shake * 0.05;
    b.localToWorld(EYE.set(0, A.eye[0], A.eye[1])); const s = me.loc.s, q = tr.at(s + 6 + v * 0.5, me.loc.lat * 0.5), to = me.dead > 0 ? 0 : Math.max(-0.32, Math.min(0.32, G.wrapPi(Math.atan2(q.x - me.x, q.z - me.z) - me.yaw) * 0.45)); if (!focusOK) { look.y = to; zoom = 0; focusOK = true; } look.y += (to - look.y) * k;      // これから曲がる方へ、少し首を向ける
    b.localToWorld(FWD.set(Math.sin(look.y) * 100, A.eye[0] - A.eye[2], A.eye[1] + Math.cos(look.y) * 100)); UP.set(0, A.eye[0] + 100, A.eye[1]); b.localToWorld(UP).sub(EYE).normalize(); UP.y += 0.8; UP.normalize();
    zoom += ((v * 0.42 + (me.boosting ? 7 : 0)) - zoom) * Math.min(1, 3 * dt); cam.position.copy(EYE); cam.up.copy(UP); cam.lookAt(FWD.x + j(), FWD.y + j(), FWD.z + j()); cam.up.set(0, 1, 0); lens((cam.aspect < 1 ? 74 : 56) + zoom, 0.04, 240);
    focus.copy(view.root.position); camYaw = me.yaw; around(0, [Math.sin(me.yaw) * 6, Math.cos(me.yaw) * 6]);
  }
  // 霧の見通しと、影の落ちる範囲を、見ている所に合わせる
  function around(d, c) {
    { const q = V.mist || V.blizzard ? me.spec.fogsight || (me.spec.sight < 1 ? 0.9 : 1) : V.lights ? 0.5 + 0.5 * (me.spec.sight || 1) : 1; scene.fog.near = V.fog[0] * q + Math.max(0, d - 30); scene.fog.far = V.fog[1] * q + Math.max(0, d - 30); }      /* ライトで見通しが変わる */
    const L = V.dir, g = 80 / 2048 * 4, qx = Math.round((focus.x + c[0] * 3) / g) * g, qz = Math.round((focus.z + c[1] * 3) / g) * g; sun.position.set(qx + L[0] * 46, focus.y + L[1] * 46, qz + L[2] * 46); sun.target.position.set(qx, focus.y, qz);
  }

  // ===== 起きたことの演出 =====
  const fmt = (t) => t ? `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}` : "-:--.--"; let msgT = 0; const jump = { x: 0, on: 0 };
  function say(t, k) { if (job.demo || RP && me.id !== RP.at) return; if (duo) { toast[side] = { t, k, l: k ? 1.3 : 0.9 }; return; } const e = $("msg"); e.textContent = t; e.className = "hud on" + (k === 2 ? " gold" : k === 3 ? " bad" : ""); msgT = k ? 1.3 : 0.9; }
  function feed(t) { if (job.demo) return; const p = document.createElement("p"); p.textContent = t; $("feed").append(p); while ($("feed").children.length > 4) $("feed").firstChild.remove(); setTimeout(() => p.remove(), 3800); }
  const nm = (i) => race.cars[i].name, near = (c) => Math.max(0, 1 - Math.hypot(c.x - me.x, c.z - me.z) / 22);
  const I3 = G.input3; I3.setRumble(cfg.rumble);
  let toldR = null, told = {}; const why = (k, a, b) => { if (toldR !== race) { toldR = race; told = {}; } told[k] = (told[k] || 0) + 1; if (told[k] <= 2) say(a + " " + b, 1); else if (told[k] % 3 === 0) say(a, 0); };
  function carEvent(c, v, e) {
    const mine = c === me, k = tr.surf(c.surf).dust;
    if (e === "takeoff") { const k2 = Math.min(1.4, Math.max(0, c.vy) / 6); if (c.speed > 6 && k2 > 0.35) { rv.launch(c, k2, k); v.b.vh += 60 * k2; if (mine && !tr.mogulAt(c.loc.s)) { jump.x = c.prog; jump.on = 1; } } }
    else if (e[0] === "pop") { if (mine) { say(e[1] > 1 ? `ポン！ ${e[1]}連` : "ポン！", e[1] > 3 ? 2 : 0); I3.rumble(0.18, 60); } fx.burst(c.x, c.y, c.z, 5, k, 0.6); }
    else if (e[0] === "land") {
      const mog = tr.mogulAt(c.loc.s), h = Math.min(1.7, e[1] / 8) * (mog ? 0.55 : 1); if (h > 0.25) { fx.burst(c.x, c.y, c.z, 6 + h * 9 | 0, k, 0.5 + h * 0.6); v.hit(e[1]); if (!mog && e[2] > 0.25) v.land(e[1], c.spec, (q) => { fx.burst(c.x, c.y, c.z, 3 + q * 5 | 0, k, 0.35 + q * 0.25); if (mine) { G.sound.se("land", 0.3 * q); I3.rumble(0.15 * q, 50); } }); if (h > 0.7) { rv.ring(c.x, c.y, c.z, 2 + h * 2.4, "#fff1d6", 0.32); fx.grind(c.x, c.y + 0.12, c.z, c.vx, c.vz, 5 + h * 9 | 0, v.main, "#b9bdc6"); } }
      if (mine) { shake = Math.max(shake, h * 0.45); if (h > 0.4) I3.rumble(h * 0.6, 120); kick = Math.max(kick, h * 0.75); jump.on = 0; if (e[2] > 0.45 && !mog && !chore) say(e[3] ? `ナイスジャンプ！ ${(c.prog - jump.x).toFixed(1)}m  バッテリー +${Math.round(Math.min(16, e[2] * 18))}` : "ななめ着地…", h > 1 && e[3] ? 2 : 0); }
    }
    // セッティングが合わないときの乱れ：何が起きたかと、わけを出す（わけは同じ種類につき1レース2回まで）
    else if (e[0] === "hop") { v.hop(2 * Math.max(0, c.vy) / G.TUNING.gravity); fx.burst(c.x, c.y, c.z, 8, k, 0.7); v.b.vr += (Math.random() - 0.5) * 3; if (mine) { shake = Math.max(shake, 0.25); I3.rumble(0.35, 90); v.b.vr += (e[3] || 0) * 1.6; const pull = Math.abs(e[3] || 0); if (pull > 0.9) { I3.rumble(0.7, 200); shake = Math.max(shake, 0.4); } if (pull > 0.4) why("pull", "ハンドルを取られた！", "斜めに着地"); else if (e[1] === 1) why("hop", "はねた！", e[2] > 0 ? "サスが硬すぎる" : "サスが柔らかすぎる"); } }
    else if (e[0] === "bog") { fx.burst(c.x, c.y, c.z, 12, k, 0.9); if (mine) { I3.rumble(0.3, 300); why("bog", "足をとられた！", "タイヤか重さが合っていない"); } }
    else if (e[0] === "skid") { for (let i = 0; i < 12; i++) fx.puff(c.x, c.y + 0.15, c.z, c.vx * 0.25 + (Math.random() - 0.5) * 5, 0.7, c.vz * 0.25 + (Math.random() - 0.5) * 5, 0.4, 1, 0.45, "#e4f0f8", 0.5); if (mine) { shake = Math.max(shake, 0.2); I3.rumble(0.4, 200); why("skid", "ズルッ！", "飛ばしすぎ。タイヤも見直そう"); } }
    else if (e[0] === "wheelie") { fx.burst(c.x, c.y, c.z, 8, k, 0.8); if (mine) why("whee", "前輪が浮いた！", "前が軽すぎる"); }
    else if (e[0] === "splash") { for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, q = 1 + Math.random() * 4; fx.puff(c.x, c.y + 0.3, c.z, Math.cos(a) * q, 4 + Math.random() * 7, Math.sin(a) * q, 0.34, 0.5, 0.7, i % 3 ? "#d8f0fa" : "#8fd0e8", 0.85, 9); } rv.ring(c.x, c.y + 0.25, c.z, 5, "#e6f7ff", 0.8); rv.ring(c.x, c.y + 0.25, c.z, 3, "#ffffff", 0.5); v.hit(9); if (mine) { shake = Math.max(shake, 0.6); jump.on = 0; I3.rumble(0.9, 300); say("ドボン！", 3); } }
    else if (e[0] === "water") { const q = Math.min(1.3, e[1] / 18), W = G.WATER_TINT[(tr.waterAt(c.loc.s, c.loc.lat, tr.now) || {}).look] || G.WATER_TINT.water; for (let i = 0; i < 8 + q * 16; i++) { const a = Math.random() * 6.28, s = 1 + Math.random() * 3.5 * q; fx.puff(c.x, c.y + 0.15, c.z, c.vx * 0.35 + Math.cos(a) * s, 1.4 + Math.random() * 4 * q, c.vz * 0.35 + Math.sin(a) * s, 0.2 + Math.random() * 0.2, 0.7, 0.4 + Math.random() * 0.25, W[i % 3 ? 0 : 1], 0.75); } if (mine) { if (e[1] > 6) dash[c === me ? side || 0 : 0] = 1; I3.rumble(0.15 + e[2] * 0.4, 110 + e[2] * 160); shake = Math.max(shake, 0.12 * q); } }
    else if (e[0] === "shift") { if (e[1]) { const f = [Math.sin(c.yaw), Math.cos(c.yaw)]; for (let i = 0; i < 7; i++) fx.puff(c.x - f[0] * 0.75, c.y + 0.32, c.z - f[1] * 0.75, c.vx * 0.5 - f[0] * (3 + Math.random() * 4), 0.6 + Math.random(), c.vz * 0.5 - f[1] * (3 + Math.random() * 4), 0.24, -0.6, 0.18, i % 2 ? "#ffd070" : "#ff7030", 0.95, 4); if (mine) I3.rumble(0.25, 70); } }
    else if (e[0] === "dturbo") { const col = e[1] > 1.3 ? "#e060ff" : e[1] > 0.85 ? "#ff8a20" : "#40a0ff", f = [Math.sin(c.yaw), Math.cos(c.yaw)]; rv.ring(c.x, c.y, c.z, 1.6 + e[1] * 1.6, col, 0.32); for (let i = 0; i < 10 + e[1] * 12; i++) fx.puff(c.x - f[0] * 0.7, c.y + 0.3, c.z - f[1] * 0.7, -f[0] * (3 + Math.random() * 7) + (Math.random() - 0.5) * 3, 0.6 + Math.random() * 1.6, -f[1] * (3 + Math.random() * 7) + (Math.random() - 0.5) * 3, 0.26, -0.5, 0.3, i % 3 ? col : "#fff4d0", 1, 5); if (mine) { shake = Math.max(shake, 0.1 + e[1] * 0.14); I3.rumble(0.2 + e[1] * 0.35, 140); } }
    else if (e === "rescue") { rv.ring(c.x, c.y, c.z, 3.4, "#40ff80", 0.6); rv.ring(c.x, c.y, c.z, 1.8, "#e0ffe8", 0.4); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; fx.puff(c.x + Math.cos(a) * 0.7, c.y + 0.2, c.z + Math.sin(a) * 0.7, c.vx * 0.8, 2 + Math.random() * 2.4, c.vz * 0.8, 0.18, -0.2, 0.5, i % 3 ? "#50ff90" : "#ffffff", 1, 4); } if (mine) I3.rumble(0.4, 180); }
    else if (e === "refloat") { rv.ring(c.x, c.y, c.z, 2, "#8fe3ff", 0.5); if (mine) say("岸にもどった", 0); }
    else if (e === "pad") { if (mine) I3.rumble(0.4, 160); for (let i = 0; i < 10; i++) fx.puff(c.x, c.y + 0.2, c.z, c.vx * 0.2 + (Math.random() - 0.5) * 6, 1 + Math.random() * 2, c.vz * 0.2 + (Math.random() - 0.5) * 6, 0.16, -0.2, 0.3, "#59d8ff", 1, 4); if (mine && !tr.goal) say("加速パネル！", 1); }
    else if (e[0] === "cell") { if (mine) I3.rumble(0.25, 120); for (let i = 0; i < 9; i++) fx.puff(c.x + (Math.random() - 0.5) * 0.8, c.y + 0.2, c.z + (Math.random() - 0.5) * 0.8, c.vx * 0.5, 2 + Math.random() * 2.5, c.vz * 0.5, 0.13, -0.2, 0.35, "#7dff8a", 1, 4); if (mine && e[1] >= 1) pops.push({ x: c.x, y: c.y + 0.6, z: c.z, s: "+" + Math.round(e[1]), c: "#8dff9a", t: 0.8 }); }
    else if (e[0] === "wall") { const L = c.loc, n = [-L.tz * e[2], L.tx * e[2]]; fx.sparks(c.x + n[0] * 0.5, c.y, c.z + n[1] * 0.5, Math.min(12, 3 + e[1])); v.b.vr += e[2] * e[1] * 0.25; if (mine) shake = Math.max(shake, Math.min(0.55, e[1] * 0.05)); }
    else if (e === "driftEnd" && mine && !c.spec.dturbo && c.driftLen > 9) say((c.driftLen > 28 ? "スーパードリフト！ " : "ドリフト！ ") + (Math.round(c.driftBat) > 0 ? "バッテリー +" + Math.round(c.driftBat) : "バッテリー満タン"), c.driftLen > 28 ? 2 : 0);
  }
  // 選手の一言：顔と言葉を、順位表の下に出す。撃破のときは必ず、せり合いの決着ではときどき
  let cutT = 0, cutAt = -9; function react(e) {
    if (job.demo || duo || RP && me.id !== RP.at || !G.DRIVERS) return; const a = race.cars[e[1]], b = race.cars[e[2]]; let c = null, m, k;
    if (e[0] === "ko" && b && a !== b) { if (b === me) [c, m, k] = [a, "sad", "out"]; else if (a === me) [c, m, k] = [b, "win", "ko"]; } else if (e[0] === "win" && race.t - cutAt > 5 && Math.random() < 0.6) { if (a === me) [c, m, k] = [b, "sad", "lose"]; else if (b === me) [c, m, k] = [a, "win", "hit"]; }
    if (!c || !c.drv) return; const D = G.DRIVERS[c.drv]; cutAt = race.t; cutT = 2.6; $("cut").innerHTML = `<img src="${icon("@" + c.drv + ":" + m)}" alt=""><p><b>${D.jp}</b>${D.say[k]}</p>`; $("cut").className = "on " + m;
  }
  function events() {
    for (const e of race.ev) {
      const c = race.cars[e[1]], v = views[e[1]], k = e[0]; if (!job.demo) G.raceSound.event(e, race, me, near);
      if (k === "ko" || k === "win") react(e); if (k === "car") carEvent(c, v, e[2]);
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
      else if (k === "lap") { if (c === me && !job.demo && !RP && !net && (!cfg.best[G.recId(tr.def)] || e[3] < cfg.best[G.recId(tr.def)])) { cfg.best[G.recId(tr.def)] = Math.round(e[3] * 1000) / 1000; if (!SHOT) save(); } if (c === me && e[2] < race.laps) { const b = c.best === e[3] && c.laps.length > 1; say(race.laps - e[2] === 1 && RACING[mode] ? "最終周！" : `ラップ ${fmt(e[3])}${b ? " ベスト！" : ""}`, b || race.laps - e[2] === 1 ? 2 : 1); } }
      else if (k === "drop") { rv.boom(c, v); feed(`${c.name} がぬけた`); }
      else if (k === "finish") { if (c === me) { say(mode === "job" ? "おつかれさま！" : mode === "time" ? "ゴール！" : mode === "last" ? e[2] ? `脱落… ${e[2] + 1}位` : "最後まで残った！" : `${e[2] + 1}位でゴール！`, e[2] < 3 ? 2 : 1); if (!duo && !RP && !net) endT = mode === "time" || mode === "ta" || mode === "job" ? 1.8 : 2.6; } }
    }
    if (duo) second(); if (tut && !job.demo) tut.ev = race.ev.slice(); race.ev.length = 0;
  }

  // 2人目の揺れと言葉。両方がゴールするか、先にゴールしてから20秒たったら終わり
  function second() {
    swap(1); for (const e of race.ev) { const k = e[0], c = race.cars[e[1]], o = race.cars[e[2]], mine = c === me || o === me; if (!mine) continue;
      if (k === "bump") shake = Math.max(shake, Math.min(0.7, e[3] * 0.07)); else if (k === "strike" || k === "win" || k === "parry") { shake = Math.max(shake, 0.5); if (k === "win") say(c === me ? "押し切った！" : "押し切られた…", c === me ? 2 : 3); } else if (k === "ko") { shake = 1; if (c === me) say("撃破された…", 3); else say("撃破！", 2); } else if (k === "crate" && c === me && e[2]) say(G.ITEMS3[e[2]].jp + " を手に入れた", 1); else if (k === "launch" && c === me) say("ロケットスタート！", 2); else if (k === "lap" && c === me && e[2] < race.laps) say("ラップ " + fmt(e[3]), 0); else if (k === "finish" && c === me) say(`${e[2] + 1}位でゴール！`, e[2] < 1 ? 2 : 1); else if (k === "car" && c === me && e[2][0] === "land") { const h = Math.min(1.7, e[2][1] / 8); shake = Math.max(shake, h * 0.45); kick = Math.max(kick, h * 0.75); } }
    swap(0); if (race.ev.some(e => e[0] === "finish" && (e[1] === me.id || e[1] === duo.id))) { if (me.fin && duo.fin) { if (!shown) endT = 2.6; } else if (!duoT) duoT = 20; }
  }
  // ===== 進行 =====
  let Q = null, lvName = "high", paused = true, acc = 0, time = 0, goT = 0, endT = 0, pinT = 0; const pops = [];
  function shape(inp) { if (job.demo) return inp;                                        // 操作の手助けと「行きたい方向へ倒す」の変換
    const A = cfg.ctrl === "dir" ? 0 : cfg.assist;
    if (cfg.ctrl === "dir" && inp.dx != null) { const m = Math.min(1, Math.hypot(inp.dx, inp.dy)); inp = Object.assign({}, inp, { steer: 0, thr: Math.max(inp.thr, m > 0.2 ? 1 : 0), brk: inp.brkOnly }); if (m > 0.2) { const c = camYaw, wx = Math.sin(c) * inp.dy - Math.cos(c) * inp.dx, wz = Math.cos(c) * inp.dy + Math.sin(c) * inp.dx; inp.steer = Math.max(-1, Math.min(1, (G.wrapPi(me.yaw - Math.atan2(wx, wz)) + (me.drift ? me.drift * me.B : 0)) * 2.4)); } }
    if (A && me.ground && !me.drift && me.speed > 3) { const vt = A === 2 ? G.autoDrive(me, tr, 0.88).vt : 99, as = G.laneAssist(me, tr, A); inp = Object.assign({}, inp, { tackSteer: inp.steer, steer: Math.max(-1, Math.min(1, inp.steer + as * (1 - Math.min(1, Math.abs(inp.steer) * 1.15)))) }); if (me.speed > vt + 1) inp.thr = Math.min(inp.thr, 0.15); }
    return inp;
  }
  const trail = (d) => { time += d; race.cars.forEach((c, i) => { if (c.dead <= 0) { views[i].fx.brk = c.ctl.brk > 0.3 && c.u > 2; fx.car(c, tr, views[i].fx, d); } }); };
  function sim(raw, raw2) {
    const inp = shape(raw), d = 2 * DT; let in2 = null; if (duo) { swap(1); in2 = shape(raw2 || { steer: 0, thr: 0, brk: 0 }); swap(0); } views.forEach((v, i) => v.save(race.cars[i]));
    if (tape) tape.add(inp, in2);
    if (net) net.frame(Object.assign({}, inp, { back: raw.back })); else G.tick2(race, me.id, inp, in2); trail(d); if (chore) { chore.step(d, me, race.ev); jobV.events(me); } events();
    if (duoT > 0 && !(me.fin && duo.fin) && (duoT -= d) <= 0) { endT = 0; results(); } if (tut && tut.step(d, race, me, tut.ev || [], tc.on ? "touch" : I3.device)) { cfg.tut = 1; save(); show("menu"); return; }
    if (pinT > 0) pinT -= d; if (endT > 0 && (endT -= d) <= 0) results();
  }
  // 砂煙の中でも車が見えるように、画面上の車の位置を煙の描画へ渡す
  const V3 = new T.Vector3(), V2 = new T.Vector2();
  function cuts(vp) { cam.updateMatrixWorld(); R.getDrawingBufferSize(V2); let ox = 0, oy = 0; if (vp) { const k = V2.y / innerHeight; if (!Q.post) { ox = vp[0] * k; oy = (innerHeight - vp[1] - vp[3]) * k; } V2.set(vp[2] * k, vp[3] * k); } const u = fx.U2.cut.value; for (let i = 0; i < 8; i++) { const v = views[i], c = race.cars[i]; if (!v || c.dead > 0) { u[i].set(-999, -999, 1, 1); continue; } const p = v.root.position, d = V3.set(p.x, p.y + 0.35, p.z).distanceTo(cam.position); V3.project(cam); u[i].set((V3.x + 1) / 2 * V2.x + ox, (V3.y + 1) / 2 * V2.y + oy, 0.95 * fx.U.px.value / d, c === me ? 0.1 : 0.34); } }
  const cue = (n, v) => { if (!job.demo) world.cues.push([n, v]); };
  function breath(dt) { for (const h of world.heads) if (Math.random() < dt * 0.35 && Math.abs(h.x - focus.x) < 26) { const a = h.dir; fx.cloud(h.x + (Math.random() - 0.5), h.y + 4.4, h.z, (Math.random() - 0.5), 0.5, (Math.random() - 0.5), 0.5, 1.1, 1.3, "#ffffff", 0.4); } }
  function ahead() { const p = view.root.position, f = 2.8 + me.speed * 0.1, l = Math.hypot(me.vx, me.vz) || 1; fx.U2.me.value.set(p.x, p.y, p.z); fx.U2.ah.value.set(p.x + me.vx / l * f, p.y, p.z + me.vz / l * f); }
  function draw(a, dt) {
    race.cars.forEach((c, i) => views[i].update(c, a, dt)); rv.update(dt, views); if (chore) jobV.update(dt, me);
    if (duo) { fx.update(dt); world.tick(time, focus); wsky.tick(dt, time, focus, race, me, cue); world.fade(view.root.position, dt, slot[1].view.root.position); const p = panes(); for (const i of [0, 1]) { swap(i); ahead(); camera(dt); cuts(p[i]); bst += ((me.boosting ? 1 : 0) - bst) * Math.min(1, 6 * dt); post.fin.uniforms.boost.value = bst; drops(dt, i, cam.aspect); paintTo(scene, cam, p[i]); } swap(0); R.setScissorTest(false); hud2(dt, p); if (!paused && dt > 0) G.raceSound.frame(dt, race, me, world); return; }
    ahead(); fx.update(dt); camera(dt); cuts(); world.tick(time, focus); wsky.tick(dt, time, focus, race, me, cue); world.fade(view.root.position, dt); if (V.breath && dt > 0) breath(dt);
    post.fin.uniforms.boost.value += ((me.boosting ? 1 : 0) - post.fin.uniforms.boost.value) * Math.min(1, 6 * dt);
    drops(dt, 0, cam.aspect); paintTo(scene, cam); if (!job.demo) { hud(dt); if (!paused && dt > 0) G.raceSound.frame(dt, race, me, world); }
  }
  // レンズの水滴：雨のとき、どのカメラにも付く。車と進む先のまわりは空ける。2人対戦では画面ごとに別
  const dash = [0, 0], drip = [null, null], LP = new T.Vector3(); let lensNow = null;
  function drops(dt, i, a) {
    const k = RP ? RP.kind : cfg.cam, on = Q.post && cfg.lens && !job.demo && (V.rain || V.blizzard || k === "seat" && (dash[i] || drip[i] && drip[i].drops.length)); lensNow = null; const hitW = dash[i]; dash[i] = 0; if (!on) { if (drip[i]) drip[i].clear(); return; }
    const m = drip[i] || (drip[i] = G.makeLens()), kind = V.blizzard ? "snow" : "rain", amt = 0.6 + 0.4 * Math.min(1, V.rain || 1), p = view.root.position, at = (x, y, z) => { LP.set(x, y, z).project(cam); return LP.z < 1 ? [(LP.x + 1) / 2 * a, (1 - LP.y) / 2] : [a / 2, 0.5]; };
    if (k === "seat") { m.update(dt, a, a / 2, 0.58, kind, V.rain || V.blizzard ? amt : 0, "seat", a / 2, 0.42, Math.min(1, me.speed / 20), hitW); }
    else { const c = at(p.x, p.y + 0.4, p.z); if (k === "stand" || k === "side") m.update(dt, a, c[0], c[1], kind, amt); else { const q = tr.at(me.loc.s + Math.max(4, me.speed * 0.75), me.loc.lat * 0.5), f = at(q.x, q.y + 0.3, q.z); m.update(dt, a, c[0], c[1], kind, amt, "chase", f[0], f[1]); } }
    lensNow = m;
  }
  const DIR = new T.Vector3();
  function paintTo(scene, cam, vp) {
    if (R.getPixelRatio() !== ratio()) { R.setPixelRatio(ratio()); size(); } lean();
    const road = cam === camA || cam === camB; if (!road) post.fin.uniforms.boost.value = 0;      // ガレージには、ブーストの色ずれと水滴を持ちこまない
    { const u = post.fin.uniforms, on = lensNow && road; u.wet.value = on ? 1 : 0; if (on) { u.lens.value = lensNow.tex; u.asp.value = cam.aspect; } }
    // ピント：レースは自分の車から先読みの地点まで、町は少年のいる所。そこから離れた物ほどぼける。見える広さに合わせるので、どのカメラでも同じ見え方になる。操縦台は遠くから大きく写すので、前後の相手が見えるよう広めに合わせる。ガレージと運転席はぼかさない
    { const o = post.dof, town = screen === "town"; o.on = road ? !(RP && RP.kind === "seat") : town; if (o.on) {
      cam.updateMatrixWorld(); cam.getWorldDirection(DIR); const z = (p) => DIR.x * (p.x - cam.position.x) + DIR.y * ((p.y || 0) - cam.position.y) + DIR.z * (p.z - cam.position.z), a = z(road ? view.root.position : townGet().focal()), far = road && !job.demo && (RP ? RP.kind === "side" : cfg.cam === "stand" && !tr.goal), b = road && !far ? z(focus) : a, H = 2 * Math.max(1, a) * Math.tan(cam.fov * Math.PI / 360), k = town ? townGet().wide ? [0.28, 0.75, 0.005] : [0.15, 0.7, 0.0075] : far ? [0.42, 0.6, 0.009] : job.demo ? [0.06, 0.3, 0.013] : [0.09, 0.26, 0.012];
      o.near = Math.min(a, b) - H * k[0]; o.far = Math.max(a, b) + H * k[0]; o.full = H * k[1]; o.r = k[2]; } }
    post.fin.uniforms.vivid.value = road || screen === "town" ? 1.11 : 1.02;
    if (vp) { const y = innerHeight - vp[1] - vp[3]; R.setRenderTarget(null); R.setScissorTest(true); R.setViewport(vp[0], y, vp[2], vp[3]); R.setScissor(vp[0], y, vp[2], vp[3]); }
    if (Q.post) { R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; post.render(scene, cam); } else { R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace; R.setRenderTarget(null); R.render(scene, cam); }
  }

  // ===== リプレイ =====
  const RCAM = [["auto", "おまかせ"], ["seat", "運転席"], ["stand", "操縦台"], ["fixed", "追いかけ"], ["course", "コース"]], RSPD = [[0.25, "¼"], [0.5, "½"], [1, "1倍"], [2, "2倍"]];
  const rt = (n) => fmt(Math.max(0.001, n / 60 - 3.4));
  function watch() {
    if (!tape || !tape.n) return; const t0 = performance.now(), end = tape.scan(tr); RP = { at: end.at, who: end.at, n: 0, end: tape.n, on: true, speed: 1, cam: "auto", kind: "", spot: null, dir: G.makeDirector(tape), split: !!duo, bare: false, wait: 0 };
    RP.shot = shot; if (duo) { swap(0); duo = null; G.raceSound.p2 = null; document.body.classList.remove("split"); size(); } G.input3.setRumble(0); document.body.classList.add("replaying"); $("rp_bar").max = RP.end; $("rp_m").innerHTML = tape.marks.filter(m => m.k === "ko" || m.k === "jump" && m.m > 9).map(m => `<i class="${m.k}" style="left:${m.n / RP.end * 100}%"></i>`).join(""); seek(0); show("replay"); rpUI(); RP.ms = performance.now() - t0;
  }
  // 見終わる：結果の画面へもどす。記録や賞金には触らない
  function unwatch() {
    if (!RP) return; bare(false); if (RP.n < RP.end) seek(RP.end); RP.who = RP.at; target(); RP = null; listT = 9; cam.up.set(0, 1, 0); focusOK = false; shown = true; rv.veil = -1; document.body.classList.remove("replaying"); G.input3.setRumble(cfg.rumble); if (S1.kit) S1.kit.rate = 1; $("msg").className = "hud"; draw(1, 0); show("res"); const b = $("rp_go"); if (!b.hidden) b.focus({ preventScroll: true });
  }
  const S1 = G.sound, target = () => { me = race.cars[RP.who]; view = views[me.id]; focusOK = false; jump.on = 0; listT = 0; };
  // n コマ目へ飛ぶ。先へ少しなら進めるだけ、もどるときは頭から計算し直す
  function seek(n) {
    n = Math.max(0, Math.min(RP.end, Math.round(n))); if (n < RP.n || !RP.race || n - RP.n > 600) race = tape.run(tr, n).race; else for (let i = RP.n; i < n; i++) { tape.play(race, RP.at, i); race.ev.length = 0; }
    post.fin.uniforms.boost.value = 0; jump.x = race.cars[RP.at].prog; jump.on = 0; const fresh = RP.race !== race; RP.race = race; RP.n = n; acc = 0; race.cars.forEach((c, i) => { views[i].snap(c); views[i].save(c); }); if (fresh) rv.set(race); fx.reset(V); pops.length = 0; freeze = pinT = goT = msgT = 0; $("msg").className = "hud"; $("count").textContent = ""; $("feed").innerHTML = ""; $("cut").className = ""; cutT = 0; RP.dir.cut(); target();
  }
  // いまのカメラの種類。おまかせのときは、見せ場に合わせて切り替える
  function shot() {
    let k = RP.cam; if (k === "auto") { const p = view.root.position, O = RP.spot, q = RP.dir.pick(RP.n, me.id, O && RP.kind === "side" && Math.hypot(p.x - O[0], p.z - O[2]) > RP.gone + 16); if (q !== RP.last) { RP.last = q; RP.kind = ""; if (q.kind === "side") spot(); } k = q.kind; }
    if (me.dead > 0 && k === "seat") k = "near"; if (k !== RP.kind) { RP.kind = k; focusOK = false; cam.up.set(0, 1, 0); rv.veil = k === "seat" ? me.id : -1; } return k;
  }
  // 道ばたのカメラ：少し先のコースの外側に置き、通り過ぎるまで追う
  function spot() {
    const s = me.loc.s + Math.max(12, Math.min(34, me.speed * 1.5)), h = tr.lerpAt(tr.half, s) + tr.runoff + 3, i = tr.I(Math.round(s / tr.ds)), a = tr.curv[i] > 0 ? 1 : -1; let best = null; for (const sd of [a, -a]) { const p = tr.at(s, sd * h); let free = 99; for (let k = 0; k < tr.N; k += 2) free = Math.min(free, Math.hypot(tr.x[k] - p.x, tr.z[k] - p.z) - tr.half[k]); const v = Math.min(free, 3) + (sd === a ? 0.5 : 0); if (!best || v > best[0]) best = [v, p]; }
    const p = best[1]; RP.spot = [p.x, Math.max(world.landY(p.x, p.z), tr.height(s, 0)) + 5.6, p.z]; RP.gone = Math.hypot(me.x - p.x, me.z - p.z);
  }
  function rpStep(dt) {
    if (!RP) return; const d = 2 * DT; if (RP.on && RP.n < RP.end) {
      const q = dt * RP.speed; if (freeze > 0) freeze -= q; else acc += q; while (acc >= d && RP.n < RP.end) { acc -= d; views.forEach((v, i) => v.save(race.cars[i])); tape.play(race, RP.at, RP.n++); trail(d); events(); if (pinT > 0) pinT -= d; }
      if (S1.kit) S1.kit.rate = RP.speed ** 0.6; draw(Math.min(1, acc / d), q); if (RP.n >= RP.end) { RP.on = false; rpUI(); }
    } else { if (RP.quiet !== RP.n) { S1.engine(null); S1.amb(null); } RP.quiet = RP.n; draw(1, 0); }
    if (RP.on) RP.quiet = -1; if (!RP.drag) $("rp_bar").value = RP.n; $("rp_t").textContent = `${rt(RP.drag ? +$("rp_bar").value : RP.n)} / ${rt(RP.end)}`;
  }
  const name = (c) => c.id === RP.at && job.me.name === "あなた" ? "あなた" : c.name;
  function rpUI() {
    $("rp_play").textContent = RP.on ? "❚❚" : "▶"; $("rp_play").setAttribute("aria-label", RP.on ? "一時停止" : "再生"); $("rp_who").innerHTML = `<b>${name(me)}</b><small>${G.CAR_JP[me.model]}</small>`; $("rp_prev").hidden = $("rp_next").hidden = race.cars.length < 2;
    for (const [id, l, v] of [["rp_cam", RCAM, RP.cam], ["rp_spd", RSPD, RP.speed]]) $(id).innerHTML = l.map(([k, t]) => `<button data-v="${k}" class="${k === v ? "on" : ""}" aria-pressed="${k === v}">${t}</button>`).join("");
  }
  const rp = {
    play() { if (RP.n >= RP.end) { seek(0); RP.on = true; } else RP.on = !RP.on; }, jump(s) { seek(RP.n + s * 60); }, cam(k) { RP.cam = k; RP.kind = ""; RP.last = null; RP.dir.reset(); focusOK = false; }, speed(v) { RP.speed = v; },
    who(d) { RP.who = (RP.who + d + race.cars.length) % race.cars.length; target(); RP.kind = ""; RP.last = null; },
  };
  const bare = (on) => { RP.bare = on; document.body.classList.toggle("bare", on); }, act = (k, v) => { const f = document.activeElement, at = f && f.dataset && f.parentNode && f.parentNode.id, dv = f && f.dataset && f.dataset.v; rp[k](v); rpUI(); if (at && dv) { const b = $(at) && $(at).querySelector(`[data-v="${dv}"]`); if (b) b.focus({ preventScroll: true }); } };
  function rpKey(e) {
    const k = e.code, n = RCAM.map(q => q[0]); if (RP.bare && k !== "Escape") { if (k === "KeyH" || k === "Enter") return bare(false); }
    if (k === "ArrowLeft") act("jump", -5); else if (k === "ArrowRight") act("jump", 5); else if (k === "ArrowUp" || k === "KeyQ") act("who", -1); else if (k === "ArrowDown" || k === "KeyE") act("who", 1); else if (k === "KeyV" || k === "KeyC") act("cam", n[(n.indexOf(RP.cam) + 1) % n.length]); else if (k === "KeyH") bare(true); else if (/^Digit[1-4]$/.test(k)) act("speed", RSPD[+k[5] - 1][0]); else if (k === "Space" && !e.repeat) act("play");
  }
  addEventListener("keyup", (e) => { if (screen === "replay" && e.code === "Space") e.preventDefault(); });      // 空白キーで、選んでいるボタンまで押されないように
  $("rp_go").onclick = watch; $("rp_play").onclick = () => act("play"); $("rp_b").onclick = () => act("jump", -5); $("rp_f").onclick = () => act("jump", 5); $("rp_prev").onclick = () => act("who", -1); $("rp_next").onclick = () => act("who", 1); $("rp_hide").onclick = () => bare(true); $("rp_end").onclick = () => unwatch();
  $("rp_cam").onclick = $("rp_spd").onclick = (e) => { const b = e.target.closest("button"); if (b) act(e.currentTarget.id === "rp_cam" ? "cam" : "speed", e.currentTarget.id === "rp_cam" ? b.dataset.v : +b.dataset.v); };
  $("rp_bar").addEventListener("input", () => { RP.drag = true; }); $("rp_bar").addEventListener("change", () => { RP.drag = false; seek(+$("rp_bar").value); rpUI(); });
  addEventListener("pointerdown", () => { if (RP && RP.bare) bare(false); });

  // ===== 画質 =====
  const LV = { high: { pr: 2, sh: 2048, grass: 1, post: true, dens: 1, clut: 1 }, mid: { pr: 1.25, sh: 2048, grass: 0.55, post: true, dens: 0.7, clut: 0.7 }, low: { pr: 0.85, sh: 1024, grass: 0.22, post: false, dens: 0.38, clut: 0.35 } }; const grass = () => { if (world.blades) world.blades.count = world.blades.userData.full * Q.grass | 0; if (world.clut) world.clut.count = world.clut.userData.full * Q.clut | 0; };
  // 町は物が多く、もともと端がぼけるので、4Kなどの大きな画面では、描く点の数に上限をもうける（文字や札は別に描くので、くっきりしたまま）
  // 画質が「自動」なら、さらに、なめらかに動くところまで町だけ粗くする（fitTown）。決まった粗さは覚えておき、次に開いたときはそこから始める
  const TPX = { high: 2.6e6, mid: 1.4e6, low: 0.9e6 }, fit = () => cfg.quality === "auto" ? Math.max(0.5, Math.min(1, +cfg.fit || 1)) : 1;
  const ratio = () => { const r = Math.min(devicePixelRatio || 1, Q.pr); return screen === "town" ? Math.max(0.4, Math.min(r, Math.sqrt(TPX[lvName] / (innerWidth * innerHeight))) * fit()) : r; };
  let ft = { wait: 3, bad: 0, good: 0, up: 1, f0: 0, off: false };
  function fitTown(f) {
    if (ft.off) return; if (ft.wait > 0) { ft.wait--; return; }
    if (f >= 50) { ft.bad = 0; if (++ft.good > 20 && fit() < 1 && ft.up > 0 && f > 57) { ft.up--; ft.good = 0; setFit(fit() / 0.84); } return; }
    ft.good = 0; if (++ft.bad < 2) return; ft.bad = 0; if (!ft.f0) ft.f0 = f;
    if (fit() <= 0.5) { if (f < ft.f0 * 1.15) { ft.off = true; setFit(1); } else ft.off = true; return; }      // 粗くしても速くならないなら、原因は絵の細かさではない。元へもどす
    setFit(fit() * (f < 30 ? 0.7 : 0.84));
  }
  function setFit(v) { cfg.fit = Math.max(0.5, Math.min(1, Math.round(v * 100) / 100)); if (cfg.fit > 0.97) cfg.fit = 1; ft.wait = 1; save(); }
  // 町は、粗くなるほど、ふちの処理とぼけの点も減らす
  const lean = () => { const t = screen === "town", k = lvName !== "high" || t && fit() < 0.8; post.taps(k ? 20 : 32); post.msaa(t && k ? 2 : 4); };
  function setQuality(n) { lvName = n; Q = LV[n]; fx.dens = Q.dens; R.setPixelRatio(ratio()); lean(); grass(); if (sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.set(Q.sh, Q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } size(); }
  const ov = $("ov"), oc = ov.getContext("2d"); let OW = 1, OH = 1;
  function size() { const w = innerWidth, h = innerHeight, k = Math.min(2, devicePixelRatio || 1); R.setSize(w, h, false); const b = new T.Vector2(); R.getDrawingBufferSize(b); const vp = duo ? panes()[0] : [0, 0, w, h], kx = vp[2] / w, ky = vp[3] / h; R.setScissorTest(false); R.setViewport(0, 0, w, h); post.size(Math.round(b.x * kx), Math.round(b.y * ky)); for (const c of [camA, camB]) { c.aspect = vp[2] / vp[3]; c.fov = c.userData.fov = w < h ? duo ? 38 : 52 : duo ? 46 : 35; c.updateProjectionMatrix(); } vpH = b.y * ky; fx.U.px.value = vpH / 2 / Math.tan(cam.fov * Math.PI / 360); ov.width = w * k; ov.height = h * k; oc.setTransform(k, 0, 0, k, 0, 0); OW = w; OH = h; }
  addEventListener("resize", () => { size(); if (paused && race && screen !== "hub") draw(1, 0); });

  // ===== 表示 =====
  const map = $("map"), mc = map.getContext("2d"), mbg = document.createElement("canvas"); mbg.width = 352; mbg.height = 272; let mp = () => [0, 0];
  // コースの形を枠の中に描く（小さな地図と、コース選択の図）
  // 直線レースの絵：横長の道に、パネルの場所を打つ（青＝加速 緑＝充電）。横の位置が見えるよう、幅は大きめに描く
  function lineMap(c, t, W, H, pad, face) {
    const x0 = t.x[0], L = t.goal + 14, k = (W - pad * 2) / L, h = Math.min(H * 0.42, 46), kz = h / t.def.width, f = (x, z) => [pad + (x - x0) * k, H / 2 + z * kz], box = (s, l0, l1, w, col) => { c.fillStyle = col; c.fillRect(pad + s * k, H / 2 + l0 * h / 2, w, (l1 - l0) * h / 2); };
    c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(pad - 2, H / 2 - h / 2 - 2, W - pad * 2 + 4, h + 4); c.fillStyle = face; c.fillRect(pad, H / 2 - h / 2, W - pad * 2, h); for (const q of t.surfs) box(q.s0, q.l0 == null ? -1 : q.l0, q.l0 == null ? 1 : q.l1, q.len * k, q.to === "puddle" ? "#7fb2cc" : "#b9ac94"); for (const q of t.shapes) box(q.s0, q.l0 == null ? -1 : q.l0, q.l0 == null ? 1 : q.l1, q.type === "bumps" ? 2 : 3, "#e0a020"); for (const q of t.pads) box(q.s0, q.l0 + 0.03, q.l1 - 0.03, 4, q.cell ? "#1f9a48" : "#1f7fe0");
    c.fillStyle = "#d2302c"; c.fillRect(pad + G.DRAG.line * k - 1, H / 2 - h / 2, 2, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? "#14161b" : "#fff"; c.fillRect(pad + t.goal * k + j * 2.4, H / 2 - h / 2 + i * h / 8, 2.4, h / 8); } return f;
  }
  function shape2(c, t, W, H, pad, wide, face) {
    if (t.goal) return lineMap(c, t, W, H, pad, face);
    const a = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < t.N; i++) { a[0] = Math.min(a[0], t.x[i]); a[1] = Math.max(a[1], t.x[i]); a[2] = Math.min(a[2], t.z[i]); a[3] = Math.max(a[3], t.z[i]); } const k = Math.min((W - pad * 2) / (a[1] - a[0]), (H - pad * 2) / (a[3] - a[2])), f = (x, z) => [W / 2 + (x - (a[0] + a[1]) / 2) * k, H / 2 + (z - (a[2] + a[3]) / 2) * k];
    c.lineJoin = "round"; c.lineCap = "round"; const line = (i0, i1, w, col) => { c.beginPath(); for (let i = i0; i <= i1; i += 2) c.lineTo(...f(t.x[i % t.N], t.z[i % t.N])); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
    line(0, t.N + 2, wide + 3.5, "rgba(0,0,0,.45)"); line(0, t.N + 2, wide, face); for (let i = 0; i < t.N; i++) if (t.over[i] && !t.over[t.I(i - 1)]) { let j = i; while (t.over[j % t.N]) j++; line(i, j, wide + 3, "#14161b"); line(i, j, wide, face); }
    const p = f(t.x[0], t.z[0]); c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(t.tz[0], t.tx[0])); c.fillStyle = "#d2302c"; c.fillRect(-1.5, -wide * 0.9, 3, wide * 1.8); c.restore(); return f;
  }
  function drawMap() { const c = mbg.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 352, 272); c.scale(2, 2); mp = shape2(c, tr, 176, 136, 10, 5.5, "#f3efe2"); }
  const P3 = new T.Vector3(), scr = (x, y, z) => { P3.set(x, y, z).project(cam); const q = VP || [0, 0, OW, OH]; return P3.z < 1 ? [q[0] + (P3.x + 1) / 2 * q[2], q[1] + (1 - P3.y) / 2 * q[3]] : null; }; let VP = null;
  // ボディの残り（自分も相手も同じバー）
  const bar = (c, q) => { oc.fillStyle = "#14161bcc"; oc.fillRect(q[0] - 19, q[1] - 9, 38, 7); oc.fillStyle = c.hp < 32 ? "#ff4a3a" : "#62d26f"; oc.fillRect(q[0] - 17.5, q[1] - 7.5, 35 * Math.max(0, c.hp) / 100, 4); };
  // 車の上の印・せり合いの針・ダメージの数字
  function marks(dt) {
    if (!duo) oc.clearRect(0, 0, OW, OH); for (const c of race.cars) { if (c.dead > 0) continue; const p = views[c.id].root.position, q = scr(p.x, p.y + 1.15, p.z); if (!q || q[0] < -30 || q[0] > OW + 30 || q[1] < -20 || q[1] > OH + 20) continue; if (c === me) { if (RP && RP.kind === "seat") continue; bar(c, q); q[1] -= 9; oc.fillStyle = "#ffd64a"; oc.strokeStyle = "#14161b"; oc.lineWidth = 3; oc.beginPath(); oc.moveTo(q[0] - 8, q[1] - 15); oc.lineTo(q[0] + 8, q[1] - 15); oc.lineTo(q[0], q[1] - 3); oc.closePath(); oc.stroke(); oc.fill(); } else { bar(c, q); if (c.drv || net && c.human) { oc.font = `700 11px 'Gekitotu Dot',sans-serif`; oc.textAlign = "center"; oc.lineWidth = 3; oc.lineJoin = "round"; oc.strokeStyle = "#14161bcc"; oc.strokeText(c.name, q[0], q[1] - 13); oc.fillStyle = c.ai && c.ai.foe === me.id && race.t < c.ai.foeT ? "#ff8a78" : c.team >= 0 ? TM(c).line : "#fbf8ef"; oc.fillText(c.name, q[0], q[1] - 13); } } }
    oc.textAlign = "center"; oc.lineJoin = "round";
    for (const k of race.clashes) { const mine = k.a === me || k.b === me, A = views[k.a.id].root.position, Bp = views[k.b.id].root.position, q = scr((A.x + Bp.x) / 2, Math.max(A.y, Bp.y) + 1.75, (A.z + Bp.z) / 2); if (!q || k.t < 0.12) continue; const left = scr(A.x, A.y, A.z)[0] <= scr(Bp.x, Bp.y, Bp.z)[0] ? k.a : k.b, p = left === k.a ? k.p : -k.p, w = mine ? 104 : 46, h = mine ? 11 : 5, x = q[0] - w / 2, y = q[1] - (mine ? 25 : 6), m = x + w * (0.5 + p * 0.46), col = (c) => c === me ? "#ffd64a" : views[c.id].main; oc.fillStyle = "#14161b"; oc.fillRect(x - 2.5, y - 2.5, w + 5, h + 5); oc.fillStyle = col(left); oc.fillRect(x, y, m - x, h); oc.fillStyle = col(left === k.a ? k.b : k.a); oc.fillRect(m, y, x + w - m, h); oc.fillStyle = "#fff"; oc.fillRect(m - 1.5, y - 3, 3, h + 6); if (mine) { const adv = k.a === me ? k.p : -k.p, go = adv > 0.12 && me.battery > 16 && me.tackCd <= 0; oc.font = `900 15px 'Gekitotu Dot',sans-serif`; oc.lineWidth = 4; oc.strokeStyle = "#14161b"; const t = go ? "今だ！タックル" : "せり合い"; oc.strokeText(t, q[0], y - 9); oc.fillStyle = go ? "#ffd64a" : "#fff"; oc.fillText(t, q[0], y - 9); } }
    if (jump.on && !(RP && RP.kind === "seat") && me.air > 0.3 && !me.ground) { const p = view.root.position, q = scr(p.x, p.y + 1.7, p.z); if (q) { oc.font = `900 19px 'Gekitotu Dot',sans-serif`; oc.lineWidth = 4; oc.strokeStyle = "#14161b"; oc.fillStyle = "#fff"; const t = `${me.air.toFixed(1)}秒  ${Math.max(0, me.prog - jump.x).toFixed(0)}m`; oc.strokeText(t, q[0], q[1] - 21); oc.fillText(t, q[0], q[1] - 21); } }
    for (const o of pops) { o.t -= dt; const q = scr(o.x, o.y + (0.8 - o.t) * 1.6, o.z); if (!q) continue; oc.globalAlpha = Math.min(1, o.t * 3); oc.font = `900 ${17 + Math.min(16, o.s * 0.5)}px 'Gekitotu Dot',sans-serif`; oc.lineWidth = 4; oc.strokeStyle = "#14161b"; oc.strokeText(o.s, q[0], q[1]); oc.fillStyle = o.c; oc.fillText(o.s, q[0], q[1]); } oc.globalAlpha = 1; for (let i = pops.length; i--;) if (pops[i].t <= 0) pops.splice(i, 1);
  }
  let listT = 0, key = "";
  const togo = () => Math.max(0, Math.min(tr.def.drag, Math.ceil(tr.goal - me.prog))) + "m", left = () => tr.goal ? "あと " + togo() : `周 ${Math.min(race.laps, Math.max(1, me.laps.length + 1))}/${race.laps}`;
  function hud(dt) {
    $("spd").textContent = Math.round(me.dead > 0 ? 0 : me.speed * 3.4); $("bat").style.width = me.battery + "%"; $("batbox").className = me.boosting ? "use" : me.drift || me.high || me.draft > 0.3 ? "charge" : ""; $("hp").style.width = Math.max(0, me.hp) + "%"; $("hp").className = me.hp < 32 ? "low" : "";
    $("lapt").textContent = fmt(Math.max(0, me.fin || race.t)); $("lapk").textContent = tr.goal ? "あと " : mode === "last" ? "残り " : "周 "; $("lapn").textContent = tr.goal ? togo() : mode === "last" ? race.cars.filter(c => !c.fin || !c.place).length + "台" : mode === "solo" ? me.laps.length + 1 : `${Math.min(race.laps, Math.max(1, me.laps.length + 1))}/${race.laps}`; if (mode === "last") $("lapt").textContent = me.fin ? fmt(me.fin) : "次まで " + Math.max(0, Math.ceil(race.cutAt - Math.max(0, race.t))) + "秒"; else if (mode === "time" && me.best) $("lapt").textContent += "　最速 " + fmt(me.best); $("rank").textContent = me.rank + 1; $("rk").style.visibility = RACING[mode] ? "" : "hidden"; $("lapt").className = mode === "last" && !me.fin && race.cutAt - race.t < 5 ? "hot" : "";
    const it = me.item && G.ITEMS3[me.item], ks = it ? me.item : ""; if (ks !== key) { key = ks; $("item").className = it ? "on" : ""; $("item").style.setProperty("--c", it ? it.c : ""); $("itn").textContent = it ? it.jp : "アイテムなし"; $("itd").textContent = it ? it.d : ""; }
    if ((listT -= dt) <= 0) { listT = 0.25; if (shown && !RP) table(); $("list").innerHTML = RACING[mode] ? race.order.map((c, i) => `<li class="${c === me ? "me" : ""}${c.dead > 0 ? " out" : ""}">${i + 1}${c.drv || c === me ? `<img src="${icon(c.drv ? "@" + c.drv : "@boy")}" alt="">` : ""}<span><b${c.team >= 0 ? ` style="color:${TM(c).line}"` : ""}>${c.name}</b><small><i style="background:${views[c.id].main}"></i>${G.CAR_JP[c.model]}</small></span><em>${c.kos ? "撃破" + c.kos : ""}</em></li>`).join("") : ""; }
    if (race.t < 0) $("count").textContent = race.t > -3 ? Math.ceil(-race.t) : ""; else if (goT > 0 && (goT -= dt) <= 0) $("count").textContent = "";
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, 352, 272); mc.drawImage(mbg, 0, 0); mc.scale(2, 2); const dot = (c, k, r) => { const p = mp(c.x, c.z); mc.fillStyle = "#14161b"; mc.beginPath(); mc.arc(p[0], p[1], r + 1.5, 0, 7); mc.fill(); mc.fillStyle = k; mc.beginPath(); mc.arc(p[0], p[1], r, 0, 7); mc.fill(); }; for (const c of race.cars) if (c !== me && c.dead <= 0) dot(c, views[c.id].main, 2.6); if (chore) jobV.map(q => dot(q, "#fff", 2)); dot(me, "#ffd64a", 4);
    // 車の上の印：自分は▼とボディの残り、相手はボディの残り
    marks(dt);
    if (msgT > 0 && (msgT -= dt) <= 0) $("msg").className = "hud"; if (cutT > 0 && (cutT -= dt) <= 0) $("cut").className = "";
  }
  // 2人対戦の表示：画面の半分ずつに、順位・周・ボディ・バッテリー・アイテム・言葉を描く
  function hud2(dt, p) {
    oc.clearRect(0, 0, OW, OH); if (race.t < 0) $("count").textContent = race.t > -3 ? Math.ceil(-race.t) : ""; else if (goT > 0 && (goT -= dt) <= 0) $("count").textContent = ""; const pt = pops.map(o => o.t);
    for (const i of [0, 1]) {
      swap(i); VP = p[i]; const [x, y, w, h] = VP, C = i ? "#6fd0ff" : "#ffd64a", tx = (t, X, Y, f, c, al) => { oc.font = f; oc.textAlign = al || "left"; oc.lineWidth = 5; oc.lineJoin = "round"; oc.strokeStyle = "#14161b"; oc.strokeText(t, X, Y); oc.fillStyle = c || "#fbf8ef"; oc.fillText(t, X, Y); };
      oc.save(); oc.beginPath(); oc.rect(x, y, w, h); oc.clip(); if (i) pops.forEach((o, k) => { o.t = pt[k]; }); marks(dt);
      const S = Math.min(1, w / 520), L = x + 18, B = y + h - 18; tx(i ? "2P" : "1P", L, y + 30, "800 18px sans-serif", C); tx(String(me.rank + 1), L, y + 30 + 58 * S, `italic 900 ${60 * S}px sans-serif`); tx("位", L + 40 * S + 4, y + 30 + 58 * S, `800 ${20 * S}px sans-serif`); tx(`${left()}　${fmt(Math.max(0, me.fin || race.t))}`, L, y + 54 + 58 * S, "700 15px sans-serif");
      const bw = Math.min(260, w * 0.46), bx = x + w / 2 - bw / 2, bar = (Y, v, c) => { oc.fillStyle = "#14161bd0"; oc.fillRect(bx - 3, Y - 3, bw + 6, 17); oc.fillStyle = c; oc.fillRect(bx, Y, bw * Math.max(0, Math.min(1, v)), 11); }; bar(B - 34, me.hp / 100, me.hp < 32 ? "#ff4a3a" : "#62d26f"); bar(B - 12, me.battery / 100, me.boosting ? "#4fd3ff" : "#ffc93a"); const it = me.item && G.ITEMS3[me.item]; if (it) tx(it.jp, x + w / 2, B - 46, "800 16px sans-serif", it.c, "center"); tx(`${Math.round(me.dead > 0 ? 0 : me.speed * 3.4)}`, x + w - (i || p[1][0] ? 18 : 156), i || p[1][0] ? B : B - 46, `italic 900 ${34 * S + 6}px sans-serif`, "#fbf8ef", "right");
      const q = toast[i]; if (q && (q.l -= dt) > 0) { oc.globalAlpha = Math.min(1, q.l * 4); tx(q.t, x + w / 2, y + h * 0.27, `800 ${Math.round(28 * S)}px sans-serif`, q.k === 2 ? "#ffd64a" : q.k === 3 ? "#ff8a78" : "#fbf8ef", "center"); oc.globalAlpha = 1; } if (duoT > 0 && !me.fin && race.t > 0) tx(`あと ${Math.ceil(duoT)}`, x + w / 2, y + 34, "800 20px sans-serif", "#ff8a78", "center"); oc.restore();
    }
    swap(0); VP = null; oc.fillStyle = "#14161b"; const col = p[1][0] > 0; if (col) oc.fillRect(p[1][0] - 2, 0, 4, OH); else oc.fillRect(0, p[1][1] - 2, OW, 4);
    // まん中の小さな地図
    const mw = 132, mh = 102, mx = col ? OW / 2 - mw / 2 : OW - mw - 8, my = col ? OH - mh - 74 : OH / 2 - mh / 2; oc.drawImage(mbg, mx, my, mw, mh); for (const c of race.cars) { if (c.dead > 0) continue; const h = c === me || c === duo, q = mp(c.x, c.z); oc.fillStyle = "#14161b"; oc.beginPath(); oc.arc(mx + q[0] * 0.75, my + q[1] * 0.75, h ? 5 : 3.4, 0, 7); oc.fill(); oc.fillStyle = c === me ? "#ffd64a" : c === duo ? "#6fd0ff" : views[c.id].main; oc.beginPath(); oc.arc(mx + q[0] * 0.75, my + q[1] * 0.75, h ? 3.6 : 2.2, 0, 7); oc.fill(); }
  }
  function results() {
    if (net) { const N = net; net = null; shown = true; N.settle(); netTail = N; netT = 0; const he = race.cars.find(c => c.human && c !== me), w = race.order.indexOf(me) < race.order.indexOf(he); $("rh").textContent = w ? "あなたの勝ち！" : `${he.name} の勝ち`; $("rs").textContent = [me, he].map(c => `${c.name}：${race.order.indexOf(c) + 1}位・撃破 ${c.kos}回・${tr.goal ? `最高速 ${kmh(c.top)}` : `ベストラップ ${c.best ? fmt(c.best) : "なし"}`}`).join("　／　"); $("rew").innerHTML = ""; $("rt").hidden = false; table(); $("again2").hidden = $("nextc").hidden = true; $("tomenu").textContent = "部屋へもどる"; $("netm").hidden = true; G.netRoom.ended(w, N.alone); show("res"); $("tomenu").focus(); return; }
    if (mode === "tut") return; if (duo && !shown) { shown = true; const a = race.order.indexOf(me) < race.order.indexOf(duo), A = race.results(), q = (c) => A.find(x => x.rank === race.order.indexOf(c)); $("rh").textContent = (a ? "1P" : "2P") + " の勝ち！"; $("rs").textContent = [me, duo].map((c, i) => `${i + 1}P：${race.order.indexOf(c) + 1}位・撃破 ${c.kos}回・${tr.goal ? `最高速 ${kmh(c.top)}` : `ベストラップ ${fmt(c.best)}`}`).join("　／　"); $("rew").innerHTML = ""; $("rt").hidden = false; table(); $("nextc").hidden = false; $("tomenu").textContent = "選びなおす"; show("res"); return; }
    if (mode === "ta" && !shown) {
      shown = true; const t = me.fin, old = taRec(tr.def), best = t && (!old || t < old.t); let kept = true; if (best) { cfg.ta[G.recId(tr.def)] = { t: Math.round(t * 1000) / 1000, car: cfg.car }; kept = save(); }
      $("rh").textContent = !old ? "はじめての記録" : best ? "新記録！" : "ゴール！"; $("rs").textContent = fmt(t) + (old ? `（これまでの記録 ${fmt(old.t)} より ${Math.abs(t - old.t).toFixed(2)}秒 ${best ? "速い" : "おそい"}）` : "") + (kept ? "" : "　この環境では、記録を保存できませんでした"); $("rew").innerHTML = ""; $("rt").hidden = false; $("rt").innerHTML = "<tr><th>周</th><th>タイム</th></tr>" + me.laps.map((v, i) => `<tr class="${v === me.best ? "me" : ""}"><td>${i + 1}周目</td><td>${fmt(v)}</td></tr>`).join(""); $("nextc").hidden = false; $("tomenu").textContent = "選びなおす"; show("res"); return;
    }
    if (mode === "job") { if (shown) return; shown = true; G.townUI.worked(job, chore, me.fin); $("again2").hidden = $("nextc").hidden = $("rt").hidden = true; $("tomenu").textContent = "町へもどる"; show("res"); $("tomenu").focus(); return; }
    if (shown || mode === "solo" || job.demo) return; shown = true; if (job.town && job.town.ev && me.fin) for (let k = 0; k < 6000 && !race.over; k++) { G.tick2(race, me.id, { steer: 0, thr: 0, brk: 0 }, null); race.ev.length = 0; }      /* イベントは全員の順位で決まるので、残りを先に走らせる */ const q = race.results(), i = q.findIndex(x => x.human), my = q[i], tw = !!job.town, cr = tw || job.l != null;
    $("rh").textContent = i === 0 ? "優勝！" : `${i + 1}位`; $("rs").textContent = `撃破 ${my.kos}回・撃破された ${my.outs}回・${tr.goal ? `最高速 ${kmh(my.top)}` : `ベストラップ ${fmt(my.best)}`}`; $("rew").innerHTML = "";
    if (tw) G.townUI.reward(job, my, q); else if (cr) G.hub.reward(job, my); $("again2").hidden = tw; $("rt").hidden = mode === "time"; table(); $("nextc").hidden = cr; $("tomenu").textContent = tw ? G.town.data.nat.in ? "会場へもどる" : "町へもどる" : cr ? "ガレージへ" : "選びなおす"; show("res"); $(tw || cr && my.rank < 3 ? "tomenu" : "again2").focus();
  }
  const kmh = (v) => Math.round(v * 3.4) + " km/h";
  function table() {
    const q = race.results(); $("rt").innerHTML = `<tr><th>順位</th><th>選手とマシン</th><th>${mode === "last" ? "残った時間" : "タイム"}</th><th>${tr.goal ? "最高速" : "ベスト"}</th><th>撃破</th></tr>` + q.map(x => `<tr class="${x.human ? "me" : ""}"><td>${x.rank + 1}</td><td>${x.human ? (duo || job.net ? x.name : "あなた") : (x.drv ? `<img src="${icon("@" + x.drv + (x.rank === 0 ? ":win" : ""))}" alt="">` : "") + x.name}<small>${x.team >= 0 ? `<b style="color:${TM(x).on}">${TM(x).jp} ${G.TEAM_POINT[x.rank]}点</b>　` : ""}${G.CAR_JP[x.model]}</small></td><td>${x.time ? fmt(x.time) : "走行中"}</td><td>${tr.goal ? kmh(x.top) : fmt(x.best)}</td><td>${x.kos}</td></tr>`).join("");
  }

  // ===== 設定 =====
  const OPT = { rev: [[0, "順走"], [1, "逆走"]], wx: [["", "晴れ"], ["rain", "雨"], ["fog", "霧"]], tm: [["", "いつもの"], ["day", "昼"], ["dusk", "夕方"], ["night", "夜"]], level: [[0, "やさしい"], [1, "ふつう"], [2, "つよい"]], cam: [["fixed", "向き固定で追う"], ["course", "コースに合わせて回る"], ["stand", "操縦台から見る（定点ズーム）"]], ctrl: [["rc", "ラジコン式（左右に切る）"], ["dir", "行きたい方向へ倒す"]], assist: [[0, "なし"], [1, "弱"], [2, "強"]], auto: [[0, "手動"], [1, "自動"]], quality: [["auto", "自動"], ["high", "高"], ["mid", "中"], ["low", "低"]], lens: [[1, "あり"], [0, "なし"]], dist: [[0.7, "近い"], [1, "標準"], [1.35, "遠い"]], rumble: [[1, "あり"], [0, "なし"]] };
  const again = () => { begin("race"); draw(1, 0); }, turnCar = (d) => { cfg.car = (cfg.car + d + 26) % 26; cfg.color = ""; save(); paint(); again(); }; $("carp").onclick = () => turnCar(-1); $("carn").onclick = () => turnCar(1);
  // 会場ごとに2コースずつまとめて並べる
  $("courses").innerHTML = [G.COURSES3D, G.STRAIGHTS].map((l, i) => `<div data-l="${i}">${[...new Set(l.map(c => c.venue))].map(v => `<section class="v-${v}"><h2>${G.VENUES[v].jp}</h2>${l.filter(c => c.venue === v).map(c => `<button data-id="${c.id}"><canvas width="216" height="128"></canvas><b>${c.name}</b></button>`).join("")}</section>`).join("")}</div>`).join("");
  // レースの種類：3周のコースと、直線レース。切りかえると、それぞれで最後に選んだコースにもどる
  const last2 = ["", ""]; $("o_kind").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const l = [G.COURSES3D, G.STRAIGHTS][+b.dataset.v]; if (LIST() === l) return; last2[1 - b.dataset.v] = cfg.course; cfg.course = last2[+b.dataset.v] || (l.find(c => c.venue === courseDef().venue) || l[0]).id; save(); paint(); again(); };
  const cbtn = [...$("courses").querySelectorAll("button")]; cbtn.forEach((b) => { const d = G.courseOf(b.dataset.id), c = b.firstChild.getContext("2d"); c.scale(2, 2); shape2(c, new G.Track3(d), 108, 64, 7, 4, "#fff"); });
  $("courses").onclick = (e) => { const b = e.target.closest("button"); if (b) { cfg.course = b.dataset.id; save(); paint(); again(); } };
  const COL = ["", "#c30f18", "#e87a1c", "#e8b81e", "#1c8a45", "#1f86bd", "#1f3d9a", "#7a3cae", "#e07aa8", "#f2f2ef", "#1a1b20"]; $("cols").innerHTML = COL.concat(G.GOLD, G.SILVER, G.CHROME).map(c => `<button data-c="${c}"${c === G.GOLD || c === G.SILVER || c === G.CHROME ? " hidden" : ""} aria-label="${c ? "色 " + c : "実車の色"}" style="background:${c || "linear-gradient(135deg,#d33,#eee 50%,#36c)"}"></button>`).join("");
  $("cols").onclick = (e) => { const b = e.target.closest("button"); if (b) { cfg.color = b.dataset.c; save(); paint(); again(); } };
  for (const k in OPT) { const e = $("o_" + k); e.innerHTML = OPT[k].map(([v, t]) => `<button data-v="${v}">${t}</button>`).join(""); e.onclick = (ev) => { const b = ev.target.closest("button"); if (!b) return; cfg[k] = b.dataset.v === "" || isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v; save(); paint(); if (k === "quality") { delete cfg.fit; ft = { wait: 3, bad: 0, good: 0, up: 1, f0: 0, off: false }; save(); } if (k === "quality") setQuality(cfg.quality === "auto" ? "high" : cfg.quality); if (/^(level|rev|wx|tm)$/.test(k)) again(); if (k === "rumble") { G.input3.setRumble(cfg.rumble); G.input3.rumble(1, 200); } focusOK = false; if (screen !== "hub") draw(1, 0); }; }
  function paint() { $("d1").textContent = G.CAR_JP[cfg.car]; $("d2").textContent = G.CAR_JP[cfg.car2]; $("dc").textContent = courseDef().name; for (const b of $("d_cpu").children) b.className = +b.dataset.v === cfg.cpu2 ? "on" : ""; { const n = [0, 1].map(i => I3.duoPad(i)); $("dpad").textContent = n[0] ? "パッド2つ：1Pと2Pで1つずつ使えます" : n[1] ? "パッド1つ：2Pが使えます（1Pはキーボード）" : "パッドをつなぐと、パッドでも遊べます"; } { const g = taRec(courseDef()); $("taT").textContent = g ? `タイムアタックの記録 ${fmt(g.t)}（${G.CAR_JP[g.car]}）` : ""; }
    $("car").textContent = G.CAR_JP[cfg.car]; $("csoul").innerHTML = `<i class="gd">○ ${G.CAR_SOUL[cfg.car].good}</i><i class="bd">× ${G.CAR_SOUL[cfg.car].bad}</i>`; for (const k in OPT) for (const b of $("o_" + k).children) b.className = String(cfg[k]) === b.dataset.v ? "on" : ""; const cd = courseDef(), bt = cfg.best[G.recId(cd)]; for (const b of cbtn) { const on = b.dataset.id === (cd.base || cd.id); b.className = on ? "on" : ""; b.setAttribute("aria-pressed", on); } for (const b of $("d_rev").children) b.className = +b.dataset.v === +cfg.rev ? "on" : ""; const dg = cd.drag ? 1 : 0; for (const b of $("o_kind").children) { b.className = +b.dataset.v === dg ? "on" : ""; b.setAttribute("aria-pressed", +b.dataset.v === dg); } for (const q of $("courses").children) q.hidden = +q.dataset.l !== dg; $("solo").hidden = $("o_rev").parentNode.hidden = $("d_rev").parentNode.hidden = !!dg; $("m_txt").textContent = dg ? "横一列でスタートする、1本勝負です。青い矢印のパネルで加速し、緑の＋のパネルで充電します。" : "レースは、CPU5台と3周です。"; $("ctip").textContent = `${cd.name}：${G.INDOOR[cd.venue] && cfg.wx ? "室内なので、天気は変わりません。" : ""}${cd.wx === "rain" ? "路面がすべり、水たまりで失速する。" : ""}${cd.tip}　自己ベスト ${bt ? fmt(bt) : "まだありません"}`; if (!G.career.data) G.career.load(); for (const [c, ok] of [[G.GOLD, G.career.gold()], [G.SILVER, G.career.silver()], [G.CHROME, G.career.chrome()]]) { $("cols").querySelector(`[data-c="${c}"]`).hidden = !ok; if (!ok && cfg.color === c) cfg.color = ""; } for (const b of $("cols").children) b.className = b.dataset.c === cfg.color ? "on" : ""; }
  // 音量：2本のゲームで共通（sound.js が覚える）
  //   オプションの一番上と、レース中のメニューの両方に出す。0〜10。棒を直接押してもよい
  const VOLS = [...document.querySelectorAll(".vols")]; for (const e of VOLS) {
    e.innerHTML = [["bgm", "音楽"], ["se", "効果音・走る音"]].map(([k, t]) => `<div class="row"><span>${t}</span><div class="vol" data-k="${k}" role="group" aria-label="${t}の音量"><button data-d="-1" aria-label="${t}を小さく">−</button><p>${Array.from({ length: 10 }, (_, n) => `<i data-n="${n + 1}"></i>`).join("")}</p><button data-d="1" aria-label="${t}を大きく">＋</button><b role="status"></b></div></div>`).join("") + `<div class="row"><span>全部の音</span><div class="seg"><button class="mt"></button></div></div>`;
    e.addEventListener("click", (ev) => { if (ev.target.closest(".mt")) return G.sound.mute(); const v = ev.target.closest(".vol"), b = ev.target.closest("[data-d],[data-n]"); if (!v || !b) return; const k = v.dataset.k; G.sound.volume(k, b.dataset.n ? +b.dataset.n : G.sound.set[k] + +b.dataset.d); volume(); if (b.dataset.n && k === "se") G.sound.se("ok"); });
  }
  function volume() { const q = G.sound.set; for (const e of VOLS) { for (const v of e.querySelectorAll(".vol")) { const n = q[v.dataset.k]; v.classList.toggle("off", !!q.mute); v.querySelectorAll("i").forEach((i, k) => { i.className = k < n ? "on" : ""; }); v.querySelector("b").textContent = q.mute ? "消音中" : n || "なし"; } const m = e.querySelector(".mt"); m.textContent = q.mute ? "音を出す" : "音を消す"; m.className = "mt" + (q.mute ? " on" : ""); m.setAttribute("aria-pressed", !!q.mute); } } volume(); G.sound.onmute = volume;
  // レースの効果音の味つけ
  { const e = $("o_rs"), pt = () => { for (const b of e.children) b.className = b.dataset.v === G.raceSound.style ? "on" : ""; }; e.innerHTML = [["rc", "本物のRC風"], ["arcade", "ド派手"], ["soft", "ひかえめ"]].map(([v, t]) => `<button data-v="${v}">${t}</button>`).join(""); e.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (!b) return; G.raceSound.setStyle(b.dataset.v); pt(); setTimeout(() => G.sound.se("strike", 0.9), 250); }); pt(); }
  // 設定の下の、いまの割り当ての一覧
  function keyList() { const K = G.keymap; $("s_keys").innerHTML = K.ACTS.filter(a => a.id !== "left" && a.id !== "right" && a.id !== "brake2").map(a => `<div><b>${K.label(a.id)}${a.id === "brake" && K.keys("brake2").some(Boolean) ? " / " + K.label("brake2") : ""}</b>${a.jp}<small>パッド ${K.label(a.id, "p")}</small></div>${a.id === "up" ? `<div><b>${K.keys("left").map((k, i) => [k, K.keys("right")[i]].filter(Boolean).map(v => K.name("k", v)).join(" ")).filter(Boolean).join(" / ")}</b>ハンドル<small>パッド スティック・十字キー</small></div>` : ""}`).join(""); }
  // ===== 画面の切り替え =====
  //   home=タイトル slots=ストーリーのデータ選び menu=フリーレース settings=オプション first=最初の1台を選ぶ hub=ガレージとフリー大会 pause=中断 res=結果 ""=走っている
  const SC = ["home", "slots", "menu", "duo", "net", "settings", "binds", "first", "hub", "town", "pause", "res", "line", "quickset", "book", "replay"]; let screen = "", back = "home";
  function show(n) {
    if (n === "settings" && screen !== "binds" && screen !== "book") back = screen; const was = screen; screen = n; volume(); paused = !!n && n !== "replay" && !net; $("p_h").textContent = net ? "メニュー（レースは続いています）" : "中断中"; $("p_re").hidden = !!net; for (const k of SC) $(k).hidden = k !== n; $("gear").hidden = !!n; $("p_msg").hidden = true; document.body.classList.toggle("inmenu", !!n && n !== "res" && n !== "pause" && n !== "replay"); G.input3.flush(); lastPad = null;
    if (n === "res") { $("rp_go").hidden = !tape || !tape.n; $("r_set").hidden = $("again2").hidden || !G.quickSet.can(job); }
    if (n === "home") { begin("demo"); } else if (n === "menu" || n === "duo") { paint(); if (was !== "settings") again(); } else if (n === "settings") { paint(); keyList(); $("h_book").hidden = $("h_modes").hidden = back !== "home"; /* 途中で開いたときは、よその画面へ行けないようにする */ } else if (n === "binds") G.binds.open(); else if (n === "slots") { if (!job || !job.demo) begin("demo"); document.body.classList.add("demo"); G.slotUI.open(); } else if (n === "net") { if (!job || !job.demo) begin("demo"); document.body.classList.add("demo"); G.netRoom.open(); if (screen !== "net") return; } else if (n === "hub") { document.body.classList.remove("demo"); G.hub.open(); if (screen !== "hub") return; } else if (n === "first") { document.body.classList.remove("demo"); G.firstUI.open(); } else if (n === "town") { document.body.classList.remove("demo"); G.townUI.open(); if (screen !== "town") return; }
    G.raceSound.screen(n === "replay" ? "" : n, tr.def.venue, n === "replay" ? tape : race); if (!n) $("gl").focus(); else { const f = $(n).querySelector("[data-first]:not([hidden])") || $(n).querySelector("button:not([hidden])"); if (f && n !== "hub" && n !== "town") f.focus({ preventScroll: true }); $(n).scrollTop = 0; }
  }
  // レース前の「出場選手」。顔は、画面を出したあとに1つずつ作る（走りだす前に、表情ちがいも用意しておく）
  const icon = (id) => G.play.icon(id); let lineN = 0;
  function lineup() {
    const n = ++lineN, c0 = me.team === 0, C = race.cars, L = C.filter(c => c.drv), two = L.length === 1, card = (c) => { const D = c.drv && G.DRIVERS[c.drv]; return `<li class="${c === me ? "me" : D.boss ? "boss" : ""}" style="--c:${views[c.id].main}"><img data-f="${D ? "@" + c.drv : "@boy"}" alt=""><div><b>${c.name}</b><small>${c.team >= 0 ? `<i class="tm" style="background:${TM(c).on}">${TM(c).jp}</i>` : ""}${D ? `${D.job}<br>` : job.town ? G.ME_JOB + "<br>" : ""}${G.CAR_JP[c.model]}</small><p>${D ? D.ex : "さあ、行こう！"}</p></div></li>`; };
    $("lh").textContent = job.town && job.town.kid ? "バトルだぜ！" : two && !(job.town && job.town.ev) ? "一騎打ち" : job.town && job.town.ev ? G.townUI.evTitle(job.town.ev) : job.town && job.town.nat != null ? job.town.name + "の出場選手" : job.town && job.town.heat ? "予選の出場選手" : job.town && job.town.final ? "決勝の出場選手" : "出場選手"; $("ls").textContent = `${tr.def.name}　${tr.goal ? `${tr.def.drag}mの直線レース` : mode === "last" ? `${race.last}秒ごとに、いちばん後ろの1台がぬける` : c0 ? "組の点で決まる3周" : `${race.laps}周`}`; const pal = L.find(c => G.DRIVERS[c.drv].T.pal && L.some(o => o.drv === G.DRIVERS[c.drv].T.pal)), h = L.filter(c => G.DRIVERS[c.drv].boss).pop() || pal || L[Math.floor(Math.random() * L.length)], H = G.DRIVERS[h.drv]; $("lq").innerHTML = `<b>${h.name}</b>「${h === pal ? H.say.pal : H.say.hi}」${h === pal ? `<br><b>${G.DRIVERS[H.T.pal].jp}</b>「${G.DRIVERS[H.T.pal].say.pal}」` : ""}`;
    if (job.town && job.town.kid) $("lq").innerHTML = `<b>${G.DRIVERS[job.town.kid].jp}</b>「${job.town.call}」`;
    $("l_set").hidden = !G.quickSet.can(job); if (!$("l_set").hidden) $("l_set").innerHTML = `セッティング<small>いま：${G.quickSet.name(job)}</small>`;
    $("ll").className = two ? "vs" : ""; $("ll").innerHTML = (two ? [me, L[0]] : C.slice().sort((a, b) => (b === me) - (a === me) || a.team - b.team)).map(card).join(""); show("line");
    const jobs = [...$("ll").querySelectorAll("img")].map(e => [e.dataset.f, e]).concat(L.flatMap(c => [["@" + c.drv + ":win"], ["@" + c.drv + ":sad"]])), go = () => { const q = jobs.shift(); if (!q || n !== lineN) return; const u = icon(q[0]); if (q[1]) q[1].src = u; setTimeout(go, 0); }; setTimeout(go, 0);
  }
  // 選手名鑑：世代ごとに並べ、選んだ人の紹介を上に出す
  let bookN = 0, bookId = "momo"; function book() {
    const n = ++bookN, l = Object.values(G.DRIVERS).filter(d => !d.away && !d.port).sort((a, b) => a.age - b.age);
    $("bl").innerHTML = Object.keys(G.GENS).map(g => `<h2>${G.GENS[g]}</h2><ul>${l.filter(d => (G.GENS[d.gen] ? d.gen : "adult") === g).map(d => `<li><button data-d="${d.id}"><img data-f="@${d.id}" alt=""><b>${d.jp}</b></button></li>`).join("")}</ul>`).join(""); page(bookId);
    const jobs = [...$("bl").querySelectorAll("img")], go = () => { const e = jobs.shift(); if (!e || n !== bookN || screen !== "book") return; e.src = icon(e.dataset.f); setTimeout(go, 0); }; setTimeout(go, 60);
  }
  function page(id) {
    bookId = id; const d = G.DRIVERS[id]; for (const b of $("bl").querySelectorAll("button")) { b.className = b.dataset.d === id ? "on" : ""; b.setAttribute("aria-pressed", b.dataset.d === id); }
    $("bp").innerHTML = `<div class="big"><img src="${icon("@" + id)}" alt=""><span><img src="${icon("@" + id + ":win")}" alt=""><img src="${icon("@" + id + ":sad")}" alt=""></span></div><div><h2>${d.jp}<small>${d.job}</small></h2><p>${d.bio}</p><p class="ex">走り：${d.ex}</p><p>愛車：${d.car.map(c => G.CAR_JP[c]).join("・")}${d.boss ? "　<i>リーグのライバル</i>" : ""}</p><blockquote>「${d.say.hi}」</blockquote></div>`;
  }
  $("bl").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { page(b.dataset.d); $("book").scrollTop = 0; } }); $("h_book").onclick = () => { show("book"); book(); }; $("b_back").onclick = () => goBack();
  let qFrom = "line"; const enter = () => { if (!job.net && RACING[mode] && race.cars.some(c => c.drv)) lineup(); else show(""); }, /* レース前のセッティング：from＝開いた画面。変えていたら、同じ顔ぶれのままレースを組み直す */ quick = (from) => { qFrom = from; G.quickSet.open(job, tr); show("quickset"); }, remake = () => { if (G.quickSet.dirty) start(Object.assign({}, job, { seed: raceSeed, me: G.quickSet.me() })); }, play = (m) => { begin(m); enter(); }, run = (o) => { start(o); enter(); }, redo = () => { start(Object.assign({}, job, { seed: seedN++ }, G.quickSet.dirty ? { me: G.quickSet.me() } : null)); show(""); }, /* もう一度＝同じ顔ぶれで再戦 */ quit = () => job.net ? (net && (G.netRoom.quitRace(), net = null, $("netm").hidden = true), show("net")) : show(job.town ? "town" : job.l != null ? "hub" : mode === "duo" ? "duo" : "menu");
  $("ta").onclick = () => play("ta"); $("h_tut").onclick = () => play("tut"); $("duo_b").onclick = () => show("duo"); $("d_go").onclick = () => play("duo"); $("d_back").onclick = () => show("menu");
  for (const [id, k, d] of [["d1p", "car", -1], ["d1n", "car", 1], ["d2p", "car2", -1], ["d2n", "car2", 1]]) $(id).onclick = () => { cfg[k] = (cfg[k] + d + 26) % 26; if (k === "car") cfg.color = ""; save(); paint(); again(); }; for (const [id, d] of [["dcp", -1], ["dcn", 1]]) $(id).onclick = () => { stepCourse(d); save(); paint(); again(); }; $("d_rev").onclick = (e) => { const b = e.target.closest("button"); if (b) { cfg.rev = +b.dataset.v; save(); paint(); again(); } }; $("d_cpu").onclick = (e) => { const b = e.target.closest("button"); if (b) { cfg.cpu2 = +b.dataset.v; save(); paint(); } };
  $("start").onclick = () => play("race"); $("solo").onclick = () => play("solo"); $("gear").onclick = () => show("pause"); $("again2").onclick = redo; $("nextc").onclick = () => { stepCourse(1); save(); play("race"); };
  G.popMenu($("home"), { title: "RCレースモード", color: "#1f3fd0", img: "assets/title/race.webp", text: "ラジコンで走って、並んで、押し切る。マシンを強くして、優勝をねらえ。", burst: "めざせ<br>優勝!!", news: "★☆★ RCレースモード へ ようこそ!! ★☆★　今日のマシンは 絶好調か!?　★　はじめての人は 「ストーリーモード」が おすすめだゼ!!　★　上下でえらんで 決定ボタンを押そう!　★　友だちと走るなら 「オンライン対戦」!! ★☆★" }); $("h_back").onclick = () => toModes();
  $("tomenu").onclick = quit; $("s_binds").onclick = () => show("binds"); $("bd_b").onclick = goBack; $("l_go").onclick = () => show(""); $("l_back").onclick = quit; $("l_set").onclick = () => quick("line"); $("r_set").onclick = () => quick("res"); $("q_b").onclick = () => goBack(); $("q_go").onclick = () => { if (qFrom === "res") redo(); else { remake(); show(""); } }; $("p_go").onclick = () => show(""); $("p_re").onclick = redo; $("p_quit").onclick = quit; $("p_set").onclick = $("h_set").onclick = () => show("settings"); $("s_back").onclick = () => goBack(); $("quick").onclick = () => show("menu"); $("tocar").onclick = () => { G.hub.town = false; G.hub.net = null; show("hub"); }; $("totown").onclick = () => show("slots"); $("m_back").onclick = () => show("home");
  // 入口（モード選択）へもどる。1ファイル版では画面ごと読み直す
  const toModes = () => { if (G.sound.shell) G.sound.tell("modes"); else if (window.GK_BUNDLE) { history.replaceState(null, "", "#mode"); location.reload(); } else location.href = "index.html#mode"; }; $("h_modes").onclick = toModes;
  $("h_net").onclick = () => show("net");
  function goBack() { if (screen === "home") toModes(); else if (screen === "slots") { if (!G.slotUI.back()) show("home"); } else if (screen === "net") { if (!G.netRoom.back()) show("home"); } else if (screen === "settings") { const b = back; show(b === "settings" ? "home" : b); } else if (screen === "binds") { show("settings"); $("s_binds").focus({ preventScroll: true }); $("s_binds").scrollIntoView({ block: "nearest" }); } else if (screen === "line") quit(); else if (screen === "quickset") { if (qFrom === "res") { show("res"); $("r_set").focus({ preventScroll: true }); } else { remake(); lineup(); } } else if (screen === "book") { show("settings"); $("h_book").focus({ preventScroll: true }); } else if (screen === "pause") show(""); else if (screen === "menu") show("home"); else if (screen === "duo") show("menu"); else if (screen === "first") { if (!G.firstUI.back()) show("slots"); } else if (screen === "hub") { if (!G.hub.back()) show(G.hub.net ? "net" : G.hub.town ? "town" : "menu"); } else if (screen === "town") { if (!G.townUI.back()) show("home"); } else if (screen === "res") quit(); else if (screen === "replay") { if (RP.bare) bare(false); else unwatch(); } else if (!screen) show("pause"); }
  // 矢印キー・十字ボタン・スティックで、近くのボタンへ移る
  let lastPad = null, padT = 0;
  // いま、キーやパッドで選んでいるか。選んでいる間だけ、枠と矢印をはっきり出す（ブラウザの :focus-visible は、マウスのあとのパッドで消えるため）
  const byKey = (on) => document.body.classList.toggle("bykey", on); addEventListener("pointerdown", () => byKey(false), true); addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) byKey(false); }); addEventListener("keydown", (e) => { if (/^(Arrow|Tab|Enter)/.test(e.key)) byKey(true); }, true);
  function move(dx, dy, rep) {      // rep＝押し続けている。町では、押し続けても別の所（板や帯）へは移らない
    byKey(true); if (screen === "first" && dx && G.firstUI.step(dx)) return;
    if (screen === "town" && !G.townUI.modal) { const l = G.townUI.step(dx, dy, rep); if (!l) return; return nextBtn(l, dx, dy) || G.townUI.edge(dx, dy, rep); }
    const fxb = $("buyfx"), root = screen === "hub" && !fxb.hidden ? fxb : screen === "town" && G.townUI.modal || $(screen); if (!root) return; const all = [...root.querySelectorAll("button:not([hidden]):not([disabled])")].filter(b => b.offsetParent && b.style.visibility !== "hidden"), a = document.activeElement; if (!root.contains(a) || a === root) { if (all[0]) all[0].focus(); return; } if (!nextBtn(all, dx, dy) && dy && root.id === "t_sheet") root.scrollBy({ top: dy * 110 });      // 予定表やなかま帳は、上下で中身を動かす
  }
  // all の中で、いまのボタンから見て、押した向きのいちばん近いものへ移る。なければ false
  function nextBtn(all, dx, dy) {
    const a = document.activeElement, r0 = a.getBoundingClientRect();
    let best = null, bs = 1e9; for (const b of all) { if (b === a) continue; const r = b.getBoundingClientRect(), x = dx ? (dx > 0 ? r.left - r0.right : r0.left - r.right) : Math.max(0, r.left - r0.right, r0.left - r.right), y = dy ? (dy > 0 ? r.top - r0.bottom : r0.top - r.bottom) : Math.max(0, r.top - r0.bottom, r0.top - r.bottom), f = dx ? x : y, c = dx ? y : x; if (f < -4) continue; const s = f + c * 3 + Math.abs(dx ? r.top + r.height / 2 - r0.top - r0.height / 2 : r.left + r.width / 2 - r0.left - r0.width / 2) * 0.2; if (s < bs) { bs = s; best = b; } }
    if (best) { best.focus(); best.scrollIntoView({ block: "nearest" }); } return !!best;
  }
  addEventListener("keydown", (e) => { if (screen === "replay") return rpKey(e); if (!screen) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) move(...d, e.repeat); else if (screen === "town" && !e.repeat && (e.code === "KeyQ" || e.code === "KeyE")) { byKey(true); G.townUI.jump(e.code === "KeyE" ? 1 : -1); } else if (screen === "town" && !e.repeat && e.code === "Tab") G.townUI.menu(); else if (screen === "town" && !e.repeat && (e.code === "KeyC" || e.code === "KeyM")) { byKey(true); G.townUI.tool(e.code === "KeyC" ? "ride0" : "view"); } else if (screen === "town" && !e.repeat && ["Enter", "NumpadEnter", "Space"].includes(e.code) && G.townUI.act()) { byKey(true); e.preventDefault(); } });
  function padMenu(dt) { const I = G.input3, p = I.pad(); if (!p) return; const b = (i) => p.buttons[i] && p.buttons[i].pressed || I.padTap(i), ht = I.hat() || [0, 0]; if ([12, 13, 14, 15].some(i => I.padTap(i))) lastPad = null; const x = ht[0] || (p.axes[0] > 0.6 || b(15) ? 1 : 0) - (p.axes[0] < -0.6 || b(14) ? 1 : 0), y = ht[1] || (p.axes[1] > 0.6 || b(13) ? 1 : 0) - (p.axes[1] < -0.6 || b(12) ? 1 : 0), k = x + "," + y; if (!x && !y) lastPad = null; else if (k !== lastPad || (padT -= dt) < 0) { const rep = k === lastPad; padT = rep ? 0.12 : 0.38; lastPad = k; move(x, x ? 0 : y, rep); } if (I.padPressed(0) && !(screen === "town" && G.townUI.act() && (byKey(true), true))) { byKey(true); const f = document.activeElement; if (f && f.click && f !== document.body) f.click(); } if (screen === "town") for (const [i, n] of [[4, -1], [5, 1]]) if (I.padPressed(i)) { byKey(true); G.townUI.jump(n); } if (screen === "town") for (const [i, n] of [[2, "ride0"], [8, "view"]]) if (I.padPressed(i)) { byKey(true); G.townUI.tool(n); } if (screen === "town" && I.padPressed(3)) { byKey(true); G.townUI.menu(); } if (I.padPressed(1)) goBack(); }

  // ===== タッチ =====
  const tc = G.input3.touch; function useTouch() { if (tc.on) return; tc.on = true; cfg.auto = 1; $("pad").hidden = false; document.body.classList.add("touch"); }
  addEventListener("touchstart", useTouch, { once: true, passive: true });
  { const s = $("tsteer"); let id = null, x0 = 0, y0 = 0; s.addEventListener("pointerdown", e => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; s.setPointerCapture(id); }); s.addEventListener("pointermove", e => { if (e.pointerId === id) { tc.steer = Math.max(-1, Math.min(1, (e.clientX - x0) / 62)); tc.dy = Math.max(-1, Math.min(1, (y0 - e.clientY) / 62)); } }); const up = e => { if (e.pointerId === id) { id = null; tc.steer = tc.dy = 0; } }; s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up);
    for (const [b, k] of [["tbrk", "brk"], ["tbst", "boost"]]) { $(b).addEventListener("pointerdown", e => { tc[k] = 1; $(b).setPointerCapture(e.pointerId); }); for (const n of ["pointerup", "pointercancel"]) $(b).addEventListener(n, () => { tc[k] = 0; }); } $("ttck").addEventListener("pointerdown", () => { G.input3.once.tackle = true; }); $("titm").addEventListener("pointerdown", () => { G.input3.once.item = true; }); }

  // ===== 起動 =====
  const garage = G.makeGarage(R, pmrem); let townMap = null, portMap = null, natMap = null, natId = ""; const natGet = () => { const T = G.town, id = T.natCourse(T.natY(T.data.day), 0); if (id !== natId) { if (natMap) natMap.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); natMap = G.makeTownMap(R, pmrem, G.NAT_MAP(id)); natId = id; } return natMap; }, townGet = () => G.town.data && G.town.data.nat.in ? natGet() : G.town.data && G.town.data.port.in ? portMap || (portMap = G.makeTownMap(R, pmrem, G.PORT_MAP)) : townMap || (townMap = G.makeTownMap(R, pmrem));      // いる町の地図
  begin("race"); setQuality(cfg.quality === "auto" ? "high" : cfg.quality); paint();
  let lastT = 0, townT = 0, fpsT = 0, fpsN = 0, slow = 0;
  // オンライン対戦の毎コマ。相手を待つあいだも、画面は動かす。メニューを開いていても、レースは止まらない
  function netLoop(dt) {
    const I = G.input3, hold = G.netRoom.holding; let m = ""; if (hold) m = "相手の準備を待っています"; else if (net.done) return results();
    else if (!net.ready(dt)) { net.poke(); if (net.waiting) m = `相手からの通信を待っています　${Math.max(0, Math.ceil(15 - net.quiet))}`; if (net.quiet > 15) G.netRoom.lost(); }
    else {
      const inp = screen ? { steer: 0, thr: 0, brk: 0 } : I.read(dt, cfg.auto); if (screen) { I.once.tackle = I.once.item = false; } else { if (I.act("respawn")) netBack = true; if (I.act("cam")) { const l = OPT.cam.map(q => q[0]); cfg.cam = l[(l.indexOf(cfg.cam) + 1) % l.length]; focusOK = false; save(); } }
      freeze = 0; acc = Math.min(0.12, acc + dt * net.rate); let first = true; while (net && !net.done && acc >= 2 * DT) { acc -= 2 * DT; sim(Object.assign({}, inp, { tackle: first && I.once.tackle, item: first && I.once.item, back: first && netBack })); if (first) I.once.tackle = I.once.item = netBack = false; first = false; }
      m = net.alone ? "相手がいなくなりました。最後まで走れます" : me.fin && net.left30 ? `相手のゴールを待っています　あと${net.left30}` : !me.fin && net.left30 ? `相手がゴール！　あと${net.left30}` : "";
    }
    const e = $("netm"); if (e.textContent !== m) e.textContent = m; e.hidden = !m; draw(Math.min(1, acc / (2 * DT)), dt);
  }
  let netBack = false;
  function loop(t) {
    requestAnimationFrame(loop); const real = Math.min(1, (t - lastT) / 1000 || 0), dt = Math.min(0.1, real); lastT = t; const I = G.input3;
    if (I.watch() && !screen && !job.demo) { show("pause"); $("p_msg").hidden = false; }
    const cfgKey = screen === "binds" && G.binds.step(); if (!cfgKey && (I.pressed("Escape") || (screen ? I.padPressed(9) : I.act("pause", !!duo)))) { goBack(); } fpsT += real; fpsN++;
    if (fpsT > 1) { const f = fpsN / fpsT; $("fps").textContent = Math.round(f) + " コマ/秒・画質" + { high: "高", mid: "中", low: "低" }[lvName]; fpsT = fpsN = 0; if (screen === "town" && cfg.quality === "auto") { if (document.hasFocus()) fitTown(f); } else if (!paused && cfg.quality === "auto" && document.hasFocus()) { slow = f < 48 ? slow + 1 : 0; if (slow >= 3 && lvName !== "low") { slow = 0; setQuality(lvName === "high" ? "mid" : "low"); } } }
    if (screen && !cfgKey) padMenu(dt);
    if (screen === "first") { G.firstUI.update(dt, OW, OH); const v = G.firstUI.view; paintTo(v.scene, v.cam); return; }
    if (screen === "hub") { garage.update(dt, OW, OH); paintTo(garage.scene, garage.cam); return; } if (screen === "town") { G.townUI.update(dt, OW, OH); if ((townT += dt) > 0.0125) { townT = 0; paintTo(townGet().scene, townGet().cam); } return; }      // 120Hz以上の画面でも、町を描くのは1秒に60〜72回まで
    if (screen === "home") return;      // スタート画面は、うしろのレースが見えない
    if (job.demo) { acc = Math.min(acc + dt, 0.1); while (acc >= 2 * DT) { acc -= 2 * DT; sim({ steer: 0, thr: 1, brk: 0 }); } draw(1, dt); if (race.t > 40) begin("demo"); return; }
    if (screen === "replay") return rpStep(dt);
    if (netTail) { netT += dt; netTail.poke(); if (netT > 6 || netTail.acked && netT > 1.5) netTail = null; }
    if (paused) return; if (net) return netLoop(dt);
    if ((duo ? I.pressed("KeyR") || I.act("respawn", true) : I.act("respawn")) && me.dead <= 0 && race.t > 0) { if (tape) tape.respawn(); race.respawn(me, true); } if (duo ? I.pressed("KeyV") || I.act("cam", true) : I.act("cam")) { const l = OPT.cam.map(q => q[0]); cfg.cam = l[(l.indexOf(cfg.cam) + 1) % l.length]; focusOK = false; save(); }
    if (duo) { const a = [0, 1].map(i => I.duo(i, dt, cfg.auto)); if (freeze > 0) freeze -= dt; else { acc += dt; let first = true; while (acc >= 2 * DT) { acc -= 2 * DT; const q = a.map((o, i) => { const s = I.two[i], r = Object.assign({}, o, { tackle: first && s.tackle, item: first && s.item }); if (first) s.tackle = s.item = false; return r; }); sim(q[0], q[1]); first = false; if (screen) break; } } if (!screen) draw(Math.min(1, acc / (2 * DT)), dt); return; }
    const inp = I.read(dt, cfg.auto); if (freeze > 0) freeze -= dt; else { acc += dt; let first = true; while (acc >= 2 * DT) { acc -= 2 * DT; sim(Object.assign({}, inp, { tackle: first && I.once.tackle, item: first && I.once.item })); if (first) I.once.tackle = I.once.item = false; first = false; } } draw(Math.min(1, acc / (2 * DT)), dt);
  }
  if (!SHOT) { show("home"); draw(1, 0); requestAnimationFrame(loop); } else { show(""); } document.body.classList.remove("boot"); if (screen === "home") $("totown").focus({ preventScroll: true });
  G.play = { opt: OPT, quick, cfg, save, get net() { return net; }, get tail() { return netTail; }, icon: G.makePartIcons(R, pmrem), R, pmrem, run, show, fmt, shape2, garage, get map() { return townGet(); }, screen: () => screen, redraw() { if (SHOT && screen === "town") { G.townUI.update(0.016, OW, OH); paintTo(townGet().scene, townGet().cam); } else if (SHOT) { garage.update(0.016, OW, OH); paintTo(garage.scene, garage.cam); } }, seed: () => seedN++, COL };
  // 確認用：時間を手で進める
  G.dev = { show, start, job: () => job, screen: () => screen, garage, views: () => views, me: () => me, race: () => race, get tr() { return tr; }, get world() { return world; }, scene, load, cam, cfg, begin, setQuality, results, lens: () => drip, watch, unwatch, rp: () => RP, rpStep, seek, tape: () => tape, R, post, run(n, f) { for (let i = 0; i < n; i++) { const a = f ? f(me, i) : null, A = a || Object.assign(G.autoDrive(me, tr, 0.98), {}); if (!a && me.battery > 40 && A.tight < 0.03) A.boost = true; sim(A); race.cars.forEach((c, k) => views[k].update(c, 1, 1 / 60)); rv.update(1 / 60, views); if (chore) jobV.update(1 / 60, me); fx.update(1 / 60); camera(1 / 60); world.fade(view.root.position, 1 / 60); if (!duo) hud(1 / 60); } }, draw: () => draw(1, 0), wx: (d) => wsky.tick(d, time, focus, race, me, cue) };
})(window.GAME);
