"use client";

import type Lenis from "lenis";

let lenis: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  lenis = l;
}

export function getLenis() {
  return lenis;
}

export interface ScrollOpts {
  duration?: number;
  offset?: number;
  immediate?: boolean;
  easing?: (t: number) => number;
  onComplete?: () => void;
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Scroll to an element, selector or y position, through Lenis when available. */
export function scrollToTarget(target: string | HTMLElement | number, opts: ScrollOpts = {}) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenis) {
    lenis.scrollTo(target, {
      duration: opts.duration ?? 1.6,
      offset: opts.offset ?? 0,
      immediate: opts.immediate ?? reduced,
      easing: opts.easing ?? easeInOutCubic,
      lock: (opts.duration ?? 0) > 3,
      force: true,
      onComplete: opts.onComplete,
    });
    return;
  }
  let y: number;
  if (typeof target === "number") y = target;
  else {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    y = el.getBoundingClientRect().top + window.scrollY;
  }
  window.scrollTo({ top: y + (opts.offset ?? 0), behavior: reduced || opts.immediate ? "instant" : "smooth" });
  opts.onComplete?.();
}

/**
 * Travel to a far-off part of the page without racing through everything in
 * between: a dark veil falls, the page jumps, and the veil lifts on arrival.
 * `onArrive` runs just as the veil starts to lift.
 */
export function veilJump(target: string | HTMLElement, onArrive?: () => void) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    scrollToTarget(target, { immediate: true });
    onArrive?.();
    return;
  }
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  Object.assign(veil.style, {
    position: "fixed",
    inset: "0",
    zIndex: "60",
    background: "#080b09",
    opacity: "0",
    pointerEvents: "none",
    transition: "opacity 320ms cubic-bezier(0.65,0,0.35,1)",
  });
  document.body.appendChild(veil);
  requestAnimationFrame(() => {
    veil.style.opacity = "1";
  });
  window.setTimeout(() => {
    scrollToTarget(target, { immediate: true });
    // two frames for every scroll-driven scene to settle at the new position
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        onArrive?.();
        veil.style.transition = "opacity 700ms cubic-bezier(0.22,1,0.36,1)";
        veil.style.opacity = "0";
        window.setTimeout(() => veil.remove(), 760);
      }),
    );
  }, 340);
}
