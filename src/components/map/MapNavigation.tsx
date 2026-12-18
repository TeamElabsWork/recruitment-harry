"use client";

import type { HouseId } from "@/config/houses";
import { HOUSE_BY_ID } from "@/config/houses";
import { WINGS } from "./mapData";

interface Props {
  active: HouseId | null;
  onHover: (id: HouseId | null) => void;
  onSelect: (id: HouseId) => void;
  compact?: boolean;
}

/**
 * The map's key: the accessible way to every wing. Each entry is a real link
 * to the house anchor, so it works without JavaScript; with it, the click is
 * intercepted for the smooth, sound-accompanied journey.
 */
export function MapNavigation({ active, onHover, onSelect, compact }: Props) {
  return (
    <nav aria-label="Map destinations" className="w-full">
      <ol className={`grid gap-x-6 gap-y-1 ${compact ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-4"}`}>
        {WINGS.map((w) => {
          const house = HOUSE_BY_ID[w.id];
          const isActive = active === w.id;
          return (
            <li key={w.id}>
              <a
                href={`#house-${w.id}`}
                data-cursor-house={w.id}
                onPointerEnter={(e) => e.pointerType !== "touch" && onHover(w.id)}
                onPointerLeave={(e) => e.pointerType !== "touch" && onHover(null)}
                onFocus={() => onHover(w.id)}
                onBlur={() => onHover(null)}
                onClick={(e) => {
                  e.preventDefault();
                  onSelect(w.id);
                }}
                className="group flex items-baseline gap-3 py-2 outline-offset-4"
                aria-describedby={`map-key-${w.id}`}
              >
                <span
                  className="font-[family-name:var(--font-display)] text-[0.8rem] transition-colors duration-500"
                  style={{ color: isActive ? house.palette.glow : "var(--color-gold-deep)" }}
                  aria-hidden
                >
                  {house.numeral}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span
                    className="t-eyebrow transition-colors duration-500"
                    style={{ color: isActive ? "var(--color-ivory)" : "color-mix(in srgb, var(--color-parchment) 82%, transparent)", letterSpacing: "0.3em" }}
                  >
                    {house.name}
                  </span>
                  <span
                    id={`map-key-${w.id}`}
                    className={`font-[family-name:var(--font-editorial)] italic leading-tight text-parchment/60 transition-colors duration-500 group-hover:text-parchment ${compact ? "text-[0.95rem]" : "text-[1.15rem]"}`}
                  >
                    {w.place}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
