"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { createFlameMaterial, createHaloMaterial } from "@/shaders/atmosphere";
import { hero } from "@/components/hero/heroState";
import { useExperience } from "@/stores/experience";
import { useChamberAssets } from "./ChamberAssets";

interface Candle {
  base: THREE.Vector3;
  height: number;
  radius: number;
  phase: number;
  speed: number;
  /** order in which the candle ignites during the intro (0..1) */
  ignite: number;
}

function rand(seed: number) {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Floating candles, instanced. Bodies are lit wax; flames are billboarded
 * shader quads with a soft halo, both instanced so 90 candles cost three
 * draw calls. Lights are approximated by a few cluster point lights.
 */
export function FloatingCandles() {
  const { materials, tier } = useChamberAssets();
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const count = tier === "high" ? 96 : tier === "medium" ? 60 : 32;

  const candles = useMemo<Candle[]>(() => {
    const out: Candle[] = [];
    let i = 0;
    let guard = 0;
    while (out.length < count && guard++ < 2000) {
      i++;
      const x = (rand(i * 1.3) - 0.5) * 12.4;
      const y = 4.6 + rand(i * 2.7) * 7.2;
      const z = -5.6 + rand(i * 3.1) * 21;
      // keep the camera's flight corridor clear
      if (Math.abs(x) < 1.9 && y < 7.4) continue;
      // keep the gate face uncluttered
      if (z < -3.2 && Math.abs(x) < 6.2 && y < 11.5) continue;
      out.push({
        base: new THREE.Vector3(x, y, z),
        height: 0.22 + rand(i * 5.3) * 0.34,
        radius: 0.038 + rand(i * 7.1) * 0.022,
        phase: rand(i * 9.7) * Math.PI * 2,
        speed: 0.35 + rand(i * 4.4) * 0.45,
        ignite: Math.min(1, Math.max(0, (16 - z) / 22 + (rand(i * 8.8) - 0.5) * 0.25)),
      });
    }
    return out;
  }, [count]);

  const { bodyGeo, flameGeo, haloGeo, flameMat, haloMat } = useMemo(() => {
    const bodyGeo = new THREE.CylinderGeometry(1, 1.04, 1, 14, 1);
    bodyGeo.translate(0, 0.5, 0);
    // a slightly sunken, uneven rim of melted wax
    const pos = bodyGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0.99) pos.setY(i, 1 - 0.03 * Math.sin(i * 2.3) - 0.02);
    }
    bodyGeo.computeVertexNormals();
    // flame plus its glow; the flame body sits in the lower-middle of the quad
    const flameGeo = new THREE.PlaneGeometry(1.6, 2.2);
    flameGeo.translate(0, 0.8, 0);
    const haloGeo = new THREE.PlaneGeometry(1, 1);
    const seeds = new Float32Array(count).map((_, i) => rand(i * 3.3 + 1));
    flameGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
    haloGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
    return { bodyGeo, flameGeo, haloGeo, flameMat: createFlameMaterial(), haloMat: createHaloMaterial() };
  }, [count]);

  const bodies = useRef<THREE.InstancedMesh>(null);
  const flames = useRef<THREE.InstancedMesh>(null);
  const halos = useRef<THREE.InstancedMesh>(null);
  const lights = useRef<(THREE.PointLight | null)[]>([]);

  const clusters = useMemo(() => {
    // light clusters: centroids of candles split by side and depth
    const groups: THREE.Vector3[][] = [[], [], [], []];
    for (const c of candles) groups[(c.base.x < 0 ? 0 : 1) + (c.base.z < 5 ? 0 : 2)].push(c.base);
    return groups.map((g) => g.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(Math.max(1, g.length)));
  }, [candles]);

  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(), []);

  useLayoutEffect(() => {
    for (const im of [bodies.current, flames.current, halos.current]) {
      if (im) im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const b = bodies.current;
    const f = flames.current;
    const h = halos.current;
    if (!b || !f || !h) return;
    const lift = hero.candleLift * 0.35;
    const sway = hero.shake * 0.08;
    const motion = reducedMotion ? 0 : 1;

    candles.forEach((c, i) => {
      const bob = Math.sin(t * c.speed + c.phase) * 0.12 * motion;
      const lit = THREE.MathUtils.smoothstep(hero.intro * 1.25 - c.ignite * 0.9, 0, 0.35);
      e.set(Math.sin(t * 0.6 + c.phase) * (0.03 + sway) * motion, 0, Math.cos(t * 0.5 + c.phase) * (0.03 + sway) * motion);
      q.setFromEuler(e);
      p.set(c.base.x, c.base.y + bob + lift * (0.6 + c.ignite), c.base.z);
      s.set(c.radius, c.height, c.radius);
      m.compose(p, q, s);
      b.setMatrixAt(i, m);

      p.y += c.height + 0.005;
      const fs = 0.2 * lit;
      s.set(fs, fs, fs);
      m.compose(p, q.identity(), s);
      f.setMatrixAt(i, m);
      p.y += 0.08;
      const hs = 1.25 * lit * (1 + hero.candleLift * 0.25);
      s.set(hs, hs, hs);
      m.compose(p, q, s);
      h.setMatrixAt(i, m);
    });
    b.instanceMatrix.needsUpdate = true;
    f.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;

    flameMat.uniforms.uTime.value = t;
    flameMat.uniforms.uIntensity.value = 1 + hero.candleLift * 0.35;
    haloMat.uniforms.uTime.value = t;

    lights.current.forEach((l, i) => {
      if (!l) return;
      const flicker = 0.88 + 0.07 * Math.sin(t * 11 + i * 3) + 0.05 * Math.sin(t * 23 + i);
      l.intensity = 34 * flicker * THREE.MathUtils.smoothstep(hero.intro, 0.1 + i * 0.12, 0.6 + i * 0.1) * (1 + hero.candleLift * 0.3);
    });
  });

  return (
    <group>
      <instancedMesh ref={bodies} args={[bodyGeo, materials.wax, candles.length]} castShadow={false} frustumCulled={false} />
      <instancedMesh ref={flames} args={[flameGeo, flameMat, candles.length]} frustumCulled={false} />
      <instancedMesh ref={halos} args={[haloGeo, haloMat, candles.length]} frustumCulled={false} renderOrder={2} />
      {clusters.slice(0, tier === "low" ? 2 : 4).map((c, i) => (
        <pointLight
          key={i}
          ref={(el) => void (lights.current[i] = el)}
          position={[c.x, c.y + 0.4, c.z]}
          color="#ffad5e"
          intensity={0}
          distance={16}
          decay={2}
        />
      ))}
    </group>
  );
}
