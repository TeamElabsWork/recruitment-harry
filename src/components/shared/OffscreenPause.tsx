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
 * Once the page has settled, an off-screen section (more than half a screen away)
 * also gets `content-visibility: hidden` (`[data-skip]`), so the browser leaves it out of
 * style, layout, layering and paint altogether. Its height is pinned first
 * (`contain-intrinsic-block-size`), so the page length and every ScrollTrigger
 * position stay exactly the same. Skipping starts only once the page has
 * settled (heights measured mid-load go stale), and if a section comes back a
 * different height anyway, the scroll triggers are recalculated. This runs on
 * laptops too: without it every frame restyles, layers and hit-tests the whole
 * page, which was most of the scroll stutter on integrated graphics.
 */
export function OffscreenPause() {
  const entered = useExperience((s) => s.entered);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!entered) return;
    const id = window.setTimeout(() => setSettled(true), 2500);
    return () => window.clearTimeout(id);
  }, [entered]);
  const skip = settled;

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("#main > *, body footer"));
    // Animations pause as soon as a section leaves the screen (no margin), so
    // the section just below the fold doesn't repaint its grain and glows
    // while the one on screen is scrolling.
    const anim = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-offscreen", !e.isIntersecting);
    });
    const hide = (el: HTMLElement) => {
      if (!skip || el.hasAttribute("data-skip")) return;
      // The intrinsic size is the content box: leave out padding and borders.
      const cs = getComputedStyle(el);
      const chrome = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((n, k) => n + (parseFloat(cs[k as "paddingTop"]) || 0), 0);
      el.style.containIntrinsicBlockSize = `${el.offsetHeight - chrome}px`;
      el.setAttribute("data-skip", "");
    };
    let refresh = 0;
    const show = (el: HTMLElement) => {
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
      // Unhide half a screen ahead, so the one-off cost of rendering a section
      // lands before it scrolls into view, without keeping a whole extra
      // section in the paint while the current one scrolls.
      { rootMargin: "50% 0px" },
    );
    els.forEach((el) => {
      anim.observe(el);
      if (skip) io.observe(el);
    });

    // A skipped section can't resize with its content, so un-skip on a width
    // change (rotation). Height-only resizes are the URL bar sliding while
    // scrolling and must not undo the skipping.
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      els.forEach(show);
    };
    window.addEventListener("resize", onResize);
    return () => {
      anim.disconnect();
      io.disconnect();
      window.clearTimeout(refresh);
      window.removeEventListener("resize", onResize);
      els.forEach(show);
    };
  }, [skip]);
  return null;
}
