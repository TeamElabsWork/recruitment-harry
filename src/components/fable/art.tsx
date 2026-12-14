/**
 * Procedural papercut art for the fable. Everything is SVG paths: no images.
 *
 * Coordinates: the puppet box is 1200 × 1000 units, ground line ≈ 800.
 * A <Piece> is an absolutely positioned div (so GSAP and CSS can move it on
 * the compositor) holding an SVG whose user units equal box units.
 */
import type { CSSProperties, ReactNode } from "react";
import styles from "./fable.module.css";
import type { RelicKind } from "./story";

export const INK = "#080504";
export const RIM = "rgba(236,176,98,0.22)";
export const GOLD = "#d9bf7f";

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(4)}%`;
const f1 = (n: number) => n.toFixed(1);

/* ── Deterministic randomness (same on server and client) ─────────────── */

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── Piece and glow ───────────────────────────────────────────────────── */

interface PieceProps {
  f?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Override the SVG viewBox (defaults to `0 0 w h`). */
  vb?: string;
  className?: string;
  style?: CSSProperties;
  /** Wrap the SVG in an animated inner div (bob / sway). */
  inner?: string;
  innerStyle?: CSSProperties;
  /** HTML children rendered next to the SVG (glows). */
  extra?: ReactNode;
  children?: ReactNode;
}

export function Piece({ f, x, y, w, h, vb, className, style, inner, innerStyle, extra, children }: PieceProps) {
  const svg =
    children !== undefined ? (
      <svg viewBox={vb ?? `0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden focusable="false">
        {children}
      </svg>
    ) : null;
  return (
    <div
      data-f={f}
      className={`${styles.piece} ${className ?? ""}`}
      style={{ left: pct(x, 1200), top: pct(y, 1000), width: pct(w, 1200), height: pct(h, 1000), ...style }}
    >
      {inner ? (
        <div className={inner} style={innerStyle}>
          {extra}
          {svg}
        </div>
      ) : (
        <>
          {extra}
          {svg}
        </>
      )}
    </div>
  );
}

/** A soft radial light centred on (x, y), radius r, in box units. */
export function Glow({ f, x, y, r, rx, color, className, style }: { f?: string; x: number; y: number; r: number; rx?: number; color: string; className?: string; style?: CSSProperties }) {
  const w = rx ?? r;
  return (
    <div
      data-f={f}
      className={`${styles.glow} ${className ?? ""}`}
      style={{
        left: pct(x - w, 1200),
        top: pct(y - r, 1000),
        width: pct(w * 2, 1200),
        height: pct(r * 2, 1000),
        background: `radial-gradient(closest-side, ${color}, rgba(0,0,0,0) 100%)`,
        ...style,
      }}
    />
  );
}

/* ── Landscape generators ─────────────────────────────────────────────── */

/** A papercut ridge: straight cuts between jittered peaks. */
export function ridge(seed: number, x0: number, x1: number, base: number, amp: number, step: number, bottom: number) {
  const r = rng(seed);
  const pts: [number, number][] = [];
  for (let x = x0; x <= x1; x += step * (0.7 + r() * 0.6)) {
    const n = Math.sin(x * 0.0042 + seed) * 0.55 + Math.sin(x * 0.0123 + seed * 1.7) * 0.3 + (r() - 0.5) * 0.5;
    pts.push([x, base - amp * (0.5 + n * 0.7)]);
  }
  pts.push([x1, pts[pts.length - 1][1]]);
  const d = `M${x0} ${bottom} ` + pts.map(([x, y]) => `L${f1(x)} ${f1(y)}`).join(" ") + ` L${x1} ${bottom} Z`;
  return { d, pts };
}

export function pine(x: number, y: number, h: number) {
  const p = (dx: number, dy: number) => `${f1(x + dx * h)} ${f1(y - dy * h)}`;
  return `M${p(0, 1)} L${p(0.16, 0.66)} L${p(0.08, 0.66)} L${p(0.26, 0.34)} L${p(0.12, 0.34)} L${p(0.34, 0.04)} L${p(0.04, 0.04)} L${p(0.04, -0.06)} L${p(-0.04, -0.06)} L${p(-0.04, 0.04)} L${p(-0.34, 0.04)} L${p(-0.12, 0.34)} L${p(-0.26, 0.34)} L${p(-0.08, 0.66)} L${p(-0.16, 0.66)} Z`;
}

