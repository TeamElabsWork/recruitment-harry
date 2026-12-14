"use client";

import { useRef } from "react";
import { cn } from "./cn";
import { DIM, FG, LINE, LINE2, MUTED, PANEL, seeded, useVisualLoop, type VisualProps, BLINK } from "./shared";

const BOXES = [
  { x: 192, y: 56, w: 256, h: 18, tag: "<nav>", fill: "panel" },
  { x: 192, y: 86, w: 170, h: 22, tag: "<h1>", fill: "fg" },
  { x: 192, y: 114, w: 130, h: 8, tag: "<p>", fill: "muted" },
  { x: 192, y: 132, w: 60, h: 16, tag: "<button>", fill: "accent" },
  { x: 376, y: 86, w: 72, h: 62, tag: "<img>", fill: "img" },
  { x: 192, y: 162, w: 80, h: 76, tag: "<article>", fill: "panel" },
  { x: 280, y: 162, w: 80, h: 76, tag: "<article>", fill: "panel" },
  { x: 368, y: 162, w: 80, h: 76, tag: "<article>", fill: "panel" },
  { x: 192, y: 250, w: 256, h: 44, tag: "<section>", fill: "panel" },
  { x: 192, y: 304, w: 256, h: 22, tag: "<footer>", fill: "line" },
] as const;

const TOKEN_COLORS = ["#c5a968", "#d6bc80", "#f4ead0", "#e7d5a7", "#ad9154"];

function codeLines() {
  const rnd = seeded(7);
  return BOXES.map((_, i) => {
    let x = 30 + (i > 0 && i < 9 ? 8 : 0) + (i > 4 && i < 8 ? 8 : 0);
    const tokens: { x: number; w: number; c: string }[] = [];
    const n = 2 + Math.floor(rnd() * 3);
    for (let t = 0; t < n; t++) {
      const w = 10 + Math.floor(rnd() * 26);
      if (x + w > 172) break;
      tokens.push({ x, w, c: TOKEN_COLORS[(i + t) % TOKEN_COLORS.length] });
      x += w + 4;
    }
    return tokens;
  });
}
const LINES = codeLines();

