"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useGSAP } from "@gsap/react";
import { RuneCircle } from "@/components/legacy/ArcaneBackdrop";
import { SplitChars, revealChars } from "@/components/legacy/motion";
import { DomainVisual } from "./visuals";
import { gsap, prefersReducedMotion } from "./visuals/gsap";
import { FOLIOS, GOLD_INK, ROMAN, type Folio } from "./content";
import styles from "./codex.module.css";

/** Gilt corner filigree, drawn for the top-left corner and mirrored for the rest. */
function Corner({ className, style }: { className: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 64 64" className={`pointer-events-none absolute h-12 w-12 md:h-16 md:w-16 ${className}`} style={style} aria-hidden="true">
      <g fill="none" stroke={GOLD_INK} strokeLinecap="round">
        <path data-frame-draw d="M4 60 V14 Q4 4 14 4 H60" strokeWidth="1.2" strokeOpacity="0.9" />
        <path data-frame-draw d="M10 60 V18 Q10 10 18 10 H60" strokeWidth="0.6" strokeOpacity="0.5" />
        <path data-frame-draw d="M16 30 C16 20 20 16 30 16 M22 22 C26 26 30 26 34 22 C30 26 30 30 34 34" strokeWidth="0.8" strokeOpacity="0.75" />
        <circle cx="14" cy="14" r="2.2" fill={GOLD_INK} stroke="none" />
      </g>
    </svg>
  );
}

/** Small invented glyphs engraved along the frame's edges. */
const EDGE_GLYPHS = "M0 0 L4 -6 L8 0 M12 -6 V0 M16 -3 H22 M26 0 L30 -6 M30 0 L26 -6 M36 -6 Q40 -1 44 -6 M48 0 V-6 L52 -3 L56 -6 V0";

/** Mounts the motion graphic a frame after the page, so a page turn never builds both in one frame. */
function DeferredVisual({ id }: { id: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, []);
  if (!ready) return null;
  return (
    <div data-visual-in className="h-full w-full">
      <DomainVisual visual={id} accent={GOLD_INK} />
    </div>
  );
}

