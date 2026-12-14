"use client";

import { useRef } from "react";

import { cn } from "./cn";
import { DIM, FG, LINE, LINE2, MUTED, useVisualLoop, type VisualProps, useSvgId } from "./shared";

const WIRE = "rgb(240 222 176 / 0.32)";
const BTN = { x: 96, y: 270, w: 112, h: 30 };
const OFF = { x: 150, y: -82 };
const SIGNAL = "#aa8e52";

export function UiuxVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("ux");
  const ref = useRef<HTMLDivElement>(null);

  useVisualLoop(ref, (tl) => {
    const bx = BTN.x + BTN.w / 2;
    const by = BTN.y + BTN.h / 2;
    tl.set(".ux-btn", { x: OFF.x, y: OFF.y }, 0)
      .set(".ux-cursor", { x: 440, y: 340 }, 0)
      .set(".ux-sel, .ux-polbtn", { opacity: 0 }, 0)
      .set(".ux-wipe", { attr: { width: 0 } }, 0)
      .fromTo(".ux-wire", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.8, stagger: 0.03, ease: "power2.inOut" }, 0)
      .to(".ux-cursor", { x: bx + OFF.x, y: by + OFF.y, duration: 0.8, ease: "power3.inOut" }, 0.5)
      .to(".ux-sel", { opacity: 1, duration: 0.15 }, 1.3)
      .to(".ux-arrow", { scale: 0.85, transformOrigin: "0% 0%", duration: 0.12 }, 1.35)
      .to(".ux-btn", { x: 0, y: 0, duration: 0.85, ease: "power3.inOut" }, 1.5)
      .to(".ux-cursor", { x: bx, y: by, duration: 0.85, ease: "power3.inOut" }, 1.5)
      .fromTo(".ux-guide", { opacity: 0 }, { opacity: 1, duration: 0.1, yoyo: true, repeat: 1, repeatDelay: 0.3 }, 2.1)
      .to(".ux-arrow", { scale: 1, duration: 0.12 }, 2.4)
      .to(".ux-wipe", { attr: { width: 340 }, duration: 1.1, ease: "expo.inOut" }, 2.6)
      .to(".ux-polbtn", { opacity: 1, duration: 0.3 }, 3.1)
      .to(".ux-sel", { opacity: 0, duration: 0.2 }, 3.4)
      .to(".ux-cursor", { x: 370, y: 130, duration: 0.9, ease: "power3.inOut" }, 3.5)
      .to(".ux-wipe", { attr: { width: 0 }, duration: 0.9, ease: "expo.inOut" }, 5.6)
      .to(".ux-polbtn", { opacity: 0, duration: 0.3 }, 5.6)
      .to(".ux-btn", { opacity: 0, duration: 0.3 }, 6.2)
      .set(".ux-btn", { x: OFF.x, y: OFF.y }, 6.5)
      .to(".ux-btn", { opacity: 1, duration: 0.3 }, 6.5)
      .to(".ux-cursor", { x: 440, y: 340, duration: 0.5 }, 6.3)
      .to({}, { duration: 0.2 }, 6.8);
    return 0.62;
  });

  const layout = (polished: boolean) => (
    <g>
      {/* nav */}
      <circle cx="104" cy="58" r="7" className={polished ? undefined : "ux-wire"} fill={polished ? accent : "none"} stroke={polished ? "none" : WIRE} />
      {[0, 1, 2].map((i) => (
        <rect key={i} className={polished ? undefined : "ux-wire"} x={290 + i * 34} y="55" width="26" height="6" rx="3" fill={polished ? MUTED : "none"} stroke={polished ? "none" : WIRE} />
      ))}
      {/* hero image */}
      {polished ? (
        <g>
          <rect x="96" y="76" width="288" height="104" rx="10" fill={`url(#${id}-img)`} />
          <circle cx="330" cy="110" r="18" fill="#fbf5e6" fillOpacity="0.3" />
          <path d="M96 170 l60 -46 l40 30 l36 -24 l70 46 l82 -20 v24 a10 10 0 0 1 -10 10 h-268 a10 10 0 0 1 -10 -10z" fill="#050403" fillOpacity="0.25" />
        </g>
      ) : (
        <g>
          <rect className="ux-wire" x="96" y="76" width="288" height="104" rx="10" fill="none" stroke={WIRE} />
          <path className="ux-wire" d="M96 76 L384 180 M384 76 L96 180" stroke={WIRE} strokeDasharray="4 4" />
        </g>
      )}
      {/* title + copy */}
      <rect className={polished ? undefined : "ux-wire"} x="96" y="194" width="210" height="14" rx="4" fill={polished ? FG : "none"} stroke={polished ? "none" : WIRE} />
      <rect className={polished ? undefined : "ux-wire"} x="96" y="214" width="150" height="14" rx="4" fill={polished ? FG : "none"} fillOpacity={polished ? 0.9 : undefined} stroke={polished ? "none" : WIRE} />
      <rect className={polished ? undefined : "ux-wire"} x="96" y="238" width="270" height="6" rx="3" fill={polished ? DIM : "none"} stroke={polished ? "none" : WIRE} />
      <rect className={polished ? undefined : "ux-wire"} x="96" y="250" width="220" height="6" rx="3" fill={polished ? DIM : "none"} stroke={polished ? "none" : WIRE} />
      {/* avatars */}
      {[0, 1, 2].map((i) => (
        <circle key={i} className={polished ? undefined : "ux-wire"} cx={330 + i * 18} cy="285" r="12" fill={polished ? [accent, "#e7d5a7", "#aa8e52"][i] : "#0e0c07"} stroke={polished ? "#0e0c07" : WIRE} strokeWidth={polished ? 3 : 1} />
      ))}
    </g>
  );

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${id}-img`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={accent} />
            <stop offset="1" stopColor="#5e4d2d" stopOpacity="0.8" />
          </linearGradient>
          <clipPath id={`${id}-clip`}>
            <rect className="ux-wipe" x="70" y="30" width="340" height="300" />
          </clipPath>
        </defs>
        {/* canvas chrome */}
        <rect x="8" y="16" width="464" height="328" rx="12" fill="#0b0906" stroke={LINE2} />
        <g display={mini ? "none" : undefined}>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x="22" y={44 + i * 26} width="16" height="16" rx="4" fill={i === 0 ? accent : "#18130c"} fillOpacity={i === 0 ? 0.8 : 1} />
          ))}
          <text x="424" y="44" fontSize="7" fill={MUTED} className="font-editorial" textAnchor="middle">
            Design
          </text>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="420" y={58 + i * 18} width={36 - (i % 2) * 10} height="6" rx="3" fill="#1a150d" />
          ))}
        </g>
        {/* artboard */}
        <rect x="70" y="30" width="340" height="300" rx="10" fill="#0e0c07" stroke={LINE} />
        {layout(false)}
        <g clipPath={`url(#${id}-clip)`}>
          <rect x="70" y="30" width="340" height="300" rx="10" fill="#100d08" />
          {layout(true)}
        </g>
        {/* guides */}
        <g className="ux-guide" opacity="0">
          <path d={`M96 30 V330 M70 ${BTN.y} H410`} stroke="#b8493f" strokeWidth="1" />
        </g>
        {/* draggable button */}
        <g className="ux-btn">
          <rect x={BTN.x} y={BTN.y} width={BTN.w} height={BTN.h} rx="15" fill="#0e0c07" stroke={WIRE} />
          <rect className="ux-polbtn" x={BTN.x} y={BTN.y} width={BTN.w} height={BTN.h} rx="15" fill={accent} />
          <text x={BTN.x + BTN.w / 2} y={BTN.y + 19} textAnchor="middle" fontSize="10" fontWeight="600" fill={FG} className="font-sans">
            Get started
          </text>
          <g className="ux-sel">
            <rect x={BTN.x - 3} y={BTN.y - 3} width={BTN.w + 6} height={BTN.h + 6} fill="none" stroke={SIGNAL} strokeWidth="1.2" />
            {[
              [BTN.x - 3, BTN.y - 3],
              [BTN.x + BTN.w + 3, BTN.y - 3],
              [BTN.x - 3, BTN.y + BTN.h + 3],
              [BTN.x + BTN.w + 3, BTN.y + BTN.h + 3],
            ].map(([x, y], i) => (
              <rect key={i} x={x - 3} y={y - 3} width="6" height="6" fill="#fbf5e6" stroke={SIGNAL} />
            ))}
            <rect x={BTN.x + BTN.w / 2 - 30} y={BTN.y + BTN.h + 8} width="60" height="13" rx="3" fill={SIGNAL} />
            <text x={BTN.x + BTN.w / 2} y={BTN.y + BTN.h + 17.5} textAnchor="middle" fontSize="7" fill="#fbf5e6" className="font-editorial">
              112 × 30
            </text>
          </g>
        </g>
        {/* cursor */}
        <g className="ux-cursor">
          <g className="ux-arrow">
            <path d="M0 0 L0 20 L5.5 15 L9.5 23.5 L13 22 L9 13.8 L16 13.5 Z" fill="#fbf5e6" stroke="#050403" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
          <g display={mini ? "none" : undefined}>
            <rect x="16" y="22" width="52" height="15" rx="7.5" fill={accent} />
            <text x="42" y="32.5" textAnchor="middle" fontSize="8" fill="#050403" className="font-sans" fontWeight="600">
              designer
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