export function WebVisual({ accent, mini, className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);

  useVisualLoop(ref, (tl) => {
    const rnd = seeded(11);
    tl.set(".web-box", { opacity: 0 })
      .set(".web-tok", { scaleX: 0 })
      .set(".web-out", { opacity: 0 });
    BOXES.forEach((_, i) => {
      const at = 0.2 + i * 0.32;
      tl.to(`.web-line-${i} .web-tok`, { scaleX: 1, duration: 0.18, stagger: 0.05, ease: "none" }, at)
        .to(".web-caret", { y: i * 16, duration: 0.12, ease: "power2.out" }, at)
        .fromTo(
          `.web-box-${i}`,
          { opacity: 0, x: (rnd() - 0.5) * 120, y: (rnd() - 0.3) * 90, rotation: (rnd() - 0.5) * 40, scale: 0.6 },
          { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, duration: 0.55, ease: "back.out(1.6)", transformOrigin: "50% 50%" },
          at + 0.12,
        )
        .fromTo(`.web-out-${i}`, { opacity: 1 }, { opacity: 0, duration: 0.6 }, at + 0.55);
    });
    const end = 0.2 + BOXES.length * 0.32 + 1.6;
    tl.to(".web-box", { opacity: 0, y: 8, duration: 0.4, stagger: 0.02, ease: "power2.in" }, end)
      .to(".web-tok", { scaleX: 0, duration: 0.3, ease: "power2.in" }, end)
      .to(".web-caret", { y: 0, duration: 0.3 }, end + 0.3)
      .to({}, { duration: 0.4 });
    return 0.72;
  });

  const fillOf = (f: string) =>
    f === "accent" ? accent : f === "fg" ? FG : f === "muted" ? DIM : f === "line" ? "#19140d" : f === "img" ? accent : PANEL;

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <rect x="20" y="20" width="440" height="320" rx="12" fill="#0c0a07" stroke={LINE2} />
        <path d="M20 44 H460" stroke={LINE} />
        {["#7d6636", "#b89b59", "#d9bf7f"].map((c, i) => (
          <circle key={c} cx={36 + i * 13} cy="32" r="4" fill={c} opacity="0.85" />
        ))}
        <rect x="150" y="25" width="180" height="14" rx="7" fill="#14100a" stroke={LINE} />
        {!mini && (
          <text x="240" y="35" textAnchor="middle" fontSize="8" fill={MUTED} className="font-editorial">
            localhost:3000
          </text>
        )}
        {/* code pane */}
        <rect x="20" y="44" width="160" height="296" fill="#0a0906" />
        <path d="M180 44 V340" stroke={LINE} />
        {LINES.map((tokens, i) => (
          <g key={i} className={`web-line-${i}`}>
            {!mini && (
              <text x="24" y={66 + i * 16} fontSize="6" fill={DIM} className="font-editorial">
                {i + 1}
              </text>
            )}
            {tokens.map((t, k) => (
              <rect
                key={k}
                className="web-tok"
                x={t.x}
                y={60 + i * 16}
                width={t.w}
                height="6"
                rx="2"
                fill={t.c}
                fillOpacity="0.8"
                style={{ transformBox: "fill-box", transformOrigin: "0% 50%" }}
              />
            ))}
          </g>
        ))}
        <rect className={`web-caret ${BLINK}`} x="28" y="58" width="2" height="10" fill={accent} />

        {/* viewport */}
        {BOXES.map((b, i) => (
          <g key={i}>
            <g className={`web-box web-box-${i}`} style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}>
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={b.fill === "fg" || b.fill === "muted" ? 3 : 5}
                fill={fillOf(b.fill)}
                fillOpacity={b.fill === "img" ? 0.25 : b.fill === "fg" ? 0.9 : 1}
                stroke={b.fill === "panel" ? LINE2 : "none"}
              />
              {b.fill === "img" && (
                <path d={`M${b.x + 8} ${b.y + b.h - 8} l18 -22 l12 14 l10 -10 l16 18 z`} fill={accent} fillOpacity="0.7" />
              )}
              {b.tag === "<article>" && (
                <>
                  <rect x={b.x + 8} y={b.y + 8} width="22" height="22" rx="6" fill={accent} fillOpacity="0.35" />
                  <rect x={b.x + 8} y={b.y + 40} width={b.w - 20} height="5" rx="2" fill={FG} fillOpacity="0.6" />
                  <rect x={b.x + 8} y={b.y + 52} width={b.w - 32} height="4" rx="2" fill={DIM} />
                  <rect x={b.x + 8} y={b.y + 61} width={b.w - 40} height="4" rx="2" fill={DIM} />
                </>
              )}
              {b.tag === "<nav>" && (
                <>
                  <rect x={b.x + 8} y={b.y + 6} width="18" height="6" rx="2" fill={accent} />
                  {[0, 1, 2].map((k) => (
                    <rect key={k} x={b.x + 160 + k * 30} y={b.y + 7} width="22" height="4" rx="2" fill={MUTED} />
                  ))}
                </>
              )}
              {b.tag === "<section>" && (
                <>
                  <rect x={b.x + 10} y={b.y + 10} width="90" height="6" rx="2" fill={FG} fillOpacity="0.6" />
                  <rect x={b.x + 10} y={b.y + 24} width="150" height="4" rx="2" fill={DIM} />
                  <rect x={b.x + 196} y={b.y + 12} width="48" height="20" rx="10" fill="none" stroke={accent} />
                </>
              )}
            </g>
            <g className={`web-out web-out-${i}`} opacity="0">
              <rect x={b.x - 2} y={b.y - 2} width={b.w + 4} height={b.h + 4} rx="4" fill={accent} fillOpacity="0.08" stroke={accent} strokeDasharray="3 2" />
              {!mini && (
                <>
                  <rect x={b.x - 2} y={b.y - 13} width={b.tag.length * 5 + 8} height="11" rx="2" fill={accent} />
                  <text x={b.x + 2} y={b.y - 5} fontSize="7" fill="#050403" className="font-editorial">
                    {b.tag}
                  </text>
                </>
              )}
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
