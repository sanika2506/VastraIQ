"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import type Lenis from "lenis";

import { threadScene } from "./threads";

let driver: Lenis | undefined;
const reduce = "(prefers-reduced-motion: reduce)";

let passage: { target?: HTMLElement; cancel: () => void } | undefined;

export function glideTo(el: HTMLElement | null) {
  if (!el) return;
  if (!driver || matchMedia(reduce).matches)
    return el.scrollIntoView({ block: "start" });
  // Tab selection starts a curtain before the requestAnimationFrame for focus.
  if (el.id === "studio" && passage && !passage.target) {
    passage.target = el;
    return;
  }
  const distance = el.getBoundingClientRect().top;
  if (
    Math.abs(distance) > innerHeight * 0.25 &&
    ["top", "studio"].includes(el.id)
  ) {
    cut(
      el.querySelector(":scope > h2")?.textContent || "VastraIQ",
      Math.sign(distance),
      el,
    );
    return;
  }
  passage?.cancel();
  driver.resize();
  driver.scrollTo(el, { duration: 0.64, easing: (p) => 1 - (1 - p) ** 4 });
}

// Keep the fabric closed until the new page has actually painted. This avoids
// racing a long programmatic scroll against map loading on slow devices.
function cut(title: string, direction: number, target?: HTMLElement) {
  const curtain = document.querySelector<HTMLElement>(".silk-cut");
  const scroll = driver;
  if (!curtain || !scroll || matchMedia(reduce).matches) return;
  passage?.cancel();
  scroll.scrollTo(window.scrollY, { immediate: true });
  const panels = Array.from(curtain.querySelectorAll("i"));
  const name = curtain.querySelector("span")!;
  name.textContent = title;
  const animations: Animation[] = [];
  const current = {
    target,
    cancel() {
      if (passage !== current) return;
      passage = undefined;
      animations.forEach((a) => a.cancel());
    },
  };
  passage = current;
  const fold = (closing: boolean) => {
    const edge = "translateY(" + (closing ? 1 : -1) * direction * 105 + "%)";
    const strips = panels.map((panel, i) =>
      panel.animate(
        {
          transform: closing
            ? [edge, "translateY(0)"]
            : ["translateY(0)", edge],
        },
        {
          duration: closing ? 260 : 330,
          delay: (direction > 0 ? i : panels.length - 1 - i) * 17,
          easing: closing
            ? "cubic-bezier(.55,0,.2,1)"
            : "cubic-bezier(.76,0,.24,1)",
          fill: "forwards",
        },
      ),
    );
    animations.push(...strips);
    return strips[direction > 0 ? strips.length - 1 : 0];
  };
  const closed = fold(true);
  animations.push(
    name.animate(
      [
        { opacity: 0, transform: "translateY(.42em) skewY(5deg)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { delay: 210, duration: 200, fill: "forwards", easing: "ease-out" },
    ),
  );
  closed.onfinish = () => {
    if (passage !== current) return;
    if (current.target?.isConnected) {
      scroll.resize();
      scroll.scrollTo(current.target, { immediate: true });
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (passage !== current) return;
        animations.push(
          name.animate(
            [
              { opacity: 1, transform: "translateY(0)" },
              { opacity: 0, transform: "translateY(-.5em) skewY(-4deg)" },
            ],
            { duration: 230, fill: "forwards", easing: "ease-in" },
          ),
        );
        fold(false).onfinish = current.cancel;
      }),
    );
  };
}

