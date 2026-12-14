import type { SVGProps } from "react";
import { CREST_PATHS } from "@/components/shared/ElabsCrest";
import { HOUSE_BY_ID, type HouseId, type House } from "@/config/houses";

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Gear outline, generated once at module load with rounded coordinates. */
const GEAR = (() => {
  const cx = 100, cy = 118, teeth = 12, ro = 40, ri = 32;
  const parts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const pts = [
      [ri, a0],
      [ro, a0 + step * 0.18],
      [ro, a0 + step * 0.5],
      [ri, a0 + step * 0.68],
    ];
    for (const [r, a] of pts) parts.push(`${r2(cx + Math.cos(a) * r)} ${r2(cy + Math.sin(a) * r)}`);
  }
  return `M${parts.join(" L")} Z M${cx + 13} ${cy} A 13 13 0 1 0 ${cx + 12.99} ${r2(cy - 0.5)} Z`;
})();

const STAR_POINTS: [number, number][] = [
  [68, 96], [90, 80], [117, 90], [134, 116], [110, 142], [82, 134], [100, 113],
];

export const MOTIF_PATHS: Record<House["motif"], { stroke: string; fill?: string }> = {
  constellation: {
    stroke: "M68 96 L90 80 L117 90 L134 116 L110 142 L82 134 L68 96 M90 80 L100 113 L110 142 M100 113 L134 116",
    fill: STAR_POINTS.map(([x, y]) => `M${x + 3.4} ${y} A 3.4 3.4 0 1 1 ${x + 3.39} ${r2(y - 0.2)} Z`).join(" "),
  },
  gear: { stroke: GEAR },
  brush: {
    // A brush laid diagonally, ferrule and a stroke of paint beneath
    stroke: "M134 76 L104 120 M138 80 L108 124 M134 76 L138 80 M104 120 L108 124 M104 120 C 96 126 90 136 82 148 C 92 146 102 140 108 124 M64 156 C 84 150 112 154 140 146",
  },
  envelope: {
    stroke: "M62 94 L138 94 L138 144 L62 144 Z M62 94 L100 124 L138 94 M62 144 L90 118 M138 144 L110 118",
    fill: "M100 132 m-9 0 a 9 9 0 1 0 18 0 a 9 9 0 1 0 -18 0",
  },
};

/**
 * A house crest: the E Labs shield outline carrying the house motif.
 * `drawn` animates the engraving in (stroke-dashoffset via pathLength=1).
 */
export function HouseSigil({
  house,
  drawn = true,
  title,
  ...props
}: SVGProps<SVGSVGElement> & { house: HouseId; drawn?: boolean; title?: string }) {
  const h = HOUSE_BY_ID[house];
  const motif = MOTIF_PATHS[h.motif];
  const gid = `sigil-${house}`;
  const draw = (delay: number) => ({
    strokeDasharray: 1,
    strokeDashoffset: drawn ? 0 : 1,
    transition: `stroke-dashoffset 1.8s cubic-bezier(0.22,1,0.36,1) ${delay}s`,
  });
  return (
    <svg viewBox="0 0 200 240" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} {...props}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#f0dca6" />
          <stop offset="0.4" stopColor={h.palette.metal} />
          <stop offset="0.7" stopColor="#8a7040" />
          <stop offset="1" stopColor="#d4b874" />
        </linearGradient>
        <radialGradient id={`${gid}-field`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor={h.palette.primary} stopOpacity="0.95" />
          <stop offset="1" stopColor={h.palette.bg} stopOpacity="0.95" />
        </radialGradient>
      </defs>
      <path d={CREST_PATHS.shield} fill={`url(#${gid}-field)`} style={{ opacity: drawn ? 1 : 0, transition: "opacity 1.2s ease 0.2s" }} />
      <path d={CREST_PATHS.shield} pathLength={1} fill="none" stroke={`url(#${gid})`} strokeWidth="3" style={draw(0)} />
      <path d={CREST_PATHS.inner} pathLength={1} fill="none" stroke={`url(#${gid})`} strokeWidth="1" opacity="0.7" style={draw(0.25)} />
      <path
        d={motif.stroke}
        pathLength={1}
        fill="none"
        stroke={h.palette.glow}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ ...draw(0.6), filter: `drop-shadow(0 0 4px ${h.palette.glow})` }}
      />
      {motif.fill && (
        <path
          d={motif.fill}
          fill={h.palette.glow}
          style={{ opacity: drawn ? 1 : 0, transition: "opacity 1s ease 1.4s", filter: `drop-shadow(0 0 3px ${h.palette.glow})` }}
        />
      )}
      <text
        x="100"
        y="196"
        textAnchor="middle"
        fill={`url(#${gid})`}
        style={{ fontFamily: "var(--font-display)", fontSize: 20, letterSpacing: 4, opacity: drawn ? 1 : 0, transition: "opacity 1s ease 1.2s" }}
      >
        {h.numeral}
      </text>
    </svg>
  );
}
