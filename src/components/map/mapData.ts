import type { HouseId } from "@/config/houses";

/**
 * Geometry and copy for the parchment map. Every coordinate lives in the
 * map's own space (MAP_W × MAP_H), which matches the aspect and fold lines
 * of /images/textures/map-parchment.webp.
 */
export const MAP_W = 1536;
export const MAP_H = 1024;

/** Vertical fold lines of the parchment (fractions of the width). */
/** Where the sheet is creased (measured on /images/map/paper.webp). */
export const FOLDS = { left: 499 / MAP_W, right: 1025 / MAP_W };

export const INK = "#3a2614";
export const SECRET_INK = "#7a2c18";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MapWing {
  id: HouseId;
  /** In-world name of the wing, written on the map */
  place: string;
  /** Ink tint used when the wing is highlighted */
  tint: string;
  rect: Rect;
  /** Label anchor (centre) */
  label: { x: number; y: number };
}

export const WINGS: MapWing[] = [
  { id: "ravenclaw", place: "The Infinite Library", tint: "#1f3d6b", rect: { x: 150, y: 140, w: 410, h: 260 }, label: { x: 355, y: 112 } },
  { id: "hufflepuff", place: "The Forge of Circuits", tint: "#18573a", rect: { x: 976, y: 140, w: 410, h: 260 }, label: { x: 1181, y: 112 } },
  { id: "gryffindor", place: "The Atelier of Light", tint: "#7c1d2a", rect: { x: 150, y: 600, w: 410, h: 260 }, label: { x: 355, y: 902 } },
  { id: "slytherin", place: "The Messenger's Hall", tint: "#7a4810", rect: { x: 976, y: 600, w: 410, h: 260 }, label: { x: 1181, y: 902 } },
];

export const CHAMBER = { cx: 768, cy: 500, r: 108 };
export const ARCHIVE: Rect = { x: 668, y: 190, w: 200, h: 100 };
export const GATE = { x: 768, y: 896 };

/** Zones the walker can be "in", for the live caption. Order matters: first match wins. */
export const ZONES: { id: HouseId | "chamber" | "gate"; place: string; rect: Rect }[] = [
  ...WINGS.map((w) => ({ id: w.id, place: w.place, rect: w.rect })),
  { id: "chamber" as const, place: "The Chamber of Innovation", rect: { x: 660, y: 392, w: 216, h: 216 } },
  { id: "gate" as const, place: "The Gate", rect: { x: 700, y: 620, w: 136, h: 340 } },
];

/**
 * The route the footsteps take: in through the gate, across the chamber,
 * then through every wing in turn. Drawn only as footprints, never as a line.
 */
export const WALK_PATH = [
  "M768 940",
  "C772 860 762 760 768 690",
  "C772 640 770 610 766 590",
  "C760 540 720 520 690 506",
  "C600 496 480 504 400 500",
  "C365 499 356 470 355 430",
  // the library: up the reading aisle and back
  "C352 340 350 260 362 210",
  "C372 175 410 178 412 215",
  "C414 260 380 330 368 400",
  // down to the atelier
  "C362 450 350 520 356 600",
  "C352 650 336 700 334 750",
  "C332 800 372 812 380 770",
  "C386 720 372 660 368 600",
  // back across the chamber to the east
  "C366 540 380 503 430 500",
  "C560 497 640 506 690 500",
  "C740 494 800 506 850 500",
  "C950 494 1100 506 1160 500",
  "C1185 499 1182 460 1181 400",
  // the forge
  "C1180 350 1196 270 1210 220",
  "C1222 180 1180 170 1172 215",
  "C1166 260 1196 330 1194 400",
  // and the messenger's hall
  "C1192 460 1178 540 1181 600",
  "C1184 660 1230 720 1270 728",
].join(" ");

/** Ink that only shows under the wand. Original copy, one entry per note. */
export const HIDDEN_MESSAGES: { x: number; y: number; rot: number; size: number; lines: string[] }[] = [
  { x: 646, y: 300, rot: -5, size: 23, lines: ["Curiosity opens", "more doors than", "any key."] },
  { x: 878, y: 322, rot: 4, size: 23, lines: ["The castle", "answers those", "who ask."] },
  { x: 658, y: 648, rot: -3, size: 22, lines: ["Build the thing", "you wish existed."] },
  { x: 880, y: 700, rot: 3, size: 23, lines: ["Every artefact", "here began as", "a question."] },
];

/** A passage drawn only in secret ink, linking the two upper wings over the Archive. */
export const SECRET_PASSAGE = "M560 190 C620 150 680 150 700 170 M836 170 C860 150 920 150 976 190";

/* ---------- helpers ---------- */

/** Deterministic pseudo random in [0, 1). */
export function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const r1 = (v: number) => Math.round(v * 10) / 10;

/** A hand-ruled line: a quadratic with a slight, seeded belly. */
export function inkLine(x1: number, y1: number, x2: number, y2: number, seed = 0, wobble = 1.6) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const off = (hash(seed + x1 * 0.13 + y2 * 0.07) - 0.5) * 2 * wobble;
  return `M${r1(x1)} ${r1(y1)} Q${r1(mx + (-dy / len) * off)} ${r1(my + (dx / len) * off)} ${r1(x2)} ${r1(y2)}`;
}

/** A hand-ruled polyline drawn as one continuous stroke. */
export function inkPoly(points: [number, number][], seed = 0, closed = false, wobble = 1.6) {
  const pts = closed ? [...points, points[0]] : points;
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    d += " " + inkLine(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], seed + i, wobble).replace(/^M[^Q]+/, "");
  }
  return d;
}

/** Closed hand-ruled rectangle, one continuous stroke. */
export function inkRect(x: number, y: number, w: number, h: number, seed = 0) {
  return inkPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], seed, true);
}

export function polygonPath(cx: number, cy: number, r: number, sides: number, rot = 0) {
  let d = "";
  for (let i = 0; i <= sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    d += `${i ? "L" : "M"}${r1(cx + Math.cos(a) * r)} ${r1(cy + Math.sin(a) * r)} `;
  }
  return d + "Z";
}

export function gearPath(cx: number, cy: number, r: number, teeth: number, depth: number) {
  let d = "";
  const n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : r - depth;
    d += `${i ? "L" : "M"}${r1(cx + Math.cos(a) * rr)} ${r1(cy + Math.sin(a) * rr)} `;
  }
  return d + "Z";
}

/** Footprint, toe pointing to -y, about 10 × 22 units. */
export const FOOT_SOLE = "M0.6 -11 C4.6 -10.6 5.4 -5 4.4 -1.2 C3.7 1.6 2.4 2.6 0 2.6 C-2.6 2.6 -3.8 1.4 -4.2 -1.4 C-4.8 -5.6 -3.4 -11.3 0.6 -11 Z";
export const FOOT_HEEL = "M0 5 C2.8 5 3.3 7 3 8.8 C2.6 10.6 1.5 11 0 11 C-1.6 11 -2.6 10.6 -3 8.8 C-3.3 7 -2.8 5 0 5 Z";
