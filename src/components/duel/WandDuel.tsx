"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SECTION_IDS, TRACK } from "@/config/site";
import { isWeakPhone, useExperience } from "@/stores/experience";
import { useLoading } from "@/stores/loading";
import { BEATS, DUEL_TASK, duelState, SPELL } from "./duelState";
import { DuelFallback } from "./DuelFallback";
import styles from "./duel.module.css";

gsap.registerPlugin(ScrollTrigger);

const DuelCanvas = dynamic(() => import("./DuelCanvas"), { ssr: false });

/** Reduced motion shows the lock, the most legible moment of the duel. */
const STILL_AT = 0.6;

/**
 * The Wand Duel: a pinned, scroll-scrubbed set piece. Two carved wands wake
 * in a ring of standing stones, charge green and red, cast, lock in a
 * struggle and burst, then the arena settles into embers. Motion graphics on
 * top (chapters, rune rings, progress rail, a tug-of-war gauge) ride the same
 * scroll timeline.
 */
export function WandDuel() {
  const webgl = useExperience((s) => s.device.webgl);
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const mobile = useExperience((s) => s.device.mobile);
  const tier = useExperience((s) => s.device.tier);
  // Weak phones get the SVG duel: a second WebGL scene costs them too much memory.
  const liteMode = useExperience((s) => s.liteMode || isWeakPhone(s.device));
  // If the GPU drops the WebGL context (memory pressure, driver reset), rebuild
  // the 3D arena with a fresh context instead of swapping to the SVG version.
  // Only after repeated losses does the SVG fallback take over.
  const [losses, setLosses] = useState(0);
  const contextLost = losses >= 3;
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLSpanElement>(null);

  const use3D = webgl === true && !liteMode && !contextLost;
  const useSvg = (webgl === false || liteMode || contextLost) && webgl !== null;

  useEffect(() => {
    duelState.still = reducedMotion;
  }, [reducedMotion]);

  // Compile behind the preloader. Never hold the site hostage if it stalls.
  useEffect(() => {
    if (!use3D) return;
    const { register, report } = useLoading.getState();
    register(DUEL_TASK, 2);
    const t = window.setTimeout(() => report(DUEL_TASK, 1), 20000);
    return () => window.clearTimeout(t);
  }, [use3D]);

  useEffect(() => {
    if (contextLost) useLoading.getState().report(DUEL_TASK, 1);
  }, [contextLost]);

  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => {
    setReady(false);
    // Remount on the next tick so the dead canvas is fully released first.
    window.setTimeout(() => setLosses((n) => n + 1), 60);
  }, []);

  // Render only while the section is on screen. No early start: the chamber sits
  // right above, and two 3D scenes rendering at once (at the gate's heaviest
  // moment) halved the frame rate across the hand-over.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll choreography: feeds the 3D scene and drives every overlay graphic.
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    if (reducedMotion) {
      duelState.target = STILL_AT;
      return;
    }

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(stage);
      const tl = gsap.timeline({ defaults: { ease: "none" }, paused: true });
      const D = 100;

      // Opening title: in, then pushed through the camera as the sweep starts.
      tl.fromTo(q("[data-title]"), { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 3, ease: "power2.out" }, 0);
      tl.to(q("[data-title]"), { opacity: 0, scale: 1.9, duration: 9, ease: "power2.in" }, 4);
      tl.to(q("[data-cue]"), { opacity: 0, y: 24, duration: 3 }, 1);

      // Rune rings: drawn in, counter-rotating, tightening on the lock, blown out by the burst.
      tl.fromTo(q("[data-ring-draw]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 14, ease: "power2.out", stagger: 2 }, 12);
      tl.fromTo(q("[data-ring-a]"), { rotate: -30 }, { rotate: 300, duration: D }, 0);
      tl.fromTo(q("[data-ring-b]"), { rotate: 40 }, { rotate: -260, duration: D }, 0);
      tl.fromTo(q("[data-ring-c]"), { rotate: 0 }, { rotate: 520, duration: D }, 0);
      tl.fromTo(q("[data-rings]"), { scale: 1.5, opacity: 0 }, { scale: 1.1, opacity: 0.55, duration: 14, ease: "power2.out" }, 10);
      tl.to(q("[data-rings]"), { scale: 0.62, opacity: 0.9, duration: 20, ease: "power2.inOut" }, 46);
      tl.to(q("[data-rings]"), { scale: 0.5, duration: 7, ease: "power2.in" }, 66);
      tl.to(q("[data-rings]"), { scale: 2.6, opacity: 0, duration: 9, ease: "expo.out" }, 73.5);

      // A thin shock ring in the overlay rides out with the 3D one (bounded, never a full-frame flash).
      tl.fromTo(q("[data-shock]"), { scale: 0.2, opacity: 0 }, { scale: 0.2, opacity: 0.8, duration: 0.4 }, 73.5);
      tl.to(q("[data-shock]"), { scale: 3.2, opacity: 0, duration: 10, ease: "expo.out" }, 73.9);

      // Giant outlined words drifting in opposite directions.
      tl.fromTo(q("[data-word-a]"), { xPercent: 10 }, { xPercent: -55, duration: D }, 0);
      tl.fromTo(q("[data-word-b]"), { xPercent: -50 }, { xPercent: 12, duration: D }, 0);
      tl.fromTo(q("[data-words]"), { opacity: 0 }, { opacity: 1, duration: 10 }, 14);
      tl.to(q("[data-words]"), { opacity: 0.25, duration: 8 }, 44);
      tl.to(q("[data-words]"), { opacity: 0, duration: 6 }, 90);

      // Focus brackets close in on the clash.
      tl.fromTo(q("[data-brackets]"), { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 6, ease: "power3.out" }, 44);
      tl.to(q("[data-brackets]"), { scale: 0.8, duration: 22, ease: "power1.inOut" }, 50);
      tl.to(q("[data-brackets]"), { opacity: 0, scale: 1.8, duration: 4, ease: "power2.in" }, 72);

      // The tug gauge: green and red push back and forth during the lock.
      tl.fromTo(q("[data-tug]"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 4, ease: "power3.out" }, 45);
      tl.fromTo(q("[data-tug-a]"), { scaleX: 0 }, { scaleX: 1, duration: 4, ease: "power2.out" }, 45);
      tl.fromTo(q("[data-tug-b]"), { scaleX: 0 }, { scaleX: 1, duration: 4, ease: "power2.out" }, 45);
      const surges = [0.12, -0.18, 0.22, -0.1, 0.26, -0.24, 0.05];
      surges.forEach((s, i) => tl.to(q("[data-tug-mark]"), { xPercent: s * 400, duration: 3, ease: "sine.inOut" }, 49 + i * 3.4));
      tl.to(q("[data-tug]"), { opacity: 0, scaleX: 1.4, duration: 3, ease: "power2.in" }, 72.5);

      // Chapters: masked rise in, drift, fade out.
      BEATS.forEach((c, i) => {
        const el = q(`[data-chapter="${i}"]`);
        const start = c.at[0] * D;
        const end = c.at[1] * D;
        tl.fromTo(el, { opacity: 0, y: 44, clipPath: "inset(100% 0% 0% 0%)" }, { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 3.5, ease: "power3.out" }, start);
        tl.fromTo(q(`[data-chapter="${i}"] [data-rule]`), { scaleX: 0 }, { scaleX: 1, duration: 5, ease: "power2.out" }, start + 1);
        tl.to(el, { y: -20, duration: end - start - 6 }, start + 3.5);
        tl.to(el, { opacity: 0, y: -56, duration: 2.5, ease: "power2.in" }, end - 2.5);
        tl.to(q(`[data-node="${i}"]`), { scale: 1, backgroundColor: i < 2 ? "#d9bf7f" : i === 2 ? SPELL.green : i === 3 ? SPELL.red : "#ffad5c", duration: 1.5 }, start);
        tl.to(q(`[data-label="${i}"]`), { opacity: 1, x: 0, duration: 2 }, start);
        tl.to(q(`[data-label="${i}"]`), { opacity: 0.35, duration: 2 }, end);
      });

      // Progress rail.
      tl.fromTo(q("[data-rail-fill]"), { scaleY: 0 }, { scaleY: 1, duration: D }, 0);

      // Fallback (SVG) scene hooks, if it is the one on screen.
      if (q("[data-fb-root]").length) {
        tl.fromTo(q("[data-fb-pools]"), { opacity: 0 }, { opacity: 1, duration: 16 }, 16);
        tl.to(q("[data-fb-pools]"), { opacity: 0.15, duration: 10 }, 74);
        tl.fromTo(q("[data-fb-beam-a]"), { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 11, ease: "power2.in" }, 34);
        tl.fromTo(q("[data-fb-beam-b]"), { scaleX: 0, transformOrigin: "100% 50%" }, { scaleX: 1, duration: 11, ease: "power2.in" }, 34);
        tl.fromTo(q("[data-fb-clash]"), { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 4, ease: "back.out(2)" }, 44.5);
        tl.to(q("[data-fb-clash]"), { scale: 1.5, duration: 9, ease: "power2.in" }, 64);
        tl.set(q("[data-fb-beam-a], [data-fb-beam-b]"), { opacity: 0 }, 73.5);
        tl.to(q("[data-fb-clash]"), { scale: 0, opacity: 0, duration: 8, ease: "power2.out" }, 73.5);
        tl.fromTo(q("[data-fb-shock]"), { scale: 0.2, opacity: 0, transformOrigin: "50% 50%" }, { scale: 0.2, opacity: 1, duration: 0.4 }, 73.5);
        tl.to(q("[data-fb-shock]"), { scale: 5, opacity: 0, duration: 12, ease: "expo.out" }, 73.9);
      }
      tl.set({}, {}, D);
      // Play the timeline to the end and back once, silently, while it is built
      // (behind the preloader): every tween records its start values now. Left
      // lazy, each one read computed styles the first time the scroll reached it,
      // which forced a full-page restyle in the middle of the first pass.
      tl.progress(1, true).progress(0, true);

      const labels = BEATS.map((b) => b.title);
      let lastBeat = -1;
      const apply = (p: number) => {
        duelState.target = p;
        tl.progress(p);
        let beat = 0;
        BEATS.forEach((b, i) => {
          if (p >= b.at[0] - 0.02) beat = i;
        });
        if (beat !== lastBeat && hudRef.current) {
          lastBeat = beat;
          hudRef.current.textContent = `${String(beat + 1).padStart(2, "0")} / 05  ·  ${labels[beat]}`;
        }
      };

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => apply(self.progress),
        onRefresh: (self) => apply(self.progress),
      });
    }, stage);
    return () => ctx.revert();
  }, [reducedMotion, use3D, useSvg]);

  const ring = (r: number, ticks: number, glyphs = false) => (
    <g>
      <circle r={r} fill="none" stroke="currentColor" strokeWidth="0.6" pathLength={1} strokeDasharray="1" data-ring-draw />
      {Array.from({ length: ticks }, (_, i) => {
        const a = (i / ticks) * Math.PI * 2;
        const long = i % 6 === 0;
        const r0 = r - (long ? 9 : 4);
        if (glyphs && i % 3 === 0) {
          const x = Math.cos(a) * (r - 8);
          const y = Math.sin(a) * (r - 8);
          const h = (i * 2654435761) >>> 0;
          return (
            <path
              key={i}
              d={`M0 -4 V4 ${h & 1 ? "M-2.5 -2 L0 0 L2.5 -2" : "M-2.5 2 L0 0 L2.5 2"} ${h & 2 ? "M-2 -4 H2" : ""}`}
              transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((a * 180) / Math.PI + 90).toFixed(1)})`}
              stroke="currentColor"
              strokeWidth={0.6}
              fill="none"
            />
          );
        }
        return (
          <line
            key={i}
            x1={(Math.cos(a) * r0).toFixed(2)}
            y1={(Math.sin(a) * r0).toFixed(2)}
            x2={(Math.cos(a) * r).toFixed(2)}
            y2={(Math.sin(a) * r).toFixed(2)}
            stroke="currentColor"
            strokeWidth={long ? 0.9 : 0.5}
          />
        );
      })}
    </g>
  );

  const still = reducedMotion;

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.duel}
      aria-labelledby="duel-title"
      className={`relative bg-[#020303] ${still ? "h-[100svh] min-h-[560px]" : ""}`}
      style={still ? undefined : { height: mobile ? TRACK.duel.phone : TRACK.duel.desktop }}
    >
      <h2 id="duel-title" className="sr-only">
        The Duel
      </h2>
      <p className="sr-only">
        Two carved wands face each other in a circle of standing stones. One casts green light, the other red; the beams meet,
        lock and burst, and the arena settles into embers.
      </p>

      <div ref={stageRef} className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
        {/* 3D arena */}
        {use3D && (
          <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
            <DuelCanvas key={losses} tier={tier} mobile={mobile} active={active} still={still} onContextLost={onLost} onReady={onReady} />
          </div>
        )}
        {useSvg && <DuelFallback still={still} />}

        {/* soft hand-off into the neighbouring sections */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-obsidian to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-obsidian to-transparent" />

        <div aria-hidden className="pointer-events-none absolute inset-0 select-none">
          {/* giant outlined words, each on its own layer: they slide with every scroll
              frame, and unpromoted the GPU re-rasterised the huge stroked text each time
              (single raster jobs of up to ~0.9 s on integrated graphics) */}
          {!still && (
            <div data-words className="absolute inset-0 opacity-0">
              <p
                data-word-a
                className="absolute left-0 top-[7%] whitespace-nowrap will-change-transform font-[family-name:var(--font-display)] text-[clamp(4.5rem,15vw,15rem)] leading-none text-transparent"
                style={{ WebkitTextStroke: "1px rgba(61,255,142,0.16)" }}
              >
                CAST · COUNTER · CAST
              </p>
              <p
                data-word-b
                className="absolute bottom-[10%] left-0 whitespace-nowrap will-change-transform font-[family-name:var(--font-display)] text-[clamp(4.5rem,15vw,15rem)] leading-none text-transparent"
                style={{ WebkitTextStroke: "1px rgba(255,51,70,0.16)" }}
              >
                TWO LIGHTS · ONE CIRCLE
              </p>
            </div>
          )}

          {/* rune rings around the clash: one layer per ring so every turn is a composited transform */}
          <div
            data-rings
            className={`absolute left-1/2 top-[47%] h-[min(86vh,92vw)] w-[min(86vh,92vw)] -translate-x-1/2 -translate-y-1/2 will-change-transform ${still ? "opacity-50" : "opacity-0"}`}
          >
            <div data-ring-a className="absolute inset-0 will-change-transform">
              <div className={`absolute inset-0 ${styles.spinSlow}`}>
                <svg viewBox="-200 -200 400 400" className="h-full w-full text-gold/50">
                  {ring(190, 72)}
                </svg>
              </div>
            </div>
            <div data-ring-b className="absolute inset-0 will-change-transform">
              <svg viewBox="-200 -200 400 400" className="h-full w-full text-[#7dffb1]/40">
                {ring(166, 48, true)}
              </svg>
            </div>
            <div data-ring-c className="absolute inset-0 will-change-transform">
              <div className={`absolute inset-0 ${styles.spinRev}`}>
                <svg viewBox="-200 -200 400 400" className="h-full w-full text-[#ff7080]/40">
                  <circle r={142} fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 6" pathLength={400} />
                  {ring(128, 24)}
                </svg>
              </div>
            </div>
          </div>

          {/* overlay shock ring */}
          {!still && (
            <div data-shock className="absolute left-1/2 top-[47%] h-[40vmin] w-[40vmin] -translate-x-1/2 -translate-y-1/2 rounded-full will-change-transform border border-[#ffe2b0]/70 opacity-0 shadow-[0_0_24px_rgba(255,200,140,0.3)]" />
          )}

          {/* focus brackets */}
          {!still && (
            <div data-brackets className="absolute left-1/2 top-[47%] h-[34vmin] w-[54vmin] -translate-x-1/2 -translate-y-1/2 opacity-0 will-change-transform">
              {["left-0 top-0 border-l border-t", "right-0 top-0 border-r border-t", "left-0 bottom-0 border-l border-b", "right-0 bottom-0 border-r border-b"].map((c) => (
                <span key={c} className={`absolute h-6 w-6 border-gold-bright/70 ${c}`} />
              ))}
            </div>
          )}

          {/* opening title */}
          {!still && (
            <div data-title className="absolute inset-x-0 top-[38%] text-center opacity-0">
              <p className="t-eyebrow mb-5 text-gold/80">A trial of light</p>
              <p className="t-monument text-[clamp(3rem,9vw,8.5rem)] text-ivory" style={{ letterSpacing: "0.16em", textShadow: "0 0 24px rgba(0,0,0,0.8)" }}>
                The Duel
              </p>
            </div>
          )}

          {/* scroll cue */}
          {!still && (
            <div data-cue className="absolute bottom-10 left-1/2 -translate-x-1/2 text-center">
              <span className="t-eyebrow text-gold/70">Scroll to begin the duel</span>
              <span className={`mx-auto mt-3 block h-10 w-px bg-gradient-to-b from-gold/80 to-transparent ${styles.cue}`} />
            </div>
          )}

          {/* chapters */}
          {still ? (
            <div className="absolute bottom-[12%] left-[6vw] max-w-[34rem]">
              <p className="t-eyebrow text-gold/80">The Duel</p>
              <span className="my-4 block h-px w-24 bg-gradient-to-r from-gold to-transparent" />
              <p className="t-editorial text-[clamp(1.8rem,3.6vw,3rem)] text-ivory">Two forces. Neither yields. Both learn.</p>
            </div>
          ) : (
            BEATS.map((c, i) => (
              <div key={c.id} data-chapter={i} className="absolute bottom-[13%] left-[6vw] max-w-[min(34rem,80vw)] opacity-0 md:bottom-[14%]">
                <p className="t-eyebrow text-gold/85">
                  <span className="mr-3 font-[family-name:var(--font-display)] tracking-normal text-gold-bright">{c.n}</span>
                  {c.title}
                </p>
                <span data-rule className="my-4 block h-px w-28 origin-left bg-gradient-to-r from-gold to-transparent" />
                <p className="t-editorial text-[clamp(1.7rem,3.4vw,3rem)] text-ivory" style={{ textShadow: "0 2px 14px rgba(0,0,0,0.85)" }}>
                  {c.line}
                </p>
              </div>
            ))
          )}

          {/* tug-of-war gauge */}
          {!still && (
            <div data-tug className="absolute bottom-[7%] left-1/2 w-[min(28rem,70vw)] -translate-x-1/2 opacity-0 md:bottom-[9%]">
              <div className="relative h-px w-full">
                <span data-tug-a className="absolute inset-y-0 left-0 right-1/2 origin-right" style={{ background: `linear-gradient(90deg, transparent, ${SPELL.green})`, boxShadow: `0 0 12px ${SPELL.green}` }} />
                <span data-tug-b className="absolute inset-y-0 left-1/2 right-0 origin-left" style={{ background: `linear-gradient(90deg, ${SPELL.red}, transparent)`, boxShadow: `0 0 12px ${SPELL.red}` }} />
                <span data-tug-mark className="absolute left-1/2 top-1/2 block">
                  <span className={`block ${styles.jitter}`}>
                    <span className="block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-ivory/90 bg-obsidian shadow-[0_0_14px_rgba(255,246,220,0.6)]" />
                  </span>
                </span>
              </div>
            </div>
          )}

          {/* progress rail */}
          {!still && (
            <div className="absolute right-[3vw] top-1/2 hidden -translate-y-1/2 md:block">
              <div className="relative h-[46vh] w-px bg-gold/20">
                <span data-rail-fill className="absolute inset-0 origin-top bg-gradient-to-b from-gold-bright via-[#7dffb1] to-[#ff5866]" />
                {BEATS.map((b, i) => (
                  <div key={b.id} className="absolute right-0 flex -translate-y-1/2 items-center gap-3" style={{ top: `${((b.at[0] + 0.02) / 1) * 100}%` }}>
                    <span data-label={i} className="t-eyebrow translate-x-2 whitespace-nowrap text-[0.6rem] text-ivory/80 opacity-0">
                      {b.title}
                    </span>
                    <span data-node={i} className="block h-2 w-2 translate-x-[3.5px] scale-50 rounded-full border border-gold/60 bg-obsidian" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HUD readout */}
          {!still && (
            <p className="absolute left-[6vw] top-[calc(var(--nav-h)+2rem)] t-eyebrow text-[0.62rem] text-gold/70">
              <span className={`mr-3 inline-block h-1.5 w-1.5 rounded-full bg-gold-bright ${styles.blink}`} />
              <span ref={hudRef}>01 / 05 · The Circle</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
