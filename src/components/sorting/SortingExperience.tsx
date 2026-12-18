"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SECTION_IDS } from "@/config/site";
import { HOUSE_BY_ID, type HouseId } from "@/config/houses";
import {
  SORTING_HOUSE_ORDER,
  SORTING_QUESTIONS,
  explainHouse,
  resolveSorting,
  tallyAnswers,
  type HouseWeights,
} from "@/config/sorting";
import { useExperience } from "@/stores/experience";
import { scrollToTarget } from "@/lib/scroll";
import { sfx } from "@/lib/audio";
import { PAUSE_ROOT, SplitChars, playWhileVisible, usePauseOffscreen } from "@/components/legacy/motion";
import { HouseSigil } from "./HouseSigil";
import { WaxSeal } from "./WaxSeal";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Phase = "intro" | "quiz" | "result";
const TOTAL = SORTING_QUESTIONS.length;
const LETTERS = ["A", "B", "C", "D", "E"];
const GOLD_GLOW = "#d9bf7f";

function weightEntries(w: HouseWeights) {
  return SORTING_HOUSE_ORDER.filter((h) => (w[h] ?? 0) > 0)
    .map((h) => [h, w[h] as number] as const)
    .sort((a, b) => b[1] - a[1]);
}

function leader(tally: Record<HouseId, number>): HouseId | null {
  const top = Math.max(...SORTING_HOUSE_ORDER.map((h) => tally[h]));
  if (top <= 0) return null;
  const tied = SORTING_HOUSE_ORDER.filter((h) => tally[h] === top);
  return tied.length === 1 ? tied[0] : null;
}

