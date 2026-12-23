// 配って試してもらう用に、1つのHTMLにまとめる：node tools/bundle.cjs 出力先.html        … 入口＋バトル＋レースの全部入り
//                                              node tools/bundle.cjs battle.html 出力先.html … 1本だけ
//   --se フォルダ／--bgm フォルダ を付けると、その中の音を効果音・曲として入れる（曲の音量は、ffmpeg があればそろえる）。手元の音が入るので、自分だけで使う（コミットも配布もしない）
// 読み込んでいる script を埋め込み、assets/ の画像もデータに置き換える
const fs = require("fs"), path = require("path"), a = process.argv.slice(2), si = a.indexOf("--se"), sd = si < 0 ? null : a.splice(si, 2)[1], bi = a.indexOf("--bgm"), bd = bi < 0 ? null : a.splice(bi, 2)[1], dir = path.join(__dirname, ".."), MIME = { png: "image/png", webp: "image/webp", jpg: "image/jpeg" };
const img = (s) => s.replace(/"(assets\/[^"]+\.(png|webp|jpg))"/g, (m, f, x) => fs.existsSync(path.join(dir, f)) ? `"data:${MIME[x]};base64,${fs.readFileSync(path.join(dir, f)).toString("base64")}"` : m);
const one = (src, head) => { const s = img(fs.readFileSync(path.resolve(dir, src), "utf8")).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => "<script>\n" + img(fs.readFileSync(path.join(dir, f), "utf8")).replace(/<\/script/g, "<\\/script") + "\n</script>"); return head ? s.replace("<script>", () => "<script>" + head + "</script>\n<script>") : s; };
const SE = sd ? `window.GK_SE={${fs.readdirSync(sd).filter(f => f.endsWith(".mp3")).map(f => JSON.stringify(f.slice(0, -4)) + ':"' + fs.readFileSync(path.join(sd, f)).toString("base64") + '"').join(",")}};` : "";
// 曲ごとの平均の大きさを測って、同じくらいに聞こえる倍率を決める
const gain = (f) => { const o = require("child_process").spawnSync("ffmpeg", ["-hide_banner", "-i", f, "-vn", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }), m = /mean_volume: (-?[\d.]+)/.exec(o.stderr || ""); return m ? Math.round(Math.max(0.08, Math.min(1, 0.32 * Math.pow(10, (-16.5 - m[1]) / 20))) * 1000) / 1000 : 0; };
const BG = bd ? `window.GK_BGM={${fs.readdirSync(bd).filter(f => /\.(mp3|m4a|ogg|wav)$/i.test(f)).map(f => `${JSON.stringify(f)}:{g:${gain(path.join(bd, f))},d:"${fs.readFileSync(path.join(bd, f)).toString("base64")}"}`).join(",")}};` : "";
if (a.length === 2) fs.writeFileSync(a[1], one(a[0], SE + BG));
else { const q = (s) => JSON.stringify(s).replace(/<\//g, "<\\/").replace(/<!--/g, "<\\u0021--").replace(/<script/g, "<\\u0073cript").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029"); fs.writeFileSync(a[0], one("index.html", `${SE}${BG}window.GK_BUNDLE={battle:${q(one("battle.html"))},race:${q(one("race.html"))}};`)); }