/** Grass blades along a ground edge. */
export function grass(seed: number, x0: number, x1: number, y: number, bottom: number) {
  const r = rng(seed);
  let d = `M${x0} ${bottom} L${x0} ${y}`;
  for (let x = x0; x < x1; x += 5 + r() * 7) {
    const h = 4 + r() * r() * 22;
    const lean = (r() - 0.5) * 8;
    d += ` L${f1(x)} ${f1(y + (r() - 0.5) * 3)} L${f1(x + 2 + lean)} ${f1(y - h)} L${f1(x + 4)} ${f1(y)}`;
  }
  return d + ` L${x1} ${y} L${x1} ${bottom} Z`;
}

/** A gnarled bare tree: one stroked path per branch depth. */
export function tree(seed: number, x: number, y: number, len: number, depth = 6) {
  const r = rng(seed);
  const out: string[] = Array.from({ length: depth + 1 }, () => "");
  const grow = (x0: number, y0: number, a: number, l: number, d: number) => {
    const x2 = x0 + Math.cos(a) * l;
    const y2 = y0 + Math.sin(a) * l;
    const bend = (r() - 0.5) * l * 0.5;
    const cx = (x0 + x2) / 2 + Math.cos(a + Math.PI / 2) * bend;
    const cy = (y0 + y2) / 2 + Math.sin(a + Math.PI / 2) * bend;
    out[d] += `M${f1(x0)} ${f1(y0)} Q${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)} `;
    if (d >= depth) return;
    const n = d < 1 ? 2 : r() < 0.35 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * (0.55 + r() * 0.35);
      grow(x2, y2, a + spread + (r() - 0.5) * 0.35, l * (0.66 + r() * 0.14), d + 1);
    }
  };
  grow(x, y, -Math.PI / 2 + (r() - 0.5) * 0.2, len, 0);
  return out;
}

export function TreeShape({ seed, x, y, len, width }: { seed: number; x: number; y: number; len: number; width: number }) {
  const layers = tree(seed, x, y, len);
  return (
    <g fill="none" stroke={INK} strokeLinecap="round">
      <path d={`M${x - width * 1.6} ${y + 6} Q${x - width * 0.4} ${y - width} ${x - width * 0.45} ${y - len * 0.35} L${x + width * 0.45} ${y - len * 0.35} Q${x + width * 0.4} ${y - width} ${x + width * 1.8} ${y + 6} Z`} fill={INK} stroke="none" />
      {layers.map((d, i) => (
        <path key={i} d={d} strokeWidth={Math.max(0.8, width * Math.pow(0.6, i))} />
      ))}
    </g>
  );
}

/* ── The Chamber gate (340 × 470) ─────────────────────────────────────── */

const crenels = (() => {
  let d = "";
  for (let x = 84; x < 256; x += 22) d += ` L${x} 150 L${x} 136 L${x + 12} 136 L${x + 12} 150`;
  return d;
})();

export const GATE = {
  body:
    `M-30 470 L-30 452 L0 440 L0 124 L-8 124 L40 6 L88 124 L80 124 L80 150` +
    crenels +
    ` L260 150 L260 124 L252 124 L300 6 L348 124 L340 124 L340 440 L370 452 L370 470 Z` +
    // Arch opening
    ` M110 470 L110 268 C110 226 138 200 170 184 C202 200 230 226 230 268 L230 470 Z` +
    // Tower windows
    ` M32 214 L32 250 L48 250 L48 214 C48 204 40 198 40 198 C40 198 32 204 32 214 Z` +
    ` M292 214 L292 250 L308 250 L308 214 C308 204 300 198 300 198 C300 198 292 204 292 214 Z` +
    ` M35 320 L35 344 L45 344 L45 320 C45 314 40 310 40 310 C40 310 35 314 35 320 Z` +
    ` M295 320 L295 344 L305 344 L305 320 C305 314 300 310 300 310 C300 310 295 314 295 320 Z` +
    // Oculus over the arch
    ` M170 104 m-17 0 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0 Z`,
  /** Raised gable and finial over the arch */
  gable: "M96 150 C120 120 150 100 170 62 C190 100 220 120 244 150 Z M166 62 L170 30 L174 62 Z",
  /** Stones around the arch */
  voussoirs: "M100 470 L100 266 C100 218 134 190 170 172 C206 190 240 218 240 266 L240 470",
  leafL: "M0 286 L0 84 C0 42 30 16 60 0 L60 286 Z",
  leafR: "M60 286 L60 84 C60 42 30 16 0 0 L0 286 Z",
};

