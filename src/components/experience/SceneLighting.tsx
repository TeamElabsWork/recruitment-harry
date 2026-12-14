"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { hero } from "@/components/hero/heroState";
import { MOON_DIR } from "@/components/chamber/Atmosphere";
import { CHAMBER } from "@/components/chamber/layout";
import type { QualityTier } from "@/stores/experience";

/**
 * Cinematic lighting: cool moonlight raking through the clerestory, a warm
 * key on the gate, a dim hemisphere fill, and a locally rendered environment
 * (lightformers, no downloads) so metals have something to reflect.
 */
export function SceneLighting({ tier }: { tier: QualityTier }) {
  const scene = useThree((s) => s.scene);
  const moon = useRef<THREE.DirectionalLight>(null);
  const key = useRef<THREE.SpotLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);

  const moonTarget = useMemo(() => new THREE.Object3D(), []);
  const keyTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, CHAMBER.gateY - 0.4, CHAMBER.gateZ);
    return o;
  }, []);

  useEffect(() => {
    scene.add(moonTarget, keyTarget);
    moonTarget.position.set(1.5, 0, 0);
    if (moon.current) moon.current.target = moonTarget;
    if (key.current) key.current.target = keyTarget;
    return () => {
      scene.remove(moonTarget, keyTarget);
    };
  }, [scene, moonTarget, keyTarget]);

  const moonPos = useMemo(() => new THREE.Vector3(1.5, 0, 0).addScaledVector(MOON_DIR, -42), []);

  useFrame(() => {
    const i = hero.intro;
    if (moon.current) moon.current.intensity = 2.6 * THREE.MathUtils.smoothstep(i, 0, 0.7) * (1 - hero.beyond * 0.5);
    if (key.current) key.current.intensity = (260 + hero.gateGlow * 180) * THREE.MathUtils.smoothstep(i, 0.3, 1);
    if (hemi.current) hemi.current.intensity = 0.32 * THREE.MathUtils.smoothstep(i, 0, 0.6) + hero.beyond * 0.5;
    scene.environmentIntensity = (0.42 + hero.beyond * 0.4) * THREE.MathUtils.smoothstep(i, 0, 0.8);
  });

  const shadowSize = tier === "high" ? 2048 : 1024;

  return (
    <>
      <hemisphereLight ref={hemi} args={["#2c3d4a", "#1c140b", 0]} />
      <directionalLight
        ref={moon}
        position={moonPos}
        color="#a5bce6"
        intensity={0}
        castShadow={tier !== "low"}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={5}
        shadow-camera-far={90}
      />
      <spotLight
        ref={key}
        position={[0, 15.5, 7]}
        color="#ffe0b5"
        intensity={0}
        angle={0.5}
        penumbra={0.75}
        distance={45}
        decay={2}
        castShadow={tier === "high"}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
      />
      <Environment resolution={tier === "high" ? 256 : 128} frames={1} background={false}>
        {/* warm candle glow overhead */}
        <Lightformer form="rect" intensity={1.6} color="#ffb46a" position={[0, 9, 4]} rotation-x={Math.PI / 2} scale={[14, 18, 1]} />
        {/* cool moon window on the left */}
        <Lightformer form="rect" intensity={2.2} color="#9fb7e4" position={[-12, 12, 0]} rotation-y={Math.PI / 2} scale={[4, 8, 1]} />
        {/* faint emerald bounce from the gate */}
        <Lightformer form="ring" intensity={1.2} color="#3fd896" position={[0, 5, -10]} scale={6} />
        {/* dark warm floor bounce */}
        <Lightformer form="rect" intensity={0.35} color="#4a3720" position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[30, 30, 1]} />
        {/* rim from behind the camera */}
        <Lightformer form="rect" intensity={0.6} color="#d8c6a0" position={[0, 6, 22]} rotation-y={Math.PI} scale={[10, 4, 1]} />
      </Environment>
    </>
  );
}
