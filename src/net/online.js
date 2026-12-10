// src/net/online.js - オンライン対戦の進行（ロビー・レースの同期）
// ・ホスト：ふつうにレースを計算し、2フレームごとに「状態（スナップショット）」と「出たエフェクト」を送る。
//           参加者の車は、参加者から届いた操作で動かす
// ・参加者：自分では計算しない。届いた状態を少し遅らせて補間して表示し（なめらかに見せる）、
//           エフェクトは同じものを再生する。タイヤ跡・粉・煙は手元で作る
(function (G) {
  const net = G.net;
  const MAX_PLAYERS = 6;
  const SNAP_EVERY = 2;        // 30回/秒
  const DELAY = 5;             // 参加者側の表示の遅れ（フレーム）。補間のための余裕
  G.NET_COLORS = ["#e83030", "#3070e8", "#30c060", "#f0c020", "#b050e0", "#20c0c0"];

  const online = {
    players: [],               // ロビーの顔ぶれ [{ id, car, color, slot }]（先頭がホスト）
    course: 0,
    inLobby: false,
    message: "",               // 画面に出すお知らせ（だれかが抜けた など）
    messageT: 0,
    get isHost() { return net.role === "host"; },
    get active() { return !!net.role; },

    // ===== ロビー =====
    create() {
      const p = G.session.players[0];
      this.players = [{ id: "host", car: p.car, color: p.color, slot: 0 }];
      this.course = G.session.course || 0;
      net.host();
    },
    join(code) {
      this.players = [];
      net.join(code);
    },
    leave() {
      net.close();
      this.players = []; this.inLobby = false;
    },
    notice(text) { this.message = text; this.messageT = 240; },
    freeSlot() {
      for (let s = 0; s < MAX_PLAYERS; s++) if (!this.players.some(p => p.slot === s)) return s;
      return -1;
    },
    broadcastLobby() {
      net.send({ t: "lobby", players: this.players, course: this.course });
    },
    setCourse(ci) {
      this.course = ci;
      this.broadcastLobby();
    },
    // ホスト：レース開始（空いた枠はCPU）
    start() {
      const cars = this.players.map(p => p.car);
      const ais = G.pickRivals(cars, G.RULES.totalCars - this.players.length);
      const msg = { t: "start", course: this.course, humans: this.players, ais };
      net.send(msg);
      this.enterRace(msg);
    },
    enterRace(msg) {
      this.inLobby = false;
      G.scene.go("netRace", msg);
    },

    // ===== 受信 =====
    onMessage(msg, from) {
      if (this.isHost) {
        if (msg.t === "hello") {
          const slot = this.freeSlot();
          const scene = G.scene.current();
          if (slot < 0 || !(scene && scene.name === "online")) {   // 満員・レース中は入れない
            net.send({ t: "full", reason: slot < 0 ? "まんいんです" : "レース中です。おわるまで まってね" }, from);
            setTimeout(() => net.drop(from), 300);
            return;
          }
          this.players.push({ id: from, car: msg.car, color: msg.color, slot });
          this.notice(`${slot + 1}P が さんかしました`);
          this.broadcastLobby();
        } else if (msg.t === "i" && this.race) {
          this.inputs[from] = msg;
        }
        return;
      }
      // 参加者
      if (msg.t === "lobby") {
        this.players = msg.players; this.course = msg.course;
        const scene = G.scene.current();
        if (!scene || scene.name !== "online") G.scene.go("online", { lobby: true });
      } else if (msg.t === "start") {
        this.enterRace(msg);
      } else if (msg.t === "s" && this.race) {
        this.snaps.push(msg);
        if (this.snaps.length > 30) this.snaps.shift();
      } else if (msg.t === "full") {
        net.fail(msg.reason);
      }
    },
    onJoin(id) {
      if (!this.isHost) {
        const p = G.session.players[0];
        net.send({ t: "hello", car: p.car, color: p.color });
      }
    },
    onLeave(id) {
      const p = this.players.find(q => q.id === id);
      if (!p) return;
      this.players = this.players.filter(q => q.id !== id);
      this.notice(`${p.slot + 1}P が ぬけました`);
      // レース中なら、その車はCPUに交代
      if (this.race) {
        const c = this.race.cars.find(k => k.remote === id);
        if (c) { c.remote = null; c.human = false; G.ai.init(c); }
      }
      if (this.isHost) this.broadcastLobby();
    },

    // ===== レース =====
    race: null, inputs: {}, snaps: [], seq: 0, play: 0, fxQueue: [], myCar: null,
    lastApplied: -1,

    // 両方：同じ顔ぶれ・同じ並びでレースを作る
    buildRace(msg) {
      const me = this.isHost ? "host" : net.myId;
      const humans = msg.humans.map(h => ({ car: h.car, color: h.color, player: h.id === me ? 0 : -1 }));
      const race = new G.Race({ course: msg.course, humans, ais: msg.ais });
      msg.humans.forEach((h, i) => {
        const c = race.cars[i];
        c.netSlot = h.slot;
        c.label = (h.slot + 1) + "P";
        if (h.id !== me) c.remote = h.id;
        else this.myCar = c;
      });
      this.race = race; this.inputs = {}; this.snaps = []; this.seq = 0; this.play = -1; this.lastApplied = -1;
      this.lastCounts = {};
      return race;
    },

    // ホスト：1フレーム進める
    hostStep() {
      const race = this.race;
      // 参加者の操作を車へ（アイテム等は「押した回数」が増えたら1回だけ）
      for (const c of race.cars) {
        if (!c.remote) continue;
        const m = this.inputs[c.remote];
        const k = this.lastCounts[c.remote] || (this.lastCounts[c.remote] = { i: m ? m.i : 0, p: m ? m.p : 0, d: m ? m.d : 0 });
        const ctl = c.ctrl;
        ctl.accel = !!(m && m.a); ctl.brake = !!(m && m.b); ctl.steer = m ? m.s : 0;
        ctl.item = !!(m && m.i > k.i); ctl.special = !!(m && m.p > k.p); ctl.dash = !!(m && m.d > k.d);
        if (m) { k.i = m.i; k.p = m.p; k.d = m.d; }
      }
      rec = this.fxQueue;
      race.update();
      rec = null;
      this.seq++;
      if (this.seq % SNAP_EVERY === 0) {
        net.send(encode(race, this.seq, this.fxQueue));
        this.fxQueue = [];
      }
    },

    // 参加者：自分の操作をホストへ送る（毎フレーム）
    counts: { i: 0, p: 0, d: 0 },
    sendInput() {
      const I = G.input, k = this.counts;
      if (I.pressed(0, "item")) k.i++;
      if (I.pressed(0, "special")) k.p++;
      if (I.pressed(0, "dash")) k.d++;
      net.send({ t: "i", a: I.held(0, "accel") ? 1 : 0, b: I.held(0, "brake") ? 1 : 0,
        s: (I.held(0, "right") ? 1 : 0) - (I.held(0, "left") ? 1 : 0), i: k.i, p: k.p, d: k.d });
    },

    // 参加者：表示する時刻を進め、前後のスナップショットを補間して反映
    guestStep() {
      const race = this.race, snaps = this.snaps;
      if (!snaps.length) return false;
      const newest = snaps[snaps.length - 1].q;
      if (this.play < 0 || this.play < newest - DELAY * 3 || this.play > newest) this.play = newest - DELAY;  // 遅れすぎ・進みすぎは合わせ直す
      else this.play++;
      let a = snaps[0], b = null;
      for (const s of snaps) { if (s.q <= this.play) a = s; else { b = s; break; } }
      // 通りすぎたスナップショットのエフェクトを再生
      for (const s of snaps) {
        if (s.q > this.lastApplied && s.q <= this.play) { replayFx(race, s.fx); this.lastApplied = s.q; }
      }
      const k = b ? Math.min(1, Math.max(0, (this.play - a.q) / (b.q - a.q))) : 0;
      apply(race, a, b, k);
      G.trails.update(race);
      G.fx.update();
      return true;
    },
  };

  // ===== エフェクトの記録（ホスト）と再生（参加者） =====
  let rec = null, depth = 0;
  const NO_REC = { update: 1, draw: 1, clear: 1, drawOverlay: 1, speedLine: 1 };
  for (const name in G.fx) {
    const fn = G.fx[name];
    if (typeof fn !== "function" || NO_REC[name]) continue;
    G.fx[name] = function (...args) {
      // エフェクトの中から呼ばれた別のエフェクト（landRing → dust など）は記録しない（再生で二重になるため）
      if (rec && depth === 0) rec.push([name, args.map(packArg)]);
      depth++;
      try { return fn.apply(this, args); } finally { depth--; }
    };
  }
  const shake = G.cam.shake;
  G.cam.shake = function (m) {
    if (rec) rec.push(["_shake", [m]]);
    return shake.call(this, m);
  };
  function packArg(a) {
    if (a && typeof a === "object" && a.ctrl && online.race) return { _c: online.race.cars.indexOf(a) };
    if (typeof a === "number") return Math.round(a * 100) / 100;
    return a;
  }
  function replayFx(race, list) {
    if (!list) return;
    for (const [name, args] of list) {
      const real = args.map(a => (a && typeof a === "object" && a._c != null) ? race.cars[a._c] : a);
      if (name === "_shake") { shake.call(G.cam, real[0] * 0.6); continue; }   // ほかの人の揺れは弱めに
      if (G.fx[name]) G.fx[name](...real);
    }
  }

  // ===== スナップショット =====
  const NUM = ["x", "y", "angle", "speed", "vx", "vy", "kbx", "kby", "spin", "hp", "crashed", "invincible", "air", "airMax",
    "prog", "trackIdx", "trackDist", "finishTime", "rank", "kos", "crashes", "special", "specialTime", "turbo", "star",
    "dashTime", "dashCd", "dashCharges", "slip", "wobble", "jumpSkew"];
  const LERP = { x: 1, y: 1, prog: 1, trackDist: 1 };   // 補間するもの（角度は別扱い）
  const r2 = (v) => Math.round(v * 100) / 100;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const idx = (race, c) => (c ? race.cars.indexOf(c) : -1);

  function encode(race, seq, fx) {
    return {
      t: "s", q: seq, tm: race.time, cd: race.countdown, ov: race.over ? 1 : 0, hs: race.hitStop || 0,
      cars: race.cars.map(c => [
        NUM.map(k => (k === "x" || k === "y" || k === "prog") ? r2(c[k] || 0) : r3(c[k] || 0)),
        (c.finished ? 1 : 0) | (c.rebound ? 2 : 0) | (c.ctrl.accel ? 4 : 0) | (c.ctrl.brake ? 8 : 0) | (c.human ? 16 : 0),
        c.item || 0, r2(c.ctrl.steer), [r3(c.body.roll), r3(c.body.pitch), r3(c.body.heave), r3(c.body.z)],
      ]),
      rk: race.track.rocks.map(r => [r.broken ? 1 : 0, r2(r.hp), r.hitAt || -99, r2(r.appear == null ? 1 : r.appear)]),
      bx: race.track.boxes.map(b => b.respawn),
      bm: race.bombs.map(b => [r2(b.x), r2(b.y), b.level, b.fly, b.fuse]),
      ol: race.oils.map(o => [r2(o.x), r2(o.y), o.level, o.ttl]),
      kf: race.koFeed.map(e => [e.time, idx(race, e.by), idx(race, e.victim)]),
      fx,
    };
  }

  function lerpAngle(a, b, k) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
  }

  function apply(race, a, b, k) {
    race.time = Math.round(a.tm + (b ? (b.tm - a.tm) * k : 0));
    race.countdown = a.cd; race.over = !!a.ov; race.hitStop = a.hs;
    race.cars.forEach((c, i) => {
      const A = a.cars[i], B = b ? b.cars[i] : null;
      if (!A) return;
      NUM.forEach((key, j) => {
        c[key] = (B && LERP[key] && Math.abs(B[0][j] - A[0][j]) < 80) ? A[0][j] + (B[0][j] - A[0][j]) * k : A[0][j];
      });
      if (B) c.angle = lerpAngle(A[0][2], B[0][2], k);
      const f = A[1];
      c.finished = !!(f & 1); c.rebound = !!(f & 2); c.ctrl.accel = !!(f & 4); c.ctrl.brake = !!(f & 8);
      if (!(f & 16) && c.human) c.human = false;                // 抜けた人の車はCPU扱いに
      c.item = A[2] || null; c.ctrl.steer = A[3];
      const bA = A[4], bB = B ? B[4] : bA, body = c.body;
      body.roll = bA[0] + (bB[0] - bA[0]) * k; body.pitch = bA[1] + (bB[1] - bA[1]) * k;
      body.heave = bA[2] + (bB[2] - bA[2]) * k; body.z = bA[3] + (bB[3] - bA[3]) * k;
    });
    race.track.rocks.forEach((r, i) => {
      const s = a.rk[i]; if (!s) return;
      r.broken = !!s[0]; r.hp = s[1]; r.hitAt = s[2]; r.appear = s[3];
    });
    race.track.boxes.forEach((bx, i) => { if (a.bx[i] != null) bx.respawn = a.bx[i]; });
    race.bombs = a.bm.map(s => ({ x: s[0], y: s[1], level: s[2], fly: s[3], fuse: s[4] }));
    race.oils = a.ol.map(s => ({ x: s[0], y: s[1], level: s[2], ttl: s[3] }));
    race.koFeed = a.kf.map(s => ({ time: s[0], by: race.cars[s[1]] || null, victim: race.cars[s[2]] || null }));
  }

  net.on("message", (m, from) => online.onMessage(m, from));
  net.on("join", (id) => online.onJoin(id));
  net.on("ready", () => online.onJoin());
  net.on("leave", (id) => online.onLeave(id));

  G.online = online;
})(window.GAME);
