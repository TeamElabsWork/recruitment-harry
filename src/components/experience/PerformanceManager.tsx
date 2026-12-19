"use client";

import { useRef, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { useExperience } from "@/stores/experience";
import { dprRange } from "@/lib/device";

/**
 * Measures real frame times and adapts: first the device pixel ratio moves
 * smoothly within the tier's range, then, if the device keeps struggling,
 * the whole quality tier steps down (fewer particles, no planar reflection,
 * cheaper shadows). The tier never climbs back mid-session, which avoids
 * oscillation.
 *
 * The pixel ratio goes back to the canvas through `onDpr`, which feeds the
 * Canvas `dpr` prop. Setting it on the R3F store directly doesn't stick: the
 * Canvas resets the store to its prop on every re-render, and each reset
 * resized the canvas and reallocated every post-processing buffer (a stall of
 * hundreds of milliseconds, repeated while scrolling the next section).
 *
 * Last resort for phones: if the lowest tier still runs below ~22 fps for
 * about 7 s, the whole site switches to the lightweight experience (a still
 * chamber beats a slideshow). The bar is deliberately low: phones in battery
 * saver cap at 30 fps by design and must not trip it.
 */
export function PerformanceManager({ onDpr }: { onDpr: (dpr: number) => void }) {
  const tier = useExperience((s) => s.device.tier);
  const phone = useExperience((s) => s.device.mobile);
  const locked = useExperience((s) => s.device.tierLocked);
  const setDevice = useExperience((s) => s.setDevice);
  const setLiteMode = useExperience((s) => s.setLiteMode);
  const [factor, setFactor] = useState(0.7);
  const slow = useRef(0);

  const apply = (f: number) => {
    const [lo, hi] = dprRange(tier, phone);
    const device = Math.min(window.devicePixelRatio || 1, hi);
    // In 0.1 steps: every change resizes the canvas, so small swings must not.
    onDpr(Math.round(Math.max(lo, lo + (device - lo) * f) * 10) / 10);
  };

  const monitor = (
    <PerformanceMonitor
      factor={factor}
      bounds={(refresh) => (refresh > 90 ? [55, 85] : [42, 58])}
      flipflops={3}
      onChange={({ factor: f }) => {
        setFactor(f);
        apply(f);
      }}
      onFallback={() => {
        if (locked) return;
        if (tier === "high") setDevice({ tier: "medium" });
        else if (tier === "medium") setDevice({ tier: "low" });
      }}
    />
  );
  return phone && tier === "low" && !locked ? (
    <>
      {monitor}
      <PerformanceMonitor
        bounds={() => [22, 24]}
        onDecline={() => {
          slow.current += 1;
          if (slow.current >= 3) setLiteMode(true);
        }}
        onIncline={() => {
          slow.current = 0;
        }}
      />
    </>
  ) : (
    monitor
  );
}
