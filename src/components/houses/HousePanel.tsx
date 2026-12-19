"use client";

import { useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import type { House, HouseId } from "@/config/houses";
import { SplitChars, useMagnetic } from "@/components/legacy/motion";
import styles from "./houses.module.css";

gsap.registerPlugin(useGSAP);

const ROMAN = ["i", "ii", "iii", "iv", "v"];

export interface HousePanelProps {
  house: House;
  /** Reveal the copy (masked lines rise, details fade in) */
  revealed: boolean;
  /** false: render statically (reduced motion) */
  animate: boolean;
  /** show the list of the house's domains (a preview while the crest is hovered) */
  domainsOpen: boolean;
  /** open the codex of disciplines at this house */
  onExplore: (id: HouseId) => void;
  onJoin: (id: HouseId) => void;
  /**
   * stage: the fixed-height desktop stage. Opening the domains folds the
   * narrative away so the panel keeps its height.
   * stacked: free-flowing mobile / reduced-motion layout.
   */
  variant: "stage" | "stacked";
}

/** The copy and actions for one house. Shared by the scrolling stage and the stacked layout. */
export function HousePanel({ house, revealed, animate, domainsOpen, onExplore, onJoin, variant }: HousePanelProps) {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(false);
  const join = useRef<HTMLDivElement>(null);
  useMagnetic(join, 0.28, animate);
  const p = house.palette;
  const listId = `house-${house.id}-domains`;
  const nameId = `house-${house.id}-name`;
  const stage = variant === "stage";
  const foldNarrative = stage && domainsOpen;

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const lines = el.querySelectorAll<HTMLElement>("[data-r='line']");
      const fades = el.querySelectorAll<HTMLElement>("[data-r='fade']");
      const rule = el.querySelectorAll<HTMLElement>("[data-r='rule']");
      const chars = el.querySelectorAll<HTMLElement>("[data-char]");
      const numeral = el.querySelectorAll<HTMLElement>("[data-r='numeral']");
      if (!animate) {
        gsap.set(chars, { yPercent: 0, rotateX: 0, opacity: 1 });
        if (numeral.length) gsap.set(numeral, { autoAlpha: 1, scale: 1, xPercent: 0 });
        gsap.set(lines, { yPercent: 0 });
        gsap.set(fades, { autoAlpha: 1, y: 0 });
        gsap.set(rule, { scaleX: 1 });
        return;
      }
      if (revealed) {
        shown.current = true;
        const tl = gsap.timeline();
        tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: "expo.out" }, 0);
        if (numeral.length) tl.fromTo(numeral, { autoAlpha: 0, scale: 1.35, xPercent: -8 }, { autoAlpha: 1, scale: 1, xPercent: 0, duration: 1.8, ease: "expo.out" }, 0);
        tl.fromTo(
          chars,
          { yPercent: 118, rotateX: -80, opacity: 0 },
          { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.2, ease: "expo.out", stagger: 0.035 },
          0.05,
        );
        tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.15, ease: "expo.out", stagger: 0.09 }, 0.25);
        tl.fromTo(fades, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.07 }, 0.3);
      } else if (!shown.current) {
        // never revealed yet: wait below the mask
        gsap.set(chars, { yPercent: 118, rotateX: -80, opacity: 0 });
        if (numeral.length) gsap.set(numeral, { autoAlpha: 0 });
        gsap.set(lines, { yPercent: 110 });
        gsap.set(fades, { autoAlpha: 0, y: 18 });
        gsap.set(rule, { scaleX: 0 });
      }
      // a house that was revealed stays legible while it slides out of frame
    },
    { dependencies: [revealed, animate], scope: root },
  );

  return (
    <div ref={root} className="relative" style={{ color: p.text }}>
      {stage && (
        <span
          aria-hidden
          className="t-monument pointer-events-none absolute -top-[0.42em] left-[-0.06em] select-none text-[clamp(9rem,min(19vw,32vh),20rem)] leading-none will-change-transform"
          style={{ color: "transparent", WebkitTextStroke: `1px ${p.glow}30`, transformOrigin: "20% 60%" }}
          data-r="numeral"
        >
          {house.numeral}
        </span>
      )}

      <p className="t-eyebrow relative flex flex-wrap items-center gap-x-4 gap-y-2" data-r="fade" style={{ color: p.glow }}>
        <span>House {house.numeral}</span>
        <span data-r="rule" aria-hidden className="block h-px w-12 origin-left" style={{ background: `${p.glow}99` }} />
        <span className="opacity-85">{house.identity.join(" · ")}</span>
      </p>

      <h3
        id={nameId}
        className="t-monument relative mt-5 text-[clamp(2.6rem,min(6vw,11vh),6.5rem)] squat:mt-3 squat:text-[clamp(2.3rem,min(6vw,10svh),5rem)] max-md:text-[clamp(2.4rem,12vw,4rem)]"
        style={{ perspective: "600px" }}
      >
        <span className={styles.mask}>
          <SplitChars text={house.name} className="block" charClassName="origin-[50%_100%]" />
        </span>
      </h3>

      <p className="t-editorial relative mt-3 text-[clamp(1.4rem,min(2.3vw,4vh),2.3rem)] italic squat:mt-1.5 max-md:text-[1.45rem]">
        <span className={styles.mask}>
          <span data-r="line" className="block opacity-90">
            {house.tagline}
          </span>
        </span>
      </p>

      <div className={styles.fold} data-open={!foldNarrative} inert={foldNarrative}>
        <div>
          <p className="t-narrative relative mt-6 max-w-[34rem] opacity-90 squat:mt-3 squat:!text-[1rem] squat:!leading-[1.55] max-md:text-[1.02rem]" data-r="fade">
            {house.summary}
          </p>
          <p className="relative mt-4 flex max-w-[34rem] gap-3 font-[family-name:var(--font-editorial)] text-[1.05rem] italic leading-snug opacity-75 squat:mt-2.5 squat:text-[0.98rem]" data-r="fade">
            <span aria-hidden className="mt-[0.7em] block h-px w-6 shrink-0" style={{ background: p.accent }} />
            <span>{house.environment}</span>
          </p>
        </div>
      </div>

      <div className="relative mt-7 max-w-[36rem] squat:mt-3" data-r="fade">
        <button
          type="button"
          className="t-eyebrow group flex min-h-11 items-center gap-3 py-2 opacity-85 transition-opacity hover:opacity-100"
          onClick={() => onExplore(house.id)}
          data-cursor-house={house.id}
        >
          {`Explore the ${house.domains.length} ${house.domains.length === 1 ? "discipline" : "disciplines"}`}
          <svg aria-hidden viewBox="0 0 24 12" className="h-3 w-6 transition-transform duration-500 group-hover:translate-x-1.5">
            <path d="M0 6 H22 M17 1 L22 6 L17 11" fill="none" stroke={p.glow} strokeWidth="1.2" />
          </svg>
        </button>
        <div id={listId} className={styles.domains} data-open={domainsOpen} inert={!domainsOpen}>
          <div>
            <ul className={`mt-2 border-t ${stage ? "grid grid-cols-2 gap-x-6" : ""}`} style={{ borderColor: `${p.glow}33` }}>
              {house.domains.map((d, i) => (
                <li
                  key={d.id}
                  className={`${styles.domainItem} grid grid-cols-[1.8rem_1fr] gap-x-2 border-b ${stage ? "py-2.5" : "py-3"}`}
                  style={{ borderColor: `${p.glow}22`, "--i": i } as CSSProperties}
                >
                  <span className="t-editorial pt-[0.1em] text-[1.05rem] italic" style={{ color: p.glow }}>
                    {ROMAN[i]}.
                  </span>
                  <span>
                    <span className="block font-[family-name:var(--font-editorial)] text-[1.25rem] leading-tight">{d.label}</span>
                    <span className="t-ui mt-1 block text-[0.8rem] leading-relaxed opacity-75">{d.blurb}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="relative mt-7 inline-block squat:mt-3" data-r="fade">
        <div ref={join} className="inline-block">
        <button type="button" className="btn-arcane" onClick={() => onJoin(house.id)} data-cursor="glow" aria-label={`Join this house: ${house.title}`}>
          <span className="btn-corner tl" />
          <span className="btn-corner tr" />
          <span className="btn-corner bl" />
          <span className="btn-corner br" />
          Join this house
        </button>
        </div>
      </div>
    </div>
  );
}
