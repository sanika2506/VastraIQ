import type { Preview } from "./garment-preview";

// Every view uses the same tailoring coordinates and deterministic fabric grain.
export function renderGarment(
  ctx: CanvasRenderingContext2D,
  garment: string,
  p: Preview,
) {
  const c = ctx;
  c.setTransform(c.canvas.width / 300, 0, 0, c.canvas.height / 380, 0, 0);
  c.clearRect(0, 0, 300, 380);
  const festive = [
    "Lehenga",
    "Sherwani",
    "Kurti",
    "Kurta",
    "Salwar suit",
  ].includes(garment);
  const border = festive ? "#f6d59a" : "rgba(255,255,255,.55)";
  const blouse = garment === "Blouse",
    dress = garment === "Dress",
    shirt = garment === "Shirt";
  const suit = garment === "Suit",
    coat = garment === "Sherwani",
    skirt = garment === "Lehenga";
  const trousers = garment === "Trousers",
    set = garment === "Salwar suit";
  const hem = blouse
    ? 174
    : skirt
      ? 137
      : shirt
        ? 257
        : suit
          ? 200
          : coat
            ? 286
            : set
              ? 248
              : dress
                ? 344
                : garment === "Kurta"
                  ? 309
                  : 326;
  const half = blouse
    ? 55
    : shirt
      ? 63
      : suit
        ? 59
        : coat
          ? 74
          : dress
            ? 114
            : skirt
              ? 52
              : set
                ? 70
                : 84;
  const top = blouse ? 84 : shirt ? 52 : 33;
  c.save();
  c.translate(0, top - 33);
  if (blouse || shirt) c.translate(0, blouse ? 12 : 18);
  function line(
    d: string,
    ink: string | CanvasGradient,
    w = 1,
    dash: number[] = [],
  ) {
    c.lineWidth = w;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = ink;
    c.setLineDash(dash);
    c.stroke(new Path2D(d));
    c.setLineDash([]);
  }
  function fill(d: string, color: string | CanvasGradient) {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  }
  const tile = document.createElement("canvas");
  tile.width = tile.height = 96;
  const t = tile.getContext("2d")!;
  // The two directions of a twill catch light at different angles.
  for (let y = 0; y < 96; y += 2) {
    t.fillStyle = "rgba(255,255,255,.053)";
    t.fillRect(0, y, 96, 1);
    for (let x = y % 6; x < 96; x += 6) {
      t.fillStyle = "rgba(0,0,0,.1)";
      t.fillRect(x, y, 2, 1.25);
    }
  }
  const weave = c.createPattern(tile, "repeat")!;
  weave.setTransform(new DOMMatrix().scale(0.44));
  const motif = document.createElement("canvas");
  motif.width = motif.height = 48;
  const m = motif.getContext("2d")!;
  if (p.pattern === "dots") {
    m.fillStyle = "#ffefcd";
    for (const n of [12, 36]) {
      m.beginPath();
      m.arc(n, n, 3.3, 0, Math.PI * 2);
      m.fill();
    }
  }
  if (p.pattern === "stripes") {
    m.fillStyle = "#fff7ea";
    m.fillRect(5, 0, 3, 48);
    m.fillRect(11, 0, 1.4, 48);
    m.fillRect(29, 0, 3, 48);
    m.fillRect(35, 0, 1.4, 48);
  }
  const print = c.createPattern(motif, "repeat")!;
  print.setTransform(new DOMMatrix().scale(0.45));
  function fabric(
    d: string,
    x: number,
    width: number,
    bottom: number,
    flow = 0,
  ) {
    c.save();
    const path = new Path2D(d);
    c.shadowColor = "#27151160";
    c.shadowBlur = 17;
    c.shadowOffsetY = 8;
    c.shadowOffsetX = 3;
    c.fillStyle = p.color;
    c.fill(path);
    c.shadowColor = "transparent";
    c.clip(path);
    if (p.pattern !== "solid") {
      c.globalAlpha = 0.76;
      c.fillStyle = print;
      c.fill(path);
      c.globalAlpha = 1;
    }
    const light = c.createLinearGradient(x, 0, x + width, 0);
    for (const [at, tone] of [
      [0, "#09041188"],
      [0.07, "#0f05112c"],
      [0.19, "#fff6ed49"],
      [0.28, "#ffffff09"],
      [0.38, "#0c041025"],
      [0.53, "#fff6ea23"],
      [0.7, "#00000011"],
      [0.83, "#0b06142b"],
      [0.91, "#fff3e322"],
      [1, "#08000d91"],
    ] as const)
      light.addColorStop(at, tone);
    c.fillStyle = light;
    c.fill(path);
    const level = c.createLinearGradient(0, 30, 0, bottom);
    level.addColorStop(0, "#fffddb33");
    level.addColorStop(0.23, "#ffffff03");
    level.addColorStop(0.48, "#180b1820");
    level.addColorStop(0.63, "#ffffff07");
    level.addColorStop(1, "#0e01151f");
    c.fillStyle = level;
    c.fill(path);
    if (flow) {
      // Narrow ridges at the fitted waist open into wider folds at the hem.
      for (let j = -5; j <= 5; j++) {
        const q = j / 5,
          tip = 150 + q * width * 0.5,
          a = 150 + q * flow;
        const spread = (j % 2 === 0 ? 9 : 5) + Math.abs(q) * 4;
        const start = bottom * 0.41 + 18 * Math.cos(j * 5.7);
        const fold = c.createLinearGradient(tip - spread, 0, tip + spread, 0);
        fold.addColorStop(0, "#15031300");
        fold.addColorStop(0.37, "#1401153d");
        fold.addColorStop(0.65, "#fff5df2c");
        fold.addColorStop(1, "#ffffff00");
        fill(
          "M" +
            a +
            " " +
            start +
            " Q" +
            a +
            " " +
            bottom * 0.73 +
            " " +
            (tip - spread) +
            " " +
            (bottom + 12) +
            " h" +
            2 * spread +
            " Q" +
            a +
            " " +
            bottom * 0.56 +
            " " +
            a +
            " " +
            start,
          fold,
        );
      }
    }
    c.fillStyle = weave;
    c.fill(path);
    c.lineWidth = 1.15;
    c.strokeStyle = "#14071269";
    c.stroke(path);
    c.restore();
  }
  function trim(d: string) {
    line(d, "#25132358", festive ? 4.5 : 1.5);
    line(d, border, festive ? 2.2 : 0.65);
    line(d, "#fffce3a6", 0.75, [1, 2.4]);
  }
  function button(x: number, y: number) {
    const g = c.createRadialGradient(x - 0.65, y - 0.7, 0.15, x, y, 2.45);
    g.addColorStop(0, "#fffbe5");
    g.addColorStop(0.5, festive ? "#e8bd79" : "#776860");
    g.addColorStop(1, "#251515");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, 2.25, 0, 2 * Math.PI);
    c.fill();
  }
  if (trousers || suit || set || coat) {
    if (trousers) {
      c.translate(0, 6);
    }
    const y = trousers ? 28 : 136;
    const cut = set
      ? "M99 136 Q58 241 111 340 L139 340 Q146 318 144 226 Q151 218 156 226 Q154 318 161 340 L189 340 Q242 241 201 136Z"
      : "M101 " +
        y +
        " Q90 " +
        (y + 46) +
        " 95 211 L99 343 L137 343 L150 209 L163 343 L201 343 L205 211 Q210 " +
        (y + 46) +
        " 199 " +
        y +
        "Z";
    fabric(cut, 90, 120, 344, 42);
    line(
      "M118 " + (y + 38) + " L116 338 M182 " + (y + 38) + " L184 338",
      "#ffffff40",
      1.1,
    );
    trim("M90 335H138 M162 335H210");
    if (trousers) {
      fabric("M101 28H199L201 42H99Z", 99, 102, 45);
      line(
        "M148 42V85Q157 82 157 73V42 M126 43L98 72M174 43L202 72",
        "#13092174",
        1,
      );
      button(150, 35);
      c.restore();
      return;
    }
  }
  if (skirt) {
    fabric(
      "M102 144Q73 221 23 320Q150 373 277 320Q227 221 198 144Z",
      23,
      254,
      348,
      41,
    );
    for (const h of [297, 305, 314])
      trim("M12 " + h + "Q150 " + (h + 58) + " 288 " + h);
    line("M36 291Q150 336 264 291", border, 5, [0.5, 6]);
    trim("M103 147Q150 155 197 147");
  }
  if (p.sleeve !== "sleeveless") {
    for (const side of [-1, 1]) {
      c.save();
      if (side === 1) {
        c.translate(300, 0);
        c.scale(-1, 1);
      }
      const length =
        p.sleeve === "short"
          ? 59
          : p.sleeve === "long"
            ? skirt || blouse
              ? 164
              : 187
            : 128;
      c.translate(86, 44);
      c.rotate(0.365);
      const w = length < 70 ? 23 : 17;
      fabric(
        "M0 0Q-22 1 -23 28L-" +
          w +
          " " +
          length +
          "Q0 " +
          (length + 4) +
          " " +
          w +
          " " +
          length +
          "L25 23Z",
        -25,
        50,
        length,
      );
      trim("M-" + w + " " + (length - 5) + "q" + w + " 3 " + 2 * w + " 0");
      if (festive) {
        trim("M-" + w + " " + (length - 13) + "q" + w + " 3 " + 2 * w + " 0");
        line(
          "M-" + w + " " + (length - 9) + "q" + w + " 3 " + 2 * w + " 0",
          border,
          2.3,
          [0.5, 3.2],
        );
      }
      c.restore();
    }
  }
  const neck = {
    round: "Q150 102 178 30",
    square: "L122 61Q122 64 125 64H175Q178 64 178 61V30",
    v: "L150 83L178 30",
    collared: "L150 62L178 30",
  }[p.neckline];
  const neckline = "M122 30" + neck;
  const arm = p.sleeve === "sleeveless" ? "Q94 67 106 83" : "Q81 73 98 93";
  const rightArm =
    p.sleeve === "sleeveless" ? "Q206 67 198 43" : "Q219 73 214 43";
  const base = p.sleeve === "sleeveless" ? 102 : 86;
  const waist = blouse || skirt ? 118 : 140;
  const seam =
    "Q150 " + (hem + (shirt ? 30 : 14)) + " " + (150 + half) + " " + hem;
  const body =
    "M122 30L" +
    base +
    " 43" +
    arm +
    " Q104 113 101 " +
    waist +
    " L" +
    (150 - half) +
    " " +
    hem +
    seam +
    " L199 " +
    waist +
    "Q196 113 " +
    (p.sleeve === "sleeveless" ? 194 : 202) +
    " " +
    (p.sleeve === "sleeveless" ? 83 : 93) +
    rightArm +
    "L178 30";
  const path =
    body +
    " " +
    {
      round: "Q150 102 122 30",
      v: "L150 83L122 30",
      square: "L178 64H122V30",
      collared: "L150 62L122 30",
    }[p.neckline] +
    "Z";
  fabric(path, 150 - half, half * 2, hem, 42);
  // A narrow facing turns under the neckline, casting a soft inner shadow.
  line(neckline, "#20101e5e", 4);
  line(neckline, border, 1.6);
  c.save();
  c.translate(0, -5);
  trim("M" + (150 - half + 1) + " " + hem + seam);
  if (festive) {
    c.translate(0, -6);
    trim(
      "M" +
        (150 - half + 3) +
        " " +
        hem +
        " Q150 " +
        (hem + 14) +
        " " +
        (150 + half - 3) +
        " " +
        hem,
    );
  }
  c.restore();
  if (p.neckline === "collared") {
    fabric("M122 30L126 20L150 57L129 73Z", 122, 28, 70);
    fabric("M178 30L174 20L150 57L171 73Z", 150, 28, 70);
  }
  if (suit) {
    fabric("M119 31L98 61L116 65L106 73L150 146Z", 98, 52, 146);
    fabric("M181 31L202 61L184 65L194 73L150 146Z", 150, 52, 146);
    line("M111 160L134 157M166 157L189 160", "#20142699", 4);
  }
  if (dress || blouse) {
    const y = blouse ? 139 : 145;
    line("M101 " + y + "Q150 " + (y + 8) + " 199 " + y, "#17061646", 9);
    trim("M101 " + y + "Q150 " + (y + 8) + " 199 " + y);
  }
  if (!blouse && !skirt && !dress) {
    const start = suit ? 147 : 85,
      end = shirt || coat || suit ? hem - 13 : 132;
    line(
      "M147 " + (start - 7) + "V" + end + " M153 " + (start - 7) + "V" + end,
      "#21091b62",
      0.9,
    );
    for (let y = start; y < end; y += suit ? 24 : 16) button(150, y);
  }
  c.restore();
}
