import styles from "./whisper.module.css";

/** Deterministic pseudo-random runes: a few straight strokes in a small cell. */
function runes(count: number, seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const strokes = 2 + Math.floor(r() * 3);
    let d = "M0,-5 L0,5 "; // every rune hangs from a stave
    for (let k = 0; k < strokes; k++) {
      const y0 = -5 + Math.floor(r() * 3) * 3.3;
      const dir = r() < 0.5 ? -1 : 1;
      const len = 2.5 + r() * 2.5;
      const kind = r();
      if (kind < 0.45) d += `M0,${y0.toFixed(1)} L${(dir * len).toFixed(1)},${(y0 + len * 0.8).toFixed(1)} `;
      else if (kind < 0.75) d += `M${(-dir * len * 0.6).toFixed(1)},${y0.toFixed(1)} L${(dir * len * 0.6).toFixed(1)},${(y0 + 2.4).toFixed(1)} `;
      else d += `M0,${y0.toFixed(1)} L${(dir * len).toFixed(1)},${y0.toFixed(1)} L${(dir * len).toFixed(1)},${(y0 + 2.5).toFixed(1)} `;
    }
    out.push(d.trim());
  }
  return out;
}

const OUTER = runes(28, 977);
const INNER = runes(16, 4211);

/** Faint circles of runes etched into the paper; they turn very slowly. */
export function RuneCircle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
      <g className={styles.spinSlow}>
        <circle r="96" strokeWidth="0.5" />
        <circle r="90" strokeWidth="0.35" strokeDasharray="0.6 2.4" />
        <circle r="78" strokeWidth="0.5" />
        {OUTER.map((d, i) => (
          <path key={i} d={d} strokeWidth="0.7" transform={`rotate(${(i * 360) / OUTER.length}) translate(0,-84) scale(0.62)`} />
        ))}
      </g>
      <g className={styles.spinBack}>
        <circle r="58" strokeWidth="0.45" />
        {INNER.map((d, i) => (
          <path key={i} d={d} strokeWidth="0.75" transform={`rotate(${(i * 360) / INNER.length}) translate(0,-50) scale(0.5)`} />
        ))}
        <circle r="42" strokeWidth="0.35" />
        {/* an unbroken seven-pointed star drawn in one line */}
        <path
          d={Array.from({ length: 8 }, (_, i) => {
            const a = ((i * 3 * 360) / 7 - 90) * (Math.PI / 180);
            return `${i ? "L" : "M"}${(Math.cos(a) * 42).toFixed(2)},${(Math.sin(a) * 42).toFixed(2)}`;
          }).join(" ")}
          strokeWidth="0.4"
        />
      </g>
      <circle r="10" strokeWidth="0.4" />
      <circle r="2" strokeWidth="0.6" />
    </svg>
  );
}