export function GateShape() {
  return (
    <g>
      <path d={GATE.body} fill={INK} fillRule="evenodd" stroke={RIM} strokeWidth="1.2" />
      <path d={GATE.gable} fill={INK} fillRule="evenodd" stroke={RIM} strokeWidth="1" />
      <path d={GATE.voussoirs} fill="none" stroke="rgba(236,176,98,0.16)" strokeWidth="3" strokeDasharray="14 5" />
      <path d="M170 104 m-17 0 l34 0 M170 87 l0 34" stroke={INK} strokeWidth="3" />
    </g>
  );
}

export function LeafShape({ side }: { side: "l" | "r" }) {
  const planks = [12, 24, 36, 48].map((x) => `M${x} ${side === "l" ? 286 : 286} L${x} ${side === "l" ? 10 + x * 0.6 : 10 + (60 - x) * 0.6}`).join(" ");
  return (
    <g>
      <path d={side === "l" ? GATE.leafL : GATE.leafR} fill="#0e0805" stroke="rgba(236,176,98,0.28)" strokeWidth="1" />
      <path d={planks} stroke="rgba(150,98,50,0.22)" strokeWidth="1" />
      <path d="M0 120 L60 120 M0 220 L60 220" stroke="rgba(150,98,50,0.4)" strokeWidth="3" />
      <circle cx={side === "l" ? 54 : 6} cy="170" r="3.2" fill="none" stroke="rgba(217,191,127,0.6)" strokeWidth="1.4" />
    </g>
  );
}

/* ── Apprentices (120 × 220, facing right, feet on y = 216) ──────────── */

export type FigureKind = "proud" | "curious" | "kind" | "bold";
export type FigureProp = "staff" | "book" | "key" | "lens" | "brush" | "lantern" | "none";

const cuts = (xs: number[], y: number) => xs.map((x) => ` M${x} ${y - 4} L${x + 3} ${y} L${x} ${y + 4} L${x - 3} ${y} Z`).join("");
const eye = (x: number, y: number) => ` M${x + 1.6} ${y} a1.6 1.6 0 1 0 -3.2 0 a1.6 1.6 0 1 0 3.2 0 Z`;

/** Profile silhouettes with papercut details (eye and hem cuts, even-odd). */
const FIGURE_PATHS = {
  proud:
    "M34 18 C46 12 66 12 76 20 C80 23 81 27 80 30 L78 31 L80 35 L86 40 L80 42 L81 45 L78 49 C76 51 74 52 73 54 L78 58 C82 62 84 66 85 70 L92 84 L100 92 L104 90 L107 94 L104 99 L96 99 C90 98 86 94 84 90 C84 110 88 140 92 170 L96 186 L100 204 L110 210 L111 214 L94 214 L90 204 L86 190 L80 190 L72 204 L66 214 L56 214 L56 210 L64 202 L70 186 C58 190 40 194 20 200 C24 180 28 150 32 120 C34 96 38 76 44 60 C38 50 34 34 34 18 Z" +
    cuts([46, 58, 70], 160) +
    eye(76, 35),
  curious:
    "M40 34 C44 20 60 14 72 18 C80 21 84 27 84 32 L82 34 L84 38 L90 43 L84 45 L85 48 L81 52 C79 54 77 55 76 57 L82 62 C86 66 88 70 89 74 L94 86 L98 96 L92 102 L86 96 C84 92 84 90 83 88 C84 110 86 140 90 170 L94 186 L98 204 L108 210 L109 214 L92 214 L88 204 L84 190 L78 190 L70 204 L64 214 L54 214 L54 210 L62 202 L68 186 C56 190 42 194 26 196 C28 176 28 150 30 124 C30 100 32 80 38 66 C34 56 36 44 40 34 Z" +
    cuts([44, 56, 68], 160),
  kind:
    "M20 40 C26 26 44 16 62 18 C72 20 78 26 78 32 L76 34 L78 38 L84 43 L78 45 L79 48 L75 52 C73 54 71 55 70 57 L76 62 C80 66 82 70 83 74 L92 90 L98 100 L102 102 L101 107 L95 108 L90 104 C86 100 84 96 82 92 C83 112 86 140 90 170 L94 186 L98 204 L108 210 L109 214 L92 214 L88 204 L84 190 L78 190 L70 204 L64 214 L54 214 L54 210 L62 202 L68 186 C56 190 44 192 30 194 C32 176 32 150 34 124 C34 100 34 82 38 68 C30 60 22 52 20 40 Z" +
    cuts([48, 60, 72], 160) +
    eye(72, 37),
} as Record<FigureKind, string>;
// The bold one shares the proud one's stance; the plume and cape set them apart.
FIGURE_PATHS.bold = FIGURE_PATHS.proud;

