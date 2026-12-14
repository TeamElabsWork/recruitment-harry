"use client";

import type { CSSProperties } from "react";
import styles from "./fable.module.css";
import {
  ARCH_SCALES,
  ArchFrame,
  ArchLeaf,
  EmblemShape,
  FigureShape,
  GateShape,
  Glow,
  INK,
  LAMP_ROOM,
  LENS_RING,
  LeafShape,
  Piece,
  RIM,
  RelicShape,
  TreeShape,
  VP,
  archBox,
  gearPath,
  grass,
  moonPhase,
  pine,
  ridge,
  rng,
  towerCourse,
  type FigureKind,
  type FigureProp,
} from "./art";
import type { RelicKind } from "./story";

/* ── Static data, generated once per module (identical on server and client) ── */

const FAR_BACK = ridge(11, 0, 3600, 250, 210, 110, 1200).d;
const FAR = ridge(4, 0, 3600, 330, 150, 80, 1200).d;
const MID = (() => {
  const r = ridge(23, 0, 3600, 150, 70, 46, 1000);
  const rand = rng(5);
  const pines = r.pts
    .filter(() => rand() < 0.55)
    .map(([x, y]) => pine(x + (rand() - 0.5) * 20, y + 6, 26 + rand() * 34))
    .join(" ");
  return { d: r.d, pines };
})();
const GROUND = grass(9, 0, 3600, 22, 1600);

/** The road to the gate, in near-layer local units (box x + 1200, box y − 768). */
const ROAD = {
  fill: "M980 242 C1260 132 1530 58 1892 40 L1948 40 C1630 72 1500 152 1450 242 Z",
  left: "M980 242 C1260 132 1530 58 1892 40",
  right: "M1450 242 C1500 152 1630 72 1948 40",
  stones: "M1215 242 C1390 140 1600 62 1920 40",
};

export const WALKERS: { kind: FigureKind; prop: FigureProp; x: number; from: number }[] = [
  { kind: "proud", prop: "staff", x: 368, from: -525 },
  { kind: "bold", prop: "none", x: 276, from: -448 },
  { kind: "curious", prop: "book", x: 184, from: -372 },
  { kind: "kind", prop: "none", x: 92, from: -295 },
];

const RELIC_ROW: { kind: RelicKind; cx: number; cy: number }[] = [
  { kind: "key", cx: 450, cy: 250 },
  { kind: "lens", cx: 630, cy: 232 },
  { kind: "brush", cx: 810, cy: 232 },
  { kind: "lantern", cx: 990, cy: 250 },
];

/** The relics, side by side in the shared-light scene. */
export const MERGE_X = [285, 495, 705, 915];

/** The bold one's paintings across the sky (stage units), drawn stroke by stroke. */
const MURAL: { d: string; w: number; c: string }[] = [
  { d: "M760 150 a96 96 0 1 1 -0.01 0 Z", w: 5, c: "#e9a15a" },
  { d: "M856 158 L900 140 M872 214 L922 214 M856 270 L900 290 M760 118 L760 76 M664 214 L614 214 M676 156 L636 132", w: 3, c: "#e9a15a" },
  { d: "M486 300 C510 274 534 274 552 298 C570 274 596 274 620 300", w: 3.4, c: "#c9643f" },
  { d: "M404 240 C430 222 452 222 470 240 C488 222 510 222 532 240", w: 2.6, c: "#c9643f" },
  { d: "M360 470 C470 396 580 500 690 430 S900 380 1060 450", w: 4, c: "#b8553a" },
  { d: "M420 540 C520 486 620 566 740 512 S940 480 1040 530", w: 3, c: "#d98a4e" },
  { d: "M980 120 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6 Z M1060 230 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4 Z", w: 2, c: "#f2c77a" },
];

