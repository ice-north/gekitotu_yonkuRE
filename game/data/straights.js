// game/data/straights.js - 直線レースのコース。輪ではなく、端から端までの一本道（会場ごとに1本）
//   track.js では def.drag がある道を、まっすぐな1本の道として作る。at は、道の始まりからの長さ（メートル）
//   LINE＝スタート線の位置  TAIL＝ゴールの先の、止まるための道
//   lay の書き方：「スタートからの距離:仕掛け…」。仕掛けは 種類＋車線（a〜e。a＝左のはし、e＝右のはし。2文字なら、そのあいだ全部）
//     + 加速パネル（青い矢印）   * 充電パネル（緑の＋）   ~ 走りにくい路面（soft で指定）   ^ 1車線の踏み切り台
//     J 道いっぱいの台形ジャンプ（数字＝高さ）   B 波板   o コーンなどの壊せる小物の列
(function (G) {
  const LINE = 16, TAIL = 62, W = 14.6, half = W / 2, step = 2.75, wide = 1.28, C = "abcde";
  G.DRAG = { line: LINE, tail: TAIL, pad: 0.8, cell: 24, start: 50 };      // pad＝加速の秒数 cell＝充電の量 start＝はじめのバッテリー
  const parse = (d) => {
    const f = [], props = []; for (const w of d.lay.split(" ").filter(Boolean)) {
      const [m, body] = w.split(":"), at = LINE + +m; for (const q of body.split(",")) {
        const t = q[0], l = C.indexOf(q[1]), r = C.indexOf(q[2] || q[1]), lane = { l0: ((l - 2) * step - wide) / half, l1: ((r - 2) * step + wide) / half };
        if (t === "+") f.push(Object.assign({ type: "pad", at, len: 3.4, t: G.DRAG.pad }, lane)); else if (t === "*") f.push(Object.assign({ type: "pad", at, len: 3.4, cell: G.DRAG.cell }, lane));
        else if (t === "~") f.push(Object.assign({ type: "surf", at, len: 13, to: d.soft }, lane)); else if (t === "^") f.push(Object.assign({ type: "table", at, up: 5, flat: 2.5, down: 6, h: 1.15 }, lane));
        else if (t === "J") f.push({ type: "table", at, up: 5.4, flat: 4, down: 8, h: +q.slice(1) }); else if (t === "B") f.push({ type: "bumps", at, len: 12, h: 0.13, wave: 2.4 }); else if (t === "o") props.push({ at, n: 5, gap: 2.6, lat: (l - 2) * step / half, kind: d.prop || "cone" });
      }
    } return { features: f, props };
  };
  const S = [
    ["garden", "けやき通り一直線", 430, "ゆるい上り下りと、大きなジャンプ", { surf: "dirt", edge: "grass", soft: "mud", prop: "can", hill: [[0, 0], [130, 0], [200, 2.6], [250, 2.6], [330, 0]], lay: "38:+b,*d 72:+a,+e,~c 108:*c 140:J1.4 182:+b,*e 222:+d,~ab 262:*a,+c 300:^b,^d 338:+a,*c,+e 384:+b,+d" }],
    ["gym", "体育館ダッシュ", 420, "加速パネルがいちばん多い、短い勝負", { surf: "carpet", edge: "wood", soft: "wood", prop: "cup", lay: "34:+c 66:+a,*c,+e 102:+b,+d 138:*a,*e,oc 172:J1.3 212:+c,*e 248:+a,+e 284:*b,+d 320:+b,oc 356:+a,*c,+e 390:+c" }],
    ["beach", "海岸通りストレート", 480, "よこ風の中を、海ぞいにまっすぐ", { surf: "asphalt", edge: "sand", soft: "sand", sea: -34, wind: [210, 60, 7], lay: "40:+d,*b 78:+a,~cd 118:*e,+c 156:+b,+e 200:*c 238:+a,+d 282:J1.6 326:*b,+e 364:~bc,+a,*d 404:+c,oe 444:+b,+d" }],
    ["snow", "雪原まっしぐら", 420, "すべる氷の帯に、パネルが置いてある", { surf: "snow", edge: "deep", soft: "ice", prop: "snowman", lay: "40:+b,+d 80:~bd,*c 116:+a,*e 152:J1.3 196:~ab,+a,+d 236:*c 272:+b,*e 308:~cd,+d,*b 346:+a,+c 384:+e,*c" }],
    ["room", "ろうかの大直線", 420, "畳とふろしきの上を、つっ走る", { surf: "wood", edge: "tatami", soft: "tatami", prop: "cup", lay: "36:+c,*a 72:+e,oc 106:*b,+d 144:+a,+c 180:J1.2 222:*d,+b 258:+e,*c 296:^a,^e,+c 336:+b,*d 376:+a,+d" }],
    ["site", "ほそう前の一本道", 450, "ぬかるみをよけるか、つっ切るか", { surf: "dirt", edge: "mud", soft: "mud", hill: [[0, 0], [90, 0], [150, 1.8], [220, 1.8], [270, 0]], lay: "40:+a,*d 76:~bc,+d 114:*b,+e 154:B 184:+c,*a 224:~cd,*e,+a 266:J1.6 312:+b,+d 350:~ab,*c,+e 392:+a,*d 424:+c" }],
    ["roof", "夜のビル風ストレート", 440, "ビル風におされながら、ネオンの中へ", { surf: "concrete", edge: "steel", soft: "steel", wind: [150, 50, 6], lay: "36:+b,+d 72:*c 108:+a,*e 148:+c 186:*b,+e 226:J1.4 270:+a,*c,+e 308:oc,+b 344:*d,+a 382:+c,*e 416:+b,+d" }],
    ["festival", "参道いっきがけ", 420, "ちょうちんの下を、鳥居へ向かって", { surf: "stone", edge: "dirt", soft: "dirt", lay: "38:+d,*b 74:+a,~cd 110:*e,+c 150:J1.2 192:+b,+e 228:*c 262:+a,*d 300:B 330:+c,*a 366:+e,+b 396:*d,+c" }],
    ["mountain", "峠の一気下り", 500, "ずっと下り坂。スピードが、どんどん乗る", { surf: "dirt", edge: "grass", soft: "mud", prop: "can", steep: 2.6, hill: [[0, 11], [50, 11], [180, 6.5], [230, 6.5], [340, 2], [390, 2], [460, 0]], lay: "44:+c,*a 84:*e,+b 124:+d,~ab 168:*c 206:J1.6 256:+a,*d 296:~cd,+e,*b 336:+c 372:J1.5 418:*a,+d 462:+b,+e" }],
    ["stadium", "メインスタンド前", 460, "大観衆の前で、まっすぐ勝負", { surf: "dirt", edge: "sand", soft: "sand", lay: "36:+a,+e 70:*c 104:+b,*d 142:J1.5 188:+e,*a 226:~bd,+a,*e 266:+c 300:J1.5 346:*b,+d 384:+a,*c,+e 426:+b,+d" }],
    ["arcade", "商店街シャッター前", 420, "お店の前を、右へ左へ", { surf: "stone", edge: "concrete", soft: "wood", prop: "can", lay: "34:+b,*e 68:+d,oc 102:*a,+c 140:+e,*b 178:J1.1 220:+a,*d 256:+c,oe 292:*b,+e 330:+a,+d 368:*c 394:+b,+d" }],
    ["park", "パレード通り", 440, "むかしパレードが通った、長い道", { surf: "concrete", edge: "grass", soft: "grass", lay: "38:+c,*e 76:~ab,+d,*c 116:+a,+e 154:*b 192:J1.5 236:+d,*a 272:~cd,+b,*e 312:+c 348:*b,+e 390:+a,*c,+e" }],
    ["pier", "岸壁ストレート", 480, "鉄板の帯は、速いけれど、よくすべる", { surf: "concrete", edge: "steel", soft: "steel", sea: -30, lay: "40:+a,*c 78:~de,+d 118:*b,+e 158:+c 196:J1.6 242:~ab,+a,*d 284:+e,*c 322:+b 358:J1.4 404:*a,+d 444:+c,+e" }],
    ["base", "土手の一本道", 400, "ひみつ基地の前の、草のはえた土手", { surf: "dirt", edge: "grass", soft: "grass", prop: "can", lay: "36:+b,*d 72:~cd,+a 108:*c,+e 146:J1.2 188:+d,*b 226:+a,~bc 264:*e,+c 302:B 332:+b,+d 366:*a,+c" }],
  ];
  G.STRAIGHTS = S.map(([v, name, L, tip, o]) => {
    const { features, props } = parse(o); if (o.wind) features.push({ type: "wind", at: LINE + o.wind[0], len: o.wind[1], x: 0, z: o.wind[2] });
    return { id: "st_" + v, drag: L, name, tip: `${L}m。${tip}`, venue: v, laps: 1, surf: o.surf, edge: o.edge, runoff: 1.6, sea: o.sea, width: W, hill: o.hill, steep: o.steep, features, props, crates: [], pts: [] };
  }); G.straightOf = (v) => "st_" + v;
  // 直線は、逆走なし。雨の日の水たまりは、何も置いていない車線に、少しだけ
  G.dragRain = (d) => { let sd = 23; for (const c of d.id) sd = (sd * 31 + c.charCodeAt(0)) % 9973; const r = () => (sd = (sd * 16807 + 11) % 2147483647) / 2147483647, add = []; for (let k = 0; k < 200 && add.length < 5; k++) { const at = LINE + 30 + r() * (d.drag - 60), len = 7 + r() * 4; if (d.features.some(f => at + len > f.at - 8 && at < f.at + (f.len || 20) + 5) || add.some(f => Math.abs(f.at - at) < 45)) continue; const c = (Math.floor(r() * 5) - 2) * step; add.push({ type: "surf", at, len, to: "puddle", rain: 1, l0: Math.max(-1, (c - 1.7) / half), l1: Math.min(1, (c + 1.7) / half) }); } return add; };
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
