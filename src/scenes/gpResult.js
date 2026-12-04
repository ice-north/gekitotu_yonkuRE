// src/scenes/gpResult.js - グランプリ総合結果
(function (G) {
  const FC = G.FC, ui = G.ui;
  let rows = [], t = 0;

  G.scene.register("gpResult", {
    enter() {
      t = 0;
      rows = Object.values(G.session.gp.standings).sort((a, b) => b.points - a.points || b.kos - a.kos);
    },
    update() {
      t++;
      if (t > 60 && G.input.menu("confirm")) { G.session.gp = null; G.scene.go("title"); }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "GRAND PRIX RESULT", FC.YELLOW);
      const champ = rows[0];
      ui.shadowText(ctx, champ.human ? `${champ.player + 1}P ゆうしょう！` : "CPU ゆうしょう…", G.W / 2, 120,
        champ.human ? FC.YELLOW : FC.GRAY, 34, "center");
      ui.carSprite(ctx, champ.carIdx, champ.colorIdx, G.W / 2, 200, 3, Math.floor(t / 8) % 2);
      ui.text(ctx, "そうごう = じゅんいpt ＋ KO×" + G.KO_POINTS + "pt", G.W / 2, 290, FC.GRAY, 16, "center");
      rows.forEach((r, i) => {
        const y = 350 + i * 76;
        ctx.fillStyle = r.human ? "rgba(200,48,40,0.18)" : "rgba(255,255,255,0.04)";
        ctx.fillRect(180, y - 38, G.W - 360, 66);
        ui.shadowText(ctx, `${i + 1}`, 220, y + 8, i === 0 ? FC.YELLOW : FC.WHITE, 32);
        ui.carSprite(ctx, r.carIdx, r.colorIdx, 300, y - 5, 1.25, 0);
        ui.text(ctx, r.human ? `${r.player + 1}P` : "CPU", 360, y - 8, r.human ? FC.RED : FC.GRAY, 14);
        ui.text(ctx, r.name, 360, y + 16, FC.WHITE, 15);
        ui.text(ctx, `WIN ${r.wins}`, 740, y + 8, FC.CYAN, 14, "center");
        ui.text(ctx, `KO ${r.kos}`, 840, y + 8, FC.PINK, 14, "center");
        ui.shadowText(ctx, r.points + "pt", 960, y + 10, FC.YELLOW, 24, "center");
      });
      ui.footer(ctx, "Enter:タイトルへ");
    },
  });
})(window.GAME);