const FOLLOWERS: { kind: FigureKind; s: number; x: number; prop: FigureProp; bob: string }[] = [
  { kind: "curious", s: 0.8, x: 10, prop: "none", bob: "1.7s" },
  { kind: "proud", s: 0.92, x: 84, prop: "staff", bob: "1.45s" },
  { kind: "kind", s: 0.66, x: 160, prop: "none", bob: "1.2s" },
  { kind: "curious", s: 0.94, x: 214, prop: "book", bob: "1.6s" },
  { kind: "proud", s: 0.76, x: 290, prop: "none", bob: "1.35s" },
  { kind: "kind", s: 0.84, x: 348, prop: "none", bob: "1.55s" },
];

const TOWER = Array.from({ length: 7 }, (_, i) => {
  const w = 196 - i * 12;
  return { w, h: 52, x: 900 - w / 2, y: 806 - (i + 1) * 52, joints: towerCourse(w, 52, 40 + i) };
});

const STARS = (() => {
  const r = rng(77);
  return Array.from({ length: 30 }, () => ({
    left: `${((-250 + r() * 1700) / 12).toFixed(2)}%`,
    top: `${((-380 + r() * 760) / 10).toFixed(2)}%`,
    d: `${(2 + r() * 4).toFixed(2)}s`,
    delay: `${(-r() * 5).toFixed(2)}s`,
    s: (0.6 + r() * 0.9).toFixed(2),
  }));
})();

const EMBERS = (() => {
  const r = rng(301);
  return Array.from({ length: 26 }, () => {
    const d = 9 + r() * 10;
    return {
      "--x": `${(r() * 100).toFixed(2)}%`,
      "--s": `${(2 + r() * 4).toFixed(1)}px`,
      "--d": `${d.toFixed(2)}s`,
      "--delay": `${(-r() * d).toFixed(2)}s`,
      "--dx": `${((r() - 0.5) * 14).toFixed(2)}vw`,
      "--o": (0.35 + r() * 0.55).toFixed(2),
    } as CSSProperties;
  });
})();

const SMOKE: CSSProperties[] = [
  { left: "-10%", top: "8%", width: "70vw", height: "40vh", "--d": "41s" } as CSSProperties,
  { left: "35%", top: "30%", width: "80vw", height: "46vh", "--d": "53s", "--delay": "-20s" } as CSSProperties,
  { left: "5%", top: "55%", width: "90vw", height: "38vh", "--d": "47s", "--delay": "-9s" } as CSSProperties,
];

/* ── Building blocks ──────────────────────────────────────────────────── */

function Walker({ f, kind, prop, x, s = 1, bob = "1.5s", delay = "0s", flip = false, lantern = false }: { f: string; kind: FigureKind; prop: FigureProp; x: number; s?: number; bob?: string; delay?: string; flip?: boolean; lantern?: boolean }) {
  const w = 120 * s;
  const h = 220 * s;
  return (
    <Piece
      f={f}
      x={x}
      y={812 - h * (216 / 220)}
      w={w}
      h={h}
      vb="0 0 120 220"
      style={{ transformOrigin: "50% 98%" }}
      inner={styles.bob}
      innerStyle={{ "--bob": bob, "--delay": delay } as CSSProperties}
      extra={
        lantern ? (
          <div
            className={`${styles.glow} ${styles.pulse}`}
            style={{ left: "-42%", top: "-6%", width: "250%", height: "136%", background: "radial-gradient(closest-side, rgba(244,178,92,0.5), rgba(244,178,92,0.14) 55%, rgba(0,0,0,0))", "--pulse": "1.7s" } as CSSProperties}
          />
        ) : undefined
      }
    >
      <g transform={flip ? "translate(120 0) scale(-1 1)" : undefined}>
        <FigureShape kind={kind} prop={prop} />
      </g>
    </Piece>
  );
}

