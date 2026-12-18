import { wordmark } from "./brand";

// A single strand becomes a weave, crossing the wordmark before the portrait appears.
export function lite(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const brand = wordmark(640);
  const w = canvas.width,
    h = canvas.height;
  const colors = ["#f7c55e", "#f5dfb0", "#d99027", "#dc7080", "#eeac8f"];
  const render = (time: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    const lift = Math.max(0, (time - 0.61) / 0.39);
    const hem = h * (1.12 - 1.3 * lift * lift);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, hem);
    ctx.bezierCurveTo(
      w * 0.34,
      hem - h * 0.27,
      w * 0.67,
      hem + h * 0.26,
      w,
      hem - h * 0.08,
    );
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = "#202f4c";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i++) {
      const progress = Math.min(1, (time - i * 0.012) * 3.8);
      if (progress <= 0) continue;
      const y = h * (0.68 + i * 0.005);
      ctx.beginPath();
      ctx.lineWidth = i === 0 ? 4 : 1.5;
      ctx.strokeStyle = colors[i % colors.length];
      for (let x = 0; x <= progress * w; x += 4) {
        const u = x / w;
        ctx.lineTo(
          x,
          y +
            h *
              (0.058 * Math.sin(u * 6 - time * 4 + 0.12 * i) +
                0.034 * Math.cos(u * 10 + time * 2 + 0.08 * i)),
        );
      }
      ctx.stroke();
    }
    const opening = Math.max(0, Math.min(1, (time - 0.12) * 3.8));
    ctx.beginPath();
    ctx.rect(0, 0, w * opening, h);
    ctx.clip();
    ctx.drawImage(brand, w * 0.14, h * 0.36, w * 0.72, h * 0.18);
    ctx.restore();
  };
  return { render };
}
