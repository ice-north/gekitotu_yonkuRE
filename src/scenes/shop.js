// src/scenes/shop.js - ショップ：新しいマシンとパーツを買う（上のリーグを開けると品ぞろえが増える）
(function (G) {
  const FC = G.FC, ui = G.ui, cr = G.career, CD = G.CAREER_DATA;
  const TABS = ["マシン", "パーツ"];
  const RANK_JP = ["初期マシン", "ランク1", "ランク2", "ランク3", "ランク4"];
  let tab = 0, row = 0, t = 0, msg = "", msgT = 0, flash = 0;

  const short = (car) => G.CARS[car].name.replace("BATTLE ", "").replace("BATLE ", "");
  // 並び：マシンはランク順、パーツはスロット順
  const machines = () => CD.RANKS.flatMap(r => r.cars);
  const parts = () => CD.SLOTS.flatMap(s => CD.PARTS.filter(p => p.slot === s.id));

  G.scene.register("shop", {
    enter() { t = 0; msg = ""; row = 0; },
    update() {
      t++;
      if (msgT > 0) msgT--;
      if (flash > 0) flash--;
      const I = G.input, d = cr.data;
      const list = tab === 0 ? machines() : parts();
      if (I.menu("up")) row = Math.max(-1, row - 1);
      if (I.menu("down")) row = Math.min(list.length - 1, row + 1);
      if (I.menu("cancel")) { G.scene.go("career"); return; }
      if (row === -1) {
        if (I.menu("left") || I.menu("right")) tab = 1 - tab;
        if (I.menu("confirm")) { tab = 1 - tab; row = 0; }
        return;
      }
      if (!I.menu("confirm")) return;
      const say = (m) => { msg = m; msgT = 150; };
      if (tab === 0) {
        const car = list[row];
        if (cr.owns(car)) say("もう持っています（ガレージで乗りかえられます）");
        else if (!cr.machineOpen(car)) say(`${cr.LEAGUES[CD.RANKS[CD.rankOf(car)].league].name}リーグを 開けると買えます`);
        else if (d.money < cr.machinePrice(car)) say("しょじきんが たりません");
        else { cr.buyMachine(car); flash = 40; say(`${short(car)} を 買った！ ガレージで乗りかえよう`); }
      } else {
        const p = list[row];
        if (cr.hasPart(p.id)) say("もう持っています（ガレージで付けかえられます）");
        else if (!cr.partOpen(p)) say(`${cr.LEAGUES[p.league].name}リーグを 開けると買えます`);
        else if (d.money < p.price) say("しょじきんが たりません");
        else { cr.buyPart(p.id); flash = 40; say(`${p.name} を 買った！ ガレージで付けよう`); }
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "SHOP");
      const d = cr.data, me = cr.active();
      TABS.forEach((s, i) => {
        const x = 440 + i * 200, sel = row === -1 && tab === i;
        ui.panel(ctx, x, 84, 180, 44, tab === i ? { selected: sel, accent: G.UI.gold } : { flat: true });
        ui.text(ctx, s, x + 90, 113, tab === i ? G.UI.gold : G.UI.dim, 18, "center");
      });
      ui.text(ctx, `しょじきん ${d.money} G`, G.W - 50, 112, G.UI.gold, 16, "right");

      const list = tab === 0 ? machines() : parts();
      const cur = row >= 0 ? list[row] : null;
      // 左：選んでいる品のくわしい表示
      ui.panel(ctx, 30, 140, 380, 650, {});
      if (tab === 0 && cur != null) {
        const open = cr.machineOpen(cur);
        ui.shadowText(ctx, short(cur), 220, 182, open ? G.UI.gold : G.UI.dim, 24, "center");
        ui.text(ctx, RANK_JP[CD.rankOf(cur)], 220, 206, G.UI.dim, 13, "center");
        ctx.save(); if (!open) ctx.globalAlpha = 0.35;
        ui.showcase(ctx, cur, 1, 220, 330, 3.2);
        ctx.restore();
        ui.text(ctx, "せいのう（いま乗っているマシンとの差）", 50, 470, G.UI.dim, 12);
        cr.statBars(ctx, 50, 485, cr.baseStats(cur), cr.baseStats(me.car), 32);
      } else if (tab === 1 && cur) {
        const p = cur, open = cr.partOpen(p);
        ui.text(ctx, CD.SLOTS.find(s => s.id === p.slot).jp, 220, 180, G.UI.dim, 14, "center");
        ui.shadowText(ctx, p.name, 220, 216, open ? G.UI.gold : G.UI.dim, 24, "center");
        ui.text(ctx, p.desc, 220, 250, G.UI.text, 15, "center");
        const bw = cr.tagBadge(ctx, -999, -999, p.tag); cr.tagBadge(ctx, 220 - bw / 2, 278, p.tag);
        if (p.perkText) ui.text(ctx, "★ " + p.perkText, 220, 306, CD.TAGS[p.tag].color, 13, "center");
        // いまのマシンに付けたらどうなるか
        const eq = Object.assign({}, cr.equipOf(me.car)); eq[p.slot] = p.id;
        ui.text(ctx, `${short(me.car)} に 付けたら（いまとの差）`, 50, 470, G.UI.dim, 12);
        cr.statBars(ctx, 50, 485, cr.statsOf(me.car, eq), cr.stats(), 32);
        ui.showcase(ctx, me.car, me.color, 220, 395, 2.0, { pedestal: true });
      }
      if (flash > 0) {
        const g = ctx.createRadialGradient(220, 320, 0, 220, 320, 170);
        g.addColorStop(0, `rgba(255,236,170,${0.55 * flash / 40})`); g.addColorStop(1, "rgba(255,236,170,0)");
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(40, 160, 360, 340); ctx.restore();
      }
      if (msgT > 0) ui.text(ctx, msg, G.W / 2, 818, G.UI.cyan, 15, "center");   // パネルの下、画面の中央に

      // 右：品ぞろえ（スクロール）
      ui.panel(ctx, 430, 140, G.W - 460, 650, {});
      const per = 9, top = Math.max(0, Math.min(row - 4, list.length - per));
      list.slice(top, top + per).forEach((it, j) => {
        const i = top + j, y = 158 + j * 70, sel = i === row;
        if (sel) ui.panel(ctx, 445, y - 4, G.W - 490, 62, { selected: true, accent: G.UI.gold });
        let name, sub, price, open, owned;
        if (tab === 0) {
          name = short(it); sub = RANK_JP[CD.rankOf(it)]; price = cr.machinePrice(it); open = cr.machineOpen(it); owned = cr.owns(it);
          ctx.save(); if (!open) ctx.globalAlpha = 0.35; ui.carSprite(ctx, it, 1, 490, y + 27, 1.2, 0); ctx.restore();
        } else {
          name = it.name; sub = CD.SLOTS.find(s => s.id === it.slot).jp + "  " + it.desc; price = it.price; open = cr.partOpen(it); owned = cr.hasPart(it.id);
        }
        const nx = tab === 0 ? 540 : 470;
        ui.text(ctx, name, nx, y + 24, !open ? "#5a6070" : sel ? G.UI.gold : G.UI.text, 17);
        ui.text(ctx, sub, nx, y + 46, G.UI.dim, 12);
        if (tab === 1) cr.tagBadge(ctx, nx + ui.measure(ctx, name, 17) + 12, y + 21, it.tag);
        const right = owned ? "もっている" : !open ? `${cr.LEAGUES[tab === 0 ? CD.RANKS[CD.rankOf(it)].league : it.league].name}で解放` : `${price} G`;
        ui.text(ctx, right, G.W - 60, y + 34, owned ? G.UI.cyan : !open ? "#6a7080" : d.money >= price ? G.UI.gold : "#c05050", 16, "right");
      });
      if (list.length > per) ui.text(ctx, `${row + 1} / ${list.length}`, G.W - 60, 780, G.UI.dim, 12, "right");
      ui.footer(ctx, "▲▼:えらぶ  Enter:かう  ▲でタブ（◀▶:マシン／パーツ）  ESC:もどる");
    },
  });
})(window.GAME);
