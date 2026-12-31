"use client";

import { memo, type ReactNode } from "react";
import type { HouseId } from "@/config/houses";
import { HOUSE_BY_ID } from "@/config/houses";
import {
  ARCHIVE,
  CHAMBER,
  GATE,
  HIDDEN_MESSAGES,
  INK,
  MAP_H,
  MAP_W,
  SECRET_INK,
  SECRET_PASSAGE,
  WINGS,
  gearPath,
  hash,
  inkLine,
  inkPoly,
  inkRect,
  polygonPath,
  type MapWing,
} from "./mapData";

/**
 * The ink layer of the map: floor plans, border, compass and labels, plus
 * the secret ink revealed by the wand lens. Strokes carry data-stage so the
 * section timeline can draw them in order; labels are clipped by a rect
 * that the timeline widens, so they appear to write themselves.
 *
 * Rendered in its finished state; animation sets the undrawn state on mount.
 */

type Stage = "frame" | "core" | "wings" | "detail" | "compass";

function S({ d, stage, w = 1.6, o }: { d: string; stage: Stage; w?: number; o?: number }) {
  return <path d={d} pathLength={1} data-stage={stage} className="map-ink" strokeWidth={w} opacity={o} />;
}

function C({ cx, cy, r, stage, w = 1.4, fill }: { cx: number; cy: number; r: number; stage: Stage; w?: number; fill?: boolean }) {
  if (fill) return <circle cx={cx} cy={cy} r={r} data-stage={stage} className="map-dot" fill="currentColor" stroke="none" />;
  return <circle cx={cx} cy={cy} r={r} pathLength={1} data-stage={stage} className="map-ink" strokeWidth={w} />;
}

interface LabelProps {
  id: string;
  x: number;
  y: number;
  size: number;
  text: string;
  caps?: boolean;
  anchor?: "start" | "middle";
  order: number;
  rot?: number;
}
function Label({ id, x, y, size, text, caps, anchor = "middle", order, rot = 0 }: LabelProps) {
  const w = Math.ceil(text.length * size * (caps ? 1.08 : 0.5) + size);
  const h = size * 1.6;
  const x0 = anchor === "middle" ? x - w / 2 : x - size * 0.3;
  return (
    <g transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>
      <clipPath id={id}>
        <rect data-label-clip data-w={w} data-order={order} x={x0} y={y - size * 1.1} width={w} height={h} />
      </clipPath>
      <text
        x={x}
        y={y}
        clipPath={`url(#${id})`}
        textAnchor={anchor}
        fill="currentColor"
        stroke="none"
        className={caps ? "map-caps" : "map-script"}
        style={{ fontSize: size }}
      >
        {text}
      </text>
    </g>
  );
}

/* ---------- wing interiors (local coordinates inside a 410 × 260 wing) ---------- */

function wingWalls(doorTop: boolean, seed: number) {
  // outer and inner wall, each one stroke, leaving a doorway at x 190..220
  const outer: [number, number][] = doorTop
    ? [[190, 0], [0, 0], [0, 260], [410, 260], [410, 0], [220, 0]]
    : [[220, 260], [410, 260], [410, 0], [0, 0], [0, 260], [190, 260]];
  const inner: [number, number][] = doorTop
    ? [[190, 9], [9, 9], [9, 251], [401, 251], [401, 9], [220, 9]]
    : [[220, 251], [401, 251], [401, 9], [9, 9], [9, 251], [190, 251]];
  const dy = doorTop ? 0 : 260;
  const swing = doorTop ? `M190 ${dy} A30 30 0 0 0 220 ${dy + 30}` : `M190 ${dy} A30 30 0 0 1 220 ${dy - 30}`;
  return (
    <>
      <S d={inkPoly(outer, seed)} stage="wings" w={2.4} />
      <S d={inkPoly(inner, seed + 9)} stage="wings" w={1.2} />
      <S d={swing} stage="detail" w={0.9} o={0.7} />
    </>
  );
}

