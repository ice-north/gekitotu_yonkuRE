// 走りの試験：node tools/test/drive.cjs （描画なし）
globalThis.GAME = {}; const G = globalThis.GAME, R = __dirname + "/../../game/";
for (const f of ["data/courses.js", "sim/track.js", "sim/car.js", "sim/driver.js"]) require(R + f);
const dt = 1 / 120, tr = new G.Track3(G.COURSES3D[0]); let bad = 0; const ok = (c, m) => { console.log((c ? "OK  " : "NG  ") + m); if (!c) bad++; };
const mid = { speed: 7, accel: 6, brake: 5, offroad: 6, attack: 6, durability: 6, handling: 6 };
console.log("コース長", tr.len.toFixed(0), "u  最小半径", (1 / Math.max(...tr.curv.map(Math.abs))).toFixed(1));
// 1) 離れた区間どうしの近さ
{ let m = 1e9; for (let i = 0; i < tr.N; i++) for (let j = i + 40; j < tr.N; j++) { if (tr.N - j + i < 40) continue; m = Math.min(m, Math.hypot(tr.x[i] - tr.x[j], tr.z[i] - tr.z[j]) - tr.half[i] - tr.half[j] - 2 * tr.runoff); } ok(m > 1.5, "となりの道との間 " + m.toFixed(1) + "u"); }
// 2) 自動運転で5周
function run(spec, laps, skill) {
  const c = G.newCar(G.carSpec(spec)); G.placeCar(c, tr, 2, 0); c.prog = 0; const o = { laps: [], jumps: [], walls: 0, drift: 0, stuck: 0, air: 0, vmax: 0 }; let t = 0, last = 0, slow = 0, x0;
  while (c.prog < tr.len * laps && t < 400) {
    G.stepCar3(c, G.autoDrive(c, tr, skill), tr, dt); t += dt;
    for (const e of c.ev) { if (e === "takeoff") x0 = c.prog; if (e[0] === "land" && e[2] > 0.15) o.jumps.push((c.prog - x0).toFixed(1) + "u/" + e[2].toFixed(2) + "秒"); if (e[0] === "wall") o.walls++; if (e === "drift") o.drift++; } c.ev.length = 0;
    o.vmax = Math.max(o.vmax, c.speed); slow = c.speed < 1 ? slow + dt : 0; if (slow > 3) { o.stuck = 1; break; }
    if (c.prog > tr.len * (o.laps.length + 1)) { o.laps.push(t - last); last = t; }
  } o.end = [c.x, c.z, c.yaw]; return o;
}
const a = run(mid, 5), b = run(mid, 5);
console.log("  周回", a.laps.map(v => v.toFixed(2)).join(" "), "秒  最高", a.vmax.toFixed(1), " ドリフト", a.drift, " 柵", a.walls); console.log("  ジャンプ", a.jumps.slice(0, 6).join("  "));
ok(a.laps.length === 5 && !a.stuck, "5周完走"); ok(JSON.stringify(a.end) === JSON.stringify(b.end), "同じ操作なら同じ結果"); ok(a.laps[1] > 35 && a.laps[1] < 52, "1周の長さ35〜50秒の目安");
// 3) でたらめな操作でも止まり続けない・壊れない
{ let seed = 7, r = () => (seed = seed * 16807 % 2147483647) / 2147483647, nan = 0, out = 0; for (let n = 0; n < 20; n++) { const c = G.newCar(G.carSpec(mid)); G.placeCar(c, tr, r() * tr.len, 0); let i = { thr: 1, brk: 0, steer: 0 }; for (let k = 0; k < 6000; k++) { if (k % 40 === 0) i = { thr: r() < 0.85 ? 1 : 0, brk: r() < 0.25 ? 1 : 0, steer: r() * 2 - 1, boost: r() < 0.3 }; G.stepCar3(c, i, tr, dt); c.ev.length = 0; if (!isFinite(c.x + c.y + c.vx + c.yaw)) nan++; if (Math.abs(c.loc.lat) > c.loc.half + tr.runoff || Math.abs(c.y - tr.height(c.loc.s, c.loc.lat)) > 12) out++; } } ok(!nan && !out, "乱暴な操作100秒×10台分でも、数値の破綻・コース外なし"); }
// 4) ドリフトの性質：同じ速さから、グリップより小さく回れるが遅くなる
{ const flat = Object.assign({}, G.COURSES3D[0], { pts: Array.from({ length: 16 }, (_, i) => [Math.sin(i / 16 * 6.283) * 300, Math.cos(i / 16 * 6.283) * 300, 0, 400]), features: [] }), t2 = new G.Track3(flat);
  const go = (drift) => { const c = G.newCar(G.carSpec(mid)); G.placeCar(c, t2, 0, 0); c.surf = "dirt"; for (let k = 0; k < 400; k++) G.stepCar3(c, { thr: 1, brk: 0, steer: 0 }, t2, dt); c.battery = 0; const y0 = Math.atan2(c.vx, c.vz); let tt = 0, turned = 0, py = y0, dist = 0; while (Math.abs(turned) < Math.PI / 2 && tt < 6) { G.stepCar3(c, { thr: 1, brk: drift && tt < 0.12 ? 1 : 0, steer: 1 }, t2, dt); tt += dt; const y = Math.atan2(c.vx, c.vz); turned += G.wrapPi(y - py); py = y; dist += c.speed * dt; } return { r: dist / (Math.PI / 2), t: tt, v: c.speed, bat: c.battery }; };
  const g = go(false), d = go(true); console.log("  90度：グリップ 半径", g.r.toFixed(1), g.t.toFixed(2) + "秒 出口", g.v.toFixed(1), " ／ ドリフト 半径", d.r.toFixed(1), d.t.toFixed(2) + "秒 出口", d.v.toFixed(1), "充電", d.bat.toFixed(0)); ok(d.r < g.r * 0.92 && d.v < g.v && d.bat > 5, "ドリフトは小回り・減速・充電"); }
// 5) ハンドルを触らなければ、まっすぐ走る（スタート直線・手助け なし／弱）
for (const def of G.COURSES3D) {
  const t3 = new G.Track3(def), hd = (s) => Math.atan2(t3.lerpAt(t3.tx, s), t3.lerpAt(t3.tz, s)); let turn = 0, side = 0, free = 0;
  for (const lat of [-3, 0, 3]) for (const lv of [0, 1]) {
    const c = G.newCar(G.carSpec(mid)); G.placeCar(c, t3, t3.len - 9, lat); const y0 = c.yaw; let my = 0, n = 0;
    while (((c.loc.s + 9) % t3.len) < 27 && n++ < 1200) { G.stepCar3(c, { thr: 1, brk: 0, steer: lv && c.speed > 3 ? G.laneAssist(c, t3, lv) : 0 }, t3, dt); my = Math.max(my, Math.abs(G.wrapPi(c.yaw - y0)) * 57.3); }
    if (lv) { turn = Math.max(turn, my); side = Math.max(side, Math.abs(c.loc.lat - lat)); } else free = Math.max(free, my);
  }
  const bend = Math.abs(G.wrapPi(hd(18) - hd(t3.len - 9))) * 57.3; ok(free < 0.1 && turn < bend + 2 && side < 1.3, `${def.name}：手をはなして直進。向きの変化 なし${free.toFixed(1)}度・弱${turn.toFixed(1)}度（道の曲がり${bend.toFixed(1)}度） 道の中での横ずれ ${side.toFixed(1)}`);
}
process.exit(bad ? 1 : 0);
