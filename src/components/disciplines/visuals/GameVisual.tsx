"use client";

import { useRef } from "react";
import { gsap } from "./gsap";

import { cn } from "./cn";
import { FG, LINE2, useVisualLoop, type VisualProps, useSvgId } from "./shared";

const P = 4;
const HERO_A = ["..XXXX..", ".XXXXXX.", ".XoXXoX.", ".XXXXXX.", "..XXXX..", ".XXXXXX.", "X.XXXX.X", "..X..X.."];
const HERO_B = ["..XXXX..", ".XXXXXX.", ".XoXXoX.", ".XXXXXX.", "..XXXX..", "XXXXXXXX", "..XXXX..", ".X....X."];
const SLIME = ["..XXXX..", ".XXXXXX.", "XXoXXoXX", "XXXXXXXX", "XXXXXXXX", "X.X..X.X"];
const COIN = ["..XX..", ".XYYX.", "XYXXYX", "XYXXYX", ".XYYX.", "..XX.."];

const GROUND = 292;
const SPEED = 120; // px / s
const SEG = 480;
const HERO_X = 110;

function Sprite({ rows, x, y, color, eye = "#090805", alt }: { rows: string[]; x: number; y: number; color: string; eye?: string; alt?: string }) {
  return (
    <g>
      {rows.flatMap((row, r) =>
        row.split("").map((c, k) =>
          c === "." ? null : (
            <rect key={`${r}-${k}`} x={x + k * P} y={y + r * P} width={P} height={P} fill={c === "o" ? eye : c === "Y" ? alt ?? color : color} />
          ),
        ),
      )}
    </g>
  );
}

function Segment({ offset, accent }: { offset: number; accent: string }) {
  return (
    <g transform={`translate(${offset} 0)`}>
      {Array.from({ length: SEG / 24 }, (_, i) => (
        <g key={i}>
          <rect x={i * 24} y={GROUND} width="24" height="10" fill={accent} fillOpacity="0.85" />
          <rect x={i * 24} y={GROUND + 10} width="24" height="40" fill="#1a150d" />
          <rect x={i * 24 + 4} y={GROUND + 16} width="4" height="4" fill="#271f13" />
          <rect x={i * 24 + 14} y={GROUND + 26} width="4" height="4" fill="#271f13" />
          <path d={`M${i * 24} ${GROUND} h24`} stroke="#050403" strokeOpacity="0.3" />
        </g>
      ))}
      {/* floating platform */}
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={150 + i * 20} y="214" width="20" height="12" fill="#524327" stroke="#050403" strokeOpacity="0.35" />
      ))}
      {/* slime enemy */}
      <g className="gm-slime">
        <Sprite rows={SLIME} x={296} y={GROUND - SLIME.length * P} color="#997f49" />
      </g>
      {/* crate */}
      <rect x="420" y={GROUND - 24} width="24" height="24" fill="#826b3e" stroke="#271f13" strokeWidth="2" />
      <path d={`M420 ${GROUND - 24} l24 24 M444 ${GROUND - 24} l-24 24`} stroke="#271f13" strokeWidth="2" />
      {/* coins */}
      {[0, 1].map((c) => (
        <g key={c} className={offset === 0 ? `gm-coin gm-coin-${c}` : "gm-coin"}>
          <Sprite rows={COIN} x={[300, 420][c]} y={206} color="#e7d5a7" alt="#f5ebd1" />
        </g>
      ))}
    </g>
  );
}

