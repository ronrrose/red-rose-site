"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Captions, CaptionsOff, Phone, Play, Volume2, VolumeX, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { PHONE_DISPLAY, PHONE_HREF, PRIMARY_CTA_LABEL } from "@/lib/site-config";

export const ROSE_VIDEO_SRC = "/rose/rose-house.mp4";
export const ROSE_CAPTIONS_SRC = "/rose/rose-house.vtt";
export const ROSE_FIGURE_SRC = "/rose/rose-fullbody.png";
const ROSE_POSTER_SRC = "/rose/rose-house-poster.jpg";

/** Figure and video share one aspect (9:16), so the hand-off between them lines up. */
const ASPECT = 9 / 16;
const RETURN_AFTER_S = 8;
const EASE = "cubic-bezier(0.22,1,0.36,1)";

type Phase = "idle" | "opening" | "playing" | "ended" | "closing";

/**
 * "The house": Rose stands in a lit doorway beside the homepage headline.
 *
 * Rules carried over from HeroAva and GreetingVideo:
 * - Static first paint. The figure is a plain image in a plain button, so the
 *   hero can never be hidden by hydration or a stuck animation (see Hero.tsx).
 *   The only idle motion is a slight scale on an element that is already visible.
 * - Never autoplays. Sound starts only after a click, captions are on by default.
 * - The AI disclosure is text, so a visitor who never presses play still learns
 *   Rose is not a person.
 * - If the video fails, the visitor gets the phone number, never a dead frame.
 *
 * On click the doorway grows to the centre of the screen, its doors part and
 * the video plays inside. At the end the visitor can book or keep exploring;
 * with no choice the doors close and Rose steps back into the page.
 */
