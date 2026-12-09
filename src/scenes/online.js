// src/scenes/online.js - オンライン対戦のロビー（へやをつくる／コードで参加／顔ぶれとコース）
(function (G) {
  const FC = G.FC, ui = G.ui, net = G.net, on = G.online;
  const MENU = [
    { id: "create", label: "へやを つくる", desc: "ホストになって 部屋コードを 友だちに おしえる" },
    { id: "join",   label: "へやに はいる", desc: "友だちの 部屋コード（4文字）を 入力する" },
    { id: "back",   label: "もどる",        desc: "" },
  ];
  let phase = "menu", idx = 0, code = "", t = 0, copied = 0;

  function toTitle() { on.leave(); G.scene.go("title"); }

  G.scene.register("online", {
    enter(p) {
      t = 0; copied = 0;
      G.input.players = 1;
      if (p.lobby) { phase = "lobby"; on.inLobby = true; return; }     // レース後にロビーへ戻る
      if (p.join) { code = p.join; phase = "lobby"; on.join(code); on.inLobby = true; return; }
      phase = "menu"; idx = 0; code = "";
    },
    update() {
      t++;
      if (on.messageT > 0) on.messageT--;
      const I = G.input;

      if (phase === "menu") {
        if (I.menu("up")) idx = (idx + MENU.length - 1) % MENU.length;
        if (I.menu("down")) idx = (idx + 1) % MENU.length;
        if (I.menu("cancel")) toTitle();
        if (I.menu("confirm")) {
          const id = MENU[idx].id;
          if (id === "back") toTitle();
          else if (id === "create") { on.create(); on.inLobby = true; phase = "lobby"; }
          else { phase = "code"; code = ""; }
        }
        return;
      }

      if (phase === "code") {
        // 文字キーは直接読む（Z や X がメニュー決定に化けないように）
        if (I.keyPressed("Escape")) { phase = "menu"; return; }
        if (I.keyPressed("Backspace")) code = code.slice(0, -1);
        if (code.length < 4) {
          for (const ch of "ABCDEFGHJKLMNPQRSTUVWXYZ23456789") {
            const kc = ch >= "A" ? "Key" + ch : "Digit" + ch;
            if (I.keyPressed(kc)) { code += ch; break; }
          }
        }
        if (I.keyPressed("Enter") && code.length === 4) {
          on.join(code); on.inLobby = true; phase = "lobby";
        }
        return;
      }

      // ロビー
      if (net.error) {
        if (I.menu("confirm") || I.menu("cancel")) { on.leave(); phase = "menu"; }
        return;
      }
      if (I.menu("cancel")) { toTitle(); return; }
      if (!on.isHost) return;
      const n = G.COURSES.length;
      if (I.menu("left")) on.setCourse((on.course + n - 1) % n);
      if (I.menu("right")) on.setCourse((on.course + 1) % n);
      if (I.keyPressed("KeyU") && location.protocol !== "file:") {
        try { navigator.clipboard.writeText(net.shareUrl()); copied = 120; } catch (e) { /* コピーできない環境 */ }
      }
      if (copied > 0) copied--;
      if (I.menu("confirm") && !net.status) on.start();
    },

    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "ONLINE");
      const kindNote = net.kind === "local" ? "（テスト：同じPCのタブどうし）" : "";

      if (phase === "menu") {
        MENU.forEach((m, i) => {
          const y = 170 + i * 120, sel = i === idx;
          ui.window(ctx, 260, y, G.W - 520, 96, sel ? FC.YELLOW : "#3a3a5a", sel ? "#16162a" : "#0f0f18");
          ui.shadowText(ctx, m.label, 300, y + 44, sel ? FC.YELLOW : FC.WHITE, 28);
          ui.text(ctx, m.desc, 300, y + 74, sel ? "#d0d0e0" : "#707080", 16);
        });
        ui.text(ctx, "ホストのPCでレースを計算します。インターネット接続が必要です" + kindNote, G.W / 2, 590, FC.GRAY, 15, "center");
        ui.text(ctx, "さいだい6人（あいた枠はCPU）", G.W / 2, 620, FC.GRAY, 15, "center");
        ui.footer(ctx, "▲▼:えらぶ  Enter:けってい  ESC:もどる");
        return;
      }

      if (phase === "code") {
        ui.text(ctx, "部屋コードを 入力してください", G.W / 2, 260, FC.WHITE, 22, "center");
        for (let i = 0; i < 4; i++) {
          const x = G.W / 2 - 170 + i * 90;
          ui.window(ctx, x, 320, 70, 90, i === code.length ? FC.YELLOW : "#3a3a5a", "#0c0c16");
          ui.shadowText(ctx, code[i] || (i === code.length && t % 40 < 20 ? "_" : ""), x + 35, 382, FC.CYAN, 44, "center");
        }
        ui.footer(ctx, "キーボードで入力  Backspace:けす  Enter:さんか  ESC:もどる");
        return;
      }

      // ロビー
      ui.window(ctx, 120, 90, G.W - 240, 120, FC.CYAN, "#0c0c16");
      ui.text(ctx, "部屋コード", 160, 130, FC.GRAY, 16);
      ui.shadowText(ctx, net.code || "----", 160, 185, FC.YELLOW, 52);
      const fileUrl = location.protocol === "file:" && net.kind !== "local";
      if (on.isHost && net.code && !net.status && fileUrl) {
        ui.text(ctx, "友だちは「オンライン → へやに はいる」で このコードを入力", 470, 145, FC.WHITE, 15);
        ui.text(ctx, "（ファイルから開いているので参加URLは使えません。Web公開版ならURLでも参加できます）", 470, 180, FC.GRAY, 12);
      } else if (on.isHost && net.code && !net.status) {
        ui.text(ctx, "参加URL（Uキーでコピー）" + (copied ? "  コピーしました！" : ""), 470, 130, copied ? FC.GREEN : FC.GRAY, 14);
        ui.text(ctx, net.shareUrl(), 470, 160, FC.WHITE, 13);
        ui.text(ctx, "友だちは「オンライン → へやに はいる」でコードを入力、またはURLを開く", 470, 190, FC.GRAY, 13);
      } else if (!on.isHost) {
        ui.text(ctx, net.connected ? "せつぞくしました" : "", 470, 160, FC.GREEN, 18);
      }

      if (net.error) {
        ui.window(ctx, 220, 330, G.W - 440, 160, FC.RED, "#1a0c0c");
        ui.text(ctx, net.error, G.W / 2, 400, FC.RED, 22, "center");
        ui.text(ctx, "Enter:もどる", G.W / 2, 450, FC.GRAY, 16, "center");
        return;
      }
      if (net.status) {
        ui.text(ctx, net.status, G.W / 2, 400, FC.CYAN, 24, "center");
        ui.footer(ctx, "ESC:やめる");
        return;
      }

      // 顔ぶれ（6枠）
      ui.text(ctx, "さんかしゃ", 140, 250, FC.WHITE, 18);
      for (let s = 0; s < 6; s++) {
        const p = on.players.find(q => q.slot === s);
        const x = 130 + (s % 3) * 320, y = 270 + Math.floor(s / 3) * 130;
        const col = G.NET_COLORS[s];
        ui.window(ctx, x, y, 300, 110, p ? col : "#2a2a3a", "#0f0f18");
        ui.shadowText(ctx, (s + 1) + "P", x + 18, y + 40, p ? col : "#404050", 26);
        if (p) {
          ui.carSprite(ctx, p.car, p.color, x + 250, y + 55, 1.4, Math.floor(t / 10) % 2);
          ui.text(ctx, G.CARS[p.car].name.replace("BATTLE ", "").replace("BATLE ", ""), x + 18, y + 72, FC.WHITE, 14);
          if (p.id === "host") ui.text(ctx, "ホスト", x + 18, y + 96, FC.YELLOW, 12);
          if (p.id === (on.isHost ? "host" : net.myId)) ui.text(ctx, "あなた", x + 80, y + 96, FC.CYAN, 12);
        } else {
          ui.text(ctx, "CPU", x + 18, y + 76, "#505060", 16);
        }
      }

      // コース
      const course = G.COURSES[on.course];
      ui.window(ctx, 300, 545, G.W - 600, 90, FC.YELLOW, "#16162a");
      ui.text(ctx, "コース", 330, 575, FC.GRAY, 14);
      ui.shadowText(ctx, (on.isHost ? "◀ " : "") + course.name + (on.isHost ? " ▶" : ""), G.W / 2, 612, FC.YELLOW, 28, "center");

      if (on.messageT > 0) ui.text(ctx, on.message, G.W / 2, 680, FC.CYAN, 18, "center");
      ui.footer(ctx, on.isHost
        ? "◀▶:コース  Enter:スタート  U:URLコピー  ESC:へやを とじる"
        : "ホストが スタートするのを まっています…   ESC:ぬける");
    },
  });
})(window.GAME);
