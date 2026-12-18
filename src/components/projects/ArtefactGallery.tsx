"use client";

import { useCallback, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PROJECTS, SECTION_IDS, type Project } from "@/config/site";
import { HOUSE_BY_ID } from "@/config/houses";
import { useExperience } from "@/stores/experience";
import { sfx } from "@/lib/audio";
import { PlaceholderNote, round2 } from "@/components/legacy/archival";
import { ArcaneBackdrop } from "@/components/legacy/ArcaneBackdrop";
import { CssMotes } from "@/components/houses/HouseCrestSvg";
import { PAUSE_ROOT, playWhileVisible, usePauseOffscreen } from "@/components/legacy/motion";
import { MOTIF_PATHS } from "@/components/sorting/HouseSigil";
import { ProjectDialog } from "./ProjectDialog";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const BRASS = "linear-gradient(90deg, #5a4523 0%, #c9a865 22%, #f0dca6 40%, #a8874c 62%, #6b5229 100%)";
const BRASS_V = "linear-gradient(180deg, #6b5229 0%, #e2c98f 30%, #a8874c 60%, #5a4523 100%)";
/** Polished brass with fine brushed lines (pure CSS, no bitmap). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- size kept for call-site symmetry
const brass = (gradient: string, _size?: string): CSSProperties => ({
  backgroundImage: `repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 3px), ${gradient}`,
});

/** A ring of invented glyphs (deterministic, so server and client agree). */
const RUNES = (() => {
  const out: string[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2;
    const cx = 50 + Math.sin(a) * 44;
    const cy = 50 - Math.cos(a) * 44;
    const segs: string[] = [];
    const n = 2 + Math.floor(rnd() * 2);
    for (let j = 0; j < n; j++) {
      const x1 = -2 + rnd() * 4, y1 = -3 + rnd() * 2, x2 = -2 + rnd() * 4, y2 = 1 + rnd() * 2;
      segs.push(`M${round2(x1)} ${round2(y1)} L${round2(x2)} ${round2(y2)}`);
    }
    out.push(`<g transform="translate(${round2(cx)} ${round2(cy)}) rotate(${round2((a * 180) / Math.PI)})">${segs.map((d) => `<path d="${d}"/>`).join("")}</g>`);
  }
  return out.join("");
})();

/**
 * The Hall of Artefacts: one glass vitrine per project. Each case tilts
 * toward the pointer and catches a sweep of light; selecting it opens the
 * catalogue entry dialog.
 */
