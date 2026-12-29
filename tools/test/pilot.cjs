// 試験で人の代わりに走る役。腕前の違いは、反応の遅れ・線からのふらつき・キーの切り方（左右の全切りか、細かく切るか）・ブーストの使い残しで表す
//   lag … 操作を決め直す間隔（1/120秒の数） wob … 線からずれる幅 key … 1ならキーボードのように左右へ全切り bst … ブーストを使う電池の量 tk … 並んだときタックルする割合
const TYPE = { "初心者": { sk: 0.8, lag: 26, wob: 2.0, key: 1, bst: 60, tk: 0.012 }, "ふつう": { sk: 0.88, lag: 14, wob: 1.1, key: 1, bst: 45, tk: 0.02 }, "上手い": { sk: 0.96, lag: 7, wob: 0.4, key: 0, bst: 30, tk: 0.06 } };
module.exports = { TYPE, make(G, who, seed) {
  const P = TYPE[who]; let q = { steer: 0, thr: 1, brk: 0 }, n = 0, z = (seed || 1) % 97;
  // 本物の画面と同じ「操舵の手助け（弱）」を、毎コマ足す
  const help = (me, tr, o) => { if (!me.ground || me.drift || me.speed < 3) return o; const as = G.laneAssist(me, tr, 1); return Object.assign({}, o, { steer: Math.max(-1, Math.min(1, o.steer + as * (1 - Math.min(1, Math.abs(o.steer) * 1.15)))) }); };
  // 直線レース：パネルを見て車線を選ぶ（選び方の確かさは、腕前しだい）
  const T0 = { boostAt: 38, aim: 0, avoid: 1 }; let mem = { skill: P.sk }; const lane = (me, race) => { const p = { ai: mem, loc: me.loc, speed: me.speed, battery: me.battery, prog: me.prog }; return G.dragLane(p, race, T0); };
  return (me, tr, race) => {
    const t = race.t; if (n++ % P.lag) return help(me, tr, q = Object.assign({}, q, { tackle: false, item: false }));
    const off = P.wob * (Math.sin(t * 0.9 + z) * 0.7 + Math.sin(t * 2.3 + z * 2) * 0.5), a = G.autoDrive(me, tr, P.sk, off + (tr.goal ? lane(me, race) : 0)), v = race.cars.find(c => c !== me && c.dead <= 0 && Math.abs(c.prog - me.prog) < 1.2 && Math.abs(c.loc.lat - me.loc.lat) < 3);
    const steer = P.key ? (Math.abs(a.steer) < 0.22 ? 0 : Math.sign(a.steer) * (Math.abs(a.steer) > 0.55 || me.drift ? 1 : 0.6)) : a.steer;
    q = { steer, thr: a.thr, brk: a.brk, boost: a.boost && me.battery > P.bst, tackle: !!v && me.battery > 30 && race.rnd() < P.tk * 4 * P.lag / 6, tackSteer: v ? Math.sign(v.loc.lat - me.loc.lat) : 0, item: !!me.item && race.rnd() < 0.005 * P.lag }; return help(me, tr, q);
  };
} };
