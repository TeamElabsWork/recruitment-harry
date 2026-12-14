"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { HOUSE_BY_ID, type HouseId } from "@/config/houses";
import { round2 } from "@/components/legacy/archival";
import { MOTIF_PATHS } from "./HouseSigil";

gsap.registerPlugin(useGSAP);

/** Wavy outline of pressed wax (deterministic). */
const RIM = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = 88 + Math.sin(i * 2.3) * 3 + Math.sin(i * 5.1) * 2;
    pts.push(`${round2(100 + Math.cos(a) * r)} ${round2(100 + Math.sin(a) * r)}`);
  }
  return `M${pts.join(" L")} Z`;
})();

const CRACK_L = "polygon(0 0, 52% 0, 46% 22%, 56% 41%, 45% 63%, 54% 80%, 49% 100%, 0 100%)";
const CRACK_R = "polygon(52% 0, 100% 0, 100% 100%, 49% 100%, 54% 80%, 45% 63%, 56% 41%, 46% 22%)";

function Seal({ house }: { house: HouseId }) {
  const h = HOUSE_BY_ID[house];
  const motif = MOTIF_PATHS[h.motif];
  const id = `wax-${house}`;
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible">
      <defs>
        <radialGradient id={id} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#b3313d" />
          <stop offset="0.55" stopColor="#7a1622" />
          <stop offset="1" stopColor="#3c0910" />
        </radialGradient>
      </defs>
      <path d={RIM} fill={`url(#${id})`} />
      <circle cx="100" cy="100" r="66" fill="none" stroke="#3c0910" strokeWidth="3" opacity="0.6" />
      <circle cx="100" cy="100" r="66" fill="none" stroke="#e06a6f" strokeWidth="0.8" opacity="0.35" transform="translate(-1 -1)" />
      {/* embossed motif: a dark impression with a lit upper edge */}
      <g transform="translate(100 100) scale(0.52) translate(-100 -114)">
        <path d={motif.stroke} fill="none" stroke="#e8858a" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" transform="translate(-1.5 -1.5)" />
        <path d={motif.stroke} fill="none" stroke="#3c0910" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        {motif.fill && <path d={motif.fill} fill="#3c0910" />}
      </g>
      <ellipse cx="72" cy="62" rx="22" ry="10" fill="#fff" opacity="0.12" transform="rotate(-30 72 62)" />
    </svg>
  );
}

/**
 * The verdict arrives sealed: a disc of house wax is pressed into place,
 * then cracks and falls apart to reveal the crest beneath.
 */
export function WaxSeal({ house, onBroken }: { house: HouseId; onBroken: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({ onComplete: onBroken });
      tl.fromTo(root.current, { scale: 1.7, opacity: 0, rotate: -12 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.55, ease: "power4.in" })
        .fromTo(root.current, { y: 0 }, { y: 3, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" })
        .to(q("[data-half='l']"), { xPercent: -40, yPercent: 30, rotate: -28, opacity: 0, duration: 0.8, ease: "power2.in" }, "+=0.5")
        .to(q("[data-half='r']"), { xPercent: 40, yPercent: 36, rotate: 24, opacity: 0, duration: 0.8, ease: "power2.in" }, "<");
    },
    { scope: root },
  );
  return (
    <div ref={root} aria-hidden="true" className="absolute inset-[-6%] z-10 will-change-transform">
      <div data-half="l" className="absolute inset-0 will-change-transform" style={{ clipPath: CRACK_L }}>
        <Seal house={house} />
      </div>
      <div data-half="r" className="absolute inset-0 will-change-transform" style={{ clipPath: CRACK_R }}>
        <Seal house={house} />
      </div>
    </div>
  );
}