export function usePanelMotion(index: number) {
  const last = useRef(index);
  useLayoutEffect(() => {
    const direction = Math.sign(index - last.current);
    last.current = index;
    if (!direction || !driver || matchMedia(reduce).matches) return;
    const panel = document.querySelector<HTMLElement>(
      "#studio > .studio-view:not([hidden])",
    );
    if (!panel) return;
    cut(
      document.querySelector("#studio > h2")?.textContent || "VastraIQ",
      direction,
    );
    const enter = panel.animate(
      [
        { opacity: 0.28, transform: "translateY(2rem)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      {
        duration: 550,
        delay: 345,
        fill: "backwards",
        easing: "cubic-bezier(.16,.8,.2,1)",
      },
    );
    return () => enter.cancel();
  }, [index]);
}

// Keep touch, embedded maps, forms and modal scroll containers native.
export function AtelierMotion({
  signedIn,
  paused,
}: {
  signedIn: boolean;
  paused: boolean;
}) {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let release: (() => void) | undefined;
    let revision = 0;
    async function setup() {
      const current = ++revision;
      release?.();
      release = undefined;
      if (motion.matches || paused) return;
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] =
        await Promise.all([
          import("lenis"),
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
      if (current !== revision) return;
      gsap.registerPlugin(ScrollTrigger);
      const scroll = new Lenis({
        lerp: 0.095,
        syncTouch: false,
        prevent: (node) =>
          node.matches(
            "dialog,.shade,.assistant,.leaflet-container,.shop-map-shell,select,input,textarea,[data-lenis-prevent]",
          ),
      });
      driver = scroll;
      const follow = (event: MouseEvent) => {
        if (
          event.defaultPrevented ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.metaKey ||
          event.button !== 0 ||
          !(event.target instanceof Element)
        )
          return;
        const link = event.target.closest<HTMLAnchorElement>(
          'a[href="#studio"],a[href="#top"]',
        );
        if (!link) return;
        event.preventDefault();
        if (location.hash !== link.hash) history.pushState(null, "", link.hash);
        // Studio links schedule focus and scrolling after the selected panel mounts.
        if (link.hash === "#top") {
          document
            .querySelector<HTMLElement>("#top .wordmark")
            ?.focus({ preventScroll: true });
          glideTo(document.getElementById("top"));
        }
      };
      document.addEventListener("click", follow);
      // An explicit gesture supersedes a queued jump, even before Lenis
      // starts scrolling (e.g. wheel input while the curtain is closing).
      const takeControl = () => passage?.cancel();
      window.addEventListener("wheel", takeControl, { passive: true });
      window.addEventListener("pointerdown", takeControl, { passive: true });
      const interrupt = (event: KeyboardEvent) => {
        if (
          ["Home", "End", "PageUp", "PageDown", "Tab", "Escape"].includes(
            event.key,
          )
        )
          passage?.cancel();
        if (
          ["Home", "End", "PageUp", "PageDown", "Tab"].includes(event.key) &&
          scroll.isScrolling === "smooth"
        ) {
          scroll.scrollTo(window.scrollY, { immediate: true });
        }
      };
      document.addEventListener("keydown", interrupt);
      const sceneThreads = threadScene();
      const tick = (seconds: number) => {
        scroll.raf(seconds * 1000);
        if (!passage) sceneThreads.render(seconds);
      };
      scroll.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      // Coalesce layout changes from map tiles and late-loading shop images.
      // A refresh during travel temporarily restores scroll positions.
      let refresh = 0;
      const observer = new ResizeObserver(() => {
        clearTimeout(refresh);
        refresh = window.setTimeout(() => ScrollTrigger.refresh(true), 160);
      });
      observer.observe(document.body);
      const scene = gsap.context(() => {
        const sweep = gsap.timeline({
          scrollTrigger: {
            trigger: document.body,
            start: 0,
            end: "max",
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
          defaults: { duration: 1, ease: "none" },
        });
        sweep
          .to(".sky-night", { opacity: 0.92 }, 0)
          .to(".sun-disc", { yPercent: 145, scale: 0.65 }, 0)
          .to(".night-stars", { opacity: 0.86, duration: 0.45 }, 0.35)
          .to(".valley-grid", { opacity: 0.52, duration: 0.28 }, 0.72)
          .to(
            ".valley .ridge",
            {
              yPercent: (i) => -3 - i * 5,
              xPercent: (i) => (i % 2 === 0 ? 3 : -3),
            },
            0,
          );
        gsap.fromTo(
          ".footer-signature svg",
          { yPercent: 20, opacity: 0.32 },
          {
            yPercent: 0,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: ".site-footer",
              start: "top bottom",
              end: "bottom bottom",
              scrub: true,
            },
          },
        );
        const hero = document.querySelector(".hero");
        if (!hero) return;
        const runway = document.querySelector(".runway");
        if (runway) {
          const pass = gsap.timeline({
            scrollTrigger: {
              trigger: runway,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.22,
            },
            defaults: { ease: "none" },
          });
          pass
            .fromTo(
              ".runway span",
              { xPercent: -85 },
              { xPercent: 0, duration: 0.38 },
              0,
            )
            .fromTo(
              ".runway em",
              { xPercent: 85 },
              { xPercent: 0, duration: 0.38 },
              0,
            )
            .fromTo(
              ".runway canvas",
              { scale: 0.54, rotation: -18 },
              { scale: 1, rotation: 0, duration: 0.42 },
              0,
            )
            .to(
              ".runway span",
              { xPercent: 34, opacity: 0, duration: 0.34 },
              0.66,
            )
            .to(
              ".runway em",
              { xPercent: -34, opacity: 0, duration: 0.34 },
              0.66,
            )
            .to(
              ".runway canvas",
              { scale: 1.4, rotation: 14, duration: 0.34 },
              0.66,
            );
        }
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom 15%",
            scrub: true,
          },
          defaults: { ease: "none" },
        });
        timeline
          .to(".atelier-portrait", { scale: 1.42, yPercent: 8, duration: 1 }, 0)
          .to(
            ".hero-copy",
            { scale: 0.86, rotation: -5, yPercent: -12, duration: 0.8 },
            0,
          )
          .to(
            ".hero .atelier",
            { scale: 0.91, rotation: 5, yPercent: -6, duration: 0.86 },
            0,
          )
          .to(
            ".hero .design-panel",
            { scale: 0.91, rotation: 3, yPercent: -8, duration: 0.65 },
            0.35,
          )
          .to(
            ".hero .map-panel",
            { scale: 0.91, rotation: -3, yPercent: -8, duration: 0.65 },
            0.35,
          )
          .to(".atelier > span", { yPercent: -12, duration: 1 }, 0)
          .fromTo(
            ".gold-thread path, .gold-thread use",
            { strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 0.72 },
            0,
          )
          .fromTo(
            ".mini-portraits i",
            { rotation: -8, y: 6 },
            { rotation: 0, y: 0, stagger: 0.06, duration: 0.28 },
            0.1,
          );
      });
      release = () => {
        clearTimeout(refresh);
        observer.disconnect();
        sceneThreads.dispose();
        passage?.cancel();
        document
          .querySelectorAll(".studio-view")
          .forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
        document.removeEventListener("keydown", interrupt);
        window.removeEventListener("wheel", takeControl);
        window.removeEventListener("pointerdown", takeControl);
        document.removeEventListener("click", follow);
        if (driver === scroll) driver = undefined;
        scene.revert();
        gsap.ticker.remove(tick);
        scroll.destroy();
      };
    }
    void setup();
    motion.addEventListener("change", setup);
    return () => {
      revision++;
      motion.removeEventListener("change", setup);
      release?.();
    };
  }, [signedIn, paused]);
  return (
    <div className="silk-cut" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <i key={i} />
      ))}
      <span />
    </div>
  );
}
