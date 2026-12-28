// 町の曲を、ゲーム専用のデータに変換して game/data/townSong.js に書く（元の mp3 は、リポジトリに入れない）
//   node tools/pack_song.cjs 曲.mp3 "曲名" "作曲者" "配布元" [音質 kbps]
//   配布元の決まりで、音声ファイルとしてそのまま開けない形にする（決まりは docs/music_terms.md）。要 ffmpeg
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process"), [src, title, by, from, kbps] = process.argv.slice(2); if (!from) { console.log("使い方：node tools/pack_song.cjs 曲.mp3 曲名 作曲者 配布元 [kbps]"); process.exit(1); }
const run = (...a) => { const r = spawnSync("ffmpeg", ["-hide_banner", ...a], { encoding: "utf8" }); if (r.error || r.status) { console.log("ffmpeg で変換できません", r.error ? r.error.message : r.stderr.slice(-400)); process.exit(1); } return r.stderr; };
const m = /mean_volume: (-?[\d.]+)/.exec(run("-i", src, "-vn", "-af", "volumedetect", "-f", "null", "-")), g = Math.round(Math.max(0.08, Math.min(1, 0.32 * Math.pow(10, (-16.5 - m[1]) / 20))) * 1000) / 1000;      // 大きさをそろえる倍率は tools/bundle.cjs と同じ
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "song-")), tmp = path.join(dir, "a.mp3"); run("-y", "-i", src, "-vn", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", (kbps || 112) + "k", tmp); const b = fs.readFileSync(tmp); fs.rmSync(dir, { recursive: true });
let s = 1 + Math.floor(Math.random() * 2147483645); const key = s; for (let i = 0; i < b.length; i++) { s = s * 16807 % 2147483647; b[i] ^= s >> 8 & 255; }
fs.writeFileSync(path.join(__dirname, "../game/data/townSong.js"), `// game/data/townSong.js - 町の曲のデータ（tools/pack_song.cjs が作る）。曲だけを取り出して使うこと・配ることは禁止（docs/music_terms.md）\nGAME.SONG_DATA = ${JSON.stringify({ title, by, from, g, k: key, d: b.toString("base64") })};\n`); console.log(`書きました：${Math.round(b.length / 1024)}KB、音量 ${g}`);
