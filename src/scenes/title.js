// src/scenes/title.js - タイトル画面
// 見た目は popMenu.js（モード選択と同じ、平成のはじめごろ風）。選ぶ操作は、ほかの画面と同じ G.input で行う
// ?old=1 のときだけ、レースの見本の上に金属の質感のロゴとメニューを描く
(function (G) {
  const ui = G.ui, T = G.UI;
  // ?old=1 を付けて開くと、前のレース系のモードも選べる
  G.OLD = /[?&]old=1/.test(location.search); let MENU = [];
  const fresh = () => { G.session.mode = "battle"; G.input.players = 1; G.session.stage = 0; G.session.carry = null; const q = G.battleSave.load(); Object.assign(G.session.players[0], { car: q.car, color: q.color }); G.scene.go("carSelect", { player: 0 }); };
  const menu = () => {
    if (G.OLD) { MENU = [{ label: "START", go: () => G.scene.go("mode") }, { label: "CONFIG", go: () => G.scene.go("config") }, { label: "モードせんたくへ", go: G.toModes }]; return; }
    const on = G.battleSave.load().reach > 0; MENU = [];
    if (on) MENU.push({ label: "つづきから", tip: "行ったことのあるステージから", go: () => G.scene.go("stageSelect") });
    MENU.push({ label: "はじめから", tip: "マシンを選んで、ステージ1へ", go: fresh });
    if (on) MENU.push({ label: "トロフィー", tip: "これまでの記録とごほうび", go: () => G.scene.go("trophies") });
    MENU.push({ label: "オプション", tip: "音・画面・キーとボタン", go: () => G.scene.go("config") }, { label: "モード選択へもどる", back: true, go: G.toModes });
  };
  // 入口（モード選択）へもどる。1ファイル版では画面ごと読み直す
  G.toModes = () => { if (G.sound.shell) G.sound.tell("modes"); else if (window.GK_BUNDLE) { history.replaceState(null, "", "#mode"); location.reload(); } else location.href = "index.html#mode"; }; const Y0 = 530, DY = 60;
  // ===== スタート画面（?old=1 では使わない） =====
  let root = null, pop = null;
  const btns = () => [...root.querySelectorAll("nav button,.bk")], point = (n) => { idx = n; pop.on(btns()[idx]); };
  function board() {
    if (!root) {
      root = document.createElement("div"); root.id = "start"; root.innerHTML = '<nav></nav><button class="bk" tabindex="-1">モード選択へもどる</button>'; document.body.append(root);
      pop = G.popMenu(root, { title: "バトルモード リメイク", color: "#e0146f", img: "assets/title/battle.webp", px: true, text: "広いマップで敵を探して、正面から体当たり。50台ぜんぶ、ぶっこわせ。", burst: "ぶつけて<br>こわせ!!", news: "★☆★ バトルモード リメイク へ ようこそ!! ★☆★　正面から ぶつかれば キミの勝ち!!　★　横と うしろは 弱点だ 気をつけろ!!　★　上下でえらんで 決定ボタンを押そう!　★　7つのステージを ぜんぶ クリアできるか!? ★☆★", pick: (b) => { const n = btns().indexOf(b); if (n !== idx) { point(n); G.sound.se("cursor"); } } });
      root.addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); });      // 焦点を移さない（決定キーが2回分にならないように）
      root.addEventListener("click", (e) => { const n = btns().indexOf(e.target.closest("button")); if (n >= 0 && !root.hidden) { point(n); G.sound.se("ok"); MENU[n].go(); } });
    }
    root.querySelector("nav").innerHTML = MENU.filter(m => !m.back).map(m => `<button tabindex="-1" data-t="${m.tip}">${m.label}</button>`).join(""); root.hidden = false; point(0);
  }

  let idx = 0, t = 0, demo = null, demoCourse = 0, logo = null, logoFontsOk = false, shine = null, cursorY = 0;

  function newDemo() {
    demoCourse = (demoCourse + 1) % G.COURSES.length;
    demo = new G.Race({ course: demoCourse, humans: [] });
    demo.countdown = 0;
  }

  const fontsReady = () => !document.fonts || document.fonts.check("40px 'Dela Gothic One'");

  // ロゴは一度だけ画像にしておく（フォントが後から届いたら作り直す）
  function buildLogo() {
    const cv = document.createElement("canvas"); cv.width = 1000; cv.height = 330;
    const c = cv.getContext("2d");
    ui.title(c, "激 突 四 駆", 470, 170, T.gold, 132, "center");
    // 「RE」のエンブレム（赤い斜めのプレート）
    c.save();
    c.translate(815, 205); c.transform(1, 0, -0.25, 1, 0, 0);
    const g = c.createLinearGradient(0, -52, 0, 52);
    g.addColorStop(0, "#ff7a6a"); g.addColorStop(0.5, "#d8202c"); g.addColorStop(1, "#7a0a14");
    c.shadowColor = "rgba(255,60,60,0.7)"; c.shadowBlur = 24;
    c.fillStyle = g; c.fillRect(-80, -50, 160, 100);
    c.shadowBlur = 0;
    c.strokeStyle = "#ffd9a0"; c.lineWidth = 3; c.strokeRect(-80, -50, 160, 100);
    c.restore();
    ui.title(c, "RE", 815, 236, "#ffffff", 84, "center", { glow: false });
    // 副題
    c.save();
    c.font = "15px 'Press Start 2P', monospace"; c.textAlign = "center";
    if ("letterSpacing" in c) c.letterSpacing = "6px";
    c.fillStyle = T.cyan; c.shadowColor = "rgba(127,231,255,0.6)"; c.shadowBlur = 10;
    c.fillText("RADICON RACE  ×  BATTLE", 470, 300);
    c.restore();
    return cv;
  }

  G.scene.register("title", {
    enter() {
      G.sound.duck(1); G.sound.bgm("title"); idx = 0; t = 0; menu(); G.fx.clear(); G.trails.init(); G.cam.reset(); if (G.OLD) newDemo(); else board();
    },
    leave() { if (root) root.hidden = true; },
    update() {
      t++;
      const I = G.input;
      const i0 = idx; if (I.menu("up")) idx = (idx + MENU.length - 1) % MENU.length;
      if (I.menu("down")) idx = (idx + 1) % MENU.length;
      if (!G.OLD && idx !== i0) { point(idx); btns()[idx].scrollIntoView({ block: "nearest" }); }
      if (I.menu("confirm")) { MENU[idx].go(); return; }
      if (I.menu("cancel")) { G.toModes(); return; }
      if (!G.OLD) return;
      demo.update();
      if (demo.over || demo.time > 60 * 50) { G.fx.clear(); G.trails.init(); newDemo(); }
    },
    draw(ctx) {
      const W = G.W, H = G.H;
      if (!G.OLD) { ctx.fillStyle = "#12b5c9"; ctx.fillRect(0, 0, W, H); return; }      // 画面は board() の物。切り替えの帯のために、地の色だけ塗る
      // 背景のレース
      G.drawRaceWorld(ctx, demo);
      // 暗く沈めて、中央の帯をさらに落とす（ロゴを読みやすく）
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(4,6,14,0.55)"); g.addColorStop(0.35, "rgba(4,6,14,0.78)");
      g.addColorStop(0.65, "rgba(4,6,14,0.7)"); g.addColorStop(1, "rgba(4,6,14,0.85)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (G.hd2d.ambient) G.hd2d.ambient(ctx, t);

      // ロゴ（ふわっと現れる）＋光が横切るきらめき
      const ok = fontsReady();
      if (!logo || ok !== logoFontsOk) { logo = buildLogo(); logoFontsOk = ok; }
      const a = Math.min(1, t / 40), ly = 120 - (1 - a) * 30;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.drawImage(logo, W / 2 - 500, ly);
      ctx.restore();
      const st = t % 240;
      if (st < 70 && a >= 1) {
        if (!shine) { shine = document.createElement("canvas"); shine.width = logo.width; shine.height = logo.height; }
        const c = shine.getContext("2d");
        c.globalCompositeOperation = "copy"; c.drawImage(logo, 0, 0);
        c.globalCompositeOperation = "source-atop";
        const p = -200 + (logo.width + 400) * (st / 70);
        const sg = c.createLinearGradient(p - 80, 0, p + 80, 0);
        sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,240,0.75)"); sg.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = sg; c.setTransform(1, 0, -0.5, 1, 0, 0); c.fillRect(p - 80 + 0, 0, 160 + logo.height, logo.height);
        c.setTransform(1, 0, 0, 1, 0, 0);
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.6;
        ctx.drawImage(shine, W / 2 - 500, ly);
        ctx.restore();
      }
      ui.text(ctx, "はしって、ぶつけて、ぬきさる！", W / 2, 470, T.text, 22, "center");

      // メニュー（ガラスのプレート。カーソルはすべって移動）
      const target = Y0 + idx * DY;
      cursorY = cursorY ? cursorY + (target - cursorY) * 0.25 : target;
      MENU.forEach((m, i) => {
        const y = Y0 + i * DY, sel = i === idx;
        ui.panel(ctx, W / 2 - 170, y - 32, 340, 52, sel ? { selected: true, accent: T.gold } : { flat: true });
        ui.title(ctx, m.label, W / 2, y + 7, sel ? T.gold : "#c8cede", 28, "center", { glow: sel });
      });
      const bob = Math.sin(t * 0.15) * 4;
      ui.text(ctx, "▶", W / 2 - 150 + bob, cursorY + 6, T.gold, 20, "center");
      ui.text(ctx, "◀", W / 2 + 150 - bob, cursorY + 6, T.gold, 20, "center");

      const pad = G.input.padCount();
      ui.text(ctx, pad ? `GAMEPAD x${pad}` : "KEYBOARD", W / 2, 836, pad ? "#5cf09a" : T.dim, 12, "center");
      ui.footer(ctx, "▲▼:えらぶ  Enter / Aボタン:けってい");
    },
  });
})(window.GAME);
