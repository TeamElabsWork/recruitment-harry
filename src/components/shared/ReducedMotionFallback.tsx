/**
 * Lightweight hero art for devices without WebGL, for visitors who choose
 * the lightweight experience, and as a context-loss fallback. A drawn
 * elevation of the chamber gate, not presented as real-time 3D.
 */
export function ReducedMotionFallback() {
  const petals = Array.from({ length: 6 }, (_, k) => {
    const a0 = Math.PI / 6 + (k * Math.PI) / 3;
    const a1 = a0 + Math.PI / 3;
    const R = 190;
    const r = 52;
    const p = (rad: number, a: number) => `${200 + Math.cos(a) * rad} ${200 - Math.sin(a) * rad}`;
    return `M ${p(r, a0)} L ${p(R, a0)} A ${R} ${R} 0 0 0 ${p(R, a1)} L ${p(r, a1)} A ${r} ${r} 0 0 1 ${p(r, a0)} Z`;
  });

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 50% 38%, rgba(23,60,44,0.55), transparent 70%), radial-gradient(ellipse 90% 60% at 50% 100%, rgba(101,31,41,0.18), transparent 70%), #080b09",
        }}
      />
      {/* arcade silhouettes */}
      <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        {[-1, 1].map((s) =>
          [0, 1, 2, 3].map((i) => {
            const x = 800 + s * (430 + i * 150);
            const w = 120 - i * 18;
            const top = 140 + i * 40;
            return (
              <path
                key={`${s}-${i}`}
                d={`M ${x - w / 2} 900 L ${x - w / 2} ${top + w} Q ${x - w / 2} ${top} ${x} ${top - w * 0.4} Q ${x + w / 2} ${top} ${x + w / 2} ${top + w} L ${x + w / 2} 900`}
                fill="none"
                stroke="#b89b59"
                strokeOpacity={0.35 - i * 0.07}
                strokeWidth="1.5"
              />
            );
          }),
        )}
      </svg>
      {/* the gate */}
      <svg className="absolute left-1/2 top-[34%] w-[min(78vw,64vh)] -translate-x-1/2 -translate-y-1/2" viewBox="0 0 400 400">
        <defs>
          <linearGradient id="fb-gold" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#e9d39b" />
            <stop offset="0.5" stopColor="#8a7040" />
            <stop offset="1" stopColor="#c9ab68" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="198" fill="#0d1411" stroke="url(#fb-gold)" strokeWidth="2" />
        {petals.map((d, i) => (
          <path key={i} d={d} fill="#1a201d" stroke="#3a3f3c" strokeWidth="1.5" />
        ))}
        {[176, 150, 112, 86].map((r, i) => (
          <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="url(#fb-gold)" strokeWidth={i % 2 ? 1 : 2.5} strokeOpacity={0.8} />
        ))}
        {Array.from({ length: 48 }, (_, i) => {
          const a = (i / 48) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={200 + Math.cos(a) * 156}
              y1={200 + Math.sin(a) * 156}
              x2={200 + Math.cos(a) * (i % 4 ? 166 : 172)}
              y2={200 + Math.sin(a) * (i % 4 ? 166 : 172)}
              stroke="#4dffb0"
              strokeOpacity={0.55}
              strokeWidth="1.5"
            />
          );
        })}
        {Array.from({ length: 6 }, (_, i) => {
          const a = Math.PI / 2 + (i * Math.PI) / 3;
          return <circle key={i} cx={200 + Math.cos(a) * 163} cy={200 - Math.sin(a) * 163} r="5" fill="#1fbf7a" />;
        })}
        <circle cx="200" cy="200" r="52" fill="#1d2a23" stroke="url(#fb-gold)" strokeWidth="2.5" />
        <text x="200" y="216" textAnchor="middle" fontFamily="var(--font-cinzel)" fontSize="46" fill="url(#fb-gold)">
          E
        </text>
      </svg>
    </div>
  );
}
