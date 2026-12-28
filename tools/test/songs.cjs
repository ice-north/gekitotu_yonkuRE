// 曲の試験：どの譜面も、1小節が8文字で、最後まで読めるか。node tools/test/songs.cjs
globalThis.window = globalThis; globalThis.GAME = {}; const G = globalThis.GAME; (0, eval)(require("fs").readFileSync(__dirname + "/../../src/core/songs.js", "utf8"));
let bad = 0; for (const n of G.SONGS) { try { const q = G.score(n); if (!q.lead.length || !q.bars) throw new Error("音がない"); } catch (e) { bad++; console.log("NG ", n, e.message); } } console.log(bad ? "NG " + bad : `すべてOK（${G.SONGS.length}曲）`); process.exit(bad ? 1 : 0);
