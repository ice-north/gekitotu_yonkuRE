// src/scenes/title.js - タイトル画面
(function (G) {
  const FC = G.FC, ui = G.ui;
  const MENU = [{ label: "START", go: "mode" }, { label: "CONFIG", go: "config" }];
  let idx = 0, t = 0, demo = [];

  G.scene.register("title", {
    enter() {
      idx = 0; t = 0;
      // 背景を走るマシン
      demo = Array.from({ length: 6 }, (_, i) => ({
        car: (i * 5) % G.CARS.length, color: i % G.BODY_COLORS.length,
        x: -80 - i * 230, y: 610 + (i % 2) * 70, v: 3 + (i % 3),
      }));
    },
    update() {
      t++;
      const I = G.input;
      if (I.menu("up") || I.menu("down")) idx = (idx + 1) % MENU.length;
      if (I.menu("confirm")) G.scene.go(MENU[idx].go);
      for (const d of demo) { d.x += d.v; if (d.x > G.W + 80) d.x = -80; }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ctx.strokeStyle = FC.RED; ctx.lineWidth = 4; ctx.strokeRect(30, 30, G.W - 60, G.H - 60);
      ctx.strokeStyle = FC.YELLOW; ctx.lineWidth = 2; ctx.strokeRect(38, 38, G.W - 76, G.H - 76);
      ui.shadowText(ctx, "激 突 四 駆", G.W / 2, 220, FC.YELLOW, 72, "center");
      ui.shadowText(ctx, "R E", G.W / 2, 320, FC.RED, 80, "center");
      ui.text(ctx, "RADICON RACE x BATTLE", G.W / 2, 380, FC.CYAN, 20, "center");
      ui.text(ctx, "はしって、ぶつけて、ぬきさる！", G.W / 2, 420, FC.WHITE, 22, "center");

      MENU.forEach((m, i) => {
        const y = 490 + i * 50, sel = i === idx;
        if (sel && Math.floor(t / 20) % 2 === 0) ui.text(ctx, "▶", G.W / 2 - 110, y, FC.YELLOW, 22, "center");
        ui.shadowText(ctx, m.label, G.W / 2, y, sel ? FC.YELLOW : FC.WHITE, 26, "center");
      });

      ctx.fillStyle = "#1a1a22"; ctx.fillRect(40, 580, G.W - 80, 150);
      for (const d of demo) ui.carSprite(ctx, d.car, d.color, d.x, d.y, 1.4, Math.floor(t / 6) % 2, Math.PI / 2);

      const pad = G.input.padCount();
      ui.text(ctx, pad ? `GAMEPAD x${pad}` : "KEYBOARD", G.W / 2, 790, pad ? FC.GREEN : FC.GRAY, 14, "center");
      ui.text(ctx, "Enter / A ボタンで けってい", G.W / 2, 830, FC.GRAY, 16, "center");
    },
  });
})(window.GAME);