export function SortingExperience() {
  const root = useRef<HTMLElement>(null);
  usePauseOffscreen(root);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const advanceTimer = useRef<number | null>(null);

  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const setRecommendedHouse = useExperience((s) => s.setRecommendedHouse);
  const selectHouse = useExperience((s) => s.selectHouse);

  const [phase, setPhase] = useState<Phase>("intro");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>(() => Array(TOTAL).fill(null));
  const [picked, setPicked] = useState<string | null>(null);
  const [override, setOverride] = useState<HouseId | null>(null);
  const [drawn, setDrawn] = useState(false);

  const tally = useMemo(() => tallyAnswers(answers), [answers]);
  const result = useMemo(() => (phase === "result" ? resolveSorting(answers) : null), [phase, answers]);
  const shown: HouseId | null = result ? (override ?? result.house) : null;
  const explained = useMemo(() => (result && shown ? explainHouse(answers, shown) : null), [result, shown, answers]);
  const leading = phase === "quiz" ? leader(tally) : null;
  const glow = shown ? HOUSE_BY_ID[shown].palette.glow : leading ? HOUSE_BY_ID[leading].palette.glow : GOLD_GLOW;

  useEffect(
    () => () => {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    },
    [],
  );

  /** Keep keyboard and screen-reader users with the content after it changes. */
  const focusHeading = useCallback(() => {
    requestAnimationFrame(() => {
      const el = headingRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      const top = el.getBoundingClientRect().top;
      if (top < 80 || top > window.innerHeight * 0.7) scrollToTarget(el, { offset: -140, duration: 0.9 });
    });
  }, []);

  const cancelAdvance = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    setPicked(null);
  };

  const begin = () => {
    cancelAdvance();
    sfx("click");
    setAnswers(Array(TOTAL).fill(null));
    setStep(0);
    setPicked(null);
    setOverride(null);
    setDrawn(false);
    setPhase("quiz");
    focusHeading();
  };

  const finish = (final: (string | null)[]) => {
    const r = resolveSorting(final);
    setPhase("result");
    setOverride(null);
    setDrawn(false);
    setRecommendedHouse(r.house);
    selectHouse(r.house);
    sfx("reveal");
    // with motion, the crest is drawn once the wax seal has broken (WaxSeal calls back)
    if (reducedMotion) window.setTimeout(() => setDrawn(true), 60);
    focusHeading();
  };

  const choose = (optId: string) => {
    if (picked) return;
    sfx("click");
    const next = answers.slice();
    next[step] = optId;
    setAnswers(next);
    setPicked(optId);
    const delay = reducedMotion ? 150 : 650;
    advanceTimer.current = window.setTimeout(() => {
      setPicked(null);
      if (step + 1 >= TOTAL) finish(next);
      else {
        setStep(step + 1);
        focusHeading();
      }
    }, delay);
  };

  const back = () => {
    if (picked || step === 0) return;
    sfx("click");
    setStep(step - 1);
    focusHeading();
  };

  const chooseOverride = (h: HouseId) => {
    sfx("click");
    setOverride(h === result?.house ? null : h);
    selectHouse(h);
  };

  /* ── Motion ───────────────────────────────────────────────────── */
  useGSAP(
    () => {
      if (reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const q = gsap.utils.selector(root);
      // Idle motion of the artefact and its orbiting rings; paused while the section is off screen.
      const idle = gsap.timeline();
      idle.to(q("[data-float]"), { y: -14, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0);
      idle.to(q("[data-spin]"), { rotate: 8, duration: 7, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0);
      q("[data-smoke]").forEach((el, i) => {
        idle.fromTo(
          el,
          { yPercent: 20, scale: 0.7, opacity: 0 },
          { yPercent: -90, scale: 1.5, keyframes: { opacity: [0, 0.55, 0] }, duration: 7 + i * 1.3, ease: "sine.out", repeat: -1 },
          i * 2.2,
        );
      });
      q("[data-ring]").forEach((el, i) => {
        idle.to(el, { rotation: i % 2 ? -360 : 360, svgOrigin: "100 100", duration: 12 + i * 5, ease: "none", repeat: -1 }, 0);
      });
      q("[data-orbit]").forEach((el, i) => {
        idle.to(el, { rotate: i % 2 ? -360 : 360, duration: 26 + i * 14, ease: "none", repeat: -1 }, 0);
      });
      if (root.current) playWhileVisible(root.current, idle);
    },
    { scope: root, dependencies: [reducedMotion] },
  );

  useGSAP(
    () => {
      if (reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const q = gsap.utils.selector(root);
      const masks = q("[data-in-mask]");
      const chars = q("[data-in-chars] [data-char]");
      const ins = q("[data-in]");
      // The opening waits for the visitor to arrive; later phases answer a click, so they play at once.
      // Inside the shared ceremony stage the section is held in place while it arrives, so
      // the stage's own (unmoved) wrapper says when the visitor has reached it.
      const host = root.current?.closest<HTMLElement>("[data-ceremony-sorting]") ?? root.current;
      const tl = gsap.timeline(phase === "intro" ? { scrollTrigger: { trigger: host, start: "top 45%" } } : {});
      if (chars.length) {
        tl.fromTo(
          chars,
          { yPercent: 118, rotateX: -75, opacity: 0, transformOrigin: "50% 100%" },
          { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.2, ease: "expo.out", stagger: 0.03 },
          0,
        );
      }
      const whisper = q("[data-whisper] [data-char]");
      if (whisper.length) tl.fromTo(whisper, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out", stagger: 0.011 }, 0);
      if (masks.length) tl.fromTo(masks, { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.06 }, 0);
      if (ins.length) tl.fromTo(ins, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.06 }, chars.length ? 0.45 : 0.12);
    },
    { scope: root, dependencies: [phase, step, reducedMotion] },
  );

  const q = SORTING_QUESTIONS[step];
  const maxTally = Math.max(1, ...SORTING_HOUSE_ORDER.map((h) => tally[h]));
  const liveText =
    phase === "quiz"
      ? `Question ${step + 1} of ${TOTAL}. ${q.prompt}`
      : phase === "result" && shown
        ? `The chamber suggests ${HOUSE_BY_ID[result!.house].title}.${override ? ` You chose ${HOUSE_BY_ID[shown].title}.` : ""}`
        : "";

  return (
    <section
      id={SECTION_IDS.sorting}
      ref={root}
      aria-labelledby="sorting-title"
      className={`${PAUSE_ROOT} relative isolate overflow-hidden`}
      data-cursor-house={shown ?? undefined}
    >
      {/* Chamber */}
      {/* Its great rune circle is shared with the codex opening above (see CeremonyStage). */}
      {/* House palette washes, cross-faded */}
      {SORTING_HOUSE_ORDER.map((h) => {
        const p = HOUSE_BY_ID[h].palette;
        return (
          <div
            key={h}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 mix-blend-normal transition-opacity duration-[1600ms] ease-out"
            style={{
              opacity: shown === h ? 1 : 0,
              background: `radial-gradient(ellipse 45% 40% at 50% 26%, ${p.glow}38, transparent 70%), linear-gradient(180deg, ${p.bg}b0, ${p.bg}70 45%, ${p.bg}e8)`,
            }}
          />
        );
      })}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-obsidian to-transparent" />

      <div aria-live="polite" className="sr-only">
        {liveText}
      </div>

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1180px] flex-col items-center px-5 pb-20 pt-28 text-center md:px-10 md:pb-24 md:pt-28">
        {/* Header line: always present */}
        <div className="flex w-full items-center justify-center gap-4">
          <span aria-hidden="true" className="h-px w-8 bg-gold/50 md:w-16" />
          <p className="t-eyebrow text-gold">The Sorting Ceremony</p>
          <span aria-hidden="true" className="h-px w-8 bg-gold/50 md:w-16" />
        </div>

        {/* The artefact / the crest */}
        <div
          data-arrive
          className={`relative mt-6 grid place-items-center transition-[width,height] duration-700 ease-out md:mt-8 ${
            phase === "quiz" ? "h-[96px] w-[96px] md:h-[124px] md:w-[124px]" : "h-[150px] w-[150px] md:h-[230px] md:w-[230px]"
          }`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-[-30%] rounded-full transition-[background] duration-1000"
            style={{ background: `radial-gradient(circle, ${glow}40 0%, ${glow}12 40%, transparent 70%)` }}
          />
          {/* Smoke curling up from the artefact */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-40%] bottom-[10%] top-[-90%]">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                data-smoke
                className="absolute bottom-0 h-[70%] w-[55%] rounded-[50%] opacity-0 will-change-transform"
                style={{
                  left: `${18 + i * 14}%`,
                  background: "radial-gradient(closest-side, rgba(205,196,180,0.16), rgba(205,196,180,0.05) 60%, transparent 100%)",
                }}
              />
            ))}
          </div>
          {/* Orbiting rings: flat circles laid back in 3D; only their rotation animates */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-[-34%] [perspective:700px]">
            {[
              { tilt: "rotateX(72deg) rotateY(-14deg)", inset: "0%", dash: "1 7", r: 3.2 },
              { tilt: "rotateX(66deg) rotateY(22deg)", inset: "12%", dash: "0", r: 2.4 },
            ].map((ring, i) => (
              <div key={i} className="absolute [transform-style:preserve-3d]" style={{ inset: ring.inset, transform: ring.tilt }}>
                <div data-orbit className="h-full w-full will-change-transform">
                  <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
                    <circle cx="50" cy="50" r="48" fill="none" stroke={glow} strokeOpacity={i ? 0.22 : 0.4} strokeWidth="0.5" strokeDasharray={ring.dash} />
                    <circle cx="50" cy="2" r={ring.r * 0.5} fill="#fff4d6" />
                    <circle cx="50" cy="2" r={ring.r * 1.6} fill={glow} opacity="0.25" />
                  </svg>
                </div>
              </div>
            ))}
          </div>
          <div
            className="absolute inset-0 transition-[opacity,transform] duration-[1200ms] ease-out"
            style={{ opacity: phase === "result" ? 0 : 1, transform: phase === "result" ? "scale(0.7)" : "scale(1)" }}
          >
            <div data-float className="h-full w-full will-change-transform">
            <div data-spin className="h-full w-full will-change-transform">
              <ArmillaryFallback color={glow} />
            </div>
            </div>
          </div>
          {phase === "result" && result && !drawn && !reducedMotion && <WaxSeal key={`seal-${result.house}`} house={result.house} onBroken={() => setDrawn(true)} />}
          {shown && (
            <HouseSigil
              key={shown}
              house={shown}
              drawn={drawn}
              title={`Crest of ${HOUSE_BY_ID[shown].title}`}
              className="relative h-full w-full"
              style={{ filter: `drop-shadow(0 0 22px ${HOUSE_BY_ID[shown].palette.glow}66)` }}
            />
          )}
        </div>

        {/* ── Intro ─────────────────────────────────────────────── */}
        {phase === "intro" && (
          <div className="mt-8 flex max-w-2xl flex-col items-center">
            <h2
              id="sorting-title"
              ref={headingRef}
              tabIndex={-1}
              data-in-chars
              className="overflow-hidden pb-[0.08em] font-display text-[clamp(2.1rem,5vw,4.2rem)] uppercase leading-[1] tracking-[0.02em] text-ivory outline-none [perspective:700px]"
            >
              <SplitChars text="Let the chamber" />{" "}
              <SplitChars text="read you." charClassName="text-gilded" />
            </h2>
            <p data-in className="t-narrative mt-6 max-w-[52ch] text-parchment/85">
              Eight questions, no wrong answers. Every choice adds a visible weight to a house, and at the end you will see exactly why you were placed
              where you were.
            </p>
            <p data-in className="mt-4 font-narrative text-[0.98rem] italic text-parchment/60">
              Entirely optional. It is a suggestion, never a gate: you can apply to any house you like.
            </p>
            <div data-in className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:gap-8">
              <button type="button" onClick={begin} className="btn-arcane" data-cursor="glow">
                <span className="btn-corner tl" />
                <span className="btn-corner tr" />
                <span className="btn-corner bl" />
                <span className="btn-corner br" />
                Begin the ceremony
              </button>
              <button
                type="button"
                className="btn-quiet ink-link"
                onClick={() => {
                  sfx("click");
                  scrollToTarget(`#${SECTION_IDS.recruitment}`);
                }}
              >
                Skip to the application
              </button>
            </div>
          </div>
        )}

        {/* ── Questions ─────────────────────────────────────────── */}
        {phase === "quiz" && (
          <div className="mt-5 flex w-full max-w-[920px] flex-col items-center md:mt-6">
            <Candles current={step} answered={answers} />
            <p className="t-eyebrow mt-4 !text-[0.6rem] text-parchment/60">
              Question {step + 1} of {TOTAL} <span aria-hidden="true">·</span> {q.theme}
            </p>
            <h2 id="sorting-title" ref={headingRef} tabIndex={-1} className="mt-4 overflow-hidden pb-[0.1em] outline-none">
              <span data-whisper className="t-editorial block max-w-[30ch] text-[clamp(1.7rem,3.1vw,2.7rem)] text-ivory">
                <SplitChars key={step} text={q.prompt} />
              </span>
            </h2>

            <div role="group" aria-label="Answers" className="mt-7 grid w-full grid-cols-1 gap-3 md:mt-8 md:grid-cols-2 md:gap-4">
              {q.options.map((o, i) => {
                const chosen = answers[step] === o.id;
                const flashing = picked === o.id;
                const main = weightEntries(o.weights)[0]?.[0];
                const c = main ? HOUSE_BY_ID[main].palette.glow : GOLD_GLOW;
                return (
                  <button
                    key={o.id}
                    data-in
                    type="button"
                    aria-pressed={chosen}
                    disabled={!!picked && !flashing}
                    onClick={() => choose(o.id)}
                    data-cursor-house={main}
                    className="group relative flex items-start gap-4 border bg-obsidian/70 px-4 py-4 text-left backdrop-blur-[4px] transition-[border-color,background-color,opacity] duration-500 hover:bg-obsidian/75 disabled:opacity-40 md:px-5 md:py-5"
                    style={{
                      borderColor: chosen || flashing ? c : "rgba(184,155,89,0.24)",
                      backgroundColor: flashing ? `${c}1f` : undefined,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 grid h-8 w-8 shrink-0 rotate-45 place-items-center border border-gold/45 transition-colors duration-500 group-hover:border-gold-bright"
                      style={chosen || flashing ? { borderColor: c, background: `${c}26` } : undefined}
                    >
                      <span className="-rotate-45 font-display text-[0.8rem] text-gold-bright">{LETTERS[i]}</span>
                    </span>
                    <span className="flex min-w-0 flex-col gap-2">
                      <span className="font-narrative text-[1.08rem] leading-snug text-ivory md:text-[1.12rem]">{o.label}</span>
                      <span className="t-ui flex flex-wrap gap-x-3 gap-y-1 text-[0.62rem] uppercase tracking-[0.22em]">
                        <span className="sr-only">Adds:</span>
                        {weightEntries(o.weights).map(([h, w]) => (
                          <span key={h} style={{ color: HOUSE_BY_ID[h].palette.glow }} className="opacity-80">
                            {HOUSE_BY_ID[h].name} +{w}
                          </span>
                        ))}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                      style={{ opacity: flashing ? 1 : 0, boxShadow: `inset 0 0 40px ${c}33, 0 0 30px ${c}22` }}
                    />
                  </button>
                );
              })}
            </div>

            <Scales tally={tally} max={maxTally} className="mt-9" />

            <div className="mt-6 flex items-center gap-8">
              <button type="button" onClick={back} disabled={step === 0 || !!picked} className="btn-quiet disabled:opacity-30">
                <span aria-hidden="true">←</span> Previous question
              </button>
              <button
                type="button"
                className="btn-quiet"
                onClick={() => {
                  cancelAdvance();
                  sfx("click");
                  setPhase("intro");
                  focusHeading();
                }}
              >
                Leave the ceremony
              </button>
            </div>
          </div>
        )}

        {/* ── Result ────────────────────────────────────────────── */}
        {phase === "result" && result && shown && explained && (
          <ResultView
            headingRef={headingRef}
            result={result}
            shown={shown}
            overridden={!!override}
            domainId={explained.domainId}
            reasons={explained.reasons}
            onOverride={chooseOverride}
            onRestart={begin}
          />
        )}
      </div>
    </section>
  );
}

/* ── Pieces ──────────────────────────────────────────────────────── */

function Candles({ current, answered }: { current: number; answered: (string | null)[] }) {
  return (
    <ol aria-hidden="true" className="flex items-end gap-3 md:gap-5">
      {answered.map((a, i) => {
        const lit = a !== null || i === current;
        const isCurrent = i === current;
        return (
          <li key={i} className="flex flex-col items-center">
            <svg viewBox="0 0 12 30" className="h-7 w-3 md:h-8 md:w-3.5">
              <path
                d="M6 2 C 8.4 6, 8.6 8.6, 6 11 C 3.4 8.6, 3.6 6, 6 2 Z"
                fill={isCurrent ? "#ffd58a" : "#e8b860"}
                style={{
                  opacity: lit ? 1 : 0,
                  transition: "opacity 0.6s ease",
                  filter: lit ? "drop-shadow(0 0 4px #ffb84d)" : undefined,
                }}
              />
              <rect x="3.5" y="12" width="5" height="17" fill={lit ? "#efe3c6" : "rgba(239,227,198,0.28)"} style={{ transition: "fill 0.6s ease" }} />
              <path d="M6 12 V 10.4" stroke="#2a1d10" strokeWidth="0.8" />
            </svg>
          </li>
        );
      })}
    </ol>
  );
}

function Scales({ tally, max, className = "", winner }: { tally: Record<HouseId, number>; max: number; className?: string; winner?: HouseId }) {
  return (
    <div className={`w-full ${className}`}>
      <p className="t-eyebrow mb-4 !text-[0.56rem] text-parchment/50">The scales so far</p>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
        {SORTING_HOUSE_ORDER.map((h) => {
          const house = HOUSE_BY_ID[h];
          const pct = Math.round((tally[h] / max) * 100);
          return (
            <div key={h} className="text-left" data-cursor-house={h}>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="t-ui text-[0.64rem] uppercase tracking-[0.24em]" style={{ color: house.palette.text, opacity: winner && winner !== h ? 0.6 : 0.9 }}>
                  <span className="mr-1.5 font-display" style={{ color: house.palette.glow }} aria-hidden="true">
                    {house.numeral}
                  </span>
                  {house.name}
                </dt>
                <dd className="font-display text-sm tabular-nums text-ivory">{tally[h]}</dd>
              </div>
              <div aria-hidden="true" className="mt-2 h-px w-full bg-parchment/15">
                <div
                  className="h-[2px] -translate-y-[0.5px] transition-[width] duration-700 ease-out"
                  style={{ width: `${pct}%`, background: house.palette.glow, boxShadow: `0 0 8px ${house.palette.glow}` }}
                />
              </div>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

function ResultView({
  headingRef,
  result,
  shown,
  overridden,
  domainId,
  reasons,
  onOverride,
  onRestart,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  result: ReturnType<typeof resolveSorting>;
  shown: HouseId;
  overridden: boolean;
  domainId: string | null;
  reasons: { trait: string; weight: number; question: string }[];
  onOverride: (h: HouseId) => void;
  onRestart: () => void;
}) {
  const house = HOUSE_BY_ID[shown];
  const suggested = HOUSE_BY_ID[result.house];
  const domain = house.domains.find((d) => d.id === domainId) ?? house.domains[0];
  const max = Math.max(1, ...SORTING_HOUSE_ORDER.map((h) => result.tally[h]));
  const total = SORTING_HOUSE_ORDER.reduce((n, h) => n + result.tally[h], 0);
  const others = SORTING_HOUSE_ORDER.filter((h) => h !== shown);

  return (
    <div className="mt-8 flex w-full flex-col items-center">
      <p data-in className="t-eyebrow !text-[0.62rem]" style={{ color: house.palette.glow }}>
        {overridden ? "Your choice" : "The chamber has spoken"}
      </p>
      <h2 id="sorting-title" ref={headingRef} tabIndex={-1} className="mt-4 outline-none">
        <span
          data-in
          className="block font-display text-[clamp(2.1rem,5.6vw,4.6rem)] uppercase leading-[1.02] tracking-[0.03em]"
          style={{ color: house.palette.text, textShadow: `0 0 36px ${house.palette.glow}50` }}
        >
          {house.title}
        </span>
      </h2>
      <p data-in className="t-editorial mt-4 text-[clamp(1.3rem,2.2vw,1.7rem)] italic" style={{ color: house.palette.text, opacity: 0.85 }}>
        {house.tagline}
      </p>
      {overridden && (
        <p data-in className="mt-3 font-narrative text-[0.98rem] italic text-parchment/65">
          The tally suggested {suggested.title}; you chose this house. Both are welcome.
        </p>
      )}

      <div className="mt-12 grid w-full grid-cols-1 gap-10 text-left md:mt-14 md:grid-cols-2 md:gap-16">
        {/* Domain + why */}
        <div data-in>
          <p className="t-eyebrow !text-[0.58rem] text-parchment/55">Recommended domain</p>
          <h3 className="t-editorial mt-3 text-[2rem] text-ivory md:text-[2.3rem]" style={{ color: house.palette.text }}>
            {domain.label}
          </h3>
          <p className="mt-3 max-w-[46ch] font-narrative text-[1.05rem] leading-[1.7] text-parchment/80">{domain.blurb}</p>

          <div className="mt-8 border-t border-parchment/15 pt-6">
            <p className="t-eyebrow !text-[0.58rem] text-parchment/55">Why this house</p>
            {reasons.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {reasons.slice(0, 4).map((r) => (
                  <li key={r.trait} className="flex items-baseline gap-3 font-narrative text-[1.02rem] leading-snug text-parchment/85">
                    <span className="w-8 shrink-0 font-display text-sm tabular-nums" style={{ color: house.palette.glow }}>
                      +{r.weight}
                    </span>
                    <span>
                      {r.trait.charAt(0).toUpperCase() + r.trait.slice(1)}.
                      <span className="t-ui ml-2 text-[0.6rem] uppercase tracking-[0.2em] text-parchment/40">{r.question}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 font-narrative italic text-parchment/70">None of your answers leaned this way. You chose it yourself, which counts for more.</p>
            )}
          </div>
        </div>

        {/* Honest tally */}
        <div data-in>
          <p className="t-eyebrow !text-[0.58rem] text-parchment/55">The full tally</p>
          <ol className="mt-5 space-y-5">
            {SORTING_HOUSE_ORDER.map((h) => {
              const hh = HOUSE_BY_ID[h];
              const isTop = h === result.house;
              return (
                <li key={h} data-cursor-house={h}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-editorial text-[1.3rem]" style={{ color: hh.palette.text, opacity: isTop ? 1 : 0.65 }}>
                      <span className="mr-2 font-display text-sm" style={{ color: hh.palette.glow }} aria-hidden="true">
                        {hh.numeral}
                      </span>
                      {hh.name}
                      {isTop && <span className="t-ui ml-3 text-[0.58rem] uppercase tracking-[0.22em] text-parchment/50">highest</span>}
                    </span>
                    <span className="font-display tabular-nums text-ivory">
                      {result.tally[h]}
                      <span className="sr-only"> points</span>
                    </span>
                  </div>
                  <div aria-hidden="true" className="mt-2 h-px bg-parchment/15">
                    <div
                      className="h-[2px] -translate-y-[0.5px] transition-[width] duration-1000 ease-out"
                      style={{ width: `${Math.round((result.tally[h] / max) * 100)}%`, background: hh.palette.glow, boxShadow: `0 0 10px ${hh.palette.glow}` }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-6 font-narrative text-[0.95rem] italic leading-relaxed text-parchment/60">
            {total} points across {TOTAL} answers. Every answer added only the weights shown beside it; nothing else was counted.
            {result.tied.length > 1 &&
              ` ${result.tied.map((h) => HOUSE_BY_ID[h].name).join(" and ")} were level, so the house your later answers favoured was chosen.`}
          </p>
        </div>
      </div>

      {/* Overrides */}
      <div data-in className="mt-14 w-full border-t border-parchment/15 pt-8">
        <p className="font-narrative text-[1rem] italic text-parchment/70">Drawn to another house? The ceremony only suggests.</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
          {others.map((h) => {
            const hh = HOUSE_BY_ID[h];
            return (
              <button key={h} type="button" onClick={() => onOverride(h)} className="btn-quiet ink-link" data-cursor-house={h}>
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45" style={{ background: hh.palette.glow, boxShadow: `0 0 8px ${hh.palette.glow}` }} />
                {hh.name}
                {h === result.house && <span className="sr-only"> (suggested by the tally)</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div data-in className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:gap-10">
        <button
          type="button"
          className="btn-arcane"
          data-cursor-house={shown}
          onClick={() => {
            sfx("click");
            scrollToTarget(`#${SECTION_IDS.recruitment}`);
          }}
        >
          <span className="btn-corner tl" />
          <span className="btn-corner tr" />
          <span className="btn-corner bl" />
          <span className="btn-corner br" />
          Apply to the House of {house.name}
        </button>
        <button type="button" className="btn-quiet" onClick={onRestart}>
          Take the ceremony again
        </button>
      </div>
    </div>
  );
}

/** Drawn armillary used only if the artefact image is unavailable. */
/** Original armillary drawn in SVG; its rings turn at different speeds while the section is visible. */
/** The armillary in SVG. uid keeps gradient ids unique when more than one is on the page. */
export function ArmillaryFallback({ color, uid = "arm" }: { color: string; uid?: string }) {
  const ring = (rx: number, ry: number, rot: number, w: number, k: number) => (
    <g key={k} transform={`rotate(${rot} 100 100)`}>
      <g data-ring>
        <ellipse cx="100" cy="100" rx={rx} ry={ry} fill="none" stroke={`url(#${uid}-gold)`} strokeWidth={w} />
        <ellipse cx="100" cy="100" rx={rx} ry={ry} fill="none" stroke="#3a2a12" strokeWidth={w * 0.25} strokeDasharray="2 6" />
        <circle cx={100 + rx} cy="100" r={w * 0.9} fill={color} />
      </g>
    </g>
  );
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#6b5229" />
          <stop offset="0.35" stopColor="#f0dca6" />
          <stop offset="0.6" stopColor="#a8874c" />
          <stop offset="1" stopColor="#4a3818" />
        </linearGradient>
        <radialGradient id={`${uid}-core`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.5" stopColor={color} stopOpacity="0.85" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="40" fill={`url(#${uid}-core)`} opacity="0.55" />
      {ring(90, 32, 0, 5, 0)}
      {ring(90, 30, 62, 4, 1)}
      {ring(90, 30, -58, 4, 2)}
      {ring(70, 70, 0, 1.6, 3)}
      <circle cx="100" cy="100" r="17" fill={`url(#${uid}-core)`} />
      <circle cx="94" cy="94" r="5" fill="#fff" opacity="0.7" />
    </svg>
  );
}
