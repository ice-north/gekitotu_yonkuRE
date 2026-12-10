// src/race/race.js - 1レースの進行（レースとバトルを同じフレームで回す）
(function (G) {
  const R = G.RULES;

  // opts: { course: 番号, courseData?: コース定義, humans: [{ car, color, player }], ais?, free? }
  // free（フリーラン）：CPUなし・終わらない・ラップタイムを記録
  function Race(opts) {
    this.free = !!opts.free;
    this.courseIdx = opts.course;
    this.course = opts.courseData || G.COURSES[opts.course];
    this.track = new G.Track(this.course);
    this.time = 0;
    this.countdown = this.free ? 60 : R.countdown;
    this.cars = [];
    this.oils = [];
    this.bombs = [];
    this.hitCd = {};
    this.koFeed = [];
    this.endAt = null;
    this.over = false;
    G.fx.clear();
    G.trails.init();

    // 参加車：人間＋CPU（opts.ais があればその顔ぶれ。グランプリは毎戦同じライバル）
    const humans = opts.humans.map(h => G.createCar(h.car, h.color, { human: true, player: h.player, stats: h.stats, perks: h.perks, carry: h.carry, startSpecial: h.startSpecial }));
    const roster = this.free ? [] : opts.ais || G.pickRivals(opts.humans.map(h => h.car), R.totalCars - humans.length);
    const ais = roster.map(r => {
      const car = G.createCar(r.car, r.color, { stats: r.stats });
      G.ai.init(car);
      if (r.skill) car.ai.skill = r.skill;          // キャリアの上位リーグはCPUの腕も上がる
      return car;
    });
    // グリッド：人間は中団スタート（前を抜き、後ろから狙われる）
    const order = ais.slice(0, 2).concat(humans, ais.slice(2));
    order.forEach((c, i) => {
      const s = this.track.gridSlot(i);
      c.x = s.x; c.y = s.y; c.angle = s.angle; c.trackIdx = s.idx; c.prog = s.prog;
    });
    this.cars = humans.concat(ais);
    for (const c of humans) { c.lapStart = this.countdown; c.lapTimes = []; c.bestLap = null; c.lapSeen = 0; }
    this.updateRanks();
  }
  const P = Race.prototype;

  P.update = function () {
    if (this.over) return;
    // ヒットストップ：強い体当たり・KOの瞬間はゲームを数フレーム止める（エフェクトだけ動かす）
    if (this.hitStop > 0) { this.hitStop--; G.fx.update(); return; }
    this.time++;
    if (this.countdown > 0) {
      this.countdown--;
      // スタートブースター：GO! の瞬間に短いターボ
      if (this.countdown === 0) for (const c of this.cars) if (c.perks.launch) c.turbo = Math.max(c.turbo, c.perks.launch);
    }

    for (const c of this.cars) {
      if (c.human) { if (!c.remote) G.readHumanCtrl(c); }   // remote＝オンラインの相手（操作は通信で届く）
      else G.ai.think(c, this);
    }
    for (const c of this.cars) {
      if (this.countdown <= 0 && !c.finished && c.crashed <= 0) {
        G.trySpecial(c);
        G.tryDash(c);
        G.items.use(this, c);
      }
      G.stepCar(c, this);
    }
    G.battle.collide(this);
    G.battle.hazards(this);
    G.items.pickups(this);
    G.items.update(this);
    G.battle.updateCrashed(this);
    G.trails.update(this);

    if (this.free) { this.updateLaps(); this.updateRanks(); G.fx.update(); return; }

    // ゴール判定
    const goal = this.track.laps * this.track.L;
    for (const c of this.cars) {
      if (!c.finished && c.crashed <= 0 && c.prog >= goal) {
        c.finished = true;
        c.finishTime = this.time;
        G.fx.text(c.x, c.y - 30, "GOAL!", G.FC.CYAN);
        this.endBy(this.time + R.finishGrace);
      }
    }
    this.updateRanks();

    // 終了：全員ゴール／人間が全員ゴール（2秒後）／1位ゴールから猶予切れ
    const humans = this.cars.filter(c => c.human);
    if (humans.length && humans.every(c => c.finished)) this.endBy(this.time + 120);
    if (this.cars.every(c => c.finished) || (this.endAt != null && this.time >= this.endAt)) this.over = true;
    G.fx.update();
  };

  // ===== フリーラン用 =====
  // 1周するごとにラップタイムを記録（ベストも）
  P.updateLaps = function () {
    for (const c of this.cars) {
      if (!c.human) continue;
      const lap = Math.floor(c.prog / this.track.L);   // スタート前（prog<0）は -1 → 最初のスタート線通過は数えない
      if (lap > c.lapSeen) {
        const t = this.time - c.lapStart;
        c.lapTimes.push(t);
        if (c.bestLap == null || t < c.bestLap) c.bestLap = t;
        c.lapStart = this.time;
        const best = c.bestLap === t && c.lapTimes.length > 1;
        G.fx.banner((best ? "NEW BEST!  " : "LAP  ") + (t / 60).toFixed(2), best ? G.FC.YELLOW : G.FC.CYAN);
      }
      c.lapSeen = Math.max(c.lapSeen, lap);
    }
  };
  // スタート地点に戻す
  P.resetCar = function (c) {
    const s = this.track.gridSlot(0);
    Object.assign(c, { x: s.x, y: s.y, angle: s.angle, trackIdx: s.idx, prog: s.prog, trackDist: 0,
      vx: 0, vy: 0, speed: 0, kbx: 0, kby: 0, spin: 0, air: 0, crashed: 0, hp: R.maxHp, lapStart: this.time, lapSeen: 0 });
    Object.assign(c.body, { roll: 0, vRoll: 0, pitch: 0, vPitch: 0, heave: 0, vHeave: 0, z: 0 });
    c.trail = [];
  };
  // ダミー車（CPU）を1台、自車の少し前に出す／全部消す
  P.toggleDummy = function () {
    const dummies = this.cars.filter(c => !c.human);
    if (dummies.length) { this.cars = this.cars.filter(c => c.human); return false; }
    const me = this.cars[0], r = G.pickRivals([me.carIdx], 1)[0];
    const d = G.createCar(r.car, r.color, {});
    G.ai.init(d);
    const idx = (me.trackIdx + 25) % this.track.L, o = this.track.offsetPoint(idx, 0.3);
    Object.assign(d, { x: o.x, y: o.y, angle: o.angle, trackIdx: idx, prog: me.prog + 25, invincible: 0 });
    this.cars.push(d);
    return true;
  };

  // 終了時刻を（早いほうへ）設定
  P.endBy = function (t) {
    this.endAt = this.endAt == null ? t : Math.min(this.endAt, t);
  };

  // 順位：ゴール済み（タイム順）→ 進んだ距離順
  P.rankings = function () {
    return this.cars.slice().sort((a, b) => {
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      if (a.finished) return a.finishTime - b.finishTime;
      return b.prog - a.prog;
    });
  };
  P.updateRanks = function () {
    this.rankings().forEach((c, i) => {
      c.rank = i;
      // CPUのラバーバンド：後ろほど少し速く（常に接戦）
      if (!c.human) c.rubber = 0.97 + Math.min(i, 5) * 0.025;
    });
  };

  P.log = function (by, victim) {
    this.koFeed.push({ time: this.time, by, victim });
    if (this.koFeed.length > 4) this.koFeed.shift();
  };

  // 結果（順位pt＋KOボーナス）
  P.results = function () {
    return this.rankings().map((c, i) => ({
      car: c, rank: i,
      time: c.finished ? c.finishTime : null,
      kos: c.kos, crashes: c.crashes,
      racePts: G.RACE_POINTS[i] || 0,
      koPts: c.kos * G.KO_POINTS,
      points: (G.RACE_POINTS[i] || 0) + c.kos * G.KO_POINTS,
    }));
  };

  // CPUの顔ぶれを選ぶ（人間と車種がかぶらない）
  G.pickRivals = function (exclude, count) {
    const used = exclude.slice(), list = [];
    while (list.length < count) {
      let ci;
      do { ci = Math.floor(Math.random() * G.CARS.length); } while (used.includes(ci));
      used.push(ci);
      list.push({ car: ci, color: Math.floor(Math.random() * G.BODY_COLORS.length) });
    }
    return list;
  };

  G.Race = Race;
})(window.GAME);
