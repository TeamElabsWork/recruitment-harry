"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { SECTION_IDS } from "@/config/site";
import { isWeakPhone, useExperience } from "@/stores/experience";
import { scrollToTarget } from "@/lib/scroll";
import { elderHand, visitorHand } from "./fonts";
import { EXCHANGE, INVITATION, replyTo, type DiaryLine } from "./script";
import { RuneCircle } from "./RuneCircle";
import type { DiaryEngine } from "./engine";
import styles from "./whisper.module.css";

const MAX = 60;

/** A quill, seen only as the shadow it throws: tip at (0, 20), plume to the right. */
function QuillShadow({ innerRef }: { innerRef: React.Ref<SVGSVGElement> }) {
  return (
    <svg ref={innerRef} viewBox="0 0 220 40" className={styles.quill} aria-hidden="true">
      <path
        fill="rgba(12,6,2,0.9)"
        d="M0,20 L18,19.2 C40,18 58,13 84,8.5 C112,4 150,2.5 182,5 C198,6.5 210,8.5 218,11 L209,13 L214,15.5 L198,15.4 L204,18.5 C186,19.6 170,20.4 150,21 C170,22.5 190,24.5 212,27.5 L196,28.5 L201,31.5 C176,33 140,32.5 108,29.5 C80,27 52,23.5 30,21.2 Z"
      />
      <path stroke="rgba(12,6,2,0.9)" strokeWidth="1.4" fill="none" d="M2,20 L214,16" />
    </svg>
  );
}

type Props = {
  /** Rendered inside another section (the Enchanted Diary): no own header, backdrop or section landmark. */
  embedded?: boolean;
  /** Called by the invitation button instead of scrolling to the application book. */
  onOpen?: () => void;
  /** Laid over the pages (the book's cover); the host animates it. */
  cover?: ReactNode;
  /** While true (the cover is still closed) the diary waits before it starts writing. */
  held?: boolean;
  /** A line for the left page, above the rune circle (the society's charter). */
  leftNote?: ReactNode;
};

