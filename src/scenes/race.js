// src/scenes/race.js - レース画面（描画の重ね順：地上 → 橋 → 橋の上 → 空中）
(function (G) {
  const FC = G.FC, ui = G.ui;
  let race = null, paused = false, overTimer = 0, finalLapShown = {};

  function humans() {
    const s = G.session;
    if (s.mode === "career") {   // キャリア：パワーアップ込みのマシン
      const me = G.career.active();                // 乗っているマシン＋装着パーツの性能
      const rs = G.career.raceSetup || {};          // 準備画面で選んだブースト（perks に合成済み）と持ち込みアイテム
      return [{ car: me.car, color: me.color, player: 0, stats: G.career.stats(), perks: rs.perks || G.career.perksOf(me.car),
        carry: rs.carry || [], startSpecial: rs.startSpecial }];
    }
    const list = [{ car: s.players[0].car, color: s.players[0].color, player: 0 }];
    if (s.mode === "vs") list.push({ car: s.players[1].car, color: s.players[1].color, player: 1 });
    return list;
  }

  function drawLevel(ctx, race, level) {
    const t = race.track;
    race.oils.forEach(o => { if (o.level === level) G.drawOil(ctx, o); });
    t.rocks.forEach(r => { if (r.level === level) G.drawRock(ctx, r, race.time); });
    t.boxes.forEach(b => { if (b.level === level && b.respawn <= race.time) G.drawBox(ctx, b, race.time); });
    const here = race.cars.filter(c => !c.finished && t.level(c) === level);
    here.forEach(c => G.drawCarShadow(ctx, c));            // 影を先に（ジャンプ中の車の影も地面に）
    here.filter(c => c.air <= 0)
      .sort((a, b) => a.y - b.y)                          // 画面の奥（上）から手前へ
      .forEach(c => G.drawCar(ctx, c, race));
  }

  // コースと車（HUD以外）を描く。フリーラン画面でも使う
  G.drawRaceWorld = function (ctx, race) {
    const art = G.courseArt.get(race.track);
    if (G.hd2d.on) G.hd2d.usePools(race.track);   // 車を照らすスポットライトの位置（コースごと）
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, G.W, G.H);
    ctx.save();
    ctx.translate(G.cam.x, G.cam.y);     // 画面ゆれ（コースと車だけ。HUDは揺らさない）
    ctx.drawImage(art.base, 0, 0);
    G.trails.draw(ctx, 0, race.cars);    // 地上のタイヤ痕・粉
    drawLevel(ctx, race, 0);
    if (art.bridge) ctx.drawImage(art.bridge, 0, 0);
    G.trails.draw(ctx, 1, race.cars);    // 橋の上のタイヤ痕・粉
    drawLevel(ctx, race, 1);
    race.cars.filter(c => c.air > 0 && !c.finished).sort((a, b) => a.y - b.y).forEach(c => G.drawCar(ctx, c, race));
    race.bombs.forEach(b => G.drawBomb(ctx, b, race.time));
    G.fx.draw(ctx);
    ctx.restore();
    G.hd2d.apply(ctx);                   // HD-2D風の光とボケ（HUDより前）
  };

  G.scene.register("race", {
    enter(p) {
      race = new G.Race({ course: p.course, humans: humans(), ais: p.ais });
      G.currentRace = race;
      G.cam.reset();
      paused = false; overTimer = 0; finalLapShown = {};
    },
    update() {
      const I = G.input;
      if (paused) {
        if (I.menu("cancel")) G.scene.go(G.session.mode === "career" ? "career" : "title");   // Esc／Bボタン：やめる
        else if (I.pausePressed() || I.menu("confirm")) paused = false; // Enter／START：再開
        return;
      }
      if (I.keyPressed("KeyG")) G.hd2d.toggle();
      if (I.pausePressed() && race.countdown <= 0 && !race.over) { paused = true; return; }
      race.update();
      G.cam.update();
      // 周回が変わったら帯（バナー）を出す。最終周は FINAL LAP!
      const multi = race.cars.filter(h => h.human).length > 1;
      for (const c of race.cars) {
        if (!c.human || c.finished) continue;
        const lap = race.track.lapOf(c), tag = multi ? `${c.player + 1}P  ` : "";
        if (lap === race.track.laps && !finalLapShown[c.player]) {
          finalLapShown[c.player] = true;
          G.fx.banner(tag + "FINAL LAP!", FC.YELLOW);
        } else if (lap > (c.lapShown || 1) && lap < race.track.laps) {
          G.fx.banner(`${tag}LAP ${lap}/${race.track.laps}`, FC.CYAN);
        }
        c.lapShown = Math.max(c.lapShown || 1, lap);
      }
      if (race.over && ++overTimer > 90) G.scene.go("result", { race });
    },
    draw(ctx) {
      G.drawRaceWorld(ctx, race);
      G.hud.draw(ctx, race);
      G.fx.drawOverlay(ctx);
      if (race.over) ui.shadowText(ctx, "FINISH!", G.W / 2, G.H / 2, FC.YELLOW, 64, "center");
      if (paused) {
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, G.W, G.H);
        ui.shadowText(ctx, "PAUSE", G.W / 2, G.H / 2 - 20, FC.WHITE, 48, "center");
        ui.text(ctx, G.session.mode === "career" ? "Enter:さいかい  ESC:リタイア（賞金なし）" : "Enter:さいかい  ESC:タイトルへ", G.W / 2, G.H / 2 + 40, FC.GRAY, 18, "center");
      }
    },
  });
})(window.GAME);
