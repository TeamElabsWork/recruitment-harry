"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { HOUSES, type House, type HouseId } from "@/config/houses";
import { SECTION_IDS } from "@/config/site";
import { useExperience } from "@/stores/experience";
import { scrollToTarget } from "@/lib/scroll";
import { sfx } from "@/lib/audio";
import { ArcaneBackdrop } from "@/components/legacy/ArcaneBackdrop";
import { PAUSE_ROOT, usePauseOffscreen } from "@/components/legacy/motion";
import { HousePanel } from "./HousePanel";
import { HouseCrestSvg, CssMotes } from "./HouseCrestSvg";
import { houseFromProgress, houseState, progressForHouse } from "./houseState";
import { openCodex } from "@/components/disciplines/openCodex";
import styles from "./houses.module.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HouseCanvas = dynamic(() => import("./HouseCanvas"), { ssr: false });

/** Scroll distance of the desktop track, in viewport heights (one per house, plus holds). */
const TRACK_VH = 400;

// ───────────────────────── helpers ─────────────────────────

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const GLOWS = HOUSES.map((h) => hexToRgb(h.palette.glow));
const BGS = HOUSES.map((h) => hexToRgb(h.palette.bg));
function mixRgb(list: [number, number, number][], u: number) {
  const i = Math.min(list.length - 2, Math.max(0, Math.floor(u)));
  const f = Math.min(1, Math.max(0, u - i));
  const a = list[i];
  const b = list[i + 1];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)} ${Math.round(a[1] + (b[1] - a[1]) * f)} ${Math.round(a[2] + (b[2] - a[2]) * f)})`;
}

/** Clicking a house opens the codex of disciplines at that house's first plate. */
function exploreHouse(id: HouseId) {
  sfx("click");
  const house = HOUSES.find((h) => h.id === id);
  if (house) openCodex(house.domains[0].id, true);
}

function joinHouse(id: HouseId) {
  sfx("click");
  useExperience.getState().selectHouse(id);
  scrollToTarget(`#${SECTION_IDS.recruitment}`, { duration: 2 });
}

/** Environment plate: the house backdrop graded with its palette so copy stays readable. */
function Backdrop({ house, side }: { house: House; side: "left" | "bottom" }) {
  const p = house.palette;
  const scrim =
    side === "left"
      ? `linear-gradient(90deg, ${p.bg} 0%, ${p.bg}f0 26%, ${p.bg}b8 46%, ${p.bg}40 70%, ${p.bg}26 100%)`
      : `linear-gradient(0deg, ${p.bg} 0%, ${p.bg}f2 45%, ${p.bg}a0 70%, ${p.bg}55 100%)`;
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `radial-gradient(120% 90% at 70% 40%, ${p.primary} 0%, ${p.bg} 70%)` }}>
      <ArcaneBackdrop glow={p.glow} base="transparent" lite circle={side === "left" ? "right" : "center"} />
      <div className="absolute inset-0" style={{ background: scrim }} />
      <div className="absolute inset-0" style={{ background: `radial-gradient(130% 100% at 65% 45%, transparent 45%, ${p.bg}d9 100%)` }} />
    </div>
  );
}

// ───────────────────────── showcase ─────────────────────────

export function HouseShowcase() {
  const device = useExperience((s) => s.device);
  const liteMode = useExperience((s) => s.liteMode);
  const stacked = device.mobile || device.reducedMotion;
  const sectionRef = useRef<HTMLElement>(null);
  usePauseOffscreen(sectionRef);

  return (
    <section
      id={SECTION_IDS.houses}
      ref={sectionRef}
      aria-labelledby="houses-title"
      className={`${PAUSE_ROOT} relative bg-obsidian`}
      style={stacked ? undefined : { height: `calc(${TRACK_VH}vh + 100vh)` }}
    >
      {stacked ? (
        <StackedHouses animate={!device.reducedMotion} />
      ) : (
        <HouseStage tier={device.tier} webgl={device.webgl === true && !liteMode} reducedMotion={device.reducedMotion} />
      )}
    </section>
  );
}

// ───────────────────────── desktop: sticky stage ─────────────────────────