/** Where each figure's forward hand is. */
const HAND: Record<FigureKind, [number, number]> = {
  proud: [106, 95],
  curious: [95, 93],
  kind: [100, 106],
  bold: [106, 95],
};

export function RelicMini({ kind, x, y, s = 1 }: { kind: RelicKind; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {kind === "key" && (
        <g fill="none" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round">
          <circle cx="0" cy="0" r="6" />
          <path d="M0 6 L0 24 M0 18 L5 18 M0 22 L6 22" />
        </g>
      )}
      {kind === "lens" && (
        <g fill="none" stroke={GOLD} strokeWidth="1.6">
          <circle cx="0" cy="0" r="8" />
          <circle cx="0" cy="0" r="4" strokeWidth="0.8" />
        </g>
      )}
      {kind === "brush" && (
        <g>
          <path d="M0 -16 L0 4" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M-3 4 L3 4 L2.4 9 C3 14 1.4 18 0 22 C-1.4 18 -3 14 -2.4 9 Z" fill={GOLD} />
        </g>
      )}
      {kind === "lantern" && (
        <g>
          <path d="M0 -10 L0 0" stroke={INK} strokeWidth="1.4" />
          <path d="M-7 2 C-6 -2 6 -2 7 2 Z M-6 2 L6 2 L8 8 L8 20 L6 25 L-6 25 L-8 20 L-8 8 Z" fill={INK} stroke="rgba(236,176,98,0.5)" strokeWidth="0.8" />
          <path d="M-5 8 L5 8 L5 21 L-5 21 Z" fill="#e8a854" />
          <path d="M0 20 C-3 17 -2 13 0 10 C2 13 3 17 0 20 Z" fill="#ffe1a6" />
        </g>
      )}
    </g>
  );
}

