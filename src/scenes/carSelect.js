// src/scenes/carSelect.js - マシンセレクト（2行×13台＋カラー選択）
(function (G) {
  const FC = G.FC, ui = G.ui;
  const COLS = 13;
  let player = 0, colorMode = false, t = 0, anim = 0;

  const PARAMS = [
    ["speed", "スピード", "#ff4060"], ["accel", "かそく", "#ff8040"], ["brake", "ブレーキ", "#4080ff"],
    ["offroad", "オフロード", "#40c040"], ["attack", "こうげき", "#ff6080"], ["durability", "たいきゅう", "#40c0c0"],
    ["handling", "ハンドル", "#c0c040"],
  ];

  // バトルでは、まだ使えないマシンは選べない
  const battle = () => G.session.mode === "battle" && !G.OLD, open = (c) => !battle() || G.battleSave.has(c);
  // 並び：バトルでは発売順
  const seq = () => battle() ? G.CAR_ORDER : G.CARS.map((_, i) => i), step = (s, d) => { const q = seq(); s.car = q[(q.indexOf(s.car) + d + q.length) % q.length]; };
  let deny = 0;
  function sel() { return G.session.players[player]; }
  function next() {
    const s = G.session;
    if (s.mode === "vs" && player === 0) return G.scene.go("carSelect", { player: 1 });
    if (s.mode === "battle") { G.battleSave.setCar(s.players[0]); return G.scene.go("battle", { stage: s.stage || 0 }); }
    if (s.mode === "gp") return G.startGrandPrix();
    if (s.mode === "online") { const j = s.autoJoin; s.autoJoin = null; return G.scene.go("online", j ? { join: j } : {}); }
    G.scene.go("courseSelect");
  }

  G.scene.register("carSelect", {
    enter(p) { G.sound.duck(1); G.sound.bgm("select"); player = p.player || 0; colorMode = false; anim = 0; },
    update() {
      t++; anim++;
      const I = G.input, s = sel(), n = G.CARS.length;
      if (colorMode) {
        if (I.menu("left")) s.color = (s.color + G.BODY_COLORS.length - 1) % G.BODY_COLORS.length;
        if (I.menu("right")) s.color = (s.color + 1) % G.BODY_COLORS.length;
        if (I.menu("confirm") || I.menu("color") || I.menu("cancel")) colorMode = false;
        return;
      }
      const before = s.car;
      if (I.menu("left")) step(s, -1);
      if (I.menu("right")) step(s, 1);
      if (I.menu("up")) step(s, -COLS);
      if (I.menu("down")) step(s, COLS);
      if (s.car !== before) anim = 0;
      if (deny > 0) deny--;
      if (I.menu("confirm") && !open(s.car)) { deny = 40; G.sound.se("no"); return; }
      if (I.menu("color")) { if (open(s.car)) colorMode = true; }
      else if (I.menu("confirm")) {
        // 2P対戦で同じマシンを選んだら色を変える
        const other = G.session.players[1 - player];
        if (G.session.mode === "vs" && player === 1 && other.car === s.car && other.color === s.color) {
          s.color = (s.color + 3) % G.BODY_COLORS.length;
        }
        next();
      } else if (I.menu("cancel")) {
        if (player === 1) G.scene.go("carSelect", { player: 0 });
        else { G.session.carry = null; G.scene.go(battle() ? "title" : "mode"); }
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      const s = sel(), d = G.CARS[s.car];
      ui.header(ctx, "MACHINE SELECT");
      if (G.session.mode === "vs") {
        const pc = player === 0 ? FC.RED : "#3070e8";
        ctx.save(); ui.roundRect(ctx, 30, 20, 64, 30, 15); ctx.fillStyle = pc; ctx.shadowColor = pc; ctx.shadowBlur = 12; ctx.fill(); ctx.restore();
        ui.text(ctx, (player + 1) + "P", 62, 42, "#ffffff", 18, "center");
      }
      ui.text(ctx, "No." + String(seq().indexOf(s.car) + 1).padStart(2, "0"), G.W - 60, 42, G.UI.gold, 14, "center");

      // 左：マシン（台座の上でゆっくり回る）
      ui.panel(ctx, 40, 86, 520, 424, {});
      const can = open(s.car); ui.shadowText(ctx, can ? d.name : "？？？", 300, 130, G.UI.gold, 26, "center");
      if (can) ui.showcase(ctx, s.car, s.color, 300, 300, 4.6); else { ctx.filter = "brightness(0.06)"; ui.showcase(ctx, s.car, 1, 300, 300, 4.6); ctx.filter = "none"; ui.panel(ctx, 90, 270, 420, 60, { selected: deny > 0, accent: deny > 0 ? FC.RED : G.UI.gold }); ui.text(ctx, `ステージ${G.battleSave.needs(s.car)}を クリアすると つかえる`, 300 + (deny > 0 ? Math.sin(deny) * 4 : 0), 307, "#ffffff", 18, "center"); }
      if (battle() && can) { const cup = G.battleSave.trophy(s.car); G.drawMarks(ctx, s.car, 300, 158, 20, 27); if (cup) G.drawTrophy(ctx, 505, 140, 5, true); }

      ui.text(ctx, "BODY COLOR", 300, 432, colorMode ? G.UI.gold : G.UI.dim, 12, "center");
      const bw = 30, sx = 300 - G.BODY_COLORS.length * bw / 2;
      G.BODY_COLORS.forEach((bc, i) => {
        const cx = sx + i * bw + bw / 2, on = i === s.color;
        ctx.save();
        if (on) { ctx.shadowColor = bc.color; ctx.shadowBlur = 12; }
        const g = ctx.createRadialGradient(cx - 3, 449, 1, cx, 452, 11);
        g.addColorStop(0, ui.mix(bc.color, "#ffffff", 0.5)); g.addColorStop(1, bc.color);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, 452, on ? 11 : 9, 0, Math.PI * 2); ctx.fill();
        if (on) { ctx.strokeStyle = G.UI.goldHi; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.restore();
      });
      ui.text(ctx, G.BODY_COLORS[s.color].name + (colorMode ? "  ◀▶でへんこう" : "  C / Xボタン:カラー"),
        300, 492, colorMode ? FC.CYAN : "#505070", 14, "center");

      // 右：性能（順に伸びるバー）
      ui.panel(ctx, 580, 86, 580, 424, {});
      ui.text(ctx, "PARAMETERS", 870, 118, G.UI.gold, 13, "center");
      PARAMS.forEach(([key, jp, col], i) => {
        const y = 130 + i * 50, v = open(s.car) ? d[key] : 0;
        const k = Math.max(0, Math.min(1, (anim - i * 3) / 15)), e = 1 - Math.pow(1 - k, 3);
        ctx.globalAlpha = e; ui.text(ctx, jp, 610, y + 25, "#9090a0", 16); ctx.globalAlpha = 1;
        for (let q = 0; q < 10; q++) ui.cell(ctx, 760 + q * 30, y + 10, 26, 20, col, q < Math.round(v * e) ? "on" : "off");
        ui.text(ctx, Math.round(v * e), 1080, y + 28, col, 18);
      });
      // ひとことタイプ
      const type = !open(s.car) ? "？？？" : d.attack + d.durability >= 14 ? "つぶし屋タイプ" : d.speed >= 8 ? "スピードタイプ" : d.handling >= 8 ? "テクニックタイプ" : "バランスタイプ";
      ui.title(ctx, type, 870, 494, G.UI.gold, 22, "center");

      // 下：一覧
      ui.panel(ctx, 20, 528, G.W - 40, 312, { flat: true });
      const tw = 78, x0 = (G.W - COLS * tw) / 2;
      seq().forEach((i, n) => {
        const x = x0 + (n % COLS) * tw + tw / 2, y = 590 + Math.floor(n / COLS) * 120;
        const isSel = i === s.car;
        if (isSel) ui.panel(ctx, x - 34, y - 40, 68, 80, { selected: true, accent: G.UI.gold });
        const can = open(i); ctx.globalAlpha = !can ? 0.35 : isSel ? 1 : 0.6; if (!can) ctx.filter = "brightness(0.12)";
        ui.carSprite(ctx, i, isSel && can ? s.color : 1, x, y, 1.5, 0);
        ctx.filter = "none"; ctx.globalAlpha = 1; if (battle() && G.battleSave.trophy(i)) G.drawTrophy(ctx, x + 22, y + 26, 2.4, true);
      });
      ui.footer(ctx, colorMode ? "◀▶:カラー  Enter:かくてい" : "◀▶▲▼:マシン  C:カラー  Enter:けってい  ESC:もどる");
    },
  });
})(window.GAME);
