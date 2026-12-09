// src/scenes/garage.js - ガレージ：賞金でマシンの各項目をパワーアップ
(function (G) {
  const FC = G.FC, ui = G.ui, cr = G.career;
  const COLORS = { speed: "#ff4060", accel: "#ff8040", brake: "#4080ff", offroad: "#40c040", attack: "#ff6080", durability: "#40c0c0", handling: "#c0c040" };
  const HINT = {
    speed: "最高速が上がる", accel: "加速が良くなる（ぶつかった後の立ち直りも）", brake: "よく止まり、スピンからの立て直しも速い",
    offroad: "土・砂の上で遅くなりにくい", attack: "体当たりのダメージが増える", durability: "ダメージを受けにくく、押し負けない",
    handling: "よく曲がる",
  };
  let idx = 0, t = 0, flash = 0, msg = "";

  G.scene.register("garage", {
    enter() { t = 0; flash = 0; msg = ""; },
    update() {
      t++;
      if (flash > 0) flash--;
      const I = G.input, n = cr.STATS.length;
      if (I.menu("up")) idx = (idx + n) % (n + 1);
      if (I.menu("down")) idx = (idx + 1) % (n + 1);
      if (I.menu("cancel")) G.scene.go("career");
      if (I.menu("confirm")) {
        if (idx === n) { G.scene.go("career"); return; }
        const k = cr.STATS[idx];
        if (!cr.canUp(k)) msg = "これ以上 パワーアップできません";
        else if (cr.data.money < cr.upCost(k)) msg = "しょじきんが たりません";
        else { cr.buyUp(k); flash = 30; msg = `${cr.STAT_JP[k]} パワーアップ！`; }
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "GARAGE");
      const d = cr.data, s = cr.stats();
      // 左：マシン
      ui.window(ctx, 40, 80, 340, 420, FC.CYAN, "#0c0c16");
      ui.shadowText(ctx, G.CARS[d.car].name.replace("BATTLE ", "").replace("BATLE ", ""), 210, 125, FC.WHITE, 20, "center");
      ctx.save();
      if (flash > 0) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(flash * 0.4)); }
      ui.carSprite(ctx, d.car, d.color, 210, 290, 4.2, Math.floor(t / 10) % 2);
      ctx.restore();
      ui.text(ctx, "しょじきん", 210, 445, FC.GRAY, 14, "center");
      ui.shadowText(ctx, `${d.money} G`, 210, 482, FC.YELLOW, 30, "center");

      // 右：項目
      ui.window(ctx, 400, 80, G.W - 440, 560, FC.YELLOW, "#0c0c16");
      cr.STATS.forEach((k, i) => {
        const y = 125 + i * 66, sel = i === idx;
        if (sel) { ctx.fillStyle = "rgba(248,216,0,0.12)"; ctx.fillRect(410, y - 28, G.W - 460, 60); }
        ui.text(ctx, cr.STAT_JP[k], 430, y, sel ? FC.YELLOW : FC.WHITE, 18);
        // バー：もとの値＋パワーアップ分（明るく）＋上限まで（枠）
        const base = G.CARS[d.car][k], cap = cr.capOf(k);
        for (let v = 0; v < cr.STAT_MAX; v++) {
          const x = 560 + v * 26;
          ctx.fillStyle = v < base ? COLORS[k] : v < s[k] ? "#ffffff" : v < cap ? "#2a2a3a" : "#121218";
          ctx.fillRect(x, y - 16, 22, 18);
          if (v >= base && v < s[k]) { ctx.fillStyle = COLORS[k]; ctx.fillRect(x + 3, y - 13, 16, 12); }
        }
        ui.text(ctx, String(s[k]), 885, y, COLORS[k], 18);
        const can = cr.canUp(k), cost = cr.upCost(k);
        ui.text(ctx, can ? `${cost} G` : "MAX", 1120, y, !can ? FC.GRAY : d.money >= cost ? FC.YELLOW : "#a04040", 18, "right");
        ui.text(ctx, `Lv ${d.up[k]}/${cr.MAX_LV}`, 940, y, FC.GRAY, 13);
        if (sel) ui.text(ctx, HINT[k], 430, y + 22, "#a0a0c0", 13);
      });
      const yb = 125 + cr.STATS.length * 66, selB = idx === cr.STATS.length;
      ui.window(ctx, 640, yb - 26, 240, 44, selB ? FC.YELLOW : "#3a3a5a", selB ? "#16162a" : "#0f0f18");
      ui.shadowText(ctx, "もどる", 760, yb + 4, selB ? FC.YELLOW : FC.WHITE, 20, "center");

      if (msg) ui.text(ctx, msg, 210, 560, flash > 0 ? FC.GREEN : FC.CYAN, 18, "center");
      ui.text(ctx, "白いマス＝パワーアップした分", 210, 600, FC.GRAY, 13, "center");
      ui.footer(ctx, "▲▼:えらぶ  Enter:パワーアップ  ESC:もどる");
    },
  });
})(window.GAME);
