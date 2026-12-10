// src/data/voxelProfiles.js - マシンごとの立体の形の指定（src/render/voxel.js が使う）
// モデルはタミヤのミニ四駆（レーサーミニ四駆Jr.／ダッシュシリーズ）。どれもバギー系の車体で、
// 後輪が大きく、運転席のキャノピーは中ほど、リアウイングはステー（柱）で浮いている——という共通の形を土台に、
// 車ごとの特徴（キャノピーの位置・ウイングの高さや一体型か・ダンパーの飾り など）を足していく。
// 座標はドット絵の1マス単位：x 0〜17（左→右）、y 0〜20（前→後ろ）。高さは 0（地面）〜1（いちばん高い）
//   type      : "onroad"（低い・小径タイヤ）／"buggy"（車高が高い・後輪が大径）
//   frontTire / rearTire : タイヤの高さ（省略でタイプの値）
//   body      : 自動の3段の高さ { edge, mid, center, bottom } を上書き
//   canopy    : "auto"（中央の黒か白のかたまりを探す）または [x0,y0,x1,y1]。canopyTop / canopyBase で高さ
//   parts     : 範囲ごとの上書き { r:[x0,y0,x1,y1], top, bot, sym（左右対称に）, dome（楕円の盛り上がり）, base,
//               only（"dark"=黒 / "light"=白・灰 / "color"=色 / "bright"=黒以外）, max（高いほうを採用） }
(function (G) {
  // バギーの共通の形（車ごとの指定はこの上に重ねる）
  //   wing     : false（なし）／ "stays"（2本のステーで浮く・既定）／ "center"（中央1本のT字）／
  //              "edge"（左右の翼端板が車体の横とつながる）／ "flush"（車体と一体の低いスポイラー）
  //   wingTop / wingBot : ウイングの上面・下面の高さ。 shocks : 車体の上に立つダンパーの飾り [[x,y], ...]（左右対称）
  //   driver   : オープンコックピットのドライバーのヘルメット [x0,y0,x1,y1]（高く丸く）
  function buggy(o) {
    o = o || {};
    const wing = o.wing == null ? "stays" : o.wing;
    const wt = o.wingTop != null ? o.wingTop : 0.9, wb = o.wingBot != null ? o.wingBot : 0.78;
    const parts = [
      { r: [4, 1, 13, 2], top: o.noseTop || 0.46 },                       // 低いノーズ
      { r: [5, 13, 12, 15], top: 0.6 },                                   // ギアボックス・モーターの出っぱり
    ];
    if (wing === "flush") parts.push({ r: [3, 16, 14, 19], top: o.wingTop || 0.68 });
    else if (wing) {
      parts.push({ r: [3, 16, 14, 19], top: wt, bot: wb });             // 浮いたリアウイング（薄い板）
      if (wing === "stays") parts.push({ r: [6, 17, 6, 18], top: wb + 0.02, bot: 0.3, sym: true });
      if (wing === "center") parts.push({ r: [8, 16, 9, 18], top: wb + 0.02, bot: 0.3 });
      if (wing === "edge") parts.push({ r: [3, 16, 4, 19], top: wt, bot: 0.3, sym: true });
    }
    for (const [x, y] of o.shocks || []) parts.push({ r: [x, y, x, y], top: o.shockTop || 0.95, sym: true });
    if (o.driver) parts.push({ r: o.driver, dome: true, top: 1.0, base: 0.8 });
    return {
      type: o.type || "buggy",
      body: Object.assign({ edge: 0.46, mid: 0.64, center: 0.8 }, o.body || {}),
      canopy: o.driver ? null : (o.canopy || "auto"), canopyTop: o.canopyTop, canopyBase: o.canopyBase, canopyArea: o.canopyArea,
      frontTire: o.frontTire, rearTire: o.rearTire,
      parts: parts.concat(o.parts || []),
    };
  }

  // 同じ形を使う車（金メッキ版など）
  const THUNDER_SHOT = buggy({ wing: "flush", wingTop: 0.66, frontTire: 0.58, body: { edge: 0.52, mid: 0.7, center: 0.82 } });
  const SUPER_DRAGON = buggy({ wing: "flush", wingTop: 0.72, canopyArea: [5, 5, 12, 13], body: { mid: 0.6, center: 0.72 } });
  const FIRE_DRAGON = buggy({ wing: false, canopyArea: [5, 2, 12, 9],
    parts: [{ r: [3, 16, 14, 19], top: 0.6 }, { r: [3, 17, 4, 19], top: 0.9, sym: true }] });      // 尾の左右に反り上がる角
  const THUNDER_DRAGON = buggy({ wing: "flush", wingTop: 0.6, canopyArea: [5, 2, 12, 10], canopyTop: 0.78, canopyBase: 0.66,
    noseTop: 0.38, body: { edge: 0.4, mid: 0.54, center: 0.64 } });

  G.VOXEL_PROFILES = {
    // ブーメランJr.：低いくさび形のノーズ→中ほどのキャノピー→ステーで浮いたウイング
    0: buggy(),
    // フォックスJr.：低くなめらか。キャノピーも低め、太い後輪の上にウイング
    1: buggy({ canopyTop: 0.88, body: { mid: 0.6, center: 0.74 } }),
    // ファルコンJr.：このグループでいちばん平たい
    2: buggy({ canopyTop: 0.82, body: { edge: 0.42, mid: 0.56, center: 0.68 } }),
    // スーパーセイバーJr.：丸く低い車体、ウイングは低め
    3: buggy({ wingTop: 0.8, wingBot: 0.7, body: { mid: 0.6, center: 0.74 } }),
    // サンダーショットJr.：ごつい箱型。大きく曲がったキャノピーがいちばん高く、スポイラーは小さく一体型。前後のタイヤがほぼ同じ
    4: THUNDER_SHOT,
    // スーパードラゴンJr.：竜の頭のような細い車体、中ほどのバブルキャノピー、ウイングはなく尾が少し反り上がる
    5: SUPER_DRAGON,
    // ファイヤードラゴンJr.：キャノピーが前寄り、尾が左右に分かれた「竜の角」のフィン（ウイングなし）
    6: FIRE_DRAGON,
    // サンダードラゴンJr.：3台でいちばん低く平たいくさび形。前半分をおおう平たい大きなキャノピー、ウイングなし
    7: THUNDER_DRAGON,
    // ダッシュ1号 皇帝：張り出したサイドポンツーン、キャノピーの上にエアインテーク、大型ウイング
    8: buggy({ wingTop: 0.96, wingBot: 0.8, parts: [{ r: [8, 9, 9, 10], top: 0.92, max: true }] }),
    // ダッシュ2号 太陽：装甲車のようなごつい箱型。3面窓の四角いキャブの横に縦のフィン、ウイングなし
    9: buggy({ wing: "flush", wingTop: 0.62, canopyTop: 0.92, canopyBase: 0.82, noseTop: 0.52,
      body: { edge: 0.54, mid: 0.68, center: 0.74 }, parts: [{ r: [5, 7, 5, 9], top: 0.95, sym: true }] }),
    // ダッシュ3号 流星：前寄りのキャノピー、その後ろの大きな丸いエアインテークがいちばん高い、小さな一体型スポイラー
    10: buggy({ wing: "flush", wingTop: 0.64, canopyArea: [5, 2, 12, 8],
      parts: [{ r: [6, 9, 11, 13], dome: true, top: 1.0, base: 0.7, max: true }] }),
    // ダッシュ4号 弾丸：ロングノーズ・ショートデッキのスポーツカー。キャビンは後ろ寄りで低め、テールに低いスポイラー
    11: buggy({ type: "onroad", wingTop: 0.66, wingBot: 0.58, canopyArea: [5, 6, 12, 14], canopyTop: 0.78, canopyBase: 0.64,
      body: { edge: 0.38, mid: 0.52, center: 0.6 }, noseTop: 0.42 }),
    // ダッシュ5号 ダンシングドール：直線的なエアロ。コックピットの後ろのダクトファンがいちばん高い、縦のフィン、リアウイング
    12: buggy({ type: "onroad", wingTop: 0.82, wingBot: 0.7, canopyArea: [5, 2, 12, 8],
      parts: [{ r: [6, 9, 11, 13], dome: true, top: 1.0, base: 0.72, max: true }, { r: [4, 2, 4, 3], top: 0.8, sym: true }] }),
    // ドラゴンSP1〜3：ドラゴン3台の金メッキ版（懸賞品）と見て、形はもとの車と同じ
    13: SUPER_DRAGON, 14: FIRE_DRAGON, 15: THUNDER_DRAGON,
    // サンダーSP：サンダーショットJr.の金メッキ版と見て、形は同じ
    16: THUNDER_SHOT,
    // アバンテSP：アバンテJr.の特別仕上げ。オンロード（スリックタイヤ）、クリアのバブルキャノピー、
    //   サイドのフィンで支えた大きなリアウイング（下にすき間）
    17: buggy({ type: "onroad", wing: "edge", wingTop: 0.92, wingBot: 0.78, canopyTop: 0.9 }),
    // ホットショットJr.：屋根つきの丸いキャブが中ほどで高い。前後にダンパーの飾り、大きなウイング
    18: buggy({ canopyTop: 1.0, canopyBase: 0.72, shocks: [[5, 3]], wingTop: 0.94, wingBot: 0.8 }),
    // ホーネットJr.：細いバスタブ型。オープンコックピットでドライバーのヘルメットが高い、細く低いノーズ
    19: buggy({ driver: [7, 4, 10, 6], body: { edge: 0.42, mid: 0.56, center: 0.64 }, noseTop: 0.4 }),
    // ビッグウイッグJr.：キャブの後ろに屋根のエアインテーク、ウイングの翼端板が車体の横とつながる
    20: buggy({ wing: "edge", parts: [{ r: [8, 14, 9, 14], top: 0.9, max: true }] }),
    // グラスホッパーIIJr.：ホーネットに近い。オープンコックピットのドライバーとロールバー
    21: buggy({ driver: [7, 6, 10, 9], body: { edge: 0.42, mid: 0.58, center: 0.66 } }),
    // ライジングバード：いちばん背が高い。中央1本のステーに高いT字ウイング、後ろのデッキに小さなフィン
    22: buggy({ wing: "center", wingTop: 1.0, wingBot: 0.88, body: { mid: 0.68, center: 0.84 },
      parts: [{ r: [5, 15, 5, 15], top: 0.8, sym: true }] }),
    // バンキッシュJr.：F1風に低く平たい。鋭く短いノーズ、平たいキャノピーの後ろに2つのインテーク、低いスポイラー
    23: buggy({ wing: "flush", wingTop: 0.64, canopyTop: 0.78, noseTop: 0.4, body: { edge: 0.4, mid: 0.54, center: 0.66 },
      parts: [{ r: [6, 11, 6, 12], top: 0.78, sym: true }] }),
    // セイントドラゴンJr.：流れるようなエアロボディ、ウイングは尾に溶け込む
    24: buggy({ wing: "flush", wingTop: 0.74, body: { mid: 0.62, center: 0.76 } }),
    // テラスコーチャーJr.：低くて幅広、後ろに浮いたウイング
    25: buggy({ body: { edge: 0.44, mid: 0.6, center: 0.72 } }),
  };
})(window.GAME);
