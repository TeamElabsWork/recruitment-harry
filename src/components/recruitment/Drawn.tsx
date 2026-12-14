/**
 * Drawn props for the diary and the letter: wax seal, quill and envelope,
 * as vector art instead of photographs.
 */

export function WaxSeal({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <radialGradient id="seal-wax" cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#c8493c" />
          <stop offset="0.55" stopColor="#8e1f1a" />
          <stop offset="1" stopColor="#4e0d0b" />
        </radialGradient>
        <radialGradient id="seal-face" cx="0.6" cy="0.65" r="0.7">
          <stop offset="0" stopColor="#6b1512" />
          <stop offset="1" stopColor="#9c2a22" />
        </radialGradient>
      </defs>
      {/* irregular poured blob */}
      <path
        d="M60 4c9 0 13 5 21 7s15 1 20 8 2 13 6 20 9 12 7 21-9 11-11 19-1 15-8 20-14 2-21 6-12 10-21 9-12-7-20-10-16-2-21-9-1-14-6-21-10-12-8-21 9-11 11-19 0-15 7-20 14-2 21-6S51 4 60 4z"
        fill="url(#seal-wax)"
      />
      <circle cx="60" cy="61" r="34" fill="url(#seal-face)" />
      <circle cx="60" cy="61" r="34" fill="none" stroke="#3e0907" strokeOpacity="0.55" strokeWidth="2" />
      <circle cx="60" cy="61" r="28" fill="none" stroke="#d26b5c" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 3" />
      {/* embossed E */}
      <path d="M48 43h26v7H57v8h14v7H57v8h18v7H48z" fill="#5a100d" />
      <path d="M48 43h26v7H57v8h14v7H57v8h18v7H48z" fill="none" stroke="#e08a78" strokeOpacity="0.35" strokeWidth="0.8" transform="translate(-0.6 -0.6)" />
      {/* highlight */}
      <ellipse cx="40" cy="30" rx="14" ry="6" fill="#fff" opacity="0.13" transform="rotate(-30 40 30)" />
    </svg>
  );
}

export function Quill({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 90" className={className} aria-hidden>
      <defs>
        <linearGradient id="quill-vane" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3ead8" />
          <stop offset="1" stopColor="#bba98a" />
        </linearGradient>
      </defs>
      {/* vane */}
      <path d="M40 56C70 20 140 6 232 4c-30 14-58 30-92 40-34 9-64 12-100 12z" fill="url(#quill-vane)" />
      <path d="M40 56c40-4 80-10 120-22 30-9 52-20 72-30" fill="none" stroke="#8d7a5c" strokeWidth="1.4" />
      {Array.from({ length: 16 }, (_, i) => {
        const t = i / 16;
        const x = 60 + t * 160;
        const y = 52 - t * 44;
        return <path key={i} d={`M${x} ${y}q${-6 - t * 4} ${-10 + t * 3} ${-18 + t * 6} ${-12 + t * 6}`} fill="none" stroke="#a8977a" strokeWidth="0.6" opacity="0.7" />;
      })}
      {/* shaft and nib */}
      <path d="M2 86 40 56" stroke="#5a4630" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M2 86l5-8 3 3z" fill="#1d150d" />
    </svg>
  );
}

/** A folded envelope with its flap, drawn in CSS gradients and SVG lines. */
export function Envelope({ className = "" }: { className?: string }) {
  return (
    <div className={`relative aspect-[3/2] ${className}`}>
      <div className="letter-parchment absolute inset-0 rounded-[3px]" />
      <svg viewBox="0 0 300 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M0 0 150 112 300 0" fill="rgba(120,86,44,0.10)" stroke="rgba(90,62,30,0.45)" strokeWidth="1.2" />
        <path d="M0 200 128 96M300 200 172 96" fill="none" stroke="rgba(90,62,30,0.35)" strokeWidth="1" />
      </svg>
    </div>
  );
}
