"use client";
import { useEffect, useRef } from "react";
import type { T } from "../client";
import { lite } from "./lite";
import { firstVisit } from "./boot";

export default function Intro({ t }: { t: T }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const duration = 1650;
    let timer = 0;
    let frame = requestAnimationFrame((start) => {
      if (!firstVisit() || motion.matches || document.hidden) return;
      const stage = lite(target);
      if (!stage) return;
      const draw = (now: number) => {
        const elapsed = now - start;
        if (elapsed >= duration || motion.matches) return finish();
        stage.render(elapsed / duration);
        frame = requestAnimationFrame(draw);
      };
      timer = window.setTimeout(finish, duration);
      motion.addEventListener("change", finish);
      draw(start);
      target.hidden = false;
    });
    function finish() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      motion.removeEventListener("change", finish);
      target.hidden = true;
    }
    return finish;
  }, []);
  return (
    <div
      className="atelier"
      role="img"
      aria-label={t(
        "A tailor beside a teal kurti with floral embroidery",
        "फूलों की कढ़ाई वाली हरी-नीली कुर्ती के पास बैठी दर्जी",
        "फुलांचे भरतकाम केलेल्या मोरपंखी कुर्तीजवळ बसलेल्या शिंपी",
      )}
    >
      <div className="atelier-portrait">
        <canvas
          ref={canvas}
          hidden
          width="680"
          height="680"
          aria-hidden="true"
        />
      </div>
      <svg
        aria-hidden="true"
        className="atelier-thread"
        viewBox="0 0 540 100"
        fill="none"
      >
        <path
          d="M4 48 C84 11 163 101 238 61 C312 23 244 2 232 37 C221 75 337 92 431 47"
          stroke="#d39725"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M430 47 L533 12"
          stroke="#273856"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse
          cx="434"
          cy="46"
          rx="12"
          ry="3.5"
          transform="rotate(-19 434 46)"
          fill="#fffaf5"
          stroke="#273856"
          strokeWidth="2"
        />
        <path
          d="M411 56 L434 46"
          stroke="#d39725"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
