"use client";

import { useRef } from "react";
import { gsap } from "./gsap";

import { cn } from "./cn";
import { DIM, FG, LINE, MUTED, seeded, useVisualLoop, type VisualProps, useSvgId } from "./shared";

const CURVE = "M60 300 C 180 298, 250 286, 310 234 S 392 104, 424 48";
const MILESTONES = [
  { t: 0.18, x: 128, y: 298, label: "IDEA" },
  { t: 0.5, x: 262, y: 274, label: "MVP" },
  { t: 0.74, x: 344, y: 186, label: "USERS" },
  { t: 0.95, x: 414, y: 70, label: "SEED" },
];
const STARS = (() => {
  const rnd = seeded(4);
  return Array.from({ length: 22 }, () => ({ x: Math.round(rnd() * 460 + 10), y: Math.round(rnd() * 200 + 14), r: rnd() < 0.2 ? 1.6 : 1 }));
})();

export function VentureVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("ven");
  const ref = useRef<HTMLDivElement>(null);
  const curve = useRef<SVGPathElement>(null);

  useVisualLoop(ref, (tl, also) => {
    const path = curve.current;
    if (!path) return;
    also(gsap.to(".ven-star", { opacity: 0.15, duration: 0.6, yoyo: true, repeat: -1, stagger: { each: 0.15, from: "random", repeat: -1, yoyo: true } }));
    also(gsap.to(".ven-flame", { scaleX: 0.6, transformOrigin: "100% 50%", duration: 0.07, yoyo: true, repeat: -1, ease: "none" }));
    const D = 3;
    tl.set(".ven-trail", { drawSVG: "0%" }, 0)
      .set(".ven-area", { opacity: 0 }, 0)
      .set(".ven-ms", { scale: 0, opacity: 0, transformOrigin: "50% 50%" }, 0)
      .set(".ven-rocket", { opacity: 1 }, 0)
      .to(".ven-trail", { drawSVG: "100%", duration: D, ease: "power2.in" }, 0.3)
      .to(".ven-rocket", { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true }, duration: D, ease: "power2.in" }, 0.3)
      .fromTo(".ven-word", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, 0.3 + D * 0.7)
      .to(".ven-area", { opacity: 1, duration: 0.8 }, 0.3 + D * 0.6);
    MILESTONES.forEach((m, i) => {
      // power2.in: progress p reached at sqrt(p) of the duration
      tl.to(`.ven-ms-${i}`, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(3)" }, 0.3 + Math.sqrt(m.t) * D);
    });
    tl.to(".ven-rocket", { x: "+=40", y: "-=120", duration: 0.6, ease: "power2.in" }, 0.3 + D)
      .to(".ven-rocket", { opacity: 0, duration: 0.2 }, 0.7 + D)
      .fromTo(".ven-burst", { scale: 0.2, opacity: 1 }, { scale: 2.4, opacity: 0, duration: 0.7, transformOrigin: "50% 50%" }, 0.3 + D)
      .to(".ven-trail, .ven-area, .ven-ms", { opacity: 0, duration: 0.5 }, 2.6 + D)
      .set(".ven-trail, .ven-ms", { opacity: 1 }, 3.2 + D)
      .to({}, { duration: 0.1 }, 3.2 + D);
    return 0.62;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${id}-area`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={accent} stopOpacity="0.4" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>
        {STARS.map((s, i) => (
          <circle key={i} className="ven-star" cx={s.x} cy={s.y} r={s.r} fill={FG} opacity="0.7" />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M60 ${300 - i * 60} H440`} stroke={LINE} strokeDasharray="2 5" />
        ))}
        <path d="M60 40 V300 H448" fill="none" stroke="rgb(240 222 176 / 0.25)" />
        <path className="ven-area" d={`${CURVE} V300 H60 Z`} fill={`url(#${id}-area)`} />
        <path ref={curve} d={CURVE} fill="none" stroke={LINE} strokeWidth="2" />
        <path className="ven-trail" d={CURVE} fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        {MILESTONES.map((m, i) => (
          <g key={i} className={`ven-ms ven-ms-${i}`}>
            <circle cx={m.x} cy={m.y} r="5" fill={FG} stroke={accent} strokeWidth="2" />
            {!mini && (
              <text x={m.x - 10} y={m.y - 12} textAnchor="end" fontSize="8" fill={FG} className="font-editorial" letterSpacing="1.5">
                {m.label}
              </text>
            )}
          </g>
        ))}
        <circle className="ven-burst" cx="424" cy="48" r="20" fill="none" stroke={accent} strokeWidth="2" opacity="0" />
        {/* rocket points to +x so autoRotate follows the curve */}
        <g className="ven-rocket">
          <g transform="translate(-22 -11)">
            <path className="ven-flame" d="M2 11 L-18 5 L-12 11 L-18 17 Z" fill="#d9c085" />
            <path className="ven-flame" d="M2 11 L-10 8 L-7 11 L-10 14 Z" fill="#f5ecd3" />
            <path d="M2 4 H30 Q42 11 30 18 H2 Z" fill={FG} />
            <circle cx="24" cy="11" r="3.5" fill="#e1cb97" stroke="#0b0906" strokeWidth="1.5" />
            <path d="M6 4 L0 -4 L14 4 Z M6 18 L0 26 L14 18 Z" fill={accent} />
          </g>
        </g>
        <g display={mini ? "none" : undefined}>
          <text x="72" y="62" fontSize="8" fill={MUTED} className="font-editorial" letterSpacing="2">
            FROM AN IDEA
          </text>
          <text className="ven-word font-editorial" x="72" y="86" fontSize="20" fill={FG} fontStyle="italic">
            to a venture.
          </text>
          <text x="440" y="320" textAnchor="end" fontSize="7" fill={DIM} className="font-editorial" letterSpacing="1.5">
            MONTHS →
          </text>
        </g>
      </svg>
    </div>
  );
}