function SoftwareWing() {
  const shelves: ReactNode[] = [];
  for (let i = 0; i < 6; i++) {
    const y = 34 + i * 34;
    shelves.push(<S key={`s${i}`} d={inkRect(30, y, 128, 11, i * 3)} stage="detail" w={1.1} />);
    // book spines
    for (let k = 0; k < 9; k++) shelves.push(<S key={`b${i}-${k}`} d={inkLine(38 + k * 14, y + 1, 38 + k * 14, y + 10, i * 9 + k, 0.4)} stage="detail" w={0.7} o={0.75} />);
  }
  const stars: [number, number][] = [];
  for (let i = 0; i < 7; i++) {
    const a = hash(i * 3.1) * Math.PI * 2;
    const r = 10 + hash(i * 5.7) * 30;
    stars.push([330 + Math.cos(a) * r, 130 + Math.sin(a) * r]);
  }
  return (
    <>
      {wingWalls(false, 11)}
      {shelves}
      {[40, 90, 140, 190].map((y) => (
        <C key={y} cx={170} cy={y} r={4.5} stage="detail" w={1.1} />
      ))}
      <C cx={330} cy={130} r={58} stage="wings" w={1.8} />
      <C cx={330} cy={130} r={47} stage="detail" w={0.9} />
      <S d={inkPoly(stars, 4, false, 0.6)} stage="detail" w={0.8} o={0.8} />
      {stars.map(([x, y], i) => (
        <C key={i} cx={x} cy={y} r={2.6} stage="detail" fill />
      ))}
      {/* stair */}
      {Array.from({ length: 7 }, (_, i) => (
        <S key={i} d={inkLine(352 + i * 6, 196, 352 + i * 6, 236, i, 0.4)} stage="detail" w={0.8} />
      ))}
    </>
  );
}

function HardwareWing() {
  return (
    <>
      {wingWalls(false, 21)}
      <S d={gearPath(100, 130, 62, 14, 9)} stage="wings" w={1.6} />
      <C cx={100} cy={130} r={20} stage="detail" w={1.2} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return <S key={i} d={inkLine(100 + Math.cos(a) * 20, 130 + Math.sin(a) * 20, 100 + Math.cos(a) * 44, 130 + Math.sin(a) * 44, i, 0.5)} stage="detail" w={1} />;
      })}
      {[40, 100, 160].map((y, i) => (
        <g key={y}>
          <S d={inkRect(290, y, 92, 22, i * 4)} stage="detail" w={1.2} />
          <S d={inkLine(296, y + 30, 376, y + 30, i + 40, 0.6)} stage="detail" w={0.7} o={0.7} />
        </g>
      ))}
      {/* circuit traces with vias, kept clear of the walkway */}
      <S d={inkPoly([[30, 228], [70, 228], [86, 212], [150, 212]], 31, false, 0.4)} stage="detail" w={0.9} />
      <S d={inkPoly([[30, 240], [110, 240], [126, 226], [160, 226]], 33, false, 0.4)} stage="detail" w={0.9} />
      <S d={inkPoly([[384, 216], [330, 216], [314, 232], [262, 232]], 35, false, 0.4)} stage="detail" w={0.9} />
      {[
        [150, 212],
        [160, 226],
        [262, 232],
        [30, 228],
        [30, 240],
      ].map(([x, y], i) => (
        <C key={i} cx={x} cy={y} r={3} stage="detail" w={0.9} />
      ))}
      {/* furnace */}
      <S d="M24 64 L24 30 A22 22 0 0 1 68 30 L68 64" stage="detail" w={1.2} />
    </>
  );
}

function CreativityWing() {
  const ribs: ReactNode[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ribs.push(<S key={i} d={inkLine(310 + Math.cos(a) * 28, 135 + Math.sin(a) * 28, 310 + Math.cos(a) * 74, 135 + Math.sin(a) * 74, i, 0.5)} stage="detail" w={0.8} />);
  }
  return (
    <>
      {wingWalls(true, 41)}
      <C cx={310} cy={135} r={76} stage="wings" w={1.8} />
      <C cx={310} cy={135} r={28} stage="detail" w={1.1} />
      {ribs}
      {[
        [56, 70],
        [118, 120],
        [60, 180],
      ].map(([x, y], i) => (
        <g key={i}>
          <S d={inkPoly([[x - 18, y + 26], [x, y - 24], [x + 18, y + 26]], i * 5, false, 0.6)} stage="detail" w={1.1} />
          <S d={inkLine(x - 12, y + 6, x + 12, y + 6, i * 7, 0.4)} stage="detail" w={1} />
          <S d={inkRect(x - 14, y - 16, 28, 20, i * 11)} stage="detail" w={0.8} o={0.8} />
        </g>
      ))}
      <S d="M30 236 Q120 214 190 236" stage="detail" w={1} />
    </>
  );
}

