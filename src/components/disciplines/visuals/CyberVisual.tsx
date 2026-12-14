"use client";

import { useRef } from "react";
import { gsap } from "./gsap";

import { cn } from "./cn";
import { FG, LINE, LINE2, MUTED, useVisualLoop, type VisualProps, useSvgId, BLINK } from "./shared";

const LINES: { t: string; tone: "cmd" | "head" | "open" | "warn" | "ok" | "dim" }[] = [
  { t: "$ nmap -sV 10.0.0.12", tone: "cmd" },
  { t: "PORT      STATE     SERVICE", tone: "head" },
  { t: "22/tcp    open      ssh", tone: "open" },
  { t: "80/tcp    open      http", tone: "open" },
  { t: "443/tcp   open      https", tone: "open" },
  { t: "3306/tcp  open      mysql", tone: "warn" },
  { t: "[!] db port exposed to WAN", tone: "warn" },
  { t: "$ ufw deny 3306 && ufw reload", tone: "cmd" },
  { t: "[ OK ] firewall rules applied", tone: "ok" },
];

export function CyberVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("sec");
  const ref = useRef<HTMLDivElement>(null);
  const status = useRef<SVGTextElement>(null);

  const tone = (t: (typeof LINES)[number]["tone"]) =>
    t === "cmd" ? FG : t === "head" ? MUTED : t === "open" ? accent : t === "warn" ? "#b8493f" : t === "ok" ? accent : MUTED;

  useVisualLoop(ref, (tl, also) => {
    also(gsap.fromTo(".sec-beam", { y: 0 }, { y: 300, duration: 2.6, ease: "sine.inOut", repeat: -1, yoyo: true }));
    tl.set(".sec-line", { opacity: 0 }, 0).set(".sec-crack, .sec-check", { drawSVG: "0%" }, 0);
    LINES.forEach((_, i) => {
      const at = i < 7 ? 0.2 + i * 0.32 : 4 + (i - 7) * 0.5;
      tl.fromTo(`.sec-line-${i}`, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.2 }, at).to(".sec-cursor", { y: i * 22, duration: 0.15 }, at);
    });
    const setStatus = (s: string) => () => {
      if (status.current) status.current.textContent = s;
    };
    // breach
    tl.to(".sec-shackle", { y: -18, duration: 0.4, ease: "back.out(2)" }, 2.1)
      .to(".sec-body", { stroke: "#b8493f", duration: 0.2 }, 2.1)
      .to(".sec-crack", { drawSVG: "100%", duration: 0.35, ease: "power3.in" }, 2.2)
      .to(".sec-lock", { x: 3, duration: 0.05, repeat: 5, yoyo: true }, 2.5)
      .call(setStatus("EXPOSED"), undefined, 2.2)
      .to(".sec-status", { fill: "#b8493f", duration: 0.1 }, 2.2);
    // seal
    tl.to(".sec-crack", { opacity: 0, duration: 0.3 }, 4.7)
      .to(".sec-shackle", { y: 0, duration: 0.35, ease: "power3.in" }, 4.7)
      .to(".sec-body", { stroke: accent, duration: 0.2 }, 5)
      .to(".sec-check", { drawSVG: "100%", duration: 0.4, ease: "power2.out" }, 5.05)
      .fromTo(".sec-ring", { scale: 0.8, opacity: 0.9 }, { scale: 1.6, opacity: 0, duration: 0.8, ease: "power2.out", transformOrigin: "50% 50%" }, 5.05)
      .call(setStatus("SECURED"), undefined, 5)
      .to(".sec-status", { fill: accent, duration: 0.1 }, 5)
      .to(".sec-line", { opacity: 0, duration: 0.4 }, 6.8)
      .to(".sec-check", { opacity: 0, duration: 0.4 }, 6.8)
      .to({}, { duration: 0.3 }, 7.2);
    return 0.8;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={accent} stopOpacity="0" />
            <stop offset="0.85" stopColor={accent} stopOpacity="0.18" />
            <stop offset="1" stopColor={accent} stopOpacity="0.8" />
          </linearGradient>
          <pattern id={`${id}-dots`} width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="rgb(240 222 176 / 0.12)" />
          </pattern>
        </defs>
        <rect x="0" y="20" width="480" height="320" fill={`url(#${id}-dots)`} />

        {/* terminal */}
        <rect x="16" y="36" width="290" height="270" rx="10" fill="#0a0805" stroke={LINE2} />
        <path d="M16 58 H306" stroke={LINE} />
        {["#7d6636", "#b89b59", "#d9bf7f"].map((c, i) => (
          <circle key={c} cx={30 + i * 12} cy="47" r="3.5" fill={c} opacity="0.8" />
        ))}
        <text x="290" y="50" textAnchor="end" fontSize="7" fill={MUTED} className="font-editorial" display={mini ? "none" : undefined}>
          root@lab: ~
        </text>
        {LINES.map((l, i) => (
          <text key={i} className={`sec-line sec-line-${i}`} x="28" y={80 + i * 22} fontSize="9.5" fill={tone(l.tone)} style={{ fontFamily: "var(--font-editorial)", whiteSpace: "pre" }}>
            {l.t}
          </text>
        ))}
        <rect className={`sec-cursor ${BLINK}`} x="22" y="72" width="3" height="11" fill={accent} />

        {/* lock */}
        <g className="sec-lock">
          <circle className="sec-ring" cx="392" cy="200" r="56" fill="none" stroke={accent} strokeWidth="2" opacity="0" />
          <path className="sec-shackle" d="M364 170 V140 a28 28 0 0 1 56 0 V170" fill="none" stroke="#bda162" strokeWidth="10" strokeLinecap="round" />
          <rect className="sec-body" x="340" y="164" width="104" height="90" rx="14" fill="#100d08" stroke={accent} strokeWidth="2" />
          <circle cx="392" cy="198" r="9" fill="#080705" />
          <path d="M388 202 h8 l-2 22 h-4 z" fill="#080705" />
          <path className="sec-crack" d="M352 176 l14 16 l-8 10 l18 14 l-6 10 l20 18" fill="none" stroke="#b8493f" strokeWidth="2" strokeLinejoin="bevel" />
          <path className="sec-check" d="M372 232 l12 12 l26 -28" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <text ref={status} className="sec-status" x="392" y="284" textAnchor="middle" fontSize="11" fontWeight="700" fill={accent} letterSpacing="3" style={{ fontFamily: "var(--font-editorial)" }}>
            SECURED
          </text>
        </g>

        {/* scanning beam */}
        <g className="sec-beam" style={{ mixBlendMode: "screen" }}>
          <rect x="0" y="-20" width="480" height="40" fill={`url(#${id}-beam)`} />
          <path d="M0 20 H480" stroke={accent} strokeOpacity="0.8" />
        </g>
      </svg>
    </div>
  );
}
