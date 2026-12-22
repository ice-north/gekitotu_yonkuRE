// new.html を1つのファイルにまとめる：node tools/bundle.cjs new.html 出力先.html（配って試してもらう用）
const fs = require("fs"), path = require("path"), [src, out] = process.argv.slice(2), dir = path.dirname(path.resolve(src));
fs.writeFileSync(out, fs.readFileSync(src, "utf8").replace(/<script src="([^"]+)"><\/script>/g, (_, f) => "<script>\n" + fs.readFileSync(path.join(dir, f), "utf8").replace(/<\/script/g, "<\\/script") + "\n</script>"));
