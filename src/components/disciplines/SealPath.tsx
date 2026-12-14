"use client";

import { useRef, type CSSProperties } from "react";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PAUSE_ROOT, usePauseOffscreen } from "@/components/legacy/motion";
import { gsap, prefersReducedMotion } from "./visuals/gsap";
import { GOLD_INK, JOIN_STEPS, ROMAN } from "./content";
import styles from "./codex.module.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * The four joining steps, ported from the E Labs ProcessCircuit: the copper
 * trace becomes an enchanted gilt path, and the four chips become seals that
 * ignite as the path reaches them.
 */

/** One sigil per step, drawn inside a 100×100 seal. */
const SIGILS = [
  // Apply: a quill over a line of ink
  "M34 68 C42 54 54 40 70 30 C68 46 58 58 44 64 Z M34 68 L28 74 M44 64 L52 52 M30 76 H70",
  // Screening task: a crucible with rising sparks
  "M42 30 H58 M45 30 V44 L32 68 H68 L55 44 V30 M38 58 H62 M50 22 V18 M42 24 L40 20 M58 24 L60 20",
  // Interview: two crescents facing each other
  "M44 32 A18 18 0 1 0 44 68 A13 13 0 1 1 44 32 Z M56 32 A18 18 0 1 1 56 68 A13 13 0 1 0 56 32 Z",
  // Onboard: a key
  "M28 50 A9 9 0 1 0 46 50 A9 9 0 1 0 28 50 Z M46 50 H74 M66 50 V60 M73 50 V57",
];

/** Gentle wave across the four seals at x = 125, 375, 625, 875 (y = 80). */
const PATH = "M0 80 C60 80 70 80 125 80 C190 80 200 30 250 30 C300 30 310 80 375 80 C440 80 450 130 500 130 C550 130 560 80 625 80 C690 80 700 30 750 30 C800 30 810 80 875 80 C930 80 940 80 1000 80";

const EMBERS = [-22, -8, 6, 18, 28].map((dx, i) => ({ dx, d: 2.6 + (i % 3) * 0.7, delay: -i * 0.8, left: 30 + i * 10 }));

