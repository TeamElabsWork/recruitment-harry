import type { House } from "@/config/houses";

/**
 * Original house crests, described once as 2D polygons so the WebGL crest
 * (extruded) and the SVG fallback draw exactly the same heraldry.
 *
 * Units: shield spans x ∈ [-1, 1], y ∈ [-1.25, 1.2]; +y is up.
 */

export type Pt = [number, number];
export interface Poly {
  outer: Pt[];
  holes?: Pt[][];
}

function cubic(p0: Pt, c1: Pt, c2: Pt, p3: Pt, n: number, skipFirst = false): Pt[] {
  const out: Pt[] = [];
  for (let i = skipFirst ? 1 : 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

function circle(cx: number, cy: number, r: number, n = 40, reverse = false): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((reverse ? -i : i) / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

/** A thin bar between two points, as a quad. */
function bar(a: Pt, b: Pt, w: number): Poly {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * w * 0.5;
  const ny = (dx / len) * w * 0.5;
  return {
    outer: [
      [a[0] + nx, a[1] + ny],
      [a[0] - nx, a[1] - ny],
      [b[0] - nx, b[1] - ny],
      [b[0] + nx, b[1] + ny],
    ],
  };
}

function star(cx: number, cy: number, r: number, inner: number, points = 4, rot = Math.PI / 2): Poly {
  const out: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? r : inner;
    const a = rot + (i / (points * 2)) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return { outer: out };
}

/** Heater shield with a gently pointed crown, echoing the E Labs crest. */
export function shieldOutline(): Pt[] {
  const right: Pt[] = [
    ...cubic([0, 1.2], [0.25, 1.06], [0.6, 1.02], [1, 1.0], 18),
    ...cubic([1, 1.0], [1, 0.7], [1, 0.4], [1, 0.1], 6, true),
    ...cubic([1, 0.1], [1, -0.5], [0.55, -0.95], [0, -1.25], 26, true),
  ];
  // right half runs crown → point; the mirrored left half runs point → crown
  const left = right
    .slice(1, -1)
    .reverse()
    .map(([x, y]) => [-x, y] as Pt);
  return [...right, ...left];
}

export function shieldInner(scale = 0.84): Pt[] {
  return shieldOutline().map(([x, y]) => [x * scale, y * scale - 0.02] as Pt);
}

function gearOutline(cx: number, cy: number, rRoot: number, rTip: number, teeth: number): Pt[] {
  const out: Pt[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [a, rRoot],
      [a + step * 0.18, rRoot],
      [a + step * 0.3, rTip],
      [a + step * 0.62, rTip],
      [a + step * 0.74, rRoot],
    ];
    for (const [ang, r] of pts) out.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
  }
  return out;
}

export { gearOutline };

function brushStroke(): Poly[] {
  const c = cubic([-0.52, -0.5], [-0.75, 0.2], [0.05, -0.05], [0.5, 0.56], 40);
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < c.length; i++) {
    const t = i / (c.length - 1);
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(c.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const w = 0.02 + 0.15 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.7) * (1 - t * 0.55);
    left.push([c[i][0] - (dy / len) * w, c[i][1] + (dx / len) * w]);
    right.push([c[i][0] + (dy / len) * w, c[i][1] - (dx / len) * w]);
  }
  return [
    { outer: [...left, ...right.reverse()] },
    { outer: circle(0.36, -0.28, 0.06, 24) },
    { outer: circle(0.5, -0.12, 0.035, 20) },
    { outer: circle(0.22, -0.44, 0.03, 20) },
  ];
}

function constellation(): Poly[] {
  const nodes: Pt[] = [
    [-0.48, -0.2],
    [-0.22, 0.12],
    [0.08, 0.02],
    [0.32, 0.38],
    [0.5, 0.08],
    [0.2, -0.36],
  ];
  const sizes = [0.09, 0.07, 0.13, 0.08, 0.07, 0.09];
  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [2, 5],
  ];
  const ring: Poly = { outer: circle(0, 0.02, 0.66, 72), holes: [circle(0, 0.02, 0.62, 72, true)] };
  return [
    ring,
    ...edges.map(([a, b]) => bar(nodes[a], nodes[b], 0.022)),
    ...nodes.map((p, i) => star(p[0], p[1], sizes[i], sizes[i] * 0.28)),
  ];
}

function gears(): Poly[] {
  return [
    { outer: gearOutline(0, 0.04, 0.42, 0.54, 12), holes: [circle(0, 0.04, 0.2, 40, true)] },
    { outer: circle(0, 0.04, 0.1, 32) },
    bar([0, 0.04], [0.31, 0.04], 0.05),
    bar([0, 0.04], [-0.155, 0.31], 0.05),
    bar([0, 0.04], [-0.155, -0.23], 0.05),
  ];
}

function envelope(): Poly[] {
  const w = 0.56;
  const h = 0.36;
  const cy = 0.0;
  const frame: Poly = {
    outer: [
      [-w, cy - h],
      [w, cy - h],
      [w, cy + h],
      [-w, cy + h],
    ],
    holes: [
      [
        [-w + 0.055, cy + h - 0.055],
        [w - 0.055, cy + h - 0.055],
        [w - 0.055, cy - h + 0.055],
        [-w + 0.055, cy - h + 0.055],
      ],
    ],
  };
  const tip: Pt = [0, cy - 0.06];
  return [
    frame,
    bar([-w + 0.03, cy + h - 0.03], tip, 0.05),
    bar([w - 0.03, cy + h - 0.03], tip, 0.05),
    { outer: circle(tip[0], tip[1], 0.12, 32) },
    star(0, 0.62, 0.1, 0.03, 4),
  ];
}

export function emblemFor(motif: House["motif"]): Poly[] {
  switch (motif) {
    case "constellation":
      return constellation();
    case "gear":
      return gears();
    case "brush":
      return brushStroke();
    case "envelope":
      return envelope();
  }
}

// ───────────────────────── SVG helpers ─────────────────────────

const f = (n: number) => (Math.round(n * 1000) / 10).toString();

function ring(pts: Pt[]) {
  return `M${pts.map(([x, y]) => `${f(x)} ${f(-y)}`).join(" L")} Z`;
}

/** SVG path data (viewBox "-115 -128 230 260"), evenodd fill. */
export function polyToPath(p: Poly) {
  return [ring(p.outer), ...(p.holes ?? []).map(ring)].join(" ");
}

export const SVG_VIEWBOX = "-115 -128 230 260";
