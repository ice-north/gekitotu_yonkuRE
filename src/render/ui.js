// src/render/ui.js - FC風の文字・ウィンドウ描画
// 英字=Press Start 2P、日本語=DotGothic16
(function (G) {
  const EN = "'Press Start 2P', monospace";
  const JP = "'DotGothic16', sans-serif";
  const hasJp = (t) => /[぀-ヿ一-龯！-～]/.test(t);

  function font(text, size) {
    return hasJp(text) ? `${size}px ${JP}` : `${Math.floor(size * 0.7)}px ${EN}`;
  }

  G.ui = {
    text(ctx, text, x, y, color, size, align) {
      text = String(text);
      ctx.font = font(text, size || 16);
      ctx.textAlign = align || "left";
      ctx.fillStyle = color || G.FC.WHITE;
      ctx.fillText(text, x, y);
    },
    shadowText(ctx, text, x, y, color, size, align) {
      text = String(text);
      ctx.font = font(text, size || 16);
      ctx.textAlign = align || "left";
      ctx.fillStyle = G.FC.BLACK;
      ctx.fillText(text, x + 2, y + 2);
      ctx.fillStyle = color || G.FC.WHITE;
      ctx.fillText(text, x, y);
    },
    window(ctx, x, y, w, h, border, fill) {
      ctx.fillStyle = fill || G.FC.BLACK;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = border || G.FC.WHITE;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    },
    bar(ctx, x, y, w, h, ratio, color, back) {
      ctx.fillStyle = back || G.FC.DKGRAY;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
      ctx.strokeStyle = G.FC.WHITE;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    },
    // 背景（暗い紺＋スキャンライン）
    backdrop(ctx) {
      ctx.fillStyle = "#0a0a12";
      ctx.fillRect(0, 0, G.W, G.H);
      ctx.fillStyle = "rgba(255,255,255,0.025)";
      for (let y = 0; y < G.H; y += 3) ctx.fillRect(0, y, G.W, 1);
    },
    header(ctx, title, color) {
      const g = ctx.createLinearGradient(0, 0, G.W, 0);
      g.addColorStop(0, "#1a1a2e"); g.addColorStop(0.5, "#16213e"); g.addColorStop(1, "#1a1a2e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, G.W, 60);
      ctx.fillStyle = color || G.FC.CYAN;
      ctx.fillRect(0, 59, G.W, 2);
      G.ui.shadowText(ctx, title, G.W / 2, 42, color || G.FC.CYAN, 28, "center");
    },
    footer(ctx, text) {
      ctx.fillStyle = "#0a0a12";
      ctx.fillRect(0, G.H - 40, G.W, 40);
      G.ui.text(ctx, text, G.W / 2, G.H - 15, "#808090", 13, "center");
    },
    // 車スプライト1コマを描く（中心基準）
    carSprite(ctx, carIdx, colorIdx, x, y, scale, frame, angle) {
      const img = G.assets.car(carIdx, colorIdx);
      if (!img) return;
      const fw = img.width / 2, fh = img.height;
      ctx.save();
      ctx.translate(x, y);
      if (angle) ctx.rotate(angle);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, (frame || 0) * fw, 0, fw, fh, -fw * scale / 2, -fh * scale / 2, fw * scale, fh * scale);
      ctx.restore();
    },
  };
})(window.GAME);
