"use client";

import { useEffect, useRef, useState } from "react";
import { SPELL } from "./duelState";

/**
 * The duel without WebGL: a drawn arena in SVG. The parent's scroll timeline
 * drives the beats through the data-fb-* hooks (beams extend, the clash swells,
 * the shock ring bursts); SMIL keeps everything alive between scrolls: the
 * rune ring turns, wands hover, tips sparkle, embers rise.
 * With `still`, it is a fixed composition at the moment of the lock.
 *
 * SMIL ignores CSS `animation-play-state`, so the section-level pause can't
 * stop it: the SVG freezes its own clock while it is off screen. Left running,
 * it restyled the arena every frame from anywhere on the page.
 */

const CX = 800;
const CY = 430;
type Pt = [number, number];
/**
 * Where the wands lie: grip (A0/B0) and tip. The art is 1600x900, cropped to
 * cover the screen, so a portrait phone only sees a strip about x 590-1010 wide.
 * There the wands rise from the lower corners of that strip instead of lying
 * across the full width (which put both of them off screen).
 */
const LAYOUT: Record<"wide" | "tall", { A0: Pt; B0: Pt; TIP_A: Pt; TIP_B: Pt }> = {
  wide: { A0: [150, 520], B0: [1450, 520], TIP_A: [530, 446], TIP_B: [1070, 446] },
  tall: { A0: [630, 700], B0: [970, 700], TIP_A: [742, 452], TIP_B: [858, 452] },
};
const TALL = "(max-aspect-ratio: 1/1)";

function wandPath(p0: [number, number], p1: [number, number]) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const L = Math.hypot(dx, dy);
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const prof: [number, number][] = [
    [0, 6],
    [0.02, 10],
    [0.05, 11],
    [0.075, 6.5],
    [0.09, 9],
    [0.11, 7.5],
    [0.32, 8.2],
    [0.345, 10],
    [0.37, 6.4],
    [0.97, 2.2],
    [1, 0.6],
  ];
  const top = prof.map(([t, w]) => [p0[0] + ux * L * t + nx * w, p0[1] + uy * L * t + ny * w]);
  const bot = prof.map(([t, w]) => [p0[0] + ux * L * t - nx * w, p0[1] + uy * L * t - ny * w]).reverse();
  return "M" + [...top, ...bot].map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L") + " Z";
}

function ringsAt(p0: [number, number], p1: [number, number], ts: number[]) {
  return ts.map((t) => [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t] as [number, number]);
}

const STONES = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + 0.2;
  const x = CX + Math.cos(a) * 720;
  const depth = Math.sin(a); // -1 back, +1 front
  const y = 640 + depth * 190;
  const s = 0.62 + (depth + 1) * 0.28;
  const h = (i % 5 === 3 ? 120 : 220 + ((i * 37) % 60)) * s;
  const w = 46 * s;
  return { x, y, h, w, depth, i };
}).sort((a, b) => a.depth - b.depth);

const EMBERS = Array.from({ length: 36 }, (_, i) => ({
  x: 140 + ((i * 271) % 1320),
  y0: 760 - ((i * 53) % 120),
  r: 1 + ((i * 7) % 3) * 0.6,
  dur: 6 + ((i * 13) % 7),
  delay: -((i * 1.7) % 9),
}));

const GLYPHS = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2;
  const r = 520;
  const h = (i * 2654435761) >>> 0;
  const strokes = ["M0 -14 V14", h & 1 ? "M-7 -8 L0 0 L7 -8" : "M-7 8 L0 0 L7 8", h & 2 ? "M-6 -14 H6" : "", h & 4 ? "M-6 4 H6" : ""].join(" ");
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, rot: (a * 180) / Math.PI + 90, d: strokes };
});

