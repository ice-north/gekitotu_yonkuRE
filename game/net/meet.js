// game/net/meet.js - 短い「部屋コード」で相手を見つけ、つなぐためのコード（GK4…）を自動で受け渡す
//   公開の MQTT 中継を、暗号化した伝言板として使う。つながったら、すぐに中継から離れる（レースの通信は通らない）
//   中継に見えるのは、つないだPCのIPアドレスと、部屋の番号（コードからは作れるが、逆にはたどれない）、暗号文だけ
//   部屋の番号と鍵は、どちらも重い計算（PBKDF2）で部屋コードから作る。軽いハッシュで番号を作ると、総当たりでコードを当てられてしまう
//   招待（GK4…）は、相手が来てから作る。先に作って長く待つと、家の回線の入り口が閉じて、つながらなくなるため
(function (G) {
  const RELAY = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/mqtt"], ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", LEN = 8, E = new TextEncoder(), D = new TextDecoder();
  const hex = (u) => [...u].map(b => b.toString(16).padStart(2, "0")).join(""), rand = (n) => crypto.getRandomValues(new Uint8Array(n));
  G.roomCode = {
    make: () => [...rand(LEN)].map(b => ABC[b & 31]).join(""), show: (c) => c.slice(0, 4) + "-" + c.slice(4),
    // 打たれた文字をそろえる：全角・小文字・空白・ハイフンはそのままでよい。読めなければ null
    read(s) { const t = String(s || "").slice(0, 60).normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, ""); return t.length === LEN && [...t].every(c => ABC.includes(c)) ? t : null; },
  };
  async function keys(code) {
    const k = await crypto.subtle.importKey("raw", E.encode(code), "PBKDF2", false, ["deriveBits"]), b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: E.encode("gekitotu-gk4-room"), iterations: 600000 }, k, 384));
    return { topic: "gk4/" + hex(b.subarray(0, 16)), key: await crypto.subtle.importKey("raw", b.subarray(16), "AES-GCM", false, ["encrypt", "decrypt"]) };
  }
  // ===== MQTT 3.1.1 の、いる分だけ =====
  const num = (n) => { const o = []; do { const b = n % 128; n = n >> 7; o.push(n ? b | 128 : b); } while (n); return o; }, str = (s) => { const u = typeof s === "string" ? E.encode(s) : s; return [u.length >> 8, u.length & 255, ...u]; }, pack = (head, body) => Uint8Array.from([head, ...num(body.length), ...body]);
  G.mqttPack = { connect: (id) => pack(0x10, [...str("MQTT"), 4, 2, 0, 180, ...str(id)]), sub: (t) => pack(0x82, [0, 1, ...str(t), 0]), pub: (t, u) => pack(0x30, [...str(t), ...u]), ping: Uint8Array.from([0xc0, 0]), bye: Uint8Array.from([0xe0, 0]) };
  // 届いたバイト列を、1つずつの電文に分ける。途中で切れて届いても、まとめて届いてもよい
  G.mqttRead = (on) => { let buf = new Uint8Array(0); return (u) => { const j = new Uint8Array(buf.length + u.length); j.set(buf); j.set(u, buf.length); buf = j; for (;;) { let n = 0, m = 1, p = 1, b; do { if (p >= buf.length) return true; b = buf[p++]; n += (b & 127) * m; m *= 128; } while (b & 128 && p < 5); if (n > 20000) return false; if (buf.length < p + n) return true; const h = buf[0], d = buf.slice(p, p + n); buf = buf.slice(p + n); on(h, d); } }; };
  // 1つの中継とのつながり。切れたら、間をあけてつなぎ直す
  function relay(url, topic, on) {
    let ws = null, live = false, end = false, tm = 0, wait = 2000;
    const open = () => {
      try { ws = new WebSocket(url, "mqtt"); } catch (e) { return; } const w = ws; w.binaryType = "arraybuffer";
      const read = G.mqttRead((h, d) => { const k = h >> 4; if (k === 2) { if (d[1]) return w.close(); w.send(G.mqttPack.sub(topic)); } else if (k === 9) { if (d[2] === 128) return w.close(); live = true; wait = 2000; on.up(); } else if (k === 3) { const n = d[0] << 8 | d[1]; if (!(h & 6)) on.msg(d.subarray(2 + n)); } });
      w.onopen = () => w.send(G.mqttPack.connect("gk" + hex(rand(8)))); w.onmessage = (e) => { if (!end && e.data instanceof ArrayBuffer && !read(new Uint8Array(e.data))) w.close(); };
      w.onclose = () => { live = false; if (end || w !== ws) return; on.down(); tm = setTimeout(open, wait); wait = Math.min(30000, wait * 2); };
    }; open(); const beat = setInterval(() => { if (live) ws.send(G.mqttPack.ping); }, 50000);
    return { get live() { return live; }, send(t, u) { if (live && ws.readyState === 1) ws.send(G.mqttPack.pub(t, u)); }, close() { end = true; clearTimeout(tm); clearInterval(beat); if (ws) { const w = ws; if (w.readyState === 1) try { w.send(G.mqttPack.bye); } catch (e) { /* 切れる直前 */ } w.close(); } } };
  }
  // ===== 待ち合わせ =====
  //   host：相手の「来ました」（hello）→ 招待を作って送る（offer）→ 返事（answer）を受け取る
  //   on: { invite() 招待コードを作る, join(招待) 返事を作る, accept(返事), state(様子) }
  //   様子：relay＝中継につながった norelay＝どの中継にもつながらない nobody＝部屋が見つからない busy＝ほかの人とつなぎ中 link＝つなぎ始めた
  G.netMeet = function (code, host, on) {
    let end = false, K = null, L = [], up = false, me = hex(rand(6)), gid = "", offer = "", answer = "", done = false, from = 0, t0 = 0, making = false, tick = 0, first = 0; const seen = new Set(), now = () => Date.now(), st = (s) => { if (!end) on.state(s); };
    async function post(o) {      // 同じ暗号文を、全部の中継へ送る。受ける側は、初めの1つだけを読む
      if (end) return; const iv = rand(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: E.encode(host ? "a" : "b") }, K.key, E.encode(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); if (!end) for (const r of L) r.send(K.topic + (host ? "/a" : "/b"), u);
    }
    async function got(u) {
      if (end || u.length < 29 || u.length > 6000) return; const id = hex(u.subarray(0, 12)); if (seen.has(id)) return; if (seen.size > 2000) seen.clear(); let o = null;
      try { o = JSON.parse(D.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12), additionalData: E.encode(host ? "b" : "a") }, K.key, u.subarray(12)))); } catch (e) { return; }
      if (end || seen.has(id) || !o || typeof o.g !== "string" || o.g.length > 20) return; seen.add(id); if (host) await atHost(o); else await atGuest(o);
    }
    async function atHost(o) {
      if (o.k === "hello") {
        if (o.g === gid) { if (offer && !done) post({ k: "offer", g: gid, c: offer }); return; }
        if (gid && now() - from < 25000) return post({ k: "busy", g: o.g }); if (making) return;      // 前の相手が、つながらないまま時間がたったら、入れかえる
        gid = o.g; from = now(); offer = ""; done = false; making = true; st("link"); let c = ""; try { c = await on.invite(); } catch (e) { c = ""; } making = false; if (end || gid !== o.g) return; if (!c) { gid = ""; return; } offer = c; from = now(); post({ k: "offer", g: gid, c });
      } else if (o.k === "answer" && o.g === gid && offer && !done && typeof o.c === "string") { done = true; if (!await on.accept(o.c)) done = false; }
    }
    async function atGuest(o) {
      if (o.g !== me) return; if (o.k === "busy") { if (!answer) st("busy"); return; } if (o.k !== "offer" || typeof o.c !== "string") return;
      if (answer) return post({ k: "answer", g: me, c: answer }); if (making) return; making = true; st("link"); let c = ""; try { c = await on.join(o.c); } catch (e) { c = ""; } making = false; if (c && !end) { answer = c; post({ k: "answer", g: me, c }); }
    }
    const begin = async () => {
      K = await keys(code); if (end) return; t0 = now(); L = (G.netRelay || RELAY).map(u => relay(u, K.topic + (host ? "/b" : "/a"), { up() { if (!up) { up = true; first = now(); st("relay"); } if (!host && !answer) post({ k: "hello", g: me }); }, down() { if (up && !L.some(r => r.live)) up = false; }, msg: got }));
      let told = 0; tick = setInterval(() => { if (!up) { if (now() - t0 > 9000 && told !== 1) { told = 1; st("norelay"); } return; } if (told === 1) told = 0; if (host) return; if (!answer) { post({ k: "hello", g: me }); if (!making && now() - first > 12000 && told !== 2) { told = 2; st("nobody"); } } }, 2500);
    };
    return { ready: begin(), again() { gid = offer = answer = ""; done = making = false; me = hex(rand(6)); first = now(); }, close() { end = true; clearInterval(tick); for (const r of L) r.close(); L = []; } };
  };
  G.canMeet = () => !!(globalThis.crypto && crypto.subtle && globalThis.WebSocket);
})(window.GAME = window.GAME || {});
