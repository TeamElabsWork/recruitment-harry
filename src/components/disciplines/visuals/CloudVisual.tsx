"use client";

import { useRef } from "react";
import { gsap } from "./gsap";
import { cn } from "./cn";
import { DIM, FG, LINE, LINE2, MUTED, travel, useVisualLoop, type VisualProps } from "./shared";

const RACKS = [30, 104, 178];
const UNITS = 8;
const PODS = Array.from({ length: 12 }, (_, i) => ({ x: 284 + (i % 4) * 42, y: 112 + Math.floor(i / 4) * 46 }));
const STEPS = [3, 6, 10, 12, 8, 5, 3];
const LED_COLORS = ["#4fb98a", "#4fb98a", "#e1cb97", "#f7941d"];

export function CloudVisual({ accent, mini, className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const count = useRef<SVGTextElement>(null);
  const cpu = useRef<SVGTextElement>(null);
  const links = useRef<(SVGPathElement | null)[]>([]);

  useVisualLoop(ref, (tl, also) => {
    also(
      gsap.to(".cld-led", {
        opacity: 0.12,
        duration: 0.08,
        ease: "steps(1)",
        stagger: { each: 0.05, from: "random", repeat: -1, yoyo: true, repeatDelay: 0.35 },
      }),
    );
    const pods = gsap.utils.toArray<SVGGElement>(".cld-pod", ref.current);
    tl.set(pods, { scale: 0, opacity: 0, transformOrigin: "50% 50%" }, 0);
    STEPS.forEach((n, k) => {
      const at = 0.2 + k * 0.9;
      tl.to(pods.slice(0, n), { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2)", stagger: 0.04 }, at);
      if (n < pods.length) tl.to(pods.slice(n), { scale: 0, opacity: 0, duration: 0.3, ease: "power2.in", stagger: 0.03 }, at);
      tl.call(
          () => {
            if (count.current) count.current.textContent = `replicas: ${n}`;
            if (cpu.current) cpu.current.textContent = `cpu ${Math.round(92 - n * 5)}%`;
          },
          undefined,
          at,
        );
    });
    links.current.forEach((p, i) => {
      if (!p) return;
      for (let r = 0; r < 3; r++) travel(tl, `.cld-pkt-${i}-${r}`, p, 0.3 + r * 2 + i * 0.4, 1.1);
    });
    tl.fromTo(".cld-graph", { drawSVG: "0%" }, { drawSVG: "100%", duration: STEPS.length * 0.9, ease: "none" }, 0).to({}, { duration: 0.6 });
    return 0.45;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        {/* racks */}
        {RACKS.map((x, r) => (
          <g key={x}>
            <rect x={x} y="56" width="66" height="268" rx="6" fill="#0d0b07" stroke={LINE2} />
            <rect x={x + 4} y="60" width="58" height="10" rx="2" fill="#14100a" />
            {Array.from({ length: UNITS }, (_, u) => (
              <g key={u}>
                <rect x={x + 6} y={78 + u * 30} width="54" height="24" rx="3" fill="#120f09" stroke={LINE} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={x + 10 + k * 5} y={86 + u * 30} width="2" height="8" fill={DIM} />
                ))}
                {[0, 1].map((k) => (
                  <circle key={k} className="cld-led" cx={x + 44 + k * 8} cy={90 + u * 30} r="2.2" fill={k ? accent : LED_COLORS[(u + r) % 4]} />
                ))}
              </g>
            ))}
            {!mini && (
              <text x={x + 33} y="340" textAnchor="middle" fontSize="7" fill={MUTED} className="font-editorial" letterSpacing="1.5">
                {`node-0${r + 1}`}
              </text>
            )}
          </g>
        ))}
        {/* links to cluster */}
        {RACKS.map((x, i) => (
          <g key={i}>
            <path
              ref={(el) => {
                links.current[i] = el;
              }}
              d={`M${x + 33} 56 C ${x + 33} 26, 300 30, 360 92`}
              fill="none"
              stroke={accent}
              strokeOpacity="0.25"
              strokeDasharray="2 5"
            />
            {[0, 1, 2].map((r) => (
              <circle key={r} className={`cld-pkt-${i}-${r}`} r="3" fill={accent} opacity="0" />
            ))}
          </g>
        ))}
        {/* cluster */}
        <rect x="268" y="92" width="190" height="168" rx="12" fill={accent} fillOpacity="0.04" stroke={accent} strokeOpacity="0.45" strokeDasharray="4 4" />
        {PODS.map((p, i) => (
          <rect key={`s${i}`} x={p.x} y={p.y} width="34" height="34" rx="7" fill="none" stroke={LINE} />
        ))}
        {PODS.map((p, i) => (
          <g key={i} className="cld-pod">
            <rect x={p.x} y={p.y} width="34" height="34" rx="7" fill="#100e09" stroke={accent} strokeOpacity="0.8" />
            <path d={`M${p.x + 17} ${p.y + 8} l9 5 v10 l-9 5 l-9 -5 v-10 z M${p.x + 8} ${p.y + 13} l9 5 l9 -5 M${p.x + 17} ${p.y + 18} v10`} fill="none" stroke={accent} strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        ))}
        <text ref={count} x="276" y="84" fontSize="10" fill={FG} className="font-editorial">
          replicas: 3
        </text>
        <g display={mini ? "none" : undefined}>
          <text ref={cpu} x="452" y="84" textAnchor="end" fontSize="8" fill={MUTED} className="font-editorial">
            cpu 77%
          </text>
          <text x="276" y="282" fontSize="7" fill={MUTED} className="font-editorial" letterSpacing="1.5">
            REQ / S
          </text>
          <path d="M268 324 H458" stroke={LINE} />
          <path
            className="cld-graph"
            d="M268 318 C 290 316, 300 300, 318 296 S 350 284, 364 290 S 392 298, 410 306 S 440 316, 458 318"
            fill="none"
            stroke={accent}
            strokeWidth="1.6"
          />
        </g>
      </svg>
    </div>
  );
}
