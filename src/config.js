// src/config.js - ゲーム全体の定数
// すべてのモジュールは window.GAME（以下 G）にぶら下げる（file:// でも動く素のJS構成）
window.GAME = {};

(function (G) {
  G.W = 1200;
  G.H = 900;
  G.FPS = 60;

  // FCパレット風カラー
  G.FC = {
    BLACK: "#0f0f0f", DKGRAY: "#303030", GRAY: "#808080", WHITE: "#fcfcfc",
    RED: "#c83028", BLUE: "#0058a8", GREEN: "#00a800", YELLOW: "#f8d800",
    CYAN: "#00e8d8", ORANGE: "#f87818", PINK: "#f878f8",
  };

  // ボディカラー（ベース画像はオレンジ。hue-rotateでの相対値）
  G.BODY_COLORS = [
    { name: "レッド",         filter: "hue-rotate(-45deg) saturate(1.8)",                 color: "#d83030" },
    { name: "オレンジ",       filter: "",                                                 color: "#f87818" },
    { name: "イエロー",       filter: "hue-rotate(25deg) saturate(1.3)",                  color: "#e8b800" },
    { name: "グリーン",       filter: "hue-rotate(85deg) saturate(1.2)",                  color: "#30c048" },
    { name: "ライトグリーン", filter: "hue-rotate(115deg) saturate(0.9) brightness(1.1)", color: "#40d898" },
    { name: "シアン",         filter: "hue-rotate(155deg) saturate(1.1)",                 color: "#20b8c8" },
    { name: "ブルー",         filter: "hue-rotate(195deg) saturate(1.4)",                 color: "#3070e8" },
    { name: "パープル",       filter: "hue-rotate(255deg) saturate(1.3)",                 color: "#9040d8" },
    { name: "うすむらさき",   filter: "hue-rotate(235deg) saturate(0.7) brightness(1.2)", color: "#a890f8" },
    { name: "ピンク",         filter: "hue-rotate(295deg) saturate(1.4)",                 color: "#e860a0" },
  ];

  // ルール（レース × バトル）
  G.RULES = {
    totalCars: 6,             // 1レースの台数（プレイヤー＋CPU）
    maxHp: 100,
    countdown: 180,           // 3・2・1・GO
    startInvincible: 90,      // スタート直後の無敵
    respawnDelay: 180,        // クラッシュから復帰まで（3秒）
    respawnInvincible: 120,   // 復帰直後の無敵
    hitCooldown: 18,          // 同じ相手への連続ダメージ防止
    koCreditTime: 150,        // この時間内に当てた相手がKOを取る
    finishGrace: 30 * 60,     // 1位ゴール後、残りの車がゴールできる猶予
    specialMax: 100,          // スペシャルゲージ最大値
    specialDuration: 90,      // スペシャル（バトルダッシュ）の時間
    itemBoxRespawn: 360,      // アイテムボックスの再出現
    rockRespawn: 900,         // 壊れた岩の復活（15秒）
    dashCooldown: 90,         // タックルの再使用まで（1.5秒）
    dashDuration: 16,         // タックルの勢いが続く時間
    hitStopBig: 4,            // 大きな体当たり（ダメージ18以上）のヒットストップ
    hitStopKO: 12,            // KOのヒットストップ
    maxHitDamage: 35,         // 1発の体当たりダメージの上限（一撃KOを防ぐ。スターは除く）
  };

  // 得点：レース順位pt ＋ KOボーナス
  G.RACE_POINTS = [10, 7, 5, 3, 2, 1];
  G.KO_POINTS = 2;

  G.COURSE_RES = 20;          // ウェイポイント1区間あたりの補間点数
  G.ROAD_SCALE = 1.7;         // 道幅の倍率（コースデータの w にかける。狭い所は重ならないよう自動で細くなる）
  G.ROAD_SCALE_LAYOUT = 1.35; // コースの配置（マットに収める縮め方）を決めるときの道幅倍率
  G.LANE_MAX = 200;           // 走路の最大幅（となりの区間との間は枠1本まで広がる）
  G.FAR_RATIO = 2.2;          // 道のりが直線距離のこの倍より長い2点は「別の区間」として枠で仕切る
  G.FRAME = 12;               // 枠の太さの半分（走路の縁から外側へ）
  G.SPEED_SCALE = 0.6;        // 全体のスピード倍率（最高速・加速にかける）

  // 擬似立体（見た目だけ。ルールには影響しない）
  G.BODY = {
    scale: 0.75,        // マシンの大きさ（見た目と当たり判定）
    layers: 7,          // 車体の厚み（側面レイヤーの枚数）
    layerStep: 22 / 7,  // レイヤー1枚あたりの高さ(px)。7枚で22px＝ドット半マス×22段なので、前後・左右・高さが同じ縮尺（立方体）になる
    roll: 18,           // 旋回の横Gで車体が外側へ傾く量
    pitch: 3,           // 加減速で前後に傾く量
    stiff: 0.17,        // サスペンションの硬さ（大きいほど速く戻る）
    damp: 0.16,         // 減衰（小さいほど何度も揺れ戻す）
    maxRoll: 5.5, maxPitch: 4, maxHeave: 9,
    rough: { offroad: 0.55, ice: 0.25, road: 0.08 },   // 路面の凸凹による小刻みな揺れ
    jumpHeight: 0.32,   // 滞空フレーム数 × この値 ＝ 最高到達点(px)
    shake: 1,           // 画面ゆれの倍率（0で無効）
  };
})(window.GAME);
