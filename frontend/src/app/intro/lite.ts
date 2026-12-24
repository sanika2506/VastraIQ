import { wordmark } from "./brand";

// Paint the warp once, then drape it in narrow strips so the grain follows the hem.
export function lite(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  const visible =
    Math.min(1, canvas.clientWidth / Math.max(1, canvas.clientHeight)) || 1;
  const silk = document.createElement("canvas");
  silk.width = w;
  silk.height = h;
  const loom = silk.getContext("2d")!;
  const satin = loom.createLinearGradient(0, 0, w, 0);
  const stops = [
    "#420a23",
    "#9b2148",
    "#f28a84",
    "#a6264d",
    "#390a20",
    "#6a1030",
    "#cd455d",
    "#ec7b76",
    "#5a0d26",
    "#270718",
    "#981436",
    "#e27074",
    "#a02545",
    "#3e0c27",
    "#912644",
  ];
  stops.forEach((color, i) =>
    satin.addColorStop(i / (stops.length - 1), color),
  );
  loom.fillStyle = satin;
  loom.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 2) {
    loom.fillStyle =
      "rgba(255,210,160," + (0.035 + 0.05 * Math.cos(3.4 * i)) + ")";
    loom.fillRect(i, 0, 1, h);
    loom.fillStyle = "#26000a14";
    loom.fillRect(0, i, w, 1);
  }
  const gold = loom.createLinearGradient(0, 0, w, 0);
  ["#a25e28", "#ffedb3", "#b36428", "#fff1bf", "#b67a39", "#ffefa7"].forEach(
    (s, i) => gold.addColorStop(i / 5, s),
  );
  loom.strokeStyle = gold;
  for (const y of [h - 46, h - 41, h - 10, h - 5]) {
    loom.lineWidth = 2;
    loom.beginPath();
    loom.moveTo(0, y);
    loom.lineTo(w, y);
    loom.stroke();
  }
  for (let x = 0; x < w; x += 24) {
    loom.beginPath();
    loom.moveTo(x, h - 25);
    loom.lineTo(x + 12, h - 37);
    loom.lineTo(x + 24, h - 25);
    loom.lineTo(x + 12, h - 14);
    loom.closePath();
    loom.stroke();
  }
  const brand = wordmark(640);
  const ink = brand.getContext("2d")!;
  ink.globalCompositeOperation = "source-in";
  ink.fillStyle = gold;
  ink.fillRect(0, 0, 640, 160);
  const ease = (x: number) => {
    const v = Math.max(0, Math.min(1, x));
    return v * v * (3 - 2 * v);
  };
  const render = (time: number) => {
    const lift = ease((time - 0.54) / 0.46);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(0, -lift * (h + 60));
    for (let i = 0; i < w; i += 2) {
      const offset =
        20 * Math.sin(i * 0.011 + time * 4) +
        13 * Math.sin(i * 0.023 - time * 3);
      ctx.drawImage(silk, i, 0, 2, h, i, offset - 42, 2, h + 43);
    }
    const shade = ctx.createRadialGradient(
      0.47 * w,
      h * 0.46,
      0,
      0.5 * w,
      h * 0.5,
      w * 0.72,
    );
    shade.addColorStop(0, "#22001140");
    shade.addColorStop(1, "#18000dd9");
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h + 50);
    ctx.globalCompositeOperation = "source-over";
    const x = w * (1.32 * ease(time / 0.68) - 0.16);
    const y = (u: number) =>
      h * 0.61 + 12 * Math.sin(u * 0.014) + 5 * Math.sin(u * 0.023);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, Math.max(0, x + 22), h);
    ctx.clip();
    ctx.shadowColor = "#2c0619";
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(
      brand,
      (0.5 - 0.43 * visible) * w,
      (0.45 - 0.1075 * visible) * h,
      0.86 * w * visible,
      0.215 * h * visible,
    );
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 4]);
    ctx.beginPath();
    for (let i = 0; i < x; i += 2) ctx.lineTo(i, y(i));
    ctx.stroke();
    ctx.restore();
    ctx.translate(x, y(x));
    ctx.rotate(Math.atan(y(x + 1) - y(x)) - 0.22);
    const steel = ctx.createLinearGradient(0, -5, 0, 5);
    ["#6d472b", "#fff", "#e1ba88", "#673015"].forEach((s, i) =>
      steel.addColorStop(i / 3, s),
    );
    ctx.fillStyle = steel;
    ctx.shadowColor = "#120410";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 7;
    ctx.fill(
      new Path2D(
        "M-9 0Q-9 -5 2 -5L82 -3L121 0L82 3L2 5Q-9 5 -9 0M-3 -1.6H13V1.6H-3Z",
      ),
      "evenodd",
    );
    ctx.restore();
  };
  return { render };
}