export function GameVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("gm");
  const ref = useRef<HTMLDivElement>(null);
  const score = useRef<SVGTextElement>(null);

  useVisualLoop(ref, (tl, also) => {
    const loop = SEG / SPEED;
    also(gsap.timeline({ repeat: -1 }).set(".gm-a", { opacity: 1 }).set(".gm-b", { opacity: 0 }).set(".gm-a", { opacity: 0 }, 0.12).set(".gm-b", { opacity: 1 }, 0.12).set({}, {}, 0.24));
    also(gsap.to(".gm-slime", { scaleY: 0.8, transformOrigin: "50% 100%", duration: 0.3, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    also(gsap.to(".gm-coin", { scaleX: 0.3, transformOrigin: "50% 50%", duration: 0.35, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    also(gsap.fromTo(".gm-clouds", { x: 0 }, { x: -240, duration: loop * 2, ease: "none", repeat: -1 }));

    tl.fromTo(".gm-world", { x: 0 }, { x: -SEG, duration: loop, ease: "none" }, 0);
    let pts = 0;
    [300, 420].forEach((obX, i) => {
      const hit = (obX + 12 - (HERO_X + 16)) / SPEED;
      tl.to(".gm-hero", { y: -84, duration: 0.32, ease: "power2.out" }, hit - 0.32)
        .to(".gm-hero", { y: 0, duration: 0.32, ease: "power2.in" }, hit)
        .to(`.gm-coin-${i}`, { y: -20, opacity: 0, duration: 0.3, ease: "power2.out" }, hit - 0.05)
        .fromTo(`.gm-pop-${i}`, { opacity: 1, y: 0 }, { opacity: 0, y: -24, duration: 0.6 }, hit - 0.05)
        .call(
          () => {
            pts += 100;
            if (score.current) score.current.textContent = `SCORE ${String(pts % 100000).padStart(5, "0")}`;
          },
          undefined,
          hit - 0.05,
        );
    });
    return 0.32;
  });

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden shapeRendering="crispEdges">
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d0b07" />
            <stop offset="1" stopColor={accent} stopOpacity="0.12" />
          </linearGradient>
          <clipPath id={`${id}-screen`}>
            <rect x="16" y="24" width="448" height="312" />
          </clipPath>
        </defs>
        <rect x="12" y="20" width="456" height="320" fill="#080604" stroke={LINE2} />
        <g clipPath={`url(#${id}-screen)`}>
          <rect x="16" y="24" width="448" height="312" fill={`url(#${id}-sky)`} />
          {[
            [60, 60],
            [180, 40],
            [300, 80],
            [400, 50],
            [240, 120],
            [110, 140],
          ].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="3" height="3" fill={FG} opacity="0.6" />
          ))}
          <g className="gm-clouds" opacity="0.35">
            {[0, 240, 480, 720].map((x) => (
              <g key={x}>
                <rect x={x + 40} y="96" width="64" height="12" fill={FG} />
                <rect x={x + 52} y="84" width="36" height="12" fill={FG} />
                <rect x={x + 150} y="150" width="44" height="8" fill={FG} />
              </g>
            ))}
          </g>
          {/* hills */}
          <path d="M16 292 L80 240 L130 270 L200 210 L280 270 L340 230 L420 280 L464 250 V292 Z" fill={accent} fillOpacity="0.12" />
          <g className="gm-world">
            <Segment offset={0} accent={accent} />
            <Segment offset={SEG} accent={accent} />
          </g>
          <g className="gm-hero">
            <g className="gm-a">
              <Sprite rows={HERO_A} x={HERO_X} y={GROUND - 32} color={FG} eye={accent} />
            </g>
            <g className="gm-b" opacity="0">
              <Sprite rows={HERO_B} x={HERO_X} y={GROUND - 32} color={FG} eye={accent} />
            </g>
          </g>
          {[0, 1].map((i) => (
            <text key={i} className={`gm-pop-${i}`} x={HERO_X + 4} y="170" fontSize="10" fill="#e7d5a7" opacity="0" style={{ fontFamily: "var(--font-editorial)" }}>
              +100
            </text>
          ))}
          <text ref={score} x="28" y="46" fontSize="11" fill={FG} style={{ fontFamily: "var(--font-editorial)" }}>
            SCORE 00000
          </text>
          <g display={mini ? "none" : undefined}>
            <text x="240" y="46" textAnchor="middle" fontSize="11" fill={FG} style={{ fontFamily: "var(--font-editorial)" }}>
              WORLD 1-1
            </text>
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M${410 + i * 16} 38 h4 v-2 h4 v2 h4 v4 h-2 v2 h-2 v2 h-4 v-2 h-2 v-2 h-2 z`} fill="#b8493f" transform={`translate(0 0)`} />
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}
