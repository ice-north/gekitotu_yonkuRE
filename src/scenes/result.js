// src/scenes/result.js - レース結果（順位pt＋KOボーナス）
(function (G) {
  const FC = G.FC, ui = G.ui;
  let rows = [], course = null, t = 0, reward = null;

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
      reward = G.session.mode === "career" ? G.career.reward(rows) : null;   // キャリア：賞金を受け取る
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
      if (G.session.mode === "career") {
        if (I.menu("confirm") || I.menu("cancel")) G.scene.go("career", { races: true });
        return;
      }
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
        // 下位から順に右から滑り込むカード。1位は金色に光る
        const k = Math.max(0, Math.min(1, (t - 12 - (rows.length - 1 - i) * 7) / 16));
        if (k <= 0) return;
        const e = 1 - Math.pow(1 - k, 3), dx = (1 - e) * 260;
        const y = 200 + i * 80, c = r.car;
        ctx.save();
        ctx.globalAlpha = e;
        ctx.translate(dx, 0);
        ui.panel(ctx, 60, y - 40, G.W - 120, 70, i === 0 ? { selected: true, accent: G.UI.gold } : c.human ? { accent: G.playerColor(c) } : { flat: true });
        ui.shadowText(ctx, `${i + 1}`, cols[0], y + 12, i === 0 ? G.UI.gold : i < 3 ? "#d8e4f0" : "#9aa3b8", 40);
        ui.showcase(ctx, c.carIdx, c.colorIdx, cols[1] + 30, y - 2, 1.5, { pedestal: false, angle: -Math.PI / 2 });
        ui.text(ctx, G.labelOf(c), cols[2], y - 10, c.human ? G.playerColor(c) : FC.GRAY, 14);
        ui.text(ctx, c.name, cols[2], y + 16, FC.WHITE, 15);
        const time = r.time != null ? (r.time - G.RULES.countdown) / 60 : null;
        ui.text(ctx, time != null ? time.toFixed(2) : "--", cols[3], y + 8, FC.WHITE, 16, "center");
        ui.text(ctx, r.kos, cols[4], y + 8, FC.PINK, 18, "center");
        ui.text(ctx, "+" + r.racePts, cols[5], y + 8, FC.WHITE, 16, "center");
        ui.text(ctx, "+" + r.koPts, cols[6], y + 8, FC.PINK, 16, "center");
        ui.shadowText(ctx, r.points + "pt", cols[7], y + 10, G.UI.gold, 26, "center");
        ctx.restore();
      });
      if (reward) {
        const r = reward, y = 690;
        ui.panel(ctx, 200, y, G.W - 400, 130, { selected: true, accent: r.league.color });
        ui.text(ctx, `${r.league.name}リーグ  ${r.rank + 1}位` + (r.newBest ? "  ベスト更新！" : ""), 230, y + 34, r.league.color, 18);
        ui.text(ctx, `じゅんい賞金 ${r.prize} G   KO賞金 ${r.koPrize} G（${r.kos}回）` + (r.gold ? "  ゴールドチケット×1.5" : ""), 230, y + 66, FC.WHITE, 17);
        if (r.returned) ui.text(ctx, `使わなかった持ち込みアイテム ${r.returned}個を もどしました`, 230, y + 96, G.UI.cyan, 14);
        ui.shadowText(ctx, `+${Math.round((r.prize + r.koPrize) * Math.min(1, Math.max(0, (t - 50) / 40)))} G`, G.W - 230, y + 72, G.UI.gold, 40, "right");   // 数字がカウントアップ
        ui.text(ctx, `しょじきん ${G.career.data.money} G`, G.W - 230, y + 104, FC.GRAY, 15, "right");
        if (r.unlocked) {
          const txt = r.unlocked === "champion" ? "★ 全リーグ制覇！ チャンピオン！ ★" : `${r.unlocked}リーグが ひらいた！`;
          if (t % 40 < 30) ui.shadowText(ctx, txt, G.W / 2, y + 104, FC.CYAN, 20, "center");
        }
      }
      const online = G.session.mode === "online";
      ui.footer(ctx, reward ? "Enter:つぎへ" : online ? (G.online.isHost ? "Enter:ロビーへ  ESC:へやを とじる" : "ホストが ロビーに もどるのを まっています…  ESC:ぬける")
        : gp ? "Enter:つぎへ" : "Enter:コースセレクト  ESC:タイトル");
    },
  });
})(window.GAME);
