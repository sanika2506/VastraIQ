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
      target.hidden = false;
      const stage = lite(target);
      if (!stage) return finish();
      const draw = (now: number) => {
        const elapsed = now - start;
        if (elapsed >= duration || motion.matches) return finish();
        stage.render(elapsed / duration);
        frame = requestAnimationFrame(draw);
      };
      timer = window.setTimeout(finish, duration);
      motion.addEventListener("change", finish);
      draw(start);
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
        "Two models in a teal sari and a tailored jumpsuit",
        "हरे-नीले रंग की साड़ी और जंपसूट में दो मॉडल",
        "मोरपंखी साडी आणि जंपसूटमधील दोन मॉडेल",
      )}
    >
      <span aria-hidden="true">VastraIQ</span>
      <div className="atelier-portrait" />
      <canvas ref={canvas} hidden width="680" height="680" aria-hidden="true" />
    </div>
  );
}
