"use client";

import { useRef, type CSSProperties } from "react";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HOUSES } from "@/config/houses";
import { RuneCircle } from "@/components/legacy/ArcaneBackdrop";
import { PAUSE_ROOT, SplitChars, revealChars, usePauseOffscreen } from "@/components/legacy/motion";
import { gsap, prefersReducedMotion } from "./visuals/gsap";
import { CODEX_INTRO, FOLIOS, GOLD_INK, ROMAN } from "./content";
import styles from "./codex.module.css";

gsap.registerPlugin(ScrollTrigger);

const r2 = (n: number) => Math.round(n * 100) / 100;

/* The fifteen disciplines sit on an ellipse, grouped by house with a gap between houses. */
const W = 1100;
const H = 700;
const CX = W / 2;
const CY = H / 2;
const RX = 492;
const RY = 296;
const SLOTS = FOLIOS.length + HOUSES.length;

const NODES = (() => {
  let slot = 0;
  return HOUSES.flatMap((house) => {
    const out = house.domains.map((d) => {
      const a = -Math.PI / 2 + ((slot + 0.5) / SLOTS) * Math.PI * 2 + 0.06;
      slot++;
      const x = CX + Math.cos(a) * RX;
      const y = CY + Math.sin(a) * RY;
      return { id: d.id, label: d.label, x: r2(x), y: r2(y), cos: Math.cos(a), sin: Math.sin(a), house: house.id };
    });
    slot++;
    return out;
  });
})();

/** House numerals sit in the gaps between their groups. */
const HOUSE_MARKS = (() => {
  let slot = 0;
  return HOUSES.map((house) => {
    slot += house.domains.length;
    const a = -Math.PI / 2 + ((slot + 0.5) / SLOTS) * Math.PI * 2 + 0.06;
    slot++;
    return { id: house.id, numeral: house.numeral, x: r2(CX + Math.cos(a) * RX), y: r2(CY + Math.sin(a) * RY) };
  });
})();

/** A constellation through every node, each house closing on its own first star. */
const CONSTELLATION = HOUSES.map((house) => {
  const pts = NODES.filter((n) => n.house === house.id);
  // pull the chord inward so the links read as a figure inside the ring
  const inner = pts.map((p) => [r2(CX + (p.x - CX) * 0.8), r2(CY + (p.y - CY) * 0.8)]);
  return `M${pts[0].x} ${pts[0].y} ` + inner.map(([x, y]) => `L${x} ${y}`).join(" ") + ` L${pts[pts.length - 1].x} ${pts[pts.length - 1].y}`;
}).join(" ");

const ELLIPSE = `M${CX} ${CY - RY} A${RX} ${RY} 0 1 1 ${CX - 0.01} ${CY - RY} Z`;

