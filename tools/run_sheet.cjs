// tools/run_sheet.cjs - よみこみ中の画面で走る車の絵（assets/title/run.webp）を、バトルの立体の車から書き出す
//   横＝タイヤの回転4コマ、縦＝車。1コマ 240×170。 node tools/run_sheet.cjs （playwright が要る）
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const CARS = [[18, 0], [17, 1], [8, 2], [11, 3], [22, 4], [24, 5]];      // 車の番号と色
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage(); await p.goto("file://" + path.join(root, "battle.html")); await p.waitForTimeout(2500);
  const u = await p.evaluate((L) => { const c = document.createElement("canvas"); c.width = 960; c.height = 170 * L.length; const x = c.getContext("2d"); L.forEach(([car, col], r) => { for (let i = 0; i < 4; i++) { x.save(); x.beginPath(); x.rect(i * 240, r * 170, 240, 170); x.clip(); if (!GAME.show3d.car(x, car, col, i * 240 + 120, r * 170 + 82, 5.4, 0, (i - 1.5) * Math.PI / 8 / 0.05)) throw new Error("立体の車を描けない"); x.restore(); } }); return c.toDataURL("image/webp", 0.9); }, CARS);
  fs.writeFileSync(path.join(root, "assets/title/run.webp"), Buffer.from(u.split(",")[1], "base64")); await b.close();
})();
