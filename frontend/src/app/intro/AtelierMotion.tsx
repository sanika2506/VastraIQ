"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import type Lenis from "lenis";

let driver: Lenis | undefined;
const reduce = "(prefers-reduced-motion: reduce)";

export function glideTo(el: HTMLElement | null) {
  if (!el) return;
  if (!driver || matchMedia(reduce).matches)
    return el.scrollIntoView({ block: "start" });
  driver.resize();
  driver.scrollTo(el, {
    duration: 0.68,
    easing: (p) => 1 - Math.pow(1 - p, 4),
  });
}

// Animate the new view without unmounting customer drafts or moving the fixed nav.
export function usePanelMotion(index: number) {
  const last = useRef(index);
  useLayoutEffect(() => {
    const direction = Math.sign(index - last.current);
    last.current = index;
    if (!direction || matchMedia(reduce).matches) return;
    const panel = document.querySelector<HTMLElement>(
      "#studio > .studio-view:not([hidden])",
    );
    if (!panel?.animate) return;
    const wipe = panel.animate(
      [
        {
          clipPath:
            direction > 0
              ? "polygon(0 0,0 0,0 100%,0 100%)"
              : "polygon(100% 0,100% 0,100% 100%,100% 100%)",
          opacity: 0.4,
        },
        {
          clipPath:
            direction > 0
              ? "polygon(0 0,88% 0,52% 100%,0 100%)"
              : "polygon(12% 0,100% 0,100% 100%,48% 100%)",
          opacity: 1,
          offset: 0.55,
        },
        {
          clipPath: "polygon(-5% -5%,105% -5%,105% 105%,-5% 105%)",
          opacity: 1,
        },
      ],
      { duration: 470, easing: "cubic-bezier(.2,.75,.18,1)" },
    );
    const cards = Array.from(panel.children)
      .slice(0, 5)
      .map((el, i) =>
        el.animate(
          [
            {
              transform: "translate3d(" + direction * 24 + "px,14px,0)",
              opacity: 0.35,
            },
            { transform: "translate3d(0,0,0)", opacity: 1 },
          ],
          {
            duration: 490,
            delay: 36 * i,
            fill: "backwards",
            easing: "cubic-bezier(.16,.78,.2,1)",
          },
        ),
      );
    return () => {
      wipe.cancel();
      cards.forEach((c) => c.cancel());
    };
  }, [index]);
}

// Keep touch, embedded maps, forms and modal scroll containers native.
export function AtelierMotion({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let release: (() => void) | undefined;
    let revision = 0;
    async function setup() {
      const current = ++revision;
      release?.();
      release = undefined;
      if (motion.matches) return;
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] =
        await Promise.all([
          import("lenis"),
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
      if (current !== revision) return;
      gsap.registerPlugin(ScrollTrigger);
      const scroll = new Lenis({
        lerp: 0.14,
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
      const interrupt = (event: KeyboardEvent) => {
        if (
          ["Home", "End", "PageUp", "PageDown", "Tab"].includes(event.key) &&
          scroll.isScrolling === "smooth"
        ) {
          scroll.scrollTo(window.scrollY, { immediate: true });
        }
      };
      document.addEventListener("keydown", interrupt);
      const tick = (seconds: number) => scroll.raf(seconds * 1000);
      scroll.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      const observer = new ResizeObserver(() => ScrollTrigger.refresh());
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
          .to(".atelier-portrait", { scale: 1.12, yPercent: 4, duration: 1 }, 0)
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
        observer.disconnect();
        document.removeEventListener("keydown", interrupt);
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
  }, [signedIn]);
  return null;
}
