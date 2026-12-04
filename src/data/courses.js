// src/data/courses.js - コース定義（ラジコンコース × バトル）
// waypoints : 中心線。{ x, y, w(道幅), surface, bridge?(次の点まで橋の上), jump?(ジャンプ台) }
// items     : アイテムボックスの列。at=ウェイポイント番号（小数で区間の途中）、lanes=横位置(-1〜1)
// rocks     : 岩（障害物）。at=ウェイポイント番号、lat=横位置(-1〜1)
(function (G) {
  function P(x, y, w, surface, opt) {
    return Object.assign({ x, y, w, surface: surface || "road" }, opt || {});
  }
  const ROW3 = [-0.55, 0, 0.55];
  const ROW2 = [-0.4, 0.4];

  G.COURSES = [
    {
      name: "STARTER",
      description: "広いメインストレートとヘアピン。入門コース。",
      features: ["ストレート", "ヘアピン"],
      bgColor: "#2b2b31", roadColor: "#5c5c66",
      laps: 3,
      waypoints: [
        P(300, 740, 165), P(700, 745, 165), P(950, 720, 150),
        P(1060, 560, 140), P(1045, 380, 130),
        P(930, 230, 120), P(770, 190, 110),
        P(640, 215, 100), P(600, 410, 95), P(520, 480, 95),
        P(440, 410, 95), P(425, 225, 100),
        P(300, 180, 110), P(170, 310, 120),
        P(160, 560, 135), P(200, 705, 150),
      ],
      items: [{ at: 1.0, lanes: ROW3 }, { at: 12.6, lanes: ROW2 }],
      rocks: [{ at: 4.5, lat: 0.5 }, { at: 14.5, lat: -0.45 }],
    },
    {
      name: "FIGURE-8",
      description: "8の字の立体交差！橋の上と下ですれ違う。",
      features: ["立体交差"],
      bgColor: "#2b2b31", roadColor: "#56565f",
      laps: 3,
      waypoints: [
        P(745, 310, 125),
        P(890, 195, 130), P(1035, 260, 130), P(1075, 450, 120),
        P(1030, 635, 130), P(885, 715, 135),
        P(745, 620, 125), P(600, 455, 120),
        P(455, 305, 125),
        P(315, 195, 130), P(170, 270, 130), P(130, 450, 120),
        P(170, 635, 130), P(315, 715, 135),
        P(470, 610, 125, "road", { bridge: true }),
        P(600, 455, 125, "road", { bridge: true }),
      ],
      items: [{ at: 3.0, lanes: ROW3 }, { at: 11.0, lanes: ROW3 }],
      rocks: [{ at: 4.6, lat: 0.45 }, { at: 12.6, lat: -0.45 }],
    },
    {
      name: "DIRT RALLY",
      description: "ジャンプ台2つのオフロード。うねる中速コーナー。",
      features: ["ジャンプ台", "オフロード"],
      bgColor: "#52422c", roadColor: "#9a7d50",
      laps: 3,
      waypoints: [
        P(250, 185, 140, "offroad"),
        P(560, 160, 145, "offroad", { jump: true }),
        P(860, 195, 135, "offroad"), P(1050, 305, 120, "offroad"),
        P(975, 455, 105, "offroad"),
        P(1060, 610, 120, "offroad"), P(900, 745, 140, "offroad"),
        P(600, 715, 150, "offroad", { jump: true }),
        P(340, 755, 140, "offroad"), P(165, 610, 120, "offroad"),
        P(265, 455, 105, "offroad"),
        P(150, 305, 120, "offroad"),
      ],
      items: [{ at: 2.4, lanes: ROW3 }, { at: 8.4, lanes: ROW3 }],
      rocks: [{ at: 5.6, lat: 0.45 }, { at: 11.4, lat: -0.45 }, { at: 0.5, lat: 0.5 }],
    },
    {
      name: "ICE RINK",
      description: "大きなスイーパーを滑りながら攻める氷のリンク。",
      features: ["氷", "スイーパー"],
      bgColor: "#5f84a3", roadColor: "#d4e8f2",
      laps: 3,
      waypoints: [
        P(320, 175, 155, "ice"), P(700, 205, 150, "ice"), P(960, 175, 155, "ice"),
        P(1075, 335, 150, "ice"), P(970, 500, 135, "ice"),
        P(1065, 680, 150, "ice"), P(800, 760, 160, "ice"),
        P(500, 715, 150, "ice"), P(255, 760, 155, "ice"),
        P(135, 565, 150, "ice"), P(260, 420, 135, "ice"),
        P(140, 285, 150, "ice"),
      ],
      items: [{ at: 1.0, lanes: ROW3 }, { at: 7.0, lanes: ROW3 }],
      rocks: [{ at: 4.0, lat: -0.4 }, { at: 10.0, lat: 0.4 }],
    },
    {
      name: "TECHNICAL",
      description: "連続シケインとS字。狭いインフィールドが勝負。",
      features: ["シケイン", "S字"],
      bgColor: "#2f2f36", roadColor: "#63636c",
      laps: 3,
      waypoints: [
        P(230, 165, 150), P(620, 160, 155), P(990, 165, 150),
        P(1085, 300, 110), P(960, 400, 95), P(1080, 500, 95),
        P(985, 645, 100), P(820, 760, 110), P(655, 700, 100),
        P(645, 495, 95), P(560, 380, 95), P(465, 480, 95),
        P(470, 690, 100), P(300, 770, 110),
        P(150, 625, 105), P(255, 470, 95), P(145, 320, 110),
      ],
      items: [{ at: 1.0, lanes: ROW3 }, { at: 13.0, lanes: ROW2 }],
      rocks: [{ at: 7.5, lat: 0.45 }, { at: 2.0, lat: -0.5 }],
    },
    {
      name: "FINAL",
      description: "8の字＋ヘアピン＋ジャンプ台＋混在路面の最終決戦！",
      features: ["立体交差", "ジャンプ台", "混在路面"],
      bgColor: "#26262b", roadColor: "#55555f",
      laps: 3,
      waypoints: [
        P(760, 320, 120),
        P(900, 175, 120), P(1065, 260, 115, "ice"), P(1080, 460, 110, "ice"),
        P(1035, 680, 120, "offroad"),
        P(860, 755, 130, "offroad", { jump: true }),
        P(760, 615, 115), P(620, 460, 115),
        P(480, 320, 115),
        P(355, 170, 115), P(180, 205, 110), P(140, 380, 100, "ice"),
        P(300, 455, 95, "ice"),
        P(150, 560, 100), P(195, 740, 120, "offroad"), P(375, 755, 120, "offroad"),
        P(485, 605, 120, "road", { bridge: true }),
        P(620, 460, 120, "road", { bridge: true }),
      ],
      items: [{ at: 1.0, lanes: ROW3 }, { at: 15.0, lanes: ROW3 }],
      rocks: [{ at: 3.5, lat: 0.45 }, { at: 9.5, lat: -0.45 }],
    },
  ];
})(window.GAME);
