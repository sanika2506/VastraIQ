export function wordmark(width: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = width / 4;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(width / 1024, width / 1024);
  ctx.font = '600 191px "Playfair Display", Georgia, serif';
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  const text = "VastraIQ";
  const textWidth = Math.min(765, ctx.measureText(text).width);
  const start = (1024 - textWidth - 195) / 2;
  ctx.fillText(text, start + 195, 187, textWidth);
  ctx.translate(start, 44);
  ctx.scale(7, 7);
  ctx.lineWidth = 1.9;
  ctx.lineCap = "round";
  for (const y of [6, 18]) {
    ctx.beginPath();
    ctx.arc(6, y, 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.stroke(new Path2D("M8.12 8.12L12 12M20 4L8.12 15.88M14.8 14.8L20 20"));
  return canvas;
}
