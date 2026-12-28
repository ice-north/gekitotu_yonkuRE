// game/net/link.js - 遠くの相手と、ブラウザどうしを直接つなぐ（WebRTC）。自分たちのサーバーは使わない
//   親が「招待コード」を作って相手へ送り、相手が作った「返事のコード」を親に入れると、つながる
//   コードの中身は、つなぐための住所（IPアドレス）と合言葉。だから、遊ぶ相手にだけ渡す
//   自分の住所を調べるために、公開の STUN サーバーへ短い問い合わせを1度だけ送る（名前や操作は送らない）
(function (G) {
  const STUN = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }], HEAD = "GK4", ICE = /^[A-Za-z0-9+/]{4,64}$/;
  // ===== 接続の情報を、短い文字にする =====
  const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)), sum = (u, n) => { let h = 17; for (let i = 0; i < n; i++) h = h * 31 + u[i] & 65535; return h; };
  const ip6 = (s) => { const [a, b] = s.toLowerCase().split("::"), l = a ? a.split(":") : [], r = b ? b.split(":") : []; return (b === undefined ? l : [...l, ...Array(8 - l.length - r.length).fill("0"), ...r]).flatMap(h => { const v = parseInt(h, 16); return [v >> 8, v & 255]; }); };
  const V4 = /^(\d{1,3}\.){3}\d{1,3}$/, V6 = /^[0-9a-f:]+$/i, MD = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.local$/i;
  function encode(sdp, type) {
    const g = (r) => { const m = r.exec(sdp); return m ? m[1].trim() : ""; }, uf = g(/a=ice-ufrag:(.+)/), pw = g(/a=ice-pwd:(.+)/), fp = g(/a=fingerprint:sha-256 (.+)/i).split(":").map(h => parseInt(h, 16)), T = (s) => [s.length, ...[...s].map(c => c.charCodeAt(0))], out = [type, ...T(uf), ...T(pw), ...fp], seen = new Set(), C = [];
    if (fp.length !== 32 || !ICE.test(uf) || !ICE.test(pw)) throw Error("sdp");
    for (const l of sdp.split(/\r?\n/)) {
      const m = /^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/i.exec(l); if (!m) continue; const [, ip, port, t] = m, k = ip + port + t; if (seen.has(k)) continue; seen.add(k); const s = t === "srflx" ? 8 : 0, p = [+port >> 8, +port & 255], q = MD.exec(ip);
      if (q) C.push([1 | s, ...p, ...q[1].replace(/-/g, "").match(/../g).map(h => parseInt(h, 16))]); else if (V4.test(ip)) C.push([0 | s, ...p, ...ip.split(".").map(Number)]); else if (V6.test(ip)) C.push([2 | s, ...p, ...ip6(ip)]);
    }
    const l = C.sort((a, b) => (b[0] & 8) - (a[0] & 8)).slice(0, 10); out.push(l.length, ...l.flat()); const h = sum(out, out.length); out.push(h >> 8, h & 255); return HEAD + b64(Uint8Array.from(out));
  }
  // コードを読む。写しまちがいや、ほかの文字が入っていたら null
  function decode(s, type) {
    try {
      const m = new RegExp(HEAD + "[A-Za-z0-9_-]{60,1200}").exec(String(s).slice(0, 5000).replace(/\s+/g, "")); if (!m) return null; const u = un64(m[0].slice(HEAD.length)), n = u.length - 2; if (sum(u, n) !== (u[n] << 8 | u[n + 1])) return null; let p = 0; const T = () => { const l = u[p++], r = String.fromCharCode(...u.subarray(p, p + l)); p += l; return r; };
      if (u[p++] !== type) return { wrong: true }; const uf = T(), pw = T(), fp = [...u.subarray(p, p + 32)].map(h => h.toString(16).padStart(2, "0").toUpperCase()).join(":"); p += 32; if (!ICE.test(uf) || !ICE.test(pw)) return null; const c = []; let k = u[p++];
      for (let i = 0; i < k; i++) { const a = u[p++], port = u[p] << 8 | u[p + 1]; p += 2; const v = a & 7, len = [4, 16, 16][v]; if (!len || p + len > n) return null; const q = [...u.subarray(p, p + len)], h = q.map(x => x.toString(16).padStart(2, "0")).join(""); p += len; const ip = v === 0 ? q.join(".") : v === 1 ? h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5") + ".local" : h.match(/.{4}/g).join(":"); c.push(`a=candidate:${i + 1} 1 udp ${(a & 8 ? 1677729535 : 2113937151) - i} ${ip} ${port} typ ${a & 8 ? "srflx raddr 0.0.0.0 rport 0" : "host"}`); }
      return { sdp: ["v=0", "o=- 1 2 IN IP4 127.0.0.1", "s=-", "t=0 0", "a=group:BUNDLE 0", "m=application 9 UDP/DTLS/SCTP webrtc-datachannel", "c=IN IP4 0.0.0.0", ...c, "a=ice-ufrag:" + uf, "a=ice-pwd:" + pw, "a=fingerprint:sha-256 " + fp, "a=setup:" + (type ? "active" : "actpass"), "a=mid:0", "a=sctp-port:5000", "a=max-message-size:262144", ""].join("\r\n") };
    } catch (e) { return null; }
  }
  // ===== 接続 =====
  //   on: { open(), down(理由), msg(内容), data(バイト列) }
  G.netLink = function (on) {
    let pc = null, A = null, B = null, up = false, gone = false; const ok = () => A && B && A.readyState === "open" && B.readyState === "open";
    const down = (why) => { if (gone) return; gone = true; for (const c of [A, B]) if (c) c.onclose = c.onmessage = null; if (pc) { pc.onconnectionstatechange = null; pc.close(); } on.down(why); };
    function wire(c) { if (c.label === "m") A = c; else if (c.label === "g") B = c; else return; c.binaryType = "arraybuffer"; c.onopen = () => { if (!up && ok()) { up = true; on.open(); } }; c.onclose = () => down("closed"); c.onmessage = (e) => { if (gone) return; if (c === B) return on.data(e.data); if (typeof e.data !== "string" || e.data.length > 250000) return; let m = null; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === "object") on.msg(m); }; if (c.readyState === "open") c.onopen(); }
    function make() { pc = new RTCPeerConnection({ iceServers: G.netStun || STUN }); pc.onconnectionstatechange = () => { if (pc.connectionState === "failed") down(up ? "lost" : "failed"); }; pc.ondatachannel = (e) => wire(e.channel); return pc; }
    // 住所がそろうまで待つ（最長4秒。集まった分だけで作る）
    const gather = () => new Promise(r => { if (pc.iceGatheringState === "complete") return r(); const t = setTimeout(r, 4000); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); r(); } }); });
    return {
      get up() { return up && !gone; },
      async invite() { make(); wire(pc.createDataChannel("m")); wire(pc.createDataChannel("g", { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); await gather(); return encode(pc.localDescription.sdp, 0); },
      async join(code) { const q = decode(code, 0); if (!q || q.wrong) return q; make(); await pc.setRemoteDescription({ type: "offer", sdp: q.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gather(); return { code: encode(pc.localDescription.sdp, 1) }; },
      async accept(code) { const q = decode(code, 1); if (!q || q.wrong) return q; await pc.setRemoteDescription({ type: "answer", sdp: q.sdp }); return { ok: true }; },
      msg(o) { if (A && A.readyState === "open") try { A.send(JSON.stringify(o)); } catch (e) { /* 切れる直前 */ } }, data(b) { if (B && B.readyState === "open" && B.bufferedAmount < 65536) try { B.send(b); } catch (e) { /* 切れる直前 */ } },
      close() { if (!gone) { gone = true; if (pc) { pc.onconnectionstatechange = null; pc.close(); } } },
    };
  };
  G.netCode = { encode, decode };
})(window.GAME = window.GAME || {});
