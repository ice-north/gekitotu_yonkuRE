// src/render/hud.js - レース中の表示（自分の状態・順位表・KO速報・ミニマップ・カウントダウン）
(function (G) {
  const FC = G.FC, ui = G.ui;

  function playerPanel(ctx, race, c, x) {
    const w = 250, h = 132;
    ui.window(ctx, x, 6, w, h, G.playerColor(c), "rgba(15,15,15,0.85)");
    ui.text(ctx, c.label || (c.player + 1) + "P", x + 14, 30, G.playerColor(c), 16);
    ui.text(ctx, `LAP ${race.track.lapOf(c)}/${race.track.laps}`, x + 60, 30, FC.WHITE, 14);
    ui.shadowText(ctx, `${c.rank + 1}`, x + w - 56, 46, c.rank === 0 ? FC.YELLOW : FC.WHITE, 40, "right");
    ui.text(ctx, `/${race.cars.length}`, x + w - 52, 46, FC.GRAY, 14);

    ui.text(ctx, "HP", x + 14, 62, FC.WHITE, 11);
    const hpR = c.hp / G.RULES.maxHp;
    ui.bar(ctx, x + 44, 52, 120, 10, hpR, hpR > 0.5 ? FC.GREEN : hpR > 0.25 ? FC.YELLOW : FC.RED);

    ui.text(ctx, "SP", x + 14, 84, FC.WHITE, 11);
    const full = c.special >= G.RULES.specialMax;
    ui.bar(ctx, x + 44, 74, 120, 10, c.special / G.RULES.specialMax,
      full ? (race.time % 20 < 10 ? FC.YELLOW : FC.ORANGE) : FC.CYAN);
    if (full) ui.text(ctx, c.player === 0 ? "X" : "E", x + 172, 84, FC.YELLOW, 11);

    // タックルの溜まり具合（満タンで使える）
    const tk = 1 - c.dashCd / G.RULES.dashCooldown;
    ui.text(ctx, "TK", x + 14, 98, tk >= 1 ? FC.YELLOW : "#808090", 9);
    ui.bar(ctx, x + 44, 91, 120, 6, tk, tk >= 1 ? FC.YELLOW : "#806020");
    if (tk >= 1) ui.text(ctx, c.player === 0 ? "C" : "F", x + 172, 98, FC.YELLOW, 9);
    ui.text(ctx, `KO ${c.kos}`, x + 14, 116, FC.PINK, 14);
    ui.text(ctx, `CRASH ${c.crashes}`, x + 84, 116, "#a0a0a0", 11);

    // 所持アイテム枠
    const bx = x + w - 62, by = 64;
    ctx.fillStyle = "#202028"; ctx.fillRect(bx, by, 52, 52);
    ctx.strokeStyle = c.item ? G.ITEMS[c.item].color : "#505060"; ctx.lineWidth = 2; ctx.strokeRect(bx, by, 52, 52);
    if (c.item) {
      if (G.ITEMS[c.item].sprite) G.drawSprite(ctx, G.ITEMS[c.item].sprite, bx + 26, by + 24, 1.1);
      else G.drawBombIcon(ctx, bx + 24, by + 28, 1.8, false);
      ui.text(ctx, c.player === 0 ? "Z" : "Q", bx + 46, by + 50, FC.WHITE, 10, "right");
    }

    if (c.crashed > 0) {
      ui.shadowText(ctx, "CRASH!", x + w / 2, h + 34, FC.RED, 22, "center");
      ui.text(ctx, `ふっき まで ${Math.ceil(c.crashed / 60)}`, x + w / 2, h + 58, FC.WHITE, 16, "center");
    }
  }

  function rankingPanel(ctx, race) {
    const rows = race.rankings(), x = 8, h = 30 + rows.length * 24, y = G.H - h - 8;
    ui.window(ctx, x, y, 200, h, FC.YELLOW, "rgba(15,15,15,0.85)");
    rows.forEach((c, i) => {
      const ry = y + 26 + i * 24;
      ui.text(ctx, `${i + 1}`, x + 16, ry, i === 0 ? FC.YELLOW : FC.WHITE, 13);
      ctx.fillStyle = G.BODY_COLORS[c.colorIdx].color; ctx.fillRect(x + 34, ry - 11, 12, 12);
      if (c.human) {
        ctx.fillStyle = G.playerColor(c); ctx.fillRect(x + 52, ry - 12, 30, 14);
        ui.text(ctx, c.label || (c.player + 1) + "P", x + 67, ry, FC.WHITE, 11, "center");
      } else ui.text(ctx, "CPU", x + 52, ry, "#808080", 10);
      ui.text(ctx, `KO${c.kos}`, x + 92, ry, FC.PINK, 10);
      const st = c.finished ? "GOAL" : c.crashed > 0 ? "CRASH" : `L${race.track.lapOf(c)}`;
      ui.text(ctx, st, x + 188, ry, c.finished ? FC.CYAN : c.crashed > 0 ? FC.RED : "#a0a0a0", 10, "right");
    });
  }

  function koFeed(ctx, race) {
    const items = race.koFeed.filter(e => race.time - e.time < 240);
    items.forEach((e, i) => {
      const y = 30 + i * 26;
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(G.W / 2 - 180, y - 18, 360, 24);
      const who = (c) => c.human ? c.label || (c.player + 1) + "P" : c.name.replace("BATTLE ", "").replace("BATLE ", "");
      ui.text(ctx, `${who(e.by)} > ${who(e.victim)}  KO!`, G.W / 2, y, FC.PINK, 14, "center");
    });
  }

  function minimap(ctx, race) {
    const mw = 150, mh = 112, mx = G.W - mw - 10, my = G.H - mh - 10, s = mw / G.W;
    ctx.fillStyle = "rgba(15,15,15,0.85)"; ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = FC.WHITE; ctx.lineWidth = 2; ctx.strokeRect(mx, my, mw, mh);
    const pts = race.track.pts;
    ctx.strokeStyle = "#808080"; ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach((p, i) => { const px = mx + p.x * s, py = my + p.y * s * (mh / (G.H * s)); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.closePath(); ctx.stroke();
    for (const c of race.cars) {
      if (c.finished) continue;
      ctx.fillStyle = c.crashed > 0 ? "#505050" : c.human ? G.playerColor(c) : FC.YELLOW;
      const r = c.human ? 4 : 3;
      ctx.fillRect(mx + c.x * s - r, my + c.y * (mh / G.H) - r, r * 2, r * 2);
    }
  }

  // フリーラン下部：操作と調整値、お知らせ
  function drawFreeFooter(ctx, tunes, note) {
    ctx.fillStyle = "rgba(10,10,18,0.85)"; ctx.fillRect(220, G.H - 64, G.W - 440, 58);
    ctx.strokeStyle = "#3a3a5a"; ctx.lineWidth = 2; ctx.strokeRect(220, G.H - 64, G.W - 440, 58);
    ui.text(ctx, "R:スタートへ  T:ダミー車  H:パネル  G:HD-2D  C:タックル  Z:アイテム  X:スペシャル  Esc:ポーズ", G.W / 2, G.H - 42, FC.WHITE, 14, "center");
    ui.text(ctx, tunes.map(u => `${u.keys}:${u.label} ${u.fmt(u.get())}`).join("    "), G.W / 2, G.H - 16, FC.YELLOW, 15, "center");
    if (note && note.t > 0) ui.shadowText(ctx, note.text, G.W / 2, 110, FC.YELLOW, 22, "center");
  }

  G.hud = {
    draw(ctx, race) {
      const humans = race.cars.filter(c => c.human && c.player >= 0);   // オンラインの相手（player=-1）はパネルなし
      humans.forEach((c, i) => playerPanel(ctx, race, c, i === 0 ? 8 : G.W - 258));
      rankingPanel(ctx, race);
      koFeed(ctx, race);
      minimap(ctx, race);

      // カウントダウン
      if (race.countdown > 0 || race.time < G.RULES.countdown + 45) {
        const n = Math.ceil(race.countdown / 60);
        const label = race.countdown > 0 ? String(n) : "GO!";
        ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(G.W / 2 - 120, G.H / 2 - 70, 240, 110);
        ui.shadowText(ctx, label, G.W / 2, G.H / 2 + 15, race.countdown > 0 ? FC.YELLOW : FC.GREEN, 72, "center");
      }
    },

    // フリーラン：計測パネル（挙動の数値）＋操作と調整値の案内
    drawFree(ctx, race, tunes, note, showPanel) {
      const c = race.cars[0], b = c.body, t = race.track;
      const SURF = { road: "ほそう", offroad: "ダート", ice: "こおり", grass: "コース外", air: "くうちゅう" };
      const w = 290, h = 240;
      // パネルはコースにいちばん重ならない場所へ（コースごとに1回だけ決める）
      if (!race.panelPos) {
        // 画面を40px刻みで探す（下の操作案内とミニマップの場所は避ける）
        const cands = [];
        for (let cy = 6; cy + h < G.H - 70; cy += 40) for (let cx = 8; cx + w < G.W - 8; cx += 40) cands.push([cx, cy]);
        let best = cands[0], bestN = Infinity;
        for (const [cx, cy] of cands) {
          let n = 0;
          for (const p of t.pts) {
            const r = p.w / 2 + 20;
            if (p.x + r > cx && p.x - r < cx + w && p.y + r > cy && p.y - r < cy + h) n++;
          }
          if (n < bestN) { bestN = n; best = [cx, cy]; }
        }
        race.panelPos = best;
      }
      const [x, y] = race.panelPos;
      if (!showPanel) { drawFreeFooter(ctx, tunes, note); minimap(ctx, race); return; }
      ui.window(ctx, x, y, w, h, FC.CYAN, "rgba(15,15,15,0.85)");
      ui.text(ctx, "FREE RUN", x + 12, y + 24, FC.CYAN, 15);
      ui.text(ctx, t.course.name, x + w - 12, y + 24, FC.GRAY, 11, "right");
      const row = (i, label, val, col) => {
        ui.text(ctx, label, x + 12, y + 48 + i * 17, "#9090a0", 13);
        ui.text(ctx, val, x + w - 12, y + 48 + i * 17, col || FC.WHITE, 13, "right");
      };
      const p = t.pts[c.trackIdx];
      row(0, "そくど", `${Math.abs(c.speed).toFixed(2)} / ${c.maxSpeed.toFixed(2)}`, FC.YELLOW);
      row(1, "ろめん", SURF[t.surface(c)] + (p.bumps && c.air <= 0 ? "＋でこぼこ" : ""), FC.WHITE);
      row(2, "よこすべり", c.slip.toFixed(2), c.slip > 0.9 ? FC.ORANGE : FC.WHITE);
      // 傾きの数値と、中心からのずれを示すミニバー
      const bar = (i, v, max, col) => {
        const bx = x + 110, by = y + 40 + i * 17, bw = 80;
        ctx.fillStyle = "#202028"; ctx.fillRect(bx, by, bw, 8);
        ctx.fillStyle = col; const k = Math.max(-1, Math.min(1, v / max)) * bw / 2;
        ctx.fillRect(bx + bw / 2 + Math.min(0, k), by, Math.abs(k), 8);
        ctx.fillStyle = "#606070"; ctx.fillRect(bx + bw / 2, by - 1, 1, 10);
      };
      row(3, "ロール", b.roll.toFixed(1), FC.WHITE); bar(3, b.roll, G.BODY.maxRoll, "#40c0ff");
      row(4, "ピッチ", b.pitch.toFixed(1), FC.WHITE); bar(4, b.pitch, G.BODY.maxPitch, "#40e080");
      row(5, "ヒーブ", b.heave.toFixed(1), FC.WHITE); bar(5, b.heave, G.BODY.maxHeave, "#ff8040");
      const skewTxt = `ななめ${Math.abs(c.lastSkew || 0).toFixed(2)}`;   // 0＝まっすぐ、0.15以上で着地が乱れる
      row(6, "たいくう", c.air > 0 ? `${c.air}f  ${skewTxt}` : `前回 ${c.lastAir || 0}f  ${skewTxt}`,
        Math.abs(c.lastSkew || 0) >= 0.15 ? FC.ORANGE : c.air > 0 ? FC.YELLOW : FC.WHITE);
      const sec = (f) => f == null ? "--" : (f / 60).toFixed(2);
      row(7, "ラップ", sec(Math.max(0, race.time - c.lapStart)), FC.WHITE);
      row(8, "ぜんかい／ベスト", `${sec(c.lapTimes[c.lapTimes.length - 1])} / ${sec(c.bestLap)}`, FC.CYAN);
      row(9, "HP", `${Math.max(0, Math.round(c.hp))}`, c.hp > 50 ? FC.GREEN : FC.RED);
      row(10, "アイテム", c.item ? G.ITEMS[c.item].jp : "-", c.item ? G.ITEMS[c.item].color : FC.GRAY);

      drawFreeFooter(ctx, tunes, note);
      minimap(ctx, race);
      if (race.countdown > 0) ui.shadowText(ctx, "READY", G.W / 2, G.H / 2, FC.YELLOW, 48, "center");
    },
  };
})(window.GAME);
