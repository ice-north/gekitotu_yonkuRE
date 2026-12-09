// src/scenes/title.js - タイトル画面
// 背景で実際のレース（CPU 6台）をHD-2Dの光つきで走らせ、その上に金属の質感のロゴとメニュー
(function (G) {
  const ui = G.ui, T = G.UI;
  const MENU = [{ label: "START", go: "mode" }, { label: "CONFIG", go: "config" }];
  let idx = 0, t = 0, demo = null, demoCourse = 0, logo = null, logoFontsOk = false, shine = null, cursorY = 0;

  function newDemo() {
    demoCourse = (demoCourse + 1) % G.COURSES.length;
    demo = new G.Race({ course: demoCourse, humans: [] });
    demo.countdown = 0;
  }

  const fontsReady = () => !document.fonts || document.fonts.check("40px 'Dela Gothic One'");

  // ロゴは一度だけ画像にしておく（フォントが後から届いたら作り直す）
  function buildLogo() {
    const cv = document.createElement("canvas"); cv.width = 1000; cv.height = 330;
    const c = cv.getContext("2d");
    ui.title(c, "激 突 四 駆", 470, 170, T.gold, 132, "center");
    // 「RE」のエンブレム（赤い斜めのプレート）
    c.save();
    c.translate(815, 205); c.transform(1, 0, -0.25, 1, 0, 0);
    const g = c.createLinearGradient(0, -52, 0, 52);
    g.addColorStop(0, "#ff7a6a"); g.addColorStop(0.5, "#d8202c"); g.addColorStop(1, "#7a0a14");
    c.shadowColor = "rgba(255,60,60,0.7)"; c.shadowBlur = 24;
    c.fillStyle = g; c.fillRect(-80, -50, 160, 100);
    c.shadowBlur = 0;
    c.strokeStyle = "#ffd9a0"; c.lineWidth = 3; c.strokeRect(-80, -50, 160, 100);
    c.restore();
    ui.title(c, "RE", 815, 236, "#ffffff", 84, "center", { glow: false });
    // 副題
    c.save();
    c.font = "15px 'Press Start 2P', monospace"; c.textAlign = "center";
    if ("letterSpacing" in c) c.letterSpacing = "6px";
    c.fillStyle = T.cyan; c.shadowColor = "rgba(127,231,255,0.6)"; c.shadowBlur = 10;
    c.fillText("RADICON RACE  ×  BATTLE", 470, 300);
    c.restore();
    return cv;
  }

  G.scene.register("title", {
    enter() {
      idx = 0; t = 0;
      if (!demo) newDemo();
    },
    update() {
      t++;
      const I = G.input;
      if (I.menu("up") || I.menu("down")) idx = (idx + 1) % MENU.length;
      if (I.menu("confirm")) { G.scene.go(MENU[idx].go); return; }
      demo.update();
      if (demo.over || demo.time > 60 * 50) newDemo();
    },
    draw(ctx) {
      const W = G.W, H = G.H;
      // 背景のレース
      G.drawRaceWorld(ctx, demo);
      // 暗く沈めて、中央の帯をさらに落とす（ロゴを読みやすく）
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(4,6,14,0.55)"); g.addColorStop(0.35, "rgba(4,6,14,0.78)");
      g.addColorStop(0.65, "rgba(4,6,14,0.7)"); g.addColorStop(1, "rgba(4,6,14,0.85)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (G.hd2d.ambient) G.hd2d.ambient(ctx, t);

      // ロゴ（ふわっと現れる）＋光が横切るきらめき
      const ok = fontsReady();
      if (!logo || ok !== logoFontsOk) { logo = buildLogo(); logoFontsOk = ok; }
      const a = Math.min(1, t / 40), ly = 120 - (1 - a) * 30;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.drawImage(logo, W / 2 - 500, ly);
      ctx.restore();
      const st = t % 240;
      if (st < 70 && a >= 1) {
        if (!shine) { shine = document.createElement("canvas"); shine.width = logo.width; shine.height = logo.height; }
        const c = shine.getContext("2d");
        c.globalCompositeOperation = "copy"; c.drawImage(logo, 0, 0);
        c.globalCompositeOperation = "source-atop";
        const p = -200 + (logo.width + 400) * (st / 70);
        const sg = c.createLinearGradient(p - 80, 0, p + 80, 0);
        sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,240,0.75)"); sg.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = sg; c.setTransform(1, 0, -0.5, 1, 0, 0); c.fillRect(p - 80 + 0, 0, 160 + logo.height, logo.height);
        c.setTransform(1, 0, 0, 1, 0, 0);
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.6;
        ctx.drawImage(shine, W / 2 - 500, ly);
        ctx.restore();
      }
      ui.text(ctx, "はしって、ぶつけて、ぬきさる！", W / 2, 470, T.text, 22, "center");

      // メニュー（ガラスのプレート。カーソルはすべって移動）
      const target = 545 + idx * 78;
      cursorY = cursorY ? cursorY + (target - cursorY) * 0.25 : target;
      MENU.forEach((m, i) => {
        const y = 545 + i * 78, sel = i === idx;
        ui.panel(ctx, W / 2 - 170, y - 34, 340, 58, sel ? { selected: true, accent: T.gold } : { flat: true });
        ui.title(ctx, m.label, W / 2, y + 7, sel ? T.gold : "#c8cede", 28, "center", { glow: sel });
      });
      const bob = Math.sin(t * 0.15) * 4;
      ui.text(ctx, "▶", W / 2 - 150 + bob, cursorY + 6, T.gold, 20, "center");
      ui.text(ctx, "◀", W / 2 + 150 - bob, cursorY + 6, T.gold, 20, "center");

      const pad = G.input.padCount();
      ui.text(ctx, pad ? `GAMEPAD x${pad}` : "KEYBOARD", W / 2, 760, pad ? "#5cf09a" : T.dim, 12, "center");
      ui.footer(ctx, "▲▼:えらぶ  Enter / Aボタン:けってい");
    },
  });
})(window.GAME);
