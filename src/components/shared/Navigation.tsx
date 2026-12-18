"use client";

import { useEffect, useRef, useState } from "react";
import { NAV_ITEMS, SECTION_IDS } from "@/config/site";
import { useExperience } from "@/stores/experience";
import { getLenis, scrollToTarget } from "@/lib/scroll";
import { sfx } from "@/lib/audio";
import { ElabsLogo } from "./ElabsLogo";
import { SoundToggle } from "./AudioController";

/**
 * Floating navigation, transparent over every section. Plain anchors underneath, so it works without WebGL or JS.
 */
export function Navigation() {
  const entered = useExperience((s) => s.entered);
  const active = useExperience((s) => s.activeSection);
  const setActive = useExperience((s) => s.setActiveSection);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Highlight the section in view.
  useEffect(() => {
    const ids = Object.values(SECTION_IDS);
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [setActive, entered]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuBtn.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    // Lenis scrolls by script, so the overflow lock alone doesn't stop wheel scrolling.
    const lenis = getLenis();
    lenis?.stop();
    // Keep keyboard focus inside the menu while it covers the page.
    const behind = [document.getElementById("main"), document.querySelector("footer")].filter(Boolean) as HTMLElement[];
    behind.forEach((el) => el.setAttribute("inert", ""));
    const raf = requestAnimationFrame(() => document.querySelector<HTMLElement>("#mobile-menu a")?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      behind.forEach((el) => el.removeAttribute("inert"));
      lenis?.start();
    };
  }, [menuOpen]);

  const go = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    if (menuOpen) menuBtn.current?.focus({ preventScroll: true });
    setMenuOpen(false);
    sfx("click");
    scrollToTarget(href, { duration: 2 });
    history.replaceState(null, "", href);
  };

  const isActive = (id: string) =>
    active === id || (id === "chamber" && (active === "map" || active === "vault")) || (id === "houses" && (active === "sorting" || active === "disciplines")) || (id === "legacy" && (active === "fable" || active === "duel"));

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[transform,translate,opacity] duration-700 ${entered ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"} ${
          // fully transparent at every scroll position; a soft shadow under the type keeps it legible over bright scenes
          scrolled ? "[text-shadow:0_1px_10px_rgba(0,0,0,0.75)]" : ""
        } bg-transparent`}
      >
        <nav aria-label="Primary" className="mx-auto flex h-[var(--nav-h)] max-w-[1600px] items-center justify-between px-5 sm:px-10">
          <a href={`#${SECTION_IDS.chamber}`} onClick={(e) => go(e, `#${SECTION_IDS.chamber}`)} className="flex items-center gap-3" aria-label="E Labs, back to the chamber">
            <ElabsLogo variant="mark" className="h-8 w-auto drop-shadow-[0_0_10px_rgba(247,148,29,0.35)]" title="" aria-hidden />
            <ElabsLogo variant="word" className="h-[13px] w-auto" title="" aria-hidden />
          </a>

          <ul className="hidden items-center gap-7 xl:gap-9 lg:flex">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  onClick={(e) => go(e, item.href)}
                  aria-current={isActive(item.id) ? "true" : undefined}
                  className={`ink-link t-ui text-[0.6rem] font-medium uppercase tracking-[0.26em] transition-colors ${
                    isActive(item.id) ? "text-ivory" : "text-parchment/65 hover:text-ivory"
                  }`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2 sm:gap-5">
            <div className="hidden sm:block">
              <SoundToggle />
            </div>
            <a href={`#${SECTION_IDS.recruitment}`} onClick={(e) => go(e, `#${SECTION_IDS.recruitment}`)} className={`btn-arcane nav-apply whitespace-nowrap ${menuOpen ? "max-lg:invisible" : ""} !px-3.5 !py-2 !text-[0.6rem] sm:!px-4 sm:!py-2 sm:!text-[0.6rem]`} data-cursor="glow">
              <span aria-hidden className="nav-apply-glow" />
              Apply Now
            </a>
            <button
              ref={menuBtn}
              type="button"
              className="flex h-12 w-12 flex-col items-center justify-center gap-[6px] lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => {
                sfx("parchment");
                setMenuOpen((o) => !o);
              }}
            >
              <span className={`block h-px w-6 transition-[transform,background-color] duration-500 ${menuOpen ? "translate-y-[3.5px] rotate-45 bg-ink" : "bg-gold"}`} />
              <span className={`block h-px w-6 transition-[transform,background-color] duration-500 ${menuOpen ? "-translate-y-[3.5px] -rotate-45 bg-ink" : "bg-gold"}`} />
            </button>
          </div>
        </nav>
      </header>

      {/* Parchment menu that unrolls from the top */}
      <div
        id="mobile-menu"
        className="parchment fixed inset-0 z-40 flex flex-col justify-between px-8 pb-10 pt-[calc(var(--nav-h)+2rem)] lg:hidden"
        style={{
          clipPath: menuOpen ? "inset(0 0 0 0)" : "inset(0 0 100% 0)",
          visibility: menuOpen ? "visible" : "hidden",
          // Visibility flips at once on open (so focus can move in) and only after the wipe on close.
          transition: `clip-path 0.9s cubic-bezier(0.65, 0, 0.35, 1), visibility 0s linear ${menuOpen ? "0s" : "0.9s"}`,
        }}
        aria-hidden={!menuOpen}
      >
        <ul className="flex flex-col gap-2">
          {[...NAV_ITEMS, { id: "recruitment", label: "Apply Now", href: `#${SECTION_IDS.recruitment}` as const }].map((item, i) => (
            <li
              key={item.id}
              style={{
                opacity: menuOpen ? 1 : 0,
                transform: menuOpen ? "none" : "translateY(16px)",
                transition: menuOpen ? `opacity 0.6s ${0.35 + i * 0.07}s, transform 0.6s ${0.35 + i * 0.07}s` : "opacity 0.15s, transform 0.15s",
              }}
            >
              <a href={item.href} onClick={(e) => go(e, item.href)} tabIndex={menuOpen ? 0 : -1} className="flex items-baseline gap-4 border-b border-ink/15 py-4">
                <span className="t-eyebrow w-8 shrink-0 text-[0.6rem] text-ink/50">{["I", "II", "III", "IV", "V"][i]}</span>
                <span className="t-editorial text-4xl text-ink">{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between text-ink">
          <p className="t-editorial text-lg italic text-ink/70">Four Houses. One E Labs.</p>
          <div className="text-ink [&_button]:!text-ink">
            <SoundToggle compact />
          </div>
        </div>
      </div>
    </>
  );
}
