"use client";

import { useRef, type KeyboardEvent } from "react";
import { HOUSES } from "@/config/houses";
import { PAUSE_ROOT, usePauseOffscreen } from "@/components/legacy/motion";
import { CodexPlate } from "./CodexPlate";
import { FOLIO_BY_ID, ROMAN } from "./content";

/**
 * The codex itself: house tabs, the folios of the chosen house, and one open
 * plate. Only the open plate's motion graphic is mounted.
 *
 * It fills exactly one screen: the motion graphic takes whatever height is left
 * once the tabs, the disciplines and the inscription are laid out. The chain is
 * built from grid rows (a `1fr` row fills the min-height yet still grows with its
 * content), so on a screen too small for even that, it grows instead of overlapping.
 */
export function CodexBrowser({
  activeId,
  direction,
  onSelect,
  onTurn,
  onApply,
}: {
  activeId: string;
  direction: number;
  onSelect: (id: string) => void;
  onTurn: (step: -1 | 1) => void;
  onApply: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  usePauseOffscreen(root);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const folio = FOLIO_BY_ID[activeId];
  const house = folio.house;
  const houseIndex = HOUSES.indexOf(house);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let n = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % HOUSES.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + HOUSES.length) % HOUSES.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = HOUSES.length - 1;
    if (n < 0) return;
    e.preventDefault();
    onSelect(HOUSES[n].domains[0].id);
    tabs.current[n]?.focus();
  };

  return (
    <div
      ref={root}
      id="codex-browser"
      className={`${PAUSE_ROOT} relative grid min-h-[100svh] grid-rows-[1fr] px-3 pb-3 pt-[4.4rem] cramped:pt-16 sm:px-6 sm:pb-5 md:px-8 fit:pb-6 fit:pt-[5.4rem]`}
    >
      <div className="mx-auto grid w-full max-w-[1240px] grid-rows-[auto_auto_1fr] min-[1700px]:max-w-[1440px]">
        <div className="row-start-1 flex flex-col items-center text-center squat:hidden fit:flex-row fit:items-baseline fit:justify-between fit:text-left">
          <p className="t-eyebrow text-gold">The Plates</p>
          <h3 className="mt-1 font-editorial text-[clamp(1.35rem,5.4vw,1.9rem)] leading-[1.05] text-ivory fit:mt-0 fit:text-[clamp(1.5rem,2.3vw,2.3rem)]">
            Open the codex <em className="text-gilded not-italic">at any house.</em>
          </h3>
        </div>

        {/* House tabs: bookmarks along the codex's spine */}
        <div role="tablist" aria-label="Houses" className="row-start-2 mt-3 grid grid-cols-4 gap-px overflow-hidden border border-gold/20 bg-gold/15 squat:mt-0 fit:mt-5">
          {HOUSES.map((h, i) => {
            const selected = h.id === house.id;
            return (
              <button
                key={h.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`codex-tab-${h.id}`}
                aria-selected={selected}
                aria-controls="codex-panel"
                tabIndex={selected ? 0 : -1}
                onKeyDown={(e) => onTabKey(e, i)}
                onClick={() => !selected && onSelect(h.domains[0].id)}
                className={`group relative flex flex-col items-center gap-1 overflow-hidden px-1 py-2 text-center cramped:py-1.5 transition-colors duration-500 sm:flex-row sm:gap-3 sm:px-4 sm:py-3 sm:text-left fit:gap-4 fit:px-6 fit:py-3.5 ${
                  selected ? "bg-[#14110b]" : "bg-obsidian hover:bg-[#0f0d09]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 group-aria-selected:opacity-100"
                  style={{ background: `radial-gradient(ellipse 80% 120% at 20% 100%, ${h.palette.glow}1f, transparent 70%)` }}
                />
                <span
                  aria-hidden="true"
                  className="relative grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold/30 font-editorial text-[0.85rem] font-semibold text-gold transition-colors duration-500 group-aria-selected:border-gold-bright group-aria-selected:text-gold-bright sm:h-9 sm:w-9 sm:text-[0.95rem] fit:h-10 fit:w-10 fit:text-[1.05rem]"
                >
                  {h.numeral}
                </span>
                <span className="relative min-w-0">
                  <span className="block font-editorial text-[0.84rem] leading-tight text-ivory sm:text-[1.1rem] fit:text-[1.25rem]">{h.name}</span>
                  <span className="font-ui font-medium uppercase mt-1 hidden whitespace-nowrap text-[0.46rem] tracking-[0.12em] text-parchment/55 sm:block squat:hidden md:text-[0.52rem] md:tracking-[0.3em]">
                    {h.domains.length} {h.domains.length === 1 ? "discipline" : "disciplines"}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-gold-deep via-gold-bright to-gold-deep transition-transform duration-700 ease-[var(--ease-chamber)] group-aria-selected:scale-x-100"
                />
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id="codex-panel"
          aria-labelledby={`codex-tab-${house.id}`}
          className="relative row-start-3 grid grid-rows-[auto_auto_auto_1fr] border-x border-b border-gold/20 bg-[linear-gradient(180deg,#0f0c08_0%,#0a0907_100%)] px-3 pb-3 pt-3 sm:px-6 sm:pb-4 fit:px-8 fit:pb-5 fit:pt-4"
        >
          {/* Folio index of the house */}
          <div className="row-start-1 mb-3 flex items-center justify-between gap-4 max-sm:hidden squat:hidden">
            <p className="font-narrative text-[0.95rem] italic text-parchment/60 fit:text-[1rem]">
              {house.title.charAt(0).toUpperCase() + house.title.slice(1)}: {house.tagline}
            </p>
            <p className="font-ui font-medium uppercase tracking-[0.36em] text-[0.52rem] text-parchment/45 max-md:hidden">
              House {ROMAN[houseIndex]} of IV
            </p>
          </div>
          <ul aria-label={`Disciplines of ${house.title}`} className="row-start-2 -mx-3 flex gap-2 overflow-x-auto overscroll-x-contain px-3 [scrollbar-width:none] sm:-mx-6 sm:px-6 fit:mx-0 fit:flex-wrap fit:px-0">
            {house.domains.map((d) => {
              const f = FOLIO_BY_ID[d.id];
              const current = d.id === activeId;
              return (
                <li key={d.id} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={current}
                    onClick={() => onSelect(d.id)}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 cramped:py-1 transition-[border-color,background-color,color] duration-500 fit:gap-2.5 fit:px-3.5 fit:py-2 ${
                      current ? "border-gold-bright/70 bg-gold/15 text-ivory" : "border-gold/20 text-parchment/70 hover:border-gold/50 hover:text-ivory"
                    }`}
                  >
                    <span aria-hidden="true" className="font-editorial text-[0.8rem] font-semibold text-gold">
                      {ROMAN[f.index]}
                    </span>
                    <span className="font-ui text-[0.74rem] tracking-[0.04em] fit:text-[0.78rem]">{d.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div aria-hidden="true" className="row-start-3 my-3 h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent fit:my-4" />

          <div className="row-start-4 grid [contain:layout_style] [perspective:1600px]">
            <CodexPlate key={activeId} folio={folio} direction={direction} onTurn={onTurn} onApply={onApply} />
          </div>
        </div>
      </div>
    </div>
  );
}
