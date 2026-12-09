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
      ui.panel(ctx, 40, 86, 340, 414, {});
      ui.shadowText(ctx, G.CARS[d.car].name.replace("BATTLE ", "").replace("BATLE ", ""), 210, 134, G.UI.gold, 26, "center");
      ui.showcase(ctx, d.car, d.color, 210, 310, 3.8);
      if (flash > 0) {                       // パワーアップした瞬間：台座から光が立ちのぼる
        const a = flash / 30, g = ctx.createRadialGradient(210, 290, 0, 210, 290, 160);
        g.addColorStop(0, `rgba(255,240,190,${0.55 * a})`); g.addColorStop(1, "rgba(255,240,190,0)");
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(50, 130, 320, 320); ctx.restore();
      }
      ui.text(ctx, "しょじきん", 210, 438, G.UI.dim, 14, "center");
      ui.shadowText(ctx, `${d.money} G`, 210, 482, G.UI.gold, 34, "center");

      // 右：項目
      ui.panel(ctx, 400, 86, G.W - 440, 554, {});
      cr.STATS.forEach((k, i) => {
        const y = 125 + i * 66, sel = i === idx;
        if (sel) ui.panel(ctx, 412, y - 30, G.W - 464, 62, { selected: true, accent: G.UI.gold });
        ui.text(ctx, cr.STAT_JP[k], 430, y, sel ? G.UI.gold : G.UI.text, 18);
        // バー：もとの値＋パワーアップ分（明るく）＋上限まで（枠）
        const base = G.CARS[d.car][k], cap = cr.capOf(k);
        for (let v = 0; v < cr.STAT_MAX; v++) {
          ui.cell(ctx, 560 + v * 26, y - 16, 22, 18, COLORS[k], v < base ? "on" : v < s[k] ? "up" : v < cap ? "room" : "off");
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
      ui.text(ctx, "光るマス＝パワーアップした分　うすいマス＝のびしろ", 210, 600, G.UI.dim, 12, "center");
      ui.footer(ctx, "▲▼:えらぶ  Enter:パワーアップ  ESC:もどる");
    },
  });
})(window.GAME);
