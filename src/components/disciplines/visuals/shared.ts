"use client";

import { useId, type RefObject } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "./gsap";
import styles from "./visuals.module.css";

/**
 * Ported from the E Labs site's domain visuals and re-inked for the Chamber:
 * the neutral greys of the original become warm sepia and gold, so every
 * plate reads as gilt engraving on obsidian.
 */
export interface VisualProps {
  /** ink colour of the plate (gold by default) */
  accent: string;
  /** compact version: fewer labels, same motion */
  mini?: boolean;
  className?: string;
}

export const FG = "#f2e6c4";
export const MUTED = "#a8925f";
export const DIM = "#5f4f30";
export const PANEL = "#15110b";
export const PANEL2 = "#1b160e";
export const LINE = "rgb(217 191 127 / 0.14)";
export const LINE2 = "rgb(217 191 127 / 0.28)";
export const BG = "#090705";

export const BLINK = styles.blink;

/** useId() output is not safe inside url(#...) references; strip it to [a-z0-9]. */
export function useSvgId(prefix: string) {
  return prefix + useId().replace(/[^a-zA-Z0-9]/g, "");
}

type Build = (
  tl: gsap.core.Timeline,
  /** register an extra free-running animation so it pauses offscreen too */
  also: <T extends gsap.core.Animation>(a: T) => T,
) => number | void;

/**
 * Builds a looping timeline scoped to `scope` that only runs while the visual is on screen.
 * `build` may return a 0..1 progress used as the still frame for reduced motion (default 0.6).
 */
export function useVisualLoop(scope: RefObject<Element | null>, build: Build, deps: unknown[] = []) {
  useGSAP(
    () => {
      const el = scope.current;
      if (!el) return;
      const extras: gsap.core.Animation[] = [];
      const tl = gsap.timeline({ repeat: -1, paused: true });
      const poster = build(tl, (a) => {
        a.pause();
        extras.push(a);
        return a;
      });
      if (prefersReducedMotion()) {
        tl.progress(typeof poster === "number" ? poster : 0.6).pause();
        extras.forEach((a) => a.progress(0.5).pause());
        return;
      }
      const all = [tl, ...extras];
      const io = new IntersectionObserver(
        ([entry]) => all.forEach((a) => (entry.isIntersecting ? a.play() : a.pause())),
        { rootMargin: "60px" },
      );
      io.observe(el);
      return () => io.disconnect();
    },
    { scope, dependencies: deps },
  );
}

/** deterministic pseudo random, same on server and client */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const r2 = (n: number) => Math.round(n * 100) / 100;

/** move `el` along `path` between `at` and `at + duration`, fading in and out at the ends */
export function travel(
  tl: gsap.core.Timeline,
  el: gsap.TweenTarget,
  path: SVGPathElement,
  at: number,
  duration: number,
  opts: { autoRotate?: boolean; ease?: string } = {},
) {
  tl.to(
    el,
    {
      motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: opts.autoRotate ?? false },
      duration,
      ease: opts.ease ?? "none",
    },
    at,
  )
    .to(el, { opacity: 1, duration: duration * 0.15 }, at)
    .to(el, { opacity: 0, duration: duration * 0.15 }, at + duration * 0.85);
}
