"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import type { Project } from "@/config/site";
import { HOUSE_BY_ID } from "@/config/houses";
import { getLenis } from "@/lib/scroll";
import { sfx } from "@/lib/audio";
import { PlaceholderNote } from "@/components/legacy/archival";
import { RuneCircle } from "@/components/legacy/ArcaneBackdrop";
import arcane from "@/components/legacy/arcane.module.css";
import { HouseSigil } from "@/components/sorting/HouseSigil";

gsap.registerPlugin(useGSAP);

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Museum catalogue card for one artefact. Accessible modal: aria-modal,
 * focus moves in and is trapped, Esc closes, focus returns to the trigger
 * (handled by the gallery), and page scrolling pauses while it is open.
 */
export function ProjectDialog({ project, onClose, reducedMotion }: { project: Project; onClose: () => void; reducedMotion: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const house = HOUSE_BY_ID[project.house];
  const titleId = `dialog-${project.id}-title`;

  useEffect(() => {
    const lenis = getLenis();
    lenis?.stop();
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeBtn.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !panel.current.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [onClose]);

  useGSAP(
    () => {
      if (reducedMotion) return;
      gsap.fromTo("[data-scrim]", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" });
      gsap.fromTo("[data-panel]", { opacity: 0, y: 40, scale: 0.985 }, { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: "expo.out" });
      gsap.fromTo("[data-stagger]", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.05, delay: 0.15, ease: "power3.out" });
    },
    { scope: root },
  );

  const glow = HOUSE_BY_ID[project.house].palette.glow;
  /** One note for a wholly placeholder entry; per-field notes otherwise. */
  const allPh = [project.name, project.description, project.stack, project.team, project.images, project.links].every((f) => f.placeholder);
  const ph = (flag: boolean) => flag && !allPh;
  const links = project.links.value.filter((l) => l.href);

  return createPortal(
    <div ref={root} className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-8">
      <div data-scrim aria-hidden="true" className="absolute inset-0 bg-obsidian/85 backdrop-blur-[6px]" onClick={onClose} />
      <div
        ref={panel}
        data-panel
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-lenis-prevent
        data-cursor-house={project.house}
        className="parchment relative max-h-[92svh] w-full max-w-[1040px] overflow-y-auto overscroll-contain shadow-[0_40px_120px_rgba(0,0,0,0.6)] md:max-h-[88svh]"
      >
        <div className="relative px-6 pb-10 pt-6 md:px-14 md:pb-14 md:pt-10">
          {/* Inner ruled border, spanning the full scrolled content */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-3 border border-ink/25 md:inset-4" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-[15px] border border-ink/10 md:inset-[19px]" />
          <div className="flex items-center justify-between gap-4 border-b border-ink/25 pb-4">
            <p className="t-eyebrow !text-[0.58rem] text-ink/60">
              <span className="hidden sm:inline">
                Catalogue entry <span aria-hidden="true">·</span>{" "}
              </span>
              Artefact {house.numeral}
            </p>
            <button
              ref={closeBtn}
              type="button"
              onClick={() => {
                sfx("click");
                onClose();
              }}
              className="t-ui flex items-center gap-2 py-2 pl-3 text-[0.65rem] uppercase tracking-[0.28em] text-ink/75 transition-colors hover:text-ink"
            >
              Close
              <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3">
                <path d="M1 1 L11 11 M11 1 L1 11" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-10 md:mt-10 md:grid-cols-[5fr_7fr] md:gap-14">
            {/* Plates */}
            <div data-stagger className="order-2 md:order-1">
              {/* Animated plate: the artefact's sigil turning inside its rune circle */}
              <div aria-hidden="true" className="relative aspect-[4/3] overflow-hidden border border-ink/40 bg-[radial-gradient(ellipse_at_50%_45%,#1d1810,#0a0907_75%)] shadow-[inset_0_0_40px_rgba(0,0,0,0.7)]">
                <RuneCircle color={glow} className="absolute left-1/2 top-1/2 aspect-square h-[130%] -translate-x-1/2 -translate-y-1/2 opacity-70" seed={11} />
                <RuneCircle color="#d9bf7f" className="absolute left-1/2 top-1/2 aspect-square h-[82%] -translate-x-1/2 -translate-y-1/2 opacity-50" seed={4} spin="spinRev" />
                <div className={`${arcane.float} absolute inset-[22%]`}>
                  <HouseSigil house={project.house} drawn className="h-full w-full" style={{ filter: `drop-shadow(0 0 18px ${glow}88)` }} />
                </div>
              </div>
              <div className="mt-8 hidden items-center gap-4 md:flex">
                <HouseSigil house={project.house} className="h-20 w-auto" />
                <p className="font-narrative text-[0.95rem] italic leading-snug text-ink/65">
                  Catalogued under
                  <br />
                  {house.title}
                </p>
              </div>
            </div>

            {/* Entry */}
            <div className="order-1 md:order-2">
              <p data-stagger className="t-eyebrow !text-[0.6rem] text-crimson">
                {house.title}
              </p>
              <h2 id={titleId} data-stagger className="t-editorial mt-3 text-[clamp(2.2rem,4.4vw,3.4rem)] text-ink">
                {project.name.value}
              </h2>
              {allPh ? (
                <span data-stagger className="block">
                  <PlaceholderNote className="mt-2">
                    placeholder entry: every field here awaits real project details in{" "}
                    <code className="font-ui text-[0.7rem] not-italic tracking-wide">src/config/site.ts</code>
                  </PlaceholderNote>
                </span>
              ) : (
                ph(project.name.placeholder) && (
                  <span data-stagger className="block">
                    <PlaceholderNote className="mt-1" />
                  </span>
                )
              )}
              <p data-stagger className="mt-6 font-narrative text-[1.15rem] leading-[1.75] text-ink/85">
                {project.description.value}
              </p>
              {ph(project.description.placeholder) && (
                <span data-stagger className="block">
                  <PlaceholderNote className="mt-2" />
                </span>
              )}

              <dl className="mt-10">
                <Row label="Materials" placeholder={ph(project.stack.placeholder)}>
                  {project.stack.value.length ? (
                    <span className="font-editorial text-[1.25rem] italic text-ink">
                      {project.stack.value.map((s, i) => (
                        <span key={s}>
                          {i > 0 && (
                            <span aria-hidden="true" className="mx-2.5 text-gold-deep">
                              ·
                            </span>
                          )}
                          {s}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <Empty>Not yet recorded</Empty>
                  )}
                </Row>
                <Row label="Makers" placeholder={ph(project.team.placeholder)}>
                  {project.team.value.length ? (
                    <span className="font-editorial text-[1.25rem] italic text-ink">{project.team.value.join(", ")}</span>
                  ) : (
                    <Empty>Not yet recorded</Empty>
                  )}
                </Row>
                <Row label="Further reading" placeholder={ph(project.links.placeholder)}>
                  {links.length ? (
                    <ul className="flex flex-wrap gap-x-6 gap-y-2">
                      {links.map((l) => (
                        <li key={l.href}>
                          <a href={l.href} target="_blank" rel="noopener noreferrer" className="ink-link font-narrative text-[1.08rem] text-ink">
                            {l.label}
                            <span className="sr-only"> (opens in a new tab)</span>
                            <span aria-hidden="true"> ↗</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>No links yet</Empty>
                  )}
                </Row>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Row({ label, placeholder, children }: { label: string; placeholder: boolean; children: ReactNode }) {
  return (
    <div data-stagger className="grid grid-cols-1 gap-2 border-t border-ink/25 py-5 last:border-b sm:grid-cols-[9rem_1fr] sm:gap-6">
      <dt className="t-eyebrow pt-1.5 !text-[0.56rem] text-ink/55">{label}</dt>
      <dd>
        {children}
        {placeholder && (
          <span className="mt-1 block">
            <PlaceholderNote />
          </span>
        )}
      </dd>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <span className="font-narrative text-[1.02rem] italic text-ink/55">{children}</span>;
}
