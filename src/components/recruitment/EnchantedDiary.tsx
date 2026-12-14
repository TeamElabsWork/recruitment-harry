"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LEGACY, SECTION_IDS } from "@/config/site";
import { useExperience } from "@/stores/experience";
import { sfx } from "@/lib/audio";
import { ElabsLogo } from "@/components/shared/ElabsLogo";
import { FloatingCandles } from "@/components/shared/FloatingCandles";
import { InkWrite } from "@/components/shared/InkWrite";
import { RegistrationForm, type Receipt } from "./RegistrationForm";
import { ApplicationLetter } from "./ApplicationLetter";
import { WhisperingDiary } from "@/components/whisper/WhisperingDiary";
import { CharterCover } from "./CharterCover";

gsap.registerPlugin(ScrollTrigger);

type Stage = "closed" | "open" | "sealing" | "sealed";
const RECEIPT_KEY = "elabs-receipt";

const desktop = () => window.matchMedia("(min-width: 900px)").matches;

/** Desktop: only the right half (the cover) shows, centred. Mobile: the cover fills the book. */
function closedPose(board: HTMLElement | null, cover: HTMLElement | null) {
  const d = desktop();
  gsap.set(board, { clipPath: d ? "inset(0% 0% 0% 50%)" : "inset(0% 0% 0% 0%)", xPercent: d ? -25 : 0 });
  gsap.set(cover, { display: "block", rotateY: 0, opacity: 1 });
}

