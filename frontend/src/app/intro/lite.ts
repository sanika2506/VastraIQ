import { wordmark } from "./brand";

// A small 2D alternative for phones, data saver and devices without WebGL 2.
export function lite(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const brand = wordmark(512);
  function resize() {
    const dpr = Math.min(
      devicePixelRatio,
      1.4,
      960 / Math.max(innerHeight, innerWidth),
    );
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
  }
  function render(time: number) {
    const w = canvas.width,
      h = canvas.height;
    ctx.fillStyle = "#070407";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) {
      const pos = Math.min(1, (time - i * 0.024) * 0.92);
      if (pos < 0) continue;
      const x = pos * w;
      ctx.lineWidth = i === 0 ? 1.6 : 0.76;
      ctx.strokeStyle = ["#ffd682", "#b24933", "#973b43", "#f9c68e", "#437b76"][
        i % 5
      ];
      const path = new Path2D();
      for (let f = 0; f <= x; f += 4) {
        const u = f / w;
        const y =
          h *
          (0.52 +
            0.087 * Math.sin(u * 5.7 - time * 2.4 + 0.069 * i) +
            0.042 * Math.cos(u * 9.5 + time * 1.67 + i * 0.081));
        path.lineTo(f, y);
      }
      ctx.stroke(path);
    }
    const rise = Math.min(1.4, Math.max(0, (time - 1.21) * 1.44));
    const out = Math.max(0, time - 3.5) * 1.46;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-1, h + 1);
    ctx.bezierCurveTo(
      0,
      h * (1.3 - rise),
      w * 0.5,
      h * (1.27 - rise),
      w,
      h * (1.48 - rise),
    );
    ctx.lineTo(w, h);
    ctx.fillStyle = "#581426";
    ctx.fill();
    ctx.restore();
    const grad = ctx.createLinearGradient(0, 0, w, h * 0.4);
    for (let i = 0; i <= 14; i++)
      grad.addColorStop(
        i / 14,
        ["#280714", "#620f24", "#891c39", "#580e21", "#3f0a19"][i % 5],
      );
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) {
      const x = i / 50;
      ctx.lineTo(
        x * w,
        (1.2 - rise + 0.066 * Math.sin(x * 4.5 - time * 3)) * h,
      );
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fillStyle = grad;
    ctx.fill();
    const size = Math.min(w * 1.01, h * 0.85);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, Math.max(0, time - 2.13) * w * 1.08, h);
    ctx.clip();
    ctx.drawImage(brand, (w - size) / 2, (h - size / 4) / 2, size, size / 4);
    ctx.restore();
    if (out > 0) {
      const points = ["0% 0%", "100% 0%"];
      for (let j = 24; j >= 0; j--) {
        const u = j / 24;
        points.push(
          100 * u +
            "% " +
            (106 - 112 * out + 5 * Math.sin(4 * u + time * 3)) +
            "%",
        );
      }
      canvas.style.clipPath = "polygon(" + points.join(",") + ")";
    }
  }
  return {
    render,
    resize,
    release() {
      canvas.style.clipPath = "";
    },
  };
}
