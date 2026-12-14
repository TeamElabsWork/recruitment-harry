"use client";

import { useRef } from "react";
import { gsap } from "./gsap";
import { cn } from "./cn";
import { DIM, FG, LINE2, MUTED, seeded, useVisualLoop, type VisualProps, BLINK } from "./shared";

const HEADLINE = "Words build worlds.";
const PAPER = { x: 128, y: 28, w: 224, h: 200 };

const WORDS = (() => {
  const rnd = seeded(21);
  const lines: { x: number; y: number; w: number }[][] = [];
  for (let l = 0; l < 7; l++) {
    const row: { x: number; y: number; w: number }[] = [];
    let x = PAPER.x + 18;
    const max = PAPER.x + PAPER.w - 18 - (l === 6 ? 70 : 0);
    while (x < max - 14) {
      const w = Math.min(10 + Math.floor(rnd() * 30), max - x);
      row.push({ x, y: PAPER.y + 88 + l * 15, w });
      x += w + 5;
    }
    lines.push(row);
  }
  return lines;
})();

export function WritingVisual({ accent, mini, className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const head = useRef<SVGTSpanElement>(null);

  useVisualLoop(ref, (tl, also) => {
    also(
      gsap.to(".txt-key", {
        y: 2.5,
        duration: 0.07,
        ease: "power1.out",
        stagger: { each: 0.11, from: "random", repeat: -1, yoyo: true, repeatDelay: 0.9 },
      }),
    );
    const state = { n: 0 };
    tl.set(".txt-word", { opacity: 0 }, 0)
      .set(".txt-sheet", { y: 0, opacity: 1 }, 0)
      .set(state, { n: 0 }, 0)
      .fromTo(".txt-carriage", { x: 70 }, { x: -50, duration: 1.8, ease: "steps(19)" }, 0.2)
      .to(
        state,
        {
          n: HEADLINE.length,
          duration: 1.8,
          ease: "none",
          onUpdate: () => {
            if (head.current) head.current.textContent = HEADLINE.slice(0, Math.round(state.n));
          },
        },
        0.2,
      )
      .fromTo(".txt-bar", { rotation: 0 }, { rotation: -28, svgOrigin: "240 300", duration: 0.07, repeat: 25, yoyo: true, ease: "none" }, 0.2)
      .fromTo(".txt-ding", { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.2 }, 2)
      .to(".txt-ding", { opacity: 0, duration: 0.4 }, 2.6)
      .to(".txt-carriage", { x: 0, duration: 0.35, ease: "power3.inOut" }, 2.05);
    WORDS.forEach((row, l) => {
      tl.fromTo(
        `.txt-l-${l}`,
        { opacity: 0, y: 6, scaleX: 0.4, transformOrigin: "0% 50%" },
        { opacity: 1, y: 0, scaleX: 1, duration: 0.3, stagger: 0.04, ease: "expo" },
        2.4 + l * 0.32,
      );
    });
    tl.to(".txt-sheet", { y: -24, opacity: 0, duration: 0.5, ease: "power2.in" }, 6)
      .call(() => {
        if (head.current) head.current.textContent = "";
      }, undefined, 6.5)
      .to({}, { duration: 0.2 }, 6.5);
    return 0.75;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <g className="txt-carriage">
          {/* paper */}
          <g className="txt-sheet">
            <rect x={PAPER.x} y={PAPER.y} width={PAPER.w} height={PAPER.h} rx="2" fill="#f1e5c5" />
            <rect x={PAPER.x} y={PAPER.y} width={PAPER.w} height={PAPER.h} rx="2" fill="url(#txt-shade)" />
            <text x={PAPER.x + 18} y={PAPER.y + 50} fontSize="17" fontWeight="700" fill="#0f0d08" className="font-display" letterSpacing="-0.5">
              <tspan ref={head}>{HEADLINE}</tspan>
              <tspan fill={accent === "#eee0bc" ? "#f7941d" : accent} className={BLINK}>
                |
              </tspan>
            </text>
            {WORDS.map((row, l) =>
              row.map((w, k) => (
                <rect key={`${l}-${k}`} className={`txt-word txt-l-${l}`} x={w.x} y={w.y} width={w.w} height="5" rx="1.5" fill="#2e2516" fillOpacity={l === 0 ? 0.9 : 0.55} />
              )),
            )}
          </g>
          {/* roller */}
          <rect x="96" y="222" width="288" height="22" rx="11" fill="#1a150d" stroke={LINE2} />
          <rect x="80" y="226" width="16" height="14" rx="4" fill="#271f13" />
          <rect x="384" y="226" width="16" height="14" rx="4" fill="#271f13" />
          <path d="M386 233 h30 a6 6 0 0 1 6 6" fill="none" stroke="#bda162" strokeWidth="3" strokeLinecap="round" />
        </g>
        <defs>
          <linearGradient id="txt-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.7" stopColor="#050403" stopOpacity="0" />
            <stop offset="1" stopColor="#050403" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        {/* typebar */}
        <path className="txt-bar" d="M240 300 L240 252" stroke="#bda162" strokeWidth="3" strokeLinecap="round" />
        {/* body */}
        <path d="M70 254 H410 L452 344 H28 Z" fill="#0f0d08" stroke={LINE2} />
        <path d="M90 262 H390" stroke={accent} strokeOpacity="0.6" strokeWidth="2" />
        {[0, 1, 2].map((row) =>
          Array.from({ length: 11 - row }, (_, k) => (
            <g key={`${row}-${k}`} className="txt-key">
              <circle cx={96 + row * 14 + k * 28} cy={282 + row * 20} r="9" fill="#1a150d" stroke="#2d2416" />
              <circle cx={96 + row * 14 + k * 28} cy={281 + row * 20} r="6" fill="#231c11" />
            </g>
          )),
        )}
        <rect x="160" y="328" width="160" height="10" rx="5" fill="#1a150d" stroke="#2d2416" className="txt-key" />
        <g className="txt-ding" opacity="0" display={mini ? "none" : undefined}>
          <text x="430" y="210" textAnchor="end" fontSize="11" fill={accent === "#eee0bc" ? FG : accent} className="font-editorial" letterSpacing="2">
            *ding*
          </text>
        </g>
        <g display={mini ? "none" : undefined}>
          <text x="24" y="40" fontSize="8" fill={MUTED} className="font-editorial" letterSpacing="1.5">
            DRAFT 03
          </text>
          <text x="24" y="54" fontSize="8" fill={DIM} className="font-editorial">
            412 words
          </text>
        </g>
      </svg>
    </div>
  );
}
