// The same curves read as a valley at a distance and a selvage up close.
const ridges = [
  "M0 210 Q120 245 196 343 T440 394 Q600 295 716 382 T963 328 Q1128 148 1305 254 T1600 205",
  "M0 332 Q119 278 275 432 T616 410 Q760 325 893 461 T1225 423 Q1380 240 1600 324",
  "M0 354 C244 535 340 340 645 572 S1100 330 1325 460 Q1470 530 1600 380",
  "M0 420 C226 404 334 745 645 592 S1070 758 1290 570 Q1440 440 1600 493",
  "M0 601 Q165 525 344 622 C670 797 890 450 1160 692 Q1360 802 1600 600",
];
export function Landscape() {
  return (
    <div className="valley" aria-hidden="true">
      <div className="sky-night" />
      <div className="sun-disc" />
      <div className="night-stars" />
      {ridges.map((d, i) => (
        <svg
          key={d}
          className={"ridge ridge-" + i}
          viewBox="0 0 1600 900"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={"mist-" + i} x1="0" y1="0" x2=".15" y2="1">
              <stop stopColor="currentColor" />
              <stop offset=".65" stopColor="currentColor" stopOpacity=".24" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
            </linearGradient>
            <path id={"ridge-" + i} d={d} />
          </defs>
          <path d={d + "V1100H0Z"} fill={"url(#mist-" + i + ")"} />
          <g fill="none" stroke="#fff6de" strokeWidth="1.5">
            {Array.from({ length: i < 2 ? 1 : 19 }, (_, n) => (
              <use
                key={n}
                href={"#ridge-" + i}
                y={n * 8}
                strokeOpacity={n === 0 ? 0.8 : 0.35 - n * 0.018}
              />
            ))}
          </g>
        </svg>
      ))}
      <div className="valley-grid" />
      <canvas className="silk-sky" />
    </div>
  );
}