function HouseStage({ tier, webgl, reducedMotion }: { tier: "high" | "medium" | "low"; webgl: boolean; reducedMotion: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const plates = useRef<(HTMLDivElement | null)[]>([]);
  const crests = useRef<(HTMLDivElement | null)[]>([]);
  const motes = useRef<(HTMLDivElement | null)[]>([]);
  const sweep = useRef<HTMLDivElement>(null);
  // The only elements that draw with the house colour. The colour is set on them,
  // not on the stage: a custom property changed on the stage restyles every
  // element inside it, on every frame of a hand-over.
  const glowTitle = useRef<HTMLDivElement>(null);
  const glowNav = useRef<HTMLElement>(null);
  const target = useRef(0);

  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const [mountCanvas, setMountCanvas] = useState(false);
  const [canvasActive, setCanvasActive] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [crestHover, setCrestHover] = useState(false);

  const useWebGL = webgl && !contextLost;
  const activeId = HOUSES[active].id;
  // hovering the crest previews the house's domains; clicking it opens the codex there
  const openId = crestHover ? activeId : null;

  // Mount (and warm up) the canvas early, once the page is idle, so the crest is
  // already compiled and drawn when the visitor arrives. It renders only while visible.
  useEffect(() => {
    const el = stage.current?.parentElement;
    if (!el) return;
    let idleId = 0;
    let timer = 0;
    const mount = () => setMountCanvas(true);
    const schedule = () => {
      timer = window.setTimeout(() => {
        if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(mount, { timeout: 2500 });
        else mount();
      }, 1200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    const near = new IntersectionObserver(([e]) => e.isIntersecting && mount(), { rootMargin: "300% 0px" });
    const vis = new IntersectionObserver(
      ([e]) => {
        houseState.visible = e.isIntersecting;
        setCanvasActive(e.isIntersecting);
      },
      { rootMargin: "5% 0px" },
    );
    near.observe(el);
    vis.observe(el);
    return () => {
      window.removeEventListener("load", schedule);
      window.clearTimeout(timer);
      if (idleId) window.cancelIdleCallback(idleId);
      near.disconnect();
      vis.disconnect();
    };
  }, []);

  // Hover glow follows the open domains of the visible house.
  useEffect(() => {
    houseState.hover = openId === activeId ? 1 : 0;
  }, [openId, activeId]);

  useEffect(() => {
    if (inView) sfx("reveal");
  }, [inView, active]);

  // Scroll → target house position; the ticker eases toward it and drives the DOM.
  useGSAP(() => {
    const section = stage.current?.parentElement;
    if (!section) return;
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => (target.current = houseFromProgress(self.progress)),
      onRefresh: (self) => (target.current = houseFromProgress(self.progress)),
    });
    const view = ScrollTrigger.create({
      trigger: section,
      start: "top 55%",
      end: "bottom 45%",
      onToggle: (self) => setInView(self.isActive),
    });
    target.current = houseFromProgress(st.progress);
    houseState.u = target.current;

    let last = -1;
    let lastActive = -1;
    let prev = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const u = reducedMotion ? target.current : houseState.u + (target.current - houseState.u) * (1 - Math.exp(-7 * dt));
      houseState.u = Math.abs(u - target.current) < 1e-4 ? target.current : u;
      if (Math.abs(houseState.u - last) < 1e-5) return;
      last = houseState.u;
      apply(houseState.u);
      const a = Math.min(3, Math.max(0, Math.round(houseState.u)));
      if (a !== lastActive) {
        // a new house closes the previous house's domain preview
        if (lastActive !== -1) setCrestHover(false);
        lastActive = a;
        setActive(a);
      }
    };
    const apply = (v: number) => {
      if (strip.current) strip.current.style.transform = `translate3d(${(-v * 25).toFixed(3)}%,0,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${(v / 3).toFixed(4)})`;
      const s = stage.current;
      if (s) {
        s.style.backgroundColor = mixRgb(BGS, v);
      }
      const glow = mixRgb(GLOWS, v);
      glowTitle.current?.style.setProperty("--house-glow", glow);
      glowNav.current?.style.setProperty("--house-glow", glow);
      for (let i = 0; i < 4; i++) {
        const d = v - i;
        const o = Math.max(0, 1 - Math.abs(d));
        const plate = plates.current[i];
        if (plate) {
          plate.style.opacity = o.toFixed(3);
          plate.style.visibility = o > 0.001 ? "visible" : "hidden";
          // the outgoing plate pushes back as the next one arrives: a little depth between houses
          plate.style.transform = `translate3d(${(-d * 7).toFixed(3)}vw,0,0) scale(${(1.12 + 0.07 * Math.min(1, Math.abs(d))).toFixed(4)})`;
        }
        const crest = crests.current[i];
        if (crest) {
          const show = Math.abs(d) < 0.5;
          crest.style.visibility = show ? "visible" : "hidden";
          crest.style.transform = `perspective(900px) rotateY(${(d * 180).toFixed(2)}deg) scale(${(1 - 0.12 * Math.sin(Math.abs(d) * Math.PI)).toFixed(3)})`;
        }
        const m = motes.current[i];
        if (m) m.style.opacity = o.toFixed(3);
      }
      // a band of light crosses the stage during each hand-over
      const sw = sweep.current;
      if (sw) {
        const f = v - Math.floor(v);
        const a = reducedMotion ? 0 : Math.sin(Math.PI * f);
        sw.style.opacity = (a * 0.85).toFixed(3);
        sw.style.transform = `translate3d(${((1 - f) * 150 - 50).toFixed(2)}vw,0,0)`;
      }
    };
    apply(houseState.u);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      st.kill();
      view.kill();
    };
  }, [reducedMotion, useWebGL]);

  // Pointer → crest tilt.
  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = s.getBoundingClientRect();
      houseState.px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.72) / 0.4));
      houseState.py = Math.max(-1, Math.min(1, -((e.clientY - r.top) / r.height - 0.5) / 0.5));
    };
    const onLeave = () => {
      houseState.px = 0;
      houseState.py = 0;
    };
    s.addEventListener("pointermove", onMove, { passive: true });
    s.addEventListener("pointerleave", onLeave);
    return () => {
      s.removeEventListener("pointermove", onMove);
      s.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const goTo = useCallback((i: number) => {
    scrollToTarget(`#house-${HOUSES[i].id}`, { duration: 1.6 });
  }, []);

  // Keyboard focus landing in an off-screen house brings that house into view.
  const onPanelFocus = useCallback(
    (i: number) => {
      if (stage.current) stage.current.scrollLeft = 0;
      if (i !== active) scrollToTarget(`#house-${HOUSES[i].id}`, { duration: 0.9 });
    },
    [active],
  );

  return (
    <>
      {/* where each house is fully revealed */}
      {HOUSES.map((h, i) => (
        <div key={h.id} id={`house-${h.id}`} aria-hidden className="pointer-events-none absolute left-0 h-0 w-0" style={{ top: `${(progressForHouse(i) * TRACK_VH).toFixed(3)}vh` }} />
      ))}

      <div ref={stage} className="grain sticky top-0 h-screen overflow-hidden" style={{ "--house-glow": HOUSES[0].palette.glow } as CSSProperties}>
        {/* environment plates */}
        {HOUSES.map((h, i) => (
          <div
            key={h.id}
            ref={(el) => {
              plates.current[i] = el;
            }}
            className="absolute inset-0 will-change-transform"
            style={{ opacity: i === 0 ? 1 : 0, visibility: i === 0 ? "visible" : "hidden" }}
          >
            <Backdrop house={h} side="left" />
          </div>
        ))}

        {/* hand-over light sweep (transform + opacity only) */}
        <div ref={sweep} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-[5] w-[46vw] will-change-transform" style={{ opacity: 0 }}>
          <div
            className="h-full w-full -skew-x-12"
            style={{ background: "linear-gradient(90deg, transparent 0%, rgba(255,240,205,0.05) 30%, rgba(255,240,205,0.11) 50%, rgba(255,240,205,0.05) 70%, transparent 100%)" }}
          />
        </div>

        {/* crest and motif particles */}
        <div className="pointer-events-none absolute inset-0">
          {useWebGL && mountCanvas ? (
            <HouseCanvas tier={tier} active={canvasActive} onContextLost={() => setContextLost(true)} />
          ) : (
            <>
              {HOUSES.map((h, i) => (
                <div
                  key={h.id}
                  ref={(el) => {
                    motes.current[i] = el;
                  }}
                  className="absolute inset-0"
                  style={{ opacity: i === 0 ? 1 : 0 }}
                >
                  <CssMotes glow={h.palette.glow} count={26} />
                </div>
              ))}
              <div className="absolute right-[13vw] top-1/2 aspect-[230/260] h-[46vh] -translate-y-1/2">
                {HOUSES.map((h, i) => (
                  <div
                    key={h.id}
                    ref={(el) => {
                      crests.current[i] = el;
                    }}
                    className="absolute inset-0"
                    style={{ visibility: i === 0 ? "visible" : "hidden" }}
                  >
                    <HouseCrestSvg house={h} className={`h-full w-full ${styles.crestFloat}`} style={{ filter: `drop-shadow(0 0 40px ${h.palette.glow}40)` }} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* crest: hovering previews the active house's domains, clicking opens the codex at that house
            (keyboard and touch use the panel's "Explore" button) */}
        <div
          aria-hidden
          className="absolute right-[10vw] top-1/2 z-20 aspect-[230/260] h-[50vh] -translate-y-1/2 cursor-pointer rounded-[40%]"
          data-cursor-house={activeId}
          onPointerEnter={(e) => e.pointerType !== "touch" && setCrestHover(true)}
          onPointerLeave={() => setCrestHover(false)}
          onClick={() => exploreHouse(activeId)}
        />

        {/* the houses, side by side */}
        <div ref={strip} className="absolute inset-y-0 left-0 z-10 flex w-[400%] will-change-transform">
          {HOUSES.map((h, i) => (
            <article
              key={h.id}
              data-cursor-house={h.id}
              aria-labelledby={`house-${h.id}-name`}
              // centred in the band between the section label and the house indicator
              className="pointer-events-none flex h-full w-1/4 items-center pb-[calc(6vh+3.5rem)] pt-[calc(max(6.5rem,11vh)+2rem)] squat:pt-[4.5rem]"
              onFocusCapture={() => onPanelFocus(i)}
            >
              <div className="pointer-events-auto ml-[8vw] w-[min(44rem,46vw)]">
                <HousePanel
                  house={h}
                  revealed={inView && active === i}
                  animate={!reducedMotion}
                  domainsOpen={openId === h.id}
                  onExplore={exploreHouse}
                  onJoin={joinHouse}
                  variant="stage"
                />
              </div>
            </article>
          ))}
        </div>

        {/* section title */}
        <div ref={glowTitle} className="pointer-events-none absolute left-[8vw] right-[8vw] top-[max(6.5rem,11vh)] z-20 flex items-center gap-5">
          {/* on a short screen the label steps aside (the indicator below names the houses) */}
          <h2 id="houses-title" className="t-eyebrow text-ivory/70 squat:sr-only">
            The Four Houses
          </h2>
          <span aria-hidden className="h-px w-16 bg-[var(--house-glow)] opacity-60 squat:hidden" />
        </div>

        {/* persistent indicator */}
        <nav ref={glowNav} aria-label="The four houses" className="absolute bottom-[6vh] left-[8vw] right-[8vw] z-20">
          <span aria-hidden className="mb-3 block h-px w-full bg-ivory/10">
            <span ref={bar} className="block h-full w-full origin-left bg-[var(--house-glow)]" style={{ transform: "scaleX(0)" }} />
          </span>
          <ol className="flex flex-wrap gap-x-10 gap-y-1">
            {HOUSES.map((h, i) => (
              <li key={h.id}>
                <button type="button" className={styles.indicatorBtn} aria-current={active === i ? "true" : undefined} onClick={() => goTo(i)} data-cursor-house={h.id}>
                  {h.numeral} — {h.name}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </>
  );
}

// ───────────────────────── mobile & reduced motion: stacked ─────────────────────────

function StackedHouses({ animate }: { animate: boolean }) {
  return (
    <>
      <header className="px-6 pb-10 pt-24 md:px-[8vw]">
        <h2 id="houses-title" className="t-eyebrow text-gold-bright">
          The Four Houses
        </h2>
        <p className="t-editorial mt-4 max-w-[36rem] text-[clamp(1.6rem,6vw,2.6rem)] italic text-ivory/85">Four houses, one society. Find the house where your craft belongs.</p>
      </header>
      {HOUSES.map((h) => (
        <StackedHouse key={h.id} house={h} animate={animate} />
      ))}
    </>
  );
}

function StackedHouse({
  house,
  animate,
}: {
  house: House;
  animate: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(!animate);

  useGSAP(
    () => {
      if (!animate || !ref.current) return;
      const st = ScrollTrigger.create({
        trigger: ref.current,
        start: "top 65%",
        once: true,
        onEnter: () => {
          setRevealed(true);
          sfx("reveal");
        },
      });
      return () => st.kill();
    },
    { dependencies: [animate] },
  );

  return (
    <article
      ref={ref}
      data-cursor-house={house.id}
      aria-labelledby={`house-${house.id}-name`}
      className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden md:flex-row md:items-center md:justify-between"
    >
      <div id={`house-${house.id}`} aria-hidden className="absolute left-0 top-0 h-0 w-0" />
      <Backdrop house={house} side="bottom" />
      <CssMotes glow={house.palette.glow} count={animate ? 16 : 10} />
      <div className="grain pointer-events-none absolute inset-0" />

      <div className="relative z-10 order-2 px-6 pb-16 pt-6 md:order-1 md:w-[min(40rem,50vw)] md:px-[8vw] md:py-24">
        <HousePanel house={house} revealed={revealed} animate={animate} domainsOpen={false} onExplore={exploreHouse} onJoin={joinHouse} variant="stacked" />
      </div>
      <div className="relative z-10 order-1 flex justify-center pt-24 md:order-2 md:pr-[10vw] md:pt-0">
        <span aria-hidden className="t-monument pointer-events-none absolute left-6 top-20 text-[7rem] leading-none md:hidden" style={{ color: "transparent", WebkitTextStroke: `1px ${house.palette.glow}38` }}>
          {house.numeral}
        </span>
        <HouseCrestSvg
          house={house}
          className={`h-[26svh] w-auto md:h-[44vh] ${animate ? styles.crestFloat : ""}`}
          style={{ filter: `drop-shadow(0 0 32px ${house.palette.glow}45)` }}
        />
      </div>
    </article>
  );
}
