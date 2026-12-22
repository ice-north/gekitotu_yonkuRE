// src/scenes/battle.js - バトルモードの画面：進行・中断・結果
(function (G) {
  const FC = G.FC, ui = G.ui, KEY = "gekitotu.battle"; let R = null, paused = false, sel = 0, best = null, rec = false;
  const load = () => { try { const q = JSON.parse(localStorage.getItem(KEY)) || {}; return { score: +q.score || 0, kills: +q.kills || 0, time: +q.time || 0 }; } catch (e) { return { score: 0, kills: 0, time: 0 }; } }, save = () => { try { localStorage.setItem(KEY, JSON.stringify(best)); } catch (e) { /* 保存できない環境でも遊べる */ } };
  const begin = (from, score, time) => { const p = G.session.players[0]; R = new G.Arena({ car: p.car, color: p.color, from, score, time }); G.currentBattle = R; G.cam.reset(); G.fx.clear(); G.trails.init(); G.arenaView.reset(); paused = false; sel = 0; rec = false; };
  function finish() { const t = R.time + R.startTime, win = R.state === "win"; rec = R.score > best.score; if (rec) best.score = R.score; best.kills = Math.max(best.kills, R.dead); if (win && (!best.time || t < best.time)) best.time = t; save(); }
  G.scene.register("battle", {
    enter(p) { best = load(); begin(p.from || 0, 0, 0); },
    update() {
      const I = G.input; if (paused) { if (I.menu("cancel")) G.scene.go("mode"); else if (I.pausePressed() || I.menu("confirm")) paused = false; return; }
      if (I.keyPressed("KeyG")) G.hd2d.toggle(); if (R.state === "play" && I.pausePressed()) { paused = true; return; }
      R.update(); G.cam.update(); if (R.state === "play") return; if (R.overT === 60) finish(); if (R.overT < 90) return;
      const n = R.state === "win" ? 2 : 3; if (I.menu("up")) sel = (sel + n - 1) % n; if (I.menu("down")) sel = (sel + 1) % n;
      if (I.menu("confirm")) { const a = R.state === "win" ? ["again", "quit"][sel] : ["cont", "again", "quit"][sel]; if (a === "quit") G.scene.go("mode"); else if (a === "again") begin(0, 0, 0); else begin(Math.floor(R.dead / 10) * 10, 0, R.time + R.startTime); }
    },
    draw(ctx) {
      G.arenaView.draw(ctx, R); G.fx.drawOverlay(ctx);
      if (paused) { ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(0, 0, G.W, G.H); ui.shadowText(ctx, "PAUSE", G.W / 2, G.H / 2 - 20, FC.WHITE, 48, "center"); ui.text(ctx, "十字キー：むき　Z / A：アクセル　X / B：ブレーキ　C / RB：ダッシュ", G.W / 2, G.H / 2 + 40, FC.WHITE, 19, "center"); ui.text(ctx, "Enter:さいかい  ESC:やめる", G.W / 2, G.H / 2 + 84, "#b0b8d0", 18, "center"); }
      if (R.state !== "play" && R.overT > 60) {
        const win = R.state === "win", from = Math.floor(R.dead / 10) * 10; ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(0, 0, G.W, G.H); ui.panel(ctx, 280, 190, 640, 520, { selected: win, accent: win ? G.UI.gold : FC.RED });
        ui.title(ctx, win ? "50台 ぜんぶ こわした！" : "GAME OVER", G.W / 2, 262, win ? G.UI.gold : "#ff7a6a", win ? 38 : 48, "center");
        [["こわした数", R.dead + " / " + G.ARENA.TOTAL], ["スコア", String(R.score) + (rec ? "  きろく更新！" : "")], ["じかん", G.arenaView.fmt(R.time + R.startTime)], ["いちばんのスコア", String(best.score)]].forEach(([a, b], i) => { ui.text(ctx, a, 350, 326 + i * 42, "#b0b8d0", 18); ui.text(ctx, b, 850, 326 + i * 42, i === 1 && rec ? FC.YELLOW : "#ffffff", 20, "right"); });
        (win ? ["もういちど", "モードせんたくへ"] : [`つづきから（のこり${G.ARENA.TOTAL - from}台・スコア0から）`, "さいしょから", "モードせんたくへ"]).forEach((t, i) => { const y = 520 + i * 56; ui.panel(ctx, 330, y, 540, 48, sel === i ? { selected: true, accent: G.UI.gold } : { flat: true }); ui.text(ctx, t, G.W / 2, y + 31, sel === i ? G.UI.gold : "#c8cede", 19, "center"); });
      }
    },
  });
})(window.GAME);
