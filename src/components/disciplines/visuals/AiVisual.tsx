"use client";

import { useRef } from "react";
import { cn } from "./cn";
import { FG, LINE, MUTED, r2, seeded, useVisualLoop, type VisualProps } from "./shared";

const LAYERS = [4, 6, 6, 3];
const XS = [64, 182, 300, 412];
const GAP = 44;

const nodes = LAYERS.map((n, l) => Array.from({ length: n }, (_, i) => ({ x: XS[l], y: 180 + (i - (n - 1) / 2) * GAP })));
const edges = (() => {
  const rnd = seeded(5);
  const out: { l: number; x1: number; y1: number; x2: number; y2: number; len: number; wave: number }[] = [];
  for (let l = 0; l < LAYERS.length - 1; l++) {
    for (const a of nodes[l]) {
      for (const b of nodes[l + 1]) {
        out.push({ l, x1: a.x, y1: a.y, x2: b.x, y2: b.y, len: r2(Math.hypot(b.x - a.x, b.y - a.y)), wave: rnd() < 0.5 ? 0 : 1 });
      }
    }
  }
  return out;
})();
const OUT_LABELS = [
  ["cat", "dog", "fox"],
  ["0.97", "0.02", "0.01"],
  ["0.04", "0.91", "0.05"],
];

export function AiVisual({ accent, mini, className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const probs = useRef<(SVGTextElement | null)[]>([]);

  useVisualLoop(ref, (tl) => {
    const wave = (w: 0 | 1, at: number) => {
      tl.to(`.ai-n-0`, { scale: 1.35, fill: accent, duration: 0.2, stagger: 0.04, yoyo: true, repeat: 1, transformOrigin: "50% 50%" }, at);
      for (let l = 0; l < LAYERS.length - 1; l++) {
        const t = at + 0.25 + l * 0.55;
        tl.fromTo(
          `.ai-p-${l}-${w}`,
          { strokeDashoffset: 16 },
          { strokeDashoffset: (_i: number, el: SVGElement) => -Number(el.dataset.len), duration: 0.55, ease: "power1.in", stagger: 0.008 },
          t,
        ).to(
          `.ai-n-${l + 1}`,
          {
            scale: (i: number) => (l === 2 ? (i === w ? 1.6 : 1.05) : 1.3),
            fill: (i: number) => (l === 2 && i !== w ? "#282013" : accent),
            duration: 0.2,
            stagger: 0.03,
            transformOrigin: "50% 50%",
          },
          t + 0.45,
        );
      }
      const done = at + 0.25 + 3 * 0.55;
      tl.call(
        () => {
          probs.current.forEach((p, i) => {
            if (p) p.textContent = OUT_LABELS[1 + w][i];
          });
        },
        undefined,
        done,
      )
        .to(".ai-out", { opacity: (i: number) => (i === w ? 1 : 0.35), duration: 0.3 }, done)
        .to(".ai-n-1, .ai-n-2, .ai-n-3", { scale: 1, fill: "#282013", duration: 0.5, ease: "power2.out" }, done + 1);
    };
    wave(0, 0);
    wave(1, 3.4);
    tl.to({}, { duration: 0.2 }, 6.8);
    return 0.42;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <filter id="ai-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {edges.map((e, i) => (
          <line key={`b${i}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={LINE} />
        ))}
        <g filter="url(#ai-glow)">
          {edges.map((e, i) => (
            <line
              key={`p${i}`}
              className={`ai-p-${e.l}-${e.wave}`}
              data-len={e.len}
              x1={e.x1}
              y1={e.y1}
              x2={e.x2}
              y2={e.y2}
              stroke={accent}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray={`16 ${r2(e.len + 40)}`}
              strokeDashoffset="16"
            />
          ))}
        </g>
        {nodes.map((layer, l) =>
          layer.map((n, i) => (
            <g key={`${l}-${i}`}>
              <circle cx={n.x} cy={n.y} r="13" fill="#0c0a07" stroke={l === 0 || l === 3 ? accent : "rgb(240 222 176 / 0.22)"} strokeOpacity={l === 0 || l === 3 ? 0.6 : 1} />
              <circle className={`ai-n-${l}`} cx={n.x} cy={n.y} r="6" fill="#282013" />
            </g>
          )),
        )}
        <g display={mini ? "none" : undefined}>
            {["INPUT", "HIDDEN", "HIDDEN", "OUTPUT"].map((t, l) => (
              <text key={l} x={XS[l]} y="334" textAnchor="middle" fontSize="8" fill={MUTED} className="font-editorial" letterSpacing="1.6">
                {t}
              </text>
            ))}
            {nodes[3].map((n, i) => (
              <g key={i} className="ai-out" opacity="0.35">
                <text x={n.x + 22} y={n.y - 1} fontSize="9" fill={FG} className="font-editorial">
                  {OUT_LABELS[0][i]}
                </text>
                <text
                  ref={(el) => {
                    probs.current[i] = el;
                  }}
                  x={n.x + 22}
                  y={n.y + 10}
                  fontSize="8"
                  fill={accent}
                  className="font-editorial"
                >
                  {OUT_LABELS[1][i]}
                </text>
              </g>
            ))}
        </g>
      </svg>
    </div>
  );
}