export function FigureShape({ kind, prop = "none" }: { kind: FigureKind; prop?: FigureProp }) {
  const [hx, hy] = HAND[kind];
  return (
    <g>
      {/* The puppeteer's rods, running down out of sight */}
      <path d={`M56 130 L50 640 M${hx - 3} ${hy + 2} L${hx + 12} 640`} stroke="rgba(8,5,4,0.85)" strokeWidth="1.3" />
      {prop === "staff" && (
        <g>
          <path d="M102 214 L110 12" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M110 12 c-7 -2 -9 -10 -3 -13 c5 -2 9 3 6 7" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
      {kind === "bold" && (
        <g>
          {/* a plume in the cap and a cape thrown back */}
          <path d="M44 22 C32 8 40 -4 58 2 C48 4 44 10 48 18 Z" fill={INK} stroke={RIM} strokeWidth="0.8" />
          <path d="M40 66 C26 98 16 150 8 198 L24 199 C30 150 36 112 46 80 Z" fill={INK} stroke={RIM} strokeWidth="0.8" />
        </g>
      )}
      {kind === "kind" && <path d="M44 60 C32 62 18 58 4 66 C12 70 28 70 44 66 Z M46 64 C38 74 30 80 20 92 C30 88 40 80 48 70 Z" fill={INK} />}
      {kind === "curious" && (
        <g>
          <path d="M38 70 L70 110" stroke={INK} strokeWidth="2.5" />
          <path d="M22 104 C20 92 40 90 42 104 L42 124 C42 132 22 132 22 124 Z" fill={INK} stroke={RIM} strokeWidth="0.8" />
        </g>
      )}
      <path d={FIGURE_PATHS[kind]} fill={INK} fillRule="evenodd" stroke={RIM} strokeWidth="1" />
      {kind === "curious" && <circle cx="82" cy="38.5" r="3" fill="none" stroke={GOLD} strokeWidth="0.8" />}
      {prop === "book" && <path d="M86 86 l14 -3 l3 18 l-14 3 Z" fill={INK} stroke={RIM} strokeWidth="0.8" />}
      {prop === "key" && <RelicMini kind="key" x={hx + 2} y={hy + 8} />}
      {prop === "lens" && <RelicMini kind="lens" x={hx + 6} y={hy - 2} />}
      {prop === "brush" && <RelicMini kind="brush" x={hx + 2} y={hy - 6} />}
      {prop === "lantern" && <RelicMini kind="lantern" x={hx + 1} y={hy + 12} />}
    </g>
  );
}

/* ── Relic symbols (200 × 200, line-drawn) ────────────────────────────── */

function lensIris() {
  let d = "";
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const b = a + 1.45;
    d += `M${f1(100 + Math.cos(a) * 44)} ${f1(100 + Math.sin(a) * 44)} L${f1(100 + Math.cos(b) * 15)} ${f1(100 + Math.sin(b) * 15)} `;
  }
  return d;
}

function ticks(cx: number, cy: number, r0: number, r1: number, n: number, every = 1) {
  let d = "";
  for (let k = 0; k < n; k++) {
    if (k % every) continue;
    const a = (k / n) * Math.PI * 2;
    d += `M${f1(cx + Math.cos(a) * r0)} ${f1(cy + Math.sin(a) * r0)} L${f1(cx + Math.cos(a) * r1)} ${f1(cy + Math.sin(a) * r1)} `;
  }
  return d;
}

export const RELIC_PATHS: Record<RelicKind, string[]> = {
  key: [
    "M100 28 a34 34 0 1 1 -0.01 0 Z",
    "M100 42 Q114 62 100 82 Q86 62 100 42 Z M80 62 Q100 74 120 62 Q100 50 80 62 Z",
    "M88 100 L112 100 M100 96 L100 182",
    "M100 146 L124 146 L124 158 L112 158 M100 166 L128 166 L128 180 L100 180",
  ],
  lens: [
    "M100 44 a56 56 0 1 1 -0.01 0 Z",
    "M100 56 a44 44 0 1 1 -0.01 0 Z",
    lensIris(),
    ticks(100, 100, 62, 72, 24, 2) + ticks(100, 100, 62, 67, 24),
  ],
  brush: [
    "M100 12 a7 7 0 1 1 -0.01 0 Z M100 26 L100 104",
    "M86 104 L114 104 L111 128 L89 128 Z M88 116 L112 116",
    "M89 128 C82 146 88 164 100 186 C112 164 118 146 111 128",
    "M44 186 C70 174 92 196 118 182 C134 174 148 176 158 184",
  ],
  lantern: [
    "M100 14 a10 10 0 1 1 -0.01 0 Z M100 34 L100 42",
    "M66 60 C70 40 130 40 134 60 Z",
    "M72 60 L128 60 L138 76 L138 146 L128 162 L72 162 L62 146 L62 76 Z M84 62 L84 160 M116 62 L116 160",
    "M100 140 C84 126 90 106 100 88 C110 106 116 126 100 140 Z M76 172 L124 172 M86 182 L114 182",
  ],
};

export function RelicShape({ kind, glow = true }: { kind: RelicKind; glow?: boolean }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {glow &&
        RELIC_PATHS[kind].map((d, i) => (
          <path key={`g${i}`} d={d} stroke="rgba(233,178,96,0.22)" strokeWidth="9" pathLength={1} strokeDasharray="1" data-draw />
        ))}
      {RELIC_PATHS[kind].map((d, i) => (
        <path key={i} d={d} stroke={GOLD} strokeWidth="2.6" pathLength={1} strokeDasharray="1" data-draw />
      ))}
    </g>
  );
}

