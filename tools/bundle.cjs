// HTML を1つのファイルにまとめる：node tools/bundle.cjs new.html 出力先.html（配って試してもらう用）
// 読み込んでいる script を埋め込み、"assets/…png" と書かれた画像もデータに置き換える
const fs = require("fs"), path = require("path"), [src, out] = process.argv.slice(2), dir = path.dirname(path.resolve(src));
const img = (s) => s.replace(/"(assets\/[^"]+\.png)"/g, (m, f) => fs.existsSync(path.join(dir, f)) ? `"data:image/png;base64,${fs.readFileSync(path.join(dir, f)).toString("base64")}"` : m);
fs.writeFileSync(out, fs.readFileSync(src, "utf8").replace(/<script src="([^"]+)"><\/script>/g, (_, f) => "<script>\n" + img(fs.readFileSync(path.join(dir, f), "utf8")).replace(/<\/script/g, "<\\/script") + "\n</script>"));
