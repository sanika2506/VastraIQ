import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { T } from "./client";
import { renderGarment } from "./fabric-render";
import { garmentLabel } from "./labels";
import {
  ZoomIn,
  ZoomOut,
  Palette,
  Check,
  RotateCcw,
  RotateCw,
  Box,
  Pause,
  Play,
  Shirt,
} from "lucide-react";
import type { createViewer } from "./garment-model";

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

const tones = [
  "#0b6969",
  "#872341",
  "#493d82",
  "#ce6a43",
  "#dcac53",
  "#304965",
  "#27262d",
  "#efdcc2",
];
const outlines = {
  round: "M4 10L14 5Q23 32 32 5L42 10",
  v: "M4 10L14 5L23 23L32 5L42 10",
  square: "M4 10L14 5V20H32V5L42 10",
  collared: "M4 10L15 4L23 17L31 4L42 10M15 4L13 20L23 17L33 20L31 4",
  sleeveless: "M15 4L11 5Q16 13 10 16V26H36V16Q30 13 35 5L31 4Q23 15 15 4Z",
  short:
    "M15 4L9 6L3 14L10 18L13 14V26H33V14L36 18L43 14L37 6L31 4Q23 15 15 4Z",
  "three-quarter":
    "M15 4L9 6L2 20L9 23L13 14V26H33V14L37 23L44 20L37 6L31 4Q23 15 15 4Z",
  long: "M15 4L9 6L1 26L8 28L13 14V26H33V14L38 28L45 26L37 6L31 4Q23 15 15 4Z",
};

