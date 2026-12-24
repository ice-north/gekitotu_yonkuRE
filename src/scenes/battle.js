// src/scenes/battle.js - バトルの画面：ステージの進行・中断・結果・ステージ選び・エンディング、それと記録
(function (G) {
  const FC = G.FC, ui = G.ui, KEY = "gekitotu.battle2", N = 7; let R = null, paused = false, lostPad = false, sel = 0, S = null, rec = false, fast = false, run = null;
  // ===== 記録 =====  won … マシンごとにクリアしたステージ（7つのビット。127＝全部＝トロフィー）
  //  reach … 行ったことのあるステージ（0〜6、7＝全クリア）  score … 最高  times … ステージごとの最短（フレーム）
  const num = (v, a, b, d) => typeof v === "number" && isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d, blank = () => ({ v: 1, reach: 0, score: 0, times: Array(N).fill(0), car: 18, color: 0, won: Array(26).fill(0) });
  G.battleSave = {
    load() { if (S) return S; let q = null; try { q = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* はじめから */ } S = blank(); if (q && q.v === 1) { S.reach = num(q.reach, 0, N, 0); S.score = num(q.score, 0, 99999999, 0); S.car = num(q.car, 0, G.CARS.length - 1, 18); S.color = num(q.color, 0, G.BODY_COLORS.length - 1, 0); if (Array.isArray(q.times)) for (let i = 0; i < N; i++) S.times[i] = num(q.times[i], 0, 9999999, 0); if (Array.isArray(q.won)) for (let i = 0; i < 26; i++) S.won[i] = num(q.won[i], 0, 127, 0); if (!this.has(S.car)) S.car = 18; } return S; },
    // このマシンが使えるようになるステージ（0＝最初から）。has … もう使えるか  trophy … トロフィーがあるか
    needs: (c) => G.CAR_UNLOCK.findIndex(l => l.includes(c)), has(c) { return this.needs(c) <= (S || this.load()).reach; }, trophy(c) { return (S || this.load()).won[c] === 127; }, trophies() { return (S || this.load()).won.filter(v => v === 127).length; },
    save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも遊べる */ } },
    setCar(p) { this.load(); S.car = p.car; S.color = p.color; this.save(); }, forget() { S = null; },
  };
  const fmt = (t) => G.arenaView.fmt(t), pick = (n) => { const I = G.input; if (I.menu("up")) sel = (sel + n - 1) % n; if (I.menu("down")) sel = (sel + 1) % n; return I.menu("confirm"); };
  // stage 番目を始める。from＝こわした数の区切り、time＝そのステージで使った時間（続きから）
  function begin(stage, from, score, time) { const p = G.session.players[0]; R = new G.Arena({ car: p.car, color: p.color, stage, from: from || 0, score: score || 0, time: time || 0 }); G.currentBattle = R; R.snd = true; G.sound.stopSE("count"); G.sound.duck(1); G.sound.bgm(null); G.sound.prep(G.battleSong(stage)); songAt = 162; G.sound.se("count"); G.cam.reset(); G.fx.clear(); G.trails.init(); G.arenaView.reset(); G.input.takeLost(); paused = lostPad = false; sel = 0; rec = fast = false; }
  function finish() { G.battleSave.load(); const t = R.time + R.startTime, k = R.stage; rec = R.score > S.score; if (rec) S.score = R.score; run.gain = null; if (R.state === "win") { const c = G.session.players[0].car, had = S.won[c]; S.won[c] |= 1 << k; const cars = k + 1 > S.reach ? G.CAR_UNLOCK[k + 1] : [], cup = had !== 127 && S.won[c] === 127 ? c : -1; if (cars.length || cup >= 0) run.gain = { cars, cup, all: cup >= 0 && G.battleSave.trophies() === 26 }; S.reach = Math.max(S.reach, k + 1); fast = !S.times[k] || t < S.times[k]; if (fast) S.times[k] = t; run.time += t; } G.battleSave.save(); }
  G.battlePaused = () => paused;
  // 曲：むてきの間だけ別の曲。勝ち負けが決まったら、それぞれの短い曲
  // 曲は、3・2・1・スタートの合図が鳴り終わってから始める（合図は約2.7秒＝162コマ）
  let songAt = 0;
  function music() { if (songAt && !paused && R.state === "play" && R.time >= songAt) { songAt = 0; G.sound.bgm(G.battleSong(R.stage), { again: true }); } G.sound.duck(paused ? 0.35 : 1); G.sound.rate(R.state === "play" && R.comboT > 0 ? R.combo >= 10 ? 1.18 : R.combo >= 5 ? 1.09 : 1 : 1); if (R.state === "play") G.sound.over(R.me.star > 0 ? "muteki" : null); else if (R.overT === 1) { G.sound.over(null); G.sound.bgm(R.state === "win" ? "clear" : "over", { once: true, again: true }); } if (R.overT === 61) G.sound.se("score"); }
  const rows = () => R.state === "win" ? (R.stage < N - 1 ? ["つぎの ステージへ", "マシンを かえて つぎへ", "おわる"] : ["エンディングへ"]) : [`つづきから（のこり ${G.ARENA.TOTAL - Math.floor(R.dead / 10) * 10}台・スコア0から）`, "この ステージの さいしょから", "タイトルへ"];
  G.scene.register("battle", {
    enter(p) { const c = G.session.carry; G.session.carry = null; run = c ? { time: c.time, cont: c.cont } : { time: 0, cont: p.stage > 0 }; begin(p.stage || 0, 0, c ? c.score : 0); },
    update() {
      const I = G.input; if (I.takeLost() && R.state === "play" && !paused) { paused = lostPad = true; music(); return; }
      if (paused) { if (I.menu("cancel")) G.scene.go("title"); else if (I.pausePressed() || I.menu("confirm")) { paused = lostPad = false; music(); } return; }
      if (I.keyPressed("KeyG")) G.hd2d.toggle(); if (R.state === "play" && I.pausePressed()) { paused = true; music(); return; }
      R.update(); G.cam.update(); music(); if (R.state === "play") return; if (R.overT === 60) finish(); if (R.overT < 90) return;
      if (!pick(rows().length)) return; const t = R.time + R.startTime;
      if (R.state === "win") { const st = R.stage, sc = R.score, a = sel, go = () => { if (st === N - 1) return G.scene.go("ending", { score: sc, time: run.time, cont: run.cont }); if (a === 2) return G.scene.go("title"); G.session.carry = { score: sc, time: run.time, cont: run.cont }; G.session.stage = st + 1; G.scene.go(a === 1 ? "carSelect" : "battle", { player: 0, stage: st + 1 }); }; if (run.gain) G.scene.go("gain", Object.assign({ next: go }, run.gain)); else go(); }
      else { run.cont = true; if (sel === 0) begin(R.stage, Math.floor(R.dead / 10) * 10, 0, t); else if (sel === 1) begin(R.stage); else G.scene.go("title"); }
    },
    draw(ctx) {
      G.arenaView.draw(ctx, R); G.fx.drawOverlay(ctx); const L = G.input.label;
      if (paused) { ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(0, 0, G.W, G.H); ui.shadowText(ctx, "PAUSE", G.W / 2, G.H / 2 - 20, FC.WHITE, 48, "center"); if (lostPad) ui.text(ctx, "パッドが はずれました。つなぎなおすか、キーボードで つづけられます", G.W / 2, G.H / 2 - 100, FC.YELLOW, 20, "center"); ui.text(ctx, `十字キー：むき　${L("gas")}：はやく　${L("stop")}：とまる　${L("dash")}：ダッシュ`, G.W / 2, G.H / 2 + 40, FC.WHITE, 19, "center"); ui.text(ctx, `${L("pause")}：さいかい　${L("back")}：やめる`, G.W / 2, G.H / 2 + 84, "#b0b8d0", 18, "center"); }
      if (R.state === "play" || R.overT <= 60) return;
      const win = R.state === "win", b = G.battleSave.load(), l = rows(); ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(0, 0, G.W, G.H); ui.panel(ctx, 270, 190, 660, 520, { selected: win, accent: win ? G.UI.gold : FC.RED });
      ui.title(ctx, win ? `STAGE ${R.stage + 1} クリア！` : "GAME OVER", G.W / 2, 262, win ? G.UI.gold : "#ff7a6a", win ? 42 : 48, "center");
      [["こわした数", R.dead + " / " + G.ARENA.TOTAL], ["スコア", String(R.score) + (rec ? "  きろく更新！" : "")], ["じかん", fmt(R.time + R.startTime) + (fast ? "  さいそく！" : win && b.times[R.stage] ? "  （さいそく " + fmt(b.times[R.stage]) + "）" : "")], ["いちばんのスコア", String(b.score)]].forEach(([a, c], i) => { ui.text(ctx, a, 340, 326 + i * 42, "#b0b8d0", 18); ui.text(ctx, c, 860, 326 + i * 42, (i === 1 && rec) || (i === 2 && fast) ? FC.YELLOW : "#ffffff", 20, "right"); });
      l.forEach((t, i) => { const y = 520 + i * 56; ui.panel(ctx, 320, y, 560, 48, sel === i ? { selected: true, accent: G.UI.gold } : { flat: true }); ui.text(ctx, t, G.W / 2, y + 31, sel === i ? G.UI.gold : "#c8cede", 19, "center"); });
    },
  });
  // ===== トロフィーの絵（ドット絵） =====
  const CUP = [".#######.", "#########", "#.#####.#", "#.#####.#", ".#.###.#.", "...###...", "....#....", "....#....", "..#####..", "..#####.."];
  G.drawTrophy = (ctx, x, y, s, on) => { CUP.forEach((l, j) => { for (let i = 0; i < 9; i++) if (l[i] === "#") { ctx.fillStyle = !on ? "#3a4058" : j > 7 ? "#8c5a20" : i < 3 ? "#fff0a0" : i > 5 ? "#c88818" : "#f8c830"; ctx.fillRect(x - 4.5 * s + i * s, y - 5 * s + j * s, s + 0.3, s + 0.3); } }); };
  // マシンごとの7つのしるし
  G.drawMarks = (ctx, c, x, y, s, gap) => { const v = G.battleSave.load().won[c]; for (let i = 0; i < N; i++) { const X = x + (i - 3) * gap, on = v >> i & 1; ctx.fillStyle = on ? "#f8c830" : "#2a3048"; ctx.fillRect(X - s / 2, y - s / 2, s, s); if (s > 12) ui.text(ctx, String(i + 1), X, y + s * 0.3, on ? "#3a2800" : "#707890", s * 0.62, "center"); } };
  // ===== 手に入れたものの発表：新しいマシンとトロフィー =====
  let gn = null, gt = 0;
  G.scene.register("gain", {
    enter(p) { gn = p; gt = 0; G.sound.se("fanfare"); G.sound.bgm("bonus"); gn.step = p.cup >= 0 ? 0 : 1; if (gn.step === 0) G.fx.clear(); },
    update() { gt++; if (gt > 40 && (G.input.menu("confirm") || G.input.menu("cancel"))) { if (gn.step === 0 && gn.cars.length) { gn.step = 1; gt = 0; } else gn.next(); } },
    draw(ctx) {
      const W = G.W, k = Math.min(1, gt / 25), e = 1 - (1 - k) ** 3; ui.backdrop(ctx);
      if (gn.step === 0) { ui.title(ctx, "マシントロフィー ゲット！", W / 2, 130, G.UI.gold, 50, "center"); ui.text(ctx, `${G.CARS[gn.cup].name} で 7つの ステージを ぜんぶ クリアした！`, W / 2, 180, "#ffffff", 21, "center"); ctx.save(); ctx.globalAlpha = 0.25; ctx.translate(W / 2, 390); ctx.rotate(gt * 0.006); ctx.fillStyle = "#ffe090"; for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-34, -420); ctx.lineTo(34, -420); ctx.fill(); } ctx.restore(); G.drawTrophy(ctx, W / 2, 370, 26 * e, true); ui.showcase(ctx, gn.cup, G.session.players[0].color, W / 2, 620, 3.4); ui.text(ctx, gn.all ? "26台 ぜんぶの トロフィーが そろった！ きみは ほんものの 四駆王だ！" : `あつめた トロフィー ${G.battleSave.trophies()} / 26`, W / 2, 780, gn.all ? FC.YELLOW : "#ffffff", 22, "center"); }
      else { ui.title(ctx, "あたらしい マシンが つかえる！", W / 2, 140, G.UI.gold, 48, "center"); gn.cars.forEach((c, i) => { const q = Math.max(0, Math.min(1, (gt - i * 14) / 20)), x = W / 2 + (i - 1) * 370, d = G.CARS[c]; ctx.globalAlpha = q; ui.panel(ctx, x - 170, 230, 340, 400, { selected: true, accent: G.UI.gold }); ui.showcase(ctx, c, 1, x, 400, 3.6); ui.text(ctx, d.name.replace(/^BATT?LE /, ""), x, 540, G.UI.gold, 20, "center"); ui.text(ctx, `はやさ ${d.speed}　こうげき ${d.attack}　たいきゅう ${d.durability}`, x, 586, "#ffffff", 15, "center"); ctx.globalAlpha = 1; }); ui.text(ctx, "マシン選びで のりかえられます", W / 2, 700, "#c0c8e0", 18, "center"); }
      if (gt > 40) ui.footer(ctx, "Enter:つぎへ");
    },
  });
  // ===== トロフィー部屋 =====
  let ts = 0;
  G.scene.register("trophies", {
    enter() { G.sound.bgm("select"); ts = G.CAR_ORDER.indexOf(G.battleSave.load().car); }, update() { const I = G.input, C = 9; if (I.menu("cancel") || I.menu("confirm")) return G.scene.go("title"); if (I.menu("left")) ts = (ts + 25) % 26; if (I.menu("right")) ts = (ts + 1) % 26; if (I.menu("up") && ts >= C) ts -= C; if (I.menu("down") && ts + C < 26) ts += C; },
    draw(ctx) {
      const b = G.battleSave, n = b.trophies(); ui.backdrop(ctx); ui.header(ctx, "TROPHY"); G.drawTrophy(ctx, 470, 104, 4, n > 0); ui.text(ctx, `${n} / 26`, 510, 116, n ? G.UI.gold : "#a0a8c0", 30); ui.text(ctx, "おなじ マシンで 7つの ステージを ぜんぶ クリアすると もらえる", G.W / 2, 160, "#c0c8e0", 16, "center");
      for (let n = 0; n < 26; n++) { const i = G.CAR_ORDER[n], x = 84 + (n % 9) * 129 + (n >= 18 ? 64 : 0), y = 250 + Math.floor(n / 9) * 156, has = b.has(i), cup = b.trophy(i); ui.panel(ctx, x - 60, y - 66, 120, 146, n === ts ? { selected: true, accent: G.UI.gold } : { flat: true }); ctx.globalAlpha = has ? 1 : 0.16; if (!has) ctx.filter = "brightness(0.3)"; ui.carSprite(ctx, i, 1, x - (cup ? 20 : 0), y - 16, 1.6, 0); ctx.filter = "none"; ctx.globalAlpha = 1; if (cup) G.drawTrophy(ctx, x + 34, y - 16, 3.6, true); if (has) G.drawMarks(ctx, i, x, y + 58, 9, 14); else ui.text(ctx, "？", x, y - 4, "#8088a0", 30, "center"); }
      ui.panel(ctx, 200, 690, 800, 110, {}); const w = G.CAR_ORDER[ts], c = b.has(w); ui.title(ctx, c ? G.CARS[w].name : "？？？", G.W / 2, 732, b.trophy(w) ? G.UI.gold : "#ffffff", 26, "center"); if (c) G.drawMarks(ctx, w, G.W / 2, 768, 24, 32); else ui.text(ctx, `ステージ${b.needs(w)}を クリアすると つかえる`, G.W / 2, 776, "#c0c8e0", 18, "center"); ui.footer(ctx, "◀▶▲▼:えらぶ  ESC:もどる");
    },
  });
  // ===== ステージ選び（行ったことのある所から始める） =====
  const maps = {}; function mini(i) { if (maps[i]) return maps[i]; const M = G.BATTLE_STAGES[i], c = document.createElement("canvas"); c.width = 256; c.height = 192; const x = c.getContext("2d"), f = (k, l) => { x.fillStyle = k; for (const q of l) x.fillRect(q[0] * 4, q[1] * 4, q[2] * 4, q[3] * 4); }, TH = M.theme; x.fillStyle = (TH[M.base] || ["#94d0ec"])[0]; x.fillRect(0, 0, 256, 192); for (const q of M.surf) { x.fillStyle = (TH[q[0]] || { offroad: ["#6a4a24"], ice: ["#a8dcf0"] }[q[0]])[0]; x.beginPath(); x.ellipse(q[1] * 4, q[2] * 4, q[3] * 4, q[4] * 4, 0, 0, 7); x.fill(); } f("#2c3038", M.belts); f("#2868b0", M.low); f(TH.wall[1], M.walls); f("#f0c040", M.doors); for (const g of M.gates) f("#80f0ff", [[g[0] - 1, g[1] - 1, 2, 2], [g[2] - 1, g[3] - 1, 2, 2]]); if (M.night) { x.fillStyle = "rgba(10,12,40,.5)"; x.fillRect(0, 0, 256, 192); } return maps[i] = c; }
  G.scene.register("stageSelect", {
    enter() { G.sound.bgm("select"); sel = Math.min(N - 1, G.battleSave.load().reach); },
    update() { const I = G.input, open = Math.min(N - 1, S.reach); if (I.menu("cancel")) return G.scene.go("title"); if (I.menu("left")) sel = Math.max(0, sel - 1); if (I.menu("right")) sel = Math.min(open, sel + 1); if (I.menu("up") && sel > 3) sel -= 4; if (I.menu("down") && sel + 4 <= open) sel += 4; if (I.menu("confirm")) { G.session.mode = "battle"; I.players = 1; G.session.stage = sel; Object.assign(G.session.players[0], { car: S.car, color: S.color }); G.scene.go("carSelect", { player: 0 }); } },
    draw(ctx) { ui.backdrop(ctx); ui.header(ctx, "STAGE SELECT"); G.BATTLE_STAGES.forEach((M, i) => { const x = 40 + (i % 4) * 284 + (i > 3 ? 142 : 0), y = i > 3 ? 470 : 110, on = i <= S.reach, s = i === sel; ui.panel(ctx, x, y, 268, 326, s ? { selected: true, accent: G.UI.gold } : { flat: true }); ctx.globalAlpha = on ? 1 : 0.25; ctx.imageSmoothingEnabled = false; ctx.drawImage(mini(i), x + 14, y + 16, 240, 180); ctx.globalAlpha = 1; if (S.won[S.car] >> i & 1) { ui.text(ctx, "★", x + 236, y + 228, G.UI.gold, 18, "center"); } ui.text(ctx, "STAGE " + (i + 1), x + 134, y + 226, s ? G.UI.gold : "#a0a8c0", 13, "center"); ui.text(ctx, on ? M.jp : "？？？", x + 134, y + 258, "#ffffff", 20, "center"); ui.text(ctx, !on ? "まだ 行けない" : S.times[i] ? "さいそく " + fmt(S.times[i]) : "まだ クリアしていない", x + 134, y + 292, S.times[i] ? "#7ce0a0" : "#a0a8c0", 14, "center"); }); if (S.won[S.car] && S.won[S.car] !== 127) ui.text(ctx, `${G.CARS[S.car].name} の トロフィーまで あと ${[0, 1, 2, 3, 4, 5, 6].filter(i => !(S.won[S.car] >> i & 1)).length}ステージ`, G.W / 2, 826, G.UI.gold, 17, "center"); ui.footer(ctx, "◀▶:えらぶ  Enter:けってい  ESC:もどる"); },
  });
  // ===== エンディング：全ステージの成績と、マシンたちの行進 =====
  let E = null, et = 0;
  G.scene.register("ending", {
    enter(p) { E = p; et = 0; G.sound.bgm("ending"); }, update() { et++; if (et > 120 && (G.input.menu("confirm") || G.input.menu("cancel"))) G.scene.go("title"); },
    draw(ctx) {
      const b = G.battleSave.load(), p = G.session.players[0]; ui.backdrop(ctx); if (G.fireworks) G.fireworks(ctx, et); ui.title(ctx, "ぜんぶの ステージを せいは！", G.W / 2, 130, G.UI.gold, 50, "center"); ui.text(ctx, E.cont ? "350台の ライバルを たおした。きみが いちばんだ！" : "350台の ライバルを いちども つまずかずに たおした。きみは でんせつだ！", G.W / 2, 178, "#ffffff", 21, "center");
      ui.showcase(ctx, p.car, p.color, G.W / 2, 330, 4.2); ui.panel(ctx, 330, 490, 540, 196, {}); [["スコア", String(E.score)], ["いちばんのスコア", String(b.score)], ["さいそくの 合計", b.times.every(Boolean) ? fmt(b.times.reduce((a, c) => a + c, 0)) : "-"]].forEach(([a, c], i) => { ui.text(ctx, a, 370, 536 + i * 52, "#b0b8d0", 20); ui.text(ctx, c, 830, 536 + i * 52, "#ffffff", 24, "right"); });
      if (!(G.show3d && G.show3d.parade(ctx, et * 1.6, 762, et))) for (let i = 0; i < 26; i++) { const x = ((i * 96 - et * 1.6) % 2496 + 2496) % 2496 - 60; if (x < G.W + 60) ui.showcase(ctx, i, (i * 3 + 1) % 10, x, 770 + Math.sin(et * 0.08 + i) * 3, 1.6, { pedestal: false, angle: Math.PI }); } if (et > 120) ui.footer(ctx, "Enter:タイトルへ");
    },
  });
})(window.GAME);
