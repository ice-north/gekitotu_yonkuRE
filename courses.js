// courses.js - コース定義（6ステージ / ラジコンコース）
// 画面サイズ: 1200x900
// ウェイポイント: { x, y, w(道幅), surface, bridge?(橋の区間), jump?(ジャンプ台) }
//   surface: "road"(舗装), "offroad"(未舗装), "ice"(氷)
//   bridge : その地点から次の地点までが立体交差の「上」を通る
//   jump   : その地点にジャンプ台を置く

// 短縮記法: P(x, y, 道幅, 路面, オプション)
function P(x, y, w, surface, opt) {
  return Object.assign({ x, y, w, surface: surface || "road" }, opt || {});
}

const COURSES = [
  {
    id: 0,
    name: "STARTER",
    description: "広いメインストレートとヘアピン。入門コース。",
    bgColor: "#2b2b31",
    roadColor: "#5c5c66",
    wallColor: "#c03030",
    roadWidth: 130,
    laps: 4,
    waypoints: [
      P(300, 740, 165), P(700, 745, 165), P(950, 720, 150),   // メインストレート（並走できる幅）
      P(1060, 560, 140), P(1045, 380, 130),                   // 右の高速スイーパー
      P(930, 230, 120), P(770, 190, 110),
      P(640, 215, 100), P(600, 410, 95), P(520, 480, 95),     // インフィールドへ切れ込むヘアピン
      P(440, 410, 95), P(425, 225, 100),
      P(300, 180, 110), P(170, 310, 120),
      P(160, 560, 135), P(200, 705, 150),
    ],
  },
  {
    id: 1,
    name: "FIGURE-8",
    description: "8の字の立体交差！橋の上と下ですれ違う。",
    bgColor: "#2b2b31",
    roadColor: "#56565f",
    wallColor: "#c03030",
    roadWidth: 125,
    laps: 4,
    waypoints: [
      P(745, 310, 125),
      P(890, 195, 130), P(1035, 260, 130), P(1075, 450, 120), // 右ループ
      P(1030, 635, 130), P(885, 715, 135),
      P(745, 620, 125), P(600, 455, 120),                     // 橋の下をくぐる（北西へ）
      P(455, 305, 125),
      P(315, 195, 130), P(170, 270, 130), P(130, 450, 120),   // 左ループ
      P(170, 635, 130), P(315, 715, 135),
      P(470, 610, 125, "road", { bridge: true }),             // 橋（北東へ駆け上がる）
      P(600, 455, 125, "road", { bridge: true }),
    ],
  },
  {
    id: 2,
    name: "DIRT RALLY",
    description: "ジャンプ台2つのオフロード。うねる中速コーナー。",
    bgColor: "#52422c",
    roadColor: "#9a7d50",
    wallColor: "#8b6030",
    roadWidth: 130,
    laps: 3,
    waypoints: [
      P(250, 185, 140, "offroad"),
      P(560, 160, 145, "offroad", { jump: true }),            // ジャンプ台①
      P(860, 195, 135, "offroad"), P(1050, 305, 120, "offroad"),
      P(975, 455, 105, "offroad"),                            // 右シケイン
      P(1060, 610, 120, "offroad"), P(900, 745, 140, "offroad"),
      P(600, 715, 150, "offroad", { jump: true }),            // ジャンプ台②
      P(340, 755, 140, "offroad"), P(165, 610, 120, "offroad"),
      P(265, 455, 105, "offroad"),                            // 左シケイン
      P(150, 305, 120, "offroad"),
    ],
  },
  {
    id: 3,
    name: "ICE RINK",
    description: "大きなスイーパーを滑りながら攻める氷のリンク。",
    bgColor: "#5f84a3",
    roadColor: "#d4e8f2",
    wallColor: "#4080b0",
    roadWidth: 150,
    laps: 3,
    waypoints: [
      P(320, 175, 155, "ice"), P(700, 205, 150, "ice"), P(960, 175, 155, "ice"),
      P(1075, 335, 150, "ice"), P(970, 500, 135, "ice"),      // 内側へふくらむスイーパー
      P(1065, 680, 150, "ice"), P(800, 760, 160, "ice"),
      P(500, 715, 150, "ice"), P(255, 760, 155, "ice"),
      P(135, 565, 150, "ice"), P(260, 420, 135, "ice"),
      P(140, 285, 150, "ice"),
    ],
  },
  {
    id: 4,
    name: "TECHNICAL",
    description: "連続シケインとS字。狭いインフィールドが勝負。",
    bgColor: "#2f2f36",
    roadColor: "#63636c",
    wallColor: "#c03030",
    roadWidth: 105,
    laps: 3,
    waypoints: [
      P(230, 165, 150), P(620, 160, 155), P(990, 165, 150),   // 広いバックストレート
      P(1085, 300, 110), P(960, 400, 95), P(1080, 500, 95),   // S字
      P(985, 645, 100), P(820, 760, 110), P(655, 700, 100),
      P(645, 495, 95), P(560, 380, 95), P(465, 480, 95),      // インフィールドのヘアピン
      P(470, 690, 100), P(300, 770, 110),
      P(150, 625, 105), P(255, 470, 95), P(145, 320, 110),    // 左シケイン
    ],
  },
  {
    id: 5,
    name: "FINAL",
    description: "8の字＋ヘアピン＋ジャンプ台＋混在路面の最終決戦！",
    bgColor: "#26262b",
    roadColor: "#55555f",
    wallColor: "#d02020",
    roadWidth: 115,
    laps: 3,
    waypoints: [
      P(760, 320, 120),
      P(900, 175, 120), P(1065, 260, 115, "ice"), P(1080, 460, 110, "ice"),
      P(1035, 680, 120, "offroad"),
      P(860, 755, 130, "offroad", { jump: true }),            // ジャンプ台
      P(760, 615, 115), P(620, 460, 115),                     // 橋の下
      P(480, 320, 115),
      P(355, 170, 115), P(180, 205, 110), P(140, 380, 100, "ice"),
      P(300, 455, 95, "ice"),                                 // ヘアピン気味のキンク
      P(150, 560, 100), P(195, 740, 120, "offroad"), P(375, 755, 120, "offroad"),
      P(485, 605, 120, "road", { bridge: true }),             // 橋
      P(620, 460, 120, "road", { bridge: true }),
    ],
  },
];

// Catmull-Rom spline補間（位置に加えて道幅も補間し、橋・ジャンプの属性を付ける）
function getCoursePoints(course, resolution) {
  const wp = course.waypoints;
  const points = [];
  const n = wp.length;
  const defW = course.roadWidth;
  for (let i = 0; i < n; i++) {
    const p0 = wp[(i - 1 + n) % n];
    const p1 = wp[i];
    const p2 = wp[(i + 1) % n];
    const p3 = wp[(i + 2) % n];
    const w1 = p1.w || defW, w2 = p2.w || defW;
    for (let t = 0; t < resolution; t++) {
      const f = t / resolution;
      const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * f + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * f * f + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * f * f * f);
      const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * f + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * f * f + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * f * f * f);
      points.push({
        x, y,
        w: w1 + (w2 - w1) * f,
        surface: p1.surface,
        bridge: !!p1.bridge,
        jump: !!p1.jump && t < 3,
      });
    }
  }
  return points;
}
