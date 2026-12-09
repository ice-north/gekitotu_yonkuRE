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

  function sel() { return G.session.players[player]; }
  function next() {
    const s = G.session;
    if (s.mode === "vs" && player === 0) return G.scene.go("carSelect", { player: 1 });
    if (s.mode === "gp") return G.startGrandPrix();
    if (s.mode === "career") { G.career.newGame(sel().car, sel().color); return G.scene.go("career", {}); }
    if (s.mode === "online") { const j = s.autoJoin; s.autoJoin = null; return G.scene.go("online", j ? { join: j } : {}); }
    G.scene.go("courseSelect");
  }

  G.scene.register("carSelect", {
    enter(p) { player = p.player || 0; colorMode = false; anim = 0; },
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
      if (I.menu("left")) s.car = (s.car + n - 1) % n;
      if (I.menu("right")) s.car = (s.car + 1) % n;
      if (I.menu("up")) s.car = (s.car + n - COLS) % n;
      if (I.menu("down")) s.car = (s.car + COLS) % n;
      if (s.car !== before) anim = 0;
      if (I.menu("color")) colorMode = true;
      else if (I.menu("confirm")) {
        // 2P対戦で同じマシンを選んだら色を変える
        const other = G.session.players[1 - player];
        if (G.session.mode === "vs" && player === 1 && other.car === s.car && other.color === s.color) {
          s.color = (s.color + 3) % G.BODY_COLORS.length;
        }
        next();
      } else if (I.menu("cancel")) {
        if (player === 1) G.scene.go("carSelect", { player: 0 });
        else G.scene.go("mode");
      }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      const s = sel(), d = G.CARS[s.car];
      ui.header(ctx, "MACHINE SELECT");
      if (G.session.mode === "vs") {
        ctx.fillStyle = player === 0 ? FC.RED : "#3070e8"; ctx.fillRect(30, 14, 64, 32);
        ui.text(ctx, (player + 1) + "P", 62, 38, FC.WHITE, 18, "center");
      }
      ui.text(ctx, "No." + String(s.car + 1).padStart(2, "0"), G.W - 60, 38, FC.YELLOW, 16, "center");

      // 左：マシン
      ctx.fillStyle = "#12121f"; ctx.fillRect(40, 80, 520, 430);
      ctx.strokeStyle = "#2a2a4a"; ctx.lineWidth = 2; ctx.strokeRect(40, 80, 520, 430);
      ui.shadowText(ctx, d.name, 300, 122, FC.YELLOW, 22, "center");
      ctx.fillStyle = "#606060"; ctx.fillRect(100, 145, 400, 260);
      ctx.fillStyle = "#707070";
      for (let gx = 100; gx < 500; gx += 16) for (let gy = 145; gy < 405; gy += 16) ctx.fillRect(gx, gy, 1, 1);
      const fr = Math.floor(t / 8) % 2;
      ctx.globalAlpha = 0.3; ui.carSprite(ctx, s.car, s.color, 308, 283, 4, fr); ctx.globalAlpha = 1;
      ui.carSprite(ctx, s.car, s.color, 300, 275, 4, fr);
      ctx.strokeStyle = FC.CYAN; ctx.strokeRect(100, 145, 400, 260);

      ui.text(ctx, "BODY COLOR", 300, 432, colorMode ? FC.YELLOW : "#606080", 12, "center");
      const bw = 28, sx = 300 - G.BODY_COLORS.length * bw / 2;
      G.BODY_COLORS.forEach((bc, i) => {
        ctx.fillStyle = bc.color; ctx.fillRect(sx + i * bw + 2, 442, bw - 4, 20);
        if (i === s.color) { ctx.strokeStyle = FC.YELLOW; ctx.lineWidth = 3; ctx.strokeRect(sx + i * bw, 440, bw, 24); }
      });
      ui.text(ctx, G.BODY_COLORS[s.color].name + (colorMode ? "  ◀▶でへんこう" : "  C / Xボタン:カラー"),
        300, 492, colorMode ? FC.CYAN : "#505070", 14, "center");

      // 右：性能（順に伸びるバー）
      ctx.fillStyle = "#12121f"; ctx.fillRect(580, 80, 580, 430);
      ctx.strokeStyle = "#2a2a4a"; ctx.strokeRect(580, 80, 580, 430);
      ui.text(ctx, "PARAMETERS", 870, 112, FC.WHITE, 14, "center");
      PARAMS.forEach(([key, jp, col], i) => {
        const y = 130 + i * 50, v = d[key];
        const k = Math.max(0, Math.min(1, (anim - i * 3) / 15)), e = 1 - Math.pow(1 - k, 3);
        ctx.globalAlpha = e; ui.text(ctx, jp, 610, y + 25, "#9090a0", 16); ctx.globalAlpha = 1;
        ctx.fillStyle = "#1a1a2a"; ctx.fillRect(760, y + 8, 300, 24);
        ctx.fillStyle = col; ctx.fillRect(760, y + 8, 300 * v / 10 * e, 24);
        ctx.strokeStyle = "#0a0a12"; ctx.lineWidth = 2;
        for (let q = 1; q < 10; q++) { ctx.beginPath(); ctx.moveTo(760 + q * 30, y + 8); ctx.lineTo(760 + q * 30, y + 32); ctx.stroke(); }
        ui.text(ctx, Math.round(v * e), 1080, y + 28, col, 18);
      });
      // ひとことタイプ
      const type = d.attack + d.durability >= 14 ? "つぶし屋タイプ" : d.speed >= 8 ? "スピードタイプ" : d.handling >= 8 ? "テクニックタイプ" : "バランスタイプ";
      ui.text(ctx, type, 870, 500, FC.YELLOW, 18, "center");

      // 下：一覧
      ctx.fillStyle = "#101018"; ctx.fillRect(0, 525, G.W, 320);
      ctx.fillStyle = FC.CYAN; ctx.fillRect(0, 525, G.W, 1);
      const tw = 78, x0 = (G.W - COLS * tw) / 2;
      G.CARS.forEach((c, i) => {
        const x = x0 + (i % COLS) * tw + tw / 2, y = 590 + Math.floor(i / COLS) * 120;
        const isSel = i === s.car;
        if (isSel) {
          ctx.fillStyle = `rgba(248,216,0,${0.3 + Math.sin(t * 0.1) * 0.2})`; ctx.fillRect(x - 33, y - 38, 66, 76);
          ctx.strokeStyle = FC.YELLOW; ctx.lineWidth = 2; ctx.strokeRect(x - 33, y - 38, 66, 76);
        }
        ctx.globalAlpha = isSel ? 1 : 0.55;
        ui.carSprite(ctx, i, isSel ? s.color : 1, x, y, 1.5, 0);
        ctx.globalAlpha = 1;
      });
      ui.footer(ctx, colorMode ? "◀▶:カラー  Enter:かくてい" : "◀▶▲▼:マシン  C:カラー  Enter:けってい  ESC:もどる");
    },
  });
})(window.GAME);
