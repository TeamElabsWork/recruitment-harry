"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useExperience } from "@/stores/experience";
import { useLoading, LOADING_TASKS } from "@/stores/loading";
import { sfx } from "@/lib/audio";
import { SECTION_IDS, TRACK } from "@/config/site";
import { hero, HERO_PHASE_BOUNDS } from "./heroState";
import { buildHeroTimeline } from "./HeroTimeline";
import { HeroOverlay, type HeroOverlayHandle } from "./HeroOverlay";
import { ReducedMotionFallback } from "@/components/shared/ReducedMotionFallback";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ExperienceCanvas = dynamic(() => import("@/components/experience/ExperienceCanvas"), { ssr: false });

/**
 * The hero: a tall scroll track with a sticky viewport that holds the
 * real-time chamber and its overlay. Scroll position scrubs the hero
 * timeline; the primary CTA fires the wand's energy trail and then scrolls
 * through the very same timeline, so the two can never disagree.
 */
export function HeroSection() {
  const track = useRef<HTMLElement>(null);
  const overlay = useRef<HeroOverlayHandle>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [active, setActive] = useState(true);
  // A lost WebGL context is rebuilt with a fresh canvas; only repeated losses
  // fall back to the still image.
  const [losses, setLosses] = useState(0);
  const contextLost = losses >= 3;

  const entered = useExperience((s) => s.entered);
  const liteMode = useExperience((s) => s.liteMode);
  const device = useExperience((s) => s.device);
  const setHeroPhase = useExperience((s) => s.setHeroPhase);
  const shadersReady = useLoading((s) => (s.tasks[LOADING_TASKS.shaders.id]?.progress ?? 0) >= 1);

  const useWebGL = device.webgl === true && !liteMode && !contextLost;
  const simplified = device.reducedMotion;
  const trackHeight = simplified ? "100svh" : device.mobile ? TRACK.chamber.phone : TRACK.chamber.desktop;

  // Development aid: inspect and drive the choreography from the console.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as { __hero: typeof hero }).__hero = hero;
  }, []);

  // Pause rendering whenever the hero is off screen. No margin: the duel's 3D
  // arena follows directly, and while both rendered across the hand-over the
  // first stretch of the duel dropped to about half its frame rate. The canvas
  // keeps showing its last frame, so coming back up never flashes blank.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Pointer for the camera parallax.
  useEffect(() => {
    if (device.touch) return;
    const onMove = (e: PointerEvent) => {
      hero.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      hero.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [device.touch]);

  // Hide the overlay copy until the reveal.
  useGSAP(() => {
    const o = overlay.current;
    if (!o) return;
    const lines = track.current?.querySelectorAll<HTMLElement>("[data-reveal-line]");
    if (lines) gsap.set(lines, { yPercent: 110 });
    const t = o.targets();
    const extras = [t.eyebrow, t.copy, t.ctas, t.scrollCue].filter(Boolean);
    if (extras.length) gsap.set(extras, { autoAlpha: 0, y: 14 });
  }, []);

  // Intro: once the preloader is gone and the scene is compiled, glide in.
  useGSAP(
    () => {
      if (!entered) return;
      if (useWebGL && !shadersReady) return;
      const lines = track.current?.querySelectorAll<HTMLElement>("[data-reveal-line]");
      const t = overlay.current?.targets();
      if (simplified) {
        hero.intro = 1;
        if (lines) gsap.set(lines, { yPercent: 0 });
        const extras = t ? [t.eyebrow, t.copy, t.ctas, t.scrollCue].filter(Boolean) : [];
        if (extras.length) gsap.set(extras, { autoAlpha: 1, y: 0 });
        return;
      }
      const tl = gsap.timeline();
      tl.to(hero, { intro: 1, duration: 4.2, ease: "power2.inOut" }, 0);
      if (t?.eyebrow) tl.to(t.eyebrow, { autoAlpha: 1, y: 0, duration: 1.2, ease: "power3.out" }, 1.6);
      if (lines) tl.to(lines, { yPercent: 0, duration: 1.5, ease: "expo.out", stagger: 0.16 }, 1.9);
      const body = t ? [t.copy, t.ctas].filter(Boolean) : [];
      if (body.length) tl.to(body, { autoAlpha: 1, y: 0, duration: 1.2, ease: "power3.out", stagger: 0.14 }, 2.6);
      if (t?.scrollCue) tl.to(t.scrollCue, { autoAlpha: 1, y: 0, duration: 1 }, 3.4);
    },
    { dependencies: [entered, shadersReady, useWebGL, simplified] },
  );

  // Scroll-driven choreography.
  useGSAP(
    () => {
      const o = overlay.current;
      if (!o || simplified || !track.current) return;
      const tl = buildHeroTimeline(o.targets(), { mobile: device.mobile }); // phones: no tracking scrub (it re-wraps the title mid-scroll)
      tlRef.current = tl;
      let last = 0;
      const st = ScrollTrigger.create({
        trigger: track.current,
        start: "top top",
        end: "bottom bottom",
        // Phones scroll natively with momentum; a long catch-up there feels like lag.
        scrub: device.mobile ? 0.45 : 1.1,
        animation: tl,
        onUpdate: (self) => {
          const p = self.progress;
          hero.progress = p;
          const phase = p < HERO_PHASE_BOUNDS.awakening ? "idle" : p < HERO_PHASE_BOUNDS.unlocking ? "awakening" : p < HERO_PHASE_BOUNDS.beyond ? "unlocking" : "beyond";
          setHeroPhase(phase);
          // mechanical sound cues, forward only
          if (last < 0.35 && p >= 0.35) sfx("unlock");
          if (last < 0.58 && p >= 0.58) sfx("unlock");
          if (last < 0.66 && p >= 0.66) sfx("gate");
          last = p;
        },
      });
      return () => {
        st.kill();
        tl.kill();
        tlRef.current = null;
      };
    },
    { dependencies: [simplified, setHeroPhase, device.mobile], revertOnUpdate: true },
  );

  return (
    <section ref={track} id={SECTION_IDS.chamber} aria-label="The Chamber of Innovation" className="relative" style={{ height: trackHeight }}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-obsidian">
        {useWebGL ? (
          <>
            <ExperienceCanvas key={losses} active={active} onContextLost={() => window.setTimeout(() => setLosses((n) => n + 1), 60)} />
            {/* darkness that the intro lifts */}
            <IntroVeil />
          </>
        ) : (
          device.webgl !== null && <ReducedMotionFallback />
        )}
        <HeroOverlay ref={overlay} />
      </div>
    </section>
  );
}

/** Black veil that fades with the intro progress (read from the shared hero state). */
function IntroVeil() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (ref.current) ref.current.style.opacity = String(1 - Math.min(1, hero.intro * 1.6));
      if (hero.intro < 1) raf = requestAnimationFrame(tick);
      else if (ref.current) ref.current.style.opacity = "0";
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={ref} className="pointer-events-none absolute inset-0 bg-[#030403]" aria-hidden />;
}
