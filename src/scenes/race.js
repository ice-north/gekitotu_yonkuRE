// src/scenes/race.js - レース画面（描画の重ね順：地上 → 橋 → 橋の上 → 空中）
(function (G) {
  const FC = G.FC, ui = G.ui;
  let race = null, paused = false, overTimer = 0, finalLapShown = {};

  function humans() {
    const s = G.session;
    const list = [{ car: s.players[0].car, color: s.players[0].color, player: 0 }];
    if (s.mode === "vs") list.push({ car: s.players[1].car, color: s.players[1].color, player: 1 });
    return list;
  }

  function drawLevel(ctx, level) {
    const t = race.track;
    race.oils.forEach(o => { if (o.level === level) G.drawOil(ctx, o); });
    t.rocks.forEach(r => { if (r.level === level) G.drawRock(ctx, r); });
    t.boxes.forEach(b => { if (b.level === level && b.respawn <= race.time) G.drawBox(ctx, b, race.time); });
    race.rankings().slice().reverse()
      .filter(c => c.air <= 0 && t.level(c) === level)
      .forEach(c => G.drawCar(ctx, c, race));
  }

  G.scene.register("race", {
    enter(p) {
      race = new G.Race({ course: p.course, humans: humans(), ais: p.ais });
      G.currentRace = race;
      paused = false; overTimer = 0; finalLapShown = {};
    },
    update() {
      const I = G.input;
      if (I.menu("confirm") && race.countdown <= 0 && !race.over) paused = !paused;
      if (paused) { if (I.menu("cancel")) G.scene.go("title"); return; }
      race.update();
      // ファイナルラップ表示
      for (const c of race.cars) {
        if (c.human && !finalLapShown[c.player] && race.track.lapOf(c) === race.track.laps && !c.finished) {
          finalLapShown[c.player] = true;
          G.fx.text(c.x, c.y - 50, "FINAL LAP!", FC.YELLOW);
        }
      }
      if (race.over && ++overTimer > 90) G.scene.go("result", { race });
    },
    draw(ctx) {
      const art = G.courseArt.get(race.track);
      ctx.drawImage(art.base, 0, 0);
      G.trails.draw(ctx, 0);               // 地上のタイヤ痕・煙
      drawLevel(ctx, 0);
      if (art.bridge) ctx.drawImage(art.bridge, 0, 0);
      G.trails.draw(ctx, 1);               // 橋の上のタイヤ痕・煙
      drawLevel(ctx, 1);
      race.cars.filter(c => c.air > 0).forEach(c => G.drawCar(ctx, c, race));
      race.bombs.forEach(b => G.drawBomb(ctx, b, race.time));
      G.fx.draw(ctx);
      G.hud.draw(ctx, race);
      if (race.over) ui.shadowText(ctx, "FINISH!", G.W / 2, G.H / 2, FC.YELLOW, 64, "center");
      if (paused) {
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, G.W, G.H);
        ui.shadowText(ctx, "PAUSE", G.W / 2, G.H / 2 - 20, FC.WHITE, 48, "center");
        ui.text(ctx, "Enter:さいかい  ESC:タイトルへ", G.W / 2, G.H / 2 + 40, FC.GRAY, 18, "center");
      }
    },
  });
})(window.GAME);
