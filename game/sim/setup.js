// game/sim/setup.js - マシン＋パーツ＋調整 → 走りの数値
(function (G) {
  G.newSetup = () => ({ parts: {}, tune: { gear: 0, susp: 0, bal: 0, mass: 0, amp: 0 } });
  // id=マシン番号  st=付けているパーツと調整（なければ素のまま）  k=全体の底上げ（相手用）
  G.specOf = function (id, st, k) {
    const S = G.carSpec(G.CARS[id]), I = G.CAR_INFO[id], mul = (o) => { for (const n in o) S[n] *= o[n]; };
    if (I.cls === "軽") mul({ acc: 1.03, weight: 0.95 }); else if (I.cls === "重") mul({ vmax: 1.012, acc: 0.97, weight: 1.07 });
    if (I.drive === 2) { mul({ acc: 0.975, vmax: 1.008, drift: 1.04, charge: 1.2 }); S.rough -= 0.04; }                    // 後輪駆動：滑らせて充電するのが得意
    const u = (G.CAR_SOUL || {})[id]; if (u) { mul(u.m || {}); S.rough += u.rough || 0; Object.assign(S, u.x); }                    // その車だけの得意と苦手
    // 走りのくせ（標準のまま乗れば、どの車も乱れない。パーツと調整の合い方で決まる）
    const w0 = S.weight, a0 = S.acc, r0 = S.rough, F = { hd: 0, dp: 0, sk: 0.2, sl: 0.3, ic: 0.3, wh: 0 };
    if (st) {
      for (const s of G.SLOTS) { const p = G.part(st.parts[s.id]); if (!p) continue; mul(p.m || {}); S.rough += p.rough || 0; if (p.su) for (const n in p.su) S[n] += p.su[n]; if (p.ty) S.tyre = p.ty; if (p.wet) S.wet = p.wet; if (p.x) Object.assign(S, p.x); const f = p.f || {}; for (const n in f) if (s.id === "tyre") F[n] = f[n]; else F[n] += f[n]; }
      const t = st.tune || {}, g = t.gear || 0, s = t.susp || 0, b = t.bal || 0, w = t.mass || 0, a = t.amp || 0;
      mul({ vmax: 1 + 0.0065 * g, acc: (1 - 0.055 * g) * (1 - 0.022 * w), grip: (1 + 0.012 * s) * (1 - 0.012 * b), drift: 1 + 0.02 * b, charge: 1 + 0.05 * b, weight: 1 + 0.035 * w, bst: 1 + 0.09 * a, use: 1 + 0.09 * a }); S.rough -= 0.045 * s; S.soak -= 0.1 * s; S.flat += 0.008 * s;
      F.hd += 0.24 * s; F.sl += 0.1 * b; F.ic += 0.1 * b; F.wh += 0.12 * b - 0.14 * w; F.sk += 0.06 * w;
    }
    // 重い車ほど硬いサスが要る。硬すぎればはね、柔らかすぎれば底を打ってはねる
    const hv = S.weight / w0 - 1, off = F.hd - hv * 1.4, cl = (v, m) => Math.max(0, Math.min(m, v));
    S.hop = cl((off > 0 ? (off - 0.3) * 0.55 : (-off - 0.42) * 0.75) * (1 - F.dp), 0.5); S.hopBy = off > 0 ? 1 : -1; if (S.stab) S.hop *= 0.4;
    S.bog = cl(F.sk + hv * 0.8 - Math.max(0, S.rough - r0) * 1.2 - 0.3, 0.7); S.skid = cl(F.sl, 1.2); S.iceSkid = cl(F.ic, 1.2); S.whee = cl((S.acc / a0 - 1) * 4 + F.wh - 0.35, 1);
    // 車そのものの、土・泥・芝・砂・雪への強さ（land）。タイヤの食いつきに重ねる
    if (u && u.land) { S.land = u.land; S.tyre = Object.assign({}, S.tyre); for (const n of ["dirt", "mud", "grass", "sand", "snow", "deep", "puddle"]) S.tyre[n] = (S.tyre[n] || 1) * u.land; }
    if (k) mul({ vmax: k, acc: k, grip: k, drift: k });
    return S;
  };
  // コンピューターが走ったときの1周の秒数（2・3周目の平均）。パーツとコースの相性を見せるのに使う
  //   solo でなければ、レースのように、1周に4か所でぶつかって失速する（立ち上がりのよさが効いてくる）
  //   直線レースでは、スタートからゴールまでの秒数
  G.lapOf = function (tr, spec, solo) {
    if (tr.goal) { const c = G.newCar(spec), dt = 1 / 90; G.placeCar(c, tr, G.DRAG.line, 0); c.prog = G.DRAG.line; c.battery = G.DRAG.start; for (let k = 0, t = 0, a = null; t < 90; k++) { tr.now = t; if (k % 3 === 0) { a = G.autoDrive(c, tr, 0.95); a.boost = a.boost && c.battery > (c.boosting ? spec.rescue ? -1 : 0 : 12); } G.stepCar3(c, a, tr, dt); c.ev.length = 0; t += dt; if (c.prog >= tr.goal) return t; } return null; }
    const c = G.newCar(spec), dt = 1 / 90; G.placeCar(c, tr, 2, 0); c.prog = 2; let t = 0, t1 = 0, a = null, hit = 0.13;
    for (let k = 0; t < 260; k++) { tr.now = t; if (k % 3 === 0) { a = G.autoDrive(c, tr, 0.95); a.boost = a.boost && c.battery > (c.boosting ? spec.rescue ? -1 : 6 : 34); } G.stepCar3(c, a, tr, dt); c.ev.length = 0; t += dt; if (!solo && c.prog > hit * tr.len && c.ground) { hit += 0.25; c.vx *= 0.35; c.vz *= 0.35; } if (!t1 && c.prog > tr.len) t1 = t; if (c.prog > tr.len * 3) return (t - t1) / 2; }
    return null;
  };
  // 組み上がりの性格に名前を付ける：標準の同じマシンと比べて、いちばん伸びた所と、2番目に伸びた所
  G.buildName = function (id, st) {
    const a = G.statsOf(G.specOf(id)), b = G.statsOf(G.specOf(id, st)), d = b.map((v, i) => [v - a[i], i]).sort((x, y) => y[0] - x[0]), n = ["直線", "ダッシュ", "コーナー", "ドリフト", "悪路", "喧嘩", "鉄壁", "ブースト"], low = d[d.length - 1];
    if (d[0][0] < 5) return "標準仕様"; const k = d[0][1], two = d[1][0] > 7 && d[1][0] > d[0][0] * 0.55 ? "・" + n[d[1][1]] : ""; return n[k] + two + (low[0] < -22 ? "に全振り" : "型");
  };
  // いまの組み立てが、そのコースでどう乱れるかの見立て。l＝0 よい 1 すこし 2 はげしい  t＝何が起きるか  h＝直し方
  G.fitOf = function (tr, S) {
    const on = new Set(); for (let i = 0; i < tr.N; i++) on.add(tr.surface(i * tr.ds, 0)); for (const f of tr.surfs || []) on.add(f.to); const has = (...n) => n.some(k => on.has(k)), lv = (v, a, b) => v < a ? 0 : v < b ? 1 : 2, o = [];
    const h = lv(S.hop, 0.06, 0.2); o.push({ k: "着地", l: h, t: ["ぴたっと決まる", "はねる。斜めに降りると、ハンドルを取られる", "大きくはねる。斜めに降りると、強くハンドルを取られる"][h], h: h ? S.hopBy > 0 ? "サスが硬すぎる。調整を「悪路」へ" : "サスが柔らかすぎる。調整を「カーブ」へ、またはおもりを軽く" : "" });
    if (tr.moguls && tr.moguls.length) o.push({ k: "デコボコ", l: Math.max(h, S.belly > 0.5 ? 1 : 0), t: h ? ["", "少しはね返る", "はね返されて続かない"][h] : S.belly > 0.5 ? "腹をこすって失速する" : S.soak > 0.4 ? "続けて、よく伸びる" : "ポンポン跳べる", h: h ? "足まわりを、上の「着地」と同じように直す" : S.belly > 0.5 ? "車高の低いサスは、平らな道向き" : "こぶの下り側へ降りると加速する" });
    if (S.belly > 0.5 || S.soak > 0.4 || S.flat > 0.03) { let c = 0; for (let i = 0; i < tr.N; i++) if (/asphalt|concrete|carpet|tatami|steel|wood/.test(tr.surface(i * tr.ds, 0))) c++; const f = c > tr.N * 0.5, r = !f; o.push({ k: "サス", l: S.belly > 0.5 && r && !f ? 1 : 0, t: S.belly > 0.5 ? f ? "平らなカーブに吸いつく" : "腹をこすって遅い" : S.soak > 0.4 ? r ? "荒れた道を吸いこむ" : S.flat > 0.03 ? "どこでも足もとが決まる" : "平らな道ではゆれる" : f ? "平らな道でふんばる" : "平らな道で生きる", h: "" }); }
    if (has("sand", "mud", "deep")) { const b = lv(S.bog, 0.06, 0.32); o.push({ k: has("deep") ? "深い雪" : has("sand") ? "砂" : "泥", l: b, t: ["走りぬける", "少しうまる", "足をとられて進まない"][b], h: b ? "溝の深いタイヤか太いタイヤに。おもりは軽く" : "" }); }
    if (tr.water && tr.water.length) { const a = G.aqua(S, 15.5), l = lv(a, 0.6, 0.93); o.push({ k: { mud: "泥水", tea: "お茶", wave: "波" }[tr.water[0].look] || "水たまり", l, t: ["飛ばしても、わりと曲がれる", "速いまま切ると、浮いて流れる", "すぐに浮いて、まったく曲がれない"][l], h: l ? "手前で緩めるか、まっすぐ抜ける。雨用のタイヤと重い車は浮きにくい" : "" }); }
    if (S.solar) { const l = tr.sun > 0.7 ? 0 : tr.sun > 0 ? 1 : 2; o.push({ k: "日ざし", l, t: ["たっぷり。電池がどんどんたまる", "弱い。少しずつたまる", "日が当たらず、まったくたまらない"][l], h: l > 1 ? "このコースでは、ほかの電子装備に" : "" }); }
    if (S.moon) { const l = tr.moon > 0.9 ? 0 : 1; o.push({ k: "月あかり", l, t: ["明るい。電池があふれるほどたまる", "うすい。ゆっくりたまり続ける"][l], h: "" }); }
    const wet = tr.wet, ice = has("ice"); if (wet || ice) { const k = ice && !wet ? S.iceSkid : wet && ice ? Math.max(S.skid, S.iceSkid) : S.skid, b = lv(k, 0.25, 0.6); o.push({ k: wet ? "雨の道" : "氷", l: b, t: ["しっかり食いつく", "飛ばしすぎるとすべる", "すぐズルッとすべる"][b], h: b ? (wet ? "雨用のタイヤか、溝の深いタイヤに" : "びょう付きのタイヤに") + "。前後バランスは「グリップ」へ" : "" }); }
    const w = lv(S.whee, 0.05, 0.35); o.push({ k: "出足", l: w, t: ["まっすぐ飛び出す", "前輪が少し浮く", "前輪が浮いて曲がれない"][w], h: w ? "前を重くする。おもりを重く、大きいバンパーかウイングを" : "" });
    { const q = G.heft(S).h, wind = tr.winds && tr.winds.length; o.push(q > 1.08 ? { k: "重い", l: q > 1.26 ? 1 : 0, t: q > 1.26 ? "とても止まりにくい" : "勢いで押し切る", h: "止まりにくく、外へふくらむ。早めにブレーキを" } : q < 0.94 ? { k: "軽い", l: wind ? 1 : 0, t: wind ? "横風に流される" : "きびきび動く", h: "すぐ止まれて、よく飛ぶ。悪路では速さを取られやすい" } : { k: "重さ", l: 0, t: "くせがない", h: "" }); } return o;
  };
  // 画面に出す8つの性能（0〜100）。まん中はまっすぐ、端に近いほどゆっくり伸びるので、どんな組み合わせでも張り付かない
  //   ty … 選んでいるコースの路面での、タイヤの食いつき（なければ1）。加速・カーブ・ドリフトに効く
  const R = (v, mid, half) => { const t = (v - mid) / half; return 50 + 50 * t / Math.cbrt(1 + Math.abs(t) ** 3); }, ln = (v, mid, half) => R(Math.log(v), Math.log(mid), half);
  G.STATS3 = ["最高速", "加速", "カーブ", "ドリフト", "悪路", "体当たり", "頑丈さ", "バッテリー"];
  //   su … そのコースの路面での、サスの曲がる力（なければ、固い道と荒れた道の半々で見る）
  G.statsOf = (S, ty, su) => { ty = ty || 1; su = su || (G.susG(S, "asphalt") + G.susG(S, "dirt")) / 2; return [R(S.vmax * (S.windup ? 1.035 : S.two ? 1.012 : S.flap ? 1.01 : 1), 17.2, 1.6), R(S.acc * ty * (S.windup ? 1.05 : S.two ? 1.12 : 1), 13.2, 6), R(S.grip * ty * su * (1 + (S.df || 0) * 0.7) * (S.flap ? 1.05 : S.bare ? 0.9 : 1), 23.8, 5.2), ln(S.drift * ty * (0.7 + 0.3 * S.charge), 28.2, 0.45), R(S.rough + ((S.land || 1) - 1) * 1.6, 0.72, 0.42), ln(S.power * (0.5 + 0.5 * S.push) * S.weight, 1.25, 0.65), ln(S.tough * S.weight, 1.04, 0.6), ln((S.charge + (S.trickle || 0) * 0.45) * (0.6 + 0.4 * S.bst) / S.use, 1.05, 1.1)]; };
  // そのコースを1周するあいだの、タイヤの食いつきの平均
  G.susOn = (tr, S) => { if (!S.soak && !S.flat && !S.belly) return 1; let a = 0; for (let i = 0; i < tr.N; i++) a += G.susG(S, tr.surface(i * tr.ds, 0)); return a / tr.N; };
  G.tyreOn = function (tr, S) { const w = tr.wet ? S.wet || 1 : 1; if (!S.tyre) return w; let a = 0; for (let i = 0; i < tr.N; i++) a += S.tyre[tr.surface(i * tr.ds, 0)] || 1; return a / tr.N * w; };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
