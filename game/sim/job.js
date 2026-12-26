// game/sim/job.js - 町の仕事：お届け・落とし物ひろい・道そうじの、配置と判定（画面には触らない）
(function (G) {
  // 物を置いてよい道のり。ジャンプ・デコボコ・島の近くと、ジャンプの着地する所はさける
  function clear(tr) {
    const out = [], bad = (s) => { for (const f of tr.shapes) for (const d of [3, 0, -5, -10, -15]) if (tr.into(f, (s + d + tr.len) % tr.len) >= 0) return true; for (const f of tr.isles) for (const d of [7, 0, -7]) if (tr.into(f, (s + d + tr.len) % tr.len) >= 0) return true; return false; };
    for (let s = 24; s < tr.len - 12; s += 1) if (!bad(s)) out.push(s); return out;
  }
  // お届け：これより強い着地・激突で、荷物が1つ落ちる。やわらかく吸い込むサスペンションほど、強い着地にたえる
  const WALL = 7, land = (S) => 8.8 + 2.4 * Math.max(0, S.soak) - 1.4 * S.hop - 1.2 * S.belly;
  G.makeJob = function (kind, tr, seed) {
    const J = G.TOWN_JOB[kind], ok = clear(tr); let sd = (seed || 1) * 7919 % 2147483647 || 1; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, put = (s, k, R) => { const lat = k * Math.max(1, tr.lerpAt(tr.half, s) - 1.3), p = tr.at(s, lat); return { s, lat, x: p.x, y: p.y, z: p.z, R, on: true }; };
    let hard = 0; const w = { kind, items: [], n: J.n, got: kind === "carry" ? J.n : 0, wait: 0, ev: [], quick: tr.len / (kind === "carry" ? 15.5 : kind === "pick" ? 14.5 : 14.5) };
    // 落とし物：1つずつの所と、右と左に続く2つ組の所（速いままでは両方取れない）をまぜて、1周にばらす
    if (kind === "pick") { const pairs = 4, m = J.n - pairs, two = new Set(); while (two.size < pairs) two.add(Math.floor(r() * m)); let sg = r() < 0.5 ? 1 : -1; for (let i = 0; i < m; i++) { const at = Math.min(ok.length - 1, Math.floor((i + 0.2 + r() * 0.4) / m * ok.length)), s = ok[at]; w.items.push(put(s, sg * (0.45 + r() * 0.45), 1.25)); if (two.has(i)) { const next = ok.find(v => v >= s + 12) || ok[at - 12]; w.items.push(put(next, -sg * (0.75 + r() * 0.2), 1.25)); } else if (r() < 0.8) sg = -sg; } }
    // 道そうじ：山が、道を大きくうねりながら続く。ところどころ、反対側にも少しある
    if (kind === "sweep") { const m = Math.round(J.n * 0.84), ph = r() * 6.28; for (let i = 0; i < m; i++) { const s = ok[Math.floor((i + 0.5) / m * ok.length)]; w.items.push(put(s, Math.sin(s * 0.052 + ph) * 0.8, 1.35)); } while (w.items.length < J.n) { const s = ok[Math.floor(r() * ok.length)], k = -Math.sign(Math.sin(s * 0.052 + ph)) * (0.4 + r() * 0.5); w.items.push(put(s, k, 1.35)); } }
    // 毎コマ。c＝自分の車、ev＝その間のレースのできごと、dt＝秒。起きたことは w.ev に入る（["get", 物] / ["drop", 残り]）
    w.step = function (dt, c, ev) {
      w.ev.length = 0; if (w.wait > 0) w.wait -= dt; if (c.fin) return; hard = hard || land(c.spec);
      if (kind === "carry") { let hit = false; for (const e of ev) { if (e[1] !== c.id) continue; if (e[0] === "car" && (e[2][0] === "land" && e[2][1] > hard || e[2][0] === "wall" && e[2][1] > WALL) || e[0] === "spin" || e[0] === "ko") hit = true; } if (hit && w.wait <= 0 && w.got > 0) { w.got--; w.wait = 1.6; w.ev.push(["drop", w.got]); } return; }
      if (c.dead > 0) return; const more = Math.max(-0.1, Math.min(0.25, (c.spec.weight - 1) * 0.8));   /* 重い車ほど、少し広く拾って片づける */
      for (const q of w.items) if (q.on && Math.abs(c.y - q.y) < 1.3 && (c.x - q.x) ** 2 + (c.z - q.z) ** 2 < (q.R + more) ** 2) { q.on = false; w.got++; w.ev.push(["get", q]); }
    };
    w.rate = () => w.got / w.n; w.grade = () => { const v = w.rate() + 1e-6; return v >= J.good ? 2 : v >= J.fair ? 1 : 0; };
    return w;
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
