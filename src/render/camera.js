// src/render/camera.js - 画面ゆれ（着地・大きな衝突・近くの爆発）。HUDは揺らさない
(function (G) {
  let mag = 0, ox = 0, oy = 0;
  G.cam = {
    shake(m) { mag = Math.max(mag, m * G.BODY.shake); },
    update() {
      if (mag > 0.15) {
        ox = (Math.random() * 2 - 1) * mag;
        oy = (Math.random() * 2 - 1) * mag;
        mag *= 0.85;
      } else { mag = 0; ox = 0; oy = 0; }
    },
    reset() { mag = 0; ox = 0; oy = 0; },
    get x() { return Math.round(ox); },
    get y() { return Math.round(oy); },
  };
})(window.GAME);
