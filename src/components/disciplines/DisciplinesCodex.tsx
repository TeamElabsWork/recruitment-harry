"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SECTION_IDS } from "@/config/site";
import { scrollToTarget, veilJump } from "@/lib/scroll";
import { RuneCircle } from "@/components/legacy/ArcaneBackdrop";
import { PAUSE_ROOT, useMagnetic, usePauseOffscreen } from "@/components/legacy/motion";
import { gsap, prefersReducedMotion } from "./visuals/gsap";
import { CodexIntro } from "./CodexIntro";
import { CodexBrowser } from "./CodexBrowser";
import { SealPath } from "./SealPath";
import { OPEN_EVENT, openCodex, type OpenCodexDetail } from "./openCodex";
import { FOLIOS, FOLIO_BY_ID, GOLD_INK, PREREQUISITES_PDF, ROMAN } from "./content";

gsap.registerPlugin(ScrollTrigger);

/** The opening constellation asks the plates (further down the page) to open a discipline. */

/**
 * The opening of the combined ceremony: the fifteen disciplines as a constellation.
 * Scrolling on gathers every star into one orb, and the Sorting Ceremony (next on
 * the page) grows its armillary out of it.
 */
export function CodexOpening() {
  const open = useCallback((id: string) => openCodex(id), []);
  return (
    <section id={SECTION_IDS.disciplines} aria-labelledby="disciplines-title" className="relative isolate">
      <CodexIntro onOpen={open} />
    </section>
  );
}

/**
 * The Codex of Disciplines: the fifteen real E Labs domains, what each one
 * looks for, and how joining works. The animated plates are ported from the
 * E Labs site's domain visuals and re-inked in gold on obsidian.
 */
export function DisciplinesCodex() {
  const [activeId, setActiveId] = useState(FOLIOS[0].domain.id);
  const [direction, setDirection] = useState(0);
  const [announce, setAnnounce] = useState("");

  const select = useCallback(
    (id: string) => {
      if (id === activeId) return;
      setDirection(FOLIO_BY_ID[id].index > FOLIO_BY_ID[activeId].index ? 1 : -1);
      setActiveId(id);
      const f = FOLIO_BY_ID[id];
      setAnnounce(`Folio ${ROMAN[f.index]}: ${f.domain.label}, ${f.house.title}`);
    },
    [activeId],
  );

  const turn = useCallback(
    (step: -1 | 1) => {
      const f = FOLIOS[(FOLIO_BY_ID[activeId].index + step + FOLIOS.length) % FOLIOS.length];
      setDirection(step);
      setActiveId(f.domain.id);
      setAnnounce(`Folio ${ROMAN[f.index]}: ${f.domain.label}, ${f.house.title}`);
    },
    [activeId],
  );

  const openFromIndex = useCallback(
    ({ id, jump }: OpenCodexDetail) => {
      if (jump) {
        // from far up the page: arrive first, then turn to the house's first plate
        veilJump("#codex-browser", () => select(id));
        return;
      }
      select(id);
      scrollToTarget("#codex-browser", { duration: 1.4 });
    },
    [select],
  );

  const toApplication = useCallback(() => scrollToTarget(`#${SECTION_IDS.recruitment}`), []);

  useEffect(() => {
    const onOpen = (e: Event) => openFromIndex((e as CustomEvent<OpenCodexDetail>).detail);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [openFromIndex]);

  return (
    <section id="codex" aria-labelledby="codex-title" className="grain relative isolate bg-obsidian">
      <h2 id="codex-title" className="sr-only">
        The Codex of Disciplines: the plates
      </h2>
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>
      <CodexBrowser activeId={activeId} direction={direction} onSelect={select} onTurn={turn} onApply={toApplication} />
      <SealPath />
      <CodexCall onApply={toApplication} />
    </section>
  );
}

function CodexCall({ onApply }: { onApply: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLButtonElement>(null);
  usePauseOffscreen(root);
  useMagnetic(cta, 0.22);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(
        q("[data-call-in]"),
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: root.current, start: "top 75%", once: true } },
      );
      gsap.fromTo(q("[data-call-circle]"), { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "center center", scrub: 0.8 } });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={`${PAUSE_ROOT} relative overflow-hidden px-5 pb-28 pt-16 md:px-10 md:pb-36 md:pt-20`}>
      <div aria-hidden="true" data-call-circle className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(118vw,760px)] -translate-x-1/2 -translate-y-1/2 will-change-transform">
        <RuneCircle color={GOLD_INK} seed={21} className="absolute inset-0 opacity-30" style={{ "--d": "150s" } as CSSProperties} />
        <RuneCircle color={GOLD_INK} seed={4} className="absolute inset-[18%] opacity-20" style={{ "--d": "100s" } as CSSProperties} spin="spinRev" />
        <div className="absolute inset-[30%] rounded-full" style={{ background: `radial-gradient(closest-side, ${GOLD_INK}1a, transparent)` }} />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-obsidian to-transparent" />
      <div className="relative mx-auto flex max-w-[40rem] flex-col items-center text-center">
        <p data-call-in className="t-eyebrow text-gold">
          Your page is still blank
        </p>
        <h3 data-call-in className="mt-5 font-display text-[clamp(1.8rem,4vw,3.2rem)] uppercase leading-[1.05] tracking-[0.02em] text-ivory">
          Choose a discipline. <span className="text-gilded">Write your name.</span>
        </h3>
        <p data-call-in className="t-narrative mt-5 max-w-[42ch] text-parchment/75">
          Keep the E-Labs Domain Prerequisites beside you while you write: every discipline, and what each one looks for.
        </p>
        <div data-call-in className="mt-10 flex flex-col items-center gap-5 sm:flex-row sm:gap-9">
          <button ref={cta} type="button" onClick={onApply} className="btn-arcane whitespace-nowrap" data-cursor="glow">
            <span className="btn-corner tl" />
            <span className="btn-corner tr" />
            <span className="btn-corner bl" />
            <span className="btn-corner br" />
            Open the Enchanted Diary
          </button>
          <a href={PREREQUISITES_PDF} download className="btn-quiet ink-link whitespace-nowrap">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M8 2 V11 M4 7.5 L8 11.5 L12 7.5 M3 14 H13" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            Domain prerequisites (PDF)
          </a>
        </div>
      </div>
    </div>
  );
}
