// src/net/net.js - オンライン通信（ホスト方式）
// ホストがゲームを計算し、参加者は操作を送って画面の状態を受け取る。
// 通信路は2種類：
//   peer  … PeerJS（WebRTC）でブラウザ同士を直接つなぐ。本番のオンライン対戦
//   local … BroadcastChannel。同じPC・同じブラウザのタブ同士（テスト用。URLに ?net=local）
// 部屋コード（4文字）で相手を見つける。
(function (G) {
  const PREFIX = "gekitotu4wd-room-";
  const PEERJS_URL = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // 見まちがえやすい I O 0 1 は使わない
  const TIMEOUT = 6000;                                   // この時間なにも届かなければ切断扱い

  const params = new URLSearchParams(location.search);
  const kind = params.get("net") === "local" ? "local" : "peer";

  const net = {
    kind,
    role: null,          // "host" | "guest" | null
    code: null,
    myId: null,
    status: "",          // 画面に出す状態（せつぞく中… など）
    error: "",
    handlers: {},        // message / join / leave / ready / fail
    peers: {},           // ホスト側：参加者ID → { send, last }
    hostLink: null,      // 参加者側：ホストへの送信 { send, last }
    impl: null,
    on(ev, fn) { this.handlers[ev] = fn; },
    emit(ev, ...a) { if (this.handlers[ev]) this.handlers[ev](...a); },
    newCode() { let s = ""; for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; return s; },
    validChar(ch) { return CODE_CHARS.includes(ch); },
    get connected() { return this.role === "host" ? true : !!this.hostLink; },

    // 部屋を作る（ホスト）
    host() {
      this.reset();
      this.role = "host";
      this.code = this.newCode();
      this.status = "へやを つくっています…";
      (kind === "local" ? localHost : peerHost)(this);
    },
    // 部屋に入る（参加者）
    join(code) {
      this.reset();
      this.role = "guest";
      this.code = code.toUpperCase();
      this.status = "せつぞく中…";
      (kind === "local" ? localJoin : peerJoin)(this);
    },
    // 送信：ホストは to を指定（省略で全員）、参加者は常にホストへ
    send(msg, to) {
      if (this.role === "host") {
        if (to) { const p = this.peers[to]; if (p) p.send(msg); }
        else for (const id in this.peers) this.peers[id].send(msg);
      } else if (this.hostLink) this.hostLink.send(msg);
    },
    // 受信（実装から呼ばれる）
    receive(from, msg) {
      const now = performance.now();
      if (this.role === "host") {
        const p = this.peers[from];
        if (p) p.last = now;
      } else if (this.hostLink) this.hostLink.last = now;
      if (msg && msg.t === "ping") return;
      this.emit("message", msg, from);
    },
    // 毎フレーム：生存確認（ping）と切断検出
    tick(frame) {
      if (!this.role) return;
      const now = performance.now();
      if (frame % 60 === 0) this.send({ t: "ping" });
      if (this.role === "host") {
        for (const id in this.peers) if (now - this.peers[id].last > TIMEOUT) this.drop(id);
      } else if (this.hostLink && now - this.hostLink.last > TIMEOUT) {
        this.hostLink = null;
        this.fail("ホストとの せつぞくが きれました");
      }
    },
    addPeer(id, send) {
      this.peers[id] = { send, last: performance.now() };
      this.emit("join", id);
    },
    drop(id) {
      if (!this.peers[id]) return;
      delete this.peers[id];
      this.emit("leave", id);
    },
    fail(text) {
      this.error = text; this.status = "";
      this.emit("fail", text);
    },
    reset() {
      if (this.impl && this.impl.close) { try { this.impl.close(); } catch (e) { /* もう閉じている */ } }
      this.impl = null; this.role = null; this.code = null; this.peers = {}; this.hostLink = null;
      this.status = ""; this.error = "";
    },
    close() { this.reset(); },
    // 参加用URL（そのまま友だちに送れる）
    shareUrl() {
      const u = new URL(location.href);
      u.search = "";
      if (kind === "local") u.searchParams.set("net", "local");
      u.searchParams.set("room", this.code);
      return u.toString();
    },
  };

  // ===== PeerJS（WebRTC） =====
  let peerLib = null;
  function loadPeer(cb, onErr) {
    if (window.Peer) return cb(window.Peer);
    if (peerLib) { peerLib.push([cb, onErr]); return; }
    peerLib = [[cb, onErr]];
    const s = document.createElement("script");
    s.src = PEERJS_URL;
    s.onload = () => { const l = peerLib; peerLib = null; l.forEach(([f]) => f(window.Peer)); };
    s.onerror = () => { const l = peerLib; peerLib = null; l.forEach(([, e]) => e()); };
    document.head.appendChild(s);
  }
  function wire(conn, onOpen) {
    conn.on("open", onOpen);
  }

  function peerHost(n) {
    loadPeer((Peer) => {
      if (n.role !== "host") return;
      const peer = new Peer(PREFIX + n.code, { debug: 0 });
      n.impl = { close: () => peer.destroy() };
      peer.on("open", () => { n.status = ""; n.myId = "host"; n.emit("ready"); });
      peer.on("error", (e) => {
        if (e.type === "unavailable-id") { peer.destroy(); n.code = n.newCode(); peerHost(n); return; }  // コードがかぶった → 作り直し
        if (e.type === "peer-unavailable") return;
        n.fail("つうしんエラー：" + e.type);
      });
      peer.on("connection", (conn) => {
        wire(conn, () => {
          n.addPeer(conn.peer, (m) => { if (conn.open) conn.send(m); });
          conn.on("data", (d) => n.receive(conn.peer, d));
          conn.on("close", () => n.drop(conn.peer));
        });
      });
    }, () => n.fail("つうしんライブラリを よみこめませんでした（インターネット接続を確認）"));
  }

  function peerJoin(n) {
    loadPeer((Peer) => {
      if (n.role !== "guest") return;
      const peer = new Peer({ debug: 0 });
      n.impl = { close: () => peer.destroy() };
      peer.on("open", (id) => {
        n.myId = id;
        const conn = peer.connect(PREFIX + n.code, { reliable: true, serialization: "json" });
        conn.on("open", () => {
          n.hostLink = { send: (m) => { if (conn.open) conn.send(m); }, last: performance.now() };
          n.status = "";
          n.emit("ready");
        });
        conn.on("data", (d) => n.receive("host", d));
        conn.on("close", () => { if (n.hostLink) { n.hostLink = null; n.fail("ホストとの せつぞくが きれました"); } });
      });
      peer.on("error", (e) => n.fail(e.type === "peer-unavailable" ? "へやが みつかりません（コードを確認）" : "つうしんエラー：" + e.type));
    }, () => n.fail("つうしんライブラリを よみこめませんでした（インターネット接続を確認）"));
  }

  // ===== BroadcastChannel（同じPCのタブ同士。テスト用） =====
  function localHost(n) {
    const ch = new BroadcastChannel(PREFIX + n.code);
    n.impl = { close: () => ch.close() };
    n.myId = "host";
    ch.onmessage = (ev) => {
      const { from, to, data } = ev.data;
      if (to !== "host") return;
      if (data && data.t === "_connect") {
        n.addPeer(from, (m) => ch.postMessage({ from: "host", to: from, data: m }));
        ch.postMessage({ from: "host", to: from, data: { t: "_welcome" } });
        return;
      }
      if (data && data.t === "_bye") { n.drop(from); return; }
      if (n.peers[from]) n.receive(from, data);
    };
    setTimeout(() => { if (n.role === "host") { n.status = ""; n.emit("ready"); } }, 50);
  }
  function localJoin(n) {
    const ch = new BroadcastChannel(PREFIX + n.code);
    const id = "g" + Math.random().toString(36).slice(2, 8);
    n.myId = id;
    n.impl = { close: () => { ch.postMessage({ from: id, to: "host", data: { t: "_bye" } }); ch.close(); } };
    ch.onmessage = (ev) => {
      const { to, data } = ev.data;
      if (to !== id) return;
      if (data && data.t === "_welcome") {
        n.hostLink = { send: (m) => ch.postMessage({ from: id, to: "host", data: m }), last: performance.now() };
        n.status = "";
        n.emit("ready");
        return;
      }
      n.receive("host", data);
    };
    ch.postMessage({ from: id, to: "host", data: { t: "_connect" } });
    setTimeout(() => { if (n.role === "guest" && !n.hostLink) n.fail("へやが みつかりません（コードを確認）"); }, 3000);
  }

  window.addEventListener("beforeunload", () => net.close());
  G.net = net;
})(window.GAME);
