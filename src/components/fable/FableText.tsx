import { Fragment } from "react";
import styles from "./fable.module.css";
import { EmblemShape, RelicShape } from "./art";
import { HOUSES } from "@/config/houses";
import { BEATS, FABLE_END, FABLE_TITLE, MORAL, type Beat } from "./story";

/** The domains a chapter's house keeps, as assigned in the house config. */
export function beatDomains(beat: Beat) {
  return beat.house ? (HOUSES.find((h) => h.id === beat.house!.id)?.domains.map((d) => d.label) ?? []) : [];
}

/** A framed initial: the frame is line-drawn, the letter stamps in. */
function DropCap({ letter }: { letter: string }) {
  return (
    <span className={styles.cap} aria-hidden>
      <svg viewBox="0 0 100 100" className={styles.capFrame}>
        <g fill="none" stroke="#b89b59" strokeWidth="1.4">
          <path d="M8 8 H92 V92 H8 Z" pathLength={1} strokeDasharray="1" data-capdraw />
          <path d="M15 15 H85 V85 H15 Z" pathLength={1} strokeDasharray="1" strokeWidth="0.8" opacity="0.6" data-capdraw />
          <path d="M8 8 L15 15 M92 8 L85 15 M92 92 L85 85 M8 92 L15 85" pathLength={1} strokeDasharray="1" data-capdraw />
        </g>
        <path d="M50 2 L53 8 L50 14 L47 8 Z M50 86 L53 92 L50 98 L47 92 Z" fill="#b89b59" data-capdot />
      </svg>
      <span className={`${styles.capLetter} text-gilded`} data-capletter>
        {letter}
      </span>
    </span>
  );
}

/** Prose split into characters so the ink can run across it. */
function InkProse({ text }: { text: string }) {
  const words = text.slice(1).split(" ");
  return (
    <p className={styles.prose} aria-hidden>
      <DropCap letter={text[0]} />
      {words.map((w, wi) => (
        <Fragment key={wi}>
          <span className="whitespace-nowrap">
            {Array.from(w).map((c, ci) => (
              <span key={ci} className={styles.ch} data-ch>
                {c}
              </span>
            ))}
          </span>
          {wi < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </p>
  );
}

function Label({ beat }: { beat: Beat }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      {beat.relic && (
        <svg viewBox={beat.relic === "emblem" ? "0 0 300 300" : "0 0 200 200"} className="h-7 w-7 shrink-0 overflow-visible" aria-hidden data-icon>
          {beat.relic === "emblem" ? <EmblemShape /> : <RelicShape kind={beat.relic} glow={false} />}
        </svg>
      )}
      <span className="t-eyebrow whitespace-nowrap text-gold-bright">{`Chapter ${beat.numeral}`}</span>
      <span className="hidden h-px w-10 origin-left bg-gold/60 sm:block" data-rule />
      <span className="t-eyebrow whitespace-nowrap text-parchment/65">
        {beat.house && <span className="text-gold-bright/90">{`${beat.house.name} · `}</span>}
        {beat.title}
      </span>
    </div>
  );
}

export function FableText() {
  return (
    <div className={styles.page}>
      {BEATS.map((b, i) => (
        <div key={b.numeral} data-f={`beat${i}`} className="absolute inset-x-0 bottom-0" style={{ visibility: "hidden" }}>
          <div className={styles.pool} />
          <Label beat={b} />
          <InkProse text={b.text} />
          {b.house && (
            <p data-domains className="t-eyebrow mt-4 leading-relaxed text-parchment/60" style={{ visibility: "hidden" }}>
              {beatDomains(b).join(" · ")}
            </p>
          )}
        </div>
      ))}
      <div data-f="beatMoral" className="absolute inset-x-0 bottom-0 text-center" style={{ visibility: "hidden" }}>
        <div className={styles.pool} />
        <p className="t-eyebrow mb-4 text-gold-bright">
          {`Chapter ${MORAL.numeral}`} <span className="mx-2 text-gold/50">·</span> {MORAL.title}
        </p>
        <p className={styles.moral} aria-hidden>
          {Array.from(MORAL.text).map((c, i) => (
            <span key={i} className={styles.ch} data-ch>
              {c}
            </span>
          ))}
        </p>
        <span className="mx-auto mt-5 block h-px w-24 origin-center bg-gold/60" data-rule />
        <div data-coda>
          <p className="t-eyebrow mt-4 leading-relaxed text-parchment/70">{MORAL.coda}</p>
          <p className="t-editorial mt-2 text-[clamp(1rem,1.3vw,1.2rem)] italic text-gold-bright/85">{MORAL.invite}</p>
        </div>
      </div>
    </div>
  );
}

export function TitleCard() {
  return (
    <div data-f="title" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
      <p className="t-eyebrow text-gold-bright/90">A tale told in the Chamber</p>
      <p className="t-monument text-gilded mt-5 max-w-[14ch] text-[clamp(2.4rem,6.4vw,5.6rem)] leading-[0.95] [text-shadow:none]">{FABLE_TITLE}</p>
      <svg viewBox="0 0 240 20" className="mt-6 h-4 w-48" aria-hidden>
        <path d="M0 10 H96 M144 10 H240" stroke="#b89b59" strokeWidth="1" />
        <path d="M120 2 L128 10 L120 18 L112 10 Z M104 10 L108 6 L112 10 L108 14 Z M136 10 L132 6 L128 10 L132 14 Z" fill="#b89b59" />
      </svg>
      <p className="t-editorial mt-6 max-w-md text-[clamp(1.05rem,1.6vw,1.3rem)] italic text-parchment/75">Four apprentices, four houses, four relics, and one lesson the Chamber still teaches.</p>
      <div className="mt-12 flex flex-col items-center gap-3">
        <span className="t-eyebrow text-parchment/55">Scroll to raise the curtain</span>
        <span className="scroll-line block h-10 w-px bg-gold/60" />
      </div>
    </div>
  );
}

export function PageRail() {
  const all = [...BEATS.map((b) => ({ n: b.numeral, at: b.at[0] })), { n: MORAL.numeral, at: MORAL.at[0] }];
  return (
    <div className="pointer-events-none absolute right-[3%] top-1/2 hidden h-[40vh] -translate-y-1/2 md:block" aria-hidden>
      <div className="relative h-full w-px bg-parchment/15">
        <div data-f="railFill" className="absolute inset-0 origin-top bg-gold/70" />
        {all.map((p) => (
          <span key={p.n} className="absolute -left-8 -translate-y-1/2 font-[family-name:var(--font-display)] text-[0.6rem] text-parchment/45" style={{ top: `${(p.at / FABLE_END) * 100}%` }}>
            {p.n}
          </span>
        ))}
      </div>
    </div>
  );
}
