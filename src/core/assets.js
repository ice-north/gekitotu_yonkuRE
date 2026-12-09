// src/core/assets.js - 画像の読み込みとボディカラー変換
(function (G) {
  const carImgs = [];
  const colored = {};
  const sprites = {};

  function load(src) {
    const img = new Image();
    img.src = src;
    return img;
  }
  function ready(img) { return img && img.complete && img.naturalWidth > 0; }

  // 車は埋め込みデータ（data URL）から読む：file:// で開いてもピクセルを読めるように（立体化に必要）
  G.CARS.forEach((c, i) => carImgs.push(load((G.CAR_IMAGE_DATA && G.CAR_IMAGE_DATA[i]) || c.img)));
  // assets/items は maps/ の画像の緑背景（34,177,76）を透明にしたもの
  const SPRITE_FILES = {
    turbo: "assets/items/turbo.png", oil: "assets/items/oil.png", star: "assets/items/star.png",
    sus: "assets/items/sus.png", gas: "assets/items/gas.png",
    boom: "assets/items/bom.png", boom2: "assets/items/bom2.png",   // 爆発（2コマ）
    rock: "assets/items/rock.png",           // maps/010_iwa.png の外側の黒を透明化
  };
  for (const k in SPRITE_FILES) sprites[k] = load(SPRITE_FILES[k]);

  G.assets = {
    // 色替え済みの車スプライトシート（横2コマ）。未読込なら null
    car(carIdx, colorIdx) {
      const key = carIdx + "_" + colorIdx;
      if (colored[key]) return colored[key];
      const img = carImgs[carIdx];
      if (!ready(img)) return null;
      const cv = document.createElement("canvas");
      cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      const c = cv.getContext("2d");
      const f = G.BODY_COLORS[colorIdx].filter;
      if (f) c.filter = f;
      c.drawImage(img, 0, 0);
      colored[key] = cv;
      return cv;
    },
    // 擬似立体用：車の色付き画像の暗い版（側面。side0=下側・暗い 〜 side2=上側・明るい）／真っ黒（影）
    carShade(carIdx, colorIdx, kind) {
      const key = carIdx + "_" + colorIdx + "_" + kind;
      if (colored[key]) return colored[key];
      const src = this.car(carIdx, colorIdx);
      if (!src) return null;
      const cv = document.createElement("canvas");
      cv.width = src.width; cv.height = src.height;
      const c = cv.getContext("2d");
      c.filter = {
        shadow: "brightness(0)",
        side0: "brightness(0.35) saturate(0.9)",
        side1: "brightness(0.52) saturate(1)",
        side2: "brightness(0.7) saturate(1.1)",
        rim: "brightness(1.7) saturate(0.6)",
      }[kind];
      c.drawImage(src, 0, 0);
      colored[key] = cv;
      return cv;
    },
    sprite(name) { const s = sprites[name]; return ready(s) ? s : null; },
    allLoaded() { return carImgs.every(ready) && Object.values(sprites).every(ready); },
  };
})(window.GAME);