/* ── The Shared Light: the merged emblem (300 × 300) ──────────────────── */

const star4 = (x: number, y: number, r: number) =>
  `M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`;

export const EMBLEM_PATHS = {
  outer: "M150 22 L278 150 L150 278 L22 150 Z",
  inner: "M150 46 L254 150 L150 254 L46 150 Z",
  spine: "M110 98 L110 202",
  // The spine is the brush: a ferrule and a bristle tip above the key's bar
  brush: "M105 98 L115 98 L114 90 L106 90 Z M106 90 C103 84 106 78 110 70 C114 78 117 84 114 90",
  bars: [
    // Top bar ends in a key's bit
    "M110 98 L186 98 L186 110 L176 110",
    // Middle bar ends in a lens
    "M110 150 L168 150 M183 150 m-11 0 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0",
    // Bottom bar ends in a flame
    "M110 202 L178 202 M190 208 C182 200 184 190 190 182 C196 190 198 200 190 208 Z",
  ],
  stars: [star4(150, 6, 10), star4(294, 150, 10), star4(150, 294, 10), star4(6, 150, 10)].join(" "),
};

export function EmblemShape({ drawn = false }: { drawn?: boolean }) {
  const off = drawn ? 0 : undefined;
  const strokes = [EMBLEM_PATHS.outer, EMBLEM_PATHS.inner, EMBLEM_PATHS.spine, EMBLEM_PATHS.brush, ...EMBLEM_PATHS.bars];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={EMBLEM_PATHS.inner} fill="rgba(40,22,10,0.55)" stroke="none" data-fill />
      {strokes.map((d, i) => (
        <path key={`g${i}`} d={d} stroke="rgba(233,178,96,0.2)" strokeWidth="10" pathLength={1} strokeDasharray="1" strokeDashoffset={off} data-draw />
      ))}
      {strokes.map((d, i) => (
        <path key={i} d={d} stroke={GOLD} strokeWidth={i < 2 ? 2.2 : i === 3 ? 2.6 : 4} pathLength={1} strokeDasharray="1" strokeDashoffset={off} data-draw />
      ))}
      <path d={EMBLEM_PATHS.stars} fill={GOLD} data-stars />
    </g>
  );
}

/* ── Key chapter: a receding corridor of arches (frame 560 × 640) ─────── */

export const ARCH = {
  frame:
    "M-60 640 L-60 250 C-60 50 120 -40 280 -70 C440 -40 620 50 620 250 L620 640 Z M70 640 L70 270 C70 170 170 95 280 70 C390 95 490 170 490 270 L490 640 Z",
  trim: "M58 640 L58 268 C58 160 166 82 280 56 C394 82 502 160 502 268 L502 640",
  leafL: "M0 570 L0 200 C0 100 100 25 210 0 L210 570 Z",
  leafR: "M210 570 L210 200 C210 100 110 25 0 0 L0 570 Z",
};

export const ARCH_SCALES = [1, 0.7, 0.5, 0.36, 0.26];
export const VP = { x: 600, y: 520 };

export function archBox(i: number) {
  const s = ARCH_SCALES[i];
  const w = 560 * s;
  const h = 640 * s;
  const bottom = VP.y + (812 - VP.y) * s;
  return { s, x: VP.x - w / 2, y: bottom - h, w, h };
}

export function ArchFrame({ depth }: { depth: number }) {
  const tone = ["#0b0705", "#140c07", "#1d120a", "#26170c", "#2f1d0f"][depth];
  return (
    <g>
      <path d={ARCH.frame} fill={tone} fillRule="evenodd" />
      <path d={ARCH.trim} fill="none" stroke="rgba(236,176,98,0.3)" strokeWidth={2.2 / Math.max(0.4, ARCH_SCALES[depth])} />
      <path d="M-60 250 C-60 50 120 -40 280 -70 C440 -40 620 50 620 250" fill="none" stroke="rgba(236,176,98,0.2)" strokeWidth="3" />
      <path d="M-60 262 L70 262 M490 262 L620 262" stroke="rgba(236,176,98,0.25)" strokeWidth="6" />
    </g>
  );
}

