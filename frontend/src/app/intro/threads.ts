// Project pleats on an elliptical cross-section. Only draw the facing half
// so the strands on the back of the skirt don't show through the front.
const { sin, cos, PI } = Math;
function gown(ctx: CanvasRenderingContext2D, time: number, turn: number) {
  const { width: w, height: h } = ctx.canvas;
  const size = Math.min(w / 1.05, h);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h * 0.06);
  ctx.scale(size, size);
  const sweep = sin(turn * 1.7 + time * 0.6);
  const light = ctx.createLinearGradient(-0.38, 0, 0.38, 0);
  ["#fd8497", "#ffdc97", "#fff7e9", "#fba18c", "#ffe4b3", "#fd779c"].forEach(
    (v, i) => light.addColorStop(i / 5, v),
  );
  ctx.strokeStyle = light;
  const rows = 52;
  const cols = 80;
  const paths = Array.from({ length: cols + 1 }, () => new Path2D());
  for (let i = 0; i <= rows; i++) {
    const skirt = Math.max(0, (i - 15) / (rows - 15));
    const bodice = Math.min(1, i / 15);
    const hem = skirt ** 2;
    const radius =
      0.076 +
      0.319 * skirt ** 1.32 +
      0.045 * (1 - bodice) +
      0.02 * sin(bodice * PI * 2);
    const row = new Path2D();
    for (let j = 0; j <= cols; j++) {
      const a = PI * (j / cols - 0.5);
      const angle = a + 0.14 * cos(a) * sin(time * 0.75 + turn * 2 + i * 0.075);
      const fold = sin(25 * angle + turn * 5 + time * 0.65 + skirt * 2);
      const r = radius * (1 + (0.028 + skirt * 0.06) * fold);
      const x = r * sin(angle) + sweep * hem * 0.066;
      const neckline = 0.094 * (1 - Math.abs(sin(angle))) ** 2;
      const y =
        0.231 * bodice +
        0.58 * skirt +
        neckline * (1 - bodice) +
        cos(angle) * (0.015 + 0.06 * hem) +
        hem * (fold * 0.012 + sin(a * 3 + time * 0.85 + turn * 3) * 0.032);
      row.lineTo(x, y);
      paths[j].lineTo(x, y);
    }
    ctx.globalAlpha = [0, 14, 15, 16, 50, 52].includes(i) ? 1 : 0.25;
    ctx.lineWidth = ctx.globalAlpha === 1 ? 0.003 : 0.00135;
    ctx.stroke(row);
  }
  paths.forEach((p, i) => {
    ctx.lineWidth = i % 5 === 0 ? 0.0026 : 0.0014;
    ctx.globalAlpha = 0.62 + 0.36 * cos(i * 0.39 + turn * 5 + time * 0.65);
    ctx.stroke(p);
  });
  ctx.restore();
}

export function threadScene() {
  const sky = document.querySelector<HTMLCanvasElement>(".silk-sky")!;
  const context = sky.getContext("2d");
  const dress = document.querySelector<HTMLCanvasElement>(".runway canvas");
  const atelier = dress?.getContext("2d");
  const stage = dress?.parentElement;
  let x = 0.5,
    y = 0.5,
    tx = x,
    ty = y,
    time = 0,
    last = 0,
    scroll = 0;
  let visible = false;
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  if (stage) visibility.observe(stage);
  const resize = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const canvas = target as HTMLCanvasElement;
      const dpr = Math.min(
        devicePixelRatio,
        canvas === sky ? 1.25 : 2,
        1800 / Math.max(contentRect.width, contentRect.height),
      );
      canvas.width = Math.round(contentRect.width * dpr);
      canvas.height = Math.round(contentRect.height * dpr);
    }
  });
  resize.observe(sky);
  if (dress) resize.observe(dress);
  function follow(e: PointerEvent) {
    if (e.pointerType === "touch") return;
    tx = e.clientX / innerWidth;
    ty = e.clientY / innerHeight;
  }
  window.addEventListener("pointermove", follow, { passive: true });
  function render(seconds: number) {
    if (document.hidden || seconds - last < 1 / 36) return;
    time += Math.min(0.06, seconds - last);
    last = seconds;
    x += (tx - x) * 0.105;
    y += (ty - y) * 0.105;
    scroll += (scrollY / innerHeight - scroll) * 0.16;
    if (atelier && visible && stage) {
      const box = stage.getBoundingClientRect();
      gown(
        atelier,
        time,
        ((innerHeight - box.top) / (innerHeight + box.height)) * 3 +
          (x - 0.5) * 0.75,
      );
    }
    if (!context) return;
    const { width: w, height: h } = sky;
    context.clearRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) {
      const phase = time * (0.47 + k * 0.09) + k * 2 + scroll * (k + 1) * 0.92;
      const tint = context.createLinearGradient(0, 0, w, 0);
      const colors = [
        ["#ae466d", "#fff6c7", "#9a3c83"],
        ["#473a9a", "#ffaf90", "#f75176"],
        ["#216692", "#ffffe0", "#665dee"],
      ][k];
      colors.forEach((c, i) => tint.addColorStop(i / 2, c));
      context.strokeStyle = tint;
      for (let j = 0; j < 38; j++) {
        const t = j / 37;
        const depth = sin(phase * 0.65 + t * 2.5);
        const curve = (s: number) =>
          h *
          (0.13 +
            k * 0.32 +
            0.18 * t +
            0.15 * sin(5 * s + phase + t * 1.8) +
            0.105 * cos(8 * s - phase * 0.74 + t * 2) +
            0.17 * depth * (y - 0.5) +
            0.2 * (x - 0.5) * cos(s * 5 + phase));
        context.beginPath();
        // Two long Bézier spans share a tangent at the centre.
        const mid = curve(0.5),
          slope = (curve(0.51) - curve(0.49)) * 8;
        context.moveTo(-2, curve(0));
        context.bezierCurveTo(
          w * 0.16,
          curve(0.16),
          w * 0.34,
          mid - slope,
          w * 0.5,
          mid,
        );
        context.bezierCurveTo(
          w * 0.66,
          mid + slope,
          w * 0.84,
          curve(0.84),
          w + 2,
          curve(1),
        );
        context.lineWidth = j % 12 === 0 ? 1.65 : 0.85;
        context.globalAlpha = 0.22 + 0.36 * (1 - t) + 0.19 * depth;
        context.stroke();
      }
    }
    context.fillStyle = "#fff8d6";
    for (let i = 1; i <= 85; i++) {
      const px = w * ((i * 0.61803 + time * 0.013 + x * 0.045) % 1);
      const py =
        h *
        ((i * 0.387 +
          10 +
          sin(time * 0.4 + i) * 0.05 -
          ((scroll * 0.08) % 1) +
          y * 0.06) %
          1);
      const r = 1.5 + 1.42 * sin(time * 1.5 + i);
      context.globalAlpha = r * 0.32;
      context.fillRect(px - r, py - 0.65, r * 2, 1.3);
      context.fillRect(px - 0.65, py - r, 1.3, r * 2);
    }
  }
  return {
    render,
    dispose() {
      visibility.disconnect();
      resize.disconnect();
      window.removeEventListener("pointermove", follow);
      context?.clearRect(0, 0, sky.width, sky.height);
      atelier?.clearRect(0, 0, atelier.canvas.width, atelier.canvas.height);
    },
  };
}
