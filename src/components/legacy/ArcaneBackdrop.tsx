"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { round2 } from "./archival";
import styles from "./arcane.module.css";

/**
 * Original motion-graphic backdrop that replaces photographic scenes:
 * slowly turning rune circles, a drifting constellation, rising embers and
 * a periodic light sweep over a coloured ground. Everything animates on the
 * compositor (transform/opacity) and pauses while off screen.
 */

const rand = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Ring of invented glyphs around a circle of radius r (viewBox 0..200). */
export function runeRing(r: number, n: number, seed: number, size = 4) {
  let out = "";
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const cx = round2(100 + Math.sin(a) * r);
    const cy = round2(100 - Math.cos(a) * r);
    let d = "";
    const segs = 2 + Math.floor(rand(k, seed) * 2);
    for (let j = 0; j < segs; j++) {
      const x1 = round2((rand(k * 7 + j, seed + 1) - 0.5) * size);
      const y1 = round2(-size * 0.7 + rand(k * 3 + j, seed + 2) * size * 0.5);
      const x2 = round2((rand(k * 5 + j, seed + 3) - 0.5) * size);
      const y2 = round2(size * 0.2 + rand(k * 11 + j, seed + 4) * size * 0.5);
      d += `M${x1} ${y1}L${x2} ${y2}`;
    }
    out += `<path transform="translate(${cx} ${cy}) rotate(${round2((a * 180) / Math.PI)})" d="${d}"/>`;
  }
  return out;
}

/** An astrolabe-like seal: concentric rings, ticks and glyphs. */
export function RuneCircle({ color, className = "", style, seed = 1, spin = "spin" }: { color: string; className?: string; style?: CSSProperties; seed?: number; spin?: "spin" | "spinRev" }) {
  const ticks: string[] = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r1 = i % 6 === 0 ? 86 : 90;
    ticks.push(`M${round2(100 + Math.sin(a) * r1)} ${round2(100 - Math.cos(a) * r1)}L${round2(100 + Math.sin(a) * 94)} ${round2(100 - Math.cos(a) * 94)}`);
  }
  return (
    <div className={`${styles[spin]} ${className}`} style={style} aria-hidden="true">
      <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible">
        <g fill="none" stroke={color} strokeLinecap="round">
          <circle cx="100" cy="100" r="97" strokeOpacity="0.5" strokeWidth="0.4" />
          <circle cx="100" cy="100" r="80" strokeOpacity="0.35" strokeWidth="0.3" />
          <circle cx="100" cy="100" r="62" strokeOpacity="0.25" strokeWidth="0.3" strokeDasharray="1 3" />
          <path d={ticks.join("")} strokeOpacity="0.55" strokeWidth="0.35" />
          <g strokeOpacity="0.7" strokeWidth="0.45" dangerouslySetInnerHTML={{ __html: runeRing(71, 30, seed, 5) }} />
          <path d="M100 38 L154 131 L46 131 Z M100 162 L46 69 L154 69 Z" strokeOpacity="0.18" strokeWidth="0.3" />
        </g>
      </svg>
    </div>
  );
}

const STARS = Array.from({ length: 34 }, (_, i) => ({ x: round2(rand(i, 1) * 100), y: round2(rand(i, 2) * 100), r: round2(0.6 + rand(i, 3) * 1.4), d: round2(2 + rand(i, 4) * 4), delay: round2(-rand(i, 5) * 5) }));
const LINKS: [number, number][] = [
  [0, 5], [5, 9], [9, 14], [14, 3], [3, 0], [7, 12], [12, 20], [20, 26], [26, 7], [17, 22], [22, 30], [30, 17],
];
const EMBERS = Array.from({ length: 16 }, (_, i) => ({
  left: round2(rand(i, 6) * 100),
  s: round2(1.5 + rand(i, 7) * 2.5),
  d: round2(9 + rand(i, 8) * 9),
  delay: round2(-rand(i, 9) * 18),
  dx: round2((rand(i, 10) - 0.5) * 120),
  o: round2(0.35 + rand(i, 11) * 0.5),
}));

export function ArcaneBackdrop({
  glow = "#d9bf7f",
  base = "radial-gradient(ellipse 80% 60% at 50% 40%, #18140d 0%, #080b09 75%)",
  className = "",
  circle = "right",
  lite = false,
}: {
  /** skip stars and embers (for stacked plates that already have particles) */
  lite?: boolean;
  glow?: string;
  base?: string;
  className?: string;
  /** where the large rune circle sits */
  circle?: "right" | "center" | "left";
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.removeAttribute("data-paused");
      else el.setAttribute("data-paused", "");
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pos =
    circle === "center"
      ? "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      : circle === "left"
        ? "left-[-18vmin] top-1/2 -translate-y-1/2"
        : "right-[-14vmin] top-1/2 -translate-y-1/2";

  return (
    <div ref={root} data-paused="" aria-hidden="true" className={`${styles.root} pointer-events-none absolute inset-0 overflow-hidden ${className}`} style={{ background: base }}>
      {/* breathing glow */}
      <div className={`${styles.pulse} absolute left-1/2 top-1/2 h-[90vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2 rounded-full`} style={{ background: `radial-gradient(closest-side, ${glow}22, transparent 70%)`, "--d": "7s" } as CSSProperties} />

      {/* drifting constellation */}
      {!lite && (
      <div className={`${styles.drift} absolute inset-[-6%]`} style={{ "--d": "46s" } as CSSProperties}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
          <g stroke={glow} strokeOpacity="0.14" strokeWidth="0.08" vectorEffect="non-scaling-stroke">
            {LINKS.map(([a, b], i) => (
              <line key={i} x1={STARS[a].x} y1={STARS[a].y} x2={STARS[b].x} y2={STARS[b].y} vectorEffect="non-scaling-stroke" strokeWidth="0.6" />
            ))}
          </g>
        </svg>
        {STARS.map((s, i) => (
          <span
            key={i}
            className={`${styles.twinkle} absolute rounded-full`}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.r * 2, height: s.r * 2, background: glow, boxShadow: `0 0 ${s.r * 4}px ${glow}`, "--d": `${s.d}s`, "--delay": `${s.delay}s` } as CSSProperties}
          />
        ))}
      </div>
      )}

      {/* the great rune circles */}
      <div data-arcane-circle className={`absolute aspect-square h-[118vmin] ${pos}`}>
        <RuneCircle color={glow} className="absolute inset-0 opacity-70" style={{ "--d": "140s" } as CSSProperties} seed={3} />
        <RuneCircle color={glow} className="absolute inset-[17%] opacity-50" style={{ "--d": "90s" } as CSSProperties} seed={8} spin="spinRev" />
      </div>

      {/* light sweep */}
      <div className={`${styles.sweep} absolute inset-y-0 left-0 w-[30vw]`} style={{ background: `linear-gradient(90deg, transparent, ${glow}12, transparent)`, "--d": "13s" } as CSSProperties} />

      {/* embers */}
      {!lite && EMBERS.map((e, i) => (
        <span
          key={i}
          className={`${styles.rise} absolute bottom-[-2%] rounded-full`}
          style={{ left: `${e.left}%`, width: e.s, height: e.s, background: glow, boxShadow: `0 0 6px ${glow}`, "--d": `${e.d}s`, "--delay": `${e.delay}s`, "--dx": `${e.dx}px`, "--o": e.o } as CSSProperties}
        />
      ))}
    </div>
  );
}
