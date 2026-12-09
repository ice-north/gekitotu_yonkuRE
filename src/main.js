// src/main.js - 起動
(function (G) {
  // 参加URL（?room=コード）で開いたら、マシンを選んでそのまま部屋へ
  const room = new URLSearchParams(location.search).get("room");
  if (room) {
    G.session.mode = "online";
    G.session.autoJoin = room.toUpperCase().slice(0, 4);
    G.scene.go("carSelect", { player: 0 });
  } else G.scene.go("title");
  G.start();
})(window.GAME);
