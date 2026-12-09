// src/scenes/freeRun.js - フリーラン（挙動テスト）
// ひとりで自由に走る。CPUなし・ゴールなし。ダミー車の出し入れ、調整値をその場で変更できる
(function (G) {
  const FC = G.FC, ui = G.ui;
  let race = null, paused = false, note = { text: "", t: 0 }, showPanel = true;

  // その場で変えられる調整値（その場限り。気に入った値は config.js に反映する）
  const TUNES = [
    { keys: "[ ]", dn: "BracketLeft", up: "BracketRight", label: "スピード", step: 0.05, min: 0.4, max: 1.4,
      get: () => G.SPEED_SCALE, set: (v) => { G.SPEED_SCALE = v; race.cars.forEach(G.applyStats); },
      fmt: (v) => "×" + v.toFixed(2) },
    { keys: ", .", dn: "Comma", up: "Period", label: "大きさ", step: 0.05, min: 0.5, max: 1.2,
      get: () => G.BODY.scale, set: (v) => { G.BODY.scale = v; }, fmt: (v) => "×" + v.toFixed(2) },
    { keys: "; '", dn: "Semicolon", up: "Quote", label: "傾き", step: 3, min: 0, max: 45,
      get: () => G.BODY.roll, set: (v) => { G.BODY.roll = v; }, fmt: (v) => String(v) },
  ];

  function say(text) { note = { text, t: 90 }; }

  G.scene.register("freeRun", {
    enter(p) {
      const s = G.session;
      race = new G.Race({
        course: p.course, courseData: p.courseData, free: true,
        humans: [{ car: s.players[0].car, color: s.players[0].color, player: 0 }],
      });
      G.currentRace = race;
      G.cam.reset();
      paused = false;
      say("フリーラン！ 自由に走って挙動を試そう");
    },
    update() {
      const I = G.input, me = race.cars[0];
      if (paused) {
        if (I.menu("cancel")) G.scene.go("title");                  // Esc／Bボタン：タイトルへ
        else if (I.pausePressed() || I.menu("confirm")) paused = false; // Enter／START：再開
        return;
      }
      if (I.pausePressed()) { paused = true; return; }

      if (I.keyPressed("KeyR")) { race.resetCar(me); say("スタート地点へ"); }
      if (I.keyPressed("KeyT")) say(race.toggleDummy() ? "ダミー車を出した（体当たりテスト）" : "ダミー車を消した");
      if (I.keyPressed("KeyH")) showPanel = !showPanel;
      for (const u of TUNES) {
        const d = I.keyPressed(u.dn) ? -1 : I.keyPressed(u.up) ? 1 : 0;
        if (!d) continue;
        u.set(Math.round(Math.max(u.min, Math.min(u.max, u.get() + d * u.step)) * 100) / 100);
        say(`${u.label} ${u.fmt(u.get())}`);
      }

      if (I.keyPressed("KeyG")) G.hd2d.toggle();
      race.update();
      G.cam.update();
      if (me.air > 0 && !me.rebound) { me.lastAir = me.airMax; me.lastSkew = me.jumpSkew; }
      if (note.t > 0) note.t--;
    },
    draw(ctx) {
      G.drawRaceWorld(ctx, race);
      G.hud.drawFree(ctx, race, TUNES, note, showPanel);
      G.fx.drawOverlay(ctx);
      if (paused) {
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, G.W, G.H);
        ui.shadowText(ctx, "PAUSE", G.W / 2, G.H / 2 - 20, FC.WHITE, 48, "center");
        ui.text(ctx, "Enter:さいかい  ESC:タイトルへ", G.W / 2, G.H / 2 + 40, FC.GRAY, 18, "center");
      }
    },
  });
})(window.GAME);
