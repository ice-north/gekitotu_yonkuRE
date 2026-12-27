// game/core/replay.js - リプレイ：操作の記録と、計算し直し（画面には触らない）
//   レースの計算には乱数の揺れがないので、同じ種と同じ操作を入れれば、まったく同じレースになる。覚えるのは操作だけでよい
(function (G) {
  const DT = 1 / 120, same = (a, b) => { if (!a || !b) return a === b; const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(n => a[n] === b[n]); };
  // レースを用意する。o＝レースの中身（play.js の job と同じ）。at＝自分の車の番号（並びの4番目）
  G.layRace = function (o, seed, tr) {
    const riv = o.rivals, at = Math.min(o.grid == null ? 3 : o.grid, riv.length), cars = riv.slice(0, at).concat([o.me], o.p2 ? [o.p2] : [], riv.slice(at)), race = new G.Race3({ track: tr, laps: o.laps, seed, cars, ko: o.ko, last: o.last, dmg: o.dmg, noItems: o.noItems }); return { race, at };
  };
  // 1コマ（1/60秒）進める。中では2回に分けて計算し、体当たりと部品は1回目だけ受け付ける。each は1回ごとに呼ぶ
  G.tick2 = function (race, at, a, b, each) {
    for (let i = 0; i < 2; i++) { const q = { [at]: i ? Object.assign({}, a, { tackle: false, item: false }) : a }; if (b) q[at + 1] = i ? Object.assign({}, b, { tackle: false, item: false }) : b; race.step(q, DT); if (each) each(); }
  };
  // 記録：コマごとの操作（同じ値が続くあいだは、同じ物を指す）と、手動で復帰した所
  G.makeTape = function (o, seed) {
    const F = [], back = {}; let la = null, lb = null;
    const T = {
      o, seed, back, marks: [], get n() { return F.length; }, at: (n) => F[n],
      add(a, b) { la = same(a, la) ? la : Object.assign({}, a); lb = b ? same(b, lb) ? lb : Object.assign({}, b) : null; const p = F[F.length - 1]; F.push(p && p.a === la && p.b === lb ? p : { a: la, b: lb }); },
      respawn() { back[F.length] = (back[F.length] || 0) + 1; },
      // n コマ目を進める（race は、その直前の状態）
      play(race, at, n) { const f = F[n]; for (let i = back[n] || 0; i--;) race.respawn(race.cars[at], true); G.tick2(race, at, Object.assign({}, f.a), f.b && Object.assign({}, f.b)); },
      // 頭から to コマ目まで、描かずに計算し直す。see(出来事, コマ, race) があれば渡す
      run(tr, to, see) { const { race, at } = G.layRace(o, seed, tr), n = Math.min(to, F.length); for (let i = 0; i < n; i++) { T.play(race, at, i); if (see) for (const e of race.ev) see(e, i, race); race.ev.length = 0; } return { race, at }; },
      // しおり：撃破・大ジャンプ・押し切り。{ n: コマ, k: ko | jump | win, a: 車, b: 相手 }
      scan(tr) {
        const M = [], up = {}; const q = T.run(tr, F.length, (e, n, race) => {
          const c = race.cars[e[1]]; if (e[0] === "ko") M.push({ n, k: "ko", a: e[1], b: e[2] == null ? -1 : e[2] }); else if (e[0] === "win") M.push({ n, k: "win", a: e[1], b: e[2] });
          else if (e[0] === "car" && e[2] === "takeoff") up[e[1]] = [n, c.prog]; else if (e[0] === "car" && e[2][0] === "land" && up[e[1]]) { const [n0, p0] = up[e[1]]; up[e[1]] = null; if (n - n0 > 42) M.push({ n: n0, k: "jump", a: e[1], b: -1, m: c.prog - p0, end: n }); } else if (e[0] === "respawn") up[e[1]] = null;
        }); T.marks = M.sort((x, y) => x.n - y.n); return q;
      },
    }; return T;
  };
  // おまかせカメラ：いま何を、どこから見せるか。pick(コマ, 見ている車) → { kind, until }
  G.makeDirector = function (tape) {
    const ORDER = ["stand", "side", "seat", "course", "side", "near"], LEN = { stand: 6.5, side: 5, seat: 5.5, course: 5, near: 4.5 }; let i = 0, shot = null;
    return {
      cut() { shot = null; }, reset() { shot = null; i = 0; },
      pick(n, id, passed) {
        const hot = tape.marks.find(m => (m.a === id || m.b === id) && n >= m.n - 72 && n < (m.end || m.n) + 40);      // もうすぐ起きる見せ場
        if (shot && shot.id === id && n >= shot.from && n < shot.until && !(shot.kind === "side" && passed) && !(hot && hot !== shot.hot)) return shot;
        const early = n < 300; let kind = hot ? hot.k === "jump" ? hot.n % 3 ? "side" : "seat" : "near" : early ? "stand" : ORDER[i++ % ORDER.length]; if (!hot && shot && kind === shot.kind) kind = ORDER[i++ % ORDER.length];
        return shot = { kind, id, from: n, hot, until: hot ? (hot.end || hot.n) + 40 : n + LEN[kind] * 60 };
      },
    };
  };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
