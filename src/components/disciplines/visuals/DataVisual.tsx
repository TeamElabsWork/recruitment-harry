"use client";

import { useRef } from "react";
import { cn } from "./cn";
import { DIM, FG, LINE, MUTED, r2, useVisualLoop, type VisualProps } from "./shared";

const BASE = 300;
const VALUES = [0.32, 0.48, 0.41, 0.62, 0.55, 0.78, 0.7, 0.9];
const SCATTER = [
  [0.08, 0.18, 9],
  [0.2, 0.3, 14],
  [0.33, 0.26, 7],
  [0.45, 0.5, 16],
  [0.55, 0.44, 10],
  [0.66, 0.66, 12],
  [0.8, 0.62, 8],
  [0.92, 0.86, 15],
];
const PX = (t: number) => 70 + t * 360;
const PY = (t: number) => BASE - t * 230;
const cx = (i: number) => 88 + i * 46;
const bar = (i: number) => ({ x: cx(i) - 14, y: PY(VALUES[i]), width: 28, height: r2(BASE - PY(VALUES[i])), rx: 4 });
const dot = (i: number) => ({ x: cx(i) - 5, y: PY(VALUES[i]) - 5, width: 10, height: 10, rx: 5 });
const sct = (i: number) => {
  const [x, y, s] = SCATTER[i];
  return { x: r2(PX(x) - s / 2), y: r2(PY(y) - s / 2), width: s, height: s, rx: s / 2 };
};
const LINE_D = "M" + VALUES.map((_, i) => `${cx(i)} ${r2(PY(VALUES[i]))}`).join(" L");
const MODES = ["BAR · members / month", "LINE · growth trend", "SCATTER · r = 0.94"];

export function DataVisual({ accent, mini, className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const label = useRef<SVGTextElement>(null);

  useVisualLoop(ref, (tl) => {
    const mode = (m: number) => () => {
      if (label.current) label.current.textContent = MODES[m];
    };
    type Box = ReturnType<typeof bar>;
    const attrs = (fn: (i: number) => Box) => ({
      x: (i: number) => fn(i).x,
      y: (i: number) => fn(i).y,
      width: (i: number) => fn(i).width,
      height: (i: number) => fn(i).height,
      rx: (i: number) => fn(i).rx,
    });
    const to = (fn: (i: number) => Box, at: number, d = 0.7) =>
      tl.to(".dat-pt", { attr: attrs(fn), duration: d, ease: "expo.inOut", stagger: 0.04 }, at);

    tl.set(".dat-pt", { attr: attrs((i) => ({ ...bar(i), y: BASE, height: 0 })) }, 0)
      .set(".dat-line, .dat-trend", { drawSVG: "0%" }, 0)
      .call(mode(0), undefined, 0);
    to(bar, 0.1, 0.8);
    to(dot, 1.8);
    tl.to(".dat-line", { drawSVG: "100%", opacity: 1, duration: 0.8, ease: "power2.inOut" }, 2.1).call(mode(1), undefined, 1.8);
    tl.to(".dat-line", { opacity: 0, duration: 0.3 }, 3.7);
    to(sct, 3.7, 0.9);
    tl.to(".dat-pt", { fillOpacity: 0.55, duration: 0.4 }, 3.9)
      .to(".dat-trend", { drawSVG: "100%", duration: 0.7, ease: "power2.out" }, 4.5)
      .call(mode(2), undefined, 3.7)
      .to(".dat-trend", { opacity: 0, duration: 0.3 }, 6)
      .to(".dat-pt", { fillOpacity: 1, duration: 0.3 }, 6);
    to(bar, 6.1, 0.8);
    tl.call(mode(0), undefined, 6.1);
    to((i) => ({ ...bar(i), y: BASE, height: 0 }), 7.6, 0.5);
    tl.to({}, { duration: 0.2 }, 8.4);
    return 0.36;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <path d={`M60 ${PY(t)} H440`} stroke={LINE} strokeDasharray={t ? "2 4" : undefined} />
            {!mini && (
              <text x="52" y={PY(t) + 3} textAnchor="end" fontSize="7" fill={DIM} className="font-editorial">
                {Math.round(t * 100)}
              </text>
            )}
          </g>
        ))}
        <path d={`M60 50 V${BASE} H440`} fill="none" stroke="rgb(240 222 176 / 0.25)" />
        <path className="dat-trend" d={`M${PX(0)} ${PY(0.12)} L${PX(1)} ${PY(0.9)}`} stroke={FG} strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="5 4" />
        <path className="dat-line" d={LINE_D} fill="none" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
        {VALUES.map((_, i) => {
          const b = bar(i);
          return <rect key={i} className="dat-pt" x={b.x} y={b.y} width={b.width} height={b.height} rx={b.rx} fill={accent} opacity={r2(0.4 + i * 0.085)} />;
        })}
        <rect x="60" y="20" width="10" height="10" rx="2" fill={accent} />
        <text ref={label} x="78" y="29" fontSize="10" fill={FG} className="font-editorial" letterSpacing="1">
          {MODES[0]}
        </text>
        {!mini && (
          <text x="440" y="324" textAnchor="end" fontSize="7" fill={MUTED} className="font-editorial" letterSpacing="1.5">
            JAN - AUG
          </text>
        )}
      </svg>
    </div>
  );
}
