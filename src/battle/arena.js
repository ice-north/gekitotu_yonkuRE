// src/battle/arena.js - バトルモードの中身（マップ・当たり・敵の出現・アイテム・勝ち負け）。描画は src/render/arena.js
// ひとつの広いマップを自由に走り、体当たりで50台の敵を全部こわす。戦場にいる敵は同時に4台まで
(function (G) {
  const T = 40, W = 64, H = 48, R = G.RULES;
  const A = G.ARENA = { T, W, H, TOTAL: 50, ACTIVE: 4, ZOOM: 1.8, CAR_R: 12 };

  // ===== マップ：マス単位の置き物 [x, y, 幅, 高さ] と、路面 [中心x, 中心y, 半径x, 半径y] =====
  const MAP = {
    walls: [
      [0, 0, 64, 1], [0, 47, 64, 1], [0, 1, 1, 46], [63, 1, 1, 46],                                                   // 外がわ
      [27, 20, 4, 1], [33, 20, 4, 1], [27, 27, 4, 1], [33, 27, 4, 1], [26, 20, 1, 3], [26, 25, 1, 3], [37, 20, 1, 3], [37, 25, 1, 3],   // まんなかのとりで
      [8, 8, 6, 1], [8, 9, 1, 5], [50, 8, 6, 1], [55, 9, 1, 5], [8, 39, 6, 1], [8, 34, 1, 5], [50, 39, 6, 1], [55, 34, 1, 5],           // 四すみのかこい
      [18, 14, 2, 2], [44, 14, 2, 2], [18, 32, 2, 2], [44, 32, 2, 2], [31, 8, 2, 2], [31, 38, 2, 2], [12, 23, 2, 2], [50, 23, 2, 2],    // 柱
      [20, 20, 1, 8], [43, 20, 1, 8], [24, 13, 6, 1], [34, 13, 6, 1], [24, 34, 6, 1], [34, 34, 6, 1],                                  // 長い壁
      [14, 18, 3, 1], [47, 18, 3, 1], [14, 29, 3, 1], [47, 29, 3, 1], [22, 5, 1, 4], [41, 5, 1, 4], [22, 39, 1, 4], [41, 39, 1, 4],
    ],
    surf: [["offroad", 11, 23, 5, 7], ["ice", 53, 24, 5.5, 7], ["offroad", 32, 42, 9, 3.2], ["ice", 32, 5, 8, 2.8]],
    rocks: 46,
  };
  const px = (v) => v * T;

  // stepCar・battle から見た「コース」。レースのコースと同じ呼び方をそろえてある
  function makeTrack() {
    const solid = new Uint8Array(W * H), blocks = MAP.walls.map(([x, y, w, h]) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[j * W + i] = 1; return { x: px(x), y: px(y), w: px(w), h: px(h) }; });
    let sd = 4711; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, rocks = [];
    for (let k = 0; k < 900 && rocks.length < MAP.rocks; k++) { const x = px(2 + r() * (W - 4)), y = px(2 + r() * (H - 4)); if (Math.hypot(x - px(32), y - px(24)) < 170 || blocks.some(b => x > b.x - 44 && x < b.x + b.w + 44 && y > b.y - 44 && y < b.y + b.h + 44) || rocks.some(q => Math.hypot(q.x - x, q.y - y) < (k % 3 ? 30 : 90))) continue; rocks.push({ x, y, level: 0, r: 15, hp: 2, maxHp: 2, broken: false, appear: 1, hitAt: -99, respawnAt: 0 }); }
    const t = {
      solid, blocks, rocks, boxes: [], pts: [{ x: 0, y: 0 }], L: 1, laps: 1, name: "BATTLE",
      surface(c) { if (c.air > 0) return "air"; for (const [k, x, y, a, b] of MAP.surf) if (((c.x / T - x) / a) ** 2 + ((c.y / T - y) / b) ** 2 < 1) return k; return "road"; },
      locate: () => ({ jump: false, bumps: false }), dir: () => 0, level: () => 0, sameLane: () => true,
      isSolid: (x, y) => { const i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 || j < 0 || i >= W || j >= H || solid[j * W + i] === 1; },
      // 壁：いちばん近い面から押し出す。壁へ向かっていた速さを返す
      resolveWall(c) {
        const q = A.CAR_R; let hit = 0; c.wallN = null;
        for (const b of blocks) { const nx = Math.max(b.x, Math.min(b.x + b.w, c.x)), ny = Math.max(b.y, Math.min(b.y + b.h, c.y)); let dx = c.x - nx, dy = c.y - ny, d = Math.hypot(dx, dy); if (d >= q) continue;
          if (d < 0.001) { const s = [[c.x - b.x, -1, 0], [b.x + b.w - c.x, 1, 0], [c.y - b.y, 0, -1], [b.y + b.h - c.y, 0, 1]].sort((m, n) => m[0] - n[0])[0]; c.x += s[1] * (s[0] + q); c.y += s[2] * (s[0] + q); dx = s[1]; dy = s[2]; d = 1; } else { c.x += dx / d * (q - d); c.y += dy / d * (q - d); }
          const vx = dx / d, vy = dy / d, v = -(c.vx * vx + c.vy * vy); if (v > 0) { c.vx += vx * v * 1.25; c.vy += vy * v * 1.25; const k = -(c.kbx * vx + c.kby * vy); if (k > 0) { c.kbx += vx * k * 1.5; c.kby += vy * k * 1.5; } if (v > hit) { hit = v; c.wallN = [vx, vy]; } } }
        if (hit > 0.3) { const head = Math.max(0, -(Math.cos(c.angle) * c.wallN[0] + Math.sin(c.angle) * c.wallN[1])); c.speed *= 1 - 0.5 * head * Math.min(1, hit / 2); if (hit > 1) G.fx.sparks(c.x - c.wallN[0] * q, c.y - c.wallN[1] * q, 0.5); }
        c.wallHit = hit; return 0;
      },
    };
    return t;
  }

  // 自分までの道のりを、マスごとに数えた地図（敵が壁をよけて追ってくるのに使う）
  function flow(t, x, y, out) { out.fill(9999); const q = [Math.floor(y / T) * W + Math.floor(x / T)]; out[q[0]] = 0; for (let i = 0; i < q.length; i++) { const c = q[i], d = out[c] + 1; for (const o of [1, -1, W, -W]) { const n = c + o; if (n >= 0 && n < W * H && !t.solid[n] && out[n] > d) { out[n] = d; q.push(n); } } } return out; }
  function sees(t, a, b) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 16); for (let i = 1; i < n; i++) if (t.isSolid(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; }
  const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

  function Arena(o) {
    this.track = makeTrack(); this.time = 0; this.countdown = 120; this.hitStop = 0; this.hitCd = {}; this.oils = []; this.bombs = []; this.drops = []; this.boom = [];
    this.made = this.dead = o.from || 0; this.score = o.score || 0; this.startTime = o.time || 0; this.view = { w: G.W / A.ZOOM, h: G.H / A.ZOOM }; this.state = "play"; this.overT = 0; this.combo = 0; this.comboT = 0;
    const me = this.me = G.createCar(o.car, o.color, { human: true, player: 0 }); Object.assign(me, { x: px(32), y: px(24), angle: -Math.PI / 2, tough: 1, power: 1, rubber: 1.18 }); this.cars = [me]; this.map = flow(this.track, me.x, me.y, new Int16Array(W * H)); this.nextIn = 0; this.itemIn = 900;
  }
  const P = Arena.prototype;
  P.log = function () {};
  Object.defineProperty(P, "left", { get() { return A.TOTAL - this.dead; } });
  P.enemies = function () { return this.cars.filter(c => c !== this.me && c.crashed <= 0); };
  P.inView = function (c, m) { return Math.abs(c.x - this.me.x) < this.view.w / 2 + (m || 0) && Math.abs(c.y - this.me.y) < this.view.h / 2 + (m || 0); };

  // 敵を1台、画面の外の道に出す。10台ごとに強くなり、10台目は隊長車
  P.spawn = function () {
    const n = this.made, lv = Math.floor(n / 10), boss = n % 10 === 9, me = this.me; let best = null;
    for (let k = 0; k < 60; k++) { const i = 2 + Math.floor(Math.random() * (W - 4)), j = 2 + Math.floor(Math.random() * (H - 4)), x = px(i + 0.5), y = px(j + 0.5), d = this.map[j * W + i]; if (this.track.solid[j * W + i] || d > 900 || d < 9 || this.inView({ x, y }, 50) || this.track.rocks.some(r => !r.broken && Math.hypot(r.x - x, r.y - y) < 40) || this.cars.some(c => Math.hypot(c.x - x, c.y - y) < 90)) continue; const s = Math.abs(d - 15); if (!best || s < best.s) best = { x, y, s }; }
    if (!best) return; let car; do { car = Math.floor(Math.random() * G.CARS.length); } while (car === me.carIdx);
    const c = G.createCar(car, (me.colorIdx + 1 + Math.floor(Math.random() * (G.BODY_COLORS.length - 1))) % G.BODY_COLORS.length, {});
    Object.assign(c, { x: best.x, y: best.y, angle: Math.atan2(me.y - best.y, me.x - best.x), invincible: 0, boss, lv, tough: (1.0 + lv * 0.17) * (boss ? 2.4 : 1), power: (0.55 + lv * 0.09) * (boss ? 1.35 : 1), rubber: 0.84 + lv * 0.045 + (boss ? 0.05 : 0), brain: { back: 0, stuck: 0, born: this.time, sly: Math.random(), side: Math.random() < 0.5 ? 1 : -1, seen: false } });
    this.cars.push(c); this.made++; if (boss) G.fx.banner("つよい隊長車が あらわれた！", G.FC.RED);
  };

  // ===== 敵の考え：見つけるまでは近づいてきて、見えたら体当たり。当てたらいったん離れて、また来る =====
  P.think = function (c) {
    const b = c.brain, me = this.me, o = c.ctrl, t = this.track; o.dash = o.item = o.special = false; o.brake = false; o.accel = true;
    if (b.back > 0) { b.back--; o.accel = false; o.brake = true; o.steer = b.side; if (b.back === 0) b.side = -b.side; return; }
    if (Math.abs(c.speed) < 0.35 && this.time - b.born > 40) { if (++b.stuck > 26) { b.stuck = 0; b.back = 34; } } else b.stuck = Math.max(0, b.stuck - 1);
    const d = Math.hypot(me.x - c.x, me.y - c.y), see = d < 460 && me.crashed <= 0 && sees(t, c, me); if (see && !b.seen) { b.seen = true; if (this.inView(c)) G.fx.text(c.x, c.y - 34, "!", G.FC.RED); }
    let tx, ty;
    if (b.away > 0) { b.away--; tx = c.x + (c.x - me.x) + b.side * (me.y - c.y); ty = c.y + (c.y - me.y) - b.side * (me.x - c.x); }        // 離れて勢いをつける
    else if (see) { const lead = Math.min(26, d / 5) * (0.35 + c.lv * 0.14); tx = me.x + me.vx * lead; ty = me.y + me.vy * lead; if (b.sly < 0.45 && d > 110) { const s = Math.sign(Math.cos(me.angle) * (c.y - me.y) - Math.sin(me.angle) * (c.x - me.x)) || 1; tx += -Math.sin(me.angle) * s * 70; ty += Math.cos(me.angle) * s * 70; } }     // ずるい車は、よこへ回りこむ
    else { let i = Math.floor(c.x / T), j = Math.floor(c.y / T); for (let k = 0; k < 2; k++) { let bi = i, bj = j, m = this.map[j * W + i]; for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = this.map[(j + e) * W + i + a]; if (v < m) { m = v; bi = i + a; bj = j + e; } } i = bi; j = bj; } tx = px(i + 0.5); ty = px(j + 0.5); }
    let want = Math.atan2(ty - c.y, tx - c.x);
    // 岩と壁をよける：行きたい向きから少しずつずらして、空いている向きを選ぶ
    const free = (a) => { for (const l of [22, 42, 62]) { const x = c.x + Math.cos(a) * l, y = c.y + Math.sin(a) * l; if (t.isSolid(x, y)) return false; for (const r of t.rocks) if (!r.broken && (r.x - x) ** 2 + (r.y - y) ** 2 < 650) return false; } return true; };
    if (!(see && d < 75)) for (const s of [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.8, -1.8]) if (free(want + s)) { want += s; break; }
    const e = wrap(want - c.angle); o.steer = Math.abs(e) < 0.07 ? 0 : Math.sign(e); if (Math.abs(e) > 1.5 && c.speed > c.maxSpeed * 0.55) { o.accel = false; o.brake = true; }
    if (see && d < 105 && Math.abs(e) < 0.24 && Math.random() < 0.014 + c.lv * 0.009) o.dash = true;
  };

  // ===== 体当たり：正面で当てた側が強い。よこ・うしろに当てられると痛い =====
  P.collide = function () {
    const C = this.cars, q = A.CAR_R * 2 - 1;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
      const a = C[i], b = C[j]; if (a.crashed > 0 || b.crashed > 0) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= q || d < 0.001) continue;
      const nx = dx / d, ny = dy / d, ma = 6 + a.durability * 0.5 + (a.boss ? 6 : 0), mb = 6 + b.durability * 0.5 + (b.boss ? 6 : 0), sm = ma + mb, ov = q - d;
      a.x -= nx * ov * mb / sm; a.y -= ny * ov * mb / sm; b.x += nx * ov * ma / sm; b.y += ny * ov * ma / sm;
      const va = Math.max(0, a.vx * nx + a.vy * ny), vb = Math.max(0, -(b.vx * nx + b.vy * ny)), cl = Math.min(5, va + vb); if (cl < 0.5) continue;
      const fa = Math.cos(a.angle) * nx + Math.sin(a.angle) * ny, fb = -(Math.cos(b.angle) * nx + Math.sin(b.angle) * ny), dash = a.dashTime > 0 || b.dashTime > 0, imp = (cl * 0.75 + 0.5) * (dash ? 1.5 : 1);     // fa,fb：1＝正面で当てている
      const weak = (c) => 1 + 0.35 * (1 - c.hp / R.maxHp);                                                        // 弱った車ほど遠くへはじける
      a.kbx -= nx * imp * mb / sm * 2 * weak(a); a.kby -= ny * imp * mb / sm * 2 * weak(a); b.kbx += nx * imp * ma / sm * 2 * weak(b); b.kby += ny * imp * ma / sm * 2 * weak(b); a.speed *= 0.8; b.speed *= 0.8; for (const c of [a, b]) { const k = Math.hypot(c.kbx, c.kby), m = c.human ? 3.2 : 5.5; if (k > m) { c.kbx *= m / k; c.kby *= m / k; } }
      const hx = (a.x + b.x) / 2, hy = (a.y + b.y) / 2; G.fx.sparks(hx, hy, Math.min(2.5, cl / 1.5) * (dash ? 1.4 : 1)); G.shakeBody(a, -nx, -ny, cl * 1.4); G.shakeBody(b, nx, ny, cl * 1.4); if ((a.human || b.human) && cl > 2) G.cam.shake(Math.min(5, cl));
      for (const [c, o] of [[a, b], [b, a]]) { if (c.brain && (o.human || Math.random() < 0.5)) { c.brain.away = 26 + Math.random() * 30; if (Math.random() < 0.5) c.brain.side *= -1; } }
      const key = Math.min(a.id, b.id) + "_" + Math.max(a.id, b.id); if ((this.hitCd[key] || 0) > this.time) continue; this.hitCd[key] = this.time + 14;
      const mul = (c) => (c.star > 0 ? 3 : c.specialTime > 0 ? 2 : c.turbo > 0 ? 1.3 : 1) * (c.dashTime > 0 ? 1.35 : 1), hit = (at, v, fA, fV) => cl * 11.5 * (0.35 + 0.65 * Math.max(0, fA)) * (fV > 0.6 ? 0.8 : 1.3) * mul(at) * at.power * (1 + at.attack * 0.07) / (1 + v.durability * 0.07) / v.tough;
      let db = hit(a, b, fa, fb), da = hit(b, a, fb, fa); if (a.human) da *= 0.2; else if (b.human) db *= 0.2; else { da *= 0.35; db *= 0.35; }                              // 自分は打たれ強い。敵どうしの同士討ちは軽い
      if (a.human && fa < 0.3) db *= 0.4; if (b.human && fb < 0.3) da *= 0.4;
      for (const [v, m, at, s] of [[b, db, a, 1], [a, da, b, -1]]) { if (m > 7 && Math.abs(v.spin) < 0.1) v.spin += Math.sign(Math.cos(v.angle) * ny * s - Math.sin(v.angle) * nx * s || 1) * Math.min(0.24, m * 0.007); this.hurt(v, Math.min(m, at.star > 0 ? 200 : at.human ? 75 : 30), at, hx, hy); }
    }
  };
  P.hurt = function (v, d, by, x, y, why) {
    if (d < 1 || v.crashed > 0 || v.invincible > 0 || v.star > 0) return; if (v.human) { if (this.time < (v.safeAt || 0)) return; v.safeAt = this.time + 34; d = Math.min(d, 16); }      // 自分は続けざまには減らない if (this.inView(v, 60)) { G.fx.damage(x, y - 12, d); if (d > 6) G.fx.debris(x, y, G.BODY_COLORS[v.colorIdx].color, d); if (d > 14) G.fx.flash(x, y, 26 + d * 0.5); if (d > 26 && (v.human || by && by.human)) this.hitStop = Math.max(this.hitStop, 4); }
    G.battle.damage(this, v, d, by); if (v.crashed > 0) this.down(v, by, why);
  };
  P.down = function (v, by, why) {
    v.crashed = 46; if (v.human) { this.state = "lose"; this.overT = 0; return; }
    this.dead++; const near = by && by.human; if (near || why === "bomb") { this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 260; const p = (100 + v.lv * 50) * (v.boss ? 5 : 1) * this.combo; this.score += p; G.fx.text(v.x, v.y - 48, (this.combo > 1 ? this.combo + "れんぞく！ " : "") + "+" + p, G.FC.YELLOW); } else this.score += 50;
    if (v.boss) { this.drop(v.x, v.y, "sus"); this.drop(v.x + 26, v.y, "star"); this.me.hp = Math.min(R.maxHp, this.me.hp + 25); } else if (Math.random() < 0.34) this.drop(v.x, v.y, ["sus", "sus", "turbo", "turbo", "star", "bomb"][Math.random() * 6 | 0]);
    if (this.dead >= A.TOTAL) { this.state = "win"; this.overT = 0; G.fx.screenFlash(0.8); } else if (this.left % 10 === 0) G.fx.banner(`のこり ${this.left}台！`, G.FC.CYAN); this.nextIn = Math.max(this.nextIn, 50);
  };
  P.drop = function (x, y, kind) { if (this.track.isSolid(x, y)) { x -= 40; } this.drops.push({ x, y, kind, t: 900 }); };
  P.take = function (k) {
    const m = this.me, I = G.ITEMS[k]; G.fx.boxBreak(m.x, m.y, I.color); G.fx.text(m.x, m.y - 40, k === "bomb" ? "ぜんめつボム！" : I.jp + "！", I.color);
    if (k === "sus") m.hp = Math.min(R.maxHp, m.hp + 35); else if (k === "turbo") m.turbo = 330; else if (k === "star") m.star = 330;
    else if (k === "bomb") { G.fx.screenFlash(0.7); G.cam.shake(9); for (const e of this.enemies()) if (this.inView(e, 20)) { e.invincible = 0; this.hurt(e, e.boss ? 55 : 999, m, e.x, e.y, "bomb"); } }
  };

  P.update = function () {
    if (this.hitStop > 0) { this.hitStop--; G.fx.update(); return; } this.time++; if (this.countdown > 0) this.countdown--; const me = this.me, t = this.track;
    if (this.state === "play") { if (this.time % 12 === 0 && me.crashed <= 0) flow(t, me.x, me.y, this.map); if (this.nextIn > 0) this.nextIn--; else if (this.made < A.TOTAL && this.cars.length - 1 < A.ACTIVE) { this.spawn(); this.nextIn = 34; } if (--this.itemIn <= 0) { this.itemIn = 1100; for (let k = 0; k < 30; k++) { const i = 2 + Math.random() * (W - 4), j = 2 + Math.random() * (H - 4); if (!t.isSolid(px(i), px(j)) && !t.rocks.some(r => Math.hypot(r.x - px(i), r.y - px(j)) < 40)) { this.drops.push({ x: px(i), y: px(j), kind: ["sus", "turbo", "star", "bomb"][Math.random() * 4 | 0], t: 1500 }); break; } } } }
    else this.overT++;
    if (this.comboT > 0) this.comboT--; if (this.auto) this.auto(me, this); else G.readHumanCtrl(me);
    for (const c of this.cars) { if (c.crashed > 0) { c.crashed--; continue; } if (c.brain && this.countdown <= 0) this.think(c); if (this.countdown <= 0) { G.tryDash(c); if (c.human) G.trySpecial(c); } G.stepCar(c, this);
      // はじかれて壁に当たると、追加のダメージ
      if (c.wallHit > 1.5 && this.time - c.lastHitTime < 45 && !(c.slamAt > this.time)) { c.slamAt = this.time + 40; this.hurt(c, Math.min(34, c.wallHit * 8) / c.tough * (c.human ? 0.15 : 1), c.lastHitBy, c.x, c.y); if (!c.human && c.crashed <= 0 && this.inView(c)) G.fx.text(c.x, c.y - 30, "ガン！", "#ffffff"); } }
    this.collide(); const hp = me.hp; G.battle.hazards(this); if (me.hp < hp) me.hp = hp - (hp - me.hp) * 0.25; for (const c of this.cars) if (c.crashed > R.respawnDelay - 2) this.down(c, c.lastHitBy);   // 岩に当たってこわれた車
    if (me.crashed <= 0) for (const o of this.drops) if (Math.hypot(o.x - me.x, o.y - me.y) < 27) { o.t = 0; this.take(o.kind); } for (const o of this.drops) o.t--; this.drops = this.drops.filter(o => o.t > 0);
    this.cars = this.cars.filter(c => c === me || c.crashed > 0 || c.hp > 0); this.cars = this.cars.filter(c => c === me || !(c.hp <= 0 && c.crashed <= 1)); if (me.hp <= 0) me.crashed = Math.max(me.crashed, 2);
    for (const c of this.cars) { if (c.turbo > 0 || c.star > 0 || c.dashTime > 0) { if (this.time % 3 === 0) c.ghosts.push({ x: c.x, y: c.y, z: 0, angle: c.angle, life: 12, star: c.star > 0, hue: this.time * 12 }); } for (const g of c.ghosts) g.life--; c.ghosts = c.ghosts.filter(g => g.life > 0); }
    G.trails.update(this); G.fx.update();
  };
  G.Arena = Arena; G.arenaSees = sees;
})(window.GAME);
