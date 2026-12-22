// 配って試してもらう用に、1つのHTMLにまとめる：node tools/bundle.cjs 出力先.html        … 入口＋バトル＋レースの全部入り
//                                              node tools/bundle.cjs battle.html 出力先.html … 1本だけ
// 読み込んでいる script を埋め込み、assets/ の画像もデータに置き換える
const fs = require("fs"), path = require("path"), a = process.argv.slice(2), dir = path.join(__dirname, ".."), MIME = { png: "image/png", webp: "image/webp", jpg: "image/jpeg" };
const img = (s) => s.replace(/"(assets\/[^"]+\.(png|webp|jpg))"/g, (m, f, x) => fs.existsSync(path.join(dir, f)) ? `"data:${MIME[x]};base64,${fs.readFileSync(path.join(dir, f)).toString("base64")}"` : m);
const one = (src, head) => { const s = img(fs.readFileSync(path.resolve(dir, src), "utf8")).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => "<script>\n" + img(fs.readFileSync(path.join(dir, f), "utf8")).replace(/<\/script/g, "<\\/script") + "\n</script>"); return head ? s.replace("<script>", () => "<script>" + head + "</script>\n<script>") : s; };
if (a.length === 2) fs.writeFileSync(a[1], one(a[0]));
else { const q = (s) => JSON.stringify(s).replace(/<\//g, "<\\/").replace(/<!--/g, "<\\u0021--").replace(/<script/g, "<\\u0073cript").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029"); fs.writeFileSync(a[0], one("index.html", `window.GK_BUNDLE={battle:${q(one("battle.html"))},race:${q(one("race.html"))}};`)); }
