"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import { SITE } from "@/config/site";
import type { HeroOverlayTargets } from "./HeroTimeline";

export interface HeroOverlayHandle {
  targets: () => HeroOverlayTargets;
  revealEls: () => HTMLElement[];
}

/**
 * Transparent editorial layer above the WebGL chamber. No cards: type sits
 * directly on the scene, kept legible by a low gradient and the vignette.
 */
export const HeroOverlay = forwardRef<HeroOverlayHandle>(function HeroOverlay(_props, ref) {
  const eyebrow = useRef<HTMLParagraphElement>(null);
  const line1 = useRef<HTMLSpanElement>(null);
  const line2 = useRef<HTMLSpanElement>(null);
  const copy = useRef<HTMLParagraphElement>(null);
  const ctas = useRef<HTMLDivElement>(null);
  const scrollCue = useRef<HTMLDivElement>(null);
  const ch1 = useRef<HTMLParagraphElement>(null);
  const ch2 = useRef<HTMLParagraphElement>(null);
  const ch3 = useRef<HTMLParagraphElement>(null);
  const maxim = useRef<HTMLParagraphElement>(null);
  const whiteout = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    targets: () => ({
      eyebrow: eyebrow.current,
      line1: line1.current,
      line2: line2.current,
      copy: copy.current,
      ctas: ctas.current,
      scrollCue: scrollCue.current,
      chapters: [ch1.current, ch2.current, ch3.current],
      maxim: maxim.current,
      whiteout: whiteout.current,
    }),
    revealEls: () =>
      [eyebrow.current, line1.current?.firstElementChild, line2.current?.firstElementChild, copy.current, ctas.current, scrollCue.current].filter(
        Boolean,
      ) as HTMLElement[],
  }));

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* legibility gradient at the base */}
      <div className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-obsidian/70 via-obsidian/20 to-transparent" />

      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pt-[14vh] text-center">
        <h1 className="t-monument text-ivory" style={{ fontSize: "clamp(2.4rem, 6.2vw, 6.4rem)" }}>
          <span ref={line1} className="block overflow-hidden pb-[0.08em]">
            <span className="text-gilded block" data-reveal-line>
              The Chamber
            </span>
          </span>
          <span ref={line2} className="block overflow-hidden pb-[0.08em]">
            <span className="block text-[0.62em] tracking-[0.14em] text-ivory/95" data-reveal-line>
              of Innovation
            </span>
          </span>
        </h1>

      </div>

      {/* chapter captions revealed by the scroll sequence */}
      <div className="absolute left-6 top-1/2 -translate-y-1/2 sm:left-12" aria-hidden>
        {[
          [ch1, "I", "The Awakening"],
          [ch2, "II", "The Unlocking"],
          [ch3, "III", "Beyond the Chamber"],
        ].map(([r, num, label]) => (
          <p
            key={label as string}
            ref={r as React.RefObject<HTMLParagraphElement>}
            className="invisible absolute left-0 top-0 whitespace-nowrap opacity-0"
          >
            <span className="t-eyebrow block text-gold/80">Chapter {num as string}</span>
            <span className="t-editorial mt-2 block text-3xl italic text-ivory/90 sm:text-4xl">{label as string}</span>
          </p>
        ))}
      </div>

      <p
        ref={maxim}
        className="t-editorial invisible absolute inset-x-6 bottom-[14vh] text-center text-2xl italic text-parchment/90 opacity-0 sm:text-3xl"
        aria-hidden
      >
        {SITE.secondaryTagline}
      </p>

      <div
        ref={whiteout}
        className="absolute inset-0 opacity-0"
        style={{ background: "radial-gradient(ellipse at 50% 45%, #fff6e2 0%, #f2e2bd 40%, #d8c6a0 100%)" }}
        aria-hidden
      />
    </div>
  );
});
