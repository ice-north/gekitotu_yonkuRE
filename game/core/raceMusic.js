// game/core/raceMusic.js - 自分で用意した曲を、レース中にランダムで流す
//   設定の「レース中の曲」で、曲のフォルダ（BGM_RC など）を1度選ぶと、このブラウザの中（IndexedDB）に覚える。曲は外へ送らず、リポジトリにも入れない
//   自分用の1ファイル版（tools/bundle.cjs --bgm-rc）では、window.GK_RC に入っている { "曲.mp3": { d: base64, g: 音量 } }
(function (G) {
  const S = G.sound, OK = /\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i, MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", flac: "audio/flac" };
  const type = (n) => MIME[n.split(".").pop().toLowerCase()], titleOf = (n) => n.replace(/\.[^.]+$/, "");
  let list = [], town = "", bag = [], last = "", busy = "", msg = "", urls = [];
  // ----- ブラウザの中の置き場所 -----
  const db = () => new Promise((ok, ng) => { const q = indexedDB.open("gekitotu.raceMusic", 1); q.onupgradeneeded = () => q.result.createObjectStore("songs", { keyPath: "n" }); q.onsuccess = () => ok(q.result); q.onerror = () => ng(q.error); });
  async function tx(mode, f) { const d = await db(); try { return await new Promise((ok, ng) => { const t = d.transaction("songs", mode), q = f(t.objectStore("songs")); t.oncomplete = () => ok(q && q.result); t.onabort = t.onerror = () => ng(t.error); }); } finally { d.close(); } }
  // ----- 使う曲を入れかえる：a＝[{ n: ファイル名, b: Blob, g: 音量をそろえる倍率 }] -----
  function use(a) {
    for (const q of list) S.put(q.id, null); if (town) S.put("town", null); town = "";      // 町の曲（sound.js の TOWN_BGM）が入っていたら、レースには出さず、町で流す const gone = urls; setTimeout(() => gone.forEach(u => URL.revokeObjectURL(u)), 4000); urls = []; bag = []; last = "";
    list = a.map(q => { const u = URL.createObjectURL(q.b), T = titleOf(q.n) === G.TOWN_BGM, id = T ? "town" : "rc:" + q.n; urls.push(u); S.put(id, { src: u, g: q.g }); if (T) town = id; return { id, n: titleOf(q.n) }; }).filter(q => q.id !== "town"); paint();
  }
  // ゲームに入っているレースの曲（game/data/songs/）。読みこみ終わったものから、走りだす前に1曲ずつほどいておく。自分の曲を選んでいる人には、そちらだけを流す
  const pool = []; function open1() { const q = (G.RACE_SONGS || []).find(q => q.d); if (!q) return false; const h = S.unpack(q), id = "in:" + q.title; q.d = null; S.put(id, h); pool.push({ id, n: q.title }); return true; }
  const openAll = () => { if (open1()) setTimeout(openAll, 250); };
  // つぎの曲：全部がひと回りするまで同じ曲は出さない。ひと回りしたときも、同じ曲を続けない
  function next() {
    if (!list.length && !pool.length) open1(); const from = list.length ? list : pool; if (!from.length) return ""; if (!bag.length) { bag = from.map(q => q.id); for (let i = bag.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag.length > 1 && bag[bag.length - 1] === last) bag.unshift(bag.pop()); }
    return last = bag.pop();
  }
  // 曲ごとの大きさのちがいをそろえる（tools/bundle.cjs と同じ決まり）。読めないファイルは null
  async function gain(b) {
    try {
      const A = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = await new A(1, 1, 22050).decodeAudioData(await b.arrayBuffer()); let s = 0, n = 0; for (let c = 0; c < d.numberOfChannels; c++) { const x = d.getChannelData(c); for (let i = 0; i < x.length; i += 7) { s += x[i] * x[i]; n++; } }
      if (!n) return null; return Math.max(0.08, Math.min(1, 0.32 * Math.pow(10, (-16.5 - 10 * Math.log10(s / n + 1e-9)) / 20)));
    } catch (e) { return null; }
  }
  async function take(files) {
    if (busy) return; const fs = [...files].filter(f => OK.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, "ja")), got = new Map(); msg = ""; if (!fs.length) { msg = "曲のファイルが見つかりません（mp3・m4a・ogg・wav・flac）"; return paint(); }
    let ng = 0, i = 0; for (const f of fs) { busy = `読みこみ中 ${++i}/${fs.length}`; paint(); const b = new Blob([await f.arrayBuffer().catch(() => new ArrayBuffer(0))], { type: type(f.name) }), g = await gain(b); if (g == null) { ng++; continue; } let n = f.name; for (let k = 2; got.has(n); k++) n = `${titleOf(f.name)} (${k})${f.name.slice(titleOf(f.name).length)}`; got.set(n, { n, b, g }); }
    busy = ""; const a = [...got.values()]; if (!a.length) { msg = "どの曲も、このブラウザでは鳴らせませんでした"; return paint(); } if (ng) msg = `${ng}曲は、鳴らせないので外しました`;
    use(a); try { await tx("readwrite", s => { s.clear(); a.forEach(q => s.put(q)); }); } catch (e) { msg = "覚えておけませんでした。このページを閉じるまでは鳴ります"; } paint();
  }
  async function clear() { msg = ""; use([]); try { await tx("readwrite", s => s.clear()); } catch (e) { /* はじめから無い */ } }
  // ----- 設定の欄 -----
  const el = document.getElementById("o_rm"), inp = document.createElement("input"); inp.type = "file"; inp.multiple = true; inp.hidden = true; if ("webkitdirectory" in inp && !matchMedia("(pointer:coarse)").matches) inp.webkitdirectory = true; else inp.accept = "audio/*"; document.body.appendChild(inp);
  inp.addEventListener("change", () => { take(inp.files).then(() => { inp.value = ""; }); });
  const pick = document.createElement("button"), off = document.createElement("button"), tx1 = document.createElement("small"); pick.id = "rm_pick"; off.id = "rm_off"; off.textContent = "はずす"; tx1.id = "rm_tx"; el.append(pick, off, tx1);
  pick.addEventListener("click", () => { if (!busy) inp.click(); }); off.addEventListener("click", () => { clear(); pick.focus(); });
  function paint() { pick.textContent = busy || (list.length || town ? "選びなおす" : inp.webkitdirectory ? "曲のフォルダを選ぶ" : "曲を選ぶ"); off.hidden = !list.length && !town || !!busy; tx1.textContent = [list.length ? `${list.length}曲からランダム` : busy ? "" : (G.RACE_SONGS || []).length ? `いまは、ゲームの${G.RACE_SONGS.length}曲からランダム` : "いまは、会場ごとの曲", town ? "町の曲も入っています" : "", msg].filter(Boolean).join("。"); }
  // 曲名と作者（設定のいちばん下）
  function credit() { const e = document.getElementById("s_song"), one = (q) => `「${q.title}」${q.by ? " " + q.by : ""}`, r = G.RACE_SONGS || [], t = G.SONG_DATA, c = G.SCENE_SONGS || {}, NM = { hub: "ガレージの曲", result: "リザルトの曲" }; if (!e || !t && !r.length) return; e.hidden = false; e.textContent = ["メニューの曲：「KAMIKAZE ATTACK」", t && "町の曲：" + one(t), ...Object.keys(c).filter(k => k !== "mode").map(k => `${NM[k] || "場面の曲"}：${one(c[k])}`), r.length && "レースの曲：" + r.map(one).join("、"), "配布元：" + [...new Set([t, ...Object.values(c), ...r].filter(Boolean).map(q => q.from))].join("・"), "曲だけを取り出して使うこと・配ることは禁止です。"].filter(Boolean).join("　"); }
  const loaded = () => { credit(); paint(); openAll(); }; credit(); if (document.readyState === "complete") loaded(); else addEventListener("load", loaded);
  // ----- はじまり -----
  const ready = (async () => {
    paint(); let a = []; try { a = await tx("readonly", s => s.getAll()) || []; } catch (e) { /* 使えないブラウザ */ }
    if (!a.length && window.GK_RC) a = Object.entries(window.GK_RC).map(([n, q]) => { const s = atob(q.d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return { n, b: new Blob([u], { type: type(n) }), g: q.g || 0.32 }; });
    if (a.length && !list.length && !town && !busy) use(a);
  })();
  G.raceMusic = { next, take, clear, ready, get pool() { return pool.map(q => q.n); }, get list() { return list.map(q => q.n); } };
})(window.GAME = window.GAME || {});
