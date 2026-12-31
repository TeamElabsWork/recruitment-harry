/**
 * Mutable showcase state shared by the DOM choreography and the R3F canvas.
 * Written by the scroll/pointer handlers, read every frame; never triggers
 * React renders.
 */
export const houseState = {
  /** Continuous house position, 0 (Ravenclaw) … 3 (Slytherin), already eased with holds */
  u: 0,
  /** Pointer in stage space, -1…1 */
  px: 0,
  py: 0,
  /** Crest hovered / domains open (0 or 1); the canvas damps it */
  hover: 0,
  /** Section visible: the canvas only renders while true */
  visible: false,
};

/** Fraction of the scroll track before house I and after house IV that holds still */
export const TRACK_PAD = 0.06;

/** Raw track progress (0…1) at which house i is fully revealed. */
export function progressForHouse(i: number) {
  return TRACK_PAD + (1 - TRACK_PAD * 2) * (i / 3);
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Map raw track progress to the eased house position, holding on each house. */
export function houseFromProgress(p: number) {
  const x = Math.min(1, Math.max(0, (p - TRACK_PAD) / (1 - TRACK_PAD * 2))) * 3;
  const i = Math.min(2, Math.floor(x));
  return i + smoothstep(0.2, 0.8, x - i);
}
