/**
 * Shared, mutable state for the duel. The DOM side (ScrollTrigger) writes the
 * scroll target; the WebGL side reads it every frame. Kept outside React so a
 * scroll never causes a re-render.
 */
/** Loading task id: the duel compiles its shaders behind the preloader. */
export const DUEL_TASK = "duel";

export const duelState = {
  /** Scroll progress through the pinned section, 0..1 */
  target: 0,
  /** Frozen composition for reduced motion: time stops, progress is fixed. */
  still: false,
};

/** The five beats of the scroll, as fractions of the section. */
export const BEATS = [
  { id: "circle", n: "I", title: "The Circle", line: "Two wands wake inside the ring.", at: [0.02, 0.15] },
  { id: "charge", n: "II", title: "The Charge", line: "One gathers green. One gathers red.", at: [0.17, 0.32] },
  { id: "cast", n: "III", title: "The Cast", line: "Light leaves the tip. There is no calling it back.", at: [0.34, 0.47] },
  { id: "lock", n: "IV", title: "The Lock", line: "Neither yields. Both learn.", at: [0.5, 0.7] },
  { id: "ember", n: "V", title: "The Ember", line: "Every collision leaves a spark worth keeping.", at: [0.84, 0.98] },
] as const;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Everything the scene needs, derived from scroll progress alone (so it scrubs both ways). */
export function beatsAt(p: number) {
  const arrive = smooth(0.0, 0.16, p);
  const charge = smooth(0.15, 0.33, p);
  const fire = smooth(0.34, 0.45, p);
  const burstT = clamp01((p - 0.735) / 0.15);
  const preBurst = p < 0.735 ? 1 : 0;
  const lock = smooth(0.445, 0.5, p) * preBurst;
  const overload = smooth(0.64, 0.735, p) * preBurst;
  const settle = smooth(0.82, 1.0, p);
  const burstOn = p >= 0.735;
  /** Spell energy in the arena: builds with the charge, drains after the burst. */
  const heat = charge * (burstOn ? 1 - smooth(0, 0.45, burstT) : 1);
  return { arrive, charge, heat, fire, lock, overload, burst: burstOn ? burstT : 0, burstOn, settle, beams: fire > 0.001 && preBurst === 1 };
}

export type Beats = ReturnType<typeof beatsAt>;

export const SPELL = {
  green: "#3dff8e",
  red: "#ff3346",
} as const;
