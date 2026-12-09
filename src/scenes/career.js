// src/scenes/career.js - 1P キャリア：レースで賞金をかせぎ、マシンをパワーアップしてリーグを勝ち上がる
// セーブはブラウザ（localStorage）に自動
(function (G) {
  const FC = G.FC, ui = G.ui;
  const SAVE_KEY = "gekitotu_career_v1";
  const STATS = ["speed", "accel", "brake", "offroad", "attack", "durability", "handling"];
  const STAT_JP = { speed: "スピード", accel: "かそく", brake: "ブレーキ", offroad: "オフロード", attack: "こうげき", durability: "たいきゅう", handling: "ハンドル" };
  const MAX_LV = 5;                                   // 1項目につき +5 まで
  const STAT_CAP = { offroad: 10 };                   // オフロードは10で十分（それ以上は路面より速くなるため）
  const STAT_MAX = 12;
  const UP_COST = [400, 700, 1200, 1800, 2600];       // 1段目〜5段目の値段

  // リーグ：上ほど賞金が多く、CPUの性能（全項目+）と腕前が上がる
  const LEAGUES = [
    { name: "ビギナー",     en: "BEGINNER", color: "#60d060", courses: [0, 1, 2], mult: 1,   cpuUp: 0, skill: [0.86, 0.92] },
    { name: "ノーマル",     en: "NORMAL",   color: "#40a0ff", courses: [2, 3, 4], mult: 2,   cpuUp: 1, skill: [0.91, 0.96] },
    { name: "エキスパート", en: "EXPERT",   color: "#ff8040", courses: [1, 4, 5], mult: 3.5, cpuUp: 2, skill: [0.95, 1.0] },
    { name: "チャンピオン", en: "CHAMPION", color: "#f8d800", courses: [3, 5, 4], mult: 6,   cpuUp: 3, skill: [0.98, 1.03] },
  ];
  const PRIZE = [1000, 600, 400, 250, 150, 80];       // 順位ごとの賞金（×リーグ倍率）
  const KO_PRIZE = 150;
  const UNLOCK_RANK = 2;                               // 3位以内（0始まり）で「クリア」

  // ===== セーブデータ =====
  const career = {
    data: null,
    STATS, STAT_JP, MAX_LV, STAT_MAX, LEAGUES, UP_COST,
    load() {
      try { this.data = JSON.parse(localStorage.getItem(SAVE_KEY)) || null; } catch (e) { this.data = null; }
      return this.data;
    },
    save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* 保存できない環境 */ } },
    hasSave() { return !!this.load(); },
    newGame(car, color) {
      const up = {}; STATS.forEach(k => { up[k] = 0; });
      this.data = { car, color, money: 500, up, league: 0, best: {}, races: 0, earned: 0, champion: false };
      this.save();
    },
    // パワーアップ込みの性能
    stats() {
      const d = this.data, base = G.CARS[d.car], s = {};
      STATS.forEach(k => { s[k] = base[k] + d.up[k]; });
      return s;
    },
    capOf(k) { return Math.min(STAT_CAP[k] || STAT_MAX, G.CARS[this.data.car][k] + MAX_LV); },
    canUp(k) { const d = this.data; return d.up[k] < MAX_LV && G.CARS[d.car][k] + d.up[k] < this.capOf(k); },
    upCost(k) { return UP_COST[this.data.up[k]] || 0; },
    buyUp(k) {
      const d = this.data, cost = this.upCost(k);
      if (!this.canUp(k) || d.money < cost) return false;
      d.money -= cost; d.up[k]++; this.save();
      return true;
    },
    best(li, ri) { const b = this.data.best[li + "-" + ri]; return b == null ? null : b; },
    leagueCleared(li) { return LEAGUES[li].courses.every((_, ri) => { const b = this.best(li, ri); return b != null && b <= UNLOCK_RANK; }); },
    // レースの相手（リーグに応じて強化）
    rivals(li) {
      const L = LEAGUES[li], d = this.data;
      return G.pickRivals([d.car], G.RULES.totalCars - 1).map(r => {
        const base = G.CARS[r.car], stats = {};
        STATS.forEach(k => { stats[k] = Math.min(STAT_CAP[k] || STAT_MAX, base[k] + L.cpuUp); });
        return { car: r.car, color: r.color, stats, skill: L.skill[0] + Math.random() * (L.skill[1] - L.skill[0]) };
      });
    },
    startRace(li, ri) {
      this.current = { league: li, race: ri };
      G.session.course = LEAGUES[li].courses[ri];
      G.scene.go("race", { course: LEAGUES[li].courses[ri], ais: this.rivals(li) });
    },
    // レース後：賞金と記録（結果画面から1回だけ呼ぶ）
    reward(rows) {
      const d = this.data, cur = this.current;
      if (!cur) return null;
      const L = LEAGUES[cur.league], me = rows.find(r => r.car.human);
      const prize = Math.round((PRIZE[me.rank] || 0) * L.mult);
      const koPrize = Math.round(me.kos * KO_PRIZE * L.mult);
      const key = cur.league + "-" + cur.race;
      const wasCleared = this.leagueCleared(cur.league);
      const newBest = d.best[key] == null || me.rank < d.best[key];
      if (newBest) d.best[key] = me.rank;
      d.money += prize + koPrize; d.earned += prize + koPrize; d.races++;
      let unlocked = null;
      if (!wasCleared && this.leagueCleared(cur.league)) {
        if (cur.league + 1 < LEAGUES.length && d.league < cur.league + 1) { d.league = cur.league + 1; unlocked = LEAGUES[d.league].name; }
        else if (cur.league === LEAGUES.length - 1) { d.champion = true; unlocked = "champion"; }
      }
      this.save();
      this.current = null;
      return { prize, koPrize, rank: me.rank, kos: me.kos, newBest, unlocked, league: L };
    },
  };
  G.career = career;

  // ===== キャリアのホーム画面 =====
  const MENU = [
    { id: "race", label: "レースに でる" },
    { id: "garage", label: "ガレージ（パワーアップ）" },
    { id: "title", label: "タイトルへ" },
  ];
  let phase = "menu", idx = 0, league = 0, raceIdx = 0, t = 0, startIdx = 0;

  G.scene.register("career", {
    enter(p) {
      t = 0;
      G.session.mode = "career";
      G.input.players = 1;
      if (p.start) { phase = "start"; startIdx = 0; return; }   // つづきから／はじめから
      career.load();
      phase = p.races ? "races" : "menu";
      league = career.data ? career.data.league : 0;
    },
    update() {
      t++;
      const I = G.input;
      if (phase === "start") {
        if (I.menu("up") || I.menu("down")) startIdx = 1 - startIdx;
        if (I.menu("cancel")) G.scene.go("mode");
        if (I.menu("confirm")) {
          if (startIdx === 0) { career.load(); phase = "menu"; league = career.data.league; }
          else { G.session.mode = "career"; G.scene.go("carSelect", { player: 0 }); }
        }
        return;
      }
      const d = career.data;
      if (phase === "menu") {
        if (I.menu("up")) idx = (idx + MENU.length - 1) % MENU.length;
        if (I.menu("down")) idx = (idx + 1) % MENU.length;
        if (I.menu("cancel")) G.scene.go("title");
        if (I.menu("confirm")) {
          const id = MENU[idx].id;
          if (id === "race") { phase = "races"; league = d.league; raceIdx = 0; }
          else if (id === "garage") G.scene.go("garage");
          else G.scene.go("title");
        }
        return;
      }
      // レース選び：◀▶ リーグ、▲▼ レース
      if (I.menu("left")) league = Math.max(0, league - 1);
      if (I.menu("right")) league = Math.min(d.league, league + 1);
      if (I.menu("up")) raceIdx = (raceIdx + 2) % 3;
      if (I.menu("down")) raceIdx = (raceIdx + 1) % 3;
      if (I.menu("cancel")) phase = "menu";
      if (I.menu("confirm")) career.startRace(league, raceIdx);
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "1P CAREER");
      if (phase === "start") {
        ["つづきから", "はじめから（セーブを上書き）"].forEach((s, i) => {
          const y = 300 + i * 110, sel = i === startIdx;
          ui.window(ctx, 330, y, G.W - 660, 86, sel ? FC.YELLOW : "#3a3a5a", sel ? "#16162a" : "#0f0f18");
          ui.shadowText(ctx, s, G.W / 2, y + 54, sel ? FC.YELLOW : FC.WHITE, 26, "center");
        });
        const d = career.load();
        if (d) ui.text(ctx, `セーブ：${G.CARS[d.car].name}  所持金 ${d.money} G  ${LEAGUES[d.league].name}リーグ`, G.W / 2, 560, FC.GRAY, 16, "center");
        ui.footer(ctx, "▲▼:えらぶ  Enter:けってい  ESC:もどる");
        return;
      }
      const d = career.data;
      // 上：マシンと所持金
      ui.window(ctx, 60, 80, G.W - 120, 150, FC.CYAN, "#0c0c16");
      ui.carSprite(ctx, d.car, d.color, 150, 155, 2.2, Math.floor(t / 12) % 2);
      ui.shadowText(ctx, G.CARS[d.car].name, 240, 130, FC.WHITE, 24);
      const ups = STATS.reduce((s, k) => s + d.up[k], 0);
      const upMax = STATS.reduce((s, k) => s + career.capOf(k) - G.CARS[d.car][k], 0);   // 上限は車ごと（オフロードは10まで）
      ui.text(ctx, `パワーアップ ${ups}/${upMax}`, 240, 165, FC.GRAY, 16);
      ui.text(ctx, `レース ${d.races}回   これまでの賞金 ${d.earned} G`, 240, 195, FC.GRAY, 15);
      ui.text(ctx, "しょじきん", G.W - 100, 125, FC.GRAY, 14, "right");
      ui.shadowText(ctx, `${d.money} G`, G.W - 100, 180, FC.YELLOW, 40, "right");
      if (d.champion) ui.shadowText(ctx, "★ CHAMPION ★", 240, 220, FC.YELLOW, 16);

      if (phase === "menu") {
        MENU.forEach((m, i) => {
          const y = 280 + i * 100, sel = i === idx;
          ui.window(ctx, 300, y, G.W - 600, 80, sel ? FC.YELLOW : "#3a3a5a", sel ? "#16162a" : "#0f0f18");
          ui.shadowText(ctx, m.label, G.W / 2, y + 50, sel ? FC.YELLOW : FC.WHITE, 26, "center");
        });
        const L = LEAGUES[d.league];
        ui.text(ctx, `いまのリーグ：${L.name}`, G.W / 2, 620, L.color, 20, "center");
        ui.text(ctx, "リーグの3レースすべてで 3位以内 に入ると、つぎのリーグへ！", G.W / 2, 655, FC.GRAY, 16, "center");
        ui.footer(ctx, "▲▼:えらぶ  Enter:けってい  ESC:タイトル");
        return;
      }

      // リーグとレース
      LEAGUES.forEach((L, i) => {
        const x = 70 + i * 270, open = i <= d.league, sel = i === league;
        ui.window(ctx, x, 255, 250, 56, sel ? L.color : "#2a2a3a", sel ? "#16162a" : "#0c0c14");
        ui.shadowText(ctx, open ? L.name : "？？？", x + 125, 291, open ? (sel ? L.color : FC.WHITE) : "#404050", 20, "center");
        if (open && career.leagueCleared(i)) ui.text(ctx, "CLEAR", x + 236, 275, FC.YELLOW, 11, "right");
      });
      const L = LEAGUES[league];
      L.courses.forEach((ci, ri) => {
        const y = 340 + ri * 110, sel = ri === raceIdx, best = career.best(league, ri);
        ui.window(ctx, 160, y, G.W - 320, 92, sel ? FC.YELLOW : "#3a3a5a", sel ? "#16162a" : "#0f0f18");
        ui.text(ctx, `RACE ${ri + 1}`, 190, y + 32, FC.GRAY, 14);
        ui.shadowText(ctx, G.COURSES[ci].name, 190, y + 68, sel ? FC.YELLOW : FC.WHITE, 26);
        ui.text(ctx, `1着 ${Math.round(PRIZE[0] * L.mult)} G`, 640, y + 40, FC.YELLOW, 16);
        ui.text(ctx, `KO 1回 +${Math.round(KO_PRIZE * L.mult)} G`, 640, y + 68, "#ff80c0", 14);
        const medal = best == null ? "まだ" : best === 0 ? "1着 ★" : `${best + 1}位`;
        ui.text(ctx, "ベスト", 900, y + 36, FC.GRAY, 13);
        ui.shadowText(ctx, medal, 900, y + 70, best == null ? "#505060" : best === 0 ? FC.YELLOW : best <= UNLOCK_RANK ? FC.CYAN : FC.WHITE, 22);
      });
      ui.text(ctx, `CPUの性能 +${L.cpuUp}（全項目）`, G.W / 2, 690, L.color, 16, "center");
      ui.footer(ctx, "◀▶:リーグ  ▲▼:レース  Enter:しゅつじょう  ESC:もどる");
    },
  });
})(window.GAME);
