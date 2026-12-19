"use client";

import { useEffect, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { ChamberAssets } from "@/components/chamber/ChamberAssets";
import { ChamberScene } from "@/components/chamber/ChamberScene";
import { CAMERA_START } from "@/components/chamber/layout";
import { isWeakPhone, useExperience } from "@/stores/experience";
import { dprRange } from "@/lib/device";
import { useLoading, LOADING_TASKS } from "@/stores/loading";
import { SceneLighting } from "./SceneLighting";
import { CameraController } from "./CameraController";
import { PostProcessing } from "./PostProcessing";
import { PerformanceManager } from "./PerformanceManager";

/**
 * The WebGL host for the chamber. Loaded with next/dynamic (ssr: false) so
 * three.js never touches the server bundle, and paused entirely when the
 * hero is off screen.
 */
export default function ExperienceCanvas({ active, onContextLost }: { active: boolean; onContextLost?: () => void }) {
  const tier = useExperience((s) => s.device.tier);
  const phone = useExperience((s) => s.device.mobile);
  const weak = useExperience((s) => isWeakPhone(s.device));
  const report = useLoading((s) => s.report);
  const entered = useExperience((s) => s.entered);
  // >= 0.9: shaders compiled, start rendering; 1: first frames rendered.
  const compiled = useLoading((s) => (s.tasks[LOADING_TASKS.shaders.id]?.progress ?? 0) >= 0.9);
  const settled = useLoading((s) => (s.tasks[LOADING_TASKS.shaders.id]?.progress ?? 0) >= 1);
  // The pixel ratio PerformanceManager picks, held here so the Canvas prop and
  // the renderer agree (see PerformanceManager). A new tier starts from its range.
  const [dpr, setDpr] = useState<number | [number, number]>(() => dprRange(tier, phone));
  const [dprFor, setDprFor] = useState(`${tier}:${phone}`);
  if (dprFor !== `${tier}:${phone}`) {
    setDprFor(`${tier}:${phone}`);
    setDpr(dprRange(tier, phone));
  }

  useEffect(() => {
    // this module (three, r3f, the scene) has finished downloading and evaluating
    report(LOADING_TASKS.engine.id, 1);
  }, [report]);

  return (
    <Canvas
      className="!absolute inset-0"
      // Hold the render loop until the async shader compile finishes: rendering
      // earlier forces every pending program to link synchronously (multi-second stall).
      // The first frames must render even if the page opened scrolled down (the
      // browser restores the scroll position), or the preloader waits forever.
      frameloop={compiled && (active || !settled) ? "always" : "never"}
      shadows={tier === "low" ? false : "percentage"}
      dpr={dpr}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false, alpha: false }}
      camera={{ fov: 42, near: 0.1, far: 140, position: [...CAMERA_START.position] }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor("#050706");
        gl.outputColorSpace = THREE.SRGBColorSpace;
        scene.fog = new THREE.FogExp2("#0a100e", 0.024);
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onContextLost?.();
        });
      }}
      aria-hidden
    >
      <ChamberAssets tier={tier}>
        <SceneLighting tier={tier} />
        <ChamberScene />
        <CameraController />
        <PostProcessing tier={tier} grain={!phone} lite={weak} />
      </ChamberAssets>
      {/* measure only once the scene is compiled and on screen, so startup work can't trigger a false downgrade */}
      {entered && settled && <PerformanceManager onDpr={setDpr} />}
    </Canvas>
  );
}
