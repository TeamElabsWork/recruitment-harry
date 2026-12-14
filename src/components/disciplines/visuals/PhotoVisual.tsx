"use client";

import { useRef } from "react";

import { cn } from "./cn";
import { FG, LINE2, MUTED, r2, useVisualLoop, type VisualProps, useSvgId } from "./shared";

const CX = 240;
const CY = 172;
const R = 96;
const N = 7;
const FOCUS = ["∞", "10", "5", "3", "2", "1.5", "1", "0.7"];

export function PhotoVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("cam");
  const ref = useRef<HTMLDivElement>(null);
  const fstop = useRef<SVGTextElement>(null);

  useVisualLoop(ref, (tl) => {
    const f = (s: string) => () => {
      if (fstop.current) fstop.current.textContent = s;
    };
    const iris = (r: number, at: number, d = 0.7, rot = 0) =>
      tl.to(".cam-blade", { y: -r, duration: d, ease: "expo.inOut" }, at).to(".cam-blades", { rotation: rot, svgOrigin: `${CX} ${CY}`, duration: d, ease: "expo.inOut" }, at);

    tl.set(".cam-blade", { y: -R + 4 }, 0).set(".cam-blades", { rotation: 0, svgOrigin: `${CX} ${CY}` }, 0);
    tl.to(".cam-focus", { rotation: 60, svgOrigin: `${CX} ${CY}`, duration: 1.2, ease: "power3.inOut" }, 0.2)
      .fromTo(".cam-af", { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "expo", transformOrigin: "50% 50%" }, 0.9)
      .to(".cam-af rect", { stroke: accent, duration: 0.1 }, 1.4);
    iris(52, 1.6, 0.8, 18).call(f("f/5.6"), undefined, 1.8);
    iris(24, 2.8, 0.7, 34).call(f("f/16"), undefined, 3);
    // shutter
    iris(0, 3.8, 0.12, 40)
      .fromTo(".cam-flash", { opacity: 0 }, { opacity: 0.85, duration: 0.06 }, 3.92)
      .to(".cam-flash", { opacity: 0, duration: 0.5, ease: "power2.out" }, 3.98)
      .fromTo(".cam-shot", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.3, transformOrigin: "50% 50%" }, 4)
      .to(".cam-shot", { opacity: 0, duration: 0.4 }, 5);
    iris(R - 4, 4.3, 1, 0).call(f("f/1.8"), undefined, 4.6);
    tl.to(".cam-focus", { rotation: 0, svgOrigin: `${CX} ${CY}`, duration: 1.2, ease: "power3.inOut" }, 5)
      .to(".cam-af", { opacity: 0, duration: 0.3 }, 5.2)
      .to(".cam-af rect", { stroke: FG, duration: 0.1 }, 5.5)
      .to({}, { duration: 0.3 }, 6.2);
    return 0.5;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <clipPath id={`${id}-lens`}>
            <circle cx={CX} cy={CY} r={R} />
          </clipPath>
          <linearGradient id={`${id}-blade`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#271f13" />
            <stop offset="0.6" stopColor="#130f0a" />
            <stop offset="1" stopColor="#0c0a06" />
          </linearGradient>
          <radialGradient id={`${id}-glass`} cx="0.4" cy="0.35">
            <stop offset="0" stopColor={accent} stopOpacity="0.55" />
            <stop offset="0.5" stopColor="#5e4d2d" stopOpacity="0.25" />
            <stop offset="1" stopColor="#050403" stopOpacity="0.9" />
          </radialGradient>
        </defs>

        {/* viewfinder corners */}
        {[
          [24, 24, 1, 1],
          [456, 24, -1, 1],
          [24, 336, 1, -1],
          [456, 336, -1, -1],
        ].map(([x, y, sx, sy], i) => (
          <path key={i} d={`M${x} ${y + sy * 22} V${y} H${x + sx * 22}`} fill="none" stroke={FG} strokeOpacity="0.5" strokeWidth="1.5" />
        ))}

        {/* barrel + focus ring */}
        <circle cx={CX} cy={CY} r="148" fill="#0c0a06" stroke={LINE2} />
        <g className="cam-focus">
          <circle cx={CX} cy={CY} r="134" fill="none" stroke="#1a150d" strokeWidth="18" />
          {Array.from({ length: 72 }, (_, i) => {
            const a = (i / 72) * Math.PI * 2;
            const r1 = 126;
            const r2_ = i % 6 === 0 ? 140 : 134;
            return (
              <line
                key={i}
                x1={r2(CX + Math.cos(a) * r1)}
                y1={r2(CY + Math.sin(a) * r1)}
                x2={r2(CX + Math.cos(a) * r2_)}
                y2={r2(CY + Math.sin(a) * r2_)}
                stroke={i % 6 === 0 ? FG : "#372c1a"}
                strokeOpacity={i % 6 === 0 ? 0.6 : 1}
              />
            );
          })}
          {!mini &&
            FOCUS.map((t, i) => {
              const a = (-90 - 70 + i * 20) * (Math.PI / 180);
              return (
                <text key={t} x={r2(CX + Math.cos(a) * 158)} y={r2(CY + Math.sin(a) * 158 + 3)} textAnchor="middle" fontSize="8" fill={i === 0 ? accent : MUTED} className="font-editorial">
                  {t}
                </text>
              );
            })}
        </g>
        <circle cx={CX} cy={CY} r={R + 12} fill="#080705" stroke="#271f13" strokeWidth="2" />
        {/* glass + iris */}
        <circle cx={CX} cy={CY} r={R} fill={`url(#${id}-glass)`} />
        <circle cx={CX - 30} cy={CY - 34} r="14" fill="#fbf5e6" fillOpacity="0.12" />
        <g clipPath={`url(#${id}-lens)`}>
          <g className="cam-blades">
            {Array.from({ length: N }, (_, i) => (
              <g key={i} transform={`rotate(${r2((i * 360) / N)} ${CX} ${CY})`}>
                <rect
                  className="cam-blade"
                  x={CX - R * 1.6}
                  y={CY - R * 2.2}
                  width={R * 3.2}
                  height={R * 2.2}
                  fill={`url(#${id}-blade)`}
                  stroke="#050403"
                  strokeOpacity="0.8"
                  strokeWidth="1.5"
                  transform={`translate(0 ${-R + 4})`}
                />
              </g>
            ))}
          </g>
        </g>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#050403" strokeWidth="3" />

        {/* AF box */}
        <g className="cam-af" opacity="0">
          <rect x={CX - 18} y={CY - 18} width="36" height="36" fill="none" stroke={FG} strokeWidth="1.5" strokeDasharray="10 16" strokeDashoffset="5" />
        </g>
        <g display={mini ? "none" : undefined}>
          <text x="36" y="326" fontSize="10" fill={FG} className="font-editorial">
            1/250
          </text>
          <text ref={fstop} x="96" y="326" fontSize="10" fill={accent} className="font-editorial">
            f/1.8
          </text>
          <text x="150" y="326" fontSize="10" fill={FG} className="font-editorial">
            ISO 200
          </text>
          <g className="cam-shot" opacity="0">
            <circle cx="410" cy="44" r="5" fill="#b8493f" />
            <text x="400" y="48" textAnchor="end" fontSize="9" fill={FG} className="font-editorial">
              IMG_0427
            </text>
          </g>
        </g>
        <rect className="cam-flash" x="0" y="0" width="480" height="360" fill="#fbf5e6" opacity="0" />
      </svg>
    </div>
  );
}
