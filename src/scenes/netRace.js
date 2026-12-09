// src/scenes/netRace.js - オンライン対戦のレース画面
// ホスト：ふつうにレースを計算して状態を配る。参加者：操作を送り、届いた状態を表示する
(function (G) {
  const FC = G.FC, ui = G.ui, on = G.online, net = G.net;
  let race = null, overTimer = 0, finalLapShown = false, waitT = 0, menu = false;

  G.scene.register("netRace", {
    enter(msg) {
      race = on.buildRace(msg);
      G.currentRace = race;
      G.cam.reset();
      overTimer = 0; finalLapShown = false; waitT = 0; menu = false;
    },
    update() {
      const I = G.input;
      if (net.error && !on.isHost) { if (I.menu("confirm") || I.menu("cancel")) { on.leave(); G.scene.go("title"); } return; }
      // ESC：ぬけるか確認（オンラインなのでゲームは止まらない）
      if (I.keyPressed("Escape") || I.pressed(0, "start")) menu = !menu;
      if (menu && I.menu("cancel") && !I.keyPressed("Escape")) { on.leave(); G.scene.go("title"); return; }
      if (I.keyPressed("KeyG")) G.hd2d.toggle();

      if (on.isHost) on.hostStep();
      else {
        on.sendInput();
        if (!on.guestStep()) { waitT++; return; }
      }
      G.cam.update();

      const me = on.myCar;
      if (me && !me.finished) {
        const lap = race.track.lapOf(me);
        if (lap === race.track.laps && !finalLapShown) { finalLapShown = true; G.fx.banner("FINAL LAP!", FC.YELLOW); }
        else if (lap > (me.lapShown || 1) && lap < race.track.laps) G.fx.banner(`LAP ${lap}/${race.track.laps}`, FC.CYAN);
        me.lapShown = Math.max(me.lapShown || 1, lap);
      }
      if (race.over && ++overTimer > 90) {
        on.race = null;
        G.scene.go("result", { race });
      }
    },
    draw(ctx) {
      G.drawRaceWorld(ctx, race);
      G.hud.draw(ctx, race);
      G.fx.drawOverlay(ctx);
      if (!on.isHost && !on.snaps.length) {
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, G.W, G.H);
        ui.text(ctx, "ホストと どうき中…", G.W / 2, G.H / 2, FC.CYAN, 24, "center");
      }
      if (race.over) ui.shadowText(ctx, "FINISH!", G.W / 2, G.H / 2, FC.YELLOW, 64, "center");
      if (on.messageT > 0) { on.messageT--; ui.text(ctx, on.message, G.W / 2, 150, FC.CYAN, 18, "center"); }
      if (net.error && !on.isHost) {
        ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(0, 0, G.W, G.H);
        ui.text(ctx, net.error, G.W / 2, G.H / 2, FC.RED, 24, "center");
        ui.text(ctx, "Enter:タイトルへ", G.W / 2, G.H / 2 + 40, FC.GRAY, 18, "center");
      } else if (menu) {
        ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, G.H / 2 - 70, G.W, 140);
        ui.shadowText(ctx, on.isHost ? "へやを とじて ぬけますか？" : "レースから ぬけますか？", G.W / 2, G.H / 2 - 10, FC.WHITE, 30, "center");
        ui.text(ctx, "ESC/START:つづける   Backspace/Bボタン:ぬける（ゲームは止まりません）", G.W / 2, G.H / 2 + 35, FC.GRAY, 16, "center");
      }
    },
  });
})(window.GAME);
