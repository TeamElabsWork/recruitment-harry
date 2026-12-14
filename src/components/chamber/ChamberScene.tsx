"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useLoading, LOADING_TASKS } from "@/stores/loading";
import { GothicArchitecture } from "./GothicArchitecture";
import { ChamberGate } from "./ChamberGate";
import { FloatingCandles } from "./FloatingCandles";
import { HangingLanterns } from "./HangingLanterns";
import { Atmosphere } from "./Atmosphere";
import { EnergyTrail } from "./EnergyTrail";

/** Compiles every shader before the reveal so the intro never hitches. */
function ShaderWarmup() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const report = useLoading((s) => s.report);

  useEffect(() => {
    let cancelled = false;
    report(LOADING_TASKS.shaders.id, 0.15);
    // let React commit the full tree, then compile asynchronously where supported
    const id = requestAnimationFrame(() => {
      if (cancelled) return;
      // The scene is mostly drawn into render targets (postprocessing input, the
      // reflective floor), which need different program variants (linear output,
      // no tone mapping) from drawing straight to the canvas. Warm up both, or the
      // first real frame links the missing variants synchronously.
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      const prev = gl.getRenderTarget();
      gl.setRenderTarget(rt);
      const offscreen = gl.compileAsync(scene, camera);
      gl.setRenderTarget(prev);
      const onscreen = gl.compileAsync(scene, camera);
      Promise.all([offscreen, onscreen])
        .catch(() => gl.compile(scene, camera))
        .finally(() => {
          rt.dispose();
          // 0.9 starts the canvas render loop (see ExperienceCanvas). The first
          // frames still link a few late variants (environment map, effect
          // passes), so the task completes only after they have rendered:
          // that work happens behind the preloader, not during its reveal.
          if (!cancelled) report(LOADING_TASKS.shaders.id, 0.9);
        });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [gl, scene, camera, report]);

  const frames = useRef(0);
  useFrame(() => {
    if (frames.current > 4) return;
    frames.current += 1;
    if (frames.current === 4) report(LOADING_TASKS.shaders.id, 1);
  });
  return null;
}

export function ChamberScene() {
  return (
    <>
      <GothicArchitecture />
      <ChamberGate />
      <FloatingCandles />
      <HangingLanterns />
      <Atmosphere />
      <EnergyTrail />
      <ShaderWarmup />
    </>
  );
}
