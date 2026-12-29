// src/core/input.js - キーボード＋ゲームパッド入力
// アクション: up / down / left / right / accel / brake / item / special / dash / start
// held(player, action)   : 押している間 true
// pressed(player, action): 押した瞬間だけ true（毎フレーム update() で更新）
// menu(action)           : 誰かが押した瞬間（メニュー操作用。confirm / cancel / color も可）
(function (G) {
  const ACTIONS = ["up", "down", "left", "right", "accel", "brake", "item", "special", "dash", "start"];

  // キーボード割り当て（e.code）
  const KEYMAP = [
    { up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowLeft"], right: ["ArrowRight"],
      accel: ["ArrowUp"], brake: ["ArrowDown"], item: ["KeyZ"], special: ["KeyX"], dash: ["KeyC"], start: ["Enter"] },
    { up: ["KeyW"], down: ["KeyS"], left: ["KeyA"], right: ["KeyD"],
      accel: ["KeyW"], brake: ["KeyS"], item: ["KeyQ"], special: ["KeyE"], dash: ["KeyF"], start: ["Tab"] },
  ];
  const MENU_KEYS = {
    up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"], left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"],
    confirm: ["Enter", "Space"], cancel: ["Escape", "Backspace"], color: ["KeyC"],
  };

  // ゲームパッド割り当て（全パッド共通。設定画面で変更→localStorageに保存）
  const DEFAULT_PAD = {
    up: { type: "axis", index: 1, dir: -1 }, down: { type: "axis", index: 1, dir: 1 },
    left: { type: "axis", index: 0, dir: -1 }, right: { type: "axis", index: 0, dir: 1 },
    accel: { type: "button", index: 0 }, brake: { type: "button", index: 1 },
    item: { type: "button", index: 2 }, special: { type: "button", index: 3 },
    dash: { type: "button", index: 5 },                // RB/R1：体当たりダッシュ
    start: { type: "button", index: 9 },
  };
  const DPAD = { up: 12, down: 13, left: 14, right: 15 }; // 標準配置の十字キーは常に有効

  let padConfig = loadPadConfig();
  const keys = {};
  let cur = {}, prev = {};
  let curKeys = {}, prevKeys = {};   // 任意キーの押した瞬間（フリーランの調整キーなど）

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code.startsWith("Arrow") || e.code === "Space" || e.code === "Tab") e.preventDefault();
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  window.addEventListener("blur", () => { for (const k in keys) keys[k] = false; });

  function loadPadConfig() {
    try {
      const s = JSON.parse(localStorage.getItem("gekitotu.pad") || "null");
      if (s) return Object.assign({}, DEFAULT_PAD, s);
    } catch (e) { /* 保存領域が使えない環境は既定値で動く */ }
    return Object.assign({}, DEFAULT_PAD);
  }
  function savePadConfig() {
    try { localStorage.setItem("gekitotu.pad", JSON.stringify(padConfig)); } catch (e) { /* 無視 */ }
  }

  // 接続中のパッド（接続順）。1P=1台目、2P=2台目
  // 1コマの中では同じ値を使い回す（update() のたびに読み直す）
  let snap = null; const pads = () => snap || fresh();
  function fresh() {
    let list = []; try { list = Array.from(navigator.getGamepads()); } catch (e) { /* パッドが使えない環境 */ }
    return list.filter(Boolean);
  }
  // ボタンは画面の描画と別に、こまかく見張る。1コマより短く押しても取りこぼさない
  const was = {}; let edge = {}, tap = {};
  function poll(l) { for (const p of l) { const w = was[p.index] || (was[p.index] = []); p.buttons.forEach((b, i) => { const v = !!(b && b.pressed); if (v && !w[i]) (edge[p.index] || (edge[p.index] = {}))[i] = true; w[i] = v; }); } }
  let timer = 0; const guard = () => { if (!timer && snap.length) timer = setInterval(() => { if (snap.length) poll(fresh()); }, 4); };   // パッドがつながってから動かす
  const down = (pad, i) => !!(pad.buttons[i] && pad.buttons[i].pressed || tap[pad.index] && tap[pad.index][i]);
  function padHeld(pad, action) {
    if (!pad) return false;
    const cfg = padConfig[action];
    if (cfg) {
      if (cfg.type === "button") { if (down(pad, cfg.index)) return true; }
      else if (cfg.type === "axis") {
        const v = pad.axes[cfg.index] || 0;
        if ((cfg.dir < 0 && v < -0.5) || (cfg.dir > 0 && v > 0.5)) return true;
      }
    }
    if (DPAD[action] != null) { const h = hat(pad); if (h && ((action === "left" && h[0] < 0) || (action === "right" && h[0] > 0) || (action === "up" && h[1] < 0) || (action === "down" && h[1] > 0))) return true; }
    if (DPAD[action] != null) { if (down(pad, DPAD[action])) return true; }
    return false;
  }
  // 十字キーを軸9番の値で送るパッド：-1（上）から時計回りに8方向。はなすと1より大きい値になる
  const hatSeen = {}; function hat(pad) { if (!pad || pad.mapping === "standard" || pad.axes.length < 10) return null; const v = pad.axes[9]; if (v > 1.05) { hatSeen[pad.index] = true; return null; } if (!hatSeen[pad.index]) return null; const i = Math.round((v + 1) * 3.5) % 8; return [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][i]; }
  // 向き：スティックは角度で8等分する
  function padDir(pad) { const h = hat(pad); if (h) return h; const d = [(pad.buttons[15] && pad.buttons[15].pressed ? 1 : 0) - (pad.buttons[14] && pad.buttons[14].pressed ? 1 : 0), (pad.buttons[13] && pad.buttons[13].pressed ? 1 : 0) - (pad.buttons[12] && pad.buttons[12].pressed ? 1 : 0)]; if (d[0] || d[1]) return d; const L = padConfig.left, U = padConfig.up; if (L && U && L.type === "axis" && U.type === "axis") { const x = (pad.axes[L.index] || 0) * -L.dir, y = (pad.axes[U.index] || 0) * -U.dir; if (Math.hypot(x, y) > 0.42) { const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4; return [Math.round(Math.cos(a)), Math.round(Math.sin(a))]; } return [0, 0]; } return [(padHeld(pad, "right") ? 1 : 0) - (padHeld(pad, "left") ? 1 : 0), (padHeld(pad, "down") ? 1 : 0) - (padHeld(pad, "up") ? 1 : 0)]; }
  // 最後に使った機器（"key" か "pad"）、抜けた知らせ、振動
  let device = "key", padsNow = 0, lost = false, rumbleOn = true, rumbleAt = 0; try { rumbleOn = localStorage.getItem("gekitotu.rumble") !== "0"; } catch (e) { /* 既定はON */ }
  window.addEventListener("keydown", () => { device = "key"; });
  const PADN = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "SELECT", "START", "L3", "R3", "↑", "↓", "←", "→"];
  function keyHeld(list) { return list.some(k => keys[k]); }

  // 1P は2P用キーを使わない（2P対戦以外では2台目のパッドも1P扱い）
  function computeHeld(player, action) {
    const ps = pads();
    const k = keyHeld(KEYMAP[player][action]);
    if (G.input.players === 1 && player === 0) return k || ps.some(p => padHeld(p, action));
    return k || padHeld(ps[player], action);
  }

  G.input = {
    players: 1,      // 2P対戦中は2
    ACTIONS,
    update() {
      snap = fresh(); guard(); poll(snap); tap = edge; edge = {};
      prevKeys = curKeys;
      curKeys = Object.assign({}, keys);
      prev = cur;
      cur = {};
      for (let p = 0; p < 2; p++) for (const a of ACTIONS) cur[p + a] = computeHeld(p, a);
      const ps = pads(); if (ps.length < padsNow && device === "pad") lost = true; padsNow = ps.length;
      for (const q of ps) if (q.buttons.some(b => b && b.pressed) || q.axes.slice(0, 4).some(v => Math.abs(v) > 0.6)) device = "pad";
      for (const a in MENU_KEYS) {
        let v = keyHeld(MENU_KEYS[a]);
        for (const pad of ps) {
          if (a === "confirm") v = v || padHeld(pad, "accel") || padHeld(pad, "start");
          else if (a === "cancel") v = v || padHeld(pad, "brake");
          else if (a === "color") v = v || padHeld(pad, "item");
          else v = v || padHeld(pad, a);
        }
        cur["m" + a] = v;
      }
    },
    // バトル用：十字キーは向きだけ。Z／A＝アクセル、X／B＝ブレーキ、C／RB・X＝ダッシュ（押した瞬間）
    battle() {
      const ps = pads(), any = (a) => ps.some(p => padHeld(p, a)), dash = !!keys.KeyC || any("dash") || any("item"), was = this.dashWas; this.dashWas = dash;
      let x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0); if (!x && !y) for (const p of ps) { const d = padDir(p); if (d[0] || d[1]) { [x, y] = d; break; } }
      return { x, y, gas: !!keys.KeyZ || any("accel"), brake: !!keys.KeyX || any("brake"), dash: dash && !was };
    },
    get device() { return device; }, setTouch() { device = "touch"; },
    // 走っている途中でパッドが抜けたら、1回だけ true
    takeLost() { const v = lost; lost = false; return v; },
    // 画面の案内に出すボタン名。パッドを使っていれば、割り当てたボタンの名前
    label(k) { if (device === "touch") return { gas: "A", stop: "B", dash: "C", ok: "A", back: "B", color: "C", pause: "A" }[k]; if (device !== "pad") return { gas: "Z", stop: "X", dash: "C", ok: "Enter", back: "ESC", color: "C", pause: "Enter" }[k]; const b = padConfig[{ gas: "accel", stop: "brake", dash: "dash", ok: "accel", back: "brake", color: "item", pause: "start" }[k]]; return !b ? "-" : b.type === "axis" ? "軸" + b.index : PADN[b.index] || "ボタン" + b.index; },
    padName: (i) => PADN[i] || "ボタン" + i,
    get rumbleOn() { return rumbleOn; }, setRumble(v) { rumbleOn = !!v; try { localStorage.setItem("gekitotu.rumble", v ? "1" : "0"); } catch (e) { /* 無視 */ } if (v) this.rumble(1, 200); },
    rumble(k, ms) { if (!rumbleOn || device !== "pad") return; const t = Date.now(); if (t < rumbleAt && k < 0.9) return; rumbleAt = t + ms * 0.6; for (const p of pads()) { const v = p.vibrationActuator; if (v && v.playEffect) try { const r = v.playEffect("dual-rumble", { duration: ms, strongMagnitude: Math.min(1, k), weakMagnitude: Math.min(1, k * 0.7) }); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 振動のないパッド */ } } },
    held(player, action) { return !!cur[player + action]; },
    pressed(player, action) { return !!cur[player + action] && !prev[player + action]; },
    menu(action) { const on = !!cur["m" + action] && !prev["m" + action]; if (on && G.sound && G.scene) { const s = G.scene.current(); if (!(s && s.name === "battle" && G.currentBattle && (G.currentBattle.state === "play" ? !G.battlePaused() : G.currentBattle.overT < 90))) G.sound.se(action === "confirm" ? "ok" : "cursor"); } return on; },
    // 任意のキー（e.code）を押した瞬間
    keyPressed(code) { return !!curKeys[code] && !prevKeys[code]; },
    // ポーズ：Enter／Esc／パッドのSTART（アクセルのAボタンでは切り替わらない）
    pausePressed() {
      return this.pressed(0, "start") || this.pressed(1, "start") || this.keyPressed("Escape");
    },
    // 設定画面用
    padConfig() { return padConfig; },
    setPad(action, binding) { padConfig[action] = binding; savePadConfig(); },
    resetPad() { padConfig = Object.assign({}, DEFAULT_PAD); savePadConfig(); },
    padCount() { return pads().length; },
    anyPadInput() {
      for (const pad of pads()) {
        for (let i = 0; i < pad.buttons.length; i++) if (pad.buttons[i].pressed) return { type: "button", index: i };
        for (let i = 0; i < pad.axes.length; i++) {
          if (pad.axes[i] < -0.7) return { type: "axis", index: i, dir: -1 };
          if (pad.axes[i] > 0.7) return { type: "axis", index: i, dir: 1 };
        }
      }
      return null;
    },
    // テストやデモ用：キーを直接押す
    _setKey(code, down) { keys[code] = down; },
  };
})(window.GAME);
