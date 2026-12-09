// src/scenes/result.js - レース結果（順位pt＋KOボーナス）
(function (G) {
  const FC = G.FC, ui = G.ui;
  let rows = [], course = null, t = 0;

  const keyOf = (c) => c.human ? "P" + c.player : "C" + c.carIdx;
  G.labelOf = (c) => c.human ? c.label || (c.player + 1) + "P" : "CPU";

  // グランプリ開始
  G.startGrandPrix = function () {
    const p0 = G.session.players[0];
    G.session.gp = { round: 0, roster: G.pickRivals([p0.car], G.RULES.totalCars - 1), standings: {} };
    G.scene.go("race", { course: 0, ais: G.session.gp.roster });
  };

  G.scene.register("result", {
    enter(p) {
      t = 0;
      rows = p.race.results();
      course = p.race.course;
      const gp = G.session.gp;
      if (G.session.mode === "gp" && gp) {
        for (const r of rows) {
          const k = keyOf(r.car);
          const st = gp.standings[k] || (gp.standings[k] = { carIdx: r.car.carIdx, colorIdx: r.car.colorIdx,
            name: r.car.name, human: r.car.human, player: r.car.player, points: 0, kos: 0, wins: 0 });
          st.points += r.points; st.kos += r.kos; if (r.rank === 0) st.wins++;
        }
      }
    },
    update() {
      t++;
      const I = G.input, gp = G.session.gp;
      if (t < 30) return;
      if (G.session.mode === "online") {
        // オンライン：ホストがロビーへ戻すと全員ロビーへ。参加者はホストを待つ
        if (I.menu("confirm") && G.online.isHost) { G.scene.go("online", { lobby: true }); G.online.broadcastLobby(); }
        if (I.menu("cancel")) { G.online.leave(); G.scene.go("title"); }
        return;
      }
      if (I.menu("confirm")) {
        if (G.session.mode === "gp") {
          gp.round++;
          if (gp.round < G.COURSES.length) G.scene.go("race", { course: gp.round, ais: gp.roster });
          else G.scene.go("gpResult");
        } else G.scene.go("courseSelect");
      }
      if (I.menu("cancel") && G.session.mode !== "gp") G.scene.go("title");
    },
    draw(ctx) {
      ui.backdrop(ctx);
      const gp = G.session.mode === "gp" ? G.session.gp : null;
      ui.header(ctx, gp ? `RACE RESULT  ${gp.round + 1}/${G.COURSES.length}` : "RACE RESULT", FC.YELLOW);
      ui.text(ctx, course.name, G.W / 2, 100, FC.CYAN, 22, "center");

      const cols = [90, 170, 300, 640, 760, 860, 960, 1080];
      ["POS", "", "MACHINE", "TIME", "KO", "じゅんい", "KO", "TOTAL"].forEach((h, i) =>
        ui.text(ctx, h, cols[i], 150, FC.GRAY, 12, i >= 3 ? "center" : "left"));
      rows.forEach((r, i) => {
        if (t < 20 + i * 10) return;
        const y = 200 + i * 80, c = r.car;
        ctx.fillStyle = c.human ? "rgba(200,48,40,0.18)" : "rgba(255,255,255,0.04)";
        ctx.fillRect(60, y - 40, G.W - 120, 70);
        ui.shadowText(ctx, `${i + 1}`, cols[0], y + 8, i === 0 ? FC.YELLOW : FC.WHITE, 34);
        ui.carSprite(ctx, c.carIdx, c.colorIdx, cols[1] + 30, y - 5, 1.25, 0);
        ui.text(ctx, G.labelOf(c), cols[2], y - 10, c.human ? G.playerColor(c) : FC.GRAY, 14);
        ui.text(ctx, c.name, cols[2], y + 16, FC.WHITE, 15);
        const time = r.time != null ? (r.time - G.RULES.countdown) / 60 : null;
        ui.text(ctx, time != null ? time.toFixed(2) : "--", cols[3], y + 8, FC.WHITE, 16, "center");
        ui.text(ctx, r.kos, cols[4], y + 8, FC.PINK, 18, "center");
        ui.text(ctx, "+" + r.racePts, cols[5], y + 8, FC.WHITE, 16, "center");
        ui.text(ctx, "+" + r.koPts, cols[6], y + 8, FC.PINK, 16, "center");
        ui.shadowText(ctx, r.points + "pt", cols[7], y + 10, FC.YELLOW, 22, "center");
      });
      const online = G.session.mode === "online";
      ui.footer(ctx, online ? (G.online.isHost ? "Enter:ロビーへ  ESC:へやを とじる" : "ホストが ロビーに もどるのを まっています…  ESC:ぬける")
        : gp ? "Enter:つぎへ" : "Enter:コースセレクト  ESC:タイトル");
    },
  });
})(window.GAME);