export function ArtefactGallery() {
  const root = useRef<HTMLElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const touch = useExperience((s) => s.device.touch);
  usePauseOffscreen(root);
  const [open, setOpen] = useState<Project | null>(null);
  const allPlaceholder = PROJECTS.every((p) => p.name.placeholder);

  useGSAP(
    () => {
      if (reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const q = gsap.utils.selector(root);
      gsap.from(q("[data-title-line]"), {
        yPercent: 118,
        rotate: 3,
        transformOrigin: "0% 100%",
        duration: 1.5,
        stagger: 0.12,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 60%" },
      });
      gsap.from(q("[data-head]"), {
        opacity: 0,
        y: 24,
        duration: 1.3,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: { trigger: root.current, start: "top 60%" },
      });
      // Cases rise out of the dark, then their lamps strike one after another.
      const hall = q("[data-hall]")[0];
      const entrance = gsap.timeline({ scrollTrigger: { trigger: hall, start: "top 80%" } });
      entrance.from(q("[data-vitrine]"), { opacity: 0, y: 90, scale: 0.94, duration: 1.6, stagger: 0.12, ease: "expo.out" }, 0);
      q("[data-light]").forEach((light, i) => {
        entrance.fromTo(
          light,
          { opacity: 0 },
          { keyframes: { opacity: [0, 0.75, 0.12, 0.9, 0.35, 1] }, duration: 0.7, ease: "none" },
          0.55 + i * 0.28,
        );
      });
      q("[data-orb]").forEach((orb, i) => {
        entrance.fromTo(orb, { opacity: 0.25 }, { opacity: 1, duration: 1.1, ease: "power2.out" }, 0.85 + i * 0.28);
      });

      // Floating orbs: composited transforms on HTML layers, paused off screen.
      const idle = gsap.timeline();
      q("[data-emblem]").forEach((el, i) => {
        idle.to(el, { y: "-5%", duration: 2.8 + i * 0.35, ease: "sine.inOut", yoyo: true, repeat: -1 }, i * 0.4);
      });
      q("[data-runes]").forEach((el, i) => {
        idle.to(el, { rotate: i % 2 ? -360 : 360, duration: 34 + i * 5, ease: "none", repeat: -1 }, 0);
      });
      entrance.fromTo(q("[data-runes]"), { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.4, stagger: 0.28, ease: "expo.out" }, 1);
      playWhileVisible(hall, idle);
    },
    { scope: root, dependencies: [reducedMotion] },
  );

  const close = useCallback(() => {
    setOpen(null);
    requestAnimationFrame(() => lastTrigger.current?.focus());
  }, []);

  return (
    <section id={SECTION_IDS.projects} ref={root} aria-labelledby="artefacts-title" className={`${PAUSE_ROOT} grain relative overflow-hidden bg-obsidian`}>
      <ArcaneBackdrop glow="#9fb4d8" circle="center" base="radial-gradient(ellipse 70% 50% at 50% 35%, #121620 0%, #080b09 75%)" />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,11,9,0.92)_0%,rgba(8,11,9,0.55)_26%,rgba(8,11,9,0.62)_50%,rgba(8,11,9,0.9)_78%,#080b09_100%)]" />
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_45%,transparent_30%,rgba(8,11,9,0.7)_100%)]" />

      <div className="relative z-10 mx-auto max-w-[1400px] px-6 pb-16 pt-28 md:px-14 md:pb-36 md:pt-36">
        <header className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p data-head className="t-eyebrow flex items-center gap-4 text-gold">
              <span aria-hidden="true" className="h-px w-10 bg-gold/60" />
              The Hall of Artefacts
            </p>
            <h2 id="artefacts-title" className="mt-6 font-display text-[clamp(2.2rem,5.2vw,4.6rem)] uppercase leading-[1] tracking-[0.02em] text-ivory">
              <span className="block overflow-hidden pb-[0.06em]">
                <span data-title-line className="block">
                  Things we made,
                </span>
              </span>
              <span className="block overflow-hidden pb-[0.08em]">
                <span data-title-line className="block">
                  <span className="text-gilded">kept under glass.</span>
                </span>
              </span>
            </h2>
          </div>
          <div className="md:col-span-4 md:col-start-9">
            <p data-head className="t-narrative text-parchment/80">
              Every case in this hall holds work by E Labs members, one from each house. Select a case to read its catalogue entry.
            </p>
            {allPlaceholder && (
              <span data-head className="mt-3 block">
                <PlaceholderNote tone="light">
                  these cases hold placeholder slots: add real projects in{" "}
                  <code className="font-ui text-[0.7rem] not-italic tracking-wide">src/config/site.ts</code>
                </PlaceholderNote>
              </span>
            )}
          </div>
        </header>

        <ul
          data-hall
          className="-mx-6 mt-16 flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain px-6 pb-6 [scrollbar-width:none] md:mx-0 md:mt-24 md:grid md:grid-cols-4 md:gap-8 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden"
        >
          {PROJECTS.map((p) => (
            <li key={p.id} data-vitrine className="w-[74vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none">
              <Vitrine
                project={p}
                tilt={!reducedMotion && !touch}
                onOpen={(btn) => {
                  lastTrigger.current = btn;
                  sfx("reveal");
                  setOpen(p);
                }}
              />
            </li>
          ))}
        </ul>
        <p aria-hidden="true" className="t-eyebrow mt-4 text-center !text-[0.55rem] text-parchment/40 md:hidden">
          Swipe the hall <span className="ml-1">→</span>
        </p>
      </div>

      {open && <ProjectDialog project={open} onClose={close} reducedMotion={reducedMotion} />}
    </section>
  );
}

