"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setLenis } from "@/lib/scroll";
import { useExperience } from "@/stores/experience";

gsap.registerPlugin(ScrollTrigger);

/**
 * Lenis smooth scrolling driven by GSAP's ticker so ScrollTrigger and the
 * scroll position never drift apart. Disabled for reduced motion. Lenis
 * smooths wheel and trackpad input only (syncTouch stays off), so finger
 * scrolling on phones keeps its native momentum, while touch-capable laptops
 * and stepped wheels still glide instead of jumping 100px per notch.
 */
export function SmoothScroll() {
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const entered = useExperience((s) => s.entered);

  useEffect(() => {
    if (reducedMotion) {
      setLenis(null);
      return;
    }
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, [reducedMotion]);

  // Hold the page still behind the preloader.
  useEffect(() => {
    document.documentElement.style.overflow = entered ? "" : "hidden";
    if (entered) ScrollTrigger.refresh();
  }, [entered]);

  return null;
}
