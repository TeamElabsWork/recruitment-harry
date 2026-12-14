"use client";

import { useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useExperience, type QualityTier } from "@/stores/experience";

const DPR_RANGE: Record<QualityTier, [number, number]> = {
  high: [1, 1.75],
  medium: [0.85, 1.4],
  low: [0.7, 1],
};

/**
 * Measures real frame times and adapts: first the device pixel ratio moves
 * smoothly within the tier's range, then, if the device keeps struggling,
 * the whole quality tier steps down (fewer particles, no planar reflection,
 * cheaper shadows). The tier never climbs back mid-session, which avoids
 * oscillation.
 */
export function PerformanceManager() {
  const setDpr = useThree((s) => s.setDpr);
  const tier = useExperience((s) => s.device.tier);
  const locked = useExperience((s) => s.device.tierLocked);
  const setDevice = useExperience((s) => s.setDevice);
  const [factor, setFactor] = useState(0.7);

  const apply = (f: number) => {
    const [lo, hi] = DPR_RANGE[tier];
    const device = Math.min(window.devicePixelRatio || 1, hi);
    setDpr(Math.max(lo, lo + (device - lo) * f));
  };

  return (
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
}
