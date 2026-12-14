"use client";

import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef } from "react";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { gsap } from "gsap";
import { FOOT_HEEL, FOOT_SOLE, INK, hash } from "./mapData";

gsap.registerPlugin(MotionPathPlugin);

const STEP = 36; // map units between consecutive prints
const STRIDE = 10; // lateral offset of each foot from the path
const TRAIL = 14; // prints visible at once

export interface FootstepsHandle {
  /** Place the walker at a fraction of its route (0..1). Returns the head point. */
  update: (progress: number) => { x: number; y: number; newStep: boolean };
  /** Total number of steps along the route */
  steps: number;
}

interface Props {
  path: string;
  /** Static rendering: show the first `staticSteps` prints, fully inked. */
  staticSteps?: number;
}

type RawPath = ReturnType<typeof MotionPathPlugin.stringToRawPath>;

/**
 * Footprints that walk a route drawn nowhere else. The newest print inks
 * itself in, older ones fade behind it, and left and right alternate with a
 * little seeded wobble so the gait never looks mechanical.
 */
export const AnimatedFootsteps = forwardRef<FootstepsHandle, Props>(function AnimatedFootsteps({ path, staticSteps = 0 }, ref) {
  const feet = useRef<(SVGGElement | null)[]>([]);
  const lastStep = useRef(-1);

  const route = useMemo(() => {
    const raw: RawPath = MotionPathPlugin.stringToRawPath(path);
    MotionPathPlugin.cacheRawPathMeasurements(raw, 24);
    // total length lives on the raw path once measured
    const total = (raw as unknown as { totalLength: number }).totalLength || 1;
    return { raw, total, steps: Math.floor(total / STEP) };
  }, [path]);

  const place = (el: SVGGElement, i: number, opacity: number) => {
    const t = Math.min(1, (i * STEP) / route.total);
    const p = MotionPathPlugin.getPositionOnPath(route.raw, t, true) as { x: number; y: number; angle: number };
    const side = i % 2 === 0 ? -1 : 1;
    const a = (p.angle * Math.PI) / 180;
    // perpendicular to the direction of travel
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    const off = STRIDE * side + (hash(i * 1.7) - 0.5) * 2.4;
    const x = p.x + nx * off;
    const y = p.y + ny * off;
    const rot = p.angle + 90 + side * 5 + (hash(i * 3.3) - 0.5) * 9;
    el.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${side < 0 ? -1.5 : 1.5} 1.5)`);
    el.style.opacity = opacity.toFixed(3);
  };

  useImperativeHandle(
    ref,
    () => ({
      steps: route.steps,
      update(progress: number) {
        const s = Math.max(0, Math.min(1, progress)) * route.steps;
        const head = Math.floor(s);
        const frac = s - head;
        const visible = progress > 0.0001;
        for (let k = 0; k < TRAIL; k++) {
          const el = feet.current[k];
          if (!el) continue;
          const i = head - k;
          if (!visible || i < 0 || progress >= 1.0) {
            // after arriving, let the trail fade except for the last pair
            if (progress >= 1 && i >= 0 && k < 2) place(el, i, 0.85);
            else el.style.opacity = "0";
            continue;
          }
          const age = (k + frac) / TRAIL;
          let o = Math.pow(1 - age, 1.4);
          if (k === 0) o *= Math.min(1, frac * 3.5); // newest print inks in
          place(el, i, o * 0.92);
        }
        const hp = MotionPathPlugin.getPositionOnPath(route.raw, Math.min(1, (head * STEP) / route.total)) as { x: number; y: number };
        const newStep = head !== lastStep.current;
        lastStep.current = head;
        return { x: hp.x, y: hp.y, newStep };
      },
    }),
    // place is stable for a given route
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [route],
  );

  const count = staticSteps > 0 ? staticSteps : TRAIL;

  // Static trail for reduced motion: the first steps in from the Gate.
  useLayoutEffect(() => {
    if (staticSteps <= 0) return;
    for (let k = 0; k < staticSteps; k++) {
      const el = feet.current[k];
      if (el) place(el, k, 0.3 + 0.55 * (k / staticSteps));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staticSteps, route]);

  return (
    <g aria-hidden style={{ color: INK }} fill="currentColor" stroke="none">
      {Array.from({ length: count }, (_, k) => (
        <g
          key={k}
          ref={(el) => {
            feet.current[k] = el;
          }}
          style={{ opacity: 0 }}
        >
          <path d={FOOT_SOLE} />
          <path d={FOOT_HEEL} />
        </g>
      ))}
    </g>
  );
});
