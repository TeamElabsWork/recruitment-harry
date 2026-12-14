"use client";

import { useRef } from "react";
import { gsap } from "./gsap";
import { cn } from "./cn";
import { FG, LINE2, MUTED, r2, useVisualLoop, type VisualProps } from "./shared";

const HUB = { x: 316, y: 180 };
const G1 = Array.from({ length: 5 }, (_, i) => {
  const a = ((i / 5) * 360 - 90) * (Math.PI / 180);
  return { x: r2(HUB.x + Math.cos(a) * 62), y: r2(HUB.y + Math.sin(a) * 62), a };
});
const G2 = G1.flatMap((p, i) =>
  [-0.32, 0.32].map((d) => ({
    x: r2(HUB.x + Math.cos(p.a + d) * 122),
    y: r2(HUB.y + Math.sin(p.a + d) * 122),
    parent: i,
  })),
);

export function MarketingVisual({ accent, mini, className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);

  useVisualLoop(ref, (tl, also) => {
    also(
      gsap.fromTo(
        ".mkt-wave",
        { scale: 0.4, opacity: 0.9, transformOrigin: "0% 50%" },
        { scale: 2.6, opacity: 0, duration: 1.8, ease: "power1.out", stagger: { each: 0.45, repeat: -1 }, transformOrigin: "0% 50%" },
      ),
    );
    also(gsap.to(".mkt-horn", { rotation: -4, svgOrigin: "92 200", duration: 0.45, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    tl.set(".mkt-n1, .mkt-n2", { scale: 0, transformOrigin: "50% 50%" }, 0)
      .set(".mkt-e", { drawSVG: "0%" }, 0)
      .fromTo(".mkt-hub", { scale: 0.6 }, { scale: 1, duration: 0.5, ease: "back.out(3)", transformOrigin: "50% 50%" }, 0.1)
      .to(".mkt-e1", { drawSVG: "100%", duration: 0.4, stagger: 0.08 }, 0.4)
      .to(".mkt-n1", { scale: 1, duration: 0.4, stagger: 0.08, ease: "back.out(3)" }, 0.7)
      .to(".mkt-e2", { drawSVG: "100%", duration: 0.4, stagger: 0.05 }, 1.3)
      .to(".mkt-n2", { scale: 1, duration: 0.35, stagger: 0.05, ease: "back.out(3)" }, 1.6)
      .fromTo(".mkt-word", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, 2.2)
      .to(".mkt-word", { opacity: 0, duration: 0.5 }, 5.2)
      .to(".mkt-n2", { fill: accent, duration: 0.2, stagger: { each: 0.06, from: "random" } }, 2.8)
      .to(".mkt-n1, .mkt-n2, .mkt-e", { opacity: 0, duration: 0.5 }, 5.2)
      .set(".mkt-n1, .mkt-n2, .mkt-e", { opacity: 1 }, 5.8)
      .set(".mkt-n2", { fill: "#282013" }, 5.8)
      .to({}, { duration: 0.1 }, 5.8);
    return 0.6;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        {/* waves */}
        {[0, 1, 2, 3].map((i) => (
          <path key={i} className="mkt-wave" d="M176 136 a 60 50 0 0 1 0 100" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" opacity="0" />
        ))}
        {/* megaphone */}
        <g className="mkt-horn">
          <rect x="84" y="196" width="16" height="44" rx="6" fill="#1a150d" stroke={LINE2} />
          <path d="M56 166 H106 L176 132 V240 L106 206 H56 Z" fill="#130f0a" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="176" cy="186" rx="10" ry="54" fill="#0b0906" stroke={accent} strokeWidth="2" />
          <rect x="44" y="170" width="14" height="32" rx="4" fill={accent} />
          <path d="M116 176 L156 158 M116 196 L156 214" stroke={accent} strokeOpacity="0.4" />
        </g>
        {/* network */}
        {G1.map((p, i) => (
          <line key={`e1${i}`} className="mkt-e mkt-e1" x1={HUB.x} y1={HUB.y} x2={p.x} y2={p.y} stroke={accent} strokeOpacity="0.55" />
        ))}
        {G2.map((p, i) => (
          <line key={`e2${i}`} className="mkt-e mkt-e2" x1={G1[p.parent].x} y1={G1[p.parent].y} x2={p.x} y2={p.y} stroke={accent} strokeOpacity="0.35" />
        ))}
        {G1.map((p, i) => (
          <circle key={`n1${i}`} className="mkt-n1" cx={p.x} cy={p.y} r="9" fill="#130f0a" stroke={accent} strokeWidth="2" />
        ))}
        {G2.map((p, i) => (
          <circle key={`n2${i}`} className="mkt-n2" cx={p.x} cy={p.y} r="6" fill="#282013" />
        ))}
        <g className="mkt-hub">
          <circle cx={HUB.x} cy={HUB.y} r="22" fill={accent} />
          <text x={HUB.x} y={HUB.y + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#050403" className="font-display">
            E
          </text>
        </g>
        <text x="40" y="300" fontSize="8" fill={MUTED} className="font-editorial" letterSpacing="2" display={mini ? "none" : undefined}>
          FROM ONE VOICE
        </text>
        <text className="mkt-word font-editorial" x="40" y={mini ? 320 : 332} fontSize={mini ? 34 : 30} fill={FG} fontStyle="italic">
          to many.
        </text>
      </svg>
    </div>
  );
}