export function PreviewFields({
  active,
  garment,
  preview,
  onChange,
  t,
}: {
  active: boolean;
  garment: string;
  preview: Preview;
  onChange: (p: Preview) => void;
  t: T;
}) {
  const [zoom, setZoom] = useState(false);
  const [spatial, setSpatial] = useState(true);
  const [unsupported, setUnsupported] = useState(false);
  const is3D = active && spatial && !unsupported;
  const groups = [
    {
      field: "neckline",
      label: t("Neckline", "गले का आकार", "गळ्याचा आकार"),
      items: [
        ["round", t("Round", "गोल", "गोल")],
        ["v", t("V-neck", "वी गला", "व्ही गळा")],
        ["square", t("Square", "चौकोर", "चौकोनी")],
        ["collared", t("Collared", "कॉलर", "कॉलर")],
      ],
    },
    {
      field: "sleeve",
      label: t("Sleeve", "बांह", "बाही"),
      items: [
        ["sleeveless", t("Sleeveless", "बिना बांह", "बिनबाहीचे")],
        ["short", t("Short", "छोटी", "लहान")],
        ["three-quarter", t("¾ length", "तीन चौथाई", "पाऊण")],
        ["long", t("Long", "लंबी", "लांब")],
      ],
    },
    {
      field: "pattern",
      label: t("Pattern", "नमूना", "नक्षी"),
      items: [
        ["solid", t("Solid", "सादा", "साधे")],
        ["stripes", t("Stripes", "धारियां", "पट्टे")],
        ["dots", t("Dots", "बिंदु", "ठिपके")],
      ],
    },
  ] as const;
  return (
    <fieldset className="studio-controls">
      <legend className="visually-hidden">
        {t("Garment preview", "परिधान का चित्र", "पोशाखाचे चित्र")}
      </legend>
      <div className="sketch-stage" data-zoom={zoom} data-spatial={is3D}>
        {is3D ? (
          <ModelView
            garment={garment}
            preview={preview}
            t={t}
            onError={setUnsupported}
          />
        ) : (
          <div className="sketch-frame">
            <GarmentPreview
              key={
                garment + preview.neckline + preview.sleeve + preview.pattern
              }
              garment={garment}
              preview={preview}
              t={t}
            />
          </div>
        )}
        <div className="sketch-meta">
          <div className="sketch-mode">
            <button
              type="button"
              aria-pressed={!is3D}
              onClick={() => setSpatial(false)}
            >
              <Shirt size={15} aria-hidden="true" />
              2D
            </button>
            <button
              type="button"
              aria-pressed={is3D}
              onClick={() => {
                setUnsupported(false);
                setSpatial(true);
              }}
            >
              <Box size={15} aria-hidden="true" />
              3D
            </button>
          </div>
          <button
            type="button"
            aria-pressed={zoom}
            aria-label={t("Zoom preview", "ज़ूम करें", "मोठे करा")}
            onClick={() => setZoom((v) => !v)}
          >
            {zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
          </button>
        </div>
        {unsupported && (
          <div className="sketch-fallback" role="status">
            {t(
              "3D unavailable · Showing 2D",
              "3D उपलब्ध नहीं · 2D दृश्य",
              "3D उपलब्ध नाही · 2D दृश्य",
            )}
          </div>
        )}
        <div className="sketch-signature">
          {garmentLabel(garment, t)} <i /> {preview.color.toUpperCase()}
        </div>
      </div>
      <div className="options">
        <div className="choice-set">
          <div className="choice-title">
            <span>01</span>
            {t("Colour", "रंग", "रंग")}
          </div>
          <div className="dyes">
            {tones.map((tone) => (
              <button
                key={tone}
                className="dye"
                type="button"
                style={{ backgroundColor: tone }}
                aria-label={t("Colour", "रंग", "रंग") + " " + tone}
                aria-pressed={preview.color.toLowerCase() === tone}
                onClick={() => onChange({ ...preview, color: tone })}
              >
                {preview.color.toLowerCase() === tone && <Check size={16} />}
              </button>
            ))}
            <label className="custom-dye">
              <Palette size={19} />
              <input
                type="color"
                aria-label={t("Custom colour", "अपना रंग", "स्वतःचा रंग")}
                value={preview.color}
                onChange={(e) =>
                  onChange({ ...preview, color: e.target.value })
                }
              />
            </label>
          </div>
        </div>
        {groups
          .filter((g) => garment !== "Trousers" || g.field === "pattern")
          .map(({ field, label, items }, i) => (
            <div
              className="choice-set"
              key={field}
              role="group"
              aria-label={label}
            >
              <div className="choice-title">
                <span>0{i + 2}</span>
                {label}
              </div>
              <div className="style-picks">
                {items.map(([value, name]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={preview[field] === value}
                    onClick={() => onChange({ ...preview, [field]: value })}
                  >
                    {value in outlines ? (
                      <svg aria-hidden="true" viewBox="0 0 46 32">
                        <path d={outlines[value as keyof typeof outlines]} />
                      </svg>
                    ) : (
                      <i
                        className={"textile " + value}
                        style={{ backgroundColor: preview.color }}
                      />
                    )}
                    {name}
                  </button>
                ))}
              </div>
            </div>
          ))}
      </div>
    </fieldset>
  );
}

function ModelView({
  garment,
  preview,
  t,
  onError,
}: {
  garment: string;
  preview: Preview;
  t: T;
  onError: (failed: boolean) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof createViewer> | null>(null);
  const drag = useRef<{ x: number; angle: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [angle, setAngle] = useState(-21);
  const [spin, setSpin] = useState(false);
  const front = t("Front view", "सामने", "समोरून");
  const rotate = t("Drag to rotate", "घुमाने के लिए खींचें", "फिरवण्यासाठी ओढा");
  useEffect(() => {
    const node = canvas.current!;
    let disposed = false;
    const fallback = () => {
      if (!disposed) onError(true);
    };
    node.addEventListener("webglcontextlost", fallback);
    void import("./garment-model")
      .then(({ createViewer }) => {
        if (disposed) return;
        viewer.current = createViewer(node);
        setReady(true);
      })
      .catch(fallback);
    return () => {
      disposed = true;
      node.removeEventListener("webglcontextlost", fallback);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [onError]);
  useEffect(() => {
    if (ready) viewer.current?.update(garment, preview);
  }, [ready, garment, preview]);
  useEffect(() => {
    if (ready) viewer.current?.turn(angle);
  }, [ready, angle]);
  useEffect(() => {
    if (!spin || !ready) return;
    let last = performance.now();
    function animate(now: number) {
      const dt = Math.min(80, now - last);
      last = now;
      setAngle((a) => (a + dt * 0.04) % 360);
      frame = requestAnimationFrame(animate);
    }
    let frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [spin, ready]);
  function turn(next: number) {
    setSpin(false);
    setAngle(next % 360);
  }
  return (
    <>
      <div className="sketch-frame">
        <canvas
          ref={canvas}
          role="img"
          tabIndex={0}
          data-ready={ready}
          aria-label={garmentLabel(garment, t) + " · 3D · " + rotate}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, angle };
            setSpin(false);
          }}
          onPointerMove={(e) => {
            if (
              !drag.current ||
              !e.currentTarget.hasPointerCapture(e.pointerId)
            )
              return;
            turn(drag.current.angle + (e.clientX - drag.current.x) * 0.85);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
            e.preventDefault();
            turn(
              e.key === "Home" ? 0 : angle + (e.key === "ArrowLeft" ? -15 : 15),
            );
          }}
        />
      </div>
      {!ready && (
        <div className="sketch-loading" role="status">
          {t("Loading 3D…", "3D लोड हो रहा है…", "3D लोड होत आहे…")}
        </div>
      )}
      <div className="turntable" role="group" aria-label={rotate}>
        <button
          type="button"
          onClick={() => turn(angle - 45)}
          aria-label={t("Rotate left", "बाएँ घुमाएँ", "डावीकडे फिरवा")}
        >
          <RotateCcw size={16} />
        </button>
        <button
          type="button"
          onClick={() => turn(0)}
          aria-label={front}
          title={front}
        >
          {(Math.round(angle) + 360) % 360}°
        </button>
        <button
          type="button"
          onClick={() => turn(angle + 45)}
          aria-label={t("Rotate right", "दाएँ घुमाएँ", "उजवीकडे फिरवा")}
        >
          <RotateCw size={16} />
        </button>
        <button
          type="button"
          aria-label={t("Auto rotate", "अपने आप घुमाएँ", "आपोआप फिरवा")}
          aria-pressed={spin}
          onClick={() => setSpin((v) => !v)}
        >
          {spin ? <Pause size={16} /> : <Play size={16} />}
        </button>
      </div>
    </>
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
    if (ctx && preview) renderGarment(ctx, garment, preview);
  }, [garment, preview]);
  const label = t("Garment preview", "परिधान का चित्र", "पोशाखाचे चित्र");
  if (preview) {
    return (
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        width={600}
        height={760}
        style={{
          display: "block",
          maxWidth: "100%",
          height: "auto",
          width: 224,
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
