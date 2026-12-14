"use client";

import { useEffect } from "react";

/**
 * Pauses every CSS animation inside a top-level section while that section is
 * off screen (see `[data-offscreen]` in globals.css). Without it, the candles,
 * motes and stars of sections far down the page keep the browser restyling
 * every frame, which is what makes scrolling stutter on a phone.
 */
export function OffscreenPause() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("#main > *, body footer"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.removeAttribute("data-offscreen");
          else e.target.setAttribute("data-offscreen", "");
        }
      },
      { rootMargin: "25% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      els.forEach((el) => el.removeAttribute("data-offscreen"));
    };
  }, []);
  return null;
}
