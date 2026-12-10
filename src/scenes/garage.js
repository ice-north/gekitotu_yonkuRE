// src/scenes/garage.js - ガレージ：持っているマシンの乗り換え（色も）と、パーツの付け替え
(function (G) {
  const FC = G.FC, ui = G.ui, cr = G.career, CD = G.CAREER_DATA;
  const TABS = ["マシン", "パーツ"];
  const RANK_JP = ["初期マシン", "ランク1", "ランク2", "ランク3", "ランク4"];
  let tab = 0, row = 0, t = 0, msg = "", msgT = 0, flash = 0;

  const short = (car) => G.CARS[car].name.replace("BATTLE ", "").replace("BATLE ", "");
  // スロットで選べるもの：ノーマル（なし）＋持っているパーツ
  const options = (slot) => [null].concat(cr.data.parts.filter(id => CD.part(id).slot === slot));

  G.scene.register("garage", {
    enter() { t = 0; msg = ""; row = 0; },
    update() {
      t++;
      if (msgT > 0) msgT--;
      if (flash > 0) flash--;
      const I = G.input, d = cr.data, me = cr.active();
      // 一番上の行（row = -1）はタブ。◀▶で切り替え
      const n = tab === 0 ? d.cars.length : CD.SLOTS.length;
      if (I.menu("up")) row = Math.max(-1, row - 1);
      if (I.menu("down")) row = Math.min(n - 1, row + 1);
      if (I.menu("cancel")) { G.scene.go("career"); return; }
      if (row === -1) {
        if (I.menu("left") || I.menu("right")) { tab = 1 - tab; }
        if (I.menu("confirm")) { tab = 1 - tab; row = 0; }
        return;
      }
      if (tab === 0) {
        const c = d.cars[row];
        if (I.menu("confirm") && d.active !== row) { d.active = row; cr.save(); flash = 30; msg = `${short(c.car)} に のりかえた！`; msgT = 120; }
        if (I.menu("color")) { c.color = (c.color + 1) % G.BODY_COLORS.length; cr.save(); }
      } else {
        const slot = CD.SLOTS[row].id, opts = options(slot), cur = cr.equipOf(me.car)[slot] || null;
        let k = opts.indexOf(cur);
        if (I.menu("left")) k = (k + opts.length - 1) % opts.length;
        if (I.menu("right")) k = (k + 1) % opts.length;
        if (opts[k] !== cur) { cr.setEquip(me.car, slot, opts[k]); flash = 20; }
        if (opts.length === 1 && (I.menu("left") || I.menu("right") || I.menu("confirm"))) { msg = "このスロットのパーツを まだ持っていません（ショップで買えます）"; msgT = 150; }
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "GARAGE");
      const d = cr.data, me = cr.active();
      // タブ
      TABS.forEach((s, i) => {
        const x = 440 + i * 200, sel = row === -1 && tab === i;
        ui.panel(ctx, x, 84, 180, 44, tab === i ? { selected: sel, accent: G.UI.gold } : { flat: true });
        ui.text(ctx, s, x + 90, 113, tab === i ? G.UI.gold : G.UI.dim, 18, "center");
      });
      ui.text(ctx, `しょじきん ${d.money} G`, G.W - 50, 112, G.UI.gold, 16, "right");

      // 左：マシン（マシンのタブでは選んでいるマシン）と性能
      const showCar = tab === 0 && row >= 0 ? d.cars[row] : me;
      ui.panel(ctx, 30, 140, 380, 650, {});
      ui.shadowText(ctx, short(showCar.car), 220, 182, G.UI.gold, 24, "center");
      ui.text(ctx, RANK_JP[CD.rankOf(showCar.car)] || "", 220, 206, G.UI.dim, 13, "center");
      ui.showcase(ctx, showCar.car, showCar.color, 220, 330, 3.2);
      if (flash > 0) {
        const g = ctx.createRadialGradient(220, 320, 0, 220, 320, 160);
        g.addColorStop(0, `rgba(255,240,190,${0.5 * flash / 30})`); g.addColorStop(1, "rgba(255,240,190,0)");
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(40, 170, 360, 320); ctx.restore();
      }
      // 性能：パーツのタブでは「パーツなし」との差、マシンのタブでは「いま乗っているマシン」との差
      const s = cr.statsOf(showCar.car), ref = tab === 1 ? cr.baseStats(me.car) : (showCar === me ? null : cr.stats());
      ui.text(ctx, tab === 1 ? "せいのう（光る＝パーツで上がった／赤＝下がった）" : showCar === me ? "せいのう" : "せいのう（いま乗っているマシンとの差）", 50, 470, G.UI.dim, 12);
      cr.statBars(ctx, 50, 485, s, ref, 32);
      if (msgT > 0) ui.text(ctx, msg, G.W / 2, 818, G.UI.cyan, 15, "center");   // パネルの下、画面の中央に

      // 右：一覧
      ui.panel(ctx, 430, 140, G.W - 460, 650, {});
      if (tab === 0) {
        const top = Math.max(0, Math.min(row - 4, d.cars.length - 9));
        d.cars.slice(top, top + 9).forEach((c, j) => {
          const i = top + j, y = 160 + j * 68, sel = i === row;
          if (sel) ui.panel(ctx, 445, y - 4, G.W - 490, 62, { selected: true, accent: G.UI.gold });
          ui.carSprite(ctx, c.car, c.color, 490, y + 27, 1.2, 0);
          ui.text(ctx, short(c.car), 540, y + 24, sel ? G.UI.gold : G.UI.text, 17);
          ui.text(ctx, `${RANK_JP[CD.rankOf(c.car)]}  ・  パーツ ${Object.keys(cr.equipOf(c.car)).length}個`, 540, y + 46, G.UI.dim, 12);
          if (i === d.active) ui.text(ctx, "のっている", G.W - 60, y + 34, G.UI.cyan, 14, "right");
        });
        ui.footer(ctx, "▲▼:えらぶ  Enter:のりかえる  C:いろ  ESC:もどる");
      } else {
        CD.SLOTS.forEach((sl, i) => {
          const y = 156 + i * 89, sel = i === row, id = cr.equipOf(me.car)[sl.id], p = id ? CD.part(id) : null;
          if (sel) ui.panel(ctx, 445, y - 4, G.W - 490, 82, { selected: true, accent: G.UI.gold });
          ui.text(ctx, sl.jp, 470, y + 24, G.UI.dim, 14);
          ui.shadowText(ctx, p ? p.name : "ノーマル", 600, y + 26, sel ? G.UI.gold : G.UI.text, 19);
          if (p) cr.tagBadge(ctx, 600 + ui.measure(ctx, p.name, 19) + 14, y + 22, p.tag);
          if (sel) { ui.text(ctx, "◀", 578, y + 26, G.UI.gold, 16, "center"); ui.text(ctx, "▶", G.W - 70, y + 26, G.UI.gold, 16, "center"); }
          const mods = p ? Object.entries(p.mods).map(([k, v]) => `${cr.STAT_JP[k]}${v > 0 ? "+" : ""}${v}`).join("  ") : "標準の部品";
          ui.text(ctx, mods, 600, y + 50, p ? "#c8d0e0" : G.UI.dim, 12);
          if (p && p.perkText) ui.text(ctx, "★ " + p.perkText, 600, y + 70, CD.TAGS[p.tag].color, 12);
          const have = options(sl.id).length - 1;
          ui.text(ctx, `持っているパーツ ${have}`, G.W - 70, y + 50, G.UI.dim, 11, "right");
        });
        ui.footer(ctx, "▲▼:スロット  ◀▶:パーツを つけかえ  ESC:もどる");
        // 左下：このマシンに付いている特殊能力のまとめ
        const perks = CD.SLOTS.map(sl => cr.equipOf(me.car)[sl.id]).map(id => id && CD.part(id)).filter(p => p && p.perkText);
        if (perks.length) {
          ui.text(ctx, "とくしゅ のうりょく", 50, 718, G.UI.dim, 12);
          perks.slice(0, 3).forEach((p, j) => ui.text(ctx, "★ " + p.perkText, 50, 740 + j * 18, CD.TAGS[p.tag].color, 12));
        }
      }
    },
  });
})(window.GAME);
