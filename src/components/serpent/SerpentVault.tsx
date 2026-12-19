"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SECTION_IDS, TRACK } from "@/config/site";
import { useExperience } from "@/stores/experience";
import { getLenis } from "@/lib/scroll";
import { useLoading } from "@/stores/loading";

gsap.registerPlugin(ScrollTrigger);

const SCENE_URL = "/scenes/serpent-chamber.html";


const CHAPTERS = [
  { n: "I", title: "The Vault", line: "Beneath the chamber, something old keeps watch.", at: [0.03, 0.21] },
  { n: "II", title: "The Coil", line: "Every system is a loop. Learn where it begins.", at: [0.25, 0.43] },
  { n: "III", title: "The Gaze", line: "Look closer. Curiosity is the first discipline.", at: [0.5, 0.68] },
  { n: "IV", title: "The Ascent", line: "Rise, and see the whole design.", at: [0.76, 0.94] },
] as const;

/**
 * After the map: the serpent-and-skull vault
 * (public/scenes/serpent-chamber.html) in a frame, pinned through a long scroll.
 * Scrolling drives the scene's camera and sculpture (via window.__vaultProgress)
 * and the motion graphics layered over it.
 */
export function SerpentVault() {
  const webgl = useExperience((s) => s.device.webgl);
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const hudRef = useRef<HTMLParagraphElement>(null);
  const progressRef = useRef(-1);
  const liteMode = useExperience((s) => s.liteMode);
  // Phones show the still: the live vault is a second three.js runtime (from a CDN)
  // with its own WebGL context, and building it froze a mid-range phone for ~8 s.
  // `?quality=high` still forces the live scene for testing.
  const phone = useExperience((s) => s.device.mobile && s.device.tier !== "high");
  const mobile = useExperience((s) => s.device.mobile);
  const [loaded, setLoaded] = useState(false);
  // Built up front, behind the preloader, so arriving here never stalls the page.
  const mounted = webgl === true && !liteMode && !phone;
  // The scene scales its resolution, shadows and textures to the starting tier.
  // Read once: a later automatic downgrade must not reload the iframe.
  const sceneSrc = useMemo(
    () => (mounted ? `${SCENE_URL}?q=${useExperience.getState().device.tier}` : SCENE_URL),
    [mounted],
  );
  const visibleRef = useRef(false);
  const readyRef = useRef(false);

  // We talk to the scene only through messages (progress, pause, wheel, camera).
  const send = (msg: { progress?: number; paused?: boolean }) => {
    frameRef.current?.contentWindow?.postMessage({ type: "vault-set", ...msg }, "*");
  };

  const applyPause = () => {
    // Keep rendering until the scene has warmed up; afterwards only while on screen.
    send({ paused: readyRef.current && !visibleRef.current });
  };

  function pushProgress() {
    send({ progress: reducedMotion ? -1 : progressRef.current });
  }

  // Messages from the scene: build progress, readiness, wheel, camera readout.
  useEffect(() => {
    if (!mounted) return;
    const { register, report } = useLoading.getState();
    register("vault", 3);
    const done = () => {
      report("vault", 1);
      readyRef.current = true;
      applyPause();
    };
    const onMsg = (e: MessageEvent) => {
      if (!frameRef.current || e.source !== frameRef.current.contentWindow || !e.data) return;
      const d = e.data as { type?: string; p?: number; dy?: number; az?: number; el?: number; r?: number };
      if (d.type === "vault-progress") report("vault", Math.min(0.95, Number(d.p) || 0));
      else if (d.type === "vault-ready") done();
      else if (d.type === "vault-wheel" && typeof d.dy === "number") {
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(lenis.targetScroll + d.dy, { lerp: 0.1 });
        else window.scrollBy({ top: d.dy });
      } else if (d.type === "vault-cam" && hudRef.current && typeof d.az === "number" && typeof d.el === "number" && typeof d.r === "number") {
        const text = `AZ ${String(Math.round(d.az) % 360).padStart(3, "0")}°  ·  EL ${String(Math.round(d.el)).padStart(2, "0")}°  ·  R ${d.r.toFixed(2)}`;
        // The scene reports every frame; only touch the DOM when the readout changes.
        if (hudRef.current.textContent !== text) hudRef.current.textContent = text;
      }
    };
    window.addEventListener("message", onMsg);
    // Never hold the site hostage: if the scene can't load (offline CDN), carry on.
    const fallback = window.setTimeout(done, 20000);
    return () => {
      window.removeEventListener("message", onMsg);
      window.clearTimeout(fallback);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  // Render only while the section is on screen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      visibleRef.current = e.isIntersecting;
      applyPause();
    });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onFrameLoad() {
    setLoaded(true);
    pushProgress();
    applyPause();
  }

  // Scroll choreography for the overlay graphics; also feeds the 3D scene.
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || reducedMotion) return;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(stage);
      const tl = gsap.timeline({ defaults: { ease: "none" }, paused: true });
      const D = 100; // timeline length = 100 units, one per percent of the scroll

      // Rune rings: drawn in, counter-rotating, breathing in scale.
      tl.fromTo(q("[data-ring-draw]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 16, ease: "power2.out" }, 2);
      tl.fromTo(q("[data-ring-a]"), { rotate: -20 }, { rotate: 340, duration: D }, 0);
      tl.fromTo(q("[data-ring-b]"), { rotate: 30 }, { rotate: -250, duration: D }, 0);
      tl.fromTo(q("[data-rings]"), { scale: 1.35, opacity: 0 }, { scale: 1, opacity: 1, duration: 14, ease: "power2.out" }, 2);
      tl.to(q("[data-rings]"), { scale: 0.62, duration: 16, ease: "power2.inOut" }, 48);
      tl.to(q("[data-rings]"), { scale: 1.6, opacity: 0, duration: 18, ease: "power2.in" }, 76);

      // Giant outlined words drifting in opposite directions.
      tl.fromTo(q("[data-word-a]"), { xPercent: 18 }, { xPercent: -62, duration: D }, 0);
      tl.fromTo(q("[data-word-b]"), { xPercent: -58 }, { xPercent: 14, duration: D }, 0);
      tl.fromTo(q("[data-words]"), { opacity: 0 }, { opacity: 1, duration: 8 }, 4);
      tl.to(q("[data-words]"), { opacity: 0, duration: 6 }, 88);

      // Focus brackets close in for the face-to-face moment.
      tl.fromTo(q("[data-brackets]"), { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, duration: 8, ease: "power3.out" }, 50);
      tl.to(q("[data-brackets]"), { scale: 0.86, duration: 8, ease: "power1.inOut" }, 58);
      tl.to(q("[data-brackets]"), { opacity: 0, scale: 1.3, duration: 6, ease: "power2.in" }, 66);

      // Chapters: masked rise in, drift, fade out.
      CHAPTERS.forEach((c, i) => {
        const el = q(`[data-chapter="${i}"]`);
        const start = c.at[0] * D;
        const end = c.at[1] * D;
        tl.fromTo(el, { opacity: 0, y: 40, clipPath: "inset(100% 0% 0% 0%)" }, { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 4, ease: "power3.out" }, start);
        tl.to(el, { y: -24, duration: end - start - 7 }, start + 4);
        tl.to(el, { opacity: 0, y: -60, duration: 3, ease: "power2.in" }, end - 3);
      });

      // Progress rail and the opening scroll cue.
      tl.fromTo(q("[data-rail-fill]"), { scaleY: 0 }, { scaleY: 1, duration: D }, 0);
      tl.to(q("[data-cue]"), { opacity: 0, y: 20, duration: 4 }, 3);
      // Phones: the still drifts slowly closer (one image layer, transform only).
      tl.fromTo(q("[data-poster]"), { scale: 1 }, { scale: 1.14, duration: D }, 0);
      tl.set({}, {}, D);
      // Play the timeline to the end and back once, silently, while it is built
      // (behind the preloader): every tween records its start values now. Left
      // lazy, each one read computed styles the first time the scroll reached it,
      // which forced a full-page restyle in the middle of the first pass.
      tl.progress(1, true).progress(0, true);

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          progressRef.current = self.progress;
          tl.progress(self.progress);
          pushProgress();
        },
        onRefresh: (self) => {
          progressRef.current = self.progress;
          tl.progress(self.progress);
          pushProgress();
        },
      });
    }, stage);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, mobile]);

  const ring = (r: number, ticks: number, dash?: string) => (
    <g>
      <circle cx="0" cy="0" r={r} fill="none" stroke="currentColor" strokeWidth="0.6" pathLength={1} strokeDasharray={dash ?? "1"} data-ring-draw />
      {Array.from({ length: ticks }, (_, i) => {
        const a = (i / ticks) * Math.PI * 2;
        const long = i % 6 === 0;
        const r0 = r - (long ? 9 : 4);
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

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.vault}
      aria-labelledby="vault-title"
      className="relative bg-[#030507]"
      style={{ height: reducedMotion ? "100svh" : mobile ? TRACK.vault.phone : TRACK.vault.desktop }}
    >
      <h2 id="vault-title" className="sr-only">
        The Serpent&apos;s Vault
      </h2>

      <div ref={stageRef} className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
        {!mounted && mobile ? (
          // Phones: the whole sculpture (skull and coil) at screen width, its edges fading
          // into the dark, instead of a cover crop that fills the screen with the skull.
          <>
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_42%,rgba(28,74,56,0.38),transparent_75%)]" />
            <div
              data-poster
              className="absolute left-1/2 top-[42%] aspect-[16/9] w-[172vw] -translate-x-1/2 -translate-y-1/2 [mask-image:linear-gradient(to_bottom,transparent,#000_16%,#000_78%,transparent)]"
            >
              <Image src="/images/scenes/vault-poster.webp" alt="" fill sizes="172vw" className="object-cover" />
            </div>
          </>
        ) : !mounted ? (
          // Lightweight mode or no WebGL: a still of the scene instead of the live 3D.
          <Image src="/images/scenes/vault-poster.webp" alt="" fill sizes="100vw" className="object-cover" />
        ) : (
          (
            <iframe
              ref={frameRef}
              src={sceneSrc}
              title="The Serpent's Vault: a 3D sculpture of a serpent coiled around a skull. Scrolling circles the camera around it."
              onLoad={onFrameLoad}
              className={`absolute inset-0 h-full w-full border-0 transition-opacity duration-1000 ${loaded ? "opacity-100" : "opacity-0"}`}
            />
          )
        )}

        {!reducedMotion && (
          <div aria-hidden className="pointer-events-none absolute inset-0 select-none">
            {/* Giant outlined words */}
            <div data-words className="absolute inset-0 opacity-0 mix-blend-screen">
              <p
                data-word-a
                className="absolute left-0 top-[9%] will-change-transform whitespace-nowrap font-[family-name:var(--font-display)] text-[clamp(5rem,17vw,17rem)] leading-none text-transparent"
                style={{ WebkitTextStroke: "1px rgba(184,155,89,0.28)" }}
              >
                SERPENT · SERPENT
              </p>
              <p
                data-word-b
                className="absolute bottom-[8%] left-0 will-change-transform whitespace-nowrap font-[family-name:var(--font-display)] text-[clamp(5rem,17vw,17rem)] leading-none text-transparent"
                style={{ WebkitTextStroke: "1px rgba(127,214,170,0.22)" }}
              >
                THE VAULT · THE VAULT
              </p>
            </div>

            {/* Rune rings around the sculpture. Each ring is its own SVG on its own layer and
                turns as a whole, so the compositor rotates it without redrawing ~120 ticks
                every frame (rotating a group inside one SVG repainted all of it). */}
            <div data-rings className={`absolute left-1/2 ${mobile ? "top-[42%]" : "top-1/2"} -translate-x-1/2 -translate-y-1/2 opacity-0 will-change-transform`}>
              <div className="relative h-[min(92vh,92vw)] w-[min(92vh,92vw)]">
                <div data-ring-a className="absolute inset-0 will-change-transform">
                  <svg viewBox="-200 -200 400 400" className="h-full w-full text-gold/45">
                    {ring(188, 72)}
                  </svg>
                </div>
                <div data-ring-b className="absolute inset-0 will-change-transform">
                  <svg viewBox="-200 -200 400 400" className="h-full w-full text-emerald-glow/50">
                    {ring(164, 48, "0.012 0.008")}
                  </svg>
                </div>
              </div>
            </div>

            {/* Focus brackets */}
            <div data-brackets className={`absolute left-1/2 ${mobile ? "top-[42%]" : "top-1/2"} h-[min(46vh,78vw)] w-[min(46vh,78vw)] -translate-x-1/2 -translate-y-1/2 opacity-0 will-change-transform`}>
              {[
                "left-0 top-0 border-l border-t",
                "right-0 top-0 border-r border-t",
                "bottom-0 left-0 border-b border-l",
                "bottom-0 right-0 border-b border-r",
              ].map((c) => (
                <span key={c} className={`absolute h-10 w-10 border-gold/70 ${c}`} />
              ))}
              <span className="absolute left-1/2 top-1/2 h-px w-6 -translate-x-1/2 bg-gold/50" />
              <span className="absolute left-1/2 top-1/2 h-6 w-px -translate-y-1/2 bg-gold/50" />
            </div>

            {/* Chapters */}
            {CHAPTERS.map((c, i) => (
              <div key={c.n} data-chapter={i} className="absolute bottom-[14%] left-[6%] max-w-[min(30rem,80vw)] opacity-0">
                {/* Soft dark pool behind the text so it reads over the bright skull. */}
                <span className="absolute -inset-x-16 -inset-y-12 -z-10 bg-[radial-gradient(ellipse_at_35%_55%,rgba(3,5,7,0.72),transparent_70%)]" />
                <p className="t-eyebrow text-gold">Chapter {c.n}</p>
                <p className="t-monument text-gilded mt-3 text-[clamp(2.2rem,4.6vw,4.4rem)] leading-none">{c.title}</p>
                <p className="t-editorial mt-4 text-[clamp(1.1rem,1.6vw,1.45rem)] italic text-parchment/80 [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">{c.line}</p>
              </div>
            ))}

            {/* Progress rail */}
            <div className="absolute right-[3.5%] top-1/2 hidden h-[44vh] -translate-y-1/2 sm:block">
              <div className="relative h-full w-px bg-parchment/15">
                <div data-rail-fill className="absolute inset-0 origin-top bg-gold/80 will-change-transform" />
                {CHAPTERS.map((c) => (
                  <span
                    key={c.n}
                    className="absolute -left-7 -translate-y-1/2 font-[family-name:var(--font-display)] text-[0.62rem] text-parchment/50"
                    style={{ top: `${c.at[0] * 100}%` }}
                  >
                    {c.n}
                  </span>
                ))}
              </div>
            </div>

            {/* Camera readout */}
            <p ref={hudRef} className="absolute bottom-[5%] right-[3.5%] font-[family-name:var(--font-ui)] text-[0.62rem] tracking-[0.3em] text-parchment/45 tabular-nums" />

            {/* Scroll cue */}
            <p data-cue className="t-eyebrow absolute bottom-[6%] left-1/2 -translate-x-1/2 text-parchment/70">
              Scroll to circle the vault
            </p>
          </div>
        )}
      </div>

      {/* Soft dissolves across the seams with the map above and the projects below.
          They hang off the section edges, so they scroll away once the stage pins. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[46vh] -translate-y-1/2"
        style={{ background: "linear-gradient(to bottom, rgba(4,6,7,0) 0%, rgba(4,6,7,0.82) 38%, rgba(3,5,7,0.9) 50%, rgba(3,5,7,0.6) 66%, rgba(3,5,7,0) 100%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[52vh] translate-y-1/2"
        style={{ background: "linear-gradient(to bottom, rgba(3,5,7,0) 0%, rgba(3,5,7,0.55) 30%, rgba(3,5,7,0.92) 50%, rgba(6,5,4,0.7) 68%, rgba(6,5,4,0) 100%)" }}
      />
    </section>
  );
}
