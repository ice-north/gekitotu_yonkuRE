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
  function pads() {
    const list = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    return list.filter(Boolean);
  }
  function padHeld(pad, action) {
    if (!pad) return false;
    const cfg = padConfig[action];
    if (cfg) {
      if (cfg.type === "button") { const b = pad.buttons[cfg.index]; if (b && b.pressed) return true; }
      else if (cfg.type === "axis") {
        const v = pad.axes[cfg.index] || 0;
        if ((cfg.dir < 0 && v < -0.5) || (cfg.dir > 0 && v > 0.5)) return true;
      }
    }
    if (DPAD[action] != null) { const b = pad.buttons[DPAD[action]]; if (b && b.pressed) return true; }
    return false;
  }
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
      prevKeys = curKeys;
      curKeys = Object.assign({}, keys);
      prev = cur;
      cur = {};
      for (let p = 0; p < 2; p++) for (const a of ACTIONS) cur[p + a] = computeHeld(p, a);
      const ps = pads();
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
      const ps = pads(), any = (a) => ps.some(p => padHeld(p, a)), h = (k, a) => !!keys[k] || any(a), dash = !!keys.KeyC || any("dash") || any("item"), was = this.dashWas; this.dashWas = dash;
      return { x: (h("ArrowRight", "right") ? 1 : 0) - (h("ArrowLeft", "left") ? 1 : 0), y: (h("ArrowDown", "down") ? 1 : 0) - (h("ArrowUp", "up") ? 1 : 0), gas: h("KeyZ", "accel"), brake: h("KeyX", "brake"), dash: dash && !was };
    },
    held(player, action) { return !!cur[player + action]; },
    pressed(player, action) { return !!cur[player + action] && !prev[player + action]; },
    menu(action) { return !!cur["m" + action] && !prev["m" + action]; },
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
