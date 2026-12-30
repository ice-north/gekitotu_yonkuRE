// game/view/diorama.js - 町の模型を載せる台と、作りかけの机。海や地面は台のふちで切れ、断面に土と水の層が見える
//   見た目だけの物で、歩ける所には関わらない。大きさは 1/150 の模型のつもり（1ます＝約1.2cm）
(function (G) {
  G.BASE = { x: 24.5, z0: -18.5, z1: 17.5 };      // 台のふち
  // o = { T, scene, unit, sea, name }  name＝札の文字
  G.makeBase = function (o) {
    const { T, scene, unit, sea } = o, E = G.BASE, W = E.x * 2, D = E.z1 - E.z0, ZC = (E.z0 + E.z1) / 2, FL = -3.4, box = []; let sd = 5; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const B = (x, y, z, w, h, d, c, ry) => box.push([x, y + h / 2, z, w, h, d, c, ry || 0]);      // y＝下の面
    const can = (x, y, z, w, h, c) => { for (let i = 0; i < 3; i++) B(x, y, z, w, h, w * 0.58, c, i * Math.PI / 3); };      // 丸い物は、板を3枚まわして作る
    // ----- 断面：ふちに沿って、草・土・岩、砂、水の層 -----
    const cut = (x, z, side) => {
      const s = sea(x, z), l = s > 1.2 ? [["#5fb4d6", 0.45], ["#3b8ab2", 0.55], ["#28658c", 0.6], ["#d9c48c", 0.4], ["#a98f5e", 0.4]] : s > -2.4 ? [["#e6d3a0", 0.4], ["#cfb67c", 0.6], ["#8a6a45", 0.8], ["#6a655f", 0.8]] : [["#7fae58", 0.18], ["#8a6240", 0.6 + r() * 0.25], ["#64452b", 0.8], ["#77716a", 0.9]];
      let y = s > 1.2 ? -0.37 : -0.01; for (const [c, h] of l) { const b = Math.max(-2.6, y - h); if (y - b > 0.01) side ? B(x + (x > 0 ? 0.05 : -0.05), b, z, 0.1, y - b, 1, c) : B(x, b, z + 0.05, 1, y - b, 0.1, c); y = b; } if (y > -2.6) side ? B(x + (x > 0 ? 0.05 : -0.05), -2.6, z, 0.1, y + 2.6, 1, l[l.length - 1][0]) : B(x, -2.6, z + 0.05, 1, y + 2.6, 0.1, l[l.length - 1][0]);
    };
    for (let x = -24; x <= 24; x++) cut(x, E.z1, 0); for (let z = -18; z <= 17; z++) for (const s of [-1, 1]) cut(s * E.x, z, 1);
    // ----- 木の台 -----
    B(0, -3.15, ZC, W + 2, 0.55, D + 2, "#8a5a34"); B(0, FL, ZC, W + 2.8, 0.25, D + 2.8, "#6f4526"); B(0, -2.8, E.z0 - 0.15, W + 0.6, 2.7, 0.3, "#8a5a34");
    // ----- 机と、作りかけの道具 -----
    for (let i = -12; i <= 12; i++) B(0, FL - 0.6, i * 6, 190, 0.6, 5.94, i % 2 ? "#c79a66" : "#bf9160");
    B(0, FL, 4, 82, 0.06, 62, "#2f6b58"); for (let i = -4; i <= 4; i++) { B(i * 10, FL + 0.06, 4, 0.08, 0.01, 62, "#6fa894"); if (Math.abs(i) < 4) B(0, FL + 0.06, 4 + i * 10, 82, 0.01, 0.08, "#6fa894"); }      // 作業用のマット
    const jar = (x, z, c, open) => { can(x, FL, z, 2.3, 2, "#dfe6ea"); can(x, FL + 0.15, z, 2.34, 1.2, c); if (open) { can(x, FL + 2, z, 1.9, 0.02, c); can(x + 2.7, FL, z + 0.8, 2.1, 0.4, "#f4f1e6"); } else can(x, FL + 2, z, 2.1, 0.55, "#f4f1e6"); };
    const stick = (x, z, a, n, l, y) => { let p = -n.reduce((s, q) => s + q[0], 0) / 2; for (const [w, t, c] of n) { p += w / 2; B(x + Math.cos(a) * p, y == null ? FL + 0.1 : y, z - Math.sin(a) * p, w, t, t * (l || 1), c, a); p += w / 2; } };
    const brush = (x, z, a, c) => stick(x, z, a, [[1.1, 0.34, c], [0.3, 0.42, "#3a3a40"], [1.4, 0.46, "#c3c9d3"], [9, 0.38, "#d8432f"]]);
    jar(29.5, 9, "#cf2b2b", 1); jar(33.5, 12.6, "#2f62b8"); jar(29.2, 14.6, "#e8b81e"); jar(-29.4, 10, "#5fae48", 1); jar(-29.8, 15.4, "#f4f4f0"); brush(-32, 1, 1.25, "#5fae48"); brush(31, 2, 1.8, "#cf2b2b"); brush(13, 24.6, 0.12, "#2f62b8");
    // ニッパー
    for (const s of [-1, 1]) { stick(-13 + s * 0.1, 24.6 + s * 0.8, s * 0.16, [[5.4, 0.7, "#d8432f"], [1.6, 0.6, "#8d95a3"]]); stick(-8.6, 24.6 + s * 0.24, -s * 0.12, [[2.2, 0.5, "#aeb6c2"]]); } can(-10, FL + 0.6, 24.6, 0.8, 0.25, "#59606a");
    // 定規、接着剤、紙やすり、マグカップ
    B(-2, FL, -24, 26, 0.16, 2.6, "#e8dfc0"); for (let i = 0; i < 25; i++) B(-14.4 + i, FL + 0.16, -23.2 - (i % 5 ? 0 : 0.2), 0.08, 0.01, i % 5 ? 0.6 : 1, "#4a4632");
    can(-31, FL, -8, 2.6, 4.6, "#f4f1e6"); can(-31, FL + 1.2, -8, 2.66, 2, "#e8852a"); can(-31, FL + 4.6, -8, 1.1, 1.3, "#e8852a");
    B(32, FL, -4.6, 6, 0.08, 5, "#b98a54", 0.3); B(31.6, FL + 0.08, -4.2, 6, 0.08, 5, "#8a6238", 0.1);
    can(33, FL, -15, 6, 6.6, "#f4f1e6"); can(33, FL + 6.6, -15, 5.2, 0.05, "#4a2c1a"); B(37, FL + 1.4, -15, 2.4, 0.7, 0.8, "#f4f1e6"); B(37, FL + 4.6, -15, 2.4, 0.7, 0.8, "#f4f1e6"); B(37.8, FL + 1.4, -15, 0.7, 3.9, 0.8, "#f4f1e6");
    // これから置く、家と木
    const home = (x, z, c, k, a) => { B(x, FL + 0.06, z, 0.78, 0.65, 0.7, c, a); B(x, FL + 0.71, z, 0.94, 0.13, 0.86, k, a); B(x, FL + 0.84, z, 0.7, 0.12, 0.62, k, a); }, tree = (x, z) => { B(x, FL + 0.06, z, 0.14, 0.4, 0.14, "#6b4a2e"); B(x, FL + 0.4, z, 0.85, 0.5, 0.85, "#4f8f45"); B(x, FL + 0.9, z, 0.55, 0.3, 0.55, "#5fa052"); };
    home(28.2, 5, "#f1e6cf", "#b5493a", 0.4); home(30, 6, "#dfe5e6", "#3f6fa0", 1.1); home(-28.4, 5.4, "#f3dfa9", "#55606c", 0.7); home(4.4, 22.4, "#e9d5c0", "#4a7a68", 0.3); home(6.2, 23.2, "#f1e6cf", "#b5493a", 0.9); tree(28.4, 7); tree(-28, 7.2); tree(-29.6, 6.6); tree(8, 22.6); tree(-4, 23.4); tree(-5.2, 22.8);
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), up = new T.Vector3(0, 1, 0), col = new T.Color(), m = new T.InstancedMesh(G.townTex.geo(T, unit, box), G.townTex.dress(T, new T.MeshStandardMaterial({ roughness: 0.8 }), 3), box.length);
    box.forEach((b, i) => { M4.compose(P.set(b[0], b[1], b[2]), Q.setFromAxisAngle(up, b[7]), S.set(b[3], b[4], b[5])); m.setMatrixAt(i, M4); m.setColorAt(i, col.set(b[6])); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
    // ----- 題名の札：台の前に、少し寝かせて付ける -----
    const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 768; c.height = 128; const g = x.createLinearGradient(0, 0, 768, 128); g.addColorStop(0, "#c9a14a"); g.addColorStop(0.45, "#f3dc94"); g.addColorStop(1, "#b98c38"); x.fillStyle = g; x.fillRect(0, 0, 768, 128); x.strokeStyle = "#6b4a1c"; x.lineWidth = 5; x.strokeRect(10, 10, 748, 108); x.fillStyle = "#3a2712"; x.textBaseline = "middle"; x.textAlign = "left"; x.font = "800 66px 'Hiragino Sans','Yu Gothic','Noto Sans JP',sans-serif"; x.fillText(o.name, 40, 68, 480); x.textAlign = "right"; x.font = "700 34px 'Hiragino Sans','Yu Gothic','Noto Sans JP',sans-serif"; x.fillText("1/150 模型", 730, 70);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const pl = new T.Mesh(new T.PlaneGeometry(9.6, 1.6), new T.MeshStandardMaterial({ map: tx, roughness: 0.45, metalness: 0.25 })); pl.position.set(13.5, -2.42, E.z1 + 0.85); pl.rotation.x = -0.75; pl.receiveShadow = true; scene.add(pl);
  };
  // 台の外へ出る物（電車など）を、ふちで切る
  G.baseClip = (T) => [new T.Plane(new T.Vector3(1, 0, 0), G.BASE.x), new T.Plane(new T.Vector3(-1, 0, 0), G.BASE.x)];
})(window.GAME);
