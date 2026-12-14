/**
 * A ceiling of enchanted candles drifting in the dark, with the odd sealed
 * letter crossing the room. Pure CSS transforms (compositor only), positions
 * are deterministic so server and client markup match. Animations stop under
 * prefers-reduced-motion (see .candle rules in globals.css).
 */

type Candle = { x: number; y: number; h: number; w: number; depth: number; dur: number; delay: number };

// Small deterministic PRNG so the layout is stable between renders.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCandles(count: number, seed: number): Candle[] {
  const r = rng(seed);
  return Array.from({ length: count }, (_, i) => {
    const depth = i % 3; // 0 far, 1 mid, 2 near
    const scale = [0.55, 0.8, 1.1][depth];
    return {
      x: (i / count) * 100 + (r() - 0.5) * (100 / count),
      y: 2 + r() * 30 + (2 - depth) * 4,
      h: Math.round((60 + r() * 70) * scale),
      w: Math.round((11 + r() * 6) * scale),
      depth,
      dur: 5 + r() * 5,
      delay: -r() * 10,
    };
  });
}

export function FloatingCandles({ count = 16, seed = 7, letters = true, className = "" }: { count?: number; seed?: number; letters?: boolean; className?: string }) {
  const candles = makeCandles(count, seed);
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 z-0 overflow-hidden ${className}`}>
      {candles.map((c, i) => (
        <div
          key={i}
          className="candle absolute"
          style={{
            left: `${c.x}%`,
            top: `${c.y}%`,
            opacity: [0.45, 0.72, 0.95][c.depth],
            animationDuration: `${c.dur}s`,
            animationDelay: `${c.delay}s`,
            zIndex: c.depth,
          }}
        >
          <span className="candle-glow" style={{ width: c.w * 9, height: c.w * 9 }} />
          <span className="candle-flame" style={{ width: c.w * 0.62, height: c.w * 1.5, animationDelay: `${c.delay * 0.37}s` }} />
          <span className="candle-wick" />
          <span className="candle-body" style={{ width: c.w, height: c.h }} />
        </div>
      ))}

      {letters &&
        [0, 1, 2].map((i) => (
          <span key={`l${i}`} className={`owl-letter owl-letter-${i}`}>
            <span className="owl-letter-seal" />
          </span>
        ))}
    </div>
  );
}
