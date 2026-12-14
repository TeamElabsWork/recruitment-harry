"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { createDustMaterial, createFogSheetMaterial, createShaftMaterial } from "@/shaders/atmosphere";
import { hero } from "@/components/hero/heroState";
import { useChamberAssets } from "./ChamberAssets";
import { CHAMBER } from "./layout";

/** Direction of the moonlight entering through the left clerestory windows. */
export const MOON_DIR = new THREE.Vector3(0.6, -0.78, -0.12).normalize();

const SHAFT_BAYS = [11.75, 7.25, 2.75, -1.75];

function Dust() {
  const { tier } = useChamberAssets();
  const dpr = useThree((s) => s.viewport.dpr);
  const count = tier === "high" ? 2400 : tier === "medium" ? 1300 : 500;
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 22;
      pos[i * 3 + 1] = Math.random() * 16;
      pos[i * 3 + 2] = -9 + Math.random() * 28;
      seed[i] = Math.random();
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return { geo, mat: createDustMaterial(Math.min(dpr, 2)) };
  }, [count, dpr]);

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uBoost.value = hero.gateRunes * 0.4 + hero.beyond * 0.8;
    mat.uniforms.uOpacity.value = hero.intro;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

function LightShafts() {
  const { tier } = useChamberAssets();
  const shafts = useMemo(() => {
    const length = 19;
    const up = new THREE.Vector3(0, 1, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(up, MOON_DIR.clone().negate());
    return SHAFT_BAYS.slice(0, tier === "low" ? 2 : 4).map((z, i) => {
      const start = new THREE.Vector3(-CHAMBER.naveHalfWidth, 14.3, z);
      const center = start.clone().addScaledVector(MOON_DIR, length / 2);
      const geo = new THREE.CylinderGeometry(0.55, 1.15, length, 24, 1, true);
      const mat = createShaftMaterial("#a9c2ec", 0.16 + (i % 2) * 0.04);
      return { geo, mat, center, q };
    });
  }, [tier]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (const s of shafts) {
      s.mat.uniforms.uTime.value = t;
      s.mat.uniforms.uOpacity.value = 0.17 * hero.intro * (1 - hero.beyond * 0.6);
    }
  });

  return (
    <group>
      {shafts.map((s, i) => (
        <mesh key={i} geometry={s.geo} material={s.mat} position={s.center} quaternion={s.q} renderOrder={3} />
      ))}
    </group>
  );
}

function FogLayers() {
  const { tier } = useChamberAssets();
  const layers = useMemo(() => {
    const out: { geo: THREE.PlaneGeometry; mat: THREE.ShaderMaterial; pos: [number, number, number]; rotX: number }[] = [];
    // low ground mist hugging the wet floor
    const groundCount = tier === "low" ? 2 : 4;
    for (let i = 0; i < groundCount; i++) {
      out.push({
        geo: new THREE.PlaneGeometry(26, 30),
        mat: createFogSheetMaterial("#5f6f69", 0.32 - i * 0.04),
        pos: [0, 0.25 + i * 0.4, 2],
        rotX: -Math.PI / 2,
      });
    }
    // vertical haze in front of the gate and between the bays for depth
    const hazeZ = tier === "low" ? [-5] : [-6.5, -2.5, 4];
    for (const z of hazeZ) {
      out.push({
        geo: new THREE.PlaneGeometry(26, 14),
        mat: createFogSheetMaterial("#3b4a46", 0.16),
        pos: [0, 5, z],
        rotX: 0,
      });
    }
    return out;
  }, [tier]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (const l of layers) {
      l.mat.uniforms.uTime.value = t;
    }
  });

  return (
    <group>
      {layers.map((l, i) => (
        <mesh key={i} geometry={l.geo} material={l.mat} position={l.pos} rotation-x={l.rotX} renderOrder={1} />
      ))}
    </group>
  );
}

export function Atmosphere() {
  return (
    <>
      <Dust />
      <LightShafts />
      <FogLayers />
    </>
  );
}