function RelicPiece({ f, kind, cx, cy, size }: { f: string; kind: RelicKind; cx: number; cy: number; size: number }) {
  return (
    <Piece
      f={f}
      x={cx - size / 2}
      y={cy - size / 2}
      w={size}
      h={size}
      vb="0 0 200 200"
      extra={
        <div data-glow className={styles.glow} style={{ inset: "-55%", background: "radial-gradient(closest-side, rgba(236,170,86,0.42), rgba(236,170,86,0.12) 50%, rgba(0,0,0,0))" }}>
          <div className={`${styles.glow} ${styles.pulse}`} style={{ inset: "28%", background: "radial-gradient(closest-side, rgba(250,206,130,0.35), rgba(0,0,0,0))" }} />
        </div>
      }
    >
      <RelicShape kind={kind} />
    </Piece>
  );
}

/* ── Stage ────────────────────────────────────────────────────────────── */

export function FableScenery({ mobile }: { mobile: boolean }) {
  const embers = mobile ? EMBERS.slice(0, 14) : EMBERS;
  return (
    <>
      {/* Paper screen, lamp, smoke */}
      <div data-f="backlight" className={styles.backlight}>
        <div className={styles.paper} />
      </div>
      <div className={styles.flicker} />
      {SMOKE.map((s, i) => (
        <div key={i} className={styles.smoke} style={s} />
      ))}

      <div className={styles.box}>
        <div className={styles.drift}>
          {/* SKY */}
          <div data-f="sky" className={`${styles.layer} ${styles.live}`}>
            {STARS.map((s, i) => (
              <span key={i} className={styles.twinkle} style={{ left: s.left, top: s.top, "--d": s.d, "--delay": s.delay, scale: s.s } as CSSProperties} />
            ))}
            <div data-f="moon" className={styles.layer}>
              <Glow x={232} y={150} r={170} color="rgba(222,160,84,0.24)" className={styles.pulse} style={{ "--pulse": "5s" } as CSSProperties} />
              <Piece f="moonDisc" x={182} y={100} w={100} h={100}>
                <defs>
                  <linearGradient id="fbl-moon" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ecc888" />
                    <stop offset="1" stopColor="#b57b3c" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="44" fill="rgba(120,70,30,0.22)" />
                <path d={moonPhase(50, 50, 44, 0.15)} fill="url(#fbl-moon)" />
                <path d="M74 20 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" fill="#e9cf95" opacity="0.8" />
              </Piece>
            </div>
          </div>

          {/* FAR mountains */}
          <div data-f="far" className={`${styles.layer} ${styles.live}`}>
            <Piece x={-1200} y={360} w={3600} h={1200}>
              <path d={FAR_BACK} fill="#38210f" />
              <path d={FAR} fill="#28170b" stroke={RIM} strokeWidth="1.4" />
            </Piece>
          </div>

          {/* MID hills, road and the Chamber gate */}
          <div data-f="mid" className={`${styles.layer} ${styles.live}`}>
            <Piece x={-1200} y={560} w={3600} h={1000}>
              <path d={MID.pines} fill="#170e08" />
              <path d={MID.d} fill="#170e08" stroke={RIM} strokeWidth="1.2" />
            </Piece>
            {/* Gate interior, its light, the gate itself, the leaves, and beams */}
            <Piece x={550} y={340} w={340} h={470}>
              <rect x="0" y="160" width="340" height="310" fill="#2c180a" />
              <circle cx="170" cy="104" r="18" fill="#3a200c" />
            </Piece>
            <Glow f="gateLight" x={720} y={660} r={300} rx={330} color="rgba(226,146,62,0.62)" className={styles.live} style={{ visibility: "hidden" }} />
            <Glow f="archLight" x={720} y={700} r={140} rx={90} color="rgba(248,196,118,0.82)" style={{ visibility: "hidden" }} />
            <Piece x={550} y={340} w={340} h={470}>
              <GateShape />
            </Piece>
            <Piece f="leafL" x={660} y={524} w={60} h={286} style={{ transformOrigin: "0% 50%" }}>
              <LeafShape side="l" />
            </Piece>
            <Piece f="leafR" x={720} y={524} w={60} h={286} style={{ transformOrigin: "100% 50%" }}>
              <LeafShape side="r" />
            </Piece>
            <div data-f="beams" className={styles.layer} style={{ transformOrigin: "60% 77%", visibility: "hidden" }}>
              {[-34, -14, 6, 26].map((r, i) => (
                <div
                  key={r}
                  className={styles.beam}
                  style={{ left: `${((720 - 150) / 12).toFixed(3)}%`, top: `${((770 - 640) / 10).toFixed(3)}%`, width: "25%", height: "64%", "--r": `${r}deg`, "--d": `${7 + i * 1.7}s`, "--delay": `${-i * 2.3}s` } as CSSProperties}
                />
              ))}
            </div>
          </div>

          {/* RELICS rising from the gate */}
          <div data-f="relics" className={styles.layer}>
            {RELIC_ROW.map((r, i) => (
              <RelicPiece key={r.kind} f={`relic${i}`} kind={r.kind} cx={r.cx} cy={r.cy} size={150} />
            ))}
          </div>

          {/* NEAR ground and trees */}
          <div data-f="near" className={`${styles.layer} ${styles.live}`}>
            <Piece x={-1200} y={768} w={3600} h={1600}>
              <path d={GROUND} fill="#0a0605" stroke={RIM} strokeWidth="0.8" />
              <g data-f="road" fill="none" strokeLinecap="round">
                <path d={ROAD.fill} fill="#24170d" stroke="none" data-roadfill />
                <path d={ROAD.stones} stroke="rgba(236,176,98,0.14)" strokeWidth="3" strokeDasharray="10 16" data-roadfill />
                <path d={ROAD.left} stroke="rgba(236,176,98,0.38)" strokeWidth="1.6" pathLength={1} strokeDasharray="1" data-draw />
                <path d={ROAD.right} stroke="rgba(236,176,98,0.38)" strokeWidth="1.6" pathLength={1} strokeDasharray="1" data-draw />
              </g>
            </Piece>
            <Piece x={-40} y={330} w={300} h={500} inner={styles.sway} innerStyle={{ "--sway": "8s" } as CSSProperties}>
              <TreeShape seed={3} x={140} y={470} len={118} width={18} />
            </Piece>
            <Piece x={1010} y={400} w={260} h={420} inner={styles.sway} innerStyle={{ "--sway": "9.5s", "--delay": "-3s" } as CSSProperties}>
              <TreeShape seed={8} x={120} y={404} len={96} width={14} />
            </Piece>
          </div>

          {/* WALKERS on the road */}
          <div data-f="walkers" className={styles.layer}>
            {WALKERS.map((w, i) => (
              <Walker key={w.kind} f={`walk${i}`} kind={w.kind} prop={w.prop} x={w.x} bob={`${1.3 + i * 0.17}s`} delay={`${-i * 0.4}s`} />
            ))}
          </div>

          {/* III · THE KEY: the corridor of doors */}
          <div data-f="vKey" className={styles.layer} style={{ visibility: "hidden", transformOrigin: `${VP.x / 12}% ${VP.y / 10}%` }}>
            <Glow f="kEnd" x={VP.x} y={VP.y - 30} r={170} color="rgba(236,164,80,0.6)" className={styles.pulse} />
            <Piece x={-600} y={VP.y} w={2400} h={600}>
              <path
                d={Array.from({ length: 13 }, (_, k) => `M${1200} 0 L${1200 + (k - 6) * 330} 600`).join(" ") + " M0 120 L2400 120 M0 300 L2400 300"}
                stroke="rgba(236,176,98,0.08)"
                strokeWidth="1.4"
              />
            </Piece>
            {[4, 3, 2, 1, 0].map((i) => {
              const a = archBox(i);
              const s = ARCH_SCALES[i];
              return (
                <div key={i} className={styles.layer}>
                  {i === 0 && <Walker f="kWalker" kind="proud" prop="key" x={540} s={1.05} bob="1.6s" />}
                  <Piece x={a.x} y={a.y} w={a.w} h={a.h} vb="0 0 560 640">
                    <ArchFrame depth={i} />
                  </Piece>
                  <Piece f={`kl${i}`} x={a.x + 70 * s} y={a.y + 70 * s} w={210 * s} h={570 * s} vb="0 0 210 570" style={{ transformOrigin: "0% 50%" }}>
                    <ArchLeaf side="l" />
                  </Piece>
                  <Piece f={`kr${i}`} x={a.x + 280 * s} y={a.y + 70 * s} w={210 * s} h={570 * s} vb="0 0 210 570" style={{ transformOrigin: "100% 50%" }}>
                    <ArchLeaf side="r" />
                  </Piece>
                </div>
              );
            })}
          </div>

          {/* IV · THE LENS: the hidden wheels */}
          <div data-f="vLens" className={styles.layer} style={{ visibility: "hidden" }}>
            {[0.06, 0.16, 0.27, 0.38, 0.5].map((p, i) => (
              <Piece key={p} f={`moon${i}`} x={620 + Math.cos(Math.PI * (1.08 + i * 0.21)) * 296 - 26} y={420 + Math.sin(Math.PI * (1.08 + i * 0.21)) * 296 - 26} w={52} h={52}>
                <circle cx="26" cy="26" r="20" fill="rgba(30,16,8,0.7)" stroke="rgba(236,176,98,0.25)" strokeWidth="1" />
                <path d={moonPhase(26, 26, 20, p)} fill="#d6a862" />
              </Piece>
            ))}
            <div data-f="lensGroup" className={styles.layer} style={{ transformOrigin: "51.667% 42%" }}>
              <Glow x={620} y={420} r={228} color="rgba(214,140,62,0.42)" />
              <Glow x={620} y={420} r={300} color="rgba(214,140,62,0.16)" className={styles.pulse} style={{ "--pulse": "4.4s" } as CSSProperties} />
              <Piece x={370} y={170} w={500} h={500} inner={styles.spin} innerStyle={{ "--spin": "70s" } as CSSProperties}>
                <circle cx="250" cy="250" r="190" fill="none" stroke="rgba(236,176,98,0.22)" strokeWidth="1.2" strokeDasharray="3 9" />
                <circle cx="440" cy="250" r="7" fill="#d9bf7f" />
                <circle cx="60" cy="250" r="4" fill="rgba(217,191,127,0.6)" />
              </Piece>
              <Piece f="gearA" x={440} y={320} w={240} h={240}>
                <path d={gearPath(120, 120, 120, 18, 16, 6)} fill="#0e0805" fillRule="evenodd" stroke={RIM} strokeWidth="1.2" />
              </Piece>
              <Piece f="gearB" x={657} y={422} w={156} h={156}>
                <path d={gearPath(78, 78, 78, 12, 14, 5)} fill="#0e0805" fillRule="evenodd" stroke={RIM} strokeWidth="1.2" />
              </Piece>
              <Piece f="gearC" x={598} y={220} w={124} h={124}>
                <path d={gearPath(62, 62, 62, 10, 13, 4)} fill="#0e0805" fillRule="evenodd" stroke={RIM} strokeWidth="1.2" />
              </Piece>
              <Piece f="lensRing" x={370} y={170} w={500} h={500}>
                <path d={LENS_RING.rims} fill={INK} fillRule="evenodd" stroke={RIM} strokeWidth="1.4" />
                <path d={LENS_RING.ticks} stroke="rgba(217,191,127,0.55)" strokeWidth="1.2" />
                <path d="M120 120 A190 190 0 0 1 220 66" fill="none" stroke="rgba(255,226,170,0.35)" strokeWidth="5" strokeLinecap="round" />
              </Piece>
            </div>
            <Piece x={360} y={664} w={560} h={150}>
              <path d="M250 6 L270 6 L266 66 L254 66 Z" fill={INK} stroke={RIM} strokeWidth="1" />
              <path d="M226 66 C236 58 284 58 294 66 L294 76 L226 76 Z" fill={INK} />
              <path d="M0 76 L560 76 L560 90 L0 90 Z M24 90 L36 90 L40 148 L28 148 Z M524 90 L536 90 L532 148 L520 148 Z" fill={INK} stroke={RIM} strokeWidth="1" />
              <path d="M40 76 L40 52 L112 52 L112 76 Z M48 52 L50 34 L104 34 L102 52 Z M56 34 L60 20 L100 22 L96 34 Z" fill="#120a06" stroke={RIM} strokeWidth="0.8" />
              <path d="M456 76 C456 68 500 68 500 76 Z" fill={INK} />
            </Piece>
            <Piece f="candle" x={827} y={660} w={22} h={80} style={{ transformOrigin: "50% 100%" }}>
              <path d="M2 4 C6 0 16 0 20 4 L20 80 L2 80 Z" fill="#1c1008" stroke={RIM} strokeWidth="1" />
              <path d="M11 0 L11 -6" stroke={INK} strokeWidth="1.5" />
            </Piece>
            <Piece f="flame" x={828} y={624} w={20} h={34} inner={styles.pulse} innerStyle={{ "--pulse": "0.45s", transformOrigin: "50% 100%", position: "absolute", inset: 0 } as CSSProperties}
              extra={<div className={styles.glow} style={{ inset: "-160% -300%", background: "radial-gradient(closest-side, rgba(244,178,92,0.45), rgba(0,0,0,0))" }} />}
            >
              <path d="M10 34 C2 26 4 14 10 2 C16 14 18 26 10 34 Z" fill="#f0b464" />
              <path d="M10 33 C6 28 7 22 10 16 C13 22 14 28 10 33 Z" fill="#ffe3ad" />
            </Piece>
            <Walker f="lWalker" kind="curious" prop="none" x={238} bob="2.4s" />
          </div>

          {/* V · THE BRUSH: wonders painted across the night sky */}
          <div data-f="vBrush" className={styles.layer} style={{ visibility: "hidden" }}>
            <Glow f="bGlow" x={760} y={314} r={220} color="rgba(226,120,70,0.32)" className={styles.pulse} style={{ "--pulse": "4.8s" } as CSSProperties} />
            <Piece f="mural" x={0} y={100} w={1200} h={1000}>
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {MURAL.map((m, i) => (
                  <path key={`g${i}`} d={m.d} stroke={m.c} strokeOpacity="0.25" strokeWidth={m.w * 3.2} pathLength={1} strokeDasharray="1" data-draw />
                ))}
                {MURAL.map((m, i) => (
                  <path key={i} d={m.d} stroke={m.c} strokeWidth={m.w} pathLength={1} strokeDasharray="1" data-draw />
                ))}
              </g>
            </Piece>
            <Piece x={430} y={700} w={260} h={112}>
              {/* an easel and a paint pot at the painter's feet */}
              <path d="M40 112 L74 6 L84 6 L58 112 Z M128 112 L92 6 L84 6 L112 112 Z M52 70 L120 70 L120 76 L52 76 Z" fill={INK} stroke={RIM} strokeWidth="1" />
              <path d="M184 112 L188 84 C188 78 224 78 224 84 L228 112 Z" fill={INK} stroke={RIM} strokeWidth="1" />
              <path d="M190 86 C198 82 214 82 222 86" stroke="#c9643f" strokeWidth="3" fill="none" />
            </Piece>
            <Walker f="bWalker" kind="bold" prop="brush" x={300} bob="1.8s" />
          </div>

          {/* VI · THE LANTERN: the tower they raised together */}
          <div data-f="vLantern" className={styles.layer} style={{ visibility: "hidden" }}>
            <Glow f="lampGlow" x={900} y={330} r={210} color="rgba(240,170,84,0.5)" className={`${styles.pulse} ${styles.live}`} />
            <div data-f="sweep" className={styles.sweep} style={{ left: "75%", top: "25%", width: "70%", height: "18%" }} />
            {TOWER.map((c, i) => (
              <Piece key={i} f={`course${i}`} x={c.x} y={c.y} w={c.w} h={c.h + 2}>
                <path d={`M0 ${c.h + 2} L0 3 L${c.w} 0 L${c.w} ${c.h + 2} Z`} fill={i % 2 ? "#0c0705" : "#0e0806"} stroke={RIM} strokeWidth="1" />
                <path d={c.joints} stroke="rgba(150,98,50,0.32)" strokeWidth="1.2" />
              </Piece>
            ))}
            <Piece f="lamp" x={830} y={806 - 7 * 52 - 150} w={140} h={150}>
              <path d="M30 140 L30 72 C30 58 40 50 50 48 C60 50 70 58 70 72 L70 140 Z M76 140 L76 72 C76 58 86 50 96 48 C106 50 116 58 116 72 L116 140 Z" fill="#e7a24e" />
              <path d={LAMP_ROOM} fill={INK} fillRule="evenodd" stroke={RIM} strokeWidth="1.2" />
              <path d="M0 150 L140 150 L134 140 L6 140 Z M66 4 L70 -18 L74 4 Z" fill={INK} />
            </Piece>
            <div data-f="followers" className={styles.layer}>
              {FOLLOWERS.map((p, i) => (
                <Walker key={i} f={`fol${i}`} kind={p.kind} prop={p.prop} x={p.x} s={p.s} bob={p.bob} delay={`${-i * 0.3}s`} />
              ))}
            </div>
            <Walker f="lnWalker" kind="kind" prop="lantern" x={430} lantern bob="1.4s" />
          </div>

          {/* VII · THE SHARED LIGHT */}
          <div data-f="vMerge" className={styles.layer} style={{ visibility: "hidden" }}>
            <div data-f="emblemWrap" className={styles.layer} style={{ transformOrigin: "50% 38%" }}>
              <Glow f="emGlow" x={600} y={380} r={300} color="rgba(230,158,76,0.45)" className={`${styles.pulse} ${styles.live}`} />
              <Piece f="emblem" x={440} y={220} w={320} h={320} vb="0 0 300 300" inner={styles.pulse} innerStyle={{ "--pulse": "3.6s", position: "absolute", inset: 0 } as CSSProperties}>
                <EmblemShape />
              </Piece>
            </div>
            {RELIC_ROW.map((r, i) => (
              <RelicPiece key={r.kind} f={`m${i}`} kind={r.kind} cx={MERGE_X[i]} cy={380} size={180} />
            ))}
            <Walker f="mf0" kind="proud" prop="key" x={372} bob="1.9s" />
            <Walker f="mf1" kind="curious" prop="lens" x={478} bob="2.2s" delay="-0.5s" />
            <Walker f="mf2" kind="bold" prop="brush" x={584} bob="2s" delay="-0.3s" />
            <Walker f="mf3" kind="kind" prop="lantern" x={704} bob="1.7s" delay="-0.9s" flip lantern />
          </div>
        </div>
      </div>

      <div className={styles.vignette} />
      <div data-f="dusk" className="absolute inset-0 bg-[#060807]" style={{ visibility: "hidden" }} />
      <div data-f="embers" className="pointer-events-none absolute inset-0">
        {embers.map((s, i) => (
          <span key={i} className={styles.ember} style={s} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className={styles.grain} />
      </div>
    </>
  );
}

/** Theatre curtains that part to open the fable. */
export function Curtains() {
  return (
    <>
      <div data-f="curtainL" className={`${styles.curtain} ${styles.curtainL} left-0`}>
        <div className={styles.curtainCloth} />
      </div>
      <div data-f="curtainR" className={`${styles.curtain} ${styles.curtainR} right-0`}>
        <div className={styles.curtainCloth} style={{ animationDelay: "-3s" }} />
      </div>
    </>
  );
}
