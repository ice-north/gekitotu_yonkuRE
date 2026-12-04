// src/scenes/courseSelect.js - コースセレクト（実際のコース絵でプレビュー）
(function (G) {
  const FC = G.FC, ui = G.ui;
  const tracks = [];
  let t = 0;
  const trackOf = (i) => tracks[i] || (tracks[i] = new G.Track(G.COURSES[i]));

  G.scene.register("courseSelect", {
    enter() { t = 0; },
    update() {
      t++;
      const I = G.input, n = G.COURSES.length, s = G.session;
      if (I.menu("left")) s.course = (s.course + n - 1) % n;
      if (I.menu("right")) s.course = (s.course + 1) % n;
      if (I.menu("confirm")) G.scene.go("race", { course: s.course });
      if (I.menu("cancel")) G.scene.go("carSelect", { player: s.mode === "vs" ? 1 : 0 });
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "COURSE SELECT");
      const idx = G.session.course, c = G.COURSES[idx], tr = trackOf(idx);
      const art = G.courseArt.get(tr);
      const pw = 640, ph = 480, px = (G.W - pw) / 2, py = 80;
      ctx.drawImage(art.base, px, py, pw, ph);
      if (art.bridge) ctx.drawImage(art.bridge, px, py, pw, ph);
      const k = pw / G.W;
      ctx.save(); ctx.translate(px, py); ctx.scale(k, k);
      tr.rocks.forEach(r => G.drawRock(ctx, r));
      tr.boxes.forEach(b => G.drawBox(ctx, b, t));
      ctx.restore();
      ctx.strokeStyle = FC.CYAN; ctx.lineWidth = 2; ctx.strokeRect(px, py, pw, ph);

      ui.window(ctx, 200, 580, G.W - 400, 150, FC.YELLOW);
      ui.shadowText(ctx, c.name, G.W / 2, 625, FC.YELLOW, 30, "center");
      ui.text(ctx, c.description, G.W / 2, 660, FC.WHITE, 18, "center");
      ui.text(ctx, `${c.laps} しゅう  ・  ${c.features.join(" / ")}`, G.W / 2, 700, FC.CYAN, 16, "center");

      const bw = 170, x0 = (G.W - G.COURSES.length * bw) / 2;
      G.COURSES.forEach((cc, i) => {
        const x = x0 + i * bw, sel = i === idx;
        if (sel) { ctx.fillStyle = FC.YELLOW; ctx.fillRect(x + 4, 750, bw - 8, 34); }
        ui.text(ctx, `${i + 1}. ${cc.name}`, x + bw / 2, 773, sel ? FC.BLACK : FC.GRAY, 13, "center");
      });
      ui.footer(ctx, "◀▶:コース  Enter:スタート  ESC:もどる");
    },
  });
})(window.GAME);