export default function RoseHouse() {
  const figureRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bookRef = useRef<HTMLAnchorElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const returnFocus = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [progress, setProgress] = useState(0);
  const [countdown, setCountdown] = useState(RETURN_AFTER_S);
  const [failed, setFailed] = useState(false);

  useEffect(() => setMounted(true), []);

  // Back on the figure once it is visible again, so keyboard users land where they started.
  useEffect(() => {
    if (phase !== "idle" || !returnFocus.current) return;
    returnFocus.current = false;
    // One frame later, once the dialog is gone.
    const id = requestAnimationFrame(() => figureRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [phase]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const reducedMotion = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Centred frame for the video, in viewport pixels. */
  const targetRect = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let h = Math.min(vh * 0.9, 960);
    let w = h * ASPECT;
    if (w > vw - 32) {
      w = vw - 32;
      h = w / ASPECT;
    }
    return { left: (vw - w) / 2, top: (vh - h) / 2, width: w, height: h };
  };

  /** Transform that makes the centred frame sit exactly over the standing figure. */
  const transformFromFigure = (t: ReturnType<typeof targetRect>) => {
    const img = figureRef.current?.querySelector("img");
    const r = (img ?? figureRef.current)?.getBoundingClientRect();
    if (!r) return "none";
    const s = r.height / t.height;
    const dx = r.left + r.width / 2 - (t.left + t.width / 2);
    const dy = r.top + r.height / 2 - (t.top + t.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${s})`;
  };

  const placeBox = (t: ReturnType<typeof targetRect>) => {
    const box = boxRef.current;
    if (!box) return;
    Object.assign(box.style, {
      left: `${t.left}px`,
      top: `${t.top}px`,
      width: `${t.width}px`,
      height: `${t.height}px`,
    });
  };

  const open = () => {
    if (phase !== "idle") return;
    setFailed(false);
    setProgress(0);
    setCountdown(RETURN_AFTER_S);
    setPhase("opening");
  };

  // Runs once the overlay is in the DOM: grow from the figure, part the doors, play.
  useEffect(() => {
    if (phase !== "opening") return;
    const box = boxRef.current;
    const video = videoRef.current;
    if (!box || !video) return;
    const rm = reducedMotion();
    const t = targetRect();
    placeBox(t);
    box.style.transition = "none";
    box.style.transform = rm ? "none" : transformFromFigure(t);
    box.style.opacity = rm ? "0" : "1";
    void box.offsetWidth;
    box.style.transition = `transform 700ms ${EASE}, opacity 400ms ${EASE}`;
    requestAnimationFrame(() => {
      box.style.transform = "none";
      box.style.opacity = "1";
    });
    later(() => setDoorsOpen(true), rm ? 0 : 600);
    video.currentTime = 0;
    video.muted = false;
    later(() => {
      video
        .play()
        .catch(() => {
          // Some browsers refuse sound after a delay; play silently rather than freeze.
          video.muted = true;
          setMuted(true);
          return video.play();
        })
        .catch(() => setFailed(true));
      setPhase("playing");
      closeRef.current?.focus();
    }, rm ? 50 : 1100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const close = useCallback(() => {
    if (phase === "idle" || phase === "closing") return;
    // Also works while the doorway is still opening: drop the pending steps first.
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const box = boxRef.current;
    videoRef.current?.pause();
    setPhase("closing");
    setDoorsOpen(false);
    const rm = reducedMotion();
    later(() => {
      if (box) {
        const t = targetRect();
        placeBox(t);
        box.style.transform = rm ? "none" : transformFromFigure(t);
        if (rm) box.style.opacity = "0";
      }
      later(() => {
        returnFocus.current = true;
        setPhase("idle");
      }, rm ? 60 : 720);
    }, rm ? 0 : 700);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // End card countdown, then Rose steps back into the page.
  useEffect(() => {
    if (phase !== "ended") return;
    if (countdown <= 0) {
      close();
      return;
    }
    const id = window.setTimeout(() => setCountdown((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, countdown, close]);

  // Escape closes; Tab stays inside the dialog.
  useEffect(() => {
    if (phase === "idle") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab" || !boxRef.current) return;
      const items = Array.from(
        boxRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]"),
      ).filter((el) => el.offsetParent !== null && !el.closest("[inert]"));
      if (!items.length) return;
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, close]);

  const toggleCaptions = () => {
    const track = videoRef.current?.textTracks[0];
    const next = !captionsOn;
    if (track) track.mode = next ? "showing" : "hidden";
    setCaptionsOn(next);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  const overlayVisible = phase !== "idle";
  const ended = phase === "ended" || failed;

  // React 18 has no inert prop; set the attribute so the hidden end card is skipped.
  useEffect(() => {
    const el = endRef.current;
    if (!el) return;
    if (ended) {
      el.removeAttribute("inert");
      if (phase === "ended") bookRef.current?.focus();
    } else el.setAttribute("inert", "");
  }, [ended, overlayVisible, phase]);

  return (
    <figure className="mx-auto w-full max-w-[20rem] sm:max-w-[22rem]">
      <div className="rose-portal relative mx-auto aspect-[3/5] w-full">
        <span aria-hidden="true" className="rose-arch absolute inset-0" />
        <button
          ref={figureRef}
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          className="group absolute inset-x-[6%] bottom-0 top-[5%] rounded-t-full focus-visible:outline-offset-4"
          // Opacity, not visibility: the site's reduced-motion rule gives every
          // property a 0.01ms transition, and a button still "hidden" for that
          // frame refuses focus when the dialog closes.
          style={{ opacity: overlayVisible ? 0 : 1, transition: "none" }}
        >
          <span aria-hidden="true" className="rose-floor" />
          <Image
            src={ROSE_FIGURE_SRC}
            alt=""
            fill
            priority
            sizes="(min-width: 640px) 352px, 320px"
            className="rose-figure object-contain object-bottom"
          />
          <span className="absolute left-0 top-[38%] flex items-center gap-2 rounded-2xl border border-white/10 bg-black/75 px-3 py-2 text-left text-white shadow-xl backdrop-blur transition-transform duration-500 group-hover:-translate-y-1 sm:-left-6">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-brand-700">
              <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold">Step inside</span>
              <span className="block text-xs text-white/80">28 sec with Rose</span>
            </span>
          </span>
          {/* The name is the visible text plus this, so it passes WCAG 2.5.3 (label in name). */}
          <span className="sr-only">. Plays Rose&apos;s introduction with captions. Rose is an AI-generated host.</span>
        </button>
      </div>
      <figcaption className="mt-4 flex items-start gap-2 text-xs text-secondary">
        <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Rose is Red Rose&apos;s AI-generated host, not a real person. Our team is a phone call away at{" "}
          <a href={PHONE_HREF} className="whitespace-nowrap font-medium text-accent hover:underline">
            {PHONE_DISPLAY}
          </a>
          .
        </span>
      </figcaption>

      {mounted && overlayVisible
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Rose's introduction, AI-generated video"
              className="fixed inset-0 z-[100]"
            >
              <div
                className="absolute inset-0 bg-black/85 backdrop-blur-sm transition-opacity duration-500"
                style={{ opacity: phase === "closing" ? 0 : 1 }}
                onClick={close}
                aria-hidden="true"
              />
              <div ref={boxRef} className="fixed overflow-hidden rounded-3xl bg-[#141414] shadow-2xl shadow-black/60 ring-1 ring-white/10">
                <video
                  ref={videoRef}
                  className="rose-video absolute inset-0 h-full w-full object-cover"
                  src={ROSE_VIDEO_SRC}
                  poster={ROSE_POSTER_SRC}
                  playsInline
                  preload="auto"
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    if (v.duration) setProgress(v.currentTime / v.duration);
                  }}
                  onEnded={() => setPhase("ended")}
                  onError={() => setFailed(true)}
                >
                  <track kind="captions" src={ROSE_CAPTIONS_SRC} srcLang="en" label="English" default />
                </video>

                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <span className="rose-door left-0" style={{ transform: doorsOpen ? "translateX(-101%)" : "none" }} />
                  <span className="rose-door right-0" style={{ transform: doorsOpen ? "translateX(101%)" : "none" }} />
                </div>

                <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-xs text-white">
                  AI-generated
                </span>
                <div className="absolute right-2 top-2 flex gap-1">
                  <button type="button" onClick={toggleMute} className="rose-ctl" aria-label={muted ? "Unmute" : "Mute"}>
                    {muted ? <VolumeX className="h-5 w-5" aria-hidden="true" /> : <Volume2 className="h-5 w-5" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleCaptions}
                    className="rose-ctl"
                    aria-label={captionsOn ? "Hide captions" : "Show captions"}
                    aria-pressed={captionsOn}
                  >
                    {captionsOn ? <Captions className="h-5 w-5" aria-hidden="true" /> : <CaptionsOff className="h-5 w-5" aria-hidden="true" />}
                  </button>
                  <button ref={closeRef} type="button" onClick={close} className="rose-ctl" aria-label="Close video">
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="absolute inset-x-4 bottom-3 h-[3px] rounded-full bg-white/20" aria-hidden="true">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${progress * 100}%` }} />
                </div>

                <div
                  ref={endRef}
                  className="absolute inset-0 flex flex-col justify-end gap-3 bg-gradient-to-b from-transparent via-black/40 to-black/95 p-6 transition-opacity duration-500"
                  style={{ opacity: ended ? 1 : 0 }}
                >
                  {failed ? (
                    <p className="text-sm text-white/90">
                      Rose&apos;s introduction could not play. Our team is a phone call away at{" "}
                      <a href={PHONE_HREF} className="font-semibold text-white underline">
                        {PHONE_DISPLAY}
                      </a>
                      .
                    </p>
                  ) : (
                    <p className="text-2xl font-semibold text-white">Ready when you are.</p>
                  )}
                  <Link
                    ref={bookRef}
                    href="/contact"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-700 px-6 font-semibold text-white hover:bg-brand-800 active:scale-[.98]"
                  >
                    {PRIMARY_CTA_LABEL}
                  </Link>
                  <button
                    type="button"
                    onClick={close}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 px-6 font-semibold text-white hover:border-white/60"
                  >
                    Explore on my own
                  </button>
                  {!failed ? (
                    <p className="text-xs text-white/75" aria-live="polite">
                      Rose steps back into the page in {Math.max(countdown, 0)}s
                    </p>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </figure>
  );
}
