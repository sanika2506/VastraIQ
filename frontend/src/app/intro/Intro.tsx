"use client";
import { useEffect, useRef, useState } from "react";
import { wordmark } from "./brand";
import { ArrowRight } from "lucide-react";
import type { T } from "../client";

const chapters = [
  [0, "A single thread", "एक धागा", "एक धागा"],
  [1.91, "The weave", "बुनाई", "विणकाम"],
  [4.78, "The atelier", "कारीगरी", "कारागिरी"],
  [9.12, "The master tailor", "मास्टर दर्जी", "कुशल शिंपी"],
  [12.77, "The final stitch", "आखिरी टाँका", "शेवटचा टाका"],
] as const;

export default function Intro({ t }: { t: T }) {
  const [done, setDone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const skip = useRef<() => void>(() => {});
  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute("data-film")) return;
    const layer = root.current!;
    const canvas = layer.querySelector("canvas")!;
    const button = layer.querySelector("button")!;
    const caption = layer.querySelector("figcaption")!;
    const backgrounds = document.querySelectorAll<HTMLElement>(
      "body>header,body>main",
    );
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const { signal } = controller;
    let timeline: gsap.core.Timeline | undefined;
    type Stage = {
      resize: () => void;
      render: (time: number) => void;
      release: () => void;
      ready?: Promise<void>;
      reduce?: () => void;
    };
    let world: Stage | undefined;
    let exitTimer: number;
    const restore = () => {
      if (signal.aborted) return;
      controller.abort();
      clearTimeout(exitTimer);
      timeline?.revert();
      world?.release();
      backgrounds.forEach((el) => {
        el.inert = false;
      });
      layer.removeAttribute("data-ready");
    };
    function finish() {
      if (signal.aborted) return;
      const focus = layer.contains(document.activeElement);
      delete html.dataset.film;
      restore();
      setDone(true);
      if (focus)
        (
          document.querySelector<HTMLElement>(".shade button") ??
          document.querySelector<HTMLElement>("header select")
        )?.focus({ preventScroll: true });
    }
    skip.current = finish;
    exitTimer = window.setTimeout(finish, 22800);
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") finish();
      },
      { signal },
    );
    window.addEventListener("pagehide", finish, { signal });
    media.addEventListener("change", finish, { signal });
    canvas.addEventListener("webglcontextlost", finish, { signal });
    backgrounds.forEach((el) => {
      el.inert = true;
    });
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const small =
      matchMedia(
        "(max-width: 680px), (pointer: coarse) and (max-width: 1024px)",
      ).matches ||
      connection?.saveData ||
      !window.WebGL2RenderingContext;
    const text = () =>
      Number(html.lang.startsWith("hi")) +
      2 * Number(html.lang.startsWith("mr"));
    async function play() {
      const [{ gsap }, module] = await Promise.all([
        import("gsap"),
        small ? import("./lite") : import("./world"),
        Promise.race([
          document.fonts.load('600 90px "Playfair Display"').catch(() => null),
          new Promise((resolve) => window.setTimeout(resolve, 420)),
        ]),
      ]);
      if (signal.aborted) return;
      const low = (navigator.hardwareConcurrency || 8) <= 4;
      const stage: Stage =
        "lite" in module
          ? module.lite(canvas)
          : module.makeWorld(
              canvas,
              wordmark(low ? 768 : 1536),
              signal,
              finish,
            );
      if (signal.aborted) {
        stage.release();
        return;
      }
      world = stage;
      let loaded = small;
      if (stage.ready)
        stage.ready
          .then(() => {
            loaded = true;
          })
          .catch(finish);
      const duration = small ? 4.23 : 16.65;
      const reveal = small ? 3.49 : 15.34;
      const clock = { time: 0 };
      let sampled = 0,
        slow = 0,
        last = 0,
        chapter = -1;
      function draw() {
        if (signal.aborted) return;
        try {
          const s = clock.time;
          if (s > 4.4 && !loaded) {
            finish();
            return;
          }
          stage.render(s);
          const now = performance.now();
          if (last && now - last > 36) slow++;
          if (++sampled === 30) {
            if (slow >= 12) stage.reduce?.();
            sampled = slow = 0;
          }
          last = now;
          const i = small
            ? s < 1.6
              ? 0
              : 4
            : chapters.filter((c) => s >= c[0]).length - 1;
          const [at, ...names] = chapters[i];
          if (i !== chapter) {
            caption.querySelector("span")!.textContent = names[text()];
            caption.querySelector("b")!.textContent = small
              ? "SilaiAI"
              : "0" + (i + 1);
            chapter = i;
          }
          if (!small) {
            const until = chapters[i + 1]?.[0] ?? reveal;
            caption.style.opacity = String(
              Math.max(0, Math.min(1, (s - at) * 3.4, (until - s) * 3.4)),
            );
          }
          layer.style.setProperty("--film-progress", String(s / duration));
        } catch {
          finish();
        }
      }
      stage.resize();
      window.addEventListener(
        "resize",
        () => {
          stage.resize();
          draw();
        },
        { signal },
      );
      draw();
      if (signal.aborted) return;
      layer.dataset.ready = "true";
      timeline = gsap.timeline({ onComplete: finish });
      timeline.to(
        clock,
        { time: duration, duration, ease: "none", onUpdate: draw },
        0,
      );
      timeline.to(
        [button, caption],
        { autoAlpha: 0, duration: 0.24 },
        reveal - 0.26,
      );
      timeline.from(
        "body>header",
        { y: -22, opacity: 0, ease: "power2.out", duration: 0.59 },
        reveal + 0.07,
      );
      const hero = document.querySelectorAll(
        ".hero>div:first-child>* , .hero>.art",
      );
      if (hero.length)
        timeline.from(
          hero,
          {
            y: small ? 12 : 26,
            opacity: 0,
            ease: "power2.out",
            stagger: small ? 0.035 : 0.063,
            duration: small ? 0.41 : 0.69,
          },
          reveal + 0.13,
        );
    }
    play().catch(finish);
    return () => {
      restore();
      if (!layer.isConnected) delete html.dataset.film;
    };
  }, []);
  if (done) return null;
  return (
    <div
      className="silai-film"
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="SilaiAI"
    >
      <figure aria-hidden="true">
        <canvas />
        <figcaption>
          <b />
          <i />
          <span />
        </figcaption>
      </figure>
      <button type="button" onClick={() => skip.current()}>
        {t("Skip intro", "इंट्रो छोड़ें", "प्रस्तावना वगळा")}
        <ArrowRight aria-hidden="true" />
      </button>
    </div>
  );
}
