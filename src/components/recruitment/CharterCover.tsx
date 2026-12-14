/** Tooled-leather corner ornament for the cover. */
function Corner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`absolute h-9 w-9 text-gold/80 md:h-12 md:w-12 ${className}`} aria-hidden="true">
      <path d="M2 2 H24 M2 2 V24 M2 2 L16 16" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M8 2 Q8 8 2 8 M14 2 Q14 14 2 14" fill="none" stroke="currentColor" strokeWidth="0.8" />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" />
    </svg>
  );
}

/**
 * The front of the one book on the page: the society's Charter, in tooled
 * leather with a brass clasp. It opens onto the diary that writes back.
 */
export function CharterCover() {
  return (
    <div
      className="absolute inset-0 rounded-[4px] [backface-visibility:hidden] shadow-[0_40px_80px_rgba(0,0,0,0.75)]"
      style={{
        backgroundColor: "#2b170d",
        backgroundImage:
          "repeating-linear-gradient(35deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 6px), radial-gradient(90% 70% at 40% 35%, #5a3119 0%, #2b170d 60%, #160b06 100%)",
      }}
    >
      <div className="absolute inset-3 border border-gold/45 md:inset-4" />
      <div className="absolute inset-5 border border-gold/25 md:inset-7" />
      <Corner className="left-4 top-4 md:left-6 md:top-6" />
      <Corner className="right-4 top-4 rotate-90 md:right-6 md:top-6" />
      <Corner className="bottom-4 right-4 rotate-180 md:bottom-6 md:right-6" />
      <Corner className="bottom-4 left-4 -rotate-90 md:bottom-6 md:left-6" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-8 text-center">
        <svg viewBox="0 0 120 120" className="h-24 w-24 text-gold md:h-32 md:w-32" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.7" />
          <circle cx="60" cy="60" r="44" fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="1 5" />
          <path d="M60 18 L66 54 L102 60 L66 66 L60 102 L54 66 L18 60 L54 54 Z" fill="currentColor" opacity="0.85" />
          <circle cx="60" cy="60" r="6" fill="#2b170d" stroke="currentColor" strokeWidth="1.2" />
        </svg>
        <span className="font-display text-[1.1rem] uppercase tracking-[0.32em] text-gold-bright md:text-[1.35rem]">The Charter</span>
        <span className="font-narrative text-[0.85rem] italic text-gold/70">of the society</span>
      </div>
      {/* spine shading */}
      <div className="absolute inset-y-0 left-0 w-6 bg-[linear-gradient(90deg,rgba(0,0,0,0.55),transparent)]" />
      {/* brass clasp */}
      <div
        data-clasp
        className="absolute right-[-10px] top-1/2 h-14 w-7 -translate-y-1/2 rounded-l-md border border-[#6b5229] shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
        style={{ backgroundImage: "linear-gradient(90deg,#6b5229,#e9d29a 45%,#8a6a35)" }}
      />
    </div>
  );
}
