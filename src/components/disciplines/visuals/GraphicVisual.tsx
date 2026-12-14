"use client";

import { useRef } from "react";

import { cn } from "./cn";
import { FG, LINE, LINE2, MUTED, useVisualLoop, type VisualProps, useSvgId } from "./shared";

const BLOB = "M240 56 C 320 70, 352 150, 320 214 C 296 262, 222 278, 178 240 C 140 206, 150 140, 186 100 C 202 82, 220 64, 240 56 Z";
const VEIN = "M176 236 C 220 206, 250 160, 300 108";
const ANCHORS = [
  { p: [240, 56], h: [[220, 64], [320, 70]] },
  { p: [320, 214], h: [[352, 150], [296, 262]] },
  { p: [178, 240], h: [[222, 278], [140, 206]] },
  { p: [186, 100], h: [[150, 140], [202, 82]] },
];

export function GraphicVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("gfx");
  const ref = useRef<HTMLDivElement>(null);
  const blob = useRef<SVGPathElement>(null);
  const hex = useRef<SVGTextElement>(null);
  const SWATCHES = [accent, "#e7d5a7", "#e1cb97", "#bfa363", FG];

  useVisualLoop(ref, (tl) => {
    const path = blob.current;
    if (!path) return;
    const D = 2.4;
    tl.set(".gfx-stroke", { drawSVG: "0%" }, 0)
      .set(".gfx-fill", { opacity: 0, fill: SWATCHES[0] }, 0)
      .set(".gfx-cut", { opacity: 0 }, 0)
      .set(".gfx-anchor, .gfx-handle", { opacity: 0 }, 0)
      .set(".gfx-pen", { opacity: 1 }, 0)
      .to(".gfx-stroke-blob", { drawSVG: "100%", duration: D, ease: "none" }, 0.2)
      .to(".gfx-pen", { motionPath: { path, align: path, alignOrigin: [0.5, 1] }, duration: D, ease: "none" }, 0.2);
    ANCHORS.forEach((_, i) => {
      const at = 0.2 + (i / 4) * D;
      tl.fromTo(`.gfx-anchor-${i}`, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.2, transformOrigin: "50% 50%", ease: "back.out(3)" }, at)
        .fromTo(`.gfx-handle-${i}`, { opacity: 0 }, { opacity: 1, duration: 0.15 }, at)
        .to(`.gfx-handle-${i}`, { opacity: 0, duration: 0.3 }, at + 0.7);
    });
    tl.to(".gfx-pen", { opacity: 0, duration: 0.2 }, 0.2 + D)
      .to(".gfx-stroke-vein", { drawSVG: "100%", duration: 0.5, ease: "power2.inOut" }, 0.3 + D)
      .to(".gfx-fill, .gfx-cut", { opacity: 1, duration: 0.5 }, 0.6 + D)
      .to(".gfx-anchor", { opacity: 0, duration: 0.3 }, 0.9 + D);
    [1, 2, 3, 0].forEach((s, k) => {
      const at = 1.6 + D + k * 0.75;
      tl.to(".gfx-ring", { x: s * 44, duration: 0.4, ease: "expo.inOut" }, at)
        .to(".gfx-fill", { fill: SWATCHES[s], duration: 0.4 }, at + 0.1)
        .call(
          () => {
            if (hex.current) hex.current.textContent = SWATCHES[s].toUpperCase();
          },
          undefined,
          at + 0.1,
        );
    });
    tl.to(".gfx-fill, .gfx-cut, .gfx-stroke", { opacity: 0, duration: 0.4 }, 5.2 + D)
      .set(".gfx-stroke", { opacity: 1, drawSVG: "0%" }, 5.6 + D)
      .to({}, { duration: 0.2 }, 5.6 + D);
    return 0.6;
  }, [accent]);

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0 H0 V20" fill="none" stroke="rgb(240 222 176 / 0.05)" />
          </pattern>
        </defs>
        <rect x="16" y="20" width="448" height="320" rx="12" fill={`url(#${id}-grid)`} stroke={LINE2} />
        {/* fill layer */}
        <path className="gfx-fill" d={BLOB} fill={accent} opacity="0" />
        <path className="gfx-cut" d={VEIN} fill="none" stroke="#0b0906" strokeWidth="10" strokeLinecap="round" opacity="0" />
        {/* outline */}
        <path ref={blob} className="gfx-stroke gfx-stroke-blob" d={BLOB} fill="none" stroke={FG} strokeWidth="1.5" />
        <path className="gfx-stroke gfx-stroke-vein" d={VEIN} fill="none" stroke={FG} strokeWidth="1.5" />
        {/* anchors + handles */}
        {ANCHORS.map((a, i) => (
          <g key={i}>
            <g className={`gfx-handle gfx-handle-${i}`} opacity="0">
              {a.h.map(([x, y], k) => (
                <g key={k}>
                  <line x1={a.p[0]} y1={a.p[1]} x2={x} y2={y} stroke="#aa8e52" />
                  <circle cx={x} cy={y} r="3.5" fill="#0b0906" stroke="#aa8e52" />
                </g>
              ))}
            </g>
            <rect className={`gfx-anchor gfx-anchor-${i}`} x={a.p[0] - 4} y={a.p[1] - 4} width="8" height="8" fill="#fbf5e6" stroke="#aa8e52" opacity="0" />
          </g>
        ))}
        {/* pen tool */}
        <g className="gfx-pen">
          <g transform="translate(-8 -24)">
            <path d="M8 24 L1 10 L8 0 L15 10 Z" fill="#0b0906" stroke="#fbf5e6" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M8 24 V12" stroke="#fbf5e6" strokeWidth="1.2" />
            <circle cx="8" cy="11" r="1.6" fill="#fbf5e6" />
          </g>
        </g>
        {/* swatches */}
        <rect x="140" y="296" width="230" height="32" rx="16" fill="#0d0b07" stroke={LINE} />
        {SWATCHES.map((c, i) => (
          <circle key={i} cx={162 + i * 44} cy="312" r="9" fill={c} />
        ))}
        <circle className="gfx-ring" cx="162" cy="312" r="13" fill="none" stroke="#fbf5e6" strokeWidth="1.5" />
        <g display={mini ? "none" : undefined}>
          <text x="36" y="44" fontSize="8" fill={MUTED} className="font-editorial" letterSpacing="1.5">
            logo_v3.ai · 400%
          </text>
          <text ref={hex} x="444" y="44" textAnchor="end" fontSize="9" fill={FG} className="font-editorial">
            {accent.toUpperCase()}
          </text>
        </g>
      </svg>
    </div>
  );
}
