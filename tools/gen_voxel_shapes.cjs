// ラジコン版の立体（game/data/carModels*.js）を、ドット絵（cars/*.png）の1マスごとの高さに測り直す。
//   node tools/gen_voxel_shapes.cjs → src/data/voxelShapes.js
// 前後：ドット絵とラジコン版は縮尺が違うので、前後の車軸を合わせたうえで、窓・黒い所・輪郭がいちばん合うように行ごとに対応づける
// 左右：行ごとに、輪郭の幅どうしを合わせる     高さ：1段＝ドット半マスぶん（約2.6mm）
const fs = require("fs"), path = require("path"), zlib = require("zlib"), R = path.join(__dirname, "..");
const G = {}; global.window = { GAME: G }; global.GAME = G; const run = (f) => require("vm").runInThisContext(fs.readFileSync(path.join(R, f), "utf8"), f);
for (const f of ["src/data/cars.js", "game/view/carMesh.js", "game/data/carModels.js", "game/data/carModels2.js", "game/data/carModels3.js"]) run(f);
const N = 22, LV = 57 / N, W = 18, H = 21;
function png(file) {                                          // 8bit RGBA・インターレースなしだけ読む
  const b = fs.readFileSync(file); let p = 8, w, h; const id = []; while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString("latin1", p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6) throw file; } if (t === "IDAT") id.push(d); p += 12 + n; }
  const s = zlib.inflateSync(Buffer.concat(id)), o = Buffer.alloc(w * h * 4), L = w * 4; for (let y = 0; y < h; y++) { const f = s[y * (L + 1)]; for (let x = 0; x < L; x++) { const a = x > 3 ? o[y * L + x - 4] : 0, u = y ? o[(y - 1) * L + x] : 0, c = x > 3 && y ? o[(y - 1) * L + x - 4] : 0, q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); o[y * L + x] = s[y * (L + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f] & 255; } } return { w, h, o };
}
const DARK = new Set(["black", "chassis", "dark", "rubber", "glass", "stud", "hole"]), out = [], rep = [];
for (const car of G.CARS) {
  const im = png(path.join(R, car.img)), M = G.CAR_MODELS[car.id], k = G.carMesh.kit(car.id, 1.5), pal = G.carMesh.palette(car.id), V = k.VX;
  const lum = (m) => { const h = parseInt((pal[m] || "#888888").slice(1), 16); return ((h >> 16) + (h >> 8 & 255) + (h & 255)) / 3; }, dark = k.mats.map(m => m && m !== "main" && m !== "sub" && DARK.has(m) ? 1 : 0), glass = k.mats.map(m => m === "glass" ? 1 : 0);
  const at = (i, j, z) => i < 0 || j < 0 || z < 0 || i >= k.nx || j >= k.ny || z >= k.nz ? 0 : k.grid[(z * k.ny + j) * k.nx + i], xi = (x) => Math.floor((x - k.b.x0) / V), zi = (z) => Math.floor((z - k.b.z0) / V), dot = (x, y) => { const i = (y * 2 * im.w + x * 2) * 4; return im.o[i + 3] < 128 ? 0 : im.o[i] + im.o[i + 1] + im.o[i + 2] < 150 ? 1 : 2; };   // 0=なし 1=黒 2=明るい
  const tyre = (x, y) => (y >= 2 && y <= 7 && (x <= 3 || x >= 14)) || (y >= 13 && y <= 19 && (x <= 2 || x >= 15));
  // ドット絵の各行：車体の半分の幅と、黒い所
  const dr = []; for (let y = 0; y < H; y++) { let w = 0; const c = []; for (let a = 0; a < 9; a++) { const l = tyre(8 - a, y) ? 0 : dot(8 - a, y), r = tyre(9 + a, y) ? 0 : dot(9 + a, y); c.push(l === 1 && r === 1 ? 1 : l || r ? 2 : 0); } let b = -1; c.forEach((v, a) => { if (v === 2 && c.slice(0, a).every(Boolean)) b = a; }); for (let a = 0; a < 9 && c[a]; a++) if (b < 0 || a <= b + 1) w = a + 1; dr.push({ w, c }); }   // いちばん外の明るいマスの、となりの縁取りまでが車体。その外の黒は足まわりや横の棒
  // ラジコン版の各断面：半分の幅と、上から見た黒い所（細いアームやガードは幅に入れない）
  const Z = []; for (let z = 0; z < k.nz; z++) { let w = 0; const top = []; for (let i = xi(0); i < k.nx; i++) { let t = 0, n = 0, hi = 0; for (let j = 0; j < k.ny; j++) { const m = at(i, j, z); if (m) { n++; t = m; hi = j; } } const x = k.b.x0 + (i + 0.5) * V; top.push(t); if (n >= 3 && hi * V > 17) w = x; } Z.push({ w, top, z: k.b.z0 + (z + 0.5) * V }); }
  let zEnd = 0; for (const q of Z) if (q.w > 6) { zEnd = q.z; break; }
  // 浮いたウイング：後ろの方で、上の板の下にすき間がある範囲。ドット絵ではどの車も行16〜19がウイングの面
  const plate = (z) => { let ok = 0, n = 0; for (const x of [12, 17, 22]) { let j = k.ny - 1; while (j >= 0 && !at(xi(x), j, z)) j--; n++; if (j * V < 34) continue; const t0 = j; while (j >= 0 && at(xi(x), j, z)) j--; let g = 0; while (j >= 0 && !at(xi(x), j, z)) { j--; g++; } if (g * V >= 4 && (t0 - j - g) * V < 9) ok++; } return ok >= 2; };
  let wg = null; for (let z = 0; z < Z.length && Z[z].z < -30; z++) if (plate(z)) { if (!wg) wg = [Z[z].z, Z[z].z]; else if (Z[z].z - wg[1] < 4) wg[1] = Z[z].z; } if (wg && wg[1] - wg[0] < 8) wg = null;
  // 行→断面の対応を動的計画法で決める（行1〜19、前から後ろへ単調）
  const nom = (y) => wg && y >= 15.5 ? wg[1] - (y - 15.5) * (wg[1] - wg[0]) / 4 : wg && y > 4.5 ? 40 - (y - 4.5) * (40 - wg[1]) / 11 : y <= 4.5 ? 40 + (4.5 - y) * 4.2 : y <= 16 ? 40 - (y - 4.5) * 80 / 11.5 : -40 - (y - 16) * (Math.min(-56, zEnd + 2) + 40) / -3, rows = []; for (let y = 1; y < 20; y++) rows.push(y);
  const cost = (y, q) => { const d = dr[y], n = nom(y); let s = ((q.z - n) / 9) ** 2 * 0.7; if (Math.abs(q.z - n) > (wg && y >= 15 ? 2 : 14)) return 1e6; if (q.w < 3) return 40; let bad = 0; for (let a = 0; a < d.w; a++) { const x = (a + 0.5) / d.w * q.w, m = q.top[Math.floor(x / V)]; if (d.c[a] && m && (d.c[a] === 1) !== !!dark[m]) bad++; } s += bad / Math.max(1, d.w) * 3.2; return s + Math.abs(q.w / 5.1 - d.w) * 0.12; };
  const F = [], B = []; rows.forEach((y, r) => { F.push(new Float64Array(Z.length).fill(1e9)); B.push(new Int16Array(Z.length)); for (let z = 0; z < Z.length; z++) { const c = cost(y, Z[z]); if (!r) { F[r][z] = c; continue; } for (let p = z; p < Math.min(Z.length, z + 9); p++) { const g = (p - z) * V, w = nom(y - 1) - nom(y), v = F[r - 1][p] + c + ((g - w) / 4) ** 2 * 0.5; if (v < F[r][z]) { F[r][z] = v; B[r][z] = p; } } } });
  let z = 0; for (let i = 1; i < Z.length; i++) if (F[18][i] < F[18][z]) z = i; const zr = []; for (let r = 18; r >= 0; r--) { zr[rows[r]] = Z[z].z; z = B[r][z]; }
  // 高さを測る：[行][中心からの列] → 詰まっている段のビット列と、黒い所・窓のビット列
  const cells = []; let miss = 0;
  for (let y = 1; y < 20; y++) for (let a = 0; a < 9; a++) {
    if (a >= dr[y].w) { if (!dr[y].c[a]) { cells.push([0, 0, 0]); continue; } const b = y < 8 ? [6, 7] : y < 13 ? [3, 4] : [6, 8]; let v = 0; for (let l = b[0]; l <= b[1]; l++) v |= 1 << l; cells.push([v, v, 0]); continue; }
    const z1 = y > 1 ? (zr[y] + zr[y - 1]) / 2 : zr[y] + 3, z0 = y < 19 ? (zr[y] + zr[y + 1]) / 2 : zr[y] - 3, sec = Z.filter(q => q.z >= z0 - 0.1 && q.z <= z1 + 0.1 && q.w > 3), hw = sec.length ? sec.reduce((s, q) => s + q.w, 0) / sec.length : 12;
    const measure = (x0, x1) => { let occ = 0, dk = 0, gl = 0; for (let l = 0; l < N; l++) { let n = 0, t = 0, d = 0, g = 0; for (let zz = zi(z0); zz <= zi(Math.max(z0 + 0.1, z1 - 0.1)); zz++) for (let i = xi(x0); i <= xi(x1 - 0.1); i++) for (let j = Math.floor(l * LV / V); j <= Math.floor(((l + 1) * LV - 0.1) / V); j++) { const m = at(i, j, zz); t++; if (m) { n++; if (dark[m]) d++; if (glass[m]) g++; } } if (n >= t * 0.34) { occ |= 1 << l; if (d > n / 2) dk |= 1 << l; if (g > n * 0.4) gl |= 1 << l; } } return [occ, dk, gl]; };
    let q = measure(a / dr[y].w * hw, (a + 1) / dr[y].w * hw); for (let s = 1; !q[0] && s < 8; s++) { miss += s === 1; q = measure(Math.max(0, a / dr[y].w * hw - s * 3), Math.max(3, (a + 1) / dr[y].w * hw - s * 3)); } if (wg && y > 15) { const u = measure(a * 5.1, (a + 1) * 5.1), m = (1 << 12) - 1; q = q.map((v, i) => (v & ~m) | (u[i] & m)); }   // ウイングの下は実寸の幅で測る（車体の機械部分は細い）
    cells.push(q);
  }
  // ならし：ウイングは行ごとに1枚の平らな板に、車体は上面のでこぼこを周りの真ん中の値に
  const tp = (v) => v ? 31 - Math.clz32(v) : -1, C = (y, a) => cells[(y - 1) * 9 + a], cut = (q, h) => { const t = tp(q[0]); if (h < t) { const m = (1 << (h + 1)) - 1; q[0] &= m; q[1] &= m; q[2] &= m; if (!q[0]) q[0] = 1 << h; } else for (let l = t + 1; l <= h; l++) { q[0] |= 1 << l; if (q[1] >> t & 1) q[1] |= 1 << l; if (q[2] >> t & 1) q[2] |= 1 << l; } }, med = (v) => v.sort((a, b) => a - b)[v.length >> 1];
  if (wg) { let was = 0; for (let y = 16; y < 20; y++) { const t = []; for (let a = 0; a < dr[y].w; a++) t.push(tp(C(y, a)[0])); const h = Math.max(med(t), 14, was - 1), m = (1 << 12) - 1; for (let a = 0; a < dr[y].w; a++) { const q = C(y, a); let v = q[0] & m; for (let l = was && was < h ? was : h - 1; l <= h; l++) v |= 1 << l; q[1] &= m; if (a === 1 && (y === 17 || y === 18)) for (let l = Math.max(0, tp(q[0] & m)) + 1; l < h - 1; l++) { v |= 1 << l; q[1] |= 1 << l; } q[0] = v; q[2] = 0; } was = h; } }      // a=1 は支柱
  { const lim = wg ? 15 : 19, h = []; for (let y = 1; y <= lim; y++) for (let a = 0; a < dr[y].w; a++) { const v = [tp(C(y, a)[0])]; for (const [Y, A] of [[y - 1, a], [y + 1, a], [y, a - 1], [y, a + 1]]) if (Y >= 1 && Y <= lim) { const b = A < 0 ? 0 : A; if (b < dr[Y].w) v.push(tp(C(Y, b)[0])); } h.push([y, a, med(v)]); } for (const [y, a, m] of h) { const t = tp(C(y, a)[0]); if (Math.abs(t - m) >= 2) cut(C(y, a), m); } }
  for (let y = 16; y < 20; y++) for (let a = 3; a < dr[y].w; a++) { const q = C(y, a), m = ~((1 << 8) - 1); if (q[0] & m) q.forEach((v, i) => { q[i] = v & m; }); }      // 尾の外側は地面まで伸ばさない
  if (process.argv[2]) console.log(car.id, wg && wg.map(Math.round), "\n" + Array.from({ length: 19 }, (_, i) => String(i + 1).padStart(2) + " z" + String(Math.round(zr[i + 1])).padStart(4) + " " + Array.from({ length: 9 }, (_, a) => String(tp(C(i + 1, a)[0])).padStart(3)).join("")).join("\n"));
  out.push(cells.map(q => q.map(v => v ? v.toString(36) : "").join(".").replace(/\.+$/, "")).join(",")); rep.push(car.id + " " + rows.filter(y => y % 3 === 1).map(y => Math.round(zr[y])).join("/") + (wg ? " 翼" + Math.round(wg[1]) + "〜" + Math.round(wg[0]) : " 翼なし"));
}
fs.writeFileSync(path.join(R, "src/data/voxelShapes.js"), `// src/data/voxelShapes.js - マシンの立体の形（自動生成。作り直すときは node tools/gen_voxel_shapes.cjs）
// ラジコン版の立体を、ドット絵の1マスごとに測ったもの。1台＝行1〜19×中心から外へ9列。
// 1マス＝「詰まっている段.黒い段.窓の段」（36進数のビット列。1段＝ドット半マス）
GAME.VOXEL_LEVELS = ${N};
GAME.VOXEL_SHAPES = [
${out.map(s => JSON.stringify(s)).join(",\n")}
];
`);
console.log(rep.join("\n"), "\n", fs.statSync(path.join(R, "src/data/voxelShapes.js")).size);
