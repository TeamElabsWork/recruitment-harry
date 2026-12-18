import { gsap } from "gsap";
import { hero } from "./heroState";

export interface HeroOverlayTargets {
  eyebrow: HTMLElement | null;
  line1: HTMLElement | null;
  line2: HTMLElement | null;
  copy: HTMLElement | null;
  ctas: HTMLElement | null;
  scrollCue: HTMLElement | null;
  chapters: (HTMLElement | null)[];
  maxim: HTMLElement | null;
  whiteout: HTMLElement | null;
}

/**
 * The entire hero choreography as one paused timeline of 10 units:
 *
 *   0 – 3    I.   The Awakening      camera approaches, headline parts, path runes ignite
 *   3 – 6.5  II.  The Unlocking      insignia + gate runes light, rings turn, serpents glide, pins retract
 *   6.5 – 10 III. Beyond the Chamber dust falls, the iris opens, light pours out, the camera passes through
 *
 * ScrollTrigger scrubs its progress; the "Enter the Chamber" button scrolls
 * the page through the same range, so both inputs share one state.
 */
export function buildHeroTimeline(el: HeroOverlayTargets, { mobile = false }: { mobile?: boolean } = {}) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });

  // ── I. The Awakening ──
  tl.to(hero, { camZ: 11, camY: 2.3, lookY: 4.6, duration: 3, ease: "sine.inOut" }, 0)
    .to(hero, { pathRunes: 1, duration: 2.6, ease: "power1.inOut" }, 0.2)
    .to(hero, { candleLift: 1, duration: 2.4, ease: "sine.inOut" }, 0.3)
    .to(hero, { gateGlow: 0.45, duration: 2.5 }, 0.5);

  if (el.eyebrow) tl.to(el.eyebrow, { autoAlpha: 0, y: -16, duration: 0.7, ease: "power1.in" }, 0.1);
  if (el.copy) tl.to(el.copy, { autoAlpha: 0, y: 18, duration: 0.8, ease: "power1.in" }, 0.15);
  if (el.ctas) tl.to(el.ctas, { autoAlpha: 0, y: 22, duration: 0.8, ease: "power1.in" }, 0.2);
  if (el.scrollCue) tl.to(el.scrollCue, { autoAlpha: 0, duration: 0.4 }, 0.05);
  if (el.line1) tl.to(el.line1, { yPercent: -120, ...(mobile ? {} : { letterSpacing: "0.32em" }), autoAlpha: 0, duration: 1.9, ease: "power2.in" }, 0.35);
  if (el.line2) tl.to(el.line2, { yPercent: 120, ...(mobile ? {} : { letterSpacing: "0.26em" }), autoAlpha: 0, duration: 1.9, ease: "power2.in" }, 0.45);

  // ── II. The Unlocking ──
  tl.to(hero, { insignia: 1, duration: 0.7, ease: "power2.out" }, 3.0)
    .to(hero, { gateRunes: 1, duration: 1.6, ease: "power1.inOut" }, 3.1)
    .to(hero, { ringA: 1, duration: 2.6, ease: "none" }, 3.5)
    .to(hero, { ringB: 1, duration: 2.4, ease: "none" }, 3.7)
    .to(hero, { ringC: 1, duration: 2.2, ease: "none" }, 3.9)
    .to(hero, { serpents: 1, duration: 2.4, ease: "none" }, 3.8)
    .to(hero, { core: 1, duration: 0.9, ease: "none" }, 5.5)
    .to(hero, { pins: 1, duration: 0.8, ease: "none" }, 5.8)
    .to(hero, { camZ: 8.6, camY: 3.4, lookY: 5.3, duration: 3.5, ease: "sine.inOut" }, 3)
    .to(hero, { shake: 1, duration: 0.6, ease: "power2.out" }, 3.5)
    .to(hero, { shake: 0.4, duration: 1.8 }, 4.1)
    .to(hero, { shake: 1, duration: 0.3 }, 5.9)
    .to(hero, { shake: 0, duration: 0.6 }, 6.2);

  // ── III. Beyond the Chamber ──
  tl.to(hero, { dust: 1, duration: 1.4 }, 6.4)
    .to(hero, { shake: 0.8, duration: 0.4 }, 6.6)
    .to(hero, { shake: 0, duration: 1.6 }, 7.0)
    .to(hero, { door: 1, duration: 2.2, ease: "none" }, 6.6)
    .to(hero, { beyond: 1, duration: 2.2, ease: "power1.in" }, 6.9)
    .to(hero, { camY: 5.2, lookY: 5.5, duration: 1.8, ease: "sine.inOut" }, 7.3)
    .to(hero, { lookZ: -32, duration: 2.0, ease: "power1.in" }, 8.0)
    .to(hero, { camZ: -12, duration: 2.4, ease: "power2.in" }, 7.6)
    .to(hero, { fov: 60, duration: 1.4, ease: "power2.in" }, 8.6);

  // chapter captions
  const chapterWindows: [number, number][] = [
    [0.6, 2.6],
    [3.2, 6.0],
    [6.8, 8.6],
  ];
  el.chapters.forEach((c, i) => {
    if (!c) return;
    const [a, b] = chapterWindows[i];
    tl.fromTo(c, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" }, a);
    tl.to(c, { autoAlpha: 0, y: -14, duration: 0.5, ease: "power2.in" }, b);
  });
  if (el.maxim) {
    tl.fromTo(el.maxim, { autoAlpha: 0, filter: "blur(6px)" }, { autoAlpha: 1, filter: "blur(0px)", duration: 0.8 }, 4.2);
    tl.to(el.maxim, { autoAlpha: 0, filter: "blur(6px)", duration: 0.6 }, 6.1);
  }

  // (No full-screen whiteout: the hero ends on the open gate and cuts straight to the vault.)

  // pad to exactly 10 units
  tl.set({}, {}, 10);
  return tl;
}
