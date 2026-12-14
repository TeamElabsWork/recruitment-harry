import type { CSSProperties } from "react";
import type { House } from "@/config/houses";
import { emblemFor, polyToPath, shieldInner, shieldOutline, SVG_VIEWBOX } from "./crestGeometry";
import styles from "./houses.module.css";

const SHIELD = polyToPath({ outer: shieldOutline() });
const INNER = polyToPath({ outer: shieldInner(0.86) });
const FIELD = polyToPath({ outer: shieldInner(0.875) });

/** SVG version of a house crest: the same heraldry as the WebGL crest. */
export function HouseCrestSvg({ house, className, style }: { house: House; className?: string; style?: CSSProperties }) {
  const p = house.palette;
  const metal = `crest-metal-${house.id}`;
  const gilt = `crest-gilt-${house.id}`;
  const emblem = emblemFor(house.motif).map(polyToPath).join(" ");
  const giltColor = house.id === "creativity" ? "#d9b26a" : p.accent;
  return (
    <svg viewBox={SVG_VIEWBOX} className={className} style={style} aria-hidden focusable="false">
      <defs>
        <linearGradient id={metal} x1="0" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="0.18" stopColor={p.metal} />
          <stop offset="0.55" stopColor={p.metal} stopOpacity="0.55" />
          <stop offset="0.8" stopColor={p.metal} />
          <stop offset="1" stopColor="#2a2a2a" />
        </linearGradient>
        <linearGradient id={gilt} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff3d0" />
          <stop offset="0.4" stopColor={giltColor} />
          <stop offset="0.75" stopColor={giltColor} stopOpacity="0.7" />
          <stop offset="1" stopColor={giltColor} />
        </linearGradient>
        <radialGradient id={`${metal}-field`} cx="0.4" cy="0.3" r="0.9">
          <stop offset="0" stopColor={p.primary} stopOpacity="1" />
          <stop offset="1" stopColor={p.bg} stopOpacity="1" />
        </radialGradient>
      </defs>
      <path d={SHIELD} fill={`url(#${metal})`} />
      <path d={FIELD} fill={`url(#${metal}-field)`} />
      <path d={INNER} fill="none" stroke={`url(#${gilt})`} strokeWidth="1.2" opacity="0.6" />
      <path d={emblem} fill={`url(#${gilt})`} fillRule="evenodd" style={{ filter: `drop-shadow(0 0 6px ${p.glow}55)` }} />
    </svg>
  );
}

/** Deterministic pseudo-random so server and client render the same motes. */
const rand = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const r2 = (n: number) => Math.round(n * 100) / 100;

/** CSS particle field: the lightweight stand-in for the WebGL motif particles. */
export function CssMotes({ glow, count = 22, className }: { glow: string; count?: number; className?: string }) {
  return (
    <div className={`${styles.motes} ${className ?? ""}`} style={{ "--glow": glow } as CSSProperties} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={styles.mote}
          style={
            {
              left: `${r2(rand(i, 1) * 100)}%`,
              top: `${r2(30 + rand(i, 2) * 70)}%`,
              "--s": `${r2(1.5 + rand(i, 3) * 2.5)}px`,
              "--d": `${r2(7 + rand(i, 4) * 8)}s`,
              "--delay": `${r2(-rand(i, 5) * 12)}s`,
              "--dx": `${r2((rand(i, 6) - 0.5) * 60)}px`,
              "--dy": `${r2(-80 - rand(i, 7) * 160)}px`,
              "--o": `${r2(0.35 + rand(i, 8) * 0.5)}`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
