// tools/test/pad.cjs - ゲームパッドの反応：軽い倒しでも曲がるか、短く押したボタンを取りこぼさないか
const fs = require("fs"), vm = require("vm"), path = require("path"), root = path.join(__dirname, "../..");
let bad = 0; const ok = (v, t, x) => { if (!v) bad++; console.log((v ? "OK  " : "NG  ") + t + (x == null ? "" : "　" + x)); }, wait = (ms) => new Promise(r => setTimeout(r, ms));
const newPad = (index = 0) => ({ index, id: "test", mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
function make(files, pads) {
  const w = { addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, navigator: { getGamepads: () => pads }, setInterval: (f, t) => { const q = setInterval(f, t); q.unref(); return q; }, setTimeout, clearInterval, performance, Date, Math, console }; w.window = w; w.GAME = {}; vm.createContext(w);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), w); return w.GAME;
}
const press = (p, i, v) => { p.buttons[i] = { pressed: v > 0.1, value: v }; };
// 重い画面（1コマ50ミリ秒）で、30ミリ秒だけのボタンを n 回押す
async function taps(p, i, n, frame) { let on = true, got = 0, k = 0; const f = (async () => { while (on) { if (frame()) got++; k++; await wait(50); } })(); for (let q = 0; q < n; q++) { await wait(75 + (q * 37) % 50); press(p, i, 1); await wait(30); press(p, i, 0); } await wait(120); on = false; await f; return got; }
(async () => {
  const p = newPad(), rc = make(["game/core/keymap.js", "game/core/input.js"], [p]).input3, steer = (v) => { p.axes[0] = v; const r = rc.read(1 / 60, 0).steer; p.axes[0] = 0; return r; }; rc.watch();
  const q = [0.05, 0.3, 0.5, 0.7, 0.85, 1].map(steer); console.log("    倒し 5・30・50・70・85・100% → ハンドル " + q.map(v => Math.round(v * 100) + "%").join("・"));
  ok(q[0] === 0, "さわっていないときの小さなずれでは曲がらない"); ok(q[2] >= 0.48, "半分倒せば、半分曲がる"); ok(q[3] >= 0.7, "ななめ前に倒しても（横は7割）、しっかり曲がる"); ok(q[4] >= 0.99, "端まで届かないスティックでも、全開まで切れる"); ok(q.every((v, i) => !i || v >= q[i - 1]) && steer(-0.5) === -q[2], "倒すほど大きく、左右で同じ");
  press(p, 7, 0.7); ok(rc.read(1 / 60, 0).thr >= 0.99, "引き金は7割で全開"); press(p, 7, 0.02); ok(rc.read(1 / 60, 0).thr === 0, "引き金の遊びでは動かない"); press(p, 7, 0);
  const p2 = newPad(), r2 = make(["game/core/keymap.js", "game/core/input.js"], [p2]).input3, p3 = newPad(), bt = make(["src/core/input.js"], [p3]).input;
  const p4 = newPad(), r4 = make(["game/core/keymap.js", "game/core/input.js"], [p4]).input3, p5 = newPad(), b5 = make(["src/core/input.js"], [p5]).input;
  const g = await Promise.all([taps(p2, 1, 24, () => { r2.watch(); r2.read(0.05, 0); const v = r2.once.tackle; r2.once.tackle = false; return v; }), taps(p3, 5, 24, () => { bt.update(); const v = bt.battle().dash; bt.update(); bt.battle(); return v; }), taps(p4, 0, 24, () => { r4.watch(); return r4.padPressed(0); }), taps(p5, 0, 24, () => { b5.update(); return b5.menu("confirm"); })]);
  ["RCのタックル", "バトルのダッシュ", "RCのメニューの決定", "バトルのメニューの決定"].forEach((t, i) => ok(g[i] === 24, t + "：重い画面で短く押しても取りこぼさない", g[i] + "/24"));
  // 押しっぱなしは1回だけ。画面が替わる前から押していたボタンは、押したことにならない
  press(p4, 0, 1); let n = 0; for (let i = 0; i < 6; i++) { r4.watch(); if (r4.padPressed(0)) n++; } ok(n === 1, "押しっぱなしは、1回と数える"); press(p4, 0, 0); r4.watch(); press(p4, 0, 1); r4.watch(); r4.watch(); ok(!r4.padPressed(0), "前の画面から押していたボタンで、次の画面が決まらない"); press(p4, 0, 0);
  press(p5, 5, 1); n = 0; for (let i = 0; i < 6; i++) { b5.update(); if (b5.battle().dash) n++; } ok(n === 1, "ダッシュも、押しっぱなしは1回"); press(p5, 5, 0);
  // 動かないパッドが先につながっていても、使っているほうを読む
  const a = newPad(0), b = newPad(1), r6 = make(["game/core/keymap.js", "game/core/input.js"], [a, b]).input3; b.axes[0] = 1; r6.watch(); ok(r6.read(1 / 60, 0).steer > 0.9, "2つつながっているときは、使っているほうが効く");
  console.log(bad ? bad + "件NG" : "すべてOK"); process.exit(bad ? 1 : 0);
})();
