"use client";

import { useInView } from "./InkWrite";

// The E Labs lightbulb, traced in stars: glass, neck, base, the circuit
// inside, and loose stars for the rays.
const STARS: [number, number, number][] = [
  [200, 40, 2.6], // 0 crown of the glass
  [240, 50, 1.6],
  [262, 85, 2.0],
  [255, 125, 1.6],
  [232, 160, 1.8],
  [228, 190, 1.6], // 5 neck right
  [172, 190, 1.6], // 6 neck left
  [168, 160, 1.8],
  [145, 125, 1.6],
  [138, 85, 2.0],
  [160, 50, 1.6], // 10
  [180, 208, 1.4], // 11 base
  [220, 208, 1.4],
  [200, 226, 2.2], // 13 base tip
  [200, 150, 1.2], // 14 circuit trunk
  [216, 112, 2.0], // 15 circuit node
  [182, 124, 1.6], // 16 circuit node
  [200, 10, 2.2], // 17 rays
  [138, 26, 1.8],
  [262, 26, 1.8],
  [100, 80, 1.6],
  [300, 80, 1.6],
  [112, 150, 1.4],
  [288, 150, 1.4],
];
const LINES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 7], [7, 8], [8, 9], [9, 10], [10, 0],
  [5, 12], [6, 11], [11, 13], [12, 13],
  [5, 14], [14, 15], [14, 16],
];

/** Background for the footer: a moonlit sky whose stars draw the E Labs lightbulb when it comes into view. */
export function NightSky() {
  const ref = useInView<HTMLDivElement>("constellation-on", 0.2);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="night-sky absolute inset-0 opacity-70" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,rgba(40,70,58,0.35),transparent_55%)]" />
      {/* Crescent moon */}
      <div className="absolute right-[3%] top-10 h-16 w-16 rounded-full shadow-[0_0_80px_10px_rgba(240,220,166,0.12)]" style={{ background: "radial-gradient(circle at 34% 40%, #f6ecd0 0 48%, transparent 49%)", maskImage: "radial-gradient(circle at 60% 34%, transparent 0 44%, #000 45%)", WebkitMaskImage: "radial-gradient(circle at 60% 34%, transparent 0 44%, #000 45%)" }} />
      <svg viewBox="0 0 400 300" className="absolute right-[4%] top-6 h-[220px] opacity-50 sm:h-[300px] md:right-[10%]">
        {LINES.map(([a, b], i) => (
          <line
            key={i}
            x1={STARS[a][0]}
            y1={STARS[a][1]}
            x2={STARS[b][0]}
            y2={STARS[b][1]}
            pathLength={1}
            className="constellation-line"
            stroke="rgba(247,170,90,0.45)"
            strokeWidth="0.7"
            style={{ transitionDelay: `${0.3 + i * 0.16}s` }}
          />
        ))}
        {STARS.map(([x, y, r], i) => (
          <g key={i} className="star-twinkle" style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box", animationDelay: `${-i * 0.47}s` }}>
            <circle cx={x} cy={y} r={r * 3.2} fill="rgba(240,220,166,0.12)" />
            <circle cx={x} cy={y} r={r * 0.9} fill="#fff6dc" />
          </g>
        ))}
      </svg>
    </div>
  );
}
