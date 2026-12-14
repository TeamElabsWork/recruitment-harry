"use client";

import { useRef } from "react";

import { cn } from "./cn";
import { DIM, FG, LINE, LINE2, MUTED, PANEL2, useVisualLoop, type VisualProps, useSvgId } from "./shared";

const SX = 178;
const SY = 30;
const SW = 124;
const SH = 300;

function FeedScreen({ x, accent }: { x: number; accent: string }) {
  return (
    <g>
      <rect x={x} y={SY + 22} width={SW} height="40" fill={accent} fillOpacity="0.9" />
      <rect x={x + 10} y={SY + 36} width="54" height="7" rx="3" fill="#050403" fillOpacity="0.7" />
      <rect x={x + 10} y={SY + 48} width="34" height="4" rx="2" fill="#050403" fillOpacity="0.45" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <circle cx={x + 20} cy={SY + 84 + i * 42} r="11" fill={i % 2 ? "#2f2617" : PANEL2} stroke={LINE2} />
          <rect x={x + 38} y={SY + 77 + i * 42} width={60 - (i % 3) * 10} height="5" rx="2" fill={FG} fillOpacity="0.7" />
          <rect x={x + 38} y={SY + 88 + i * 42} width={70 - (i % 2) * 18} height="4" rx="2" fill={DIM} />
          <path d={`M${x + 8} ${SY + 104 + i * 42} H${x + SW - 8}`} stroke={LINE} />
        </g>
      ))}
    </g>
  );
}

function StatsScreen({ x, accent }: { x: number; accent: string }) {
  const bars = [30, 52, 40, 70, 58, 86, 64];
  return (
    <g>
      <rect x={x + 10} y={SY + 34} width="40" height="5" rx="2" fill={MUTED} />
      <text x={x + 10} y={SY + 70} fontSize="26" fontWeight="700" fill={FG} className="font-display">
        2.4k
      </text>
      <rect x={x + 76} y={SY + 52} width="36" height="14" rx="7" fill={accent} fillOpacity="0.2" />
      <text x={x + 94} y={SY + 62} textAnchor="middle" fontSize="7" fill={accent} className="font-editorial">
        +18%
      </text>
      <rect x={x + 8} y={SY + 84} width={SW - 16} height="98" rx="10" fill={PANEL2} stroke={LINE} />
      {bars.map((h, i) => (
        <rect key={i} className="and-bar" x={x + 18 + i * 14} y={SY + 172 - h} width="8" height={h} rx="3" fill={i === 5 ? accent : "#382d1b"} />
      ))}
      {[0, 1].map((i) => (
        <g key={i}>
          <rect x={x + 8 + i * 56} y={SY + 192} width="52" height="52" rx="10" fill={PANEL2} stroke={LINE} />
          <circle cx={x + 22 + i * 56} cy={SY + 208} r="6" fill={i ? accent : "#e1cb97"} fillOpacity="0.8" />
          <rect x={x + 16 + i * 56} y={SY + 226} width="30" height="5" rx="2" fill={FG} fillOpacity="0.6" />
        </g>
      ))}
    </g>
  );
}

function ProfileScreen({ x, accent }: { x: number; accent: string }) {
  return (
    <g>
      <rect x={x} y={SY + 22} width={SW} height="70" fill={accent} fillOpacity="0.18" />
      <circle cx={x + SW / 2} cy={SY + 92} r="24" fill={PANEL2} stroke={accent} strokeWidth="2" />
      <circle cx={x + SW / 2} cy={SY + 86} r="8" fill={MUTED} />
      <path d={`M${x + SW / 2 - 13} ${SY + 106} a13 10 0 0 1 26 0`} fill={MUTED} />
      <rect x={x + 32} y={SY + 126} width="60" height="7" rx="3" fill={FG} fillOpacity="0.8" />
      <rect x={x + 42} y={SY + 139} width="40" height="4" rx="2" fill={DIM} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x + 10} y={SY + 160 + i * 30} width={SW - 20} height="22" rx="8" fill={PANEL2} stroke={LINE} />
          <rect x={x + 18} y={SY + 169 + i * 30} width="44" height="4" rx="2" fill={MUTED} />
          <rect x={x + SW - 38} y={SY + 166 + i * 30} width="18" height="10" rx="5" fill={i === 1 ? accent : "#282013"} />
          <circle cx={x + SW - (i === 1 ? 25 : 33)} cy={SY + 171 + i * 30} r="3.5" fill={FG} />
        </g>
      ))}
    </g>
  );
}

