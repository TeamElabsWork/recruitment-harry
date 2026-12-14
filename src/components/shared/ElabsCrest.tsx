import type { SVGProps } from "react";

/**
 * Original E Labs crest. Geometry lives in CREST_PATHS so the preloader can
 * engrave the same strokes with light.
 * viewBox: 0 0 200 240
 */
export const CREST_PATHS = {
  /** Outer shield: pointed gothic arch over a tapering heater shield */
  shield:
    "M100 8 C 128 22 160 26 186 24 L 186 120 C 186 170 150 206 100 232 C 50 206 14 170 14 120 L 14 24 C 40 26 72 22 100 8 Z",
  inner:
    "M100 22 C 124 33 150 37 172 36 L 172 120 C 172 162 142 192 100 214 C 58 192 28 162 28 120 L 28 36 C 50 37 76 33 100 22 Z",
  /** Quartering lines: the four houses */
  cross: "M100 40 L 100 206 M 30 112 L 170 112",
  /** Central roundel */
  roundel: "M100 76 A 36 36 0 1 1 99.99 76 Z",
  /** Blackletter-inspired E monogram */
  monogram:
    "M84 90 L 116 90 L 120 98 L 112 97 L 94 97 L 94 108 L 108 108 L 112 112 L 108 116 L 94 116 L 94 127 L 112 127 L 120 126 L 116 134 L 84 134 L 80 138 L 80 130 L 84 126 L 84 98 L 80 94 L 80 86 Z",
  /** Small stars in each quarter */
  stars:
    "M58 70 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1 Z M142 70 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1 Z M58 150 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1 Z M142 150 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1 Z",
};

export function ElabsCrest({ title = "E Labs crest", ...props }: SVGProps<SVGSVGElement> & { title?: string }) {
  const id = "crest-gold";
  return (
    <svg viewBox="0 0 200 240" role="img" aria-label={title} {...props}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#f0dca6" />
          <stop offset="0.35" stopColor="#c9ab68" />
          <stop offset="0.6" stopColor="#8a7040" />
          <stop offset="0.85" stopColor="#d4b874" />
          <stop offset="1" stopColor="#7d6636" />
        </linearGradient>
      </defs>
      <path d={CREST_PATHS.shield} fill="rgba(8,11,9,0.55)" stroke={`url(#${id})`} strokeWidth="3" />
      <path d={CREST_PATHS.inner} fill="none" stroke={`url(#${id})`} strokeWidth="1.2" opacity="0.8" />
      <path d={CREST_PATHS.cross} fill="none" stroke={`url(#${id})`} strokeWidth="1" opacity="0.45" />
      <path d={CREST_PATHS.roundel} fill="rgba(23,60,44,0.85)" stroke={`url(#${id})`} strokeWidth="2" />
      <path d={CREST_PATHS.monogram} fill={`url(#${id})`} />
      <path d={CREST_PATHS.stars} fill={`url(#${id})`} opacity="0.75" />
    </svg>
  );
}
