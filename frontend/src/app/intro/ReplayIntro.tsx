"use client";

import { ArrowRight, Pause, Play } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { T } from "../client";
import { wordmark } from "./brand";
import { lite } from "./lite";
import type { makeWorld } from "./world";
import "./replay.css";

const starts = [0, 1.91, 4.78, 9.12, 12.77];
const reveal = 15.34;
const duration = 16.65;

export default function ReplayIntro({ t }: { t: T }) {
  const [watching, setWatching] = useState(false);
  const close = useCallback(() => setWatching(false), []);
  return (
    <>
      <button
        className="replay-intro"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setWatching(true)}
      >
        <Play size={13} fill="currentColor" aria-hidden="true" />
        {t("Replay Intro", "परिचय फिर देखें", "प्रस्तावना पुन्हा पाहा")}
        <span aria-hidden="true">0:17</span>
      </button>
      {watching && <Film t={t} close={close} />}
    </>
  );
}

function Film({ t, close }: { t: T; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const hem = useRef<HTMLCanvasElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [recording, setRecording] = useState(false);
  const [chapter, setChapter] = useState(-1);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const chapters = [
    t("A single thread", "एक धागा", "एक धागा"),
    t("The weave", "बुनाई", "विणकाम"),
    t("The atelier", "कारीगरी", "कारागिरी"),
    t("The master tailor", "मास्टर दर्जी", "कुशल शिंपी"),
    t("The final stitch", "आखिरी टाँका", "शेवटचा टाका"),
  ];

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (failed) return;
    const layer = dialog.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const player = video.current;
    let scene: ReturnType<typeof makeWorld> | undefined;
    let previous = -1;
    let frame = 0;
    const fail = () => {
      if (signal.aborted) return;
      if (recording) setFailed(true);
      else {
        setChapter(-1);
        setPaused(false);
        setRecording(true);
      }
    };
    const timeout = window.setTimeout(fail, 15000);
    function update(time: number) {
      if (signal.aborted) return;
      const index = starts.findLastIndex((start) => time >= start);
      if (previous !== index) {
        clearTimeout(timeout);
        setChapter(index);
        previous = index;
      }
      const until = starts[index + 1] ?? reveal;
      const opacity = Math.max(
        0,
        Math.min(1, (time - starts[index]) * 3.4, (until - time) * 3.4),
      );
      layer.style.setProperty("--caption", String(opacity));
      layer.style.setProperty("--progress", String(time / duration));
      if (player)
        layer.style.opacity = String(
          Math.min(1, Math.max(0, (duration - time) / (duration - reveal))),
        );
    }
    if (player) {
      // Keep the recorded atelier on low-power devices and stitch the final frame locally.
      const endFrame = hem.current ? lite(hem.current) : undefined;
      const tick = () => {
        update(player.currentTime);
        if (endFrame && hem.current && player.currentTime >= 12.8) {
          hem.current.style.opacity = String(
            Math.min(1, (player.currentTime - 12.8) / 0.6),
          );
          endFrame.render(
            Math.min(1, (player.currentTime - 12.8) / (duration - 12.8)),
          );
        }
        if (!player.paused) frame = requestAnimationFrame(tick);
      };
      player.addEventListener(
        "playing",
        () => {
          cancelAnimationFrame(frame);
          tick();
        },
        { signal },
      );
      player.src = "/atelier/film.mp4";
      player.play().catch(fail);
    } else {
      const target = canvas.current!;
      const play = async () => {
        if (!window.WebGL2RenderingContext) throw Error("WebGL unavailable");
        const [{ makeWorld }, { gsap }] = await Promise.all([
          import("./world"),
          import("gsap"),
        ]);
        if (signal.aborted) return;
        target.addEventListener("webglcontextlost", fail, { signal });
        const low =
          (navigator.hardwareConcurrency || 8) <= 4 || innerWidth <= 680;
        const world = makeWorld(
          target,
          wordmark(low ? 768 : 1536),
          signal,
          fail,
        );
        scene = world;
        await world.ready;
        if (signal.aborted) return;
        world.resize();
        const clock = { time: 0 };
        let last = performance.now(),
          slow = 0,
          samples = 0;
        const draw = () => {
          if (signal.aborted) return;
          try {
            world.render(clock.time);
            update(clock.time);
            const now = performance.now();
            if (now - last > 36) slow++;
            if (++samples === 30) {
              if (slow >= 12) world.reduce();
              slow = samples = 0;
            }
            last = now;
          } catch {
            fail();
          }
        };
        window.addEventListener(
          "resize",
          () => {
            world.resize();
            draw();
          },
          { signal },
        );
        draw();
        timeline.current = gsap.timeline({ onComplete: close }).to(clock, {
          time: duration,
          duration,
          ease: "none",
          onUpdate: draw,
        });
      };
      play().catch(fail);
    }
    window.addEventListener("pagehide", close, { signal });
    return () => {
      controller.abort();
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      timeline.current?.kill();
      timeline.current = null;
      scene?.release();
      if (player) {
        layer.style.removeProperty("opacity");
        player.pause();
        player.removeAttribute("src");
        player.load();
      }
    };
  }, [close, recording, failed]);

  function toggle() {
    if (video.current) {
      if (paused) video.current.play().catch(() => setFailed(true));
      else video.current.pause();
    } else timeline.current?.paused(!paused);
    setPaused(!paused);
  }
  const title = t(
    "VastraIQ tailoring film",
    "VastraIQ की सिलाई फ़िल्म",
    "VastraIQ चा शिलाई चित्रपट",
  );
  return (
    <dialog
      ref={dialog}
      className="silai-film"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      data-ready={chapter >= 0 && !failed ? "" : undefined}
    >
      <figure aria-hidden="true">
        {recording ? (
          <>
            <video
              ref={video}
              muted
              playsInline
              onEnded={close}
              onError={() => setFailed(true)}
            />
            <canvas className="film-hem" width="680" height="680" ref={hem} />
          </>
        ) : (
          <canvas ref={canvas} />
        )}
        {chapter >= 0 && (
          <figcaption>
            <b>0{chapter + 1}</b>
            <i />
            <span>{chapters[chapter]}</span>
          </figcaption>
        )}
      </figure>
      {(failed || chapter < 0) && (
        <div role="status">
          {failed
            ? t(
                "The film couldn’t load. Close and try again.",
                "फ़िल्म नहीं खुली। बंद करके फिर कोशिश करें।",
                "चित्रपट उघडला नाही. बंद करून पुन्हा प्रयत्न करा.",
              )
            : t(
                "Loading the film…",
                "फ़िल्म लोड हो रही है…",
                "चित्रपट लोड होत आहे…",
              )}
        </div>
      )}
      <div className="film-controls">
        {chapter >= 0 && !failed && (
          <button
            type="button"
            onClick={toggle}
            aria-label={
              paused
                ? t("Resume", "आगे चलाएँ", "पुढे चालू करा")
                : t("Pause", "रोकें", "थांबवा")
            }
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        )}
        <button type="button" onClick={close}>
          {failed
            ? t("Close", "बंद करें", "बंद करा")
            : t("Skip intro", "इंट्रो छोड़ें", "प्रस्तावना वगळा")}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </dialog>
  );
}
