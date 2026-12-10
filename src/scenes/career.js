// src/scenes/career.js - 1P キャリア：初期マシンで出発し、賞金でパーツや新しいマシンを買って、上のリーグへ
// セーブはブラウザ（localStorage）に自動
(function (G) {
  const FC = G.FC, ui = G.ui, CD = G.CAREER_DATA;
  const SAVE_KEY = "gekitotu_career_v2", OLD_KEY = "gekitotu_career_v1";
  const STATS = ["speed", "accel", "brake", "offroad", "attack", "durability", "handling"];
  const STAT_JP = { speed: "スピード", accel: "かそく", brake: "ブレーキ", offroad: "オフロード", attack: "こうげき", durability: "たいきゅう", handling: "ハンドル" };
  const STAT_CAP = { offroad: 10 };                   // オフロードは10で十分（それ以上は路面より速くなるため）
  const STAT_MAX = 12;
  const START_MONEY = 1000;

  // リーグ：上ほど賞金が多く、CPUの性能（全項目+）と腕前が上がる
  //   （上のリーグは、店で買える上位マシン＋パーツをそろえて3位以内に届くくらいに調整）
  const LEAGUES = [
    { name: "ビギナー",     en: "BEGINNER", color: "#60d060", courses: [0, 1, 2], mult: 1,   cpuUp: 0, skill: [0.86, 0.92] },
    { name: "ノーマル",     en: "NORMAL",   color: "#40a0ff", courses: [2, 3, 4], mult: 2,   cpuUp: 1, skill: [0.91, 0.96] },
    { name: "エキスパート", en: "EXPERT",   color: "#ff8040", courses: [1, 4, 5], mult: 3.5, cpuUp: 1, skill: [0.95, 1.0] },
    { name: "チャンピオン", en: "CHAMPION", color: "#f8d800", courses: [3, 5, 4], mult: 6,   cpuUp: 2, skill: [0.98, 1.03] },
  ];
  const PRIZE = [1000, 600, 400, 250, 150, 80];       // 順位ごとの賞金（×リーグ倍率）
  const KO_PRIZE = 150;
  const UNLOCK_RANK = 2;                               // 3位以内（0始まり）で「クリア」

  const capOf = (k) => STAT_CAP[k] || STAT_MAX;
  const clampStat = (k, v) => Math.max(1, Math.min(capOf(k), v));

  // マシンの素性ボーナス（ランクが高いほど、そのマシンの得意な項目に多く配る）
  function rankBonus(car) {
    const r = CD.rankOf(car), pts = r >= 0 ? CD.RANKS[r].bonus : 0, base = G.CARS[car], add = {};
    STATS.forEach(k => { add[k] = 0; });
    const order = STATS.slice().sort((a, b) => base[b] - base[a]);
    for (let i = 0; i < pts; i++) add[order[i % 3]]++;
    return add;
  }

  // ===== セーブデータ =====
  const career = {
    data: null,
    STATS, STAT_JP, STAT_MAX, LEAGUES, capOf,
    load() {
      try { this.data = JSON.parse(localStorage.getItem(SAVE_KEY)) || null; } catch (e) { this.data = null; }
      if (!this.data) this.data = this.migrate();
      if (this.data) this.upgradeSave(this.data);
      return this.data;
    },
    // 装備から消費アイテムへ移ったパーツは、そのアイテム3個に置き換える（付けていた分は外す）
    upgradeSave(d) {
      if (!d.items) d.items = {};
      if (!d.prep) d.prep = { boosts: [], carry: [] };
      const MOVED = { launcher: "b_start", repair: "b_repair", spcharger: "b_sp" };
      let changed = false;
      d.parts = d.parts.filter(id => {
        if (!MOVED[id]) return true;
        d.items[MOVED[id]] = (d.items[MOVED[id]] || 0) + 3; changed = true;
        return false;
      });
      for (const car in d.equip) for (const slot in d.equip[car]) if (MOVED[d.equip[car][slot]]) delete d.equip[car][slot];
      // ローラーは廃止 → 近い性格のサスペンションに置き換え（持っていた分・付けていた分とも）
      const ROLLER = { plaring: "s_soft", bearing: "s_hard", alu: "s_stabi", jumpstab: "s_oil", alu13: "s_full" };
      const parts = [];
      for (const id of d.parts) { const nid = ROLLER[id] || id; if (nid !== id) changed = true; if (!parts.includes(nid)) parts.push(nid); }
      d.parts = parts;
      for (const car in d.equip) {
        const eq = d.equip[car];
        if (eq.roller) { eq.susp = ROLLER[eq.roller] || eq.roller; delete eq.roller; changed = true; }
      }
      if (changed) this.save();
    },
    // 前の形式（1台＋項目ごとの強化）のセーブを引き継ぐ：マシンはそのまま、強化に使った分は賞金で返す
    migrate() {
      let old = null;
      try { old = JSON.parse(localStorage.getItem(OLD_KEY)); } catch (e) { old = null; }
      if (!old) return null;
      const COST = [400, 700, 1200, 1800, 2600];
      let refund = 0;
      for (const k in old.up || {}) for (let lv = 0; lv < old.up[k]; lv++) refund += COST[lv] || 0;
      const d = { v: 2, money: (old.money || 0) + refund, cars: [{ car: old.car, color: old.color }], active: 0,
        parts: [], equip: {}, league: old.league || 0, best: old.best || {}, races: old.races || 0, earned: old.earned || 0, champion: !!old.champion };
      this.data = d; this.save();
      return d;
    },
    save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* 保存できない環境 */ } },
    hasSave() { return !!this.load(); },
    newGame(car, color) {
      this.data = { v: 2, money: START_MONEY, cars: [{ car, color }], active: 0, parts: [], equip: {},
        items: {}, prep: { boosts: [], carry: [] },
        league: 0, best: {}, races: 0, earned: 0, champion: false };
      this.save();
    },
    active() { return this.data.cars[this.data.active]; },
    owns(car) { return this.data.cars.some(c => c.car === car); },
    hasPart(id) { return this.data.parts.includes(id); },
    equipOf(car) { return this.data.equip[car] || (this.data.equip[car] = {}); },
    // 性能＝もとの性能＋素性ボーナス＋装着パーツ（equip を渡すと「付け替えたら」の試算）
    statsOf(car, equip) {
      const base = G.CARS[car], add = rankBonus(car), eq = equip || this.equipOf(car), s = {};
      STATS.forEach(k => { s[k] = base[k] + add[k]; });
      for (const slot in eq) {
        const p = CD.part(eq[slot]);
        if (p) for (const k in p.mods) s[k] += p.mods[k];
      }
      STATS.forEach(k => { s[k] = clampStat(k, s[k]); });
      return s;
    },
    stats() { return this.statsOf(this.active().car); },
    // 装着パーツの特殊能力をまとめる（倍率は掛け合わせ、回復は足す、スタートは大きいほう、あり／なしは どれか1つで有効）
    perksOf(car, equip) {
      const eq = equip || this.equipOf(car), out = {};
      const MUL = ["anchor", "ram", "guard", "rock", "sp", "dashCd", "magnet", "push", "tough", "dashPush", "bodyRoll"];
      for (const slot in eq) {
        const p = CD.part(eq[slot]);
        if (!p || !p.perks) continue;
        for (const k in p.perks) {
          const v = p.perks[k];
          if (MUL.includes(k)) out[k] = (out[k] || 1) * v;
          else if (k === "regen") out[k] = (out[k] || 0) + v;
          else if (k === "launch" || k === "dashMax") out[k] = Math.max(out[k] || 0, v);
          else if (k === "iceGrip" || k === "mudGrip") out[k] = 1 - (1 - (out[k] || 0)) * (1 - v);   // 割合は重ねるほど1に近づく
          else out[k] = out[k] || v;
        }
      }
      if (out.anchor) out.anchor = Math.max(0.35, out.anchor);   // 重ね付けしても完全には止まらない
      if (out.tough) out.tough = Math.max(0.3, out.tough);
      return out;
    },
    baseStats(car) {                       // パーツなし（もと＋素性ボーナス）
      const base = G.CARS[car], add = rankBonus(car), s = {};
      STATS.forEach(k => { s[k] = clampStat(k, base[k] + add[k]); });
      return s;
    },
    // ショップ
    machineRank(car) { return CD.rankOf(car); },
    machinePrice(car) { return CD.RANKS[CD.rankOf(car)].price; },
    machineOpen(car) { return this.data.league >= CD.RANKS[CD.rankOf(car)].league; },
    partOpen(p) { return this.data.league >= p.league; },
    buyMachine(car) {
      const d = this.data, price = this.machinePrice(car);
      if (this.owns(car) || !this.machineOpen(car) || d.money < price) return false;
      d.money -= price; d.cars.push({ car, color: 1 }); this.save();
      return true;
    },
    buyPart(id) {
      const d = this.data, p = CD.part(id);
      if (!p || this.hasPart(id) || !this.partOpen(p) || d.money < p.price) return false;
      d.money -= p.price; d.parts.push(id); this.save();
      return true;
    },
    setEquip(car, slot, id) {
      const eq = this.equipOf(car);
      if (id) eq[slot] = id; else delete eq[slot];
      this.save();
    },
    best(li, ri) { const b = this.data.best[li + "-" + ri]; return b == null ? null : b; },
    leagueCleared(li) { return LEAGUES[li].courses.every((_, ri) => { const b = this.best(li, ri); return b != null && b <= UNLOCK_RANK; }); },
    // レースの相手（リーグに応じて強化）
    rivals(li) {
      const L = LEAGUES[li];
      return G.pickRivals([this.active().car], G.RULES.totalCars - 1).map(r => {
        const base = G.CARS[r.car], stats = {};
        STATS.forEach(k => { stats[k] = clampStat(k, base[k] + L.cpuUp); });
        return { car: r.car, color: r.color, stats, skill: L.skill[0] + Math.random() * (L.skill[1] - L.skill[0]) };
      });
    },
    // ===== 消費アイテム =====
    itemCount(id) { return this.data.items[id] || 0; },
    buyItem(id) {
      const d = this.data, it = CD.item(id);
      if (!it || d.league < it.league || d.money < it.price) return false;
      d.money -= it.price; d.items[id] = (d.items[id] || 0) + 1; this.save();
      return true;
    },
    // 準備画面で選んだもの（持っている数を超えないよう整える）
    prepChoice() {
      const d = this.data, p = d.prep, cnt = {};
      const ok = (id) => { cnt[id] = (cnt[id] || 0) + 1; return cnt[id] <= this.itemCount(id); };
      p.boosts = p.boosts.filter(id => CD.item(id) && ok(id)).slice(0, CD.MAX_BOOST);
      p.carry = p.carry.filter(id => CD.item(id) && ok(id)).slice(0, CD.MAX_CARRY);
      return p;
    },
    // ブーストの効き目を装備の特殊能力に重ねる
    racePerks(car, boosts) {
      const eqPerks = this.perksOf(car), extra = {};
      for (const id of boosts) { const it = CD.item(id); if (it && it.perks) Object.assign(extra, it.perks); }
      const out = Object.assign({}, eqPerks);
      for (const k in extra) {
        if (k === "guard") out.guard = (out.guard || 1) * extra.guard;
        else if (k === "regen") out.regen = (out.regen || 0) + extra.regen;
        else if (k === "launch") out.launch = Math.max(out.launch || 0, extra.launch);
        else out[k] = extra[k];
      }
      return out;
    },
    startRace(li, ri) {
      const p = this.prepChoice(), d = this.data;
      // 使う分を在庫から減らす（持ち込みの使わなかった分はレース後に戻す）
      for (const id of p.boosts.concat(p.carry)) d.items[id]--;
      this.save();
      const me = this.active(), boosts = p.boosts.slice(), carry = p.carry.map(id => CD.item(id).item);
      this.current = { league: li, race: ri, boosts, carryIds: p.carry.slice() };
      this.raceSetup = {
        perks: this.racePerks(me.car, boosts), carry,
        startSpecial: boosts.some(id => (CD.item(id).start || {}).special),
      };
      G.session.course = LEAGUES[li].courses[ri];
      G.scene.go("race", { course: LEAGUES[li].courses[ri], ais: this.rivals(li) });
    },
    // レース後：賞金と記録（結果画面から1回だけ呼ぶ）
    reward(rows) {
      const d = this.data, cur = this.current;
      if (!cur) return null;
      const L = LEAGUES[cur.league], me = rows.find(r => r.car.human);
      // ゴールドチケット：賞金倍率
      const pm = cur.boosts.reduce((m, id) => m * ((CD.item(id) || {}).prize || 1), 1);
      const prize = Math.round((PRIZE[me.rank] || 0) * L.mult * pm);
      const koPrize = Math.round(me.kos * KO_PRIZE * L.mult * pm);
      // 持ち込みアイテムの使わなかった分を戻す
      const left = (me.car.carry || []).slice(), back = [];
      for (const id of cur.carryIds) {
        const k = left.indexOf(CD.item(id).item);
        if (k >= 0) { left.splice(k, 1); d.items[id] = (d.items[id] || 0) + 1; back.push(id); }
      }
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
      return { prize, koPrize, rank: me.rank, kos: me.kos, newBest, unlocked, league: L, gold: pm > 1, returned: back.length };
    },
  };
  G.career = career;

  // 性能バー（車選び・ガレージ・ショップ共通）。ref を渡すと、それとの差を色で（増＝明るく光る、減＝赤）
  const STAT_COL = { speed: "#ff4060", accel: "#ff8040", brake: "#4080ff", offroad: "#40c040", attack: "#ff6080", durability: "#40c0c0", handling: "#c0c040" };
  career.statBars = function (ctx, x, y, s, ref, rowH) {
    rowH = rowH || 34;
    STATS.forEach((k, i) => {
      const yy = y + i * rowH, v = s[k], r = ref ? ref[k] : v;
      ui.text(ctx, STAT_JP[k], x, yy + 14, G.UI.dim, 14);
      for (let q = 0; q < STAT_MAX; q++) {
        const cx = x + 96 + q * 19;
        if (q < Math.min(v, r)) ui.cell(ctx, cx, yy, 16, 16, STAT_COL[k], "on");
        else if (q < v) ui.cell(ctx, cx, yy, 16, 16, STAT_COL[k], "up");
        else if (q < r) { ctx.fillStyle = "rgba(255,70,80,0.75)"; ctx.fillRect(cx + 2, yy + 2, 12, 12); }
        else ui.cell(ctx, cx, yy, 16, 16, STAT_COL[k], q < capOf(k) ? "off" : "off");
      }
      ui.text(ctx, String(v), x + 96 + STAT_MAX * 19 + 8, yy + 14, STAT_COL[k], 15);
      if (ref && v !== r) ui.text(ctx, (v > r ? "+" : "") + (v - r), x + 96 + STAT_MAX * 19 + 34, yy + 14, v > r ? "#5cf09a" : "#ff6070", 13);
    });
  };

  // パーツの個性タグ（色つきの小さなバッジ）。描いた幅を返す
  career.tagBadge = function (ctx, x, y, tagId) {
    const t = CD.TAGS[tagId]; if (!t) return 0;
    const w = ui.measure(ctx, t.jp, 12) + 14;
    ctx.save(); ui.roundRect(ctx, x, y - 13, w, 18, 9); ctx.fillStyle = ui.rgba(t.color, 0.22); ctx.fill();
    ctx.strokeStyle = t.color; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    ui.text(ctx, t.jp, x + w / 2, y, t.color, 12, "center");
    return w;
  };

  // ===== キャリアのホーム画面 =====
  const MENU = [
    { id: "race", label: "レースに でる" },
    { id: "garage", label: "ガレージ（マシン・パーツ）" },
    { id: "shop", label: "ショップ" },
    { id: "title", label: "タイトルへ" },
  ];
  const STARTER_NOTE = {
    18: "屋根つきのキャブと大きなウイング。バランスのいい1台",
    19: "細身のボディに大きなウイング。よく曲がる",
    1: "なめらかなボディ。加速とハンドルが得意",
    0: "低いノーズのレーサー。スピードが自慢",
  };
  let phase = "menu", idx = 0, league = 0, raceIdx = 0, t = 0, startIdx = 0, starterIdx = 0, prepRow = 0;

  // ===== レース前の準備（ブースト・持ち込みアイテム） =====
  const prepRows = () => CD.ITEMS.filter(it => career.itemCount(it.id) > 0);
  const prepQty = (it) => { const p = career.data.prep, list = it.kind === "boost" ? p.boosts : p.carry; return list.filter(x => x === it.id).length; };
  function prepAdjust(it, dir) {
    const p = career.data.prep, list = it.kind === "boost" ? p.boosts : p.carry;
    const cap = it.kind === "boost" ? CD.MAX_BOOST : CD.MAX_CARRY, q = prepQty(it);
    if (dir > 0) {
      if (list.length >= cap || q >= career.itemCount(it.id) || (it.kind === "boost" && q >= 1)) return;
      list.push(it.id);
    } else if (q > 0) list.splice(list.lastIndexOf(it.id), 1);
    career.save();
  }

  G.scene.register("career", {
    enter(p) {
      t = 0;
      G.session.mode = "career";
      G.input.players = 1;
      if (p.start) {                               // セーブがあれば つづきから／はじめから、なければマシン選び
        if (career.hasSave()) { phase = "start"; startIdx = 0; } else { phase = "starter"; starterIdx = 0; }
        return;
      }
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
          else { phase = "starter"; starterIdx = 0; }
        }
        return;
      }
      if (phase === "starter") {                   // 最初のマシン：発売順の4台から
        const n = CD.STARTERS.length;
        if (I.menu("left")) starterIdx = (starterIdx + n - 1) % n;
        if (I.menu("right")) starterIdx = (starterIdx + 1) % n;
        if (I.menu("cancel")) G.scene.go("mode");
        if (I.menu("confirm")) { career.newGame(CD.STARTERS[starterIdx], 1); phase = "menu"; idx = 0; league = 0; }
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
          else if (id === "shop") G.scene.go("shop");
          else G.scene.go("title");
        }
        return;
      }
      // レース選び：◀▶ リーグ、▲▼ レース
      if (I.menu("left")) league = Math.max(0, league - 1);
      if (I.menu("right")) league = Math.min(d.league, league + 1);
      if (I.menu("up")) raceIdx = (raceIdx + 2) % 3;
      if (I.menu("down")) raceIdx = (raceIdx + 1) % 3;
      if (phase === "prep") {
        const rows = prepRows(), n = rows.length + 1;      // 最後の行＝しゅっぱつ
        if (I.menu("up")) prepRow = (prepRow + n - 1) % n;
        if (I.menu("down")) prepRow = (prepRow + 1) % n;
        if (prepRow < rows.length) {
          if (I.menu("left")) prepAdjust(rows[prepRow], -1);
          if (I.menu("right")) prepAdjust(rows[prepRow], 1);
        }
        if (I.menu("cancel")) phase = "races";
        if (I.menu("confirm")) career.startRace(league, raceIdx);
        return;
      }
      if (I.menu("cancel")) phase = "menu";
      if (I.menu("confirm")) { career.prepChoice(); phase = "prep"; prepRow = prepRows().length; }
    },
    draw(ctx) {
      ui.backdrop(ctx);
      ui.header(ctx, "1P CAREER");
      if (phase === "start") {
        ["つづきから", "はじめから（セーブを上書き）"].forEach((s, i) => {
          const y = 300 + i * 110, sel = i === startIdx;
          ui.window(ctx, 330, y, G.W - 660, 86, sel ? FC.YELLOW : "#3a3a5a");
          ui.shadowText(ctx, s, G.W / 2, y + 54, sel ? G.UI.gold : FC.WHITE, 26, "center");
        });
        const d = career.data;
        if (d) ui.text(ctx, `セーブ：${G.CARS[d.cars[d.active].car].name}  マシン${d.cars.length}台  所持金 ${d.money} G  ${LEAGUES[d.league].name}リーグ`, G.W / 2, 560, G.UI.dim, 16, "center");
        ui.footer(ctx, "▲▼:えらぶ  Enter:けってい  ESC:もどる");
        return;
      }
      if (phase === "starter") {
        ui.title(ctx, "さいしょの マシンを えらぼう", G.W / 2, 118, G.UI.gold, 26, "center");
        CD.STARTERS.forEach((car, i) => {
          const x = 60 + i * 275, sel = i === starterIdx;
          ui.panel(ctx, x, 140, 255, 300, sel ? { selected: true, accent: G.UI.gold } : { flat: true });
          ui.showcase(ctx, car, 1, x + 127, 300, sel ? 3.4 : 2.8, sel ? {} : { angle: -Math.PI / 2, pedestal: true });
          ui.text(ctx, G.CARS[car].name.replace("BATTLE ", "").replace("BATLE ", ""), x + 127, 420, sel ? G.UI.gold : G.UI.text, 15, "center");
        });
        const car = CD.STARTERS[starterIdx];
        ui.panel(ctx, 160, 460, G.W - 320, 330, {});
        ui.text(ctx, STARTER_NOTE[car] || "", G.W / 2, 495, G.UI.text, 17, "center");
        career.statBars(ctx, 300, 520, career.baseStats(car), null, 34);
        ui.text(ctx, `しょじきん ${START_MONEY} G からスタート。賞金でパーツや新しいマシンを買おう！`, G.W / 2, 820, G.UI.dim, 15, "center");
        ui.footer(ctx, "◀▶:マシン  Enter:けってい  ESC:もどる");
        return;
      }
      const d = career.data, me = career.active();
      // 上：乗っているマシンと所持金
      ui.panel(ctx, 60, 80, G.W - 120, 150, { accent: G.UI.cyan });
      ui.showcase(ctx, me.car, me.color, 150, 162, 1.9, { pedestal: false });
      ui.shadowText(ctx, G.CARS[me.car].name, 240, 130, FC.WHITE, 24);
      const nParts = Object.keys(career.equipOf(me.car)).length;
      ui.text(ctx, `マシン ${d.cars.length}台   パーツ ${d.parts.length}個（このマシンに ${nParts}個 装着）`, 240, 165, G.UI.dim, 15);
      ui.text(ctx, `レース ${d.races}回   これまでの賞金 ${d.earned} G`, 240, 195, G.UI.dim, 15);
      ui.text(ctx, "しょじきん", G.W - 100, 125, G.UI.dim, 14, "right");
      ui.shadowText(ctx, `${d.money} G`, G.W - 100, 180, G.UI.gold, 40, "right");
      if (d.champion) ui.shadowText(ctx, "★ CHAMPION ★", 240, 222, G.UI.gold, 16);

      if (phase === "menu") {
        MENU.forEach((m, i) => {
          const y = 262 + i * 88, sel = i === idx;
          ui.window(ctx, 300, y, G.W - 600, 72, sel ? FC.YELLOW : "#3a3a5a");
          ui.shadowText(ctx, m.label, G.W / 2, y + 46, sel ? G.UI.gold : FC.WHITE, 24, "center");
        });
        const L = LEAGUES[d.league];
        ui.text(ctx, `いまのリーグ：${L.name}`, G.W / 2, 640, L.color, 20, "center");
        ui.text(ctx, "リーグの3レースすべてで 3位以内 に入ると、つぎのリーグへ！ 上のリーグほど強いマシンとパーツが店に並ぶ", G.W / 2, 675, G.UI.dim, 15, "center");
        ui.footer(ctx, "▲▼:えらぶ  Enter:けってい  ESC:タイトル");
        return;
      }

      if (phase === "prep") {
        const L = LEAGUES[league], rows = prepRows(), p = career.data.prep;
        ui.title(ctx, `${L.name}  RACE ${raceIdx + 1}  ${G.COURSES[L.courses[raceIdx]].name}`, G.W / 2, 282, L.color, 24, "center");
        ui.text(ctx, `ブースト ${p.boosts.length}/${CD.MAX_BOOST}（このレースだけ効く）   持ち込み ${p.carry.length}/${CD.MAX_CARRY}（走行中にアイテムボタンで使う・使わなければ戻る）`,
          G.W / 2, 312, G.UI.dim, 14, "center");
        ui.panel(ctx, 160, 330, G.W - 320, 440, {});
        if (!rows.length) ui.text(ctx, "消費アイテムを持っていません（ショップの「アイテム」で買えます）", G.W / 2, 520, G.UI.dim, 16, "center");
        const top = Math.max(0, Math.min(prepRow - 3, rows.length - 6));
        rows.slice(top, top + 6).forEach((it, j) => {
          const i = top + j, y = 352 + j * 62, sel = i === prepRow, q = prepQty(it);
          if (sel) ui.panel(ctx, 175, y - 6, G.W - 350, 56, { selected: true, accent: G.UI.gold });
          ui.text(ctx, it.kind === "boost" ? "ブースト" : "持ち込み", 200, y + 18, it.kind === "boost" ? "#5cf09a" : "#ffb347", 12);
          ui.text(ctx, it.name, 290, y + 18, sel ? G.UI.gold : G.UI.text, 17);
          ui.text(ctx, it.desc, 290, y + 40, G.UI.dim, 12);
          ui.text(ctx, `もっている ${career.itemCount(it.id)}`, 880, y + 18, G.UI.dim, 12, "right");
          ui.text(ctx, (sel ? "◀ " : "") + `つかう ${q}` + (sel ? " ▶" : ""), G.W - 200, y + 24, q ? G.UI.gold : G.UI.dim, 16, "right");
        });
        const selGo = prepRow === rows.length;
        ui.panel(ctx, G.W / 2 - 160, 782, 320, 54, selGo ? { selected: true, accent: G.UI.gold } : { flat: true });
        ui.title(ctx, "しゅっぱつ！", G.W / 2, 818, selGo ? G.UI.gold : "#c8cede", 24, "center", { glow: selGo });
        ui.footer(ctx, "▲▼:えらぶ  ◀▶:つかう数  Enter:しゅっぱつ  ESC:もどる");
        return;
      }

      // リーグとレース
      LEAGUES.forEach((L, i) => {
        const x = 70 + i * 270, open = i <= d.league, sel = i === league;
        ui.window(ctx, x, 255, 250, 56, sel ? L.color : "#2a2a3a");
        ui.shadowText(ctx, open ? L.name : "？？？", x + 125, 291, open ? (sel ? L.color : FC.WHITE) : "#404050", 20, "center");
        if (open && career.leagueCleared(i)) ui.text(ctx, "CLEAR", x + 236, 275, G.UI.gold, 11, "right");
      });
      const L = LEAGUES[league];
      L.courses.forEach((ci, ri) => {
        const y = 340 + ri * 110, sel = ri === raceIdx, best = career.best(league, ri);
        ui.window(ctx, 160, y, G.W - 320, 92, sel ? FC.YELLOW : "#3a3a5a");
        ui.text(ctx, `RACE ${ri + 1}`, 190, y + 32, G.UI.dim, 14);
        ui.shadowText(ctx, G.COURSES[ci].name, 190, y + 68, sel ? G.UI.gold : FC.WHITE, 26);
        ui.text(ctx, `1着 ${Math.round(PRIZE[0] * L.mult)} G`, 640, y + 40, G.UI.gold, 16);
        ui.text(ctx, `KO 1回 +${Math.round(KO_PRIZE * L.mult)} G`, 640, y + 68, "#ff80c0", 14);
        const medal = best == null ? "まだ" : best === 0 ? "1着 ★" : `${best + 1}位`;
        ui.text(ctx, "ベスト", 900, y + 36, G.UI.dim, 13);
        ui.shadowText(ctx, medal, 900, y + 70, best == null ? "#505060" : best === 0 ? G.UI.gold : best <= UNLOCK_RANK ? FC.CYAN : FC.WHITE, 22);
      });
      ui.text(ctx, `CPUの性能 +${L.cpuUp}（全項目）`, G.W / 2, 690, L.color, 16, "center");
      ui.footer(ctx, "◀▶:リーグ  ▲▼:レース  Enter:しゅつじょう  ESC:もどる");
    },
  });
})(window.GAME);