export function DuelFallback({ still = false }: { still?: boolean }) {
  const [tall, setTall] = useState(() => typeof window !== "undefined" && window.matchMedia(TALL).matches);
  useEffect(() => {
    const mq = window.matchMedia(TALL);
    const on = () => setTall(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const { A0, B0, TIP_A, TIP_B } = LAYOUT[tall ? "tall" : "wide"];
  const anim = !still;
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg || still) return;
    svg.pauseAnimations();
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations()), { rootMargin: "10% 0px" });
    io.observe(svg);
    return () => io.disconnect();
  }, [still]);
  return (
    <svg
      ref={ref}
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      data-fb-root
    >
      <defs>
        <radialGradient id="fb-sky" cx="50%" cy="38%" r="75%">
          <stop offset="0" stopColor="#0d1715" />
          <stop offset="0.6" stopColor="#05080a" />
          <stop offset="1" stopColor="#020303" />
        </radialGradient>
        <radialGradient id="fb-floor" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#1a1d1a" />
          <stop offset="1" stopColor="#060807" />
        </radialGradient>
        <radialGradient id="fb-clash">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.18" stopColor="#fff2c8" />
          <stop offset="0.42" stopColor="#ffd08a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff8a5a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fb-pool-a">
          <stop offset="0" stopColor={SPELL.green} stopOpacity="0.45" />
          <stop offset="1" stopColor={SPELL.green} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fb-pool-b">
          <stop offset="0" stopColor={SPELL.red} stopOpacity="0.45" />
          <stop offset="1" stopColor={SPELL.red} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fb-wood-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a4428" />
          <stop offset="0.45" stopColor="#2b170c" />
          <stop offset="1" stopColor="#140a05" />
        </linearGradient>
        <linearGradient id="fb-wood-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b98457" />
          <stop offset="0.5" stopColor="#6b3d24" />
          <stop offset="1" stopColor="#3a1e10" />
        </linearGradient>
        <filter id="fb-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id="fb-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      <rect width="1600" height="900" fill="url(#fb-sky)" />

      {/* floor and engraved circle */}
      <ellipse cx={CX} cy={640} rx={760} ry={210} fill="url(#fb-floor)" />
      <g data-fb-pools opacity={still ? 1 : 0}>
        <ellipse cx={560} cy={630} rx={360} ry={110} fill="url(#fb-pool-a)" />
        <ellipse cx={1040} cy={630} rx={360} ry={110} fill="url(#fb-pool-b)" />
      </g>
      <g transform={`translate(${CX} 640) scale(1 0.29)`} stroke="#b89b59" fill="none">
        <circle r={640} strokeOpacity="0.35" strokeWidth={4} />
        <circle r={600} strokeOpacity="0.2" strokeWidth={2} />
        <circle r={240} strokeOpacity="0.4" strokeWidth={3} />
        <g data-fb-runes strokeOpacity="0.7" strokeWidth={5}>
          {anim && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="80s" repeatCount="indefinite" />}
          {GLYPHS.map((g, i) => (
            <path key={i} d={g.d} transform={`translate(${g.x.toFixed(1)} ${g.y.toFixed(1)}) rotate(${g.rot.toFixed(1)}) scale(2.2)`} />
          ))}
        </g>
        <g strokeOpacity="0.3" strokeWidth={3}>
          {anim && <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="120s" repeatCount="indefinite" />}
          {[0, 1].map((k) => (
            <polygon
              key={k}
              points={[0, 1, 2]
                .map((j) => {
                  const a = (j * 2 * Math.PI) / 3 + k * (Math.PI / 3) - Math.PI / 2;
                  return `${(Math.cos(a) * 560).toFixed(1)},${(Math.sin(a) * 560).toFixed(1)}`;
                })
                .join(" ")}
            />
          ))}
        </g>
      </g>

      {/* standing stones */}
      {STONES.map((s) => (
        <g key={s.i} opacity={0.55 + (s.depth + 1) * 0.22}>
          <path d={`M${s.x - s.w / 2} ${s.y} L${s.x - s.w * 0.38} ${s.y - s.h} L${s.x + s.w * 0.38} ${s.y - s.h - 6} L${s.x + s.w / 2} ${s.y} Z`} fill="#141816" stroke="#2a302c" />
          <line x1={s.x} y1={s.y - s.h * 0.2} x2={s.x} y2={s.y - s.h * 0.8} stroke="#d9a85a" strokeWidth={2} strokeDasharray="6 5" strokeOpacity={0.55}>
            {anim && <animate attributeName="stroke-opacity" values="0.2;0.75;0.2" dur={`${3 + (s.i % 4)}s`} repeatCount="indefinite" />}
          </line>
        </g>
      ))}

      {/* beams */}
      <g data-fb-beam-a>
        <path d={`M${TIP_A[0]} ${TIP_A[1]} L${CX} ${CY}`} stroke={SPELL.green} strokeWidth={34} strokeLinecap="round" opacity={0.5} filter="url(#fb-blur)" />
        <path d={`M${TIP_A[0]} ${TIP_A[1]} L${CX} ${CY}`} stroke={SPELL.green} strokeWidth={10} strokeLinecap="round" />
        <path d={`M${TIP_A[0]} ${TIP_A[1]} L${CX} ${CY}`} stroke="#eafff2" strokeWidth={3} strokeLinecap="round" strokeDasharray="30 14">
          {anim && <animate attributeName="stroke-dashoffset" from="0" to="-88" dur="0.6s" repeatCount="indefinite" />}
        </path>
      </g>
      <g data-fb-beam-b>
        <path d={`M${TIP_B[0]} ${TIP_B[1]} L${CX} ${CY}`} stroke={SPELL.red} strokeWidth={34} strokeLinecap="round" opacity={0.5} filter="url(#fb-blur)" />
        <path d={`M${TIP_B[0]} ${TIP_B[1]} L${CX} ${CY}`} stroke={SPELL.red} strokeWidth={10} strokeLinecap="round" />
        <path d={`M${TIP_B[0]} ${TIP_B[1]} L${CX} ${CY}`} stroke="#fff0f0" strokeWidth={3} strokeLinecap="round" strokeDasharray="30 14">
          {anim && <animate attributeName="stroke-dashoffset" from="0" to="-88" dur="0.6s" repeatCount="indefinite" />}
        </path>
      </g>

      {/* the clash */}
      <g data-fb-clash>
        <circle cx={CX} cy={CY} r={90} fill="url(#fb-clash)">
          {anim && <animate attributeName="r" values="80;100;76;96;80" dur="0.9s" repeatCount="indefinite" />}
        </circle>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={CX + Math.cos(a) * 30}
              y1={CY + Math.sin(a) * 30}
              x2={CX + Math.cos(a) * 120}
              y2={CY + Math.sin(a) * 120}
              stroke={i % 2 ? SPELL.red : SPELL.green}
              strokeWidth={2}
              strokeDasharray="10 80"
              strokeLinecap="round"
            >
              {anim && <animate attributeName="stroke-dashoffset" from="0" to="-90" dur={`${0.5 + (i % 3) * 0.2}s`} repeatCount="indefinite" />}
            </line>
          );
        })}
      </g>
      <ellipse data-fb-shock cx={CX} cy={CY + 40} rx={200} ry={60} fill="none" stroke="#ffe2b0" strokeWidth={3} opacity={0} />

      {/* wands */}
      {(
        [
          [A0, TIP_A, "url(#fb-wood-a)", "#e0b768", SPELL.green, 0],
          [B0, TIP_B, "url(#fb-wood-b)", "#e9dfca", SPELL.red, 1],
        ] as const
      ).map(([p0, p1, wood, inlay, glow, k]) => (
        <g key={k}>
          {anim && <animateTransform attributeName="transform" type="translate" values={k ? "0 0; 0 -9; 0 0" : "0 -6; 0 4; 0 -6"} dur={k ? "4.6s" : "4s"} repeatCount="indefinite" />}
          <path d={wandPath(p0 as [number, number], p1 as [number, number])} fill={wood} stroke="#000" strokeOpacity="0.5" />
          {ringsAt(p0 as [number, number], p1 as [number, number], [0.09, 0.345, 0.37]).map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx={2.4} ry={10} transform={`rotate(-10 ${x} ${y})`} fill={inlay} />
          ))}
          <g data-fb-tip={k}>
            <circle cx={p1[0]} cy={p1[1]} r={26} fill={glow} opacity={0.35} filter="url(#fb-soft)">
              {anim && <animate attributeName="r" values="18;30;18" dur="2.2s" repeatCount="indefinite" />}
            </circle>
            <path
              d={`M${p1[0]} ${p1[1] - 22} L${p1[0] + 3} ${p1[1] - 3} L${p1[0] + 22} ${p1[1]} L${p1[0] + 3} ${p1[1] + 3} L${p1[0]} ${p1[1] + 22} L${p1[0] - 3} ${p1[1] + 3} L${p1[0] - 22} ${p1[1]} L${p1[0] - 3} ${p1[1] - 3} Z`}
              fill="#fffaf0"
            >
              {anim && <animateTransform attributeName="transform" type="rotate" from={`0 ${p1[0]} ${p1[1]}`} to={`90 ${p1[0]} ${p1[1]}`} dur="3s" repeatCount="indefinite" />}
            </path>
          </g>
        </g>
      ))}

      {/* embers */}
      {anim &&
        EMBERS.map((e, i) => (
          <circle key={i} cx={e.x} cy={e.y0} r={e.r} fill="#ffb56a">
            <animate attributeName="cy" from={e.y0} to={e.y0 - 520} dur={`${e.dur}s`} begin={`${e.delay}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.9;0" dur={`${e.dur}s`} begin={`${e.delay}s`} repeatCount="indefinite" />
          </circle>
        ))}
    </svg>
  );
}
