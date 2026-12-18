"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SECTION_IDS, TRACK } from "@/config/site";
import { isWeakPhone, useExperience } from "@/stores/experience";
import styles from "./fable.module.css";
import { Curtains, FableScenery, WALKERS } from "./FableStage";
import { FableText, PageRail, TitleCard, beatDomains } from "./FableText";
import { FableStatic } from "./FableStatic";
import { BEATS, FABLE_END, FABLE_TITLE, MORAL } from "./story";

gsap.registerPlugin(ScrollTrigger);

/**
 * The Fable of the Four Relics: an original folk tale about the four houses, told as a papercut
 * shadow theatre. A sticky stage is pinned through a long scroll; one GSAP
 * timeline (FABLE_END units = the whole scroll) scrubs every beat. Idle loops
 * (sway, flicker, embers, grain) are CSS on transform/opacity and pause
 * whenever the section is off screen.
 */
export function ThreeRelicsFable() {
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const mobile = useExperience((s) => s.device.mobile);
  const weak = useExperience((s) => isWeakPhone(s.device));
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Pause every CSS loop while the stage is out of view.
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const io = new IntersectionObserver(([e]) => {
      stage.dataset.run = e.isIntersecting ? "1" : "0";
    });
    io.observe(section);
    return () => io.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || reducedMotion) return;

    // The timeline has ~200 tweens over ~900 letter spans and ~120 strokes.
    // Every tween's start state forces a style/layout pass, so building it in
    // one go froze a phone-class CPU for 4-7 s (4x CPU throttling), behind the
    // preloader or, if deferred, mid-scroll. Instead it is built in chapter-sized
    // steps, one per task, starting when the section is within three screens.
    // If the section comes into view first, the remaining steps run at once.
    const q = gsap.utils.selector(stage);
    const $ = (f: string) => q(`[data-f="${f}"]`);
    const draw = (f: string) => q(`[data-f="${f}"] [data-draw]`);
    const ctx = gsap.context(() => {}, stage);
    let tl!: gsap.core.Timeline;
    const steps: (() => void)[] = [];
    const step = (fn: () => void) => steps.push(fn);

    step(() => {
      tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });

      /* ── Prologue: the curtain rises ─────────────────────────────── */
      tl.fromTo($("title"), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -50, duration: 4.5, ease: "power1.in" }, 0.6);
      tl.fromTo($("curtainL"), { xPercent: 0 }, { xPercent: -112, duration: 8.5, ease: "power2.inOut" }, 1.2);
      tl.fromTo($("curtainR"), { xPercent: 0 }, { xPercent: 112, duration: 8.5, ease: "power2.inOut" }, 1.2);
      tl.fromTo($("backlight"), { opacity: 0.45 }, { opacity: 1, duration: 9 }, 1);
      tl.fromTo($("sky"), { yPercent: 5 }, { yPercent: 0, duration: 24 }, 0);
      tl.fromTo($("moon"), { yPercent: 26 }, { yPercent: 0, duration: 26, ease: "power1.out" }, 0);
    });

    step(() => {
      /* ── I · The road ────────────────────────────────────────────── */
      tl.fromTo($("far"), { xPercent: 3 }, { xPercent: 0, duration: 16, ease: "power1.out" }, 5);
      tl.fromTo($("mid"), { xPercent: 7 }, { xPercent: 0, duration: 16, ease: "power1.out" }, 5);
      tl.fromTo($("near"), { xPercent: 14 }, { xPercent: 0, duration: 16, ease: "power1.out" }, 5);
      tl.fromTo(draw("road"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 11, ease: "power1.inOut" }, 4.5);
      tl.fromTo(q('[data-f="road"] [data-roadfill]'), { opacity: 0 }, { opacity: 1, duration: 8 }, 7);
      WALKERS.forEach((w, i) => {
        tl.fromTo($(`walk${i}`), { xPercent: w.from }, { xPercent: 0, duration: 13.5, ease: "power1.out" }, 6.5 + i * 0.5);
      });
    });

    step(() => {
      /* ── II · The gate opens; the relics rise ────────────────────── */
      tl.fromTo($("gateLight"), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 5, ease: "power2.out" }, 23.5);
      tl.fromTo($("archLight"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 3 }, 24);
      tl.fromTo($("leafL"), { scaleX: 1, skewY: 0 }, { scaleX: 0.1, skewY: -10, duration: 4, ease: "power2.inOut" }, 23.5);
      tl.fromTo($("leafR"), { scaleX: 1, skewY: 0 }, { scaleX: 0.1, skewY: 10, duration: 4, ease: "power2.inOut" }, 23.5);
      tl.fromTo($("beams"), { autoAlpha: 0, scaleY: 0.4 }, { autoAlpha: 1, scaleY: 1, duration: 4, ease: "power2.out" }, 25);
      [180, 60, -60, -180].forEach((dx, i) => {
        tl.fromTo($(`relic${i}`), { autoAlpha: 0, xPercent: dx, yPercent: 290, scale: 0.3 }, { autoAlpha: 1, xPercent: 0, yPercent: 0, scale: 1, duration: 4, ease: "power3.out" }, 25.5 + i * 0.6);
        tl.fromTo(draw(`relic${i}`), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 4.5, stagger: 0.25, ease: "power1.inOut" }, 26.3 + i * 0.6);
        tl.fromTo(q(`[data-f="relic${i}"] [data-glow]`), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 2.6, ease: "power2.out" }, 29.8 + i * 0.4);
      });

      // The landscape steps back for the three chapters.
      tl.to([$("walkers"), $("relics")], { autoAlpha: 0, duration: 2.5 }, 33.5);
      tl.to($("mid"), { autoAlpha: 0, yPercent: 3, duration: 3 }, 33.5);
      tl.to($("far"), { opacity: 0.4, duration: 3 }, 33.5);
      tl.to($("road"), { opacity: 0, duration: 2 }, 33.5);
    });

    step(() => {
      /* ── III · The Key: a corridor of doors ──────────────────────── */
      tl.fromTo($("vKey"), { autoAlpha: 0, scale: 1.14 }, { autoAlpha: 1, scale: 1, duration: 3.5, ease: "power2.out" }, 34.5);
      tl.fromTo($("kEnd"), { autoAlpha: 0.25 }, { autoAlpha: 1, duration: 6 }, 37.5);
      for (let i = 0; i < 5; i++) {
        tl.fromTo($(`kl${i}`), { scaleX: 1, skewY: 0 }, { scaleX: 0.08, skewY: -6, duration: 1.6, ease: "power2.inOut" }, 37.4 + i * 1.25);
        tl.fromTo($(`kr${i}`), { scaleX: 1, skewY: 0 }, { scaleX: 0.08, skewY: 6, duration: 1.6, ease: "power2.inOut" }, 37.4 + i * 1.25);
      }
      tl.fromTo($("kWalker"), { scale: 1, yPercent: 0, autoAlpha: 1 }, { scale: 0.2, yPercent: -94, duration: 6.6, ease: "power1.inOut" }, 38.4);
      tl.to($("kWalker"), { autoAlpha: 0, duration: 1.2 }, 44.4);
      for (let i = 4; i >= 0; i--) {
        tl.to([$(`kl${i}`), $(`kr${i}`)], { scaleX: 1, skewY: 0, duration: 0.9, ease: "power3.in" }, 45 + (4 - i) * 0.45);
      }
      tl.to($("kEnd"), { autoAlpha: 0.2, duration: 2 }, 45.5);
      tl.to($("vKey"), { autoAlpha: 0, scale: 0.95, duration: 2.2, ease: "power2.in" }, 47.4);
    });

    step(() => {
      /* ── IV · The Lens: wheels within wheels ─────────────────────── */
      tl.fromTo($("vLens"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 2.5 }, 48.6);
      tl.fromTo($("lensGroup"), { scale: 0.72, rotate: -24 }, { scale: 1, rotate: 0, duration: 4, ease: "power3.out" }, 48.6);
      tl.fromTo($("lensRing"), { rotate: 0 }, { rotate: 90, duration: 13 }, 48.6);
      tl.fromTo($("gearA"), { rotate: 0 }, { rotate: 300, duration: 13 }, 48.6);
      tl.fromTo($("gearB"), { rotate: 8 }, { rotate: 8 - (300 * 120) / 78, duration: 13 }, 48.6);
      tl.fromTo($("gearC"), { rotate: 0 }, { rotate: -(300 * 120) / 62, duration: 13 }, 48.6);
      tl.fromTo($("lWalker"), { rotate: 0 }, { rotate: 7, duration: 5, ease: "sine.inOut" }, 50);
      for (let i = 0; i < 5; i++) {
        tl.fromTo($(`moon${i}`), { autoAlpha: 0, scale: 0.3 }, { autoAlpha: 1, scale: 1, duration: 1.3, ease: "back.out(2)" }, 50.4 + i * 1.6);
      }
      tl.fromTo($("candle"), { scaleY: 1 }, { scaleY: 0.35, duration: 11 }, 49);
      tl.fromTo($("flame"), { yPercent: 0 }, { yPercent: 153, duration: 11 }, 49);
      tl.to($("vLens"), { autoAlpha: 0, duration: 2.2 }, 60);
      tl.fromTo($("moonDisc"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 2 }, 48.6);
      tl.to($("moonDisc"), { autoAlpha: 1, duration: 2.5 }, 61);
    });

    step(() => {
      /* ── V · The Brush: wonders painted across the sky ───────────── */
      tl.fromTo($("vBrush"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 2.5 }, 61.2);
      tl.fromTo($("bWalker"), { xPercent: -300 }, { xPercent: 0, duration: 6, ease: "power1.out" }, 61.5);
      tl.fromTo($("bGlow"), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 3, ease: "power2.out" }, 63.4);
      const strokes = q('[data-f="mural"] [data-draw]');
      const half = strokes.length / 2;
      for (let i = 0; i < half; i++) {
        tl.fromTo([strokes[i], strokes[i + half]], { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.2, ease: "power1.inOut" }, 63 + i * 1.15);
      }
      // ...and no one came to see them: the colours dim on an empty sky.
      tl.to($("mural"), { opacity: 0.35, duration: 2.4 }, 71);
      tl.to($("bGlow"), { autoAlpha: 0.3, duration: 2.4 }, 71);
      tl.to($("vBrush"), { autoAlpha: 0, duration: 2.2 }, 73.6);
    });

    // Every chapter from here plays L units later than it did with three relics.
    const L = 12.5;

    step(() => {
      /* ── VI · The Lantern: the tower they raised ──────────────────── */
      tl.fromTo($("vLantern"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 2.5 }, 61.2 + L);
      tl.fromTo($("lnWalker"), { xPercent: -380 }, { xPercent: 0, duration: 9, ease: "power1.out" }, 61.5 + L);
      tl.fromTo($("followers"), { xPercent: -16 }, { xPercent: 0, duration: 9.5, ease: "power1.out" }, 62.5 + L);
      for (let i = 0; i < 6; i++) {
        tl.fromTo($(`fol${5 - i}`), { yPercent: 80, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.6, ease: "back.out(1.6)" }, 63.4 + L + i * 0.85);
      }
      for (let i = 0; i < 7; i++) {
        tl.fromTo($(`course${i}`), { yPercent: -220, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1, ease: "power3.in" }, 65 + L + i * 0.72);
      }
      tl.fromTo($("lamp"), { yPercent: -60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.2, ease: "power3.in" }, 70.1 + L);
      tl.fromTo($("lampGlow"), { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 2, ease: "power2.out" }, 71.2 + L);
      tl.fromTo($("sweep"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 2 }, 71.6 + L);
      tl.to($("vLantern"), { autoAlpha: 0, duration: 2.2 }, 73.6 + L);
    });

    step(() => {
      /* ── VII · The shared light ───────────────────────────────────── */
      tl.fromTo($("vMerge"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 2.5 }, 74.6 + L);
      tl.to($("far"), { opacity: 0.75, duration: 4 }, 74.6 + L);
      tl.to($("road"), { opacity: 1, duration: 3 }, 75 + L);
      for (let i = 0; i < 4; i++) {
        tl.fromTo($(`mf${i}`), { autoAlpha: 0, yPercent: 18 }, { autoAlpha: 1, yPercent: 0, duration: 2, ease: "power2.out" }, 75.2 + L + i * 0.4);
        tl.fromTo($(`m${i}`), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 2, ease: "power2.out" }, 75 + L + i * 0.5);
        tl.fromTo(draw(`m${i}`), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 3, stagger: 0.2 }, 75.3 + L + i * 0.5);
      }
      const converge: [number, number][] = [
        [193, -27],
        [77, 0],
        [-82, 0],
        [-151, 27],
      ];
      converge.forEach(([x, y], i) => {
        tl.to($(`m${i}`), { xPercent: x, yPercent: y, scale: 0.16, duration: 3.2, ease: "power2.inOut" }, 79.5 + L + i * 0.25);
        tl.to($(`m${i}`), { autoAlpha: 0, duration: 0.9 }, 82.3 + L + i * 0.25);
      });
      tl.fromTo(draw("emblem"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 3.6, stagger: 0.12, ease: "power1.inOut" }, 80.8 + L);
      tl.fromTo(q('[data-f="emblem"] [data-fill]'), { opacity: 0 }, { opacity: 1, duration: 2 }, 84 + L);
      tl.fromTo(q('[data-f="emblem"] [data-stars]'), { opacity: 0 }, { opacity: 1, duration: 1.5 }, 84.6 + L);
      tl.fromTo($("emGlow"), { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 4, ease: "power2.out" }, 83 + L);
    });

    step(() => {
      /* ── VIII · The moral; embers carry on into the next room ─────── */
      // The puppets are lowered beneath the stage; the light remains.
      for (let i = 0; i < 4; i++) tl.to($(`mf${i}`), { yPercent: 70, autoAlpha: 0, duration: 2.6, ease: "power2.in" }, 87.4 + L + i * 0.35);
      tl.fromTo($("emblemWrap"), { scale: 1, yPercent: 0 }, { scale: 1.06, yPercent: -2, duration: 12 }, 88 + L);
      tl.fromTo($("embers"), { opacity: 0.4 }, { opacity: 1, duration: 8 }, 85 + L);
      tl.fromTo($("dusk"), { autoAlpha: 0 }, { autoAlpha: 0.9, duration: 6.5, ease: "power1.in" }, 93.5 + L);
    });

    /* ── Storybook text: frame draws, initial stamps, ink runs ──── */
    const inkBeat = (f: string, start: number, end: number, last: boolean) => {
      const el = $(f);
      // Not every beat has every part (the moral has no drop cap, the first
      // beats no icon); an empty selection is skipped so GSAP doesn't warn.
      const inside = (s: string) => {
        const found = q(`[data-f="${f}"] ${s}`);
        return found.length ? found : null;
      };
      const ft = (t: Element[] | null, from: gsap.TweenVars, to: gsap.TweenVars, at: number) => {
        if (t) tl.fromTo(t, from, to, at);
      };
      tl.fromTo(el, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: "power2.out" }, start);
      ft(inside("[data-capdraw]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.6, stagger: 0.3 }, start + 0.2);
      ft(inside("[data-capletter]"), { autoAlpha: 0, scale: 1.5 }, { autoAlpha: 1, scale: 1, duration: 1.4, ease: "power3.out" }, start + 0.5);
      ft(inside("[data-capdot]"), { opacity: 0 }, { opacity: 1, duration: 1 }, start + 1.8);
      ft(inside("[data-rule]"), { scaleX: 0 }, { scaleX: 1, duration: 2, ease: "power2.out" }, start + 0.3);
      ft(inside("[data-domains]"), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1.6, ease: "power2.out" }, start + (end - start) * 0.45);
      ft(inside("[data-icon] [data-draw]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.4, stagger: 0.15 }, start + 0.3);
      const chars = inside("[data-ch]");
      // Weak phones fade the letters in without the gold flash: scrubbing color
      // restyles and repaints every shadowed letter on each scroll frame.
      ft(
        chars,
        weak ? { opacity: 0 } : { opacity: 0, color: "#f2c77a" },
        weak
          ? { opacity: 1, duration: 0.9, stagger: { amount: (end - start) * 0.36 } }
          : { opacity: 1, color: "#dccaa4", duration: 0.9, stagger: { amount: (end - start) * 0.36 } },
        start + 0.9,
      );
      if (!last) tl.to(el, { autoAlpha: 0, y: -16, duration: 1.3, ease: "power2.in" }, end - 1.3);
    };
    BEATS.forEach((b, i) => step(() => inkBeat(`beat${i}`, b.at[0], b.at[1], false)));

    step(() => {
      inkBeat("beatMoral", MORAL.at[0], MORAL.at[1], true);
      tl.fromTo(q('[data-f="beatMoral"] [data-coda]'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 2 }, MORAL.at[0] + 4.5);
      tl.to($("beatMoral"), { autoAlpha: 0, y: -12, duration: 2.5, ease: "power1.in" }, FABLE_END - 2.7);

      tl.fromTo($("railFill"), { scaleY: 0 }, { scaleY: 1, duration: FABLE_END }, 0);
      tl.set({}, {}, FABLE_END);

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        animation: tl,
        scrub: 0.5,
      });
    });

    let next = 0;
    let timer = 0;
    const runStep = () => ctx.add(steps[next++]);
    const pump = () => {
      if (next >= steps.length) return;
      runStep();
      timer = window.setTimeout(pump, 30);
    };
    const finish = () => {
      window.clearTimeout(timer);
      while (next < steps.length) runStep();
    };
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        if (next === 0) pump();
      },
      { rootMargin: "300% 0px" },
    );
    const inView = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      inView.disconnect();
      finish();
    });
    near.observe(section);
    inView.observe(section);
    return () => {
      window.clearTimeout(timer);
      near.disconnect();
      inView.disconnect();
      ctx.revert();
    };
  }, [reducedMotion, mobile, weak]);

  if (reducedMotion) {
    return (
      <section ref={sectionRef} id={SECTION_IDS.fable} aria-labelledby="fable-title" className="relative bg-obsidian">
        <div ref={stageRef} />
        <FableStatic />
      </section>
    );
  }

  return (
    <section ref={sectionRef} id={SECTION_IDS.fable} aria-labelledby="fable-title" className="relative bg-obsidian" style={{ height: mobile ? TRACK.fable.phone : TRACK.fable.desktop }}>
      <h2 id="fable-title" className="sr-only">
        {FABLE_TITLE}
      </h2>
      {/* The full tale for assistive technology; the stage itself is decorative. */}
      <ol className="sr-only">
        {BEATS.map((b) => (
          <li key={b.numeral}>{`Chapter ${b.numeral}, ${b.house ? `${b.house.name}, ` : ""}${b.title}. ${b.text}${b.house ? ` Domains: ${beatDomains(b).join(", ")}.` : ""}`}</li>
        ))}
        <li>{`${MORAL.text} ${MORAL.coda}. ${MORAL.invite}`}</li>
      </ol>

      <div ref={stageRef} className={styles.stage} data-run="0" aria-hidden>
        <FableScenery mobile={mobile} />
        <FableText />
        <Curtains />
        <TitleCard />
        <PageRail />
      </div>

      {/* Seams: dissolve from the vault above and into the houses below. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[40vh] -translate-y-1/2"
        style={{ background: "linear-gradient(to bottom, rgba(8,11,9,0) 0%, rgba(8,11,9,0.9) 45%, rgba(8,11,9,0.9) 55%, rgba(8,11,9,0) 100%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[30vh] translate-y-1/2"
        style={{ background: "linear-gradient(to bottom, rgba(8,11,9,0) 0%, rgba(8,11,9,0.85) 50%, rgba(8,11,9,0) 100%)" }}
      />
    </section>
  );
}
