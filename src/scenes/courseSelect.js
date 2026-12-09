// src/scenes/courseSelect.js - コースセレクト（実際のコース絵でプレビュー）
// フリーランのときは先頭に TEST FIELD を加えた一覧から選ぶ
(function (G) {
  const FC = G.FC, ui = G.ui;
  const tracks = new Map();
  let t = 0;

  const isFree = () => G.session.mode === "free";
  const list = () => isFree() ? [G.TEST_COURSE].concat(G.COURSES) : G.COURSES;
  const trackOf = (c) => tracks.get(c) || tracks.set(c, new G.Track(c)).get(c);
  // フリーランとレースで選択位置を別々に覚える
  const getIdx = () => isFree() ? (G.session.freeCourse || 0) : G.session.course;
  const setIdx = (i) => { if (isFree()) G.session.freeCourse = i; else G.session.course = i; };

  G.scene.register("courseSelect", {
    enter() { t = 0; },
    update() {
      t++;
      const I = G.input, n = list().length, s = G.session;
      if (I.menu("left")) setIdx((getIdx() + n - 1) % n);
      if (I.menu("right")) setIdx((getIdx() + 1) % n);
      if (I.menu("confirm")) {
        if (isFree()) {
          const c = list()[getIdx()];
          G.scene.go("freeRun", { course: G.COURSES.indexOf(c), courseData: c });
        } else G.scene.go("race", { course: s.course });
      }
      if (I.menu("cancel")) G.scene.go("carSelect", { player: s.mode === "vs" ? 1 : 0 });
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, isFree() ? "FREE RUN - COURSE" : "COURSE SELECT");
      const courses = list(), idx = getIdx(), c = courses[idx], tr = trackOf(c);
      const art = G.courseArt.get(tr);
      ui.setBackdrop(G.COURSES.indexOf(c));            // 背景もそのコースのジオラマに
      const pw = 640, ph = 480, px = (G.W - pw) / 2, py = 84;
      ui.panel(ctx, px - 10, py - 10, pw + 20, ph + 20, { accent: G.UI.gold });
      ctx.drawImage(art.base, px, py, pw, ph);
      if (art.bridge) ctx.drawImage(art.bridge, px, py, pw, ph);
      const k = pw / G.W;
      ctx.save(); ctx.translate(px, py); ctx.scale(k, k);
      tr.rocks.forEach(r => G.drawRock(ctx, r));
      tr.boxes.forEach(b => G.drawBox(ctx, b, t));
      ctx.restore();

      ui.window(ctx, 200, 580, G.W - 400, 150, FC.YELLOW);
      ui.shadowText(ctx, c.name, G.W / 2, 625, FC.YELLOW, 30, "center");
      ui.text(ctx, c.description, G.W / 2, 660, FC.WHITE, 18, "center");
      const laps = isFree() ? "じかん無制限" : `${c.laps} しゅう`;
      ui.text(ctx, `${laps}  ・  ${c.features.join(" / ")}`, G.W / 2, 700, FC.CYAN, 16, "center");

      const bw = Math.min(170, Math.floor((G.W - 20) / courses.length)), x0 = (G.W - courses.length * bw) / 2;
      courses.forEach((cc, i) => {
        const x = x0 + i * bw, sel = i === idx;
        ui.panel(ctx, x + 4, 748, bw - 8, 38, sel ? { selected: true, accent: G.UI.gold } : { flat: true });
        ui.text(ctx, `${i + 1}. ${cc.name}`, x + bw / 2, 772, sel ? G.UI.gold : G.UI.dim, 11, "center");
      });
      ui.footer(ctx, "◀▶:コース  Enter:スタート  ESC:もどる");
    },
  });
})(window.GAME);