export function AndroidVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("and");
  const ref = useRef<HTMLDivElement>(null);

  useVisualLoop(ref, (tl) => {
    const step = (n: number, at: number, tap: [number, number]) => {
      tl.set(".and-tap", { attr: { cx: tap[0], cy: tap[1] } }, at)
        .fromTo(".and-tap", { scale: 0, opacity: 0.8 }, { scale: 2.4, opacity: 0, duration: 0.5, ease: "power2.out", transformOrigin: "50% 50%" }, at)
        .to(".and-strip", { x: -SW * n, duration: 0.7, ease: "expo.inOut" }, at + 0.2)
        .to(".and-dot", { x: n * 34, duration: 0.7, ease: "expo.inOut" }, at + 0.2);
    };
    if (!mini) {
      tl.from(".and-notif-0", { x: -30, opacity: 0, duration: 0.6, ease: "expo" }, 0.4)
        .to(".and-notif-0", { opacity: 0, x: -20, duration: 0.4 }, 2.4)
        .from(".and-notif-1", { x: 30, opacity: 0, duration: 0.6, ease: "expo" }, 3.6)
        .to(".and-notif-1", { opacity: 0, x: 20, duration: 0.4 }, 5.2);
    }
    step(1, 1.2, [SX + 60, SY + 126]);
    tl.from(".and-bar", { scaleY: 0, transformOrigin: "50% 100%", duration: 0.6, stagger: 0.05, ease: "back.out(2)" }, 1.5);
    step(2, 3.2, [SX + 92, SY + 280]);
    step(0, 5.4, [SX + 28, SY + 280]);
    tl.to({}, { duration: 0.8 }, 6.2);
    return 0.3;
  }, [mini]);

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <clipPath id={`${id}-screen`}>
            <rect x={SX} y={SY} width={SW} height={SH} rx="16" />
          </clipPath>
          <radialGradient id={`${id}-halo`}>
            <stop offset="0" stopColor={accent} stopOpacity="0.28" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="240" cy="180" rx="210" ry="170" fill={`url(#${id}-halo)`} />
        {/* phone body */}
        <rect x="166" y="16" width="148" height="328" rx="26" fill="#0d0b07" stroke={LINE2} strokeWidth="1.5" />
        <rect x="314" y="80" width="3" height="40" rx="1.5" fill="#282013" />
        <rect x="314" y="130" width="3" height="24" rx="1.5" fill="#282013" />
        <g clipPath={`url(#${id}-screen)`}>
          <rect x={SX} y={SY} width={SW} height={SH} fill="#0f0d08" />
          <g className="and-strip">
            <FeedScreen x={SX} accent={accent} />
            <StatsScreen x={SX + SW} accent={accent} />
            <ProfileScreen x={SX + SW * 2} accent={accent} />
          </g>
          {/* status bar */}
          <rect x={SX} y={SY} width={SW} height="22" fill="#0f0d08" fillOpacity="0.85" />
          <text x={SX + 12} y={SY + 15} fontSize="8" fill={FG} className="font-editorial">
            9:41
          </text>
          <circle cx={SX + SW / 2} cy={SY + 11} r="4" fill="#050403" stroke={LINE2} />
          <rect x={SX + SW - 26} y={SY + 8} width="14" height="7" rx="2" fill="none" stroke={FG} strokeOpacity="0.7" />
          <rect x={SX + SW - 24} y={SY + 10} width="9" height="3" rx="1" fill={accent} />
          {/* bottom nav */}
          <rect x={SX} y={SY + SH - 36} width={SW} height="36" fill="#110e09" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={SX + 22 + i * 34} y={SY + SH - 26} width="12" height="12" rx="3" fill="none" stroke={MUTED} />
          ))}
          <circle className="and-dot" cx={SX + 28} cy={SY + SH - 8} r="2.5" fill={accent} />
          <circle className="and-tap" cx={SX + 60} cy={SY + 126} r="12" fill="#fbf5e6" opacity="0" />
        </g>
        {!mini && (
          <>
            <g className="and-notif-0">
              <rect x="30" y="80" width="124" height="40" rx="12" fill="#110e09" stroke={LINE2} />
              <circle cx="50" cy="100" r="9" fill={accent} fillOpacity="0.85" />
              <text x="66" y="97" fontSize="8" fill={FG} className="font-editorial">
                gradle build
              </text>
              <text x="66" y="109" fontSize="7" fill={accent} className="font-editorial">
                SUCCESS · 14s
              </text>
            </g>
            <g className="and-notif-1">
              <rect x="326" y="220" width="128" height="40" rx="12" fill="#110e09" stroke={LINE2} />
              <circle cx="346" cy="240" r="9" fill="#e1cb97" fillOpacity="0.85" />
              <text x="362" y="237" fontSize="8" fill={FG} className="font-editorial">
                v1.2.0 released
              </text>
              <text x="362" y="249" fontSize="7" fill={MUTED} className="font-editorial">
                internal track
              </text>
            </g>
          </>
        )}
      </svg>
    </div>
  );
}
