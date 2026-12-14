import type { ReactNode } from "react";
import { ArchFrame, EmblemShape, FigureShape, GateShape, INK, RIM, RelicShape, gearPath, grass, ridge, type FigureKind, type FigureProp } from "./art";
import { BEATS, FABLE_TITLE, MORAL } from "./story";
import { beatDomains } from "./FableText";

const HILLS = ridge(4, 0, 600, 210, 60, 34, 340).d;
const GROUND = grass(9, 0, 600, 286, 340);

function Fig({ kind, prop = "none", x, s = 0.62, flip = false }: { kind: FigureKind; prop?: FigureProp; x: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${290 - 216 * s}) scale(${flip ? -s : s} ${s})${flip ? " translate(-120 0)" : ""}`}>
      <FigureShape kind={kind} prop={prop} />
    </g>
  );
}

function Plate({ i, children }: { i: number; children: ReactNode }) {
  return (
    <svg viewBox="0 0 600 340" className="block h-auto w-full" aria-hidden>
      <defs>
        <radialGradient id={`fbls-${i}`} cx="0.55" cy="0.55" r="0.7">
          <stop offset="0" stopColor="#5e3818" />
          <stop offset="0.55" stopColor="#2a170b" />
          <stop offset="1" stopColor="#0b0705" />
        </radialGradient>
      </defs>
      <rect width="600" height="340" fill={`url(#fbls-${i})`} />
      <path d={HILLS} fill="#23140a" stroke={RIM} />
      {children}
      <path d={GROUND} fill="#0a0605" />
    </svg>
  );
}

const PLATES: ReactNode[] = [
  <>
    <circle cx="470" cy="70" r="26" fill="#c99150" />
    <Fig kind="kind" x={110} />
    <Fig kind="curious" prop="book" x={180} />
    <Fig kind="bold" x={250} />
    <Fig kind="proud" prop="staff" x={320} />
  </>,
  <>
    <ellipse cx="400" cy="240" rx="120" ry="90" fill="url(#fbls-glow)" />
    <g transform="translate(320 125) scale(0.36)">
      <GateShape />
    </g>
    {(["key", "lens", "brush", "lantern"] as const).map((k, j) => (
      <g key={k} transform={`translate(${304 + j * 52} 40) scale(0.24)`}>
        <RelicShape kind={k} />
      </g>
    ))}
    <Fig kind="proud" prop="staff" x={240} s={0.5} />
    <Fig kind="bold" x={190} s={0.5} />
    <Fig kind="curious" x={140} s={0.5} />
    <Fig kind="kind" x={90} s={0.5} />
  </>,
  <>
    <g transform="translate(250 64) scale(0.36)">
      <ArchFrame depth={0} />
    </g>
    <ellipse cx="350" cy="200" rx="60" ry="80" fill="url(#fbls-glow)" />
    <g transform="translate(60 40) scale(0.6)">
      <RelicShape kind="key" />
    </g>
    <Fig kind="proud" prop="key" x={318} s={0.48} />
  </>,
  <>
    <circle cx="380" cy="150" r="104" fill="rgba(214,140,62,0.35)" stroke={INK} strokeWidth="10" />
    <path d={gearPath(360, 160, 54, 14, 10, 5)} fill="#0e0805" fillRule="evenodd" />
    <path d={gearPath(428, 118, 32, 10, 8, 4)} fill="#0e0805" fillRule="evenodd" />
    <g transform="translate(60 40) scale(0.6)">
      <RelicShape kind="lens" />
    </g>
    <Fig kind="curious" x={226} />
  </>,
  <>
    <g fill="none" strokeLinecap="round">
      <circle cx="430" cy="110" r="44" stroke="#e9a15a" strokeWidth="3" />
      <path d="M484 110 L510 110 M430 56 L430 34 M376 110 L352 110 M468 72 L486 56 M392 72 L374 56" stroke="#e9a15a" strokeWidth="2" />
      <path d="M300 150 C314 136 328 136 338 150 C348 136 362 136 376 150" stroke="#c9643f" strokeWidth="2.4" />
      <path d="M250 230 C330 190 400 250 470 214 S560 200 600 226" stroke="#b8553a" strokeWidth="3" />
    </g>
    <g transform="translate(60 40) scale(0.6)">
      <RelicShape kind="brush" />
    </g>
    <Fig kind="bold" prop="brush" x={210} />
  </>,
  <>
    <ellipse cx="300" cy="230" rx="120" ry="90" fill="url(#fbls-glow)" />
    <path d="M470 290 L480 120 L530 120 L540 290 Z M484 120 L484 80 L526 80 L526 120 Z" fill={INK} stroke={RIM} />
    <rect x="490" y="88" width="30" height="26" fill="#e7a24e" />
    <g transform="translate(60 40) scale(0.6)">
      <RelicShape kind="lantern" />
    </g>
    <Fig kind="proud" x={170} s={0.46} />
    <Fig kind="curious" x={205} s={0.5} />
    <Fig kind="kind" x={240} s={0.42} />
    <Fig kind="kind" prop="lantern" x={290} />
  </>,
  <>
    <ellipse cx="300" cy="130" rx="150" ry="110" fill="url(#fbls-glow)" />
    <g transform="translate(225 40) scale(0.5)">
      <EmblemShape drawn />
    </g>
    <Fig kind="proud" prop="key" x={170} />
    <Fig kind="curious" prop="lens" x={232} />
    <Fig kind="bold" prop="brush" x={294} />
    <Fig kind="kind" prop="lantern" x={360} flip />
  </>,
];

