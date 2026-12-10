// src/render/hud.js - レース中の表示（自分の状態・順位表・KO速報・ミニマップ・カウントダウン）
(function (G) {
  const FC = G.FC, ui = G.ui;

  const T = G.UI;
  const ORD = ["st", "nd", "rd"];
  const ease = (v, to, k) => v == null ? to : v + (to - v) * k;

  // 自分の状態パネル：順位・LAP・HP/SP/タックル・KO・アイテム
  function playerPanel(ctx, race, c, x) {
    const w = 290, h = 124, y = 10, col = G.playerColor(c);
    ui.panel(ctx, x, y, w, h, { accent: col });
    // プレイヤーのバッジ
    const tag = c.label || (c.player + 1) + "P";
    ctx.save(); ui.roundRect(ctx, x + 14, y + 12, 38, 20, 10); ctx.fillStyle = col; ctx.fill(); ctx.restore();
    ui.text(ctx, tag, x + 33, y + 27, "#ffffff", 13, "center");
    ui.text(ctx, `LAP ${race.track.lapOf(c)}/${race.track.laps}`, x + 62, y + 27, T.text, 13);
    // 順位（大きな数字＋st/nd/rd）
    const n = c.rank + 1, rc = c.rank === 0 ? T.gold : c.rank < 3 ? "#d8e4f0" : "#b0b8c8";
    ui.title(ctx, String(n), x + w - 74, y + 54, rc, 46, "right");
    ui.title(ctx, ORD[c.rank] || "th", x + w - 72, y + 36, rc, 15, "left", { glow: false });
    ui.text(ctx, `/${race.cars.length}`, x + w - 70, y + 55, T.dim, 11);

    // ゲージ（HPは減った分が白く遅れて縮む）
    const hpR = Math.max(0, c.hp / G.RULES.maxHp);
    c.uiHp = c.uiHp == null || c.uiHp < hpR ? hpR : Math.max(hpR, c.uiHp - 0.006);
    ui.text(ctx, "HP", x + 14, y + 55, T.dim, 10);
    ui.bar(ctx, x + 42, y + 45, 132, 11, hpR, hpR > 0.5 ? "#4ee08a" : hpR > 0.25 ? "#ffd34a" : T.red, null, c.uiHp);
    const full = c.special >= G.RULES.specialMax;
    ui.text(ctx, "SP", x + 14, y + 75, T.dim, 10);
    if (full) { ctx.save(); ctx.shadowColor = "#ffd34a"; ctx.shadowBlur = 10 + Math.sin(race.time * 0.3) * 6; }
    ui.bar(ctx, x + 42, y + 66, 132, 9, c.special / G.RULES.specialMax, full ? "#ffd34a" : "#58d8ff");
    if (full) { ctx.restore(); ui.text(ctx, c.player === 0 ? "X" : "E", x + 180, y + 75, "#ffd34a", 10); }
    // タックル：ためた回数があれば満タン。ダッシュ回数アップのパーツなら回数を丸で（●●○）
    const dMax = (c.perks && c.perks.dashMax) || 1, ch = c.dashCharges == null ? (c.dashCd > 0 ? 0 : 1) : c.dashCharges;
    const tk = ch > 0 ? 1 : 1 - c.dashCd / G.RULES.dashCooldown;
    ui.text(ctx, "TK", x + 14, y + 91, tk >= 1 ? "#ffb347" : "#6a7088", 8);
    ui.bar(ctx, x + 42, y + 84, 132, 6, tk, tk >= 1 ? "#ffb347" : "#7a5a30");
    if (tk >= 1) ui.text(ctx, c.player === 0 ? "C" : "F", x + 180, y + 91, "#ffb347", 8);
    if (dMax > 1) for (let q = 0; q < dMax; q++) {
      ctx.fillStyle = q < ch ? "#ffb347" : "rgba(255,180,70,0.25)";
      ctx.beginPath(); ctx.arc(x + 196 + q * 9, y + 87, 3, 0, Math.PI * 2); ctx.fill();
    }
    ui.text(ctx, `KO ${c.kos}`, x + 14, y + 113, "#ff8ad8", 13);
    ui.text(ctx, `CRASH ${c.crashes}`, x + 80, y + 112, T.dim, 10);

    // アイテム：丸い台座。持っているとアイテムの色で光る
    const cx = x + w - 46, cy = y + 90, r = 24, it = c.item && G.ITEMS[c.item];
    ctx.save();
    const sg = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy, r);
    sg.addColorStop(0, "#2a3050"); sg.addColorStop(1, "#080a14");
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    if (it) { ctx.shadowColor = it.color; ctx.shadowBlur = 14 + Math.sin(race.time * 0.2) * 5; }
    ctx.strokeStyle = it ? it.color : "rgba(233,196,106,0.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (it) {
      if (it.sprite) G.drawSprite(ctx, it.sprite, cx, cy - 2, 1.0);
      else G.drawBombIcon(ctx, cx - 2, cy + 2, 1.6, false);
      ui.text(ctx, c.player === 0 ? "Z" : "Q", cx + r - 2, cy + r - 2, "#ffffff", 9, "right");
    }
    // 持ち込みアイテム：枠が空なら次に出るものを薄く、残りの数を小さなバッジで
    if (c.carry && c.carry.length) {
      const nx = G.ITEMS[c.carry[0]];
      if (!it && nx) {
        ctx.save(); ctx.globalAlpha = 0.45;
        if (nx.sprite) G.drawSprite(ctx, nx.sprite, cx, cy - 2, 0.9); else G.drawBombIcon(ctx, cx - 2, cy + 2, 1.4, false);
        ctx.restore();
      }
      ctx.save(); ui.roundRect(ctx, cx - r - 6, cy + r - 14, 30, 16, 8); ctx.fillStyle = "#2a1c08"; ctx.fill();
      ctx.strokeStyle = "#ffb347"; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      ui.text(ctx, "+" + c.carry.length, cx - r + 9, cy + r - 2, "#ffb347", 10, "center");
    }

    if (c.crashed > 0) {
      ui.title(ctx, "CRASH!", x + w / 2, y + h + 44, T.red, 30, "center");
      ui.text(ctx, `ふっき まで ${Math.ceil(c.crashed / 60)}`, x + w / 2, y + h + 70, T.text, 16, "center");
    }
  }

  // 順位表：順位が入れ替わると行がすっと動く
  function rankingPanel(ctx, race) {
    const rows = race.rankings(), x = 10, rh = 25, h = 22 + rows.length * rh, y = G.H - h - 10, w = 214;
    ui.panel(ctx, x, y, w, h, {});
    rows.forEach((c, i) => {
      c.uiRow = ease(c.uiRow, i, 0.18);
      const ry = y + 28 + c.uiRow * rh;
      if (c.human && c.player >= 0) {
        ctx.fillStyle = ui.rgba(G.playerColor(c), 0.22); ctx.fillRect(x + 6, ry - 17, w - 12, rh - 3);
      }
      ui.text(ctx, `${i + 1}`, x + 18, ry, i === 0 ? T.gold : T.text, 13, "center");
      ctx.fillStyle = G.BODY_COLORS[c.colorIdx].color;
      ctx.beginPath(); ctx.arc(x + 40, ry - 5, 5, 0, Math.PI * 2); ctx.fill();
      if (c.human) {
        ctx.save(); ui.roundRect(ctx, x + 52, ry - 15, 32, 16, 8); ctx.fillStyle = G.playerColor(c); ctx.fill(); ctx.restore();
        ui.text(ctx, c.label || (c.player + 1) + "P", x + 68, ry - 2, "#ffffff", 10, "center");
      } else ui.text(ctx, "CPU", x + 54, ry - 1, "#7a8298", 9);
      ui.text(ctx, `KO${c.kos}`, x + 96, ry - 1, "#ff8ad8", 9);
      const st = c.finished ? "GOAL" : c.crashed > 0 ? "CRASH" : `L${race.track.lapOf(c)}`;
      ui.text(ctx, st, x + w - 12, ry - 1, c.finished ? T.cyan : c.crashed > 0 ? T.red : T.dim, 9, "right");
    });
  }

  // KO速報：右から滑り込むリボン
  function koFeed(ctx, race) {
    const items = race.koFeed.filter(e => race.time - e.time < 240);
    const who = (c) => !c ? "?" : c.human ? c.label || (c.player + 1) + "P" : c.name.replace("BATTLE ", "").replace("BATLE ", "");
    items.forEach((e, i) => {
      const age = race.time - e.time, k = Math.min(1, age / 14), out = age > 220 ? (age - 220) / 20 : 0;
      // 画面上の中央に、上から滑り込んで消える（左右のパネルと重ならない）
      const w = 380, x = G.W / 2 - w / 2, y = 12 + i * 34 - (1 - (1 - Math.pow(1 - k, 3))) * 40;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.5) - out);
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "rgba(60,10,40,0)"); g.addColorStop(0.18, "rgba(50,8,34,0.88)");
      g.addColorStop(0.82, "rgba(50,8,34,0.88)"); g.addColorStop(1, "rgba(60,10,40,0)");
      ctx.fillStyle = g; ctx.fillRect(x, y, w, 28);
      ctx.fillStyle = "rgba(255,90,168,0.8)"; ctx.fillRect(x + 60, y + 27, w - 120, 1.5);
      ui.text(ctx, `${who(e.by)}  ▶  ${who(e.victim)}`, G.W / 2 + 20, y + 19, T.text, 13, "right");
      ui.title(ctx, "KO!", G.W / 2 + 34, y + 22, "#ff6ab8", 18, "left", { glow: false });
      ctx.restore();
    });
  }

  // ミニマップ：ガラスの枠に光る線と点
  function minimap(ctx, race) {
    const mw = 168, mh = 126, mx = G.W - mw - 10, my = G.H - mh - 10;
    ui.panel(ctx, mx, my, mw, mh, {});
    const sx = (mw - 16) / G.W, sy = (mh - 16) / G.H, ox = mx + 8, oy = my + 8;
    const pts = race.track.pts;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach((p, i) => { const px = ox + p.x * sx, py = oy + p.y * sy; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.closePath();
    ctx.strokeStyle = "rgba(127,231,255,0.18)"; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = "rgba(220,230,245,0.75)"; ctx.lineWidth = 2; ctx.stroke();
    for (const c of race.cars) {
      if (c.finished) continue;
      const px = ox + c.x * sx, py = oy + c.y * sy;
      const col = c.crashed > 0 ? "#505868" : c.human ? G.playerColor(c) : "#ffd34a";
      if (c.human) { ctx.shadowColor = col; ctx.shadowBlur = 8; }
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(px, py, c.human ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  // カウントダウン：数字が大きく出て縮みながら消える。GO! は光って広がる
  function countdown(ctx, race) {
    const left = race.countdown;
    if (left <= 0 && race.time >= G.RULES.countdown + 45) return;
    const go = left <= 0;
    const k = go ? Math.min(1, (race.time - G.RULES.countdown) / 45) : 1 - (left % 60) / 60;
    const label = go ? "GO!" : String(Math.ceil(left / 60));
    const sc = go ? 1 + k * 0.4 : 1.6 - Math.min(1, k * 3) * 0.6, a = go ? 1 - k : k > 0.85 ? (1 - k) / 0.15 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    // 後ろの光
    const g = ctx.createRadialGradient(G.W / 2, G.H / 2 - 20, 0, G.W / 2, G.H / 2 - 20, 220 * sc);
    g.addColorStop(0, go ? "rgba(120,255,170,0.35)" : "rgba(255,220,120,0.3)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, G.H / 2 - 260, G.W, 480);
    ctx.translate(G.W / 2, G.H / 2 + 20); ctx.scale(sc, sc);
    ui.title(ctx, label, 0, 0, go ? "#5cf09a" : T.gold, 110, "center");
    ctx.restore();
  }

  // フリーラン下部：操作と調整値、お知らせ
  function drawFreeFooter(ctx, tunes, note) {
    ui.panel(ctx, 220, G.H - 68, G.W - 440, 60, { flat: true });
    ui.text(ctx, "R:スタートへ  T:ダミー車  H:パネル  G:HD-2D  C:タックル  Z:アイテム  X:スペシャル  Esc:ポーズ", G.W / 2, G.H - 42, FC.WHITE, 14, "center");
    ui.text(ctx, tunes.map(u => `${u.keys}:${u.label} ${u.fmt(u.get())}`).join("    "), G.W / 2, G.H - 16, FC.YELLOW, 15, "center");
    if (note && note.t > 0) ui.shadowText(ctx, note.text, G.W / 2, 110, FC.YELLOW, 22, "center");
  }

  G.hud = {
    draw(ctx, race) {
      const humans = race.cars.filter(c => c.human && c.player >= 0);   // オンラインの相手（player=-1）はパネルなし
      humans.forEach((c, i) => playerPanel(ctx, race, c, i === 0 ? 10 : G.W - 300));
      rankingPanel(ctx, race);
      koFeed(ctx, race);
      minimap(ctx, race);
      countdown(ctx, race);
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
