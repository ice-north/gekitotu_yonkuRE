// 部品の見た目の試験：32台×全部の部品で、車体から浮いていないか・地面にめりこまないか・タイヤに重ならないか。node tools/test/look.cjs
globalThis.window = globalThis; const R = __dirname + "/../../", fs = require("fs"), vm = require("vm"), G = globalThis.GAME = {}; globalThis.document = { createElement: () => ({ getContext: () => null }) };
for (const f of ["src/data/cars.js", "game/data/carInfo.js", "game/data/careerData.js", "game/data/carModels.js", "game/data/carModels2.js", "game/data/carModels3.js", "game/data/carModels4.js", "game/data/carModels5.js", "game/data/carModels6.js", "game/data/carModels7.js", "game/view/carMesh.js", "game/view/partMesh.js"]) vm.runInThisContext(fs.readFileSync(R + f, "utf8"), f);
let bad = 0, n = 0; const ng = {}, P = G.partMesh, H = G.carMesh.HUB, cells = (k) => { const o = []; for (let z = 0; z < k.nz; z++) for (let y = 0; y < k.ny; y++) for (let x = 0; x < k.nx; x++) if (k.grid[(z * k.ny + y) * k.nx + x]) o.push([k.b.x0 + (x + 0.5) * k.VX, k.b.y0 + (y + 0.5) * k.VX, k.b.z0 + (z + 0.5) * k.VX]); return o; };
const miss = G.PARTS.filter(p => p.slot === "tyre" ? !P.TYRE[p.id] : p.slot === "wing" ? !P.WING[p.id] : p.slot === "elec" ? !P.ELEC[p.id] : p.slot === "gear" ? !P.GEAR[p.id] : !P.MAKE[p.id]).map(p => p.id); if (miss.length) { bad++; console.log("NG  形のない部品 " + miss); }
for (let id = 0; id < 32; id++) {
  const c = G.carMesh.kit(id), solid = (x, y, z, r) => { const v = c.VX, q = Math.ceil(r / v), i0 = Math.floor((x - c.b.x0) / v), j0 = Math.floor((y - c.b.y0) / v), l0 = Math.floor((z - c.b.z0) / v); for (let l = l0 - q; l <= l0 + q; l++) for (let j = j0 - q; j <= j0 + q; j++) for (let i = i0 - q; i <= i0 + q; i++) if (i >= 0 && j >= 0 && l >= 0 && i < c.nx && j < c.ny && l < c.nz && c.grid[(l * c.ny + j) * c.nx + i]) return true; return false; };
  const put = (p, why) => { bad++; (ng[p + " " + why] = ng[p + " " + why] || []).push(G.CAR_JP[id]); };
  for (const p of G.PARTS) {
    n++; let l; if (P.MAKE[p.id]) l = cells(P.grid(id, { [p.slot]: p.id })); else if (p.slot === "wing" || p.slot === "elec") { const at = p.slot === "wing" ? P.wingAt(id) : P.elecAt(id); if (!solid(at[0] + (p.slot === "wing" ? 7 : 0), at[1], at[2] + (p.slot === "wing" ? 3 : 0), 6) && !solid(0, at[1], at[2], 6)) put(p.jp, "根もとが浮いている"); continue; } else continue;
    if (!l.length) { put(p.jp, "形がない"); continue; } if (l.some(q => q[1] < 3)) put(p.jp, "地面にめりこむ"); if (!l.some(q => solid(q[0], q[1], q[2], 2.5))) put(p.jp, "車体から離れている");
    const hit = l.filter(q => [H.front, H.rear].some(h => Math.abs(q[0]) > h.x - h.w + 2 && Math.abs(q[0]) < h.x && Math.hypot(q[1] - h.r - 1, q[2] - h.z) < h.r - 1)).length; if (hit > l.length * 0.06 && hit > 6) put(p.jp, "タイヤに重なる(" + hit + ")");
  }
}
for (const k in ng) console.log("NG  " + k + "：" + ng[k].length + "台 " + ng[k].slice(0, 5).join("・")); console.log((bad ? "NG" : "OK") + "  " + n + "通りの取り付け"); process.exit(bad ? 1 : 0);