function Vitrine({ project, tilt, onOpen }: { project: Project; tilt: boolean; onOpen: (btn: HTMLButtonElement) => void }) {
  const house = HOUSE_BY_ID[project.house];
  const motif = MOTIF_PATHS[house.motif];
  const glow = house.palette.glow;

  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!tilt || e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    // Follow the pointer closely; the slow settle is only for leaving.
    el.style.setProperty("--tilt-t", "90ms");
    el.style.setProperty("--ry", `${((x - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
  };
  const onLeave = (e: ReactPointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty("--tilt-t", "500ms");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--mx", "-30%");
  };

  return (
    <article
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-cursor-house={project.house}
      className="group relative cursor-pointer outline-offset-8 [--mx:-30%] [--rx:0deg] [--ry:0deg] [perspective:1100px] has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-gold-bright"
    >
      <div
        className="relative transition-transform [transition-duration:var(--tilt-t,500ms)] ease-out [transform-style:preserve-3d] [transform:rotateX(var(--rx))_rotateY(var(--ry))]"
      >
        {/* Finial */}
        <svg aria-hidden="true" viewBox="0 0 40 34" className="mx-auto block h-7 w-8">
          <defs>
            <linearGradient id={`fin-${project.id}`} x1="0" x2="1">
              <stop offset="0" stopColor="#5a4523" />
              <stop offset="0.45" stopColor="#f0dca6" />
              <stop offset="1" stopColor="#6b5229" />
            </linearGradient>
          </defs>
          <path
            d="M20 2 C 23 2 24 5 22 7 C 27 9 28 15 24 19 L 26 22 L 30 24 L 30 34 L 10 34 L 10 24 L 14 22 L 16 19 C 12 15 13 9 18 7 C 16 5 17 2 20 2 Z"
            fill={`url(#fin-${project.id})`}
          />
        </svg>
        {/* Cornice */}
        <div aria-hidden="true" className="relative h-4 shadow-[0_6px_18px_rgba(0,0,0,0.6)]" style={brass(BRASS)}>
          <div className="absolute inset-x-0 top-[5px] h-px bg-black/30" />
          <div className="absolute inset-x-0 bottom-[3px] h-px bg-white/25" />
        </div>

        {/* Glass case */}
        <div className="relative aspect-[3/4] overflow-hidden [perspective:900px] bg-[linear-gradient(180deg,rgba(214,226,220,0.07),rgba(214,226,220,0.02)_60%,rgba(214,226,220,0.05))]">
          {/* Lamp + cone + floor pool: struck in sequence as the hall comes into view */}
          <div aria-hidden="true" data-light className="absolute inset-0">
            <div className="absolute left-1/2 top-2 h-1.5 w-8 -translate-x-1/2 rounded-full bg-[#fff6dc] shadow-[0_0_14px_4px_rgba(255,236,190,0.65)]" />
            <div
              className="absolute inset-x-0 top-2 bottom-0 opacity-80 transition-opacity duration-700 group-hover:opacity-100"
              style={{
                clipPath: "polygon(44% 0, 56% 0, 92% 100%, 8% 100%)",
                background: "linear-gradient(180deg, rgba(255,240,205,0.30), rgba(255,240,205,0.06) 70%, rgba(255,240,205,0.12))",
              }}
            />
            <div className="absolute inset-x-[10%] bottom-[-8%] h-[22%] rounded-[50%] bg-[radial-gradient(ellipse,rgba(255,236,190,0.45),transparent_70%)]" />
            {/* dust turning in the lamp light */}
            <CssMotes glow="#ffe7b0" count={8} className="!inset-x-[22%]" />
          </div>

          {/* Emblem: a glass orb holding the house motif, on a brass stand */}
          <div aria-hidden="true" className="absolute inset-x-0 bottom-[6%] mx-auto h-[66%] w-[74%]">
            {/* Stand (static) */}
            <svg viewBox="40 52 120 128" className="absolute inset-0 h-full w-full overflow-visible">
              <defs>
                <linearGradient id={`stand-${project.id}`} x1="0" x2="1">
                  <stop offset="0" stopColor="#4a3818" />
                  <stop offset="0.42" stopColor="#e9d29a" />
                  <stop offset="0.7" stopColor="#a8874c" />
                  <stop offset="1" stopColor="#4a3818" />
                </linearGradient>
              </defs>
              <path d="M88 140 L112 140 L108 150 L116 160 L124 172 L76 172 L84 160 L92 150 Z" fill={`url(#stand-${project.id})`} />
              <rect x="70" y="172" width="60" height="5" fill={`url(#stand-${project.id})`} />
              <ellipse cx="100" cy="140" rx="16" ry="3.5" fill={`url(#stand-${project.id})`} />
            </svg>
            {/* Ring of glyphs orbiting the orb */}
            <div className="pointer-events-none absolute left-1/2 top-[36%] aspect-square w-[88%] -translate-x-1/2 -translate-y-1/2">
              <div data-runes className="h-full w-full will-change-transform">
                <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" aria-hidden="true">
                  <circle cx="50" cy="50" r="48.5" fill="none" stroke={glow} strokeOpacity="0.22" strokeWidth="0.35" />
                  <circle cx="50" cy="50" r="39.5" fill="none" stroke={glow} strokeOpacity="0.14" strokeWidth="0.3" strokeDasharray="0.6 2.4" />
                  <g fill="none" stroke={glow} strokeOpacity="0.75" strokeWidth="0.55" strokeLinecap="round" dangerouslySetInnerHTML={{ __html: RUNES }} />
                </svg>
              </div>
            </div>
            {/* Floating orb: its own composited layer, so the float never repaints the SVG */}
            <div data-emblem className="absolute inset-0 will-change-transform">
            <svg data-orb viewBox="40 52 120 128" className="h-full w-full overflow-visible">
              <defs>
                <radialGradient id={`halo-${project.id}`}>
                  <stop offset="0.6" stopColor={glow} stopOpacity="0.1" />
                  <stop offset="1" stopColor={glow} stopOpacity="0" />
                </radialGradient>
                <radialGradient id={`orb-${project.id}`} cx="0.38" cy="0.32" r="0.75">
                  <stop offset="0" stopColor="#fffaf0" stopOpacity="0.32" />
                  <stop offset="0.35" stopColor={glow} stopOpacity="0.16" />
                  <stop offset="0.8" stopColor={house.palette.bg} stopOpacity="0.55" />
                  <stop offset="1" stopColor="#000" stopOpacity="0.7" />
                </radialGradient>
              </defs>
              <g>
                <circle cx="100" cy="98" r="48" fill={`url(#halo-${project.id})`} />
                <circle cx="100" cy="98" r="34" fill={`url(#orb-${project.id})`} stroke="#d9bf7f" strokeOpacity="0.45" strokeWidth="0.8" />
                <g
                  transform="translate(100 98) scale(0.56) translate(-100 -114)"
                  style={{ filter: `drop-shadow(0 0 4px ${glow}) drop-shadow(0 0 14px ${glow}88)` }}
                >
                  <path d={motif.stroke} fill="none" stroke={glow} strokeOpacity="0.92" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  {motif.fill && <path d={motif.fill} fill={glow} fillOpacity="0.92" />}
                </g>
                <ellipse cx="88" cy="82" rx="11" ry="6" fill="#fff" opacity="0.22" transform="rotate(-28 88 82)" />
                <path d="M74 112 A 30 30 0 0 0 112 128" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="1.2" />
              </g>
            </svg>
            </div>
          </div>

          {/* Glass door: swings open on its hinge when the case is approached */}
          <div
            aria-hidden="true"
            className="absolute inset-[7px] origin-left border border-white/10 bg-[rgba(214,226,220,0.035)] transition-transform duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)] will-change-transform group-hover:[transform:rotateY(-58deg)] group-has-[:focus-visible]:[transform:rotateY(-58deg)] motion-reduce:transition-none"
          >
            <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_18%,rgba(255,255,255,0.09)_22%,transparent_27%,transparent_62%,rgba(255,255,255,0.06)_66%,transparent_70%)]" />
            <div className="absolute right-1.5 top-1/2 h-5 w-1.5 -translate-y-1/2 rounded-full" style={brass(BRASS_V, "20px auto")} />
          </div>
          {/* Hover light sweep */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 w-[45%] -translate-x-1/2 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{ left: "var(--mx)", background: "linear-gradient(100deg, transparent, rgba(255,248,226,0.13), transparent)" }}
          />
          {/* Brass posts */}
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[7px] shadow-[2px_0_8px_rgba(0,0,0,0.5)]" style={brass(BRASS_V, "40px auto")} />
          <div aria-hidden="true" className="absolute inset-y-0 right-0 w-[7px] shadow-[-2px_0_8px_rgba(0,0,0,0.5)]" style={brass(BRASS_V, "40px auto")} />
          <div aria-hidden="true" className="absolute inset-x-[7px] top-0 h-px bg-white/20" />
        </div>

        {/* Plinth */}
        <div aria-hidden="true" className="h-2.5" style={brass(BRASS)} />
        <div className="relative bg-[linear-gradient(180deg,#141c18,#0b100d)] px-4 pb-4 pt-4 shadow-[0_24px_40px_rgba(0,0,0,0.55)]">
          <div aria-hidden="true" className="absolute inset-2 border border-gold/35" />
          <div aria-hidden="true" className="absolute inset-0 opacity-40 [background-image:repeating-linear-gradient(28deg,transparent_0_22px,rgba(255,255,255,0.025)_22px_23px)]" />
          {/* Brass plaque */}
          <div className="relative mx-auto w-[86%] border border-[#6b5229] px-3 py-2.5 text-center" style={brass("linear-gradient(180deg,#c9a865,#9a7b42)", "260px auto")}>
            <span className="block font-display text-[0.7rem] font-bold tracking-[0.28em] text-[#1f150a]">
              {house.numeral} <span aria-hidden="true">·</span> {house.name.toUpperCase()}
            </span>
          </div>
        </div>
        <div aria-hidden="true" className="mx-auto h-2 w-[92%]" style={brass(BRASS)} />
      </div>

      {/* Editorial caption */}
      <div className="mt-7 px-1">
        <h3 className="t-editorial text-[1.7rem] text-ivory transition-colors duration-500 group-hover:text-[#fff8e6]">
          <button
            type="button"
            onClick={(e) => onOpen(e.currentTarget)}
            onMouseEnter={() => sfx("hover")}
            aria-haspopup="dialog"
            className="text-left outline-none after:absolute after:inset-0 after:content-['']"
          >
            {project.name.value}
            <span className="sr-only">, {house.title}. Open the catalogue entry.</span>
          </button>
        </h3>
        <p className="mt-2 font-narrative text-[1rem] italic leading-[1.6] text-parchment/75">{project.summary.value}</p>
        {(project.name.placeholder || project.summary.placeholder) && (
          <PlaceholderNote tone="light" className="mt-2">
            placeholder entry
          </PlaceholderNote>
        )}
        <span className="t-eyebrow mt-4 inline-flex items-center gap-3 !text-[0.56rem] text-gold transition-colors group-hover:text-gold-bright">
          Read the catalogue entry
          <span aria-hidden="true" className="transition-transform duration-500 group-hover:translate-x-1">
            →
          </span>
        </span>
      </div>
    </article>
  );
}