function OutreachWing() {
  const routes: ReactNode[] = [];
  const ends: [number, number][] = [
    [480, -40],
    [500, 40],
    [490, 130],
  ];
  ends.forEach(([x, y], i) => {
    routes.push(<S key={i} d={`M${370 + 30} ${45 + (y - 45) * 0.08} Q${440} ${(45 + y) / 2 - 18} ${x} ${y}`} stage="detail" w={0.8} o={0.7} />);
  });
  return (
    <>
      {wingWalls(true, 51)}
      {[60, 110, 160].map((y, i) => (
        <g key={y}>
          <S d={inkRect(30, y, 150, 18, i * 6)} stage="detail" w={1.2} />
          <S d={inkLine(34, y - 8, 176, y - 8, i * 3 + 70, 0.6)} stage="detail" w={0.7} o={0.7} />
          <S d={inkLine(34, y + 26, 176, y + 26, i * 3 + 80, 0.6)} stage="detail" w={0.7} o={0.7} />
        </g>
      ))}
      <C cx={370} cy={45} r={42} stage="wings" w={1.8} />
      <C cx={370} cy={45} r={33} stage="detail" w={0.9} />
      <S d={polygonPath(370, 45, 16, 8, Math.PI / 8)} stage="detail" w={0.9} />
      {routes}
    </>
  );
}

const WING_BODY: Record<HouseId, () => ReactNode> = {
  ravenclaw: SoftwareWing,
  hufflepuff: HardwareWing,
  gryffindor: CreativityWing,
  slytherin: OutreachWing,
};

/* ---------- the map ---------- */

export interface MapInkProps {
  active: HouseId | null;
  onHover: (id: HouseId | null) => void;
  onSelect: (id: HouseId) => void;
  svgRef?: React.Ref<SVGSVGElement>;
}

function Wing({ wing, active, onHover, onSelect, order }: { wing: MapWing; active: boolean; onHover: MapInkProps["onHover"]; onSelect: MapInkProps["onSelect"]; order: number }) {
  const Body = WING_BODY[wing.id];
  const { x, y, w, h } = wing.rect;
  const top = wing.label.y < y;
  const house = HOUSE_BY_ID[wing.id];
  return (
    <g
      data-cursor-house={wing.id}
      className="map-wing"
      style={{ color: active ? wing.tint : INK, cursor: "pointer" }}
      onPointerEnter={(e) => e.pointerType !== "touch" && onHover(wing.id)}
      onPointerLeave={(e) => e.pointerType !== "touch" && onHover(null)}
      onClick={() => onSelect(wing.id)}
    >
      <rect x={x - 14} y={top ? wing.label.y - 46 : y - 8} width={w + 28} height={h + 66} fill="transparent" stroke="none" />
      <rect x={x} y={y} width={w} height={h} fill={wing.tint} stroke="none" className="map-wash" opacity={active ? 0.13 : 0} />
      {/* driven by the section timeline for the finale */}
      <rect x={x} y={y} width={w} height={h} fill={wing.tint} stroke="none" data-finale-wash={wing.id} opacity={0} />
      <g transform={`translate(${x} ${y})`}>
        <Body />
      </g>
      {top ? (
        <>
          <Label id={`mm-l-${wing.id}-a`} x={wing.label.x} y={wing.label.y - 22} size={13} caps text={`${house.numeral} · House of ${house.name}`} order={order} />
          <Label id={`mm-l-${wing.id}-b`} x={wing.label.x} y={wing.label.y + 10} size={31} text={wing.place} order={order + 0.5} />
        </>
      ) : (
        <>
          <Label id={`mm-l-${wing.id}-b`} x={wing.label.x} y={wing.label.y} size={31} text={wing.place} order={order + 0.5} />
          <Label id={`mm-l-${wing.id}-a`} x={wing.label.x} y={wing.label.y + 28} size={13} caps text={`${house.numeral} · House of ${house.name}`} order={order} />
        </>
      )}
    </g>
  );
}

