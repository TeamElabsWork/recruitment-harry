"use client";

import { useEffect, useRef, useState } from "react";
import { useExperience } from "@/stores/experience";
import { useLoading, totalProgress } from "@/stores/loading";
import { ElabsLogo, LOGO_ORANGE, LOGO_PATHS, LOGO_VIEWBOX } from "./ElabsLogo";

const RING_R = 148;
/** Round SVG coordinates so server and client markup match exactly. */
const round2 = (n: number) => Math.round(n * 100) / 100;
/** The ring's inset inside the square stage, in %: the outer viewBox is 320 wide, centred on the ring. */
const RING_INSET = round2(((160 - RING_R) / 320) * 100);

/**
 * Opening sequence. A spark of gold engraves the crest outline in step with
 * real loading progress (fonts, the WebGL engine, procedural textures and
 * shader compilation). When everything is ready the crest bursts into
 * particles and the chamber is revealed.
 */
export function Preloader() {
  const entered = useExperience((s) => s.entered);
  const setEntered = useExperience((s) => s.setEntered);
  const setLiteMode = useExperience((s) => s.setLiteMode);
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const tasks = useLoading((s) => s.tasks);
  const target = totalProgress(tasks);
  const hasTasks = Object.keys(tasks).length > 0;

  const [phase, setPhase] = useState<"loading" | "complete" | "dissolving" | "gone">("loading");
  const shownRef = useRef(0);
  const targetRef = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pctRef = useRef<HTMLParagraphElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    targetRef.current = hasTasks ? target : 0;
  }, [target, hasTasks]);

  // Smoothly chase the real progress, never ahead of it. Writes straight to the
  // DOM (no React render per frame); the ambient motion is pure CSS so it keeps
  // moving on the compositor even while the 3D scenes compile on the main thread.
  useEffect(() => {
    if (phase !== "loading") return;
    let last = -1;
    let raf = 0;
    // Watchdog: if the real progress stalls near the end (a scene that never gets
    // to render its last frames), finish anyway rather than hold the site hostage.
    let stallFrom = performance.now();
    let stallAt = -1;
    const tick = () => {
      const now = performance.now();
      if (targetRef.current !== stallAt) {
        stallAt = targetRef.current;
        stallFrom = now;
      } else if (hasTasks && stallAt >= 0.9 && stallAt < 1 && now - stallFrom > 5000) {
        targetRef.current = 1;
      }
      const goal = targetRef.current;
      const next = shownRef.current + (goal - shownRef.current) * (reducedMotion ? 1 : 0.14);
      const shown = (shownRef.current = goal - next < 0.002 ? goal : next);
      if (Math.abs(shown - last) > 0.0005) {
        last = shown;
        const pct = Math.round(shown * 100);
        if (pctRef.current) pctRef.current.textContent = String(pct).padStart(3, "0");
        barRef.current?.setAttribute("aria-valuenow", String(pct));
      }
      if (shown >= 0.999 && hasTasks) {
        setPhase("complete");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, hasTasks, reducedMotion]);

  // Hold briefly on the finished crest, then dissolve.
  useEffect(() => {
    if (phase !== "complete") return;
    const id = window.setTimeout(() => setPhase("dissolving"), reducedMotion ? 50 : 320);
    return () => window.clearTimeout(id);
  }, [phase, reducedMotion]);

  // Dissolve: sample the crest strokes and scatter them as embers.
  useEffect(() => {
    if (phase !== "dissolving") return;
    setEntered(true);
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (reducedMotion || !canvas || !root) {
      const id = window.setTimeout(() => setPhase("gone"), 400);
      return () => window.clearTimeout(id);
    }
    const dpr = 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    const paths = Array.from(root.querySelectorAll<SVGPathElement>("[data-dissolve]"));
    const parts: { x: number; y: number; vx: number; vy: number; life: number; size: number }[] = [];
    for (const p of paths) {
      const ctm = p.getScreenCTM();
      const len = p.getTotalLength();
      const n = Math.min(160, Math.floor(len / 3));
      for (let i = 0; i < n; i++) {
        const pt = p.getPointAtLength((i / n) * len);
        const sx = ctm ? pt.x * ctm.a + pt.y * ctm.c + ctm.e : pt.x;
        const sy = ctm ? pt.x * ctm.b + pt.y * ctm.d + ctm.f : pt.y;
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const dx = sx - cx;
        const dy = sy - cy;
        const d = Math.hypot(dx, dy) || 1;
        const speed = 0.6 + Math.random() * 2.4;
        parts.push({ x: sx, y: sy, vx: (dx / d) * speed + (Math.random() - 0.5), vy: (dy / d) * speed - Math.random() * 1.2, life: 1, size: 0.6 + Math.random() * 1.8 });
      }
    }
    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const el = (now - start) / 1000;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.globalCompositeOperation = "lighter";
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy -= 0.015;
        p.vx *= 0.985;
        p.life -= 0.009 + p.size * 0.002;
        if (p.life <= 0) continue;
        ctx.fillStyle = `rgba(250, 172, 78, ${p.life * 0.9})`;
        const r = Math.max(0.4, p.size * p.life + 0.3);
        ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
      if (el < 1.3) raf = requestAnimationFrame(frame);
      else setPhase("gone");
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, reducedMotion, setEntered]);

  const skip = () => {
    setEntered(true);
    setPhase("gone");
  };

  const goLite = () => {
    sessionStorage.setItem("elabs-lite", "1");
    const { drop } = useLoading.getState();
    drop("engine");
    drop("textures");
    drop("shaders");
    setLiteMode(true);
    skip();
  };

  if (phase === "gone" || (entered && phase === "loading")) return null;

  const dissolving = phase === "dissolving";
  const complete = phase !== "loading";
  // How much of the logo is filled with light: follows real progress through a CSS
  // transform transition, which the compositor runs even while scenes compile.
  const fill = complete ? 1 : hasTasks ? target : 0;
  const off = `${((1 - fill) * 100).toFixed(2)}%`;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-obsidian transition-opacity duration-[900ms]"
      style={{
        opacity: dissolving ? 0 : 1,
        transitionDelay: dissolving ? "150ms" : "0ms",
        pointerEvents: dissolving ? "none" : undefined,
      }}
      aria-hidden={dissolving || undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Loading the E Labs chamber"
    >
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" aria-hidden />

      <div className="relative" style={{ width: "min(62vw, 340px)", aspectRatio: "1 / 1" }}>
        {/* Ambient motion on the compositor: keeps turning even when the main thread is busy. */}
        <div aria-hidden className="preload-halo pointer-events-none absolute inset-[-30%] rounded-full" />
        <svg aria-hidden viewBox="-200 -200 400 400" className="preload-spin-a pointer-events-none absolute inset-[-22%] h-[144%] w-[144%] text-gold/30">
          <circle r="190" fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 7" />
          <circle r="178" fill="none" stroke="currentColor" strokeWidth="0.4" />
          {Array.from({ length: 12 }, (_, i) => (
            <text key={i} x="0" y="-182" fontSize="9" fill="currentColor" textAnchor="middle" transform={`rotate(${i * 30})`} fontFamily="serif">
              {["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚹ", "ᚺ", "ᚾ", "ᛁ", "ᛃ"][i]}
            </text>
          ))}
        </svg>
        <svg aria-hidden viewBox="-200 -200 400 400" className="preload-spin-b pointer-events-none absolute inset-[-10%] h-[120%] w-[120%] text-emerald-glow/30">
          <circle r="186" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="30 12 4 12" />
          <polygon points="0,-186 161,93 -161,93" fill="none" stroke="currentColor" strokeWidth="0.4" />
          <polygon points="0,186 161,-93 -161,-93" fill="none" stroke="currentColor" strokeWidth="0.4" />
        </svg>
        {/* Ring and ticks: static engraving, drawn once. */}
        <svg viewBox="-60 -40 320 320" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <g transform="translate(100 120)" style={{ opacity: dissolving ? 0 : 1, transition: "opacity 0.5s" }}>
            <circle r={RING_R} fill="none" stroke="rgba(184,155,89,0.22)" strokeWidth="1.2" />
            {Array.from({ length: 24 }, (_, i) => {
              const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
              const long = i % 6 === 0;
              return (
                <line
                  key={i}
                  className="preload-tick"
                  x1={round2(Math.cos(a) * (RING_R + 6))}
                  y1={round2(Math.sin(a) * (RING_R + 6))}
                  x2={round2(Math.cos(a) * (RING_R + (long ? 16 : 10)))}
                  y2={round2(Math.sin(a) * (RING_R + (long ? 16 : 10)))}
                  strokeWidth={long ? 1.4 : 0.8}
                />
              );
            })}
          </g>
          {/* the logo, engraved in outline */}
          <svg x="-8" y="24" width="216" height="191.4" viewBox={LOGO_VIEWBOX.mark} overflow="visible">
            <g fill="none" stroke={LOGO_ORANGE} strokeOpacity="0.6" strokeWidth="5" style={{ opacity: dissolving ? 0 : 1, transition: "opacity 0.25s" }}>
              <path d={LOGO_PATHS.bulb} />
              <path d={LOGO_PATHS.base} />
              <path d={LOGO_PATHS.rays.join(" ")} />
            </g>
          </svg>
        </svg>

        {/* A comet of light circling the ring: a CSS rotation, so it never stutters. */}
        <div aria-hidden className="preload-orbit pointer-events-none absolute inset-0" style={{ opacity: complete ? 0 : 1, transition: "opacity 0.4s" }}>
          <div className="preload-comet absolute rounded-full" style={{ inset: `${RING_INSET}%` }} />
          <div
            className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fffaf0] shadow-[0_0_12px_5px_rgba(241,207,134,0.75),0_0_34px_12px_rgba(241,207,134,0.25)]"
            style={{ top: `${RING_INSET}%` }}
          />
        </div>

        {/* The logo fills with light from the base up as the chamber loads. */}
        <div className="pointer-events-none absolute" style={{ left: "16.25%", top: "20%", width: "67.5%", height: "59.81%", opacity: dissolving ? 0 : 1, transition: "opacity 0.25s" }} aria-hidden>
          <div className="preload-fill absolute inset-0 overflow-hidden" style={{ transform: `translateY(${off})` }}>
            <div className="preload-fill absolute inset-0" style={{ transform: `translateY(-${off})` }}>
              <svg viewBox={LOGO_VIEWBOX.mark} className="h-full w-full overflow-visible">
                <g fill={LOGO_ORANGE}>
                  <path data-dissolve d={LOGO_PATHS.bulb} />
                  <path data-dissolve d={LOGO_PATHS.base} />
                  <path data-dissolve d={LOGO_PATHS.rays.join(" ")} />
                </g>
              </svg>
            </div>
            {!complete && <div className="absolute inset-x-[8%] top-0 h-[2px] bg-gradient-to-r from-transparent via-[#ffe9b0] to-transparent shadow-[0_0_10px_2px_rgba(255,214,140,0.55)]" />}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-3 text-center" style={{ opacity: dissolving ? 0 : 1, transition: "opacity 0.4s" }}>
        <ElabsLogo variant="word" className="h-7 w-auto sm:h-8" title="E Labs" />
        <p className="font-editorial text-lg italic text-parchment/80" aria-live="polite">
          {complete ? "The Chamber awaits." : "Preparing the Chamber…"}
        </p>
        <p ref={pctRef} className="t-eyebrow tabular-nums text-gold/70" aria-hidden>
          000
        </p>
        <span ref={barRef} className="sr-only" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} aria-label="Loading progress" />
      </div>

      <div className="fixed bottom-6 left-0 right-0 flex items-center justify-center gap-8 text-parchment/60">
        <button type="button" onClick={skip} className="t-eyebrow ink-link py-2 hover:text-ivory">
          Skip intro
        </button>
        <button type="button" onClick={goLite} className="t-eyebrow ink-link py-2 hover:text-ivory">
          Lightweight experience
        </button>
      </div>
    </div>
  );
}