function Seal({ i }: { i: number }) {
  return (
    <div className="relative mx-auto h-[84px] w-[84px] md:h-[132px] md:w-[132px]">
      <div
        aria-hidden="true"
        className={`${styles.sealGlow} absolute inset-[-45%] rounded-full`}
        style={{ background: `radial-gradient(closest-side, ${GOLD_INK}40, ${GOLD_INK}10 55%, transparent 75%)` }}
      />
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`seal-wax-${i}`} cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#2a2214" />
            <stop offset="0.7" stopColor="#120e08" />
            <stop offset="1" stopColor="#080605" />
          </radialGradient>
        </defs>
        <g className={styles.sealCore} style={{ transformOrigin: "50px 50px" }}>
          <circle cx="50" cy="50" r="44" fill={`url(#seal-wax-${i})`} stroke={GOLD_INK} strokeOpacity="0.6" strokeWidth="0.8" />
          <circle cx="50" cy="50" r="38" fill="none" stroke={GOLD_INK} strokeOpacity="0.35" strokeWidth="0.5" />
          <path className={styles.sealSigil} pathLength={1} d={SIGILS[i]} fill="none" stroke={GOLD_INK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
      {/* turning rune ring */}
      <div aria-hidden="true" className={`${styles.sealRing} absolute inset-[-12%]`}>
        <svg viewBox="0 0 100 100" className={`h-full w-full ${i % 2 ? styles.spinRev : styles.spin}`} style={{ "--d": `${36 + i * 6}s` } as CSSProperties}>
          <circle cx="50" cy="50" r="48" fill="none" stroke={GOLD_INK} strokeOpacity="0.55" strokeWidth="0.4" strokeDasharray="0.6 2.4" />
          <circle cx="50" cy="50" r="45" fill="none" stroke={GOLD_INK} strokeOpacity="0.3" strokeWidth="0.3" />
          {Array.from({ length: 12 }, (_, k) => (
            <path key={k} d="M50 1.5 L51.4 4.6 L50 7.4 L48.6 4.6 Z" fill={GOLD_INK} fillOpacity={k % 3 === 0 ? 0.9 : 0.4} transform={`rotate(${k * 30} 50 50)`} />
          ))}
        </svg>
      </div>
      <div aria-hidden="true" className="absolute inset-0">
        {EMBERS.map((e, k) => (
          <span
            key={k}
            className={`${styles.ember} absolute top-[20%] h-[3px] w-[3px] rounded-full`}
            style={{ left: `${e.left}%`, background: GOLD_INK, boxShadow: `0 0 6px ${GOLD_INK}`, "--dx": `${e.dx}px`, "--d": `${e.d}s`, "--delay": `${e.delay}s` } as CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}

export function SealPath() {
  const root = useRef<HTMLDivElement>(null);
  usePauseOffscreen(root);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const q = gsap.utils.selector(el);
      const seals = q("[data-seal]");
      if (prefersReducedMotion()) {
        seals.forEach((s) => s.setAttribute("data-lit", ""));
        return;
      }
      // Fires both ways while scrubbing: forward lights a seal, backward lets it cool.
      const light = (tl: gsap.core.Timeline, i: number, at: number) =>
        tl.call(
          () => {
            const on = (tl.scrollTrigger?.direction ?? 1) === 1;
            seals[i]?.toggleAttribute("data-lit", on);
          },
          undefined,
          at,
        );

      gsap.fromTo(q("[data-seal-head]"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 75%", once: true } });

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: q("[data-seal-track]")[0], start: "top 78%", end: "bottom 45%", scrub: 0.7 } });
        const path = q("[data-path-live]")[0] as unknown as SVGPathElement;
        const quill = q("[data-quill]")[0] as HTMLElement;
        const box = q("[data-path-box]")[0] as HTMLElement;
        const len = path.getTotalLength();
        const state = { p: 0 };
        const place = () => {
          const pt = path.getPointAtLength(state.p * len);
          gsap.set(quill, { x: (pt.x / 1000) * box.offsetWidth, y: (pt.y / 160) * box.offsetHeight, opacity: state.p > 0.002 && state.p < 0.998 ? 1 : 0 });
        };
        tl.fromTo(path, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1 }, 0).to(state, { p: 1, duration: 1, onUpdate: place }, 0);
        place();
        [0.125, 0.375, 0.625, 0.875].forEach((x, i) => light(tl, i, x));
      });
      mm.add("(max-width: 767px)", () => {
        const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: q("[data-seal-track]")[0], start: "top 70%", end: "bottom 55%", scrub: 0.6 } });
        tl.fromTo(q("[data-vline]"), { scaleY: 0 }, { scaleY: 1, duration: 1, transformOrigin: "50% 0%" }, 0);
        [0.04, 0.34, 0.64, 0.94].forEach((x, i) => light(tl, i, x));
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className={`${PAUSE_ROOT} relative overflow-hidden px-5 py-20 md:px-10 md:py-28`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_55%,rgba(217,191,127,0.06),transparent_70%)]" />
      <div className="relative mx-auto max-w-[1240px]">
        <div className="flex flex-col items-center text-center">
          <p data-seal-head className="t-eyebrow text-gold">
            How joining works
          </p>
          <h3 data-seal-head className="mt-4 font-editorial text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.05] text-ivory">
            Four seals, <em className="text-gilded not-italic">one path.</em>
          </h3>
          <p data-seal-head className="t-narrative mt-4 max-w-[44ch] text-[1rem] text-parchment/65">
            Each seal breaks in turn as you walk the path, from your first page to your first project.
          </p>
        </div>

        <div data-seal-track className="relative mt-14 md:mt-20">
          {/* desktop: the enchanted path */}
          <svg aria-hidden="true" viewBox="0 0 1000 160" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-[-14px] hidden h-[160px] w-full overflow-visible md:block">
            <path d={PATH} fill="none" stroke={GOLD_INK} strokeOpacity="0.14" strokeWidth="1.2" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
            <path data-path-live d={PATH} fill="none" stroke={GOLD_INK} strokeWidth="1.6" style={{ filter: `drop-shadow(0 0 5px ${GOLD_INK}99)` }} />
          </svg>
          {/* quill tip that follows the path (HTML, so it stays round while the path stretches) */}
          <div data-path-box aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[-14px] hidden h-[160px] md:block">
            <span data-quill className="absolute left-0 top-0 -ml-[11px] -mt-[11px] block h-[22px] w-[22px] rounded-full opacity-0 will-change-transform" style={{ background: `radial-gradient(circle, #fff3d0 0 18%, ${GOLD_INK}88 30%, transparent 70%)` }} />
          </div>
          {/* mobile: a vertical gilt line */}
          <div aria-hidden="true" className="absolute bottom-10 left-[42px] top-10 w-px bg-gold/15 md:hidden">
            <div data-vline className="h-full w-full bg-gold-bright shadow-[0_0_8px_rgba(217,191,127,0.7)] will-change-transform" />
          </div>

          <ol className="relative grid gap-12 md:grid-cols-4 md:gap-6">
            {JOIN_STEPS.map((s, i) => (
              <li key={s.title} data-seal className={`${styles.seal} grid grid-cols-[84px_1fr] items-start gap-5 md:block`}>
                <Seal i={i} />
                <div className={`${styles.sealText} md:mt-10 md:text-center`}>
                  <p className="font-ui font-medium uppercase tracking-[0.36em] text-[0.56rem] text-gold">Seal {ROMAN[i]}</p>
                  <h4 className="mt-2 font-editorial text-[1.7rem] leading-tight text-ivory md:text-[1.9rem]">{s.title}</h4>
                  <p className="t-narrative mt-2 text-[1rem] leading-[1.6] text-parchment/75 md:mx-auto md:max-w-[26ch]">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