function Compass({ x, y }: { x: number; y: number }) {
  const ticks: ReactNode[] = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r0 = i % 8 === 0 ? 40 : i % 2 === 0 ? 46 : 50;
    ticks.push(<S key={i} d={inkLine(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * 54, Math.sin(a) * 54, i, 0)} stage="compass" w={0.7} />);
  }
  const star = (len: number, wid: number, rot: number, key: string) => (
    <g key={key} transform={`rotate(${rot})`}>
      <S d={`M0 ${-len} L${wid} 0 L0 ${len} L${-wid} 0 Z`} stage="compass" w={1} />
      <S d={`M0 ${-len} L0 ${len}`} stage="compass" w={0.6} o={0.7} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(-9)`}>
      <C cx={0} cy={0} r={58} stage="compass" w={1.4} />
      <C cx={0} cy={0} r={54} stage="compass" w={0.7} />
      {ticks}
      {star(36, 7, 45, "d")}
      {star(50, 9, 0, "m")}
      <C cx={0} cy={0} r={3} stage="compass" fill />
      <Label id="mm-l-north" x={0} y={-66} size={18} caps text="N" order={1} />
    </g>
  );
}

function ChamberPlan() {
  const { cx, cy, r } = CHAMBER;
  const petals: ReactNode[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = a + 0.9;
    petals.push(
      <S key={i} d={`M${cx} ${cy} Q${cx + Math.cos(a) * 46} ${cy + Math.sin(a) * 46} ${cx + Math.cos(b) * 64} ${cy + Math.sin(b) * 64}`} stage="detail" w={1} />,
    );
  }
  return (
    <>
      <S d={polygonPath(cx, cy, r, 8, Math.PI / 8)} stage="core" w={2.4} />
      <S d={polygonPath(cx, cy, r - 9, 8, Math.PI / 8)} stage="core" w={1.1} />
      <C cx={cx} cy={cy} r={66} stage="core" w={1.5} />
      {petals}
      <C cx={cx} cy={cy} r={9} stage="detail" w={1.2} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <C key={i} cx={cx + Math.cos(a) * 80} cy={cy + Math.sin(a) * 80} r={2.4} stage="detail" fill />;
      })}
    </>
  );
}

function Corridors() {
  const L = (x1: number, y1: number, x2: number, y2: number, s: number) => <S key={`${x1}-${y1}-${x2}-${y2}`} d={inkLine(x1, y1, x2, y2, s)} stage="core" w={1.8} />;
  return (
    <>
      {/* east-west gallery */}
      {L(368, 487, 670, 487, 1)}
      {L(368, 513, 670, 513, 2)}
      {L(866, 487, 1168, 487, 3)}
      {L(866, 513, 1168, 513, 4)}
      {/* connectors between upper and lower wings */}
      {L(342, 400, 342, 600, 5)}
      {L(368, 400, 368, 487, 6)}
      {L(368, 513, 368, 600, 7)}
      {L(1194, 400, 1194, 600, 8)}
      {L(1168, 400, 1168, 487, 9)}
      {L(1168, 513, 1168, 600, 10)}
      {/* processional way to the gate */}
      {L(755, 600, 755, 880, 11)}
      {L(781, 600, 781, 880, 12)}
      {/* the way to the Archive */}
      {L(755, ARCHIVE.y + ARCHIVE.h, 755, 352, 13)}
      {L(781, ARCHIVE.y + ARCHIVE.h, 781, 352, 14)}
      {/* flagstone hatching along the processional way */}
      {Array.from({ length: 9 }, (_, i) => (
        <S key={i} d={inkLine(759, 640 + i * 28, 777, 640 + i * 28, i, 0.3)} stage="detail" w={0.6} o={0.55} />
      ))}
    </>
  );
}

function Frame() {
  const corner = (x: number, y: number, sx: number, sy: number, k: string) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
      <S d="M0 34 Q0 0 34 0" stage="frame" w={1.2} />
      <S d="M10 34 Q10 10 34 10" stage="frame" w={0.7} />
      <S d="M16 16 L22 22 M22 16 L16 22" stage="frame" w={0.8} />
    </g>
  );
  return (
    <>
      <S d={inkRect(46, 46, MAP_W - 92, MAP_H - 92, 61)} stage="frame" w={2.6} />
      <S d={inkRect(60, 60, MAP_W - 120, MAP_H - 120, 67)} stage="frame" w={1} />
      {corner(66, 66, 1, 1, "tl")}
      {corner(MAP_W - 66, 66, -1, 1, "tr")}
      {corner(66, MAP_H - 66, 1, -1, "bl")}
      {corner(MAP_W - 66, MAP_H - 66, -1, -1, "br")}
      {/* cartouche */}
      <S d={inkRect(568, 72, 400, 46, 71)} stage="frame" w={1.4} />
      <S d="M568 72 Q552 95 568 118 M968 72 Q984 95 968 118" stage="frame" w={1.2} />
    </>
  );
}

export const MapInk = memo(function MapInk({ active, onHover, onSelect, svgRef }: MapInkProps) {
  const chamberArc = `M${CHAMBER.cx - 132} ${CHAMBER.cy} A132 132 0 0 1 ${CHAMBER.cx + 132} ${CHAMBER.cy}`;
  return (
    <svg ref={svgRef} viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="absolute inset-0 h-full w-full" role="img" aria-label="Ink map of the E Labs grounds: four house wings around the Chamber of Innovation">
      <defs>
        <path id="mm-chamber-arc" d={chamberArc} />
      </defs>

      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" style={{ color: INK }}>
        <Frame />
        <Label id="mm-l-title" x={768} y={103} size={17} caps text="The Grounds of E Labs" order={0} />

        <Corridors />
        <ChamberPlan />
        <text className="map-script" fill="currentColor" stroke="none" style={{ fontSize: 21 }} data-fade>
          <textPath href="#mm-chamber-arc" startOffset="50%" textAnchor="middle">
            The Chamber of Innovation
          </textPath>
        </text>

        <S d={inkRect(ARCHIVE.x, ARCHIVE.y, ARCHIVE.w, ARCHIVE.h, 81)} stage="core" w={2} />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <C cx={ARCHIVE.x + 30 + i * 35} cy={ARCHIVE.y + 22} r={4} stage="detail" w={1} />
            <C cx={ARCHIVE.x + 30 + i * 35} cy={ARCHIVE.y + 78} r={4} stage="detail" w={1} />
          </g>
        ))}
        <Label id="mm-l-archive" x={768} y={ARCHIVE.y + 57} size={22} text="The Archive" order={2} />

        {/* gate */}
        <S d={`M${GATE.x - 28} ${GATE.y} L${GATE.x - 28} ${GATE.y - 14} A28 28 0 0 1 ${GATE.x + 28} ${GATE.y - 14} L${GATE.x + 28} ${GATE.y}`} stage="core" w={2} />
        {[0, 1, 2].map((i) => (
          <S key={i} d={inkLine(GATE.x - 34 - i * 6, GATE.y + 6 + i * 7, GATE.x + 34 + i * 6, GATE.y + 6 + i * 7, i, 0.4)} stage="detail" w={1} />
        ))}
        <Label id="mm-l-gate" x={GATE.x + 50} y={GATE.y + 12} size={20} anchor="start" text="The Gate" order={2.5} />

        <Compass x={650} y={792} />

        {WINGS.map((w, i) => (
          <Wing key={w.id} wing={w} order={3 + i} active={active === w.id} onHover={onHover} onSelect={onSelect} />
        ))}
      </g>
    </svg>
  );
});

/**
 * Secret ink, only visible inside the wand lens. A separate layer so moving
 * the lens never repaints the main ink.
 */
export function MapSecret({ lensRef }: { lensRef?: React.Ref<SVGCircleElement> }) {
  return (
    <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="mm-lens-grad">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="55%" stopColor="#fff" stopOpacity={0.85} />
          <stop offset="100%" stopColor="#fff" stopOpacity={0} />
        </radialGradient>
        <mask id="mm-lens" maskUnits="userSpaceOnUse" x={0} y={0} width={MAP_W} height={MAP_H}>
          <rect width={MAP_W} height={MAP_H} fill="#000" />
          <circle ref={lensRef} cx={-500} cy={-500} r={0} fill="url(#mm-lens-grad)" />
        </mask>
      </defs>
      {/* secret ink, only visible inside the lens */}
      <g mask="url(#mm-lens)" style={{ color: SECRET_INK }} fill="currentColor" aria-hidden>
        {HIDDEN_MESSAGES.map((m, i) => (
          <text key={i} x={m.x} y={m.y} textAnchor="middle" className="map-script" transform={`rotate(${m.rot} ${m.x} ${m.y})`} style={{ fontSize: m.size }}>
            {m.lines.map((line, k) => (
              <tspan key={k} x={m.x} dy={k === 0 ? 0 : m.size * 1.15}>
                {line}
              </tspan>
            ))}
          </text>
        ))}
        <path d={SECRET_PASSAGE} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="7 6" />
        <text x={768} y={160} textAnchor="middle" className="map-script" style={{ fontSize: 17 }}>
          a passage few have found
        </text>
      </g>
    </svg>
  );
}
