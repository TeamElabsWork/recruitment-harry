"use client";

import { Envelope, WaxSeal } from "./Drawn";
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { HOUSE_BY_ID } from "@/config/houses";
import { RECRUITMENT, SECTION_IDS } from "@/config/site";
import { useExperience } from "@/stores/experience";
import { sfx } from "@/lib/audio";
import { scrollToTarget } from "@/lib/scroll";
import type { Receipt } from "./RegistrationForm";

/**
 * The confirmation sequence after the database has stored the application:
 * envelope → wax seal → the letter unfolds.
 */
export function ApplicationLetter({ receipt, onWriteAnother }: { receipt: Receipt; onWriteAnother: () => void }) {
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const rootRef = useRef<HTMLDivElement>(null);
  const envRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLDivElement>(null);
  const letterRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const house = HOUSE_BY_ID[receipt.house];

  useLayoutEffect(() => {
    const focus = () => headingRef.current?.focus({ preventScroll: true });
    if (reducedMotion) {
      gsap.set(envRef.current, { display: "none" });
      focus();
      return;
    }
    const ctx = gsap.context(() => {
      const lines = letterRef.current?.querySelectorAll("[data-line]") ?? [];
      gsap.set(letterRef.current, { opacity: 0, y: 60, clipPath: "inset(0% 0% 100% 0%)" });
      gsap.set(lines, { opacity: 0, y: 8 });
      gsap.set(actionsRef.current, { opacity: 0 });
      gsap
        .timeline({ delay: 0.1, onComplete: focus })
        .fromTo(envRef.current, { opacity: 0, y: 50, scale: 0.92, rotate: -3 }, { opacity: 1, y: 0, scale: 1, rotate: -1.5, duration: 0.9, ease: "power3.out" })
        .fromTo(
          sealRef.current,
          { opacity: 0, scale: 1.9, rotate: -25 },
          { opacity: 1, scale: 1, rotate: -8, duration: 0.42, ease: "power4.in", onComplete: () => sfx("seal") },
          "+=0.25",
        )
        .to(envRef.current, { x: 3, duration: 0.05, yoyo: true, repeat: 3, ease: "none" })
        .to(envRef.current, { y: 90, opacity: 0, scale: 0.9, duration: 0.75, ease: "power2.in" }, "+=0.7")
        .set(envRef.current, { display: "none" })
        .call(() => sfx("parchment"))
        .to(letterRef.current, { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "power3.inOut" }, "-=0.2")
        .to(lines, { opacity: 1, y: 0, duration: 0.6, stagger: 0.12, ease: "power2.out" }, "-=0.5")
        .call(() => sfx("reveal"))
        .to(actionsRef.current, { opacity: 1, duration: 0.6 }, "-=0.2");
    }, rootRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={rootRef} className="relative mx-auto max-w-[760px]">
      {/* Envelope with the seal */}
      <div ref={envRef} aria-hidden className="absolute inset-x-0 top-10 z-10 mx-auto w-full max-w-[620px]">
        <Envelope className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]" />
        <div ref={sealRef} className="absolute left-1/2 top-[52%] w-[22%] -translate-x-1/2 -translate-y-1/2">
          <WaxSeal className="w-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.55)]" />
        </div>
      </div>

      {/* The letter */}
      <div
        ref={letterRef}
        id="elabs-letter"
        className="letter-parchment relative mx-auto rounded-[3px] px-[9%] pb-[12%] pt-[11%] text-ink"
        style={{ filter: "drop-shadow(0 30px 40px rgba(0,0,0,.55))" }}
      >
        <p data-line className="t-eyebrow text-center text-gold-deep">
          E Labs · Office of Recruitment
        </p>
        <h3 ref={headingRef} tabIndex={-1} data-line className="t-editorial mt-8 text-[clamp(1.7rem,3.4vw,2.4rem)] font-medium italic leading-tight outline-none">
          Dear {receipt.name || "applicant"},
        </h3>
        <div className="t-narrative mt-5 space-y-4 text-[clamp(1rem,1.6vw,1.12rem)] leading-[1.75] text-ink/90">
          <p data-line>
            Your application to <strong className="font-semibold" style={{ color: house.palette.primary }}>House of {house.name}</strong> has been received and
            recorded in the E Labs archive.
          </p>
          <p data-line>
            This letter confirms that your application was <em>submitted</em>. It is not a decision on selection. The recruitment team reads every application and
            will contact you at the email address you provided about the next steps.
          </p>
          <p data-line>Keep your reference safe in case you need to contact the team.</p>
        </div>
        <div data-line className="mt-7 flex flex-wrap items-center justify-between gap-6 border-y border-ink/20 py-4">
          <div>
            <p className="diary-label !text-[0.58rem]">Reference</p>
            <p className="mt-1 font-[family-name:var(--font-ui)] text-lg font-semibold tracking-[0.18em] text-ink">{receipt.reference}</p>
          </div>
          <p className="t-editorial max-w-[22ch] text-right text-lg italic" style={{ color: house.palette.primary }}>
            &ldquo;{house.tagline}&rdquo;
          </p>
        </div>
        <div data-line className="mt-8 flex items-end justify-between gap-4">
          <div>
            <p className="t-editorial text-lg italic text-ink/80">With good wishes,</p>
            <p className="t-editorial mt-1 text-xl font-semibold">{RECRUITMENT.signatory.value}</p>
          </div>
          <WaxSeal className="w-20 rotate-[-8deg] sm:w-24" />
        </div>
      </div>

      <div ref={actionsRef} className="no-print mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
        <button type="button" className="btn-quiet hover:text-ivory" onClick={() => window.print()}>
          Print or save as PDF
        </button>
        <button
          type="button"
          className="btn-quiet hover:text-ivory"
          onClick={() => scrollToTarget(`#${SECTION_IDS.houses}`, { duration: 2.2 })}
        >
          Revisit the houses
        </button>
        <button type="button" className="btn-quiet text-parchment/60 hover:text-ivory" onClick={onWriteAnother}>
          Write another application
        </button>
      </div>
    </div>
  );
}
