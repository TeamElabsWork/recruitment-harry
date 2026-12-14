"use client";

import { useRef } from "react";

import { cn } from "./cn";
import { DIM, FG, LINE, LINE2, MUTED, useVisualLoop, type VisualProps, useSvgId } from "./shared";

const FRAMES = ["main()", "Orders.place()", "Repo.save()", "Mapper.map()"];
const FRAME_H = 36;
const frameY = (i: number) => 288 - i * (FRAME_H + 8);

const OBJECTS = [
  { name: "App", owner: 0 },
  { name: "Config", owner: 0 },
  { name: "Order", owner: 1 },
  { name: "List", owner: 1 },
  { name: "User", owner: 1 },
  { name: "Entity", owner: 2 },
  { name: "String", owner: 2 },
  { name: "Conn", owner: 2 },
  { name: "Dto", owner: 3 },
  { name: "byte[]", owner: 3 },
  { name: "Map", owner: 3 },
  { name: "Cache", owner: 0 },
].map((o, i) => ({ ...o, x: 236 + (i % 4) * 54, y: 82 + Math.floor(i / 4) * 74 }));

export function JavaVisual({ accent, mini, className }: VisualProps) {
  const id = useSvgId("jvm");
  const ref = useRef<HTMLDivElement>(null);

  useVisualLoop(ref, (tl) => {
    tl.set(".jvm-frame, .jvm-obj, .jvm-gc", { opacity: 0 }, 0)
      .set(".jvm-ref", { drawSVG: "0%" }, 0)
      .set(".jvm-beam", { x: 0, opacity: 0 }, 0);
    FRAMES.forEach((_, f) => {
      const at = 0.2 + f * 0.6;
      tl.fromTo(`.jvm-frame-${f}`, { y: -50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "back.out(1.4)" }, at)
        .fromTo(
          `.jvm-own-${f} .jvm-obj`,
          { scale: 0, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2)", stagger: 0.08, transformOrigin: "50% 50%" },
          at + 0.25,
        )
        .to(`.jvm-ref-${f}`, { drawSVG: "100%", duration: 0.4, stagger: 0.06, ease: "power2.out" }, at + 0.3);
    });
    // pop the two top frames: their objects become garbage
    tl.to(".jvm-frame-3, .jvm-frame-2", { y: -40, opacity: 0, duration: 0.4, stagger: 0.25, ease: "power2.in" }, 3.2)
      .to(".jvm-ref-3, .jvm-ref-2", { opacity: 0, duration: 0.3 }, 3.3)
      .to(".jvm-own-3 rect, .jvm-own-2 rect", { stroke: "#b8493f", fillOpacity: 0.05, strokeDasharray: "3 3", duration: 0.3 }, 3.5);
    // GC sweep
    tl.to(".jvm-beam", { opacity: 1, duration: 0.2 }, 4)
      .to(".jvm-beam", { x: 230, duration: 1.3, ease: "power1.inOut" }, 4)
      .to(".jvm-beam", { opacity: 0, duration: 0.2 }, 5.2);
    OBJECTS.forEach((o, i) => {
      if (o.owner < 2) return;
      tl.to(`.jvm-o-${i}`, { scale: 0, opacity: 0, duration: 0.25, ease: "power2.in", transformOrigin: "50% 50%" }, 4 + ((o.x - 220) / 230) * 1.3);
    });
    tl.to(".jvm-own-0 rect, .jvm-own-1 rect", { stroke: accent, duration: 0.2, yoyo: true, repeat: 1 }, 5.3)
      .to(".jvm-gc", { opacity: 1, duration: 0.3 }, 5.3)
      .to(".jvm-frame, .jvm-obj, .jvm-gc, .jvm-ref", { opacity: 0, duration: 0.4 }, 6.6)
      .to({}, { duration: 0.3 }, 7);
    return 0.4;
  });

  const owners = (f: number) => OBJECTS.map((o, i) => ({ ...o, i })).filter((o) => o.owner === f);

  return (
    <div ref={ref} className={cn("relative h-full w-full", className)}>
      <svg viewBox="0 0 480 360" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${id}-beam`} x1="0" x2="1">
            <stop offset="0" stopColor={accent} stopOpacity="0" />
            <stop offset="0.8" stopColor={accent} stopOpacity="0.35" />
            <stop offset="1" stopColor={accent} stopOpacity="0.9" />
          </linearGradient>
          <clipPath id={`${id}-heap`}>
            <rect x="220" y="40" width="240" height="290" rx="12" />
          </clipPath>
        </defs>
        {/* panels */}
        <rect x="24" y="40" width="172" height="290" rx="12" fill="#0c0a07" stroke={LINE2} />
        <rect x="220" y="40" width="240" height="290" rx="12" fill="#0c0a07" stroke={LINE2} />
        <g display={mini ? "none" : undefined}>
          <text x="38" y="60" fontSize="8" fill={MUTED} className="font-editorial" letterSpacing="2">
            STACK · thread main
          </text>
          <text x="234" y="60" fontSize="8" fill={MUTED} className="font-editorial" letterSpacing="2">
            HEAP · eden
          </text>
          <text x="446" y="60" textAnchor="end" fontSize="8" fill={DIM} className="font-editorial">
            -Xmx512m
          </text>
        </g>
        <path d="M220 68 H460 M24 68 H196" stroke={LINE} />

        {/* references */}
        {OBJECTS.map((o, i) => {
          const fy = frameY(o.owner) + FRAME_H / 2;
          const d = `M188 ${fy} C 214 ${fy}, ${o.x - 30} ${o.y + 15}, ${o.x} ${o.y + 15}`;
          return <path key={i} className={`jvm-ref jvm-ref-${o.owner}`} d={d} fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1" />;
        })}

        {/* frames */}
        {FRAMES.map((f, i) => (
          <g key={f} className={`jvm-frame jvm-frame-${i}`}>
            <rect x="36" y={frameY(i)} width="148" height={FRAME_H} rx="7" fill={i === 0 ? "#14100a" : "#110e09"} stroke={i === FRAMES.length - 1 ? accent : LINE2} />
            <rect x="36" y={frameY(i)} width="4" height={FRAME_H} rx="2" fill={accent} fillOpacity={0.4 + i * 0.15} />
            <text x="50" y={frameY(i) + 22} fontSize="10" fill={FG} className="font-editorial">
              {mini ? f.split(".")[0] : f}
            </text>
          </g>
        ))}

        {/* heap objects */}
        <g clipPath={`url(#${id}-heap)`}>
          {[0, 1, 2, 3].map((f) => (
            <g key={f} className={`jvm-own-${f}`}>
              {owners(f).map((o) => (
                <g key={o.i} className={`jvm-obj jvm-o-${o.i}`}>
                  <rect x={o.x} y={o.y} width="46" height="30" rx="7" fill={accent} fillOpacity="0.12" stroke={LINE2} />
                  <text x={o.x + 23} y={o.y + 19} textAnchor="middle" fontSize="8" fill={FG} className="font-editorial">
                    {o.name}
                  </text>
                </g>
              ))}
            </g>
          ))}
          <rect className="jvm-beam" x="190" y="40" width="30" height="290" fill={`url(#${id}-beam)`} opacity="0" />
        </g>
        <g className="jvm-gc" opacity="0">
          <rect x="246" y="300" width="188" height="20" rx="10" fill={accent} fillOpacity="0.15" stroke={accent} strokeOpacity="0.5" />
          <text x="340" y="313" textAnchor="middle" fontSize="8" fill={accent} className="font-editorial" letterSpacing="1">
            {mini ? "GC" : "G1 GC · 12ms · freed 6 objects"}
          </text>
        </g>
      </svg>
    </div>
  );
}
