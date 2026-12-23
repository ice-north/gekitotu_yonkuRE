// src/battle/arena.js - バトルモードの中身（マップ・当たり・敵の出現・アイテム・勝ち負け）。描画は src/render/arena.js
// ひとつの広いマップを自由に走り、体当たりで50台の敵を全部こわす。戦場にいる敵は同時に4台まで
// 自分の車は正面だけ無敵：正面で触れた敵は必ずダメージ。よこ・うしろに当てられると自分がダメージ
(function (G) {
  const T = 40, W = 64, H = 48, R = G.RULES;
  const A = G.ARENA = { T, W, H, TOTAL: 50, ACTIVE: 4, ZOOM: 1.8, CAR_R: 12, FRONT: Math.cos(50 * Math.PI / 180), DASH_CD: 72, DASH_LEN: 17 };

  const px = (v) => v * T;

  // stepCar・battle から見た「コース」。レースのコースと同じ呼び方をそろえてある
  //   solid … 1=壁 2=川・割れ目（見通せる） 3=扉（閉じている間だけ）
  function makeTrack(MAP) {
    const solid = new Uint8Array(W * H), blocks = [], put = (l, v) => { for (const [x, y, w, h, ph] of l) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[j * W + i] = v; blocks.push({ x: px(x), y: px(y), w: px(w), h: px(h), low: v === 2, door: v === 3, ph: ph || 0, open: 0, on: true }); } }; put(MAP.low, 2); put(MAP.walls, 1); put(MAP.doors, 3);
    const inS = (q, x, y) => ((x / T - q[1]) / q[3]) ** 2 + ((y / T - q[2]) / q[4]) ** 2 < 1, lavaAt = (x, y) => MAP.surf.some(q => q[0] === "lava" && inS(q, x, y));
    let sd = 4711; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, rocks = [];
    for (let k = 0; k < 2600 && rocks.length < MAP.rocks + MAP.hay; k++) { const x = px(2 + r() * (W - 4)), y = px(2 + r() * (H - 4)); if (Math.hypot(x - px(MAP.start[0]), y - px(MAP.start[1])) < 170 || lavaAt(x, y) || MAP.belts.some(b => x > px(b[0]) - 20 && x < px(b[0] + b[2]) + 20 && y > px(b[1]) - 20 && y < px(b[1] + b[3]) + 20) || MAP.gates.some(g => Math.hypot(x - px(g[0]), y - px(g[1])) < 90 || Math.hypot(x - px(g[2]), y - px(g[3])) < 90) || blocks.some(b => x > b.x - 44 && x < b.x + b.w + 44 && y > b.y - 44 && y < b.y + b.h + 44) || rocks.some(q => Math.hypot(q.x - x, q.y - y) < (k % 3 ? 30 : 90))) continue; const hay = rocks.length >= MAP.rocks; rocks.push({ x, y, hay, level: 0, r: 15, hp: hay ? 0.1 : 2, maxHp: hay ? 0.1 : 2, broken: false, appear: 1, hitAt: -99, respawnAt: 0 }); }
    const t = {
      solid, blocks, rocks, map: MAP, lavaAt, boxes: [], pts: [{ x: 0, y: 0 }], L: 1, laps: 1, name: "BATTLE",
      surface(c) { if (c.air > 0) return "air"; for (const q of MAP.surf) if (inS(q, c.x, c.y)) return q[0] === "lava" ? "offroad" : q[0]; return MAP.base; },
      belt(c) { for (const b of MAP.belts) if (c.x > px(b[0]) && c.x < px(b[0] + b[2]) && c.y > px(b[1]) && c.y < px(b[1] + b[3])) return b; return null; },
      // 扉：7秒ごとに開けたり閉めたり。車がいる間は閉まらない
      doors(time, cars) { for (const b of blocks) if (b.door) { const want = (time + b.ph) % 520 < 300, busy = cars.some(c => c.crashed <= 0 && c.x > b.x - 16 && c.x < b.x + b.w + 16 && c.y > b.y - 16 && c.y < b.y + b.h + 16); b.open = Math.max(0, Math.min(1, b.open + (want ? 0.05 : busy ? 0 : -0.05))); const on = b.open < 0.5; if (on !== b.on) { b.on = on; if (this.ondoor) this.ondoor(b); for (let j = b.y / T; j < (b.y + b.h) / T; j++) for (let i = b.x / T; i < (b.x + b.w) / T; i++) solid[j * W + i] = on ? 3 : 0; } } },
      locate: () => ({ jump: false, bumps: false }), dir: () => 0, level: () => 0, sameLane: () => true,
      isSolid: (x, y) => { const i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 || j < 0 || i >= W || j >= H || solid[j * W + i] > 0; }, hides: (x, y) => solid[Math.floor(y / T) * W + Math.floor(x / T)] % 2 === 1,
      // 壁：いちばん近い面から押し出す。壁へ向かっていた速さを返す
      resolveWall(c) {
        const q = A.CAR_R; let hit = 0; c.wallN = null;
        for (const b of blocks) { if (!b.on) continue; const by = b.y - (b.low ? 0 : 13), nx = Math.max(b.x, Math.min(b.x + b.w, c.x)), ny = Math.max(by,      /* 壁は高さがあるので、上側は少し手前で止める（車が隠れないように） */ Math.min(b.y + b.h, c.y)); let dx = c.x - nx, dy = c.y - ny, d = Math.hypot(dx, dy); if (d >= q) continue;
          if (d < 0.001) { const s = [[c.x - b.x, -1, 0], [b.x + b.w - c.x, 1, 0], [c.y - by, 0, -1], [b.y + b.h - c.y, 0, 1]].sort((m, n) => m[0] - n[0])[0]; c.x += s[1] * (s[0] + q); c.y += s[2] * (s[0] + q); dx = s[1]; dy = s[2]; d = 1; } else { c.x += dx / d * (q - d); c.y += dy / d * (q - d); }
          const vx = dx / d, vy = dy / d, v = -(c.vx * vx + c.vy * vy); if (v > 0) { c.vx += vx * v * 1.25; c.vy += vy * v * 1.25; const k = -(c.kbx * vx + c.kby * vy); if (k > 0) { c.kbx += vx * k * 1.5; c.kby += vy * k * 1.5; } if (v > hit) { hit = v; c.wallN = [vx, vy]; } } }
        if (hit > 0.3) { const head = Math.max(0, -(Math.cos(c.angle) * c.wallN[0] + Math.sin(c.angle) * c.wallN[1])); c.speed *= 1 - 0.5 * head * Math.min(1, hit / 2); if (hit > 1) G.fx.sparks(c.x - c.wallN[0] * q, c.y - c.wallN[1] * q, 0.5); }
        c.wallHit = hit; return 0;
      },
    };
    return t;
  }

  // 自分までの道のりを、マスごとに数えた地図（敵が壁をよけて追ってくるのに使う）
  function flow(t, x, y, out) { const L = t.lava || (t.lava = Uint8Array.from({ length: W * H }, (_, i) => t.lavaAt((i % W + 0.5) * T, (Math.floor(i / W) + 0.5) * T) ? 1 : 0)); out.fill(9999); const q = [Math.floor(y / T) * W + Math.floor(x / T)]; out[q[0]] = 0; for (let i = 0; i < q.length; i++) { const c = q[i], d = out[c] + 1; for (const o of [1, -1, W, -W]) { const n = c + o; if (n >= 0 && n < W * H && !t.solid[n] && out[n] > d && (!L[n] || L[c])) { out[n] = d; q.push(n); } } } return out; }
  function sees(t, a, b) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 16); for (let i = 1; i < n; i++) if (t.hides(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; }
  const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

  // ===== 自分の車：何も押さなくても普通の速さで進む。十字キーで向き（8方向）、アクセル＝速く、ブレーキ＝止まる =====
  const CRUISE = 0.72, FAST = 1.1;                 // 普通の速さと、アクセルを押したときの速さ（max に対する割合）
  const GRIP = { road: [1, 0.42], offroad: [0.68, 0.26], ice: [0.97, 0.055], air: [1, 0.05] };                     // 路面ごとの [速さ, 向きへの付きやすさ]
  function stepMe(c, R) {
    const q = c.pad, t = R.track, [sf, gr] = t.lavaAt(c.x, c.y) ? GRIP.road : GRIP[t.surface(c)], go = R.countdown <= 0;
    // ななめをはなすとき、2つのキーが少しずれても ななめの向きを残す
    let k = q.x || q.y ? q.x + "," + q.y : ""; if (c.held && c.held !== k && c.held.split(",").every(v => v !== "0") && k && (() => { const [a, b] = c.held.split(",").map(Number); return (q.x === a && !q.y) || (!q.x && q.y === b); })() && (c.slack = (c.slack || 0) + 1) < 6) k = c.held; else c.slack = 0; c.held = k;
    let turn = 0; if (k) { const [a, b] = k.split(",").map(Number), want = Math.atan2(b, a); let e = wrap(want - c.angle); if (Math.abs(Math.abs(e) - Math.PI) < 0.02) e = Math.PI * (c.spinSide = c.spinSide || 1); turn = Math.max(-0.27, Math.min(0.27, e)); c.angle = Math.abs(e) <= 0.27 ? want : wrap(c.angle + turn); }
    const max = c.maxSpeed * 1.2 * sf * (c.turbo > 0 ? 1.35 : 1) * (c.star > 0 ? 1.12 : 1), top = c.dashTime > 0 ? c.maxSpeed * 2.15 * Math.sqrt(sf) : max;
    if (!go) c.speed = 0; else if (c.dashTime > 0) c.speed = top; else { let want = q.brake ? 0 : max * (q.gas ? FAST : CRUISE); if (c.press > 0) { c.press--; if (turn) c.press = 0; else want = Math.min(want, 0.5); } const up = c.accelRate * (q.gas ? 1.3 : 1) * sf * (c.turbo > 0 ? 1.7 : 1), down = q.brake ? 0.17 + c.brakeRate * 0.3 : c.speed > max * 1.3 ? 0.16 : 0.055; c.speed = c.speed < want ? Math.min(want, c.speed + up) : Math.max(want, c.speed - down); } c.speed *= 1 - Math.abs(turn) * 0.13;
    c.vx += (Math.cos(c.angle) * c.speed - c.vx) * gr; c.vy += (Math.sin(c.angle) * c.speed - c.vy) * gr; c.vx += c.kbx; c.vy += c.kby; c.kbx *= 0.8; c.kby *= 0.8; if (Math.hypot(c.vx, c.vy) < 0.04) c.vx = c.vy = 0; c.x += c.vx; c.y += c.vy; c.spin = 0;
    c.slip = Math.abs(Math.sin(Math.atan2(c.vy, c.vx) - c.angle)) * Math.hypot(c.vx, c.vy); const sp = c.speed; t.resolveWall(c);
    // 壁：まっすぐ押し付けている間は力を抜き（震えない）、ななめなら壁に沿って走る
    if (c.wallN) { const h = -(Math.cos(c.angle) * c.wallN[0] + Math.sin(c.angle) * c.wallN[1]); if (h > 0.9) c.press = 6; else if (h > 0) c.speed = sp * 0.985; }
    if (c.wallHit > 1.2) { G.bump(c, 0, -c.wallHit * 0.7, -c.wallHit * 0.7); G.cam.shake(Math.min(3, c.wallHit)); }
    if (go && q.dash && !(c.dashCd > 0)) { c.dashTime = A.DASH_LEN; c.dashCd = A.DASH_CD; c.dashSide = 0; G.bump(c, 0, 4, 1.5); G.fx.dashBurst(c); }
    if (c.dashTime > 0) c.dashTime--; if (c.dashCd > 0) c.dashCd--; if (c.turbo > 0) c.turbo--; if (c.star > 0) c.star--; if (c.invincible > 0) c.invincible--; if (c.guardT > 0) c.guardT--;
    // 車体の揺れ（見た目だけ）
    const B = G.BODY, b = c.body, r = B.rough[t.surface(c)] || 0; if (r && c.speed > 0.5) b.vHeave += (Math.random() - 0.5) * r * c.speed * 0.5;
    b.vRoll += (-turn * c.speed * 9 - b.roll) * B.stiff - b.vRoll * B.damp; b.vPitch += ((q.brake && c.speed > 0.4 ? -B.pitch : !q.brake && c.speed < max * (q.gas ? 1 : 0.6) ? B.pitch * 0.6 : 0) - b.pitch) * B.stiff - b.vPitch * B.damp; b.vHeave += -b.heave * B.stiff - b.vHeave * B.damp;
    for (const [n, v, m] of [["roll", "vRoll", B.maxRoll], ["pitch", "vPitch", B.maxPitch], ["heave", "vHeave", B.maxHeave]]) b[n] = Math.max(-m, Math.min(m, b[n] + b[v]));
    c.ctrl.accel = !q.brake; c.ctrl.brake = !!q.brake; c.ctrl.steer = Math.sign(turn);
  }

  // ===== 修理場：マップごとに決まった場所。乗ると回復し、しばらくすると復活する。[数, 回復量, 復活までの秒] =====
  const PITS = [[7, 60, 10], [6, 55, 14], [5, 45, 16], [5, 50, 18], [5, 45, 20], [5, 45, 22], [5, 45, 24]];
  // 置き場所：壁・岩・仕掛けから離れた道の上で、1つ目は出発点の近く、残りはおたがいに離れるように選ぶ
  function placePits(t, M, n) {
    const L = [], far = (x, y, l, d) => l.every(q => Math.hypot(x - q[0], y - q[1]) > d), reach = flow(t, px(M.start[0]), px(M.start[1]), new Int16Array(W * H));
    for (let j = 4; j < H - 4; j++) for (let i = 4; i < W - 4; i++) { const x = px(i + 0.5), y = px(j + 0.5); let ok = reach[j * W + i] < 9000; for (let b = -1; b <= 1 && ok; b++) for (let a = -1; a <= 1; a++) if (t.solid[(j + b) * W + i + a] || t.lavaAt(x + a * T * 1.6, y + b * T * 1.6)) { ok = false; break; } if (!ok || t.belt({ x, y }) || t.rocks.some(r => Math.hypot(r.x - x, r.y - y) < 46) || !far(x / T, y / T, M.gates.flatMap(g => [[g[0], g[1]], [g[2], g[3]]]), 4) || M.doors.some(d => x > px(d[0] - 3) && x < px(d[0] + d[2] + 3) && y > px(d[1] - 3) && y < px(d[1] + d[3] + 3))) continue; L.push([x, y, Math.hypot(i + 0.5 - M.start[0], j + 0.5 - M.start[1])]); }
    const out = [], first = L.slice().sort((a, b) => Math.abs(a[2] - 7) - Math.abs(b[2] - 7))[0]; if (first) out.push(first);
    while (out.length < n && L.length) { let best = null, bs = -1; for (const q of L) { const s = Math.min(...out.map(o => Math.hypot(o[0] - q[0], o[1] - q[1])), 30 * T - q[2] * T * 0.35); if (s > bs) { bs = s; best = q; } } out.push(best); } return out.map(q => ({ x: q[0], y: q[1], wait: 0 }));
  }

  // ===== 壊せる小物と、爆発ドラム缶。道をふさがない（車は減速もしない） =====
  //   props … { x, y, kind, gone }  kind 0=木箱 1=コーン 2=樽 3=看板    kegs … { x, y, gone, fuse }    gone / fuse は残りのコマ数
  const PROP_N = 60, PROP_BACK = 60 * 40, KEG = { n: [10, 10, 8, 10, 9, 8, 12], R: 104, hit: 46, back: 60 * 32 };
  function placeProps(t, M, pits) {
    let sd = 977 + M.id * 31; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, props = [], kegs = [], free = (x, y, m) => { for (const [a, b] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) if (t.isSolid(x + a, y + b) || t.lavaAt(x + a, y + b)) return false; return !t.belt({ x, y }) && !t.rocks.some(q => Math.hypot(q.x - x, q.y - y) < 38) && !pits.some(q => Math.hypot(q.x - x, q.y - y) < 48) && !M.gates.some(g => Math.hypot(px(g[0]) - x, px(g[1]) - y) < 60 || Math.hypot(px(g[2]) - x, px(g[3]) - y) < 60) && Math.hypot(px(M.start[0]) - x, px(M.start[1]) - y) > 95; };
    // ドラム缶：1〜3本ずつの組で置き、連鎖しやすくする
    for (let k = 0; k < 3000 && kegs.length < KEG.n[M.id]; k++) { const x = px(3 + r() * (W - 6)), y = px(3 + r() * (H - 6)); if (!free(x, y, 24) || kegs.some(q => Math.hypot(q.x - x, q.y - y) < 230)) continue; const n = 1 + (r() * 3 | 0), a = r() * 6.28; for (let i = 0; i < n && kegs.length < KEG.n[M.id]; i++) { const X = x + Math.cos(a) * i * 27, Y = y + Math.sin(a) * i * 27; if (free(X, Y, 16)) kegs.push({ x: X, y: Y, gone: 0, fuse: 0, by: null }); } }
    // 小物：3〜7個のかたまり
    for (let k = 0; k < 4000 && props.length < PROP_N; k++) { const x = px(2 + r() * (W - 4)), y = px(2 + r() * (H - 4)), kind = r() * 4 | 0, n = kind === 3 ? 1 : 3 + (r() * 5 | 0); for (let i = 0; i < n && props.length < PROP_N; i++) { const X = kind === 1 ? x + i * 25 : x + (r() - 0.5) * 66, Y = kind === 1 ? y : y + (r() - 0.5) * 54; if (free(X, Y, 15) && !kegs.some(q => Math.hypot(q.x - X, q.y - Y) < 44) && !props.some(q => Math.hypot(q.x - X, q.y - Y) < 19)) props.push({ x: X, y: Y, kind, gone: 0, rot: r() * 6.28 }); } }
    return { props, kegs };
  }

  function Arena(o) {
    const M = this.map0 = G.BATTLE_STAGES[o.stage || 0]; this.stage = M.id; this.track = makeTrack(M); this.time = 0; this.countdown = 120; this.hitStop = 0; this.hitCd = {}; this.oils = []; this.bombs = []; this.drops = []; this.boom = [];
    this.made = this.dead = o.from || 0; this.score = o.score || 0; this.startTime = o.time || 0; this.view = { w: G.W / A.ZOOM, h: G.H / A.ZOOM }; this.state = "play"; this.overT = 0; this.combo = 0; this.comboT = 0;
    this.pitR = PITS[this.stage] || PITS[6]; this.pits = placePits(this.track, M, this.pitR[0]); Object.assign(this, placeProps(this.track, M, this.pits)); this.ev = [];      // ev … 見た目のための出来事（描画側が読んで空にする）
    const me = this.me = G.createCar(o.car, o.color, { human: true, player: 0 }); Object.assign(me, { x: px(M.start[0]), y: px(M.start[1]), angle: -Math.PI / 2, tough: 1, power: 1, special: 0, noTag: true, pad: { x: 0, y: 0 }, held: "" }); this.cars = [me]; this.map = flow(this.track, me.x, me.y, new Int16Array(W * H)); this.nextIn = 0; this.itemIn = 900;
  }
  const P = Arena.prototype;
  P.log = function () {};
  Object.defineProperty(P, "left", { get() { return A.TOTAL - this.dead; } });
  // 同時に出てくる敵の数。ステージ1と2は、少ない数から始めて慣れてもらう
  Object.defineProperty(P, "active", { get() { return this.stage === 0 ? this.dead < 10 ? 2 : this.dead < 28 ? 3 : 4 : this.stage === 1 && this.dead < 10 ? 3 : A.ACTIVE; } });
  P.enemies = function () { return this.cars.filter(c => c !== this.me && c.crashed <= 0); };
  P.inView = function (c, m) { return Math.abs(c.x - this.me.x) < this.view.w / 2 + (m || 0) && Math.abs(c.y - this.me.y) < this.view.h / 2 + (m || 0); };

  // 敵を1台、画面の外の道に出す。10台ごとに強くなり、10台目は隊長車
  P.spawn = function () {
    const n = this.made, lv = Math.floor(n / 10), boss = n % 10 === 9, me = this.me; let best = null;
    for (let k = 0; k < 60; k++) { const i = 2 + Math.floor(Math.random() * (W - 4)), j = 2 + Math.floor(Math.random() * (H - 4)), x = px(i + 0.5), y = px(j + 0.5), d = this.map[j * W + i]; if (this.track.solid[j * W + i] || this.track.lavaAt(x, y) || d > 900 || d < 9 || this.inView({ x, y }, 50) || this.track.rocks.some(r => !r.broken && Math.hypot(r.x - x, r.y - y) < 40) || this.cars.some(c => Math.hypot(c.x - x, c.y - y) < 90)) continue; const s = Math.abs(d - 15); if (!best || s < best.s) best = { x, y, s }; }
    if (!best) return; const M = this.map0, mix = M.mix, q = Math.random() * mix.reduce((a, b) => a + b, 0), last = M.last && n === A.TOTAL - 1, type = boss ? "boss" : q < mix[0] ? "plain" : q < mix[0] + mix[1] ? "heavy" : q < mix[0] + mix[1] + mix[2] ? "fast" : "runner", pw = [0, 0.35, 0.7, 0.9, 1.05, 1.35, 1.8][this.stage] + lv * 0.5;      // pw … 強さ（0〜5）
    const fit = (d) => type === "heavy" ? d.durability >= 7 : type === "fast" ? d.speed >= 8 : true; let car, g = 0; do { car = Math.floor(Math.random() * G.CARS.length); } while (car === me.carIdx || (!fit(G.CARS[car]) && g++ < 200));
    const c = G.createCar(car, (me.colorIdx + 1 + Math.floor(Math.random() * (G.BODY_COLORS.length - 1))) % G.BODY_COLORS.length, {}), k = { plain: [1, 1, 1], heavy: [1.7, 1.25, 0.86], fast: [0.75, 0.85, 1.13], runner: [0.8, 0.8, 1.02], boss: [2.4, 1.35, 1.05] }[type];
    Object.assign(c, { x: best.x, y: best.y, angle: Math.atan2(me.y - best.y, me.x - best.x), invincible: 0, boss, last, type, lv: Math.min(5, pw), tough: (1 + pw * 0.17) * k[0] * (last ? 1.9 : 1), power: (0.6 + pw * 0.1) * k[1], rubber: (0.85 + pw * 0.043) * k[2], brain: { back: 0, stuck: 0, born: this.time, sly: Math.min(0.95, 0.06 + pw * 0.16 + Math.random() * 0.3 + (boss ? 0.2 : 0)), plan: 0, flank: n % 2 === 0, slot: [1.9, -1.9, 2.7, -2.7][n % 4], side: Math.random() < 0.5 ? 1 : -1, seen: false } });
    this.cars.push(c); this.made++; if (last) this.se("warn"), G.fx.banner("さいごの 1台！ 大将車だ！", G.FC.RED); else if (boss) this.se("warn"), G.fx.banner("つよい隊長車が あらわれた！", G.FC.RED);
  };

  // ===== 敵の考え：見つけるまでは近づいてきて、見えたら体当たり。当てたらいったん離れて、また来る =====
  P.think = function (c) {
    const b = c.brain, me = this.me, o = c.ctrl, t = this.track; o.dash = o.item = o.special = false; o.brake = false; o.accel = true;
    if (b.back > 0) { b.back--; o.accel = false; o.brake = true; o.steer = b.side; if (b.back === 0) b.side = -b.side; return; }
    if (Math.abs(c.speed) < 0.35 && this.time - b.born > 40) { if (++b.stuck > 26) { b.stuck = 0; b.back = 34; } } else b.stuck = Math.max(0, b.stuck - 1);
    if (this.time - b.born > 2400) c.speed = Math.min(c.speed, c.maxSpeed * 0.75);
    const d = Math.hypot(me.x - c.x, me.y - c.y), see = d < 460 && me.crashed <= 0 && sees(t, c, me); if (see && !b.seen) { b.seen = true; if (this.inView(c)) G.fx.text(c.x, c.y - 34, "!", G.FC.RED); }
    let tx, ty;
    if (b.away > 0) { b.away--; tx = c.x + (c.x - me.x) + b.side * (me.y - c.y); ty = c.y + (c.y - me.y) - b.side * (me.x - c.x); }        // 離れて勢いをつける
    else if (c.type === "runner" && see && d < 270 && this.time - b.born < 1500) { const s = b.side * (0.35 + 0.3 * Math.sin(this.time * 0.02)); tx = c.x + Math.cos(Math.atan2(c.y - me.y, c.x - me.x) + s) * 90; ty = c.y + Math.sin(Math.atan2(c.y - me.y, c.x - me.x) + s) * 90; }      // にげる車：25秒たつと あきらめて向かってくる
    else if (see) {
      // 自分の正面にいる間は勝てないので、よこ・うしろへ回りこむ。正面からはずれていたら突っこむ
      const rel = wrap(Math.atan2(c.y - me.y, c.x - me.x) - me.angle), front = Math.abs(rel) < 1.0, lead = Math.min(26, d / 5) * (0.3 + c.lv * 0.14); if (b.plan-- <= 0) { b.plan = 45 + Math.random() * 45; b.flank = Math.random() < b.sly && this.time - b.born < 1500; }
      if (front && b.flank) { const s = Math.sign(rel) || b.side, a = me.angle + (Math.abs(rel) > 0.5 || d < 120 ? s * Math.min(2.4, Math.abs(rel) + 0.9) : b.slot), r = d < 150 ? 135 : 115; tx = me.x + Math.cos(a) * r; ty = me.y + Math.sin(a) * r; }
      else { tx = me.x + me.vx * lead; ty = me.y + me.vy * lead; }
    }
    else { let i = Math.floor(c.x / T), j = Math.floor(c.y / T); for (let k = 0; k < 2; k++) { let bi = i, bj = j, m = this.map[j * W + i]; for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = this.map[(j + e) * W + i + a]; if (v < m) { m = v; bi = i + a; bj = j + e; } } i = bi; j = bj; } tx = px(i + 0.5); ty = px(j + 0.5); }
    let want = Math.atan2(ty - c.y, tx - c.x);
    // 岩と壁をよける：行きたい向きから少しずつずらして、空いている向きを選ぶ
    const free = (a) => { for (const l of [22, 42, 62]) { const x = c.x + Math.cos(a) * l, y = c.y + Math.sin(a) * l; if (t.isSolid(x, y) || t.lavaAt(x, y)) return false; for (const r of t.rocks) if (!r.broken && (r.x - x) ** 2 + (r.y - y) ** 2 < 650) return false; } return true; };
    if (!(see && d < 75)) for (const s of [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.8, -1.8]) if (free(want + s)) { want += s; break; }
    const e = wrap(want - c.angle); o.steer = Math.abs(e) < 0.07 ? 0 : Math.sign(e); if (Math.abs(e) > 1.5 && c.speed > c.maxSpeed * 0.55) { o.accel = false; o.brake = true; }
    if (see && d < 105 && Math.abs(e) < 0.24 && Math.abs(wrap(Math.atan2(c.y - me.y, c.x - me.x) - me.angle)) > 0.95 && Math.random() < 0.02 + c.lv * 0.012) o.dash = true;      // すきを見たら体当たり
  };

  // ===== 体当たり =====
  //   自分の正面（左右50度）… 敵だけがダメージ。自分は減らない     自分のよこ・うしろ … 自分だけがダメージ     敵どうし … 軽い同士討ち
  P.collide = function () {
    const C = this.cars, q = A.CAR_R * 2 - 1;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
      const a = C[i], b = C[j]; if (a.crashed > 0 || b.crashed > 0) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= q || d < 0.001) continue;
      const nx = dx / d, ny = dy / d, ma = 6 + a.durability * 0.5 + (a.boss ? 6 : 0), mb = 6 + b.durability * 0.5 + (b.boss ? 6 : 0), sm = ma + mb, ov = q - d;
      a.x -= nx * ov * mb / sm; a.y -= ny * ov * mb / sm; b.x += nx * ov * ma / sm; b.y += ny * ov * ma / sm;
      const va = Math.max(0, a.vx * nx + a.vy * ny), vb = Math.max(0, -(b.vx * nx + b.vy * ny)), cl = Math.min(5, va + vb); if (cl < 0.3) continue;
      const fa = Math.cos(a.angle) * nx + Math.sin(a.angle) * ny, fb = -(Math.cos(b.angle) * nx + Math.sin(b.angle) * ny), dash = a.dashTime > 0 || b.dashTime > 0, imp = (cl * 0.75 + 0.5) * (dash ? 1.5 : 1);     // fa,fb：1＝正面で当てている
      const me = a.human ? a : b.human ? b : null, guard = me && ((me === a ? fa : fb) >= A.FRONT || me.star > 0);
      const weak = (c) => 1 + 0.35 * (1 - c.hp / R.maxHp);                                                        // 弱った車ほど遠くへはじける
      a.kbx -= nx * imp * mb / sm * 2 * weak(a); a.kby -= ny * imp * mb / sm * 2 * weak(a); b.kbx += nx * imp * ma / sm * 2 * weak(b); b.kby += ny * imp * ma / sm * 2 * weak(b); if (guard) { me.kbx *= 0.25; me.kby *= 0.25; } for (const c of [a, b]) c.speed *= c === me && guard ? 0.9 : 0.8; for (const c of [a, b]) { const k = Math.hypot(c.kbx, c.kby), m = c.human ? 3.2 : 5.5; if (k > m) { c.kbx *= m / k; c.kby *= m / k; } }
      const hx = (a.x + b.x) / 2, hy = (a.y + b.y) / 2; G.fx.sparks(hx, hy, Math.min(2.5, cl / 1.5) * (dash ? 1.4 : 1)); G.shakeBody(a, -nx, -ny, cl * 1.4); G.shakeBody(b, nx, ny, cl * 1.4); if ((a.human || b.human) && cl > 2) G.cam.shake(Math.min(5, cl));
      for (const [c, o] of [[a, b], [b, a]]) { if (c.brain && (o.human || Math.random() < 0.5)) { c.brain.away = 26 + Math.random() * 30; if (Math.random() < 0.5) c.brain.side *= -1; } }
      const key = Math.min(a.id, b.id) + "_" + Math.max(a.id, b.id); if ((this.hitCd[key] || 0) > this.time) continue; this.hitCd[key] = this.time + 14;
      const mul = (c) => (c.star > 0 ? 3 : c.turbo > 0 ? 1.25 : 1) * (c.dashTime > 0 ? 1.45 : 1), str = (at, v) => mul(at) * at.power * (1 + at.attack * 0.07) / (1 + v.durability * 0.07) / v.tough, twist = (v, m) => { if (m > 7 && Math.abs(v.spin) < 0.1) v.spin += (Math.sign(Math.cos(v.angle) * ny - Math.sin(v.angle) * nx) || 1) * (v === b ? 1 : -1) * Math.min(0.24, m * 0.007); };
      if (!me) { for (const [v, at, k] of [[b, a, va], [a, b, vb]]) this.hurt(v, Math.min(26, k * 4 * str(at, v)), at, hx, hy); continue; }
      const en = me === a ? b : a, fe = me === a ? fb : fa, ve = me === a ? vb : va;                            // fe：敵が正面で来ているか  ve：敵が向かってくる速さ
      if (guard) { const m = Math.max(11, cl * 10.5 * (fe > 0.6 ? 0.85 : 1.35)) * str(me, en); me.guardT = 14; twist(en, m); this.se("hit", 0.5 + cl * 0.15); if (G.input) G.input.rumble(0.35 + cl * 0.08, 90); if (fe > 0.6 && this.time > (this.clangAt || 0)) { this.clangAt = this.time + 40; this.se("clang"); G.fx.text(hx, hy - 26, "ガキン！", "#e8f8ff"); G.fx.flash(hx, hy, 30); } this.hurt(en, Math.min(m, me.star > 0 ? 200 : 78), me, hx, hy); }
      else if (ve > 0.35) this.hurt(me, Math.min(18, (5 + ve * 3.2) * en.power * (en.dashTime > 0 ? 1.3 : 1) * (1 + en.attack * 0.03) / (1 + me.durability * 0.05)), en, hx, hy);
    }
  };
  P.se = function (n, v) { if (this.snd) G.sound.se(n, v); };
  P.hurt = function (v, d, by, x, y, why) {
    if (d < 1 || v.crashed > 0 || v.invincible > 0 || v.star > 0) return; if (v.human) { if (this.time < (v.safeAt || 0)) return; v.safeAt = this.time + 46; d = Math.min(d, 14) * (this.stage === 0 ? 0.7 : this.stage === 1 ? 0.85 : 1); if (G.input) G.input.rumble(0.9, 180); this.se("hurt"); }      // 自分は続けざまには減らない
    if (this.inView(v, 60)) { G.fx.damage(x, y - 12, d); if (d > 6) G.fx.debris(x, y, G.BODY_COLORS[v.colorIdx].color, d); if (d > 14) G.fx.flash(x, y, 26 + d * 0.5); if (d > 26 && (v.human || by && by.human)) this.hitStop = Math.max(this.hitStop, 4); }
    if (v.brain && this.time - v.brain.born > 2400) { d *= 1 + Math.min(3, (this.time - v.brain.born - 2400) / 700); if (d > 6) v.brain.away = 0; }      // 出てきて40秒たった敵は、疲れてもろくなる
    G.battle.damage(this, v, d, by); if (v.crashed > 0) this.down(v, by, why);
  };
  P.down = function (v, by, why) {
    v.crashed = 46; if (v.human) { this.state = "lose"; this.overT = 0; return; }
    this.dead++; if (this.inView(v, 60)) this.se("destroy"); const near = by && by.human; if (near || why === "bomb") { if (G.input) G.input.rumble(1, 260); this.combo = this.comboT > 0 ? this.combo + 1 : 1; if (this.combo === 5 || this.combo === 10 || this.combo === 20) G.fx.banner(this.combo + "れんぞく！ " + (this.combo === 5 ? "ノッてきた！" : this.combo === 10 ? "とまらない！" : "はちゃめちゃ だ！！"), G.FC.YELLOW); this.comboT = 260; const p = (100 + Math.round(v.lv * 2) * 50) * (v.last ? 20 : v.boss ? 5 : v.type === "plain" ? 1 : 1.5) * this.combo; this.score += p; G.fx.text(v.x, v.y - 48, (this.combo > 1 ? this.combo + "れんぞく！ " : "") + "+" + p, G.FC.YELLOW); } else this.score += 50;
    if (v.boss) { this.drop(v.x, v.y, "sus"); this.drop(v.x + 26, v.y, "star"); this.me.hp = Math.min(R.maxHp, this.me.hp + 25); } else if (v.type === "runner") this.drop(v.x, v.y, Math.random() < 0.6 ? "star" : "bomb"); else if (Math.random() < 0.34) this.drop(v.x, v.y, ["sus", "sus", "turbo", "turbo", "star", "bomb"][Math.random() * 6 | 0]);
    if (this.dead >= A.TOTAL) { this.state = "win"; this.overT = 0; G.fx.screenFlash(0.8); } else if (this.left % 10 === 0) G.fx.banner(`のこり ${this.left}台！`, G.FC.CYAN); this.nextIn = Math.max(this.nextIn, 50);
  };
  P.drop = function (x, y, kind) { for (const [a, b] of [[0, 0], [-40, 0], [40, 0], [0, 40], [0, -40], [80, 0], [-80, 0], [0, 80], [0, -80]]) if (!this.track.isSolid(x + a, y + b) && !this.track.lavaAt(x + a, y + b)) { x += a; y += b; break; } this.drops.push({ x, y, kind, t: 900 }); };
  P.take = function (k) {
    this.se("item"); if (k === "bomb") this.se("destroy", 1.4);
    const m = this.me, I = G.ITEMS[k]; G.fx.boxBreak(m.x, m.y, I.color); G.fx.text(m.x, m.y - 40, k === "bomb" ? "ぜんめつボム！" : I.jp + "！", I.color);
    if (k === "sus") m.hp = Math.min(R.maxHp, m.hp + 35); else if (k === "turbo") m.turbo = 330; else if (k === "star") m.star = 330;
    else if (k === "bomb") { G.fx.screenFlash(0.7); G.cam.shake(9); for (const e of this.enemies()) if (this.inView(e, 20)) { e.invincible = 0; this.hurt(e, e.boss ? 55 : 999, m, e.x, e.y, "bomb"); } }
  };

  // 見た目だけに使う出来事。だれも読まないとき（試験）は、ためすぎない
  P.note = function (e) { if (this.ev.length > 200) this.ev.length = 0; this.ev.push(e); };
  P.smash = function () {
    for (const q of this.props) {
      if (q.gone > 0) { q.gone--; if (!q.gone && this.cars.some(c => Math.hypot(c.x - q.x, c.y - q.y) < 60)) q.gone = 30; continue; }
      for (const c of this.cars) if (c.crashed <= 0 && Math.abs(c.x - q.x) < 21 && Math.abs(c.y - q.y) < 21 && Math.hypot(c.x - q.x, c.y - q.y) < 21) { q.gone = PROP_BACK; this.note({ k: "prop", x: q.x, y: q.y, kind: q.kind, vx: c.vx + c.kbx, vy: c.vy + c.kby }); if (this.inView(q, 20)) this.se("smash", 0.8); if (c === this.me) this.score += 10; break; }
    }
    for (const q of this.kegs) {
      if (q.gone > 0) { q.gone--; if (!q.gone && this.cars.some(c => Math.hypot(c.x - q.x, c.y - q.y) < 110)) q.gone = 60; continue; }
      if (q.fuse > 0) { if (--q.fuse === 0) this.blast(q); continue; }
      for (const c of this.cars) if (c.crashed <= 0 && Math.hypot(c.x - q.x, c.y - q.y) < 25) { q.by = c === this.me || (this.time - c.lastHitTime < 90 && c.lastHitBy === this.me) ? this.me : null; q.fuse = 1; break; }
    }
  };
  // ドラム缶の爆発：まわりの敵だけにダメージ。自分は吹き飛ばされるだけ。近くの缶に連鎖する
  P.blast = function (q) {
    q.gone = KEG.back; q.fuse = 0; const seen = this.inView(q, 60); this.note({ k: "blast", x: q.x, y: q.y }); if (seen) { this.se("destroy", 1.3); G.cam.shake(8); } if (!G.stage3d || !G.stage3d.live) G.fx.explosion(q.x, q.y);
    for (const c of this.cars) { if (c.crashed > 0) continue; const dx = c.x - q.x, dy = c.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > KEG.R) continue; const k = 1 - d / KEG.R * 0.6, f = (c === this.me ? 3.4 : 5.2) * k; c.kbx += dx / d * f; c.kby += dy / d * f; if (c !== this.me) { c.invincible = 0; this.hurt(c, KEG.hit * k / Math.sqrt(c.tough), q.by, c.x, c.y, "keg"); } else if (G.input) G.input.rumble(0.8, 200); }
    for (const o of this.kegs) if (o !== q && !o.gone && !o.fuse && Math.hypot(o.x - q.x, o.y - q.y) < KEG.R) { o.fuse = 7; o.by = q.by; }
    for (const o of this.props) if (!o.gone && Math.hypot(o.x - q.x, o.y - q.y) < KEG.R * 0.9) { const d = Math.hypot(o.x - q.x, o.y - q.y) || 1; o.gone = PROP_BACK; this.note({ k: "prop", x: o.x, y: o.y, kind: o.kind, vx: (o.x - q.x) / d * 5, vy: (o.y - q.y) / d * 5 }); }
  };

  // ステージの仕掛け：ベルト・溶岩・ワープゲート・扉
  P.gimmicks = function () {
    const t = this.track, M = this.map0; if (M.doors.length) { t.ondoor = this.time > 20 ? (b) => { if (this.inView({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, 0)) this.se("door"); } : null; t.doors(this.time, this.cars); }
    for (const c of this.cars) {
      if (c.crashed > 0) continue; const b = M.belts.length && t.belt(c); if (b) { c.x += b[4] * 1.15; c.y += b[5] * 1.15; t.resolveWall(c); }
      if (t.lavaAt(c.x, c.y) && !(c.star > 0) && c.invincible <= 0) {
        if (this.time % 6 === 0) { G.fx.wallSparks(c.x, c.y); G.bump(c, (Math.random() - 0.5) * 3, 0, 1.5); }
        if (c.human) { c.hp -= 0.13; c.uiBurn = this.time; if (this.time % 20 === 0) this.se("burn"); if (c.hp <= 0) { c.safeAt = 0; c.hp = 0.1; this.hurt(c, 5, null, c.x, c.y); } }
        else { if (!(c.burnAt > this.time)) { c.burnAt = this.time + 30; const by = this.time - c.lastHitTime < 200 ? c.lastHitBy : null; if (by && by.human && !c.fell) { c.fell = true; G.fx.text(c.x, c.y - 34, "ようがんへ！", "#ffb040"); } this.hurt(c, 26 / Math.sqrt(c.tough), by, c.x, c.y); } }
      } else c.fell = false;
      if (c.warpCd > 0) c.warpCd--; else for (const g of M.gates) for (const [a, e] of [[0, 2], [2, 0]]) if (Math.hypot(c.x - px(g[a]), c.y - px(g[a + 1])) < 20 && !this.cars.some(o => o !== c && o.crashed <= 0 && Math.hypot(o.x - px(g[e]), o.y - px(g[e + 1])) < 30)) { c.x = px(g[e]); c.y = px(g[e + 1]); c.warpCd = 90; c.warped = this.time; G.fx.landRing(c.x, c.y, 1.5); G.fx.sparkle(c.x, c.y, "#80f0ff"); if (c.human) { G.fx.screenFlash(0.35); this.se("warp"); } break; }
    }
    for (const r of t.rocks) if (r.hay && r.broken && !r.puff) { r.puff = 1; G.fx.debris(r.x, r.y, "#e8c860", 30); if (this.inView(r, 20)) this.se("destroy", 0.5); } else if (!r.broken) r.puff = 0;
  };

  P.update = function () {
    if (this.hitStop > 0) { this.hitStop--; G.fx.update(); return; } this.time++; if (this.countdown > 0) this.countdown--; const me = this.me, t = this.track;
    if (this.state === "play") { if (this.time % 12 === 0 && me.crashed <= 0) flow(t, me.x, me.y, this.map); if (this.nextIn > 0) this.nextIn--; else if (this.made < A.TOTAL && this.cars.length - 1 < this.active) { this.spawn(); this.nextIn = 34; } if (--this.itemIn <= 0) { this.itemIn = 1100; for (let k = 0; k < 30; k++) { const i = 2 + Math.random() * (W - 4), j = 2 + Math.random() * (H - 4); if (!t.isSolid(px(i), px(j)) && !t.lavaAt(px(i), px(j)) && !t.rocks.some(r => Math.hypot(r.x - px(i), r.y - px(j)) < 40)) { this.drops.push({ x: px(i), y: px(j), kind: ["sus", "turbo", "star", "bomb"][Math.random() * 4 | 0], t: 1500 }); break; } } } }
    else this.overT++;
    if (this.comboT > 0) this.comboT--; if (this.auto) this.auto(me, this); else me.pad = G.input.battle();
    for (const c of this.cars) { if (c.crashed > 0) { c.crashed--; continue; } if (c.brain && this.countdown <= 0) this.think(c); if (c === me) { const d0 = c.dashTime, b0 = this.brk, v0 = c.speed; stepMe(c, this); if (c.dashTime > d0) this.se("dash"); this.brk = !!(c.pad && c.pad.brake); if (this.brk && !b0 && v0 > 1) this.se("brake"); if (c.wallHit > 1.2) this.se("wall", c.wallHit * 0.25); continue; } if (this.countdown <= 0) G.tryDash(c); G.stepCar(c, this);
      // はじかれて壁に当たると、追加のダメージ
      if (c.wallHit > 1.5 && this.time - c.lastHitTime < 45 && !(c.slamAt > this.time)) { c.slamAt = this.time + 40; this.hurt(c, Math.min(34, c.wallHit * 8) / c.tough, c.lastHitBy, c.x, c.y); if (c.crashed <= 0 && this.inView(c)) G.fx.text(c.x, c.y - 30, "ガン！", "#ffffff"); } }
    this.gimmicks(); if (this.countdown <= 0) this.smash(); this.collide(); const iv = me.invincible; me.invincible = Math.max(1, iv); G.battle.hazards(this); me.invincible = iv; me.spin = 0;      // 岩に当たっても自分は減らない
    for (const c of this.cars) if (c.crashed > R.respawnDelay - 2) this.down(c, c.lastHitBy);   // 岩に当たってこわれた車
    for (const q of this.pits) { if (q.wait > 0) q.wait--; else if (me.crashed <= 0 && me.hp < R.maxHp - 1 && Math.hypot(q.x - me.x, q.y - me.y) < 27) { const h = Math.min(this.pitR[1], R.maxHp - me.hp); me.hp += h; q.wait = this.pitR[2] * 60; this.se("item"); this.se("repair"); G.fx.text(q.x, q.y - 40, "しゅうり！ +" + Math.round(h), "#5cf09a"); G.fx.sparkle(q.x, q.y, "#80ffb0"); G.fx.landRing(q.x, q.y, 1.4); } }
    if (me.crashed <= 0) for (const o of this.drops) if (Math.hypot(o.x - me.x, o.y - me.y) < 27) { o.t = 0; this.take(o.kind); } for (const o of this.drops) o.t--; this.drops = this.drops.filter(o => o.t > 0);
    this.cars = this.cars.filter(c => c === me || c.crashed > 0 || c.hp > 0); this.cars = this.cars.filter(c => c === me || !(c.hp <= 0 && c.crashed <= 1)); if (me.hp <= 0) me.crashed = Math.max(me.crashed, 2);
    for (const c of this.cars) { if (c.turbo > 0 || c.star > 0 || c.dashTime > 0) { if (this.time % 3 === 0) c.ghosts.push({ x: c.x, y: c.y, z: 0, angle: c.angle, life: 12, star: c.star > 0, hue: this.time * 12 }); } for (const g of c.ghosts) g.life--; c.ghosts = c.ghosts.filter(g => g.life > 0); }
    G.trails.update(this); G.fx.update();
  };
  G.Arena = Arena; G.arenaSees = sees; G.arenaFlow = flow;
})(window.GAME);
