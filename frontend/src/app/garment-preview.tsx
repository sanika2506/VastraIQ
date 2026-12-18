import { useEffect, useRef } from "react";
import Image from "next/image";
import type { T } from "./client";

export type Preview = {
  color: string;
  neckline: "round" | "v" | "square" | "collared";
  sleeve: "sleeveless" | "short" | "three-quarter" | "long";
  pattern: "solid" | "stripes" | "dots";
};

export const defaultPreview: Preview = {
  color: "#493d82",
  neckline: "round",
  sleeve: "short",
  pattern: "solid",
};

const trouserShape = "M70 56 H154 L176 238 H126 L112 133 L98 238 H48 Z";
const skirtShape = "M83 122 H141 L177 238 H47 Z";
const hems = new Map<string, [number, number]>([
  ["Kurti", [207, 157]],
  ["Kurta", [214, 151]],
  ["Blouse", [123, 145]],
  ["Shirt", [161, 154]],
  ["Dress", [234, 178]],
  ["Lehenga", [116, 142]],
  ["Salwar suit", [173, 151]],
]);
const sleeves = {
  sleeveless: [[157, 66]],
  short: [
    [169, 62],
    [188, 92],
    [162, 107],
    [152, 91],
  ],
  "three-quarter": [
    [167, 59],
    [190, 134],
    [166, 143],
    [151, 87],
  ],
  long: [
    [167, 59],
    [195, 167],
    [171, 175],
    [151, 87],
  ],
};
const necklines = {
  round: "Q136 71 112 74 Q88 71 88 35",
  v: "L112 79 L88 35",
  square: "V65 H88 V35",
  collared: "L112 58 L88 35",
};

function drawPreview(
  ctx: CanvasRenderingContext2D,
  garment: string,
  preview: Preview,
) {
  function paint(path: Path2D) {
    ctx.fillStyle = preview.color;
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = "#ffffff75";
    if (preview.pattern === "stripes") {
      for (let x = 5; x < 224; x += 14) ctx.fillRect(x, 0, 3, 256);
    }
    if (preview.pattern === "dots") {
      for (let y = 42; y < 246; y += 12) {
        for (let x = 6; x < 224; x += 12) {
          ctx.beginPath();
          ctx.arc(x + (y % 24 ? 6 : 0), y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    ctx.strokeStyle = "#342b30";
    ctx.lineWidth = 1.5;
    ctx.stroke(path);
  }

  ctx.clearRect(0, 0, 224, 256);
  if (garment === "Trousers") {
    paint(new Path2D(trouserShape));
    return;
  }

  if (garment === "Lehenga") paint(new Path2D(skirtShape));
  if (garment === "Salwar suit") {
    const lowerHalf = new Path2D();
    lowerHalf.addPath(
      new Path2D(trouserShape),
      new DOMMatrix([0.68, 0, 0, 0.7, 36, 69]),
    );
    paint(lowerHalf);
  }
  const [hem, right] = hems.get(garment) ?? [207, 157];
  const points = sleeves[preview.sleeve];
  const leftArm = points.map(([x, y]) => `L${224 - x} ${y}`).join(" ");
  const rightArm = [...points]
    .reverse()
    .map(([x, y]) => `L${x} ${y}`)
    .join(" ");
  const body = new Path2D(
    `M88 35 L67 45 ${leftArm} L74 ${hem - 40} L${224 - right} ${hem}
      Q112 ${hem + 7} ${right} ${hem} L150 ${hem - 40} ${rightArm}
      L157 45 L136 35 ${necklines[preview.neckline]} Z`,
  );
  paint(body);
  if (preview.neckline === "collared") {
    const collar = new Path2D("M88 35 L91 69 L112 58 L133 69 L136 35");
    ctx.stroke(collar);
  }
}

export function PreviewFields({
  garment,
  preview,
  onChange,
  t,
}: {
  garment: string;
  preview: Preview;
  onChange: (preview: Preview) => void;
  t: T;
}) {
  return (
    <fieldset>
      <legend>{t("Garment preview", "परिधान का चित्र", "पोशाखाचे चित्र")}</legend>
      <GarmentPreview garment={garment} preview={preview} t={t} />
      <div className="grid">
        <label>
          {t("Colour", "रंग", "रंग")}
          <input
            type="color"
            style={{ width: 70 }}
            value={preview.color}
            onChange={(e) => onChange({ ...preview, color: e.target.value })}
          />
        </label>
        {garment !== "Trousers" && (
          <>
            <label>
              {t("Neckline", "गले का आकार", "गळ्याचा आकार")}
              <select
                value={preview.neckline}
                onChange={(e) =>
                  onChange({
                    ...preview,
                    neckline: e.target.value as Preview["neckline"],
                  })
                }
              >
                <option value="round">{t("Round", "गोल", "गोल")}</option>
                <option value="v">{t("V-neck", "वी गला", "व्ही गळा")}</option>
                <option value="square">{t("Square", "चौकोर", "चौकोनी")}</option>
                <option value="collared">
                  {t("Collared", "कॉलर वाला", "कॉलर असलेला")}
                </option>
              </select>
            </label>
            <label>
              {t("Sleeve", "बांह", "बाही")}
              <select
                value={preview.sleeve}
                onChange={(e) =>
                  onChange({
                    ...preview,
                    sleeve: e.target.value as Preview["sleeve"],
                  })
                }
              >
                <option value="sleeveless">
                  {t("Sleeveless", "बिना बांह", "बिनबाहीचे")}
                </option>
                <option value="short">{t("Short", "छोटी", "लहान")}</option>
                <option value="three-quarter">
                  {t("Three-quarter", "तीन-चौथाई", "तीन-चतुर्थांश")}
                </option>
                <option value="long">{t("Long", "लंबी", "लांब")}</option>
              </select>
            </label>
          </>
        )}
        <label>
          {t("Pattern", "नमूना", "नक्षी")}
          <select
            value={preview.pattern}
            onChange={(e) =>
              onChange({
                ...preview,
                pattern: e.target.value as Preview["pattern"],
              })
            }
          >
            <option value="solid">{t("Solid", "सादा", "साधे")}</option>
            <option value="stripes">{t("Stripes", "धारियां", "पट्टे")}</option>
            <option value="dots">{t("Dots", "बिंदु", "ठिपके")}</option>
          </select>
        </label>
      </div>
    </fieldset>
  );
}

export function GarmentPreview({
  garment,
  preview,
  image,
  t,
}: {
  garment: string;
  preview?: Preview | null;
  image?: string;
  t: T;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx && preview) drawPreview(ctx, garment, preview);
  }, [garment, preview]);
  const label = t("Garment preview", "परिधान का चित्र", "पोशाखाचे चित्र");
  if (preview) {
    return (
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        width={224}
        height={256}
        style={{
          display: "block",
          maxWidth: "100%",
          height: "auto",
          background: "#fff8f3",
          borderRadius: 12,
        }}
      />
    );
  }
  return image ? (
    <Image
      src={image}
      unoptimized
      width={300}
      height={300}
      style={{ maxWidth: "100%", objectFit: "contain" }}
      alt={label}
    />
  ) : null;
}