export function CodexPlate({
  folio,
  direction,
  onTurn,
  onApply,
}: {
  folio: Folio;
  /** -1 when turning back, 1 when turning forward, 0 on first view */
  direction: number;
  onTurn: (step: -1 | 1) => void;
  onApply: () => void;
}) {
  const root = useRef<HTMLElement>(null);
  const { domain, house, index } = folio;
  const prev = FOLIOS[(index - 1 + FOLIOS.length) % FOLIOS.length];
  const next = FOLIOS[(index + 1) % FOLIOS.length];
  const headingId = `codex-folio-${domain.id}`;
  // Long names are lettered a size smaller so they stay on one line beside the plate.
  const titleSize =
    domain.label.length > 15
      ? "text-[clamp(1.3rem,5.4vw,1.9rem)] cramped:text-[1.2rem] fit:text-[clamp(1.7rem,min(3.1vw,4.6svh),2.9rem)]"
      : "text-[clamp(1.5rem,6.4vw,2.2rem)] cramped:text-[1.4rem] fit:text-[clamp(1.9rem,min(4vw,5.4svh),3.4rem)]";

  // A page turn: the plate swings in, the name is lettered, the prerequisites are inked one by one.
  useGSAP(
    () => {
      const el = root.current;
      if (!el || prefersReducedMotion()) return;
      const q = gsap.utils.selector(el);
      const dir = direction || 1;
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.fromTo(
        q("[data-plate-frame]"),
        { opacity: 0, rotateY: dir * 22, x: dir * 40, transformPerspective: 1400, transformOrigin: dir > 0 ? "0% 50%" : "100% 50%" },
        { opacity: 1, rotateY: 0, x: 0, duration: 1.2 },
        0,
      )
        .fromTo(q("[data-frame-draw]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.4, ease: "power2.inOut", stagger: 0.04 }, 0.1)
        .fromTo(q("[data-page-in]"), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08 }, 0.1)
        .add(revealChars(q("[data-plate-title] [data-char]"), { stagger: 0.022, duration: 0.9 }), 0.15)
        .fromTo(q("[data-ink-rule]"), { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: "power2.inOut", stagger: 0.16, transformOrigin: "0% 50%" }, 0.55)
        .fromTo(q("[data-ink-mark]"), { scale: 0, rotate: -90, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.7, ease: "back.out(2.2)", stagger: 0.16 }, 0.6)
        .fromTo(q("[data-ink-text]"), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.9, stagger: 0.16 }, 0.7);
    },
    { scope: root, dependencies: [domain.id] },
  );

  return (
    <article
      ref={root}
      aria-labelledby={headingId}
      className="grid grid-cols-1 grid-rows-[minmax(100px,1fr)_auto_auto] gap-3 cramped:grid-rows-[minmax(84px,1fr)_auto_auto] cramped:gap-2 fit:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] fit:grid-rows-[1fr_auto] fit:gap-x-10 fit:gap-y-3 xl:gap-x-14"
    >
      {/* Left page: the animated plate in its arcane frame. It is as large as the
          space left on screen allows, always 4:3 (sized from the figure's own box). */}
      <figure data-plate-frame className="relative m-0 grid min-w-0 place-items-center self-stretch [container-type:size] will-change-transform fit:col-start-1 fit:row-start-1">
        <div className="w-[min(100cqw,calc(100cqh*4/3))] fit:w-[min(100cqw,calc((100cqh-2rem)*4/3))] squat:w-[min(100cqw,calc(100cqh*4/3))]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[3px] [contain:paint] border border-gold/25 bg-[#0a0806] shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9),inset_0_0_80px_rgba(0,0,0,0.65)]">
          <div
            aria-hidden="true"
            className={`absolute inset-[-10%] ${styles.breathe}`}
            style={{ background: `radial-gradient(closest-side at 50% 52%, ${house.palette.glow}1c, ${GOLD_INK}0d 55%, transparent 80%)` }}
          />
          <RuneCircle
            color={GOLD_INK}
            seed={index + 3}
            className="absolute left-1/2 top-1/2 aspect-square h-[128%] -translate-x-1/2 -translate-y-1/2 opacity-[0.16]"
            style={{ "--d": "160s" } as CSSProperties}
          />
          <div className="absolute inset-[7%_6%_9%]">
            <DeferredVisual id={domain.id} />
          </div>
          {/* vignette + engraved inner border */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_70%_at_50%_50%,transparent_55%,rgba(5,4,3,0.7)_100%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-[10px] border border-gold/15 md:inset-[14px]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className={`absolute inset-y-0 left-0 w-1/4 ${styles.shimmer}`} style={{ background: `linear-gradient(90deg, transparent, ${GOLD_INK}10, transparent)` }} />
          </div>
          <Corner className="left-1 top-1" />
          <Corner className="right-1 top-1" style={{ transform: "scaleX(-1)" }} />
          <Corner className="bottom-1 left-1" style={{ transform: "scaleY(-1)" }} />
          <Corner className="bottom-1 right-1" style={{ transform: "scale(-1,-1)" }} />
          <svg aria-hidden="true" viewBox="0 0 56 8" className="absolute left-1/2 top-[5px] h-2 w-14 -translate-x-1/2 md:top-[7px]">
            <path d={EDGE_GLYPHS} transform="translate(0 7)" fill="none" stroke={GOLD_INK} strokeOpacity="0.55" strokeWidth="0.8" />
          </svg>
          <svg aria-hidden="true" viewBox="0 0 56 8" className="absolute bottom-[5px] left-1/2 h-2 w-14 -translate-x-1/2 rotate-180 md:bottom-[7px]">
            <path d={EDGE_GLYPHS} transform="translate(0 7)" fill="none" stroke={GOLD_INK} strokeOpacity="0.55" strokeWidth="0.8" />
          </svg>
        </div>
        <figcaption className="mt-3 hidden items-center justify-between gap-4 text-parchment/55 fit:flex squat:hidden">
          <span className="font-ui font-medium uppercase tracking-[0.36em] whitespace-nowrap text-[0.52rem] max-md:tracking-[0.24em] md:text-[0.56rem]">Plate {ROMAN[index]}</span>
          <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-gold/0 via-gold/30 to-gold/0" />
          <span className="font-ui font-medium uppercase tracking-[0.36em] whitespace-nowrap text-[0.52rem] max-md:tracking-[0.24em] md:text-[0.56rem]">{house.title}</span>
        </figcaption>
        </div>
      </figure>

      {/* Right page: the inscription */}
      <div className="relative min-w-0 self-center fit:col-start-2 fit:row-span-2 fit:row-start-1">
        <p data-page-in className="font-ui font-medium uppercase tracking-[0.36em] text-[0.55rem] text-gold cramped:hidden fit:text-[0.6rem]">
          Folio {ROMAN[index]} of {ROMAN[FOLIOS.length - 1]}
        </p>
        <h4
          id={headingId}
          data-plate-title
          className={`mt-1 overflow-hidden pb-[0.08em] font-editorial font-medium leading-[1.02] text-ivory [perspective:700px] cramped:mt-0 fit:mt-[1.4svh] ${titleSize}`}
        >
          <SplitChars text={domain.label} />
        </h4>
        <p data-page-in className="mt-0.5 font-editorial text-[1.02rem] italic leading-snug text-parchment fit:mt-[1svh] fit:text-[clamp(1.05rem,2.7svh,1.45rem)]">
          {domain.blurb}
        </p>

        <div data-page-in aria-hidden="true" className="my-2.5 flex items-center gap-3 text-gold/60 cramped:hidden fit:my-[2.4svh]">
          <span className="h-px w-10 bg-gold/40" />
          <svg viewBox="0 0 20 20" className="h-3 w-3">
            <path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="currentColor" />
          </svg>
          <span className="h-px flex-1 bg-gradient-to-r from-gold/40 to-gold/0" />
        </div>

        <h5 data-page-in className="cramped:sr-only font-ui font-medium uppercase tracking-[0.36em] text-[0.55rem] text-parchment/70 fit:text-[0.6rem]">
          Suggested preparation
        </h5>
        <ol className="mt-2 grid gap-1 cramped:gap-0.5 fit:mt-[1.6svh] fit:gap-[1svh]">
          {domain.prerequisites.map((p, i) => (
            <li key={p} className="relative grid grid-cols-[1.3rem_1fr] items-start gap-2 pb-1 fit:grid-cols-[1.6rem_1fr] fit:gap-3 fit:pb-[1svh]">
              <span data-ink-mark aria-hidden="true" className="relative mt-[0.1rem] grid h-5 w-5 place-items-center fit:h-6 fit:w-6">
                <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full">
                  <circle cx="12" cy="12" r="10.5" fill="none" stroke={GOLD_INK} strokeOpacity="0.45" strokeWidth="0.8" />
                  <path d="M12 4 L14 10 L20 12 L14 14 L12 20 L10 14 L4 12 L10 10 Z" fill={GOLD_INK} fillOpacity="0.2" />
                </svg>
                <span className="relative font-editorial text-[0.55rem] font-semibold text-gold-bright fit:text-[0.62rem]">{ROMAN[i]}</span>
              </span>
              <span data-ink-text className="t-narrative !text-[0.86rem] !leading-[1.35] cramped:!text-[0.8rem] cramped:!leading-[1.28] text-ivory/90 fit:!text-[clamp(0.9rem,2svh,1.06rem)] fit:!leading-[1.45]">
                {p}
              </span>
              <span data-ink-rule aria-hidden="true" className="absolute bottom-0 left-[1.8rem] right-0 fit:left-[2.2rem] h-px bg-gradient-to-r from-gold/35 via-gold/15 to-transparent" />
            </li>
          ))}
        </ol>
      </div>

      {/* Turning the page: under the plate on a wide screen, under the inscription on a narrow one */}
      <div data-page-in className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 fit:col-start-1 fit:row-start-2">
        <button type="button" onClick={onApply} className="btn-quiet ink-link">
          Apply for {domain.label}
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTurn(-1)}
            aria-label={`Previous folio: ${prev.domain.label}`}
            className="grid h-9 w-9 place-items-center rounded-full border border-gold/30 fit:h-11 fit:w-11 text-gold transition-colors duration-300 hover:border-gold-bright hover:text-gold-bright"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onTurn(1)}
            aria-label={`Next folio: ${next.domain.label}`}
            className="grid h-9 w-9 place-items-center rounded-full border border-gold/30 fit:h-11 fit:w-11 text-gold transition-colors duration-300 hover:border-gold-bright hover:text-gold-bright"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}