export function EnchantedDiary() {
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const selectedHouse = useExperience((s) => s.selectedHouse);
  const [stage, setStage] = useState<Stage>("closed");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const whisperRef = useRef<HTMLDivElement>(null);
  // The Charter cover opens (with the scroll) onto the diary that writes back.
  const [coverOpen, setCoverOpen] = useState(false);
  const coverOpened = useRef(false);
  const busy = useRef(false);
  const initialHouse = useRef(selectedHouse);

  // An application already sealed in this browser session shows its letter again.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(RECEIPT_KEY);
      if (raw) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setReceipt(JSON.parse(raw));
        setStage("sealed");
      }
    } catch {
      /* ignore */
    }
  }, []);


  // Closed pose on mount and when the layout crosses the breakpoint.
  useEffect(() => {
    if (stage !== "closed") return;
    closedPose(boardRef.current, coverRef.current);
    const mq = window.matchMedia("(min-width: 900px)");
    const onChange = () => closedPose(boardRef.current, coverRef.current);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [stage]);

  /**
   * The diary that wrote back now opens to its application pages: the whispering spread
   * sinks away and the same book comes up, already open. focus: move focus into the first
   * field (only when the user opened it themselves).
   */
  function open({ focus = true }: { focus?: boolean } = {}) {
    if (busy.current || stage !== "closed") return;
    busy.current = true;
    sfx("parchment");
    const done = () => {
      busy.current = false;
      if (focus) requestAnimationFrame(() => (document.getElementById("apply-fullName") as HTMLInputElement | null)?.focus({ preventScroll: true }));
    };
    const reveal = () => {
      gsap.set(boardRef.current, { clipPath: "inset(0% 0% 0% 0%)", xPercent: 0 });
      gsap.set(coverRef.current, { display: "none" });
      setStage("open");
      requestAnimationFrame(() => {
        const top = bookRef.current?.getBoundingClientRect().top ?? 0;
        if (Math.abs(top) > 240) bookRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
        if (reducedMotion) return done();
        gsap.fromTo(
          bookRef.current,
          { opacity: 0, y: 36, scale: 0.97, filter: "brightness(1.8) sepia(0.6)" },
          { opacity: 1, y: 0, scale: 1, filter: "brightness(1) sepia(0)", duration: 1.1, ease: "power3.out", clearProps: "filter,transform", onComplete: done },
        );
      });
    };
    if (reducedMotion || !whisperRef.current) return reveal();
    gsap.to(whisperRef.current, { opacity: 0, y: -24, scale: 0.98, duration: 0.55, ease: "power2.in", onComplete: reveal });
  }

  // Scrolling the book into view unlatches the Charter cover and swings it open on
  // its spine; on a wide screen the closed book shows only its right half, then
  // the full spread. The diary starts writing once the cover is open.
  useEffect(() => {
    if (stage !== "closed") return;
    const wrap = whisperRef.current;
    const pages = wrap?.querySelector<HTMLElement>("[data-whisper-stage]");
    const cover = wrap?.querySelector<HTMLElement>("[data-charter-cover]");
    if (!pages || !cover) return;
    if (reducedMotion || coverOpened.current) {
      gsap.set(cover, { display: "none" });
      coverOpened.current = true;
      setCoverOpen(true);
      return;
    }
    const spread = window.matchMedia("(min-width: 768px)").matches;
    const clasp = cover.querySelector("[data-clasp]");
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: pages,
          start: "top 85%",
          end: "center 55%",
          scrub: 0.7,
          onUpdate: (self) => {
            if (self.progress > 0.9 && !coverOpened.current) {
              coverOpened.current = true;
              setCoverOpen(true);
            }
          },
        },
      });
      if (spread) tl.fromTo(pages, { clipPath: "inset(0% 0% 0% 50%)", xPercent: -25 }, { clipPath: "inset(0% 0% 0% 0%)", xPercent: 0, duration: 1, ease: "power2.inOut" }, 0);
      if (clasp) tl.fromTo(clasp, { x: 0, opacity: 1 }, { x: 36, opacity: 0, duration: 0.14, ease: "power2.in" }, 0);
      tl.fromTo(cover, { rotateY: 0, transformPerspective: 2400 }, { rotateY: -180, duration: 0.95, ease: "power2.inOut" }, 0.06).to(
        cover,
        { opacity: 0, duration: spread ? 0.15 : 0.35 },
        spread ? 0.86 : 0.6,
      );
    });
    return () => ctx.revert();
  }, [stage, reducedMotion]);

  // Choosing a house elsewhere on the page opens the diary, ready on that house.
  useEffect(() => {
    if (selectedHouse && selectedHouse !== initialHouse.current && stage === "closed") {
      initialHouse.current = selectedHouse;
      const id = window.setTimeout(() => open({ focus: false }), 600);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedHouse]);

  function sealed(r: Receipt) {
    try {
      sessionStorage.setItem(RECEIPT_KEY, JSON.stringify(r));
    } catch {
      /* ignore */
    }
    setReceipt(r);
    if (reducedMotion) {
      setStage("sealed");
      return;
    }
    setStage("sealing");
    const d = desktop();
    const top = bookRef.current?.getBoundingClientRect().top ?? 0;
    if (Math.abs(top) > 200) bookRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    gsap
      .timeline({ onComplete: () => setStage("sealed") })
      .set(coverRef.current, { display: "block", rotateY: -180, opacity: 1 })
      .to(coverRef.current, { rotateY: 0, duration: 1.3, ease: "power3.inOut" }, 0.1)
      .to(boardRef.current, { clipPath: d ? "inset(0% 0% 0% 50%)" : "inset(0% 0% 0% 0%)", xPercent: d ? -25 : 0, duration: 1.3, ease: "power3.inOut" }, 0.1)
      .call(() => sfx("page"), [], 1.1)
      .to(bookRef.current, { scale: 0.86, opacity: 0, y: 40, duration: 0.7, ease: "power2.in" }, 1.6);
  }

  function writeAnother() {
    try {
      sessionStorage.removeItem(RECEIPT_KEY);
    } catch {
      /* ignore */
    }
    setReceipt(null);
    setStage("closed");
    gsap.set(bookRef.current, { clearProps: "all" });
  }

  return (
    <section id={SECTION_IDS.recruitment} aria-labelledby="diary-title" className="relative overflow-hidden bg-obsidian px-4 pb-28 pt-28 sm:px-8 sm:pt-36">
      {/* Desk backdrop */}
      <div aria-hidden className="absolute inset-0">
        {/* Motion-graphic backdrop: a slow arcane circle and drifting ink smoke. */}
        <div className="diary-smoke absolute inset-0" />
        <svg viewBox="-300 -300 600 600" className="diary-sigil absolute left-1/2 top-[58%] h-[min(130vh,130vw)] w-[min(130vh,130vw)] -translate-x-1/2 -translate-y-1/2 text-gold/[0.13]">
          <circle r="290" fill="none" stroke="currentColor" strokeWidth="0.8" />
          <circle r="272" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 9" />
          <circle r="200" fill="none" stroke="currentColor" strokeWidth="0.6" />
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
            const b = ((i + 3) / 7) * Math.PI * 2 - Math.PI / 2;
            return <line key={i} x1={Math.round(Math.cos(a) * 200)} y1={Math.round(Math.sin(a) * 200)} x2={Math.round(Math.cos(b) * 200)} y2={Math.round(Math.sin(b) * 200)} stroke="currentColor" strokeWidth="0.5" />;
          })}
          {Array.from({ length: 24 }, (_, i) => (
            <text key={i} x="0" y="-278" fontSize="11" fill="currentColor" textAnchor="middle" transform={`rotate(${i * 15})`} fontFamily="serif">
              {"ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ"[i]}
            </text>
          ))}
        </svg>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(8,11,9,0.35),rgba(8,11,9,0.92)_70%)]" />
        <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-obsidian to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-obsidian to-transparent" />
      </div>
      {/* Enchanted candles hovering over the desk; letters on their way in. */}
      <FloatingCandles count={18} seed={11} className="h-[70%] [mask-image:radial-gradient(ellipse_34%_30%_at_50%_34%,transparent_45%,#000_100%)]" />

      <header className="relative z-10 mx-auto max-w-3xl text-center">
        <p className="t-eyebrow text-gold">Recruitment</p>
        <InkWrite as="h2" id="diary-title" text="The Enchanted Diary" className="t-monument text-gilded mt-5 block text-[clamp(2.2rem,5vw,4.4rem)] leading-[1.05]" />
        <p className="t-editorial mx-auto mt-5 max-w-xl text-[1.35rem] italic text-parchment/80">
          Write to it and it writes back. When it invites you in, open it and write yourself into the next chapter of E Labs.
        </p>
      </header>

      <div className="relative mx-auto mt-10 max-w-[1180px] sm:mt-14">
        {stage === "closed" && (
          <div ref={whisperRef}>
            <WhisperingDiary
              embedded
              onOpen={() => open()}
              held={!coverOpen}
              leftNote={
                <>
                  <p className="font-ui text-[0.55rem] font-medium uppercase tracking-[0.36em] text-[#5a3f1c]/80">The Charter</p>
                  <p className="mt-3 text-[clamp(1.05rem,1.45vw,1.4rem)] leading-snug text-[#4a160e]" style={{ fontFamily: "var(--font-whisper-elder), cursive" }}>
                    {LEGACY.mission}
                  </p>
                </>
              }
              cover={
                <div
                  data-charter-cover
                  aria-hidden="true"
                  className="absolute inset-0 z-20 will-change-transform [backface-visibility:hidden] md:left-1/2"
                  style={{ transformOrigin: "left center" }}
                >
                  <CharterCover />
                </div>
              }
            />
          </div>
        )}
        {stage !== "sealed" && (
          <div ref={bookRef} className={stage === "closed" ? "hidden" : "relative"}>
            {/* Leather boards around the pages */}
            <div
              ref={boardRef}
              className="leather-surface relative rounded-[6px] p-2 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9),0_0_0_1px_rgba(184,155,89,0.25)] sm:p-3"
            >
              <div className="relative overflow-hidden rounded-[3px]" inert={stage === "closed" || stage === "sealing" ? true : undefined}>
                <RegistrationForm onSubmitted={sealed} active={stage === "open"} />
              </div>

              {/* Cover */}
              <div
                ref={coverRef}
                className="absolute inset-y-0 right-0 left-0 min-[900px]:left-1/2"
                style={{ transformOrigin: "left center", transformStyle: "preserve-3d" }}
              >
                <div
                  className="leather-surface absolute inset-0 flex flex-col items-center justify-center rounded-[4px] px-8 text-center [backface-visibility:hidden]"
                  style={{
                    boxShadow: "inset 0 0 0 1px rgba(184,155,89,.35), inset 0 0 60px rgba(0,0,0,.55), -8px 0 18px -6px rgba(0,0,0,.6)",
                  }}
                >
                  <div className="pointer-events-none absolute inset-6 border border-gold/35" />
                  <div className="pointer-events-none absolute inset-8 border border-gold/15" />
                  <ElabsLogo variant="full" color="#d4b874" className="h-32 w-auto drop-shadow-[0_2px_0_rgba(0,0,0,0.6)] sm:h-40" title="" aria-hidden />
                  <p className="t-monument text-gilded mt-8 text-[clamp(1.7rem,3vw,2.6rem)] leading-tight">The Enchanted Diary</p>
                  <p className="t-editorial mt-3 max-w-[26ch] text-lg italic text-parchment/70">Applications for the four houses</p>
                  <button ref={openBtnRef} type="button" onClick={() => open()} className="btn-arcane mt-10" disabled={stage !== "closed"}>
                    <span className="btn-corner tl" />
                    <span className="btn-corner tr" />
                    <span className="btn-corner bl" />
                    <span className="btn-corner br" />
                    Open the diary
                  </button>
                </div>
                <div className="diary-page absolute inset-0 rounded-[4px] [backface-visibility:hidden] [transform:rotateY(180deg)]" />
              </div>
            </div>
          </div>
        )}

        {stage === "sealed" && receipt && <ApplicationLetter receipt={receipt} onWriteAnother={writeAnother} />}
      </div>
    </section>
  );
}
