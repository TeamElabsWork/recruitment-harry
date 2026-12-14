/**
 * The single source of truth for the hero choreography.
 *
 * A mutable object (not React state) so the WebGL scene can read it every
 * frame without re-rendering. The hero GSAP timeline writes the scroll-driven
 * values; the intro, energy trail and pointer write the rest.
 */
export const hero = {
  // ── scroll timeline (0..1 unless noted) ──
  progress: 0,
  camZ: 17,
  camY: 1.75,
  lookY: 3.4,
  lookZ: -8.8,
  fov: 42,
  pathRunes: 0,
  candleLift: 0,
  gateGlow: 0.18,
  gateRunes: 0,
  insignia: 0,
  ringA: 0,
  ringB: 0,
  ringC: 0,
  serpents: 0,
  pins: 0,
  core: 0,
  dust: 0,
  door: 0,
  beyond: 0,
  shake: 0,
  whiteout: 0,

  // ── intro after the preloader (0 = dark & far, 1 = settled) ──
  intro: 0,

  // ── energy trail fired by the primary CTA ──
  trail: 0,
  trailActive: false,
  flash: 0,

  // ── pointer, normalised to -1..1 and damped in the camera controller ──
  pointerX: 0,
  pointerY: 0,
};

export type HeroValues = typeof hero;

export const HERO_PHASE_BOUNDS = {
  awakening: 0.02,
  unlocking: 0.3,
  beyond: 0.65,
} as const;