/** Reduced-motion fallback: the tale as still storybook plates. */
export function FableStatic() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-24 md:py-32">
      <p className="t-eyebrow text-center text-gold-bright/90">A tale told in the Chamber</p>
      <h2 id="fable-title" className="t-monument text-gilded mt-4 text-center text-[clamp(2.2rem,6vw,4.4rem)]">
        {FABLE_TITLE}
      </h2>
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <radialGradient id="fbls-glow">
            <stop offset="0" stopColor="#eaa65a" stopOpacity="0.55" />
            <stop offset="0.6" stopColor="#eaa65a" stopOpacity="0.18" />
            <stop offset="1" stopColor="#eaa65a" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
      <ol className="mt-16 space-y-16">
        {BEATS.map((b, i) => (
          <li key={b.numeral}>
            <figure className="overflow-hidden rounded-sm border border-gold/25"><Plate i={i}>{PLATES[i]}</Plate></figure>
            <p className="t-eyebrow mt-6 text-gold-bright">
              {`Chapter ${b.numeral}`} <span className="mx-2 text-gold/50">·</span> <span className="text-parchment/65">{b.house ? `${b.house.name} · ` : ""}{b.title}</span>
            </p>
            <p className="t-narrative mt-3 text-[1.15rem] text-parchment/90">
              <span className="t-monument text-gilded float-left mr-3 mt-1 text-[3.4rem] leading-[0.8]">{b.text[0]}</span>
              {b.text.slice(1)}
            </p>
            {b.house && <p className="t-eyebrow mt-4 leading-relaxed text-parchment/60">{beatDomains(b).join(" · ")}</p>}
          </li>
        ))}
        <li className="text-center">
          <p className="t-eyebrow text-gold-bright">
            {`Chapter ${MORAL.numeral}`} <span className="mx-2 text-gold/50">·</span> {MORAL.title}
          </p>
          <p className="t-editorial mt-4 text-[clamp(1.5rem,4vw,2.4rem)] italic text-parchment">{MORAL.text}</p>
          <p className="t-eyebrow mt-5 text-parchment/70">{MORAL.coda}</p>
          <p className="t-editorial mt-2 italic text-gold-bright/85">{MORAL.invite}</p>
        </li>
      </ol>
    </div>
  );
}
