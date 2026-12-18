"use client";

import { useEffect, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useExperience } from "@/stores/experience";

/**
 * Pauses every CSS animation inside a top-level section while that section is
 * off screen (see `[data-offscreen]` in globals.css). Without it, the candles,
 * motes and stars of sections far down the page keep the browser restyling
 * every frame, which is what makes scrolling stutter on a phone.
 *
 * On phones it goes further: an off-screen section also gets
 * `content-visibility: hidden` (`[data-skip]`), so the browser leaves it out of
 * style, layout, layering and paint altogether. Its height is pinned first
 * (`contain-intrinsic-block-size`), so the page length and every ScrollTrigger
 * position stay exactly the same. Skipping starts only once the page has
 * settled (heights measured mid-load go stale), and if a section comes back a
 * different height anyway, the scroll triggers are recalculated.
 */
export function OffscreenPause() {
  const mobile = useExperience((s) => s.device.mobile);
  const entered = useExperience((s) => s.entered);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!entered) return;
    const id = window.setTimeout(() => setSettled(true), 2500);
    return () => window.clearTimeout(id);
  }, [entered]);
  const skip = mobile && settled;

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("#main > *, body footer"));
    const hide = (el: HTMLElement) => {
      el.setAttribute("data-offscreen", "");
      if (!skip || el.hasAttribute("data-skip")) return;
      // The intrinsic size is the content box: leave out padding and borders.
      const cs = getComputedStyle(el);
      const chrome = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((n, k) => n + (parseFloat(cs[k as "paddingTop"]) || 0), 0);
      el.style.containIntrinsicBlockSize = `${el.offsetHeight - chrome}px`;
      el.setAttribute("data-skip", "");
    };
    let refresh = 0;
    const show = (el: HTMLElement) => {
      el.removeAttribute("data-offscreen");
      if (!el.hasAttribute("data-skip")) return;
      const before = el.offsetHeight;
      el.removeAttribute("data-skip");
      el.style.containIntrinsicBlockSize = "";
      if (Math.abs(el.offsetHeight - before) > 1) {
        window.clearTimeout(refresh);
        refresh = window.setTimeout(() => ScrollTrigger.refresh(), 100);
      }
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) (e.isIntersecting ? show : hide)(e.target as HTMLElement);
      },
      // Unhide a screen ahead, so the one-off cost of rendering a section lands
      // before it scrolls into view.
      { rootMargin: skip ? "100% 0px" : "25% 0px" },
    );
    els.forEach((el) => io.observe(el));

    // A skipped section can't resize with its content, so un-skip on a width
    // change (rotation). Height-only resizes are the URL bar sliding while
    // scrolling and must not undo the skipping.
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      els.forEach((el) => el.hasAttribute("data-skip") && (show(el), el.setAttribute("data-offscreen", "")));
    };
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      window.clearTimeout(refresh);
      window.removeEventListener("resize", onResize);
      els.forEach(show);
    };
  }, [skip]);
  return null;
}