export function WhisperingDiary({ embedded = false, onOpen, cover, held = false, leftNote }: Props = {}) {
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const webgl = useExperience((s) => s.device.webgl);
  // Weak phones write the diary without WebGL ink.
  const liteMode = useExperience((s) => s.liteMode || isWeakPhone(s.device));
  const mobile = useExperience((s) => s.device.mobile);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const quillRef = useRef<SVGSVGElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const runesRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<DiaryEngine | null>(null);
  const startedRef = useRef(false);
  const heldRef = useRef(held);
  const startRef = useRef<() => void>(() => {});

  const [value, setValue] = useState("");
  const [live, setLive] = useState("");
  const [invited, setInvited] = useState(false);
  const [still, setStill] = useState<DiaryLine[]>([...EXCHANGE, INVITATION]);
  const [visible, setVisible] = useState(false);

  // Fonts for the canvas: fetch both hands as soon as the page loads.
  useEffect(() => {
    const fams = [elderHand.style.fontFamily, visitorHand.style.fontFamily];
    for (const f of fams) document.fonts?.load(`40px ${f}`).catch(() => {});
  }, []);

  // Build the engine shortly before the section arrives; run it only on screen.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || webgl === null) return;
    let engine: DiaryEngine | null = null;
    let cancelled = false;
    let onScreen = false;

    const build = async () => {
      if (engine || cancelled) return;
      const fams = { elder: elderHand.style.fontFamily, visitor: visitorHand.style.fontFamily };
      await Promise.all([document.fonts?.load(`40px ${fams.elder}`), document.fonts?.load(`40px ${fams.visitor}`)]).catch(() => {});
      const { DiaryEngine } = await import("./engine");
      if (cancelled || !stageRef.current || !glRef.current || !fxRef.current || !inkRef.current || !quillRef.current) return;
      const made = await DiaryEngine.create({
        stage: stageRef.current,
        gl: glRef.current,
        fx: fxRef.current,
        ink2d: inkRef.current,
        quill: quillRef.current as unknown as HTMLElement,
        glow: glowRef.current,
        runes: runesRef.current,
        fonts: fams,
        webgl: webgl === true,
        lite: liteMode,
        sparse: mobile,
        still: reducedMotion,
        onLine: (line) => {
          if (line.announce) setLive(line.text);
          if (line !== INVITATION) setInvited(false);
        },
        onRest: (line) => {
          if (line === INVITATION) setInvited(true);
        },
      });
      if (cancelled) {
        made.destroy();
        return;
      }
      engine = made;
      engineRef.current = engine;
      if (onScreen) start();
    };

    // The paper renders as soon as it is on screen (under the opening cover, too);
    // the writing waits until the cover has opened.
    const start = () => {
      if (!engine) return;
      engine.setActive(true);
      if (!startedRef.current && !reducedMotion && !heldRef.current) {
        startedRef.current = true;
        engine.play([...EXCHANGE, INVITATION]);
      }
    };
    startRef.current = () => onScreen && start();

    const near = new IntersectionObserver(([e]) => e.isIntersecting && build(), { rootMargin: "150% 0px" });
    const inView = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting && e.intersectionRatio > 0.2;
        setVisible(e.isIntersecting);
        if (onScreen) start();
        else engine?.setActive(false);
      },
      { threshold: [0, 0.2, 0.4] },
    );
    near.observe(section);
    inView.observe(section);
    return () => {
      cancelled = true;
      near.disconnect();
      inView.disconnect();
      engine?.destroy();
      engineRef.current = null;
      startedRef.current = false;
      startRef.current = () => {};
    };
  }, [webgl, liteMode, mobile, reducedMotion]);

  // The cover has opened: begin writing (if the pages are on screen).
  useEffect(() => {
    heldRef.current = held;
    if (!held) startRef.current();
  }, [held]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = value.trim().slice(0, MAX);
    if (!text) return;
    const reply = replyTo(text);
    setValue("");
    setInvited(false);
    setLive("");
    if (reducedMotion || !engineRef.current) {
      setStill([{ text, hand: "visitor" }, { text: reply, hand: "elder" }, INVITATION]);
      setLive(reply);
      return;
    }
    startedRef.current = true;
    engineRef.current.interrupt([
      { text, hand: "visitor", hold: 0.5, speed: 1.7 },
      { text: reply, hand: "elder", hold: 3.2, announce: true },
      INVITATION,
    ]);
  };

  const goToBook = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onOpen) onOpen();
    else scrollToTarget(`#${SECTION_IDS.recruitment}`);
  };

  const Root = embedded ? "div" : "section";
  return (
    <Root
      id={embedded ? undefined : SECTION_IDS.whisper}
      ref={sectionRef as React.Ref<HTMLDivElement>}
      aria-labelledby={embedded ? undefined : "whisper-title"}
      className={`${elderHand.variable} ${visitorHand.variable} relative isolate ${embedded ? "" : "overflow-hidden bg-obsidian"} ${visible ? "" : styles.paused}`}
    >
      {!embedded && (
        <>
          {/* Desk in candlelight */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_58%,#1b130c_0%,#0d0d0a_55%,#080b09_100%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-obsidian to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-obsidian to-transparent" />
        </>
      )}

      <div className={`relative z-10 mx-auto flex max-w-[1280px] flex-col items-center ${embedded ? "px-0" : "min-h-[100svh] px-3 pb-14 pt-20 md:px-8 md:pb-16 md:pt-20"}`}>
        {!embedded && (
        <>
        <div className="flex w-full items-center justify-center gap-4">
          <span aria-hidden="true" className="h-px w-8 bg-gold/50 md:w-16" />
          <p className="t-eyebrow text-gold">The Whispering Diary</p>
          <span aria-hidden="true" className="h-px w-8 bg-gold/50 md:w-16" />
        </div>
        <h2 id="whisper-title" className="mt-4 text-center font-display text-[clamp(1.7rem,3.6vw,3rem)] uppercase leading-none tracking-[0.02em] text-ivory">
          It <span className="text-gilded">writes back</span>
        </h2>
        <p className="mt-3 max-w-[46ch] text-center font-editorial text-[clamp(1rem,1.5vw,1.2rem)] italic text-parchment/70">
          Whatever is written here sinks into the paper, and something older writes back.
        </p>
        </>
        )}

        <div ref={stageRef} data-whisper-stage className={`${styles.stage} ${embedded ? "" : "mt-6 md:mt-7"}`}>
          <div ref={glowRef} aria-hidden="true" className={styles.glow} />
          <canvas ref={glRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          <canvas ref={inkRef} aria-hidden="true" className="absolute hidden" />

          {/* Etched rune circle: on the left page of the spread, beneath the text on a phone */}
          <div ref={runesRef} aria-hidden="true" className={`${styles.pageLeft} pointer-events-none hidden items-center justify-center md:flex`}>
            <RuneCircle className={`${styles.runes} w-[78%]`} />
          </div>
          <div aria-hidden="true" className={`${styles.page} pointer-events-none flex items-start justify-center pt-[12%] opacity-40 md:hidden`}>
            <RuneCircle className={`${styles.runes} w-[86%]`} />
          </div>

          {/* Left-page caption (spread only) */}
          {leftNote && (
            <div className={`${styles.pageLeft} pointer-events-none hidden flex-col items-center justify-start px-[9%] pt-[7%] text-center md:flex`}>{leftNote}</div>
          )}
          <div aria-hidden="true" className={`${styles.pageLeft} pointer-events-none hidden flex-col items-center justify-end pb-[9%] text-center md:flex`}>
            <p className={`${styles.elder} text-[clamp(1.3rem,2vw,1.9rem)] leading-tight opacity-70`}>it keeps no word for long</p>
          </div>

          <QuillShadow innerRef={quillRef} />

          {/* Reduced motion: the exchange, set down plainly */}
          {reducedMotion && (
            <ol aria-label="The diary's exchange" className={`${styles.page} ${styles.still} flex flex-col justify-center gap-[0.45em] px-[10%]`}>
              {still.map((l, i) => (
                <li key={`${l.text}-${i}`} className={l.hand === "elder" ? styles.elder : styles.visitor} style={{ animationDelay: `${i * 0.15}s` }}>
                  {l.text}
                </li>
              ))}
            </ol>
          )}

          {/* Write to it */}
          <form onSubmit={submit} className={`${styles.page} pointer-events-none flex flex-col justify-end px-[9%] pb-[7%]`}>
            <div className="pointer-events-auto">
              <label htmlFor="whisper-input" className={styles.label}>
                Write to the diary
              </label>
              <div className="mt-1 flex items-end gap-3">
                <input
                  id="whisper-input"
                  type="text"
                  value={value}
                  maxLength={MAX}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Write here…"
                  onChange={(e) => setValue(e.target.value)}
                  className={styles.input}
                />
                <button type="submit" className={styles.send}>
                  Write
                </button>
              </div>
            </div>
          </form>

          <canvas ref={fxRef} aria-hidden="true" className="pointer-events-none absolute left-[-60px] top-[-60px]"
            style={{ width: "calc(100% + 120px)", height: "calc(100% + 120px)" }}
          />
          {cover}
        </div>

        <a
          href={`#${SECTION_IDS.recruitment}`}
          onClick={goToBook}
          className={`btn-arcane mt-7 md:mt-8 ${styles.cta} ${invited || reducedMotion ? styles.ctaLit : styles.ctaDim}`}
          data-cursor="glow"
        >
          <span className="btn-corner tl" />
          <span className="btn-corner tr" />
          <span className="btn-corner bl" />
          <span className="btn-corner br" />
          {embedded ? "Open the diary" : "Open the Enchanted Diary"}
        </a>
      </div>

      {/* For screen readers: what the diary writes by itself, and its answers to you. */}
      {!reducedMotion && (
        <div className="sr-only">
          <p>The diary writes by itself:</p>
          <ol>
            {[...EXCHANGE, INVITATION].map((l) => (
              <li key={l.text}>
                {l.hand === "elder" ? "The diary: " : "A visitor: "}
                {l.text}
              </li>
            ))}
          </ol>
        </div>
      )}
      <div aria-live="polite" className="sr-only">
        {live}
      </div>
    </Root>
  );
}
