// src/scenes/battle.js - バトルの画面：ステージの進行・中断・結果・ステージ選び・エンディング、それと記録
(function (G) {
  const FC = G.FC, ui = G.ui, KEY = "gekitotu.battle2", N = 7; let R = null, paused = false, lostPad = false, sel = 0, S = null, rec = false, fast = false, run = null;
  // ===== 記録 =====  reach … 行ったことのあるステージ（0〜6、7＝全クリア）  score … 最高  times … ステージごとの最短（フレーム）
  const num = (v, a, b, d) => typeof v === "number" && isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d, blank = () => ({ v: 1, reach: 0, score: 0, times: Array(N).fill(0), car: 18, color: 0 });
  G.battleSave = {
    load() { if (S) return S; let q = null; try { q = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* はじめから */ } S = blank(); if (q && q.v === 1) { S.reach = num(q.reach, 0, N, 0); S.score = num(q.score, 0, 99999999, 0); S.car = num(q.car, 0, G.CARS.length - 1, 18); S.color = num(q.color, 0, G.BODY_COLORS.length - 1, 0); if (Array.isArray(q.times)) for (let i = 0; i < N; i++) S.times[i] = num(q.times[i], 0, 9999999, 0); } return S; },
    save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも遊べる */ } },
    setCar(p) { this.load(); S.car = p.car; S.color = p.color; this.save(); }, forget() { S = null; },
  };
  const fmt = (t) => G.arenaView.fmt(t), pick = (n) => { const I = G.input; if (I.menu("up")) sel = (sel + n - 1) % n; if (I.menu("down")) sel = (sel + 1) % n; return I.menu("confirm"); };
  // stage 番目を始める。from＝こわした数の区切り、time＝そのステージで使った時間（続きから）
  function begin(stage, from, score, time) { const p = G.session.players[0]; R = new G.Arena({ car: p.car, color: p.color, stage, from: from || 0, score: score || 0, time: time || 0 }); G.currentBattle = R; G.cam.reset(); G.fx.clear(); G.trails.init(); G.arenaView.reset(); G.input.takeLost(); paused = lostPad = false; sel = 0; rec = fast = false; }
  function finish() { G.battleSave.load(); const t = R.time + R.startTime, k = R.stage; rec = R.score > S.score; if (rec) S.score = R.score; if (R.state === "win") { S.reach = Math.max(S.reach, k + 1); fast = !S.times[k] || t < S.times[k]; if (fast) S.times[k] = t; run.time += t; } G.battleSave.save(); }
  const rows = () => R.state === "win" ? (R.stage < N - 1 ? ["つぎの ステージへ", "おわる"] : ["エンディングへ"]) : [`つづきから（のこり ${G.ARENA.TOTAL - Math.floor(R.dead / 10) * 10}台・スコア0から）`, "この ステージの さいしょから", "タイトルへ"];
  G.scene.register("battle", {
    enter(p) { run = { time: 0, cont: p.stage > 0 }; begin(p.stage || 0); },
    update() {
      const I = G.input; if (I.takeLost() && R.state === "play" && !paused) { paused = lostPad = true; return; }
      if (paused) { if (I.menu("cancel")) G.scene.go("title"); else if (I.pausePressed() || I.menu("confirm")) paused = lostPad = false; return; }
      if (I.keyPressed("KeyG")) G.hd2d.toggle(); if (R.state === "play" && I.pausePressed()) { paused = true; return; }
      R.update(); G.cam.update(); if (R.state === "play") return; if (R.overT === 60) finish(); if (R.overT < 90) return;
      if (!pick(rows().length)) return; const t = R.time + R.startTime;
      if (R.state === "win") { if (R.stage === N - 1) G.scene.go("ending", { score: R.score, time: run.time, cont: run.cont }); else if (sel === 0) begin(R.stage + 1, 0, R.score); else G.scene.go("title"); }
      else { run.cont = true; if (sel === 0) begin(R.stage, Math.floor(R.dead / 10) * 10, 0, t); else if (sel === 1) begin(R.stage); else G.scene.go("title"); }
    },
    draw(ctx) {
      G.arenaView.draw(ctx, R); G.fx.drawOverlay(ctx); const L = G.input.label;
      if (paused) { ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(0, 0, G.W, G.H); ui.shadowText(ctx, "PAUSE", G.W / 2, G.H / 2 - 20, FC.WHITE, 48, "center"); if (lostPad) ui.text(ctx, "パッドが はずれました。つなぎなおすか、キーボードで つづけられます", G.W / 2, G.H / 2 - 100, FC.YELLOW, 20, "center"); ui.text(ctx, `十字キー：むき　${L("gas")}：アクセル　${L("stop")}：ブレーキ　${L("dash")}：ダッシュ`, G.W / 2, G.H / 2 + 40, FC.WHITE, 19, "center"); ui.text(ctx, `${L("pause")}：さいかい　${L("back")}：やめる`, G.W / 2, G.H / 2 + 84, "#b0b8d0", 18, "center"); }
      if (R.state === "play" || R.overT <= 60) return;
      const win = R.state === "win", b = G.battleSave.load(), l = rows(); ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(0, 0, G.W, G.H); ui.panel(ctx, 270, 190, 660, 520, { selected: win, accent: win ? G.UI.gold : FC.RED });
      ui.title(ctx, win ? `STAGE ${R.stage + 1} クリア！` : "GAME OVER", G.W / 2, 262, win ? G.UI.gold : "#ff7a6a", win ? 42 : 48, "center");
      [["こわした数", R.dead + " / " + G.ARENA.TOTAL], ["スコア", String(R.score) + (rec ? "  きろく更新！" : "")], ["じかん", fmt(R.time + R.startTime) + (fast ? "  さいそく！" : win && b.times[R.stage] ? "  （さいそく " + fmt(b.times[R.stage]) + "）" : "")], ["いちばんのスコア", String(b.score)]].forEach(([a, c], i) => { ui.text(ctx, a, 340, 326 + i * 42, "#b0b8d0", 18); ui.text(ctx, c, 860, 326 + i * 42, (i === 1 && rec) || (i === 2 && fast) ? FC.YELLOW : "#ffffff", 20, "right"); });
      l.forEach((t, i) => { const y = 520 + i * 56; ui.panel(ctx, 320, y, 560, 48, sel === i ? { selected: true, accent: G.UI.gold } : { flat: true }); ui.text(ctx, t, G.W / 2, y + 31, sel === i ? G.UI.gold : "#c8cede", 19, "center"); });
    },
  });
  // ===== ステージ選び（行ったことのある所から始める） =====
  const maps = {}; function mini(i) { if (maps[i]) return maps[i]; const M = G.BATTLE_STAGES[i], c = document.createElement("canvas"); c.width = 256; c.height = 192; const x = c.getContext("2d"), f = (k, l) => { x.fillStyle = k; for (const q of l) x.fillRect(q[0] * 4, q[1] * 4, q[2] * 4, q[3] * 4); }, TH = M.theme; x.fillStyle = (TH[M.base] || ["#94d0ec"])[0]; x.fillRect(0, 0, 256, 192); for (const q of M.surf) { x.fillStyle = (TH[q[0]] || { offroad: ["#6a4a24"], ice: ["#a8dcf0"] }[q[0]])[0]; x.beginPath(); x.ellipse(q[1] * 4, q[2] * 4, q[3] * 4, q[4] * 4, 0, 0, 7); x.fill(); } f("#2c3038", M.belts); f("#2868b0", M.low); f(TH.wall[1], M.walls); f("#f0c040", M.doors); for (const g of M.gates) f("#80f0ff", [[g[0] - 1, g[1] - 1, 2, 2], [g[2] - 1, g[3] - 1, 2, 2]]); if (M.night) { x.fillStyle = "rgba(10,12,40,.5)"; x.fillRect(0, 0, 256, 192); } return maps[i] = c; }
  G.scene.register("stageSelect", {
    enter() { sel = Math.min(N - 1, G.battleSave.load().reach); },
    update() { const I = G.input, open = Math.min(N - 1, S.reach); if (I.menu("cancel")) return G.scene.go("title"); if (I.menu("left")) sel = Math.max(0, sel - 1); if (I.menu("right")) sel = Math.min(open, sel + 1); if (I.menu("up") && sel > 3) sel -= 4; if (I.menu("down") && sel + 4 <= open) sel += 4; if (I.menu("confirm")) { G.session.mode = "battle"; I.players = 1; G.session.stage = sel; Object.assign(G.session.players[0], { car: S.car, color: S.color }); G.scene.go("carSelect", { player: 0 }); } },
    draw(ctx) { ui.backdrop(ctx); ui.header(ctx, "STAGE SELECT"); G.BATTLE_STAGES.forEach((M, i) => { const x = 40 + (i % 4) * 284 + (i > 3 ? 142 : 0), y = i > 3 ? 470 : 110, on = i <= S.reach, s = i === sel; ui.panel(ctx, x, y, 268, 326, s ? { selected: true, accent: G.UI.gold } : { flat: true }); ctx.globalAlpha = on ? 1 : 0.25; ctx.imageSmoothingEnabled = false; ctx.drawImage(mini(i), x + 14, y + 16, 240, 180); ctx.globalAlpha = 1; ui.text(ctx, "STAGE " + (i + 1), x + 134, y + 226, s ? G.UI.gold : "#a0a8c0", 13, "center"); ui.text(ctx, on ? M.jp : "？？？", x + 134, y + 258, "#ffffff", 20, "center"); ui.text(ctx, !on ? "まだ 行けない" : S.times[i] ? "さいそく " + fmt(S.times[i]) : "まだ クリアしていない", x + 134, y + 292, S.times[i] ? "#7ce0a0" : "#a0a8c0", 14, "center"); }); ui.footer(ctx, "◀▶:えらぶ  Enter:けってい  ESC:もどる"); },
  });
  // ===== エンディング：全ステージの成績と、マシンたちの行進 =====
  let E = null, et = 0;
  G.scene.register("ending", {
    enter(p) { E = p; et = 0; }, update() { et++; if (et > 120 && (G.input.menu("confirm") || G.input.menu("cancel"))) G.scene.go("title"); },
    draw(ctx) {
      const b = G.battleSave.load(), p = G.session.players[0]; ui.backdrop(ctx); ui.title(ctx, "ぜんぶの ステージを せいは！", G.W / 2, 130, G.UI.gold, 50, "center"); ui.text(ctx, E.cont ? "350台の ライバルを たおした。きみが いちばんだ！" : "350台の ライバルを いちども つまずかずに たおした。きみは でんせつだ！", G.W / 2, 178, "#ffffff", 21, "center");
      ui.showcase(ctx, p.car, p.color, G.W / 2, 330, 4.2); ui.panel(ctx, 330, 490, 540, 196, {}); [["スコア", String(E.score)], ["いちばんのスコア", String(b.score)], ["さいそくの 合計", b.times.every(Boolean) ? fmt(b.times.reduce((a, c) => a + c, 0)) : "-"]].forEach(([a, c], i) => { ui.text(ctx, a, 370, 536 + i * 52, "#b0b8d0", 20); ui.text(ctx, c, 830, 536 + i * 52, "#ffffff", 24, "right"); });
      for (let i = 0; i < 26; i++) { const x = ((i * 96 - et * 1.6) % 2496 + 2496) % 2496 - 60; if (x < G.W + 60) ui.showcase(ctx, i, (i * 3 + 1) % 10, x, 770 + Math.sin(et * 0.08 + i) * 3, 1.6, { pedestal: false, angle: Math.PI }); } if (et > 120) ui.footer(ctx, "Enter:タイトルへ");
    },
  });
})(window.GAME);
