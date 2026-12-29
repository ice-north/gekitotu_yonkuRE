// オンライン対戦の「版」の番号を作る。走りの計算とデータのファイルが1文字でもちがうと、番号が変わる
//   node tools/stamp.cjs … 番号を作り直して game/net/version.js に書く（計算かデータを変えたら、必ず行う。忘れると tools/test/net.cjs がNGになる）
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), OUT = path.join(R, "game/net/version.js");
const list = () => ["src/data/cars.js", "game/core/replay.js", "game/net/sync.js", ...["carInfo", "courses", "straights", "careerData", "drivers", "natData", "portData"].map(f => `game/data/${f}.js`), ...fs.readdirSync(path.join(R, "game/sim")).filter(f => /\.js$/.test(f) && !/^(check|job)\.js$/.test(f)).sort().map(f => "game/sim/" + f)];
const make = () => { let h = 11; for (const f of list()) { const s = fs.readFileSync(path.join(R, f), "utf8").replace(/\r/g, ""); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ s.length, 16777619); } return (h >>> 0).toString(36); };
const now = () => { try { return /SIM_ID = "(\w+)"/.exec(fs.readFileSync(OUT, "utf8"))[1]; } catch (e) { return ""; } };
module.exports = { make, now, list };
if (require.main === module) { const v = make(); fs.writeFileSync(OUT, `// game/net/version.js - 走りの計算とデータの番号（tools/stamp.cjs が書く。手では直さない）\n(typeof window !== "undefined" ? window.GAME : globalThis.GAME).SIM_ID = "${v}";\n`); console.log("版", v); }
