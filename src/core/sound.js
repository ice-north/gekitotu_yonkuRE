// src/core/sound.js - 音。入口・バトル・レースで共通
//   このHTMLと同じ場所に BGM/ と SE/ のフォルダがあれば、その音を使う（手元だけで使う音。リポジトリには入れない）。
//   なければ、オリジナルの曲（songs.js）と、下の合成の効果音を鳴らす。1つのファイルだけ無いときは、その音だけ合成になる
(function (G) {
  // ===== どの場面で、どのファイルを使うか（ちがっていたら、ここを入れかえる）。右の数字は音量をそろえる倍率 =====
  const BGM = {
    title: ["01_title", 0.29], select: ["09_machine select", 0.38], st1: ["02_stage1", 0.3], st2: ["03_stage2", 0.35], st3: ["04_stage3", 0.33], st4: ["05_stage4", 0.38],
    muteki: ["07_muteki", 0.42], bonus: ["06_bonus stage", 0.33], ending: ["ending credits", 0.33], clear: ["08_stage clear", 0.3], over: ["../SE/GAME OVER", 0.33],
  };
  //   3つめは切り分け：at=始まり（秒） len=長さ（秒） r=高さ vary=鳴らすたびに高さを少し変える幅
  const SE = {
    count: ["3.2.1 Start", 0.55], hit: ["collision1", 1], hurt: ["collision2", 1], wall: ["clash", 0.6], destroy: ["Object Destruction", 1], item: ["Item Obtained", 0.36], brake: ["brake", 0.75], score: ["score display", 0.5], fanfare: ["bonus stage clear", 0.4],
    // 決定（ok）とカーソル（cursor）は、手元のファイルがあっても、いつも下の合成音
    // レースで使うのは、合図だけ。ほかは game/core/raceKit.js が作る
    beep: ["3.2.1 Start", 0.55, { len: 0.3 }], go: ["3.2.1 Start", 0.55, { at: 2, len: 1.2 }],
  };
  G.battleSong = (stage) => ["st1", "st2", "st3", "st4", "st2", "st3", "st4"][stage] || "st1";
  // レースの曲：ここの名前で BGM/ に置く。会場の曲が無ければ race（全会場で共通）、それも無ければオリジナルの曲
  const RACE_BGM = { mode: "mode", result: "result", hub: "race_menu", town: "town", garden: "garden", gym: "gym", beach: "beach", snow: "snow", room: "room", site: "site", roof: "roof", festival: "festival", mountain: "mountain", stadium: "stadium", win: "win", goal: "goal" };
  // 町の曲：この名前の曲があれば使う（拡張子は問わない）。置き場所は BGM/ でも BGM_RC/ でもよい。無ければ BGM/town、それも無ければゲームに入っている曲、最後にオリジナルの曲
  const TOWN = G.TOWN_BGM = "A_Small_Town,_A_Great_Journey";
  const LOOP_AT = 168, CROSS = 2.5;                 // 手元の曲は3分で小さくなって終わるので、その前に頭と重ねてつなぐ

  // ===== 音量（0〜10）と消音。2本のゲームで共通 =====
  const KEY = "gekitotu.sound", int = (v, d) => Number.isInteger(v) && v >= 0 && v <= 10 ? v : d; let set = { bgm: 7, se: 8, mute: false };
  try { const q = JSON.parse(localStorage.getItem(KEY)); if (q) set = { bgm: int(q.bgm, 7), se: int(q.se, 8), mute: q.mute === true }; } catch (e) { /* 既定の音量 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* 保存できなくても鳴らせる */ } tell("set", set); }, vol = (k) => set.mute || document.hidden ? 0 : Math.pow(set[k] / 10, 1.6) * 1.75;
  const log = []; const note = (...a) => { log.push(a.join(" ")); if (log.length > 400) log.shift(); };

  // ===== 音を出す装置。ブラウザの決まりで、最初の操作まで鳴らせない =====
  let C = null, seBus = null, bgBus = null, nbuf = null, live = window.name === "gekitotu" || !!(navigator.userActivation && navigator.userActivation.hasBeenActive);      // 入口の中で開いたときは、入口で押してあるので、すぐ鳴らせる
  function ctx() {
    if (C) return C; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { C = new A(); } catch (e) { return null; }
    const lim = C.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.15; lim.connect(C.destination); seBus = C.createGain(); bgBus = C.createGain(); seBus.gain.value = vol("se") * 0.5; seBus.connect(lim); bgBus.connect(lim);
    nbuf = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = nbuf.getChannelData(0); let s = 9; for (let i = 0; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823.5 - 1; } unpack(); return C;
  }
  function wake() { const c = ctx(); if (c && c.state !== "running" && !document.hidden) c.resume().catch(() => {}); live = true; if (now && now.wait) now.start(); if (over && over.wait) over.start(); }
  for (const n of ["pointerdown", "keydown", "touchend"]) addEventListener(n, () => { wake(); if (SHELL) tell("wake"); }, { capture: true, passive: true });
  // 自動で音を出すことが許されているブラウザなら、何も押さなくても鳴らし始める（許されていなければ、動きだすのは最初に押したとき）
  setTimeout(() => { const c = ctx(); if (!c) return; const on = () => { if (C === c && c.state === "running" && !live) wake(); }; c.addEventListener("statechange", on); on(); if (c.state !== "running" && !document.hidden) c.resume().catch(() => {}); }, 0);

  // ===== 手元のファイル =====
  // 自分用の1ファイル版（tools/bundle.cjs --se）では、効果音が window.GK_SE に入っている { 名前: base64のmp3 }
  const IN = window.GK_SE || null, buf = {}; function unpack() { if (!IN || !C || buf.on) return; buf.on = true; for (const f in IN) { const s = atob(IN[f]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); C.decodeAudioData(u.buffer).then(b => { buf[f] = b; }).catch(() => {}); } }
  const url = (dir, f) => IN && dir === "SE" && IN[f] ? "data:audio/mpeg;base64," + IN[f] : (dir + "/" + f + ".mp3").split("/").map(p => p === ".." ? p : encodeURIComponent(p)).join("/"), gone = {}, box = {};
  // フォルダごと無いときに、1つずつ探しに行かないように、最初の1つで確かめる
  const probe = (dir, f) => box[dir] = box[dir] || new Promise(ok => { const a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = () => ok(true); a.onerror = () => ok(false); a.src = url(dir, f); });
  const hasSE = () => IN ? Promise.resolve(true) : probe("SE", "cursor movement"); let seOK = false;
  // 曲のファイルを探す：BGM/ に決まった名前（拡張子は mp3・m4a・ogg・wav）で置いてあれば、それを使う。レースの会場の曲が無いときは race を使う
  //   自分用の1ファイル版（tools/bundle.cjs --bgm）では、window.GK_BGM に入っている { "garden.mp3": { d: base64, g: 音量 } }
  const EXT = ["mp3", "m4a", "ogg", "wav"], MB = window.GK_BGM || null, found = {}, blobs = {}, try1 = (src) => new Promise(ok => { const a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = () => ok(true); a.onerror = () => ok(false); a.src = src; });
  const inBlob = (n) => blobs[n] = blobs[n] || (() => { const b = atob(MB[n].d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return URL.createObjectURL(new Blob([u], { type: { mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", wav: "audio/wav" }[n.split(".").pop()] })); })();
  // ゲームに入っている町の曲（game/data/townSong.js）。手元の曲が無いときに使う
  function packed(q = G.SONG_DATA) { if (!q) return null; const b = atob(q.d), u = new Uint8Array(b.length); let s = q.k; for (let i = 0; i < u.length; i++) { s = s * 16807 % 2147483647; u[i] = b.charCodeAt(i) ^ (s >> 8 & 255); } return { src: URL.createObjectURL(new Blob([u], { type: "audio/mpeg" })), g: q.g }; }
  // 場面ごとの曲（game/data/songs/scene_場面.js）。まだ読みこみ中なら待つ。ほどいたあとの元データは捨てる
  async function scene(name) { const l = () => (G.SCENE_SONGS || {})[name]; if (!l()) { let e = document.querySelector(`script[src$="scene_${name}.js"]`), add = false;
    if (!e && name === "mode" && !SHELL && !window.GK_BUNDLE) { add = true; e = document.createElement("script"); e.src = "game/data/songs/scene_mode.js"; document.head.append(e); }      // ゲームを直接開いたとき（入口が鳴らしていないとき）も、メニューは同じ曲
    if (e) await new Promise(ok => { e.addEventListener("load", ok); e.addEventListener("error", ok); if (l() || !add && document.readyState === "complete") ok(); }); } const q = l(); if (!q || !q.d) return null; const h = packed(q); q.d = null; return h; }
  function find(name) {
    return found[name] = found[name] || (async () => {
      const f = BGM[name], q = RACE_BGM[name], list = []; if (f) { if (f[0].startsWith("../SE/")) return await hasSE() ? { src: url("SE", f[0].slice(6)), g: f[1] } : null; list.push([f[0], f[1], LOOP_AT]); } if (name === "town") list.push([TOWN, 0.32], [TOWN, 0.32, 0, "BGM_RC/"]); if (q) { list.push([q, 0.32]); if (name !== "mode" && name !== "result" && name !== "hub" && name !== "town" && name !== "win" && name !== "goal") list.push(["race", 0.32]); }
      const all = list.flatMap(([n, g, at, d = "BGM/"]) => EXT.map(x => ({ g, at, d, k: n + "." + x }))), has = all.map(({ d, k }) => MB ? !!MB[k] : try1(d + encodeURIComponent(k)));      // いっぺんに探して、前にあるものを使う
      for (const [i, { g, at, d, k }] of all.entries()) if (await has[i]) return { src: MB ? inBlob(k) : d + encodeURIComponent(k), g: MB && MB[k].g || g, at }; return name === "town" ? packed() : scene(name === "title" ? "mode" : name);
    })();
  }

  // ===== 曲 =====
  const made = new Map(), song = (n) => { if (!made.has(n)) { made.set(n, G.renderSong(n)); if (made.size > 5) made.delete(made.keys().next().value); } return made.get(n); };
  let now = null, over = null, duck = 1, rate = 1;
  // 1曲ぶん。手元のファイルか合成のどちらかで鳴らす。止めても続きの場所を覚えている
  function Tune(name, once, then) { this.name = name; this.once = !!once; this.then = then; this.v = 0; this.to = 1; this.pos = 0; this.wait = true; this.els = []; this.dead = false; }
  Tune.prototype = {
    async start() {
      if (!live || this.dead || this.busy) return; this.busy = true; this.wait = false; this.h = await find(this.name); this.file = !!this.h; if (this.dead) return;
      if (this.file) { const a = this.els[0] = this.mk(); a.currentTime = this.pos; try { await a.play(); note("曲", this.name, "手元"); } catch (e) { this.els = []; this.busy = false; if (e.name !== "NotAllowedError" && e.name !== "AbortError") { found[this.name] = Promise.resolve(null); if (this.alt) { this.name = this.alt; this.once = false; this.alt = ''; } return this.start(); } this.wait = true; return; } if (this.dead) { a.pause(); return; } }
      else { const c = ctx(); if (!c) return; let b; try { b = await song(this.name); } catch (e) { note("曲を作れない", this.name, e.message); return; } if (this.dead) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = !this.once; s.playbackRate.value = rate; s.connect(g); g.connect(bgBus); g.gain.value = 0; this.src = s; this.g = g; this.at = c.currentTime; s.start(0, this.pos % b.duration); if (this.once) s.onended = () => this.end(); note("曲", this.name, "合成"); }
      this.busy = false; if (this.once) this.v = 1; if (this.held) this.hold();
    },
    mk() { const a = new Audio(this.h.src); a.preload = "auto"; a.volume = 0; if (this.once) a.onended = () => this.end(); return a; },
    end() { if (this.dead) return; this.kill(); if (now === this) now = null; if (this.then) this.then(); },
    // 途中で止める／続きから
    hold() { this.held = true; if (this.file && this.els[0]) { this.pos = this.els[0].currentTime; this.els.forEach(a => a.pause()); this.els.length = 1; } else if (this.src) { this.pos += (C.currentTime - this.at) * this.src.playbackRate.value; this.src.onended = null; this.src.stop(); this.src = null; } },
    back() { if (!this.held) return; this.held = false; if (this.file && this.els[0]) this.els[0].play().catch(() => {}); else if (!this.busy) this.start(); },
    kill() { this.dead = true; this.els.forEach(a => { a.pause(); a.removeAttribute("src"); a.load(); }); this.els = []; if (this.src) { this.src.onended = null; try { this.src.stop(); } catch (e) { /* 止まっている */ } this.src = null; } },
    tick(dt) {
      this.v += (this.to - this.v) * Math.min(1, dt * (this.to > this.v ? 9 : 6)); if (this.to === 0 && this.v < 0.02) { this.kill(); return; }
      const m = this.v * vol("bgm") * duck;
      if (this.file) { const a = this.els[0]; if (!a) return; if (Math.abs(a.playbackRate - rate) > 0.01) a.playbackRate += (rate - a.playbackRate) * 0.2; const L = this.h.at && this.h.at < a.duration ? this.h.at : a.duration > 0 ? Math.max(1, a.duration - 0.45) : 1e9, X = this.h.at === L ? CROSS : 0.35; if (!this.once && !this.els[1] && a.currentTime > L) { const b = this.els[1] = this.mk(); b.play().catch(() => {}); } let k = 1; if (this.els[1]) { k = Math.max(0, 1 - (a.ended ? X : a.currentTime - L) / X); this.els[1].volume = Math.min(1, m * this.h.g * Math.sqrt(1 - k)); } a.volume = Math.min(1, m * this.h.g * Math.sqrt(k)); if (k <= 0) { a.pause(); this.els.shift(); } }
      else if (this.g) { this.g.gain.setTargetAtTime(m * 0.42, C.currentTime, 0.03); if (this.src && !this.once) this.src.playbackRate.setTargetAtTime(rate, C.currentTime, 0.2); }
    },
  };
  const old = [];
  // 入口（launcher.js）の中で開かれているとき：タイトルの曲は入口が鳴らし続けているので、任せる。ほかの曲に変わるときだけ、止めてもらう
  const SHELL = window.name === "gekitotu" && window.parent !== window, tell = (k, v) => { if (SHELL) window.parent.postMessage({ gekitotu: k, v }, "*"); };
  function bgm(name, o) { o = o || {}; if (SHELL) { tell(name === "title" ? "play" : "stop"); if (name === "title") name = null; } if (now && now.name === name && !o.again && !now.dead) return; unover(true); if (now) { now.to = 0; if (now.held || now.wait) now.kill(); else old.push(now); } rate = 1; now = name ? new Tune(name, o.once, o.then) : null; if (now) { now.alt = o.alt || ""; now.start(); } }
  // 曲を鳴らさずに用意だけしておく（スタートの合図のあいだに作り、合図が終わったらすぐ始められるように）
  function prep(name) { find(name).then(h => { if (!h) song(name).catch(() => {}); }).catch(() => {}); }
  // いまの曲を止めて別の曲をかぶせ（むてき）、終わったら続きへ戻す
  function overlay(name) { if (name) { if (over && over.name === name) return; unover(true); if (now) now.hold(); over = new Tune(name); over.start(); } else unover(); }
  function unover(quiet) { if (!over) return; over.to = 0; if (over.wait) over.kill(); else old.push(over); over = null; if (!quiet && now) { now.v = 0; now.back(); } }
  let lt = performance.now(), dest = null;
  const timer = setInterval(() => { const t = performance.now(), dt = Math.min(0.3, (t - lt) / 1000); lt = t; if (now) now.tick(dt); if (over) over.tick(dt); for (let i = old.length; i--;) { old[i].tick(dt); if (old[i].dead) old.splice(i, 1); } if (seBus) seBus.gain.setTargetAtTime(vol("se") * 0.5, C.currentTime, 0.02); if (engineT && t - engineT > 250) engine(null); if (ambT && t - ambT > 250) amb(null); }, 50);
  document.addEventListener("visibilitychange", () => { for (const q of [now, over]) if (q && q.file) q.els.forEach(a => document.hidden ? a.pause() : (q.held ? 0 : a.play().catch(() => {}))); if (C) document.hidden ? C.suspend() : C.resume().catch(() => {}); });

  // ===== 効果音の部品：tone＝音の高さが動く音  hiss＝雑音 =====
  function tone(o) { const t = C.currentTime + (o.at || 0), v = C.createOscillator(), g = C.createGain(); v.type = o.w || "square"; v.frequency.setValueAtTime(o.f, t); if (o.to) v.frequency.exponentialRampToValueAtTime(o.to, t + (o.t || 0.1)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || 0.2, t + 0.003); g.gain.setValueAtTime(o.v || 0.2, t + (o.t || 0.1) * (o.hold || 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + (o.t || 0.1)); let e = v; if (o.lp) { e = C.createBiquadFilter(); e.type = "lowpass"; e.frequency.value = o.lp; v.connect(e); } e.connect(g); g.connect(dest); v.start(t); v.stop(t + (o.t || 0.1) + 0.02); }
  function hiss(o) { const t = C.currentTime + (o.at || 0), n = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); n.buffer = nbuf; n.loop = true; f.type = o.k || "bandpass"; f.Q.value = o.q || 0.8; f.frequency.setValueAtTime(o.f || 1500, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || 0.3, t + (o.a || 0.002)); g.gain.exponentialRampToValueAtTime(0.0008, t + o.t); n.connect(f); f.connect(g); g.connect(dest); n.start(t, Math.random() * 0.8); n.stop(t + o.t + 0.02); }
  const metal = (k, v, t) => { for (const [f, a] of [[523, 1], [787, 0.8], [1237, 0.6], [1931, 0.45], [2710, 0.3]]) tone({ f: f * k * (0.97 + Math.random() * 0.06), w: "triangle", v: v * a, t: t * (1.2 - a * 0.3), hold: 0.02 }); };
  // メニューの音：やわらかい1音
  const menu = (f, t, v, at) => { tone({ f, t, v, at, w: "sine", hold: 0.35 }); tone({ f: f * 2, t: t * 0.6, v: v * 0.14, at, w: "sine" }); };
  // v … 強さ（0〜1.5）
  const FX = {
    count: () => { for (const a of [0, 1]) tone({ f: 660, t: 0.16, v: 0.22, hold: 0.8, at: a }); tone({ f: 1320, t: 0.5, v: 0.24, hold: 0.7, at: 2 }); }, beep: () => tone({ f: 660, t: 0.16, v: 0.22, hold: 0.8 }), go: () => { tone({ f: 1320, t: 0.5, v: 0.2, hold: 0.7 }); tone({ f: 990, t: 0.5, v: 0.12, hold: 0.7 }); },
    cursor: () => menu(740, 0.05, 0.18), ok: () => { menu(784, 0.065, 0.25); menu(1175, 0.17, 0.25, 0.06); }, no: () => tone({ f: 196, to: 150, t: 0.16, v: 0.2, hold: 0.6 }),
    hit: (v) => { hiss({ f: 2600, to: 700, t: 0.12, v: 0.55 * v }); tone({ f: 420, to: 90, t: 0.12, v: 0.3 * v }); }, hurt: (v) => { hiss({ f: 900, to: 200, t: 0.2, v: 0.6 * v }); tone({ f: 260, to: 55, t: 0.22, v: 0.34 * v, w: "sawtooth", lp: 1800 }); }, wall: (v) => { hiss({ f: 500, t: 0.09, v: 0.5 * v }); tone({ f: 150, to: 60, t: 0.1, v: 0.3 * v, w: "triangle" }); }, clang: () => metal(1.5, 0.09, 0.4),
    destroy: (v) => { hiss({ f: 3200, to: 160, t: 0.5, v: 0.75 * v, k: "lowpass" }); tone({ f: 190, to: 34, t: 0.4, v: 0.42 * v, w: "triangle" }); }, item: () => [784, 988, 1175, 1568].forEach((f, i) => tone({ f, t: i === 3 ? 0.22 : 0.07, v: 0.14, at: i * 0.055, hold: 0.6 })), brake: () => hiss({ f: 2900, to: 1700, t: 0.16, v: 0.24, q: 6 }), score: () => [0, 1, 2, 3, 4, 5].forEach(i => tone({ f: 1047, t: 0.04, v: 0.11, at: i * 0.07, hold: 0.7 })), dash: () => { hiss({ f: 500, to: 3200, t: 0.28, v: 0.36, a: 0.05 }); tone({ f: 160, to: 640, t: 0.22, v: 0.12, w: "sawtooth", lp: 2000 }); }, fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ f, t: i === 5 ? 0.6 : 0.11, v: 0.17, at: [0, 0.11, 0.22, 0.33, 0.5, 0.61][i], hold: 0.6 })), warp: () => { tone({ f: 300, to: 1800, t: 0.3, v: 0.14 }); tone({ f: 1800, to: 500, t: 0.3, v: 0.1, at: 0.12 }); }, warn: () => [0, 1, 2].forEach(i => tone({ f: 740, to: 500, t: 0.18, v: 0.16, at: i * 0.22, hold: 0.8 })), burn: () => hiss({ f: 1100, to: 400, t: 0.25, v: 0.22 }),
    // レース
    bump: (v) => { hiss({ f: 1300, to: 350, t: 0.13, v: 0.5 * v }); metal(0.7, 0.05 * v, 0.16); }, tackle: () => hiss({ f: 400, to: 2400, t: 0.2, v: 0.4, a: 0.03 }), strike: (v) => { metal(0.9, 0.1 * v, 0.3); hiss({ f: 2200, to: 500, t: 0.18, v: 0.6 * v }); tone({ f: 170, to: 45, t: 0.2, v: 0.4 * v, w: "triangle" }); }, parry: () => { metal(1.7, 0.15, 0.7); hiss({ f: 5000, to: 1500, t: 0.25, v: 0.45 }); }, land: (v) => { tone({ f: 120, to: 42, t: 0.18, v: 0.5 * v, w: "triangle" }); hiss({ f: 700, to: 200, t: 0.2, v: 0.4 * v }); }, jump: () => tone({ f: 260, to: 620, t: 0.2, v: 0.09, w: "triangle" }), pad: () => { tone({ f: 330, to: 1320, t: 0.3, v: 0.13, w: "sawtooth", lp: 3000 }); hiss({ f: 900, to: 4000, t: 0.3, v: 0.25 }); }, boom: (v) => { hiss({ f: 2400, to: 90, t: 0.8, v: 0.9 * v, k: "lowpass" }); tone({ f: 110, to: 28, t: 0.6, v: 0.5 * v, w: "triangle" }); metal(0.6, 0.06 * v, 0.5); }, spin: () => tone({ f: 900, to: 220, t: 0.5, v: 0.12, w: "triangle", hold: 0.5 }), charge: () => tone({ f: 500, to: 1000, t: 0.12, v: 0.1, w: "triangle" }), lap: () => { tone({ f: 1047, t: 0.1, v: 0.16, hold: 0.7 }); tone({ f: 1568, t: 0.35, v: 0.16, at: 0.1, hold: 0.4 }); }, use: () => { tone({ f: 420, to: 1250, t: 0.14, v: 0.13 }); hiss({ f: 1800, t: 0.12, v: 0.25 }); }, noise: () => { hiss({ f: 3000, t: 0.6, v: 0.3, q: 3 }); tone({ f: 1400, to: 90, t: 0.55, v: 0.12, w: "sawtooth" }); }, smash: () => { hiss({ f: 1700, to: 500, t: 0.14, v: 0.4 }); tone({ f: 330, to: 160, t: 0.08, v: 0.18 }); }, down: () => [440, 370, 294, 220].forEach((f, i) => tone({ f, t: 0.16, v: 0.13, at: i * 0.11, w: "triangle", hold: 0.6 })),
    // 壊れる小物の材質
    glass: () => { metal(3.1, 0.07, 0.3); hiss({ f: 7000, to: 4500, t: 0.14, v: 0.3 }); for (const a of [0.05, 0.09, 0.15]) tone({ f: 2600 + Math.random() * 1800, t: 0.07, v: 0.05, at: a, w: "triangle" }); }, can: () => { metal(1.35, 0.12, 0.13); metal(1.7, 0.06, 0.1); hiss({ f: 2600, to: 1200, t: 0.07, v: 0.3 }); tone({ f: 390, to: 300, t: 0.1, v: 0.1, w: "triangle", at: 0.07 }); },
    paper: () => { hiss({ f: 1000, to: 350, t: 0.17, v: 0.5, q: 0.6 }); tone({ f: 170, to: 80, t: 0.1, v: 0.22, w: "triangle" }); }, wood: () => { for (const [f, a] of [[610, 0], [470, 0.05], [700, 0.1]]) { tone({ f, to: f * 0.7, t: 0.06, v: 0.2, at: a, w: "triangle" }); hiss({ f: 1500, t: 0.025, v: 0.3, at: a }); } }, pop: () => { hiss({ f: 4200, to: 900, t: 0.06, v: 0.6 }); tone({ f: 760, to: 120, t: 0.06, v: 0.26 }); },
    snow: () => { hiss({ f: 900, to: 260, t: 0.22, v: 0.55, k: "lowpass" }); tone({ f: 120, to: 60, t: 0.1, v: 0.2, w: "triangle" }); }, soft: () => { tone({ f: 280, to: 120, t: 0.1, v: 0.26, w: "triangle" }); hiss({ f: 600, to: 300, t: 0.07, v: 0.25 }); },
    // 会場の音
    whistle: (v) => tone({ f: 620, to: 2100, t: 0.6, v: 0.07 * v, w: "sine", hold: 0.7 }), burst: (v) => { hiss({ f: 1100, to: 70, t: 0.75, v: 0.7 * v, k: "lowpass" }); tone({ f: 92, to: 34, t: 0.5, v: 0.4 * v, w: "triangle" }); for (let i = 0; i < 14; i++) hiss({ f: 3500 + Math.random() * 3500, t: 0.03, v: 0.16 * v * (1 - i / 18), at: 0.25 + i * 0.05 + Math.random() * 0.04, q: 2 }); },
    splash: (v) => hiss({ f: 2400, to: 700, t: 0.3, v: 0.5 * v }), thunder: (v) => hiss({ f: 260, to: 60, t: 1.6, v: 0.8 * v, k: "lowpass", a: 0.1 }),
    taiko: (v) => { tone({ f: 128, to: 58, t: 0.3, v: 0.5 * v, w: "triangle" }); hiss({ f: 420, to: 200, t: 0.05, v: 0.3 * v }); }, rim: (v) => { tone({ f: 640, to: 480, t: 0.05, v: 0.16 * v, w: "triangle" }); hiss({ f: 1700, t: 0.03, v: 0.22 * v }); }, backup: (v) => tone({ f: 1080, t: 0.24, v: 0.07 * v, hold: 0.8 }), tick: (v) => hiss({ f: 3200, t: 0.02, v: 0.3 * v, q: 6 }),
    // バトルの仕掛け
    repair: () => { for (let i = 0; i < 4; i++) hiss({ f: 2600 + i * 250, t: 0.03, v: 0.35, at: i * 0.07, q: 5 }); tone({ f: 440, to: 880, t: 0.24, v: 0.12, at: 0.24, w: "triangle", hold: 0.6 }); }, door: () => { hiss({ f: 260, to: 520, t: 0.34, v: 0.5, a: 0.04 }); metal(0.45, 0.06, 0.3); tone({ f: 82, to: 66, t: 0.3, v: 0.16, w: "sawtooth", lp: 500 }); }, flare: () => { hiss({ f: 300, to: 1500, t: 0.55, v: 0.6, a: 0.12, k: "lowpass" }); tone({ f: 70, to: 46, t: 0.5, v: 0.25, w: "triangle" }); },
    // 入口：ジャーン（画面が出る）、シュッ（左右に動く）、キュピーン＋ドン（決まる）
    jan: () => { for (const f of [147, 220, 294, 370, 440, 587, 740]) for (const d of [0.994, 1.006]) tone({ f: f * d, to: f * d * 0.985, t: 0.55, v: 0.05, w: "sawtooth", lp: 4200, hold: 0.25 }); hiss({ f: 3800, to: 900, t: 0.3, v: 0.3 }); tone({ f: 110, to: 55, t: 0.3, v: 0.3, w: "triangle" }); },
    swish: () => { hiss({ f: 900, to: 4200, t: 0.11, v: 0.3, a: 0.03, q: 1.4 }); menu(988, 0.06, 0.16, 0.05); },
    kime: () => { [1175, 1480, 1760, 2349].forEach((f, i) => tone({ f, t: i === 3 ? 0.5 : 0.09, v: 0.1, at: i * 0.045, w: "triangle", hold: 0.3 })); tone({ f: 2349, to: 4698, t: 0.3, v: 0.05, at: 0.14, w: "sine" }); tone({ f: 180, to: 48, t: 0.32, v: 0.5, at: 0.02, w: "triangle" }); hiss({ f: 2600, to: 300, t: 0.28, v: 0.4, at: 0.02 }); },
    respawn: () => [392, 587, 784].forEach((f, i) => tone({ f, t: 0.12, v: 0.11, at: i * 0.07, w: "triangle", hold: 0.5 })),
  };
  // 曲に埋もれないように、効果音ごとの大きさをそろえる倍率（波形を測って決めた）
  const UP = { jan: 2, swish: 3, kime: 1.4, count: 1.6, beep: 1.6, go: 1.4, cursor: 2.0, ok: 2.0, no: 1.5, hit: 4.2, hurt: 3.1, wall: 3.2, clang: 3.3, destroy: 1.9, item: 2.4, brake: 8.3, score: 2.0, dash: 3.1, fanfare: 2.2, warp: 2.5, warn: 2.4, burn: 5.0, bump: 6.8, tackle: 5.5, strike: 2.7, parry: 2.5, land: 2.0, jump: 3.0, pad: 3.0, boom: 1.8, spin: 2.2, charge: 4.0, lap: 2.2, use: 4.0, noise: 2.7, smash: 4.0, glass: 3, can: 3, paper: 3, wood: 1.7, pop: 3, snow: 3, soft: 3, whistle: 1.8, burst: 1.15, taiko: 1.1, rim: 6, backup: 2, tick: 12, repair: 2.5, door: 2.5, flare: 2, down: 2.0, respawn: 2.0 };
  // 同じ音が一度に重なりすぎないようにする間隔（秒）
  const GAP = { hit: 0.05, hurt: 0.08, wall: 0.12, destroy: 0.04, brake: 0.3, bump: 0.06, strike: 0.06, land: 0.1, smash: 0.05, burn: 0.3, clang: 0.2, boom: 0.06, door: 0.3, flare: 0.4, burst: 0.15 }, lastAt = {}, pool = {};
  let kit = null;      // レース用の音の作り手（raceKit.js）。入っていれば、そこにある音はそちらで鳴らす
  const io = () => live && ctx() && C.state === "running" ? { C, bus: seBus, nbuf } : null;
  function se(name, v, pan) {
    v = v == null ? 1 : Math.max(0, Math.min(1.5, v)); if (!live || v < 0.04 || !vol("se")) return; const t = performance.now() / 1000;
    if (ctx() && C.state === "suspended" && !document.hidden) { C.resume().then(() => { if (C && C.state === "running" && performance.now() / 1000 - t < 0.4) se(name, v, pan); }).catch(() => {}); return; }      // 最初の1回：音の装置が起きるのを待って鳴らす
    if (t - (lastAt[name] || -9) < (GAP[name] || 0.02)) return; lastAt[name] = t;
    if (kit && kit.has(name)) { const q = io(); if (q) { kit.play(q, name, v, pan || 0); note("音", name, kit.name); } return; }
    const f = SE[name], o = f && f[2] || {}, rt = (o.r || 1) * (1 + (Math.random() * 2 - 1) * (o.vary || 0));
    if (f && buf[f[0]] && C.state === "running") { const n = C.createBufferSource(), g = C.createGain(), t0 = C.currentTime; n.buffer = buf[f[0]]; n.playbackRate.value = rt; g.gain.value = f[1] * 1.6 * v; n.connect(g); g.connect(seBus); n.start(t0, o.at || 0); if (o.len) { g.gain.setValueAtTime(f[1] * 1.6 * v, t0 + o.len - 0.03); g.gain.linearRampToValueAtTime(0, t0 + o.len); n.stop(t0 + o.len + 0.02); } (held[name] = held[name] || []).push(n); n.onended = () => { held[name] = held[name].filter(q => q !== n); }; note("音", name, "手元"); return; }
    if (f && !IN && seOK && !gone["se" + name]) {
      const l = pool[name] = pool[name] || []; let a = l.find(q => q.paused || q.ended); if (!a) { if (l.length >= 5) a = l[0]; else { a = new Audio(url("SE", f[0])); a.onerror = () => { gone["se" + name] = true; }; l.push(a); } }
      a.volume = Math.min(1, f[1] * vol("se") * Math.min(1, v) * 0.8); a.preservesPitch = false; a.playbackRate = rt; try { a.currentTime = o.at || 0; } catch (e) { /* 読みこみ中 */ } a.play().catch(() => {}); clearTimeout(a.cut); if (o.len) a.cut = setTimeout(() => a.pause(), o.len * 1000); note("音", name, "手元"); return;
    }
    if (!FX[name] || !ctx() || C.state !== "running") return; dest = C.createGain(); dest.gain.value = UP[name] || 1; dest.connect(seBus); FX[name](v); note("音", name, "合成");
  }
  const held = {}, stopSE = (n) => { (pool[n] || []).forEach(a => a.pause()); (held[n] || []).forEach(q => { try { q.stop(); } catch (e) { /* 止まっている */ } }); };
  hasSE().then(ok => { seOK = ok; if (ok && !IN) for (const n in SE) { const a = new Audio(url("SE", SE[n][0])); a.preload = "auto"; a.onerror = () => { gone["se" + n] = true; }; pool[n] = [a]; } });

  // ===== 走っている間ずっと鳴る音（レース）：モーター・路面・すべり・こすれ・近くの相手 =====
  let E = null, engineT = 0;
  function mkEngine() {
    const g = (v) => { const q = C.createGain(); q.gain.value = v; return q; }, bus = g(0); bus.connect(seBus); const lp = C.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1200; const mg = g(0.12); lp.connect(mg); mg.connect(bus); const o = ["sawtooth", "square", "triangle"].map((w, i) => { const v = C.createOscillator(), q = g([0.5, 0.25, 0.6][i]); v.type = w; v.connect(q); q.connect(lp); v.start(); return v; });
    const nz = (type, f, q) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), v = g(0); n.buffer = nbuf; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b); b.connect(v); v.connect(bus); n.start(0, Math.random()); return { b, v }; };
    const r = C.createOscillator(), rg = g(0), rl = C.createBiquadFilter(); r.type = "sawtooth"; rl.type = "lowpass"; rl.frequency.value = 900; r.connect(rl); rl.connect(rg); rg.connect(bus); r.start(); return { bus, lp, o, road: nz("lowpass", 600, 0.7), skid: nz("bandpass", 1500, 3), grind: nz("bandpass", 3400, 2), r, rg };
  }
  //  { v: 速さ, thr, boost, air, slip: 0〜1, grind: 0〜1, surf, near: { v: 速さ, k: 近さ0〜1 } }   null＝止める
  function engine(q) {
    if (kit) { const i = q ? io() : null; engineT = i ? performance.now() : 0; if (i || !q) kit.engine(i, q); return; }
    if (!q) { engineT = 0; if (E) E.bus.gain.setTargetAtTime(0, C.currentTime, 0.05); return; } if (!live || !ctx() || C.state !== "running") return; E = E || mkEngine(); engineT = performance.now(); const t = C.currentTime, s = (p, v, k) => p.setTargetAtTime(v, t, k || 0.04), f = 62 + q.v * 13 * (q.air ? 1.16 : 1) * (q.boost ? 1.12 : 1);
    s(E.bus.gain, 1); s(E.o[0].frequency, f); s(E.o[1].frequency, f * 2.01); s(E.o[2].frequency, f * 4.03); s(E.lp.frequency, 500 + q.v * 75 + (q.thr ? 500 : 0) + (q.boost ? 1500 : 0)); const soft = { grass: 1.3, sand: 1.3, mud: 1.5, deep: 1.1, snow: 0.8, dirt: 1, wood: 0.7, carpet: 0.45, asphalt: 0.7, ice: 0.35, tatami: 0.5, concrete: 0.7, stone: 1.15, steel: 0.85 }[q.surf] || 1;
    s(E.road.v.gain, q.air ? 0 : Math.min(1, q.v / 20) * 0.22 * soft); s(E.road.b.frequency, 260 + q.v * 45); s(E.skid.v.gain, q.air ? 0 : q.slip * (/asphalt|wood|concrete|steel|stone/.test(q.surf) ? 0.3 : 0.17)); s(E.skid.b.frequency, /asphalt|wood|concrete|steel|stone/.test(q.surf) ? 1900 : 900); s(E.grind.v.gain, q.grind * 0.3 * (0.6 + Math.random() * 0.8), 0.02); s(E.rg.gain, q.near ? q.near.k * 0.05 : 0, 0.1); if (q.near) s(E.r.frequency, 66 + q.near.v * 12.2);
  }

  // ===== 会場の音（レース）：波・風・エンジン・ファン。大きさは 0〜1。null＝止める =====
  let Z = null, ambT = 0;
  function mkAmb() {
    const g = (v) => { const q = C.createGain(); q.gain.value = v; return q; }, bus = g(0); bus.connect(seBus);
    const nz = (type, f, q) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), v = g(0); n.buffer = nbuf; n.loop = true; n.playbackRate.value = 0.7; b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b); b.connect(v); v.connect(bus); n.start(0, Math.random()); return { b, v }; };
    const os = (w, f, lp) => { const n = C.createOscillator(), b = C.createBiquadFilter(), v = g(0); n.type = w; n.frequency.value = f; b.type = "lowpass"; b.frequency.value = lp; n.connect(b); b.connect(v); v.connect(bus); n.start(); return { n, v }; };
    return { bus, sea: nz("lowpass", 420, 0.5), foam: nz("bandpass", 2600, 0.5), wind: nz("bandpass", 480, 1.6), mot: os("sawtooth", 41, 260), mot2: nz("bandpass", 190, 2), fan: os("triangle", 116, 400), blow: nz("bandpass", 850, 0.6), rain: nz("highpass", 1900, 0.4), rain2: nz("bandpass", 520, 0.5) };
  }
  function amb(q) {
    if (!q) { ambT = 0; if (Z) Z.bus.gain.setTargetAtTime(0, C.currentTime, 0.08); return; } if (!live || !ctx() || C.state !== "running") return; Z = Z || mkAmb(); ambT = performance.now(); const t = C.currentTime, s = (p, v) => p.setTargetAtTime(v, t, 0.12), sw = 0.5 + 0.5 * Math.sin(t * 0.8), gu = 0.55 + 0.3 * Math.sin(t * 0.7) + 0.15 * Math.sin(t * 2.3 + 1), w = q.wave || 0, wi = q.wind || 0, m = q.motor || 0, f = q.fan || 0, ra = q.rain || 0;
    s(Z.bus.gain, 1); s(Z.rain.v.gain, ra * 0.075 * (0.85 + 0.15 * sw)); s(Z.rain2.v.gain, ra * 0.1); s(Z.sea.v.gain, w * 0.34 * (0.45 + 0.55 * sw)); s(Z.foam.v.gain, w * 0.1 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.8 - 0.9), 3)); s(Z.wind.v.gain, wi * 0.6 * gu); s(Z.wind.b.frequency, 380 + 340 * gu); s(Z.mot.v.gain, m * 0.3); s(Z.mot2.v.gain, m * 0.5); s(Z.mot.n.frequency, 40 + 5 * Math.sin(t * 1.3)); s(Z.fan.v.gain, f * 0.1); s(Z.blow.v.gain, f * 0.13);
  }

  // 画面を離れるとき：全部止める
  function close() { clearInterval(timer); for (const q of [now, over, ...old]) if (q) q.kill(); now = over = null; old.length = 0; for (const n in pool) pool[n].forEach(a => a.pause()); if (C) { C.close().catch(() => {}); C = null; } live = false; }
  addEventListener("pagehide", (e) => { if (!e.persisted) close(); else { for (const q of [now, over]) if (q) q.hold(); } }); addEventListener("pageshow", (e) => { if (e.persisted && (over || now)) (over || now).back(); });

  G.sound = {
    shell: SHELL, tell, get on() { return !!C && C.state === "running"; }, adopt(q) { if (q) set = { bgm: int(q.bgm, 7), se: int(q.se, 8), mute: q.mute === true }; },
    close,
    bgm, prep, over: overlay, se, stopSE, engine, amb, duck(k) { duck = k; }, rate(k) { rate = k; }, stop() { bgm(null); engine(null); amb(null); }, get set() { return set; }, log, get now() { return now && !now.dead ? now.name : null; }, playing: () => [now, over, ...old].filter(q => q && !q.dead && !q.held && !q.wait && q.to > 0).map(q => q.name),
    volume(k, v) { set[k] = Math.max(0, Math.min(10, v)); set.mute = false; save(); }, mute() { set.mute = !set.mute; save(); if (G.sound.onmute) G.sound.onmute(set.mute); }, unpack: packed, put(name, h) { if (h) found[name] = Promise.resolve(h); else delete found[name]; }, local: () => Promise.all([find("title").then(q => !!q), hasSE()]), find, FX: Object.keys(FX), FILES: SE, useKit(k) { if (kit) kit.engine(null); kit = k; engineT = 0; }, get kit() { return kit; }, wake,
  };
  addEventListener("keydown", (e) => { if (e.code === "KeyM" && !e.repeat && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || "")) G.sound.mute(); });
})(window.GAME = window.GAME || {});
