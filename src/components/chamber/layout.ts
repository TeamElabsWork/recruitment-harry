/**
 * Shared dimensions for the chamber, in metres. A person is ~1.8 m tall;
 * the gate opening is 9.6 m across, more than five times human height.
 */
export const CHAMBER = {
  naveHalfWidth: 7.6,
  aisleWall: 13.5,
  pierRadius: 0.78,
  pierHeight: 9.2,
  /** z positions of the pier pairs, from camera side towards the gate */
  pierZ: [14, 9.5, 5, 0.5, -4],
  ceiling: 26,
  /** front face of the gate wall */
  gateZ: -8.8,
  gateY: 5.6,
  wallDepth: 2.4,
  holeRadius: 4.8,
  doorRadius: 4.75,
  frameOuter: 6.35,
  stepCount: 3,
  stepRise: 0.27,
  stepRun: 0.62,
} as const;

/** Camera framing for the opening composition. */
export const CAMERA_START = {
  position: [0, 1.75, 17] as const,
  lookAt: [0, 5.0, -8.8] as const,
};
