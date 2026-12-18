import { useState, useEffect } from "react";
import { api, type T } from "./client";
type Plan = {
  length: number;
  method: string;
  utilization: number;
  rects: { x: number; y: number; w: number; h: number }[];
};
type Result = {
  id: string;
  fabric: { width: number; length: number };
  ms: number;
  remaining: number;
  savings: number;
  baseline: Plan;
  best: Plan;
};
export default function Cutting({ t }: { t: T }) {
  const [rows, R] = useState([0, 1]),
    [saved, S] = useState<Result[]>([]),
    [result, Z] = useState<Result>(),
    [status, M] = useState(""),
    [active, A] = useState(0);
  useEffect(() => {
    api("optimizer/layouts")
      .then(S)
      .catch(() => M("error"));
  }, []);
  const width = t("Width", "चौड़ाई", "रुंदी"),
    length = t("Length", "लंबाई", "लांबी");
  const mm = t("mm", "मिमी", "मिमी");
  return (
    <>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          M("loading");
          Z(undefined);
          try {
            const r = await api("optimizer/layouts", {
              width: +String(f.get("width")),
              length: +String(f.get("length")),
              seam: Number(f.get("seam")),
              gap: Number(f.get("gap")),
              pieces: rows.map((i) => ({
                width: Number(f.get("w" + i)),
                height: Number(f.get("h" + i)),
                count: Number(f.get("n" + i)),
                rotate: f.has("r" + i),
              })),
            });
            S([r, ...saved]);
            Z(r);
            A(0);
            M("");
          } catch (err) {
            M(String(err).includes("422") ? "fit" : "error");
          }
        }}
      >
        <h2>
          {t("Fabric", "कपड़ा", "कापड")} · {mm}
        </h2>
        <div className="grid">
          {[
            width,
            length,
            t("Seam per edge", "सिलाई भत्ता", "शिवण भत्ता"),
            t("Spacing", "अंतर", "अंतर"),
          ].map((l, i) => (
            <label key={i}>
              {l}
              <input
                type="number"
                required
                min={i < 2 ? 1 : 0}
                max={i < 2 ? 100000 : 500}
                defaultValue={[1400, 3000, 10, 5][i]}
                name={["width", "length", "seam", "gap"][i]}
              />
            </label>
          ))}
        </div>
        {rows.map((i) => (
          <fieldset key={i}>
            <legend>
              #{i + 1} · {mm}
            </legend>
            <div className="grid">
              {[width, length, t("Quantity", "मात्रा", "संख्या")].map((l, k) => (
                <label key={k}>
                  {l}
                  <input
                    type="number"
                    name={["w", "h", "n"][k] + i}
                    min={1}
                    required
                    defaultValue={(i ? [260, 390, 2] : [500, 900, 2])[k]}
                  />
                </label>
              ))}
              <label>
                <input type="checkbox" name={"r" + i} />
                {t("Allow 90° rotation", "90° घुमाएं", "90° फिरवा")}
              </label>
            </div>
          </fieldset>
        ))}
        <button
          type="button"
          className="light"
          disabled={rows.length >= 80}
          onClick={() => R([...rows, rows.length])}
        >
          + {t("Piece", "टुकड़ा", "तुकडा")}
        </button>
        <button
          className="light"
          type="button"
          disabled={rows.length === 1}
          onClick={() => R(rows.slice(0, -1))}
        >
          −
        </button>
        <button disabled={status === "loading"}>
          {status === "loading"
            ? "…"
            : t("Optimize and save", "कटिंग प्लान सहेजें", "कटिंग आराखडा जतन करा")}
        </button>
      </form>
      {status === "fit" && (
        <p role="alert">
          {t(
            "No fit found. Check dimensions and the 80-piece limit.",
            "जगह कम है। माप और 80 टुकड़ों की सीमा जांचें।",
            "जागा कमी आहे. मापे आणि 80 तुकड्यांची मर्यादा तपासा.",
          )}
        </p>
      )}
      {status === "error" && (
        <p role="alert">
          {t("Connection failed", "कनेक्शन विफल", "जोडणी अयशस्वी")}
        </p>
      )}
      {result && (
        <article className="fabric-total" role="status">
          <h2>
            {t("Fabric needed", "ज़रूरी कपड़ा", "लागणारे कापड")} ·{" "}
            {result.best.length / 1000} {t("m", "मीटर", "मीटर")}
          </h2>
          {width} {result.fabric.width} {mm} · {result.remaining} {mm}{" "}
          {t("left", "शेष", "शिल्लक")}
        </article>
      )}
      <label>
        {t("Saved layouts", "सहेजे गए प्लान", "जतन केलेले आराखडे")}
        <select
          value={result?.id || ""}
          onChange={(e) => {
            A(0);
            Z(saved.find((r) => r.id === e.target.value));
          }}
        >
          <option value="">—</option>
          {saved.map((r) => (
            <option key={r.id} value={r.id}>
              {r.fabric.width} × {r.fabric.length} · {r.id.slice(0, 8)}
            </option>
          ))}
        </select>
      </label>
      {result && (
        <details key={result.id}>
          <summary>
            {t(
              "Compare cutting diagrams",
              "कटाई के नक्शे देखें",
              "कापणीचे आराखडे पाहा",
            )}
          </summary>
          <h3>
            {result.savings}%{" "}
            {t(
              "less length than FFD",
              "कम लंबाई बनाम FFD",
              "कमी लांबी विरुद्ध FFD",
            )}{" "}
          </h3>
          <p>
            {t(
              "Preview only. Verify scale, grain and fit with a tailor before cutting.",
              "कटाई से पहले दर्जी से पैमाना, दिशा और माप जांचें।",
              "कापण्यापूर्वी शिंप्याकडून प्रमाण, दिशा आणि माप तपासा.",
            )}
          </p>
          <div className="grid">
            {[result.baseline, result.best].map((p, j) => (
              <article key={j}>
                <h2>
                  {p.method} · {p.length} {mm}
                </h2>
                {p.utilization}% {t("used", "उपयोग", "वापर")}
                <svg
                  id={"layout" + j}
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox={
                    "0 0 " +
                    result.fabric.width +
                    " " +
                    Math.max(result.baseline.length, result.fabric.length)
                  }
                  style={{ width: "100%", maxHeight: 500 }}
                >
                  <rect
                    width={result.fabric.width}
                    height={result.fabric.length}
                    fill="#f1e5d3"
                  />
                  {p.rects.map(({ x, y, w, h }, i) => (
                    <g key={i} onClick={() => A(i)}>
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        stroke="white"
                        strokeWidth="3"
                        fill={
                          active === i
                            ? "#267052"
                            : i % 2
                              ? "#79283d"
                              : "#ab6071"
                        }
                      />
                      <text
                        x={x + w / 2}
                        y={y + h / 2}
                        fill="white"
                        textAnchor="middle"
                        fontSize={Math.min(w, h) / 5}
                      >
                        {i + 1}
                      </text>
                    </g>
                  ))}
                </svg>
                <p>
                  #{active + 1} · {p.rects[active].w} × {p.rects[active].h} {mm}
                </p>
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.download = p.method + "-preview.svg";
                    a.href =
                      "data:image/svg+xml;charset=utf-8," +
                      encodeURIComponent(
                        document.getElementById("layout" + j)!.outerHTML,
                      );
                    a.click();
                  }}
                >
                  ↓ SVG
                </button>
              </article>
            ))}
          </div>
        </details>
      )}
    </>
  );
}
