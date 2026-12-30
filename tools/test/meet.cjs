// 部屋コード（net/meet.js）の試験。模擬の中継を相手に、受け渡し・重複・切断・満員・まちがったコードを見る。node tools/test/meet.cjs
globalThis.window = globalThis; globalThis.GAME = {}; const G = globalThis.GAME, SRV = {}; let bad = 0; const ok = (c, m) => { console.log(c ? "OK " : "NG ", m); if (!c) bad++; }, wait = (n) => new Promise(r => setTimeout(r, n));
// 模擬の中継：電文を、わざと細かく切ったり、まとめたりして返す
const log = []; class WS {
  constructor(url, p) { this.url = url; this.readyState = 0; const S = SRV[url] = SRV[url] || { all: new Set() }; setTimeout(() => { if (S.dead || p !== "mqtt") { this.readyState = 3; if (this.onclose) this.onclose(); return; } S.all.add(this); this.readyState = 1; this.onopen(); }, 5); this.buf = G.mqttRead((h, d) => this.in(S, h, d)); }
  out(u) { const cut = 1 + Math.floor(u.length / 3); for (const q of [u.slice(0, cut), u.slice(cut)]) setTimeout(() => { if (this.readyState === 1) this.onmessage({ data: q.buffer.slice(q.byteOffset, q.byteOffset + q.length) }); }, 3); }
  in(S, h, d) { const k = h >> 4; if (k === 1) this.out(Uint8Array.from([0x20, 2, 0, 0])); if (k === 8) { const n = d[2] << 8 | d[3]; this.t = Buffer.from(d.slice(4, 4 + n)).toString(); this.out(Uint8Array.from([0x90, 3, d[0], d[1], 0])); } if (k === 3) { const n = d[0] << 8 | d[1], t = Buffer.from(d.slice(2, 2 + n)).toString(), body = d.slice(2 + n); log.push([t, Buffer.from(body)]); for (const w of S.all) if (w.t === t) w.out(G.mqttPack.pub(t, body)); } }
  send(u) { if (this.readyState === 1) this.buf(new Uint8Array(u)); } close() { if (this.readyState === 3) return; this.readyState = 3; SRV[this.url].all.delete(this); setTimeout(() => this.onclose && this.onclose(), 1); }
}
globalThis.WebSocket = WS; require(__dirname + "/../../game/net/meet.js"); G.netRelay = ["a", "b", "c"];
const host = (code, x) => { const s = { inv: 0, acc: [], st: [] }; s.m = G.netMeet(code, true, Object.assign({ invite: async () => "GK4offer" + ++s.inv, accept: async (c) => { s.acc.push(c); return true; }, state: (t) => s.st.push(t) }, x)); return s; }, guest = (code) => { const s = { join: [], st: [] }; s.m = G.netMeet(code, false, { join: async (c) => { s.join.push(c); return "GK4answer-" + c; }, state: (t) => s.st.push(t) }); return s; };
(async () => {
  const R = G.roomCode, c = R.make(); ok(R.read(R.show(c)) === c && R.read(" ａｂｃｄ－２３４５ ") === "ABCD2345" && !R.read("ABCD-2340") && !R.read("ABC"), "コード：全角・小文字・空白・ハイフンを読み、まちがいは断る"); ok(new Set(Array.from({ length: 3000 }, R.make)).size === 3000, "コード：3000回作って、同じ物が出ない");
  const h = host(c), g = guest(c); await wait(1800); ok(h.inv === 1 && h.acc.length === 1 && g.join.length === 1 && h.acc[0] === "GK4answer-GK4offer1", "3つの中継から同じ知らせが届いても、招待・返事は1回だけ"); const all = Buffer.concat(log.map(l => Buffer.concat([Buffer.from(l[0]), l[1]]))).toString("latin1"); ok(!all.includes("GK4offer") && !all.includes("GK4answer") && !all.includes(c), "中継を通る物に、コードも接続の情報も、そのままでは出ない");
  const g2 = guest(c); await wait(1500); ok(g2.st.includes("busy") && !g2.join.length, "つなぎ中の部屋へ来た人は、待たされる"); g2.m.close(); g.m.close();
  h.m.again(); const g3 = guest(c); await wait(1500); ok(h.inv === 2 && h.acc.length === 2, "つながらなかったあと、同じコードでやり直せる"); g3.m.close();
  // 鍵のちがう電文・こわれた電文・送り返し
  const n = h.acc.length, t = log.find(l => /\/b$/.test(l[0]))[0]; for (const w of SRV.a.all) if (w.t === t) { w.out(G.mqttPack.pub(t, Uint8Array.from({ length: 60 }, () => 7))); const old = log.find(l => l[0] === t); w.out(G.mqttPack.pub(t, new Uint8Array(old[1]))); const o = log.find(l => /\/a$/.test(l[0])); w.out(G.mqttPack.pub(t, new Uint8Array(o[1]))); } await wait(200); ok(h.acc.length === n && h.inv === 2, "にせの電文・使い回し・送り返しは、無視する"); h.m.close();
  SRV.a.dead = SRV.b.dead = true; const c2 = R.make(), h2 = host(c2), g4 = guest(c2); await wait(1800); ok(h2.acc.length === 1, "中継が2つ止まっていても、つながる"); h2.m.close(); g4.m.close();
  const c3 = R.make(), h3 = host(c3), g5 = guest(R.make()); await wait(1000); for (const w of [...SRV.c.all]) w.close(); await wait(1500); const g6 = guest(c3); await wait(2500); ok(h3.acc.length === 1, "待っているあいだに中継が切れても、つなぎ直して待つ"); ok(!g5.join.length, "ちがうコードの人は、入れない"); g6.m.close(); h3.m.close();
  SRV.c.dead = true; const g7 = guest(R.make()); await wait(12800); ok(g7.st.includes("norelay"), "全部の中継が止まっていたら、知らせる"); ok(g5.st.includes("nobody"), "部屋がなければ、知らせる"); g7.m.close(); g5.m.close(); console.log(bad ? "NG " + bad : "すべてOK"); process.exit(bad ? 1 : 0);
})();