export function ArchLeaf({ side }: { side: "l" | "r" }) {
  const xs = [42, 84, 126, 168];
  return (
    <g>
      <path d={side === "l" ? ARCH.leafL : ARCH.leafR} fill="#0f0905" stroke="rgba(236,176,98,0.3)" strokeWidth="2" />
      <path d={xs.map((x) => `M${x} 570 L${x} ${side === "l" ? 30 + (210 - x) * 0.05 + (x < 100 ? 120 - x : 0) : 30 + (x < 110 ? 0 : x - 110)}`).join(" ")} stroke="rgba(150,98,50,0.2)" strokeWidth="2" />
      <path d="M0 250 L210 250 M0 430 L210 430" stroke="rgba(150,98,50,0.38)" strokeWidth="7" />
      {side === "r" && <path d="M22 330 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M22 336 L22 352" stroke="rgba(233,178,96,0.7)" strokeWidth="3" fill="none" />}
    </g>
  );
}

/* ── Lens chapter ─────────────────────────────────────────────────────── */

export function gearPath(cx: number, cy: number, r: number, teeth: number, depth: number, holes = 5) {
  const step = (Math.PI * 2) / teeth;
  let d = "";
  for (let k = 0; k < teeth; k++) {
    const a = k * step;
    const p = (rr: number, aa: number) => `${f1(cx + Math.cos(aa) * rr)} ${f1(cy + Math.sin(aa) * rr)}`;
    d += `${k === 0 ? "M" : "L"}${p(r - depth, a)} L${p(r, a + step * 0.18)} L${p(r, a + step * 0.48)} L${p(r - depth, a + step * 0.66)} `;
  }
  d += "Z ";
  const hub = r * 0.18;
  d += `M${f1(cx + hub)} ${cy} a${f1(hub)} ${f1(hub)} 0 1 0 ${f1(-hub * 2)} 0 a${f1(hub)} ${f1(hub)} 0 1 0 ${f1(hub * 2)} 0 Z `;
  for (let k = 0; k < holes; k++) {
    const a = (k / holes) * Math.PI * 2;
    const hx = cx + Math.cos(a) * r * 0.52;
    const hy = cy + Math.sin(a) * r * 0.52;
    const hr = r * 0.17;
    d += `M${f1(hx + hr)} ${f1(hy)} a${f1(hr)} ${f1(hr)} 0 1 0 ${f1(-hr * 2)} 0 a${f1(hr)} ${f1(hr)} 0 1 0 ${f1(hr * 2)} 0 Z `;
  }
  return d;
}

export const LENS_RING = {
  rims: "M250 0 a250 250 0 1 1 -0.01 0 Z M250 22 a228 228 0 1 1 -0.01 0 Z",
  ticks: ticks(250, 250, 232, 246, 120) + ticks(250, 250, 222, 246, 120, 10),
};

/** Lit crescent for a moon phase p ∈ (0, 0.5]. */
export function moonPhase(cx: number, cy: number, r: number, p: number) {
  const rx = Math.abs(Math.cos(p * Math.PI * 2)) * r;
  const sweep = p < 0.25 ? 0 : 1;
  return `M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} A${f1(rx)} ${r} 0 0 ${sweep} ${cx} ${cy - r} Z`;
}

/* ── Lantern chapter: the tower they raised ───────────────────────────── */

export function towerCourse(w: number, h: number, seed: number) {
  const r = rng(seed);
  let joints = `M0 ${h * 0.5} L${w} ${h * 0.5} `;
  for (let x = 12 + r() * 20; x < w - 8; x += 26 + r() * 18) joints += `M${f1(x)} 0 L${f1(x)} ${h * 0.5} `;
  for (let x = 4 + r() * 16; x < w - 8; x += 26 + r() * 18) joints += `M${f1(x)} ${h * 0.5} L${f1(x)} ${h} `;
  return joints;
}

export const LAMP_ROOM =
  "M10 150 L10 60 C10 30 40 10 70 4 C100 10 130 30 130 60 L130 150 Z M30 140 L30 72 C30 58 40 50 50 48 C60 50 70 58 70 72 L70 140 Z M76 140 L76 72 C76 58 86 50 96 48 C106 50 116 58 116 72 L116 140 Z";