export function CodexIntro({ onOpen }: { onOpen: (id: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  usePauseOffscreen(root);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const q = gsap.utils.selector(el);
      if (prefersReducedMotion()) return;

      // the title is inked on arrival so the stage is never empty
      gsap.set(q("[data-intro-in]"), { opacity: 0, y: 24 });
      const intro = gsap.timeline({ paused: true });
      intro
        .add(revealChars(q("[data-intro-title] [data-char]"), { stagger: 0.035 }), 0)
        .to(q("[data-intro-in]"), { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", stagger: 0.12 }, 0.35);
      ScrollTrigger.create({ trigger: el, start: "top 65%", once: true, onEnter: () => intro.play() });

      // the ring is drawn by the scroll
      gsap.set(q("[data-node]"), { scale: 0, opacity: 0, transformOrigin: "50% 50%" });
      gsap.set(q("[data-node-label]"), { opacity: 0, y: 8 });
      gsap.set(q("[data-house-mark]"), { opacity: 0 });
      const build = (tl: gsap.core.Timeline) =>
        tl
          .fromTo(q("[data-ring]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 1 }, 0)
          .to(q("[data-node]"), { scale: 1, opacity: 1, duration: 0.18, stagger: 0.055, ease: "back.out(2.4)" }, 0.08)
          .to(q("[data-node-label]"), { opacity: 1, y: 0, duration: 0.2, stagger: 0.055 }, 0.12)
          .to(q("[data-house-mark]"), { opacity: 1, duration: 0.2, stagger: 0.2 }, 0.3)
          .fromTo(q("[data-links]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.9 }, 0.45)
          .fromTo(q("[data-orrery]"), { scale: 0.86, rotate: -24 }, { scale: 1, rotate: 0, duration: 1.4 }, 0)
          .to({}, { duration: 0.15 });
      const mm = gsap.matchMedia();
      // large screens: the ring is drawn by the scroll
      mm.add("(min-width: 768px)", () => {
        const tl = build(gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top 75%", end: "bottom bottom", scrub: 0.8 } }));
        // Then the constellation gathers: every star falls into the centre, where the
        // orb that becomes the Sorting Ceremony's armillary is born (see CeremonyStage).
        const at = tl.duration();
        tl.to(q("[data-intro-copy]"), { opacity: 0, y: -80, duration: 0.45, ease: "power1.in" }, at)
          .to(q("[data-node-label]"), { opacity: 0, duration: 0.25 }, at)
          .to(q("[data-house-mark]"), { opacity: 0, duration: 0.25 }, at)
          .to(q("[data-orrery-fade]"), { opacity: 0, duration: 0.5 }, at)
          .to(q("[data-scrim]"), { opacity: 0, duration: 0.5 }, at + 0.1)
          .to(q("[data-links]"), { drawSVG: "50% 50%", duration: 0.5 }, at + 0.05)
          .to(q("[data-ring]"), { drawSVG: "50% 50%", duration: 0.65 }, at + 0.1)
          .to(q("[data-orrery]"), { rotate: 28, duration: 1 }, at)
          .to(
            q("[data-node]"),
            { x: (i: number) => CX - NODES[i].x, y: (i: number) => CY - NODES[i].y, scale: 0.35, duration: 0.7, ease: "power2.in", stagger: { each: 0.018, from: "random" } },
            at + 0.1,
          )
          .to(q("[data-node]"), { opacity: 0, duration: 0.12 }, at + 0.86)
          .to({}, { duration: 0.8 });
        // where (0..1 of this scroll) the stars arrive in the centre, for the orb's timing
        el.dataset.gather = ((at + 0.78) / tl.duration()).toFixed(4);
      });
      // phones: drawn once on arrival (scrubbing a viewport-wide SVG repaints it every frame)
      mm.add("(max-width: 767px)", () => {
        const tl = build(gsap.timeline({ paused: true, defaults: { ease: "power1.inOut" } })).timeScale(0.55);
        ScrollTrigger.create({ trigger: el, start: "top 60%", once: true, onEnter: () => tl.play() });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} data-codex-intro className={`${PAUSE_ROOT} relative motion-safe:h-[230vh] motion-safe:md:h-[320vh]`}>
      <div className="relative h-[100svh] min-h-[620px] overflow-hidden motion-safe:sticky motion-safe:top-0">
        {/* The great rune circle behind this stage is shared with the Sorting Ceremony (see CeremonyStage). */}

        {/* The orrery of disciplines */}
        <div className="absolute left-1/2 top-1/2 w-[168vw] max-w-[1180px] -translate-x-1/2 -translate-y-1/2 md:w-[92vw]" style={{ aspectRatio: `${W} / ${H}` }}>
          <div data-orrery className="absolute inset-0 will-change-transform">
            <div data-orrery-fade className="absolute inset-0">
              <RuneCircle color={GOLD_INK} seed={11} className="absolute left-1/2 top-1/2 aspect-square h-[78%] -translate-x-1/2 -translate-y-1/2 opacity-25" style={{ "--d": "180s" } as CSSProperties} spin="spinRev" />
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <ellipse data-orrery-fade cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke={GOLD_INK} strokeOpacity="0.1" strokeWidth="1" />
              <path data-ring d={ELLIPSE} fill="none" stroke={GOLD_INK} strokeOpacity="0.55" strokeWidth="1.2" />
              <ellipse data-orrery-fade cx={CX} cy={CY} rx={RX + 14} ry={RY + 14} fill="none" stroke={GOLD_INK} strokeOpacity="0.16" strokeWidth="0.8" strokeDasharray="1 7" />
              <path data-links d={CONSTELLATION} fill="none" stroke={GOLD_INK} strokeOpacity="0.32" strokeWidth="0.8" strokeLinejoin="round" />
              {HOUSE_MARKS.map((m) => (
                <text key={m.id} data-house-mark x={m.x} y={m.y + 6} textAnchor="middle" fontSize="22" fontWeight="600" fill={GOLD_INK} fillOpacity="0.8" className="font-editorial">
                  {m.numeral}
                </text>
              ))}
              {NODES.map((n, i) => (
                <g key={n.id} transform={`translate(${n.x} ${n.y})`}>
                  <g data-node>
                    <circle r="13" fill="#0b0906" stroke={GOLD_INK} strokeOpacity="0.5" strokeWidth="0.8" />
                    <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" fill={GOLD_INK} />
                    <circle r="20" fill="none" stroke={GOLD_INK} strokeOpacity="0.18" strokeDasharray="1 4" />
                    <text y="-24" textAnchor="middle" fontSize="11" fontWeight="600" fill={GOLD_INK} fillOpacity="0.6" className="font-editorial max-md:hidden">
                      {ROMAN[i]}
                    </text>
                  </g>
                </g>
              ))}
            </svg>

            {/* Labels are buttons that open the folio */}
            <ul className="absolute inset-0 hidden lg:block" aria-label="Open a discipline in the codex">
              {NODES.map((n) => {
                const side = n.cos > 0.25 ? "left" : n.cos < -0.25 ? "right" : "center";
                const tx = side === "left" ? "0%" : side === "right" ? "-100%" : "-50%";
                const ty = n.sin > 0.6 ? "18px" : n.sin < -0.6 ? "calc(-100% - 18px)" : "-50%";
                const off = 30;
                return (
                  <li
                    key={n.id}
                    className="absolute"
                    style={{
                      left: `${((n.x + (side === "left" ? off : side === "right" ? -off : 0)) / W) * 100}%`,
                      top: `${(n.y / H) * 100}%`,
                      transform: `translate(${tx}, ${ty})`,
                    }}
                  >
                    <button
                      type="button"
                      data-node-label
                      onClick={() => onOpen(n.id)}
                      className={`font-ui font-medium uppercase block max-w-[11rem] whitespace-normal py-1 text-[0.62rem] leading-[1.5] tracking-[0.3em] text-parchment/70 transition-colors duration-300 hover:text-gold-bright focus-visible:text-gold-bright ${side === "right" ? "text-right" : side === "left" ? "text-left" : "text-center"}`}
                    >
                      {n.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* a soft scrim keeps the title legible over the engraving */}
        <div aria-hidden="true" data-scrim className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[120%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(8,11,9,0.82),rgba(8,11,9,0.45)_60%,transparent)] md:w-[62%]" />

        {/* Title */}
        <div data-intro-copy className="relative z-10 mx-auto flex h-full max-w-[44rem] flex-col items-center justify-center px-6 text-center">
          <div data-intro-in className="flex items-center gap-4">
            <span aria-hidden="true" className="hidden h-px w-14 bg-gold/50 md:block" />
            <p className="font-ui font-medium uppercase tracking-[0.36em] whitespace-nowrap text-[0.52rem] text-gold max-md:tracking-[0.2em] md:text-[0.68rem]">Fifteen disciplines · Four houses</p>
            <span aria-hidden="true" className="hidden h-px w-14 bg-gold/50 md:block" />
          </div>
          <h2
            id="disciplines-title"
            data-intro-title
            className="mt-6 overflow-hidden pb-[0.1em] font-display text-[clamp(2.2rem,5.4vw,4.6rem)] uppercase leading-[1.02] tracking-[0.02em] text-ivory [perspective:700px]"
          >
            <SplitChars text="The Codex" />
            <br />
            <SplitChars text="of Disciplines" charClassName="text-gilded" />
          </h2>
          <p data-intro-in className="mt-6 max-w-[30ch] font-editorial text-[clamp(1.3rem,2.2vw,1.75rem)] italic leading-snug text-parchment">
            {CODEX_INTRO}
          </p>
          <p data-intro-in className="t-narrative mt-4 max-w-[46ch] text-[1rem] text-parchment/65">
            Every discipline has a plate in this codex: what it is, and the five things its leads look for.
          </p>
          <div data-intro-in aria-hidden="true" className="mt-10 flex flex-col items-center gap-2 text-gold/70">
            <span className="font-ui font-medium uppercase tracking-[0.36em] text-[0.56rem]">Turn the pages</span>
            <span className="relative block h-10 w-px overflow-hidden bg-gold/20">
              <span className={`absolute inset-x-0 top-0 h-1/2 bg-gold-bright ${styles.drip}`} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
