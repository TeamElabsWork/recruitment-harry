"use client";

import type { ReactNode } from "react";

/**
 * Small archival primitives shared by the Legacy, Artefacts and Sorting
 * sections: a pencilled placeholder note and an SVG coordinate helper.
 */

/** Pencilled margin note marking content that still needs real E Labs data. */
export function PlaceholderNote({
  tone = "ink",
  className = "",
  children,
}: {
  tone?: "ink" | "light";
  className?: string;
  children?: ReactNode;
}) {
  const color = tone === "ink" ? "text-[#5e5446]" : "text-parchment/70";
  return (
    <span
      className={`inline-flex -rotate-[1.6deg] items-baseline gap-1.5 font-narrative text-[0.82rem] italic leading-snug ${color} ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 14 14" className="h-3 w-3 shrink-0 translate-y-[1px] opacity-70">
        <path d="M2 12 L10.5 3.5 L12 5 L3.5 13.5 L1.5 13.8 Z M9.5 4.5 L11 6" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
      </svg>
      <span>
        <span className="sr-only">Note: </span>
        {children ?? (
          <>
            placeholder: replace in <code className="font-ui text-[0.7rem] not-italic tracking-wide">src/config/site.ts</code>
          </>
        )}
      </span>
    </span>
  );
}

/** Rounds SVG coordinates so server and client markup match exactly. */
export const round2 = (n: number) => Math.round(n * 100) / 100;
