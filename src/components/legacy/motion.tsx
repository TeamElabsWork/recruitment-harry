"use client";

/**
 * Small motion toolkit shared by the houses, legacy, projects and sorting
 * sections. Everything here animates transform and opacity only, and every
 * looping animation is paused while its section is off screen.
 */

import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import arcane from "./arcane.module.css";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Text split into letters for staggered reveals. Screen readers get the
 * whole string once; the letters are hidden from them. Words never break
 * across lines.
 */
export function SplitChars({ text, className = "", charClassName = "" }: { text: string; className?: string; charClassName?: string }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, wi) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {Array.from(w).map((c, ci) => (
              <span key={ci} data-char className={`inline-block will-change-transform ${charClassName}`}>
                {c}
              </span>
            ))}
            {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Words as spans, for scroll-scrubbed reading reveals. */
export function SplitWords({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i} data-word className="inline-block">
            {w}
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </span>
    </>
  );
}

/** Letters rise from behind a mask with a slight 3D tilt. */
export function revealChars(targets: Element[] | NodeListOf<Element>, vars: gsap.TweenVars = {}) {
  return gsap.fromTo(
    targets,
    { yPercent: 115, rotateX: -70, opacity: 0, transformOrigin: "50% 100%" },
    { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.1, ease: "expo.out", stagger: 0.028, ...vars },
  );
}

/**
 * Plays an idle (looping) timeline only while `trigger` is on screen.
 * Returns the ScrollTrigger so callers can kill it.
 */
export function playWhileVisible(trigger: Element, tl: gsap.core.Animation) {
  tl.pause();
  return ScrollTrigger.create({
    trigger,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => (self.isActive ? tl.play() : tl.pause()),
  });
}

/**
 * Magnetic hover: the element drifts toward the pointer while it is over
 * it, and springs back when it leaves. Mouse only.
 */
export function useMagnetic(ref: RefObject<HTMLElement | null>, strength = 0.32, enabled = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || prefersReducedMotion()) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [ref, strength, enabled]);
}

/**
 * Scroll-velocity skew: elements lean slightly into fast scrolling and
 * settle when it stops. Call inside a gsap context.
 */
export function velocitySkew(targets: Element[], max = 3.5) {
  if (!targets.length) return null;
  const setters = targets.map((t) => gsap.quickTo(t, "skewY", { duration: 0.5, ease: "power3.out" }));
  // scrolling stops without a final zero-velocity update, so settle back explicitly
  const settle = gsap.delayedCall(0.14, () => setters.forEach((s) => s(0))).pause();
  return ScrollTrigger.create({
    trigger: targets[0].parentElement?.closest("ol,ul,section") ?? targets[0],
    start: "top bottom",
    end: "bottom top",
    onUpdate: (self) => {
      const v = gsap.utils.clamp(-max, max, self.getVelocity() / -400);
      setters.forEach((s) => s(v));
      settle.restart(true);
    },
    onToggle: (self) => {
      if (!self.isActive) setters.forEach((s) => s(0));
    },
  });
}

/** Class that lets usePauseOffscreen freeze every CSS animation inside an element. */
export const PAUSE_ROOT = arcane.root;

/**
 * Pauses all CSS animations inside `ref` (add PAUSE_ROOT to its className)
 * while it is off screen, so looping motion graphics cost nothing there.
 */
export function usePauseOffscreen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.setAttribute("data-paused", "");
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.removeAttribute("data-paused") : el.setAttribute("data-paused", "")), { rootMargin: "10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}
