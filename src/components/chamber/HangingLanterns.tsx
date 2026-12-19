"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sagCurve } from "@/lib/three/geometry";
import { hero } from "@/components/hero/heroState";
import { useChamberAssets } from "./ChamberAssets";
import { CHAMBER } from "./layout";
import { StaticInstances } from "./StaticInstances";

const LINK = 0.105;

/** Matrices for chain links laid along a curve, alternating 90° twists. */
function linksAlong(curve: THREE.Curve<THREE.Vector3>, out: THREE.Matrix4[]) {
  const len = curve.getLength();
  const n = Math.floor(len / LINK);
  const up = new THREE.Vector3(0, 1, 0);
  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const twist = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const t = i / n;
    curve.getPointAt(t, p);
    curve.getTangentAt(t, tan);
    q.setFromUnitVectors(up, tan);
    twist.setFromAxisAngle(up, i % 2 ? Math.PI / 2 : 0);
    q.multiply(twist);
    out.push(new THREE.Matrix4().compose(p.clone(), q.clone(), new THREE.Vector3(1, 1, 1)));
  }
}

const LANTERNS: [number, number, number][] = [
  [-4.3, 8.4, 11.75],
  [4.3, 8.4, 11.75],
  [-4.3, 9.2, 2.75],
  [4.3, 9.2, 2.75],
];

function useLanternGeometry() {
  return useMemo(() => {
    const cap = new THREE.ConeGeometry(0.34, 0.32, 6, 1);
    cap.translate(0, 0.62, 0);
    const finial = new THREE.TorusGeometry(0.07, 0.018, 8, 16);
    finial.translate(0, 0.86, 0);
    const base = new THREE.CylinderGeometry(0.26, 0.18, 0.12, 6);
    base.translate(0, -0.46, 0);
    const drop = new THREE.ConeGeometry(0.08, 0.22, 6);
    drop.rotateX(Math.PI);
    drop.translate(0, -0.62, 0);
    const bar = new THREE.BoxGeometry(0.035, 0.92, 0.035);
    const glass = new THREE.CylinderGeometry(0.235, 0.235, 0.84, 6, 1, true);
    const flame = new THREE.SphereGeometry(0.06, 12, 8);
    flame.scale(1, 1.8, 1);
    // The static parts merged by material: 4 draw calls per lantern instead of 12.
    const bars = Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * Math.PI * 2;
      return bar.clone().translate(Math.cos(a) * 0.25, 0.05, Math.sin(a) * 0.25);
    });
    const iron = mergeGeometries([cap, base], false)!;
    const bronze = mergeGeometries([finial, drop, ...bars], false)!;
    for (const g of [cap, base, finial, drop, bar, ...bars]) g.dispose();
    return { iron, bronze, glass, flame };
  }, []);
}

export function HangingLanterns() {
  const { materials, tier } = useChamberAssets();
  const geo = useLanternGeometry();
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const groups = useRef<(THREE.Group | null)[]>([]);

  const { linkGeo, chainMatrices } = useMemo(() => {
    const linkGeo = new THREE.TorusGeometry(LINK * 0.42, 0.014, 6, 12);
    linkGeo.scale(0.62, 1, 1);
    const out: THREE.Matrix4[] = [];
    // vertical suspension chains from the vault
    for (const [x, y, z] of LANTERNS) {
      linksAlong(new THREE.LineCurve3(new THREE.Vector3(x, 19.4, z), new THREE.Vector3(x, y + 0.9, z)), out);
    }
    // decorative swags between piers along the nave
    if (tier !== "low") {
      const zs = [...CHAMBER.pierZ];
      for (const s of [-1, 1]) {
        for (let i = 0; i < zs.length - 1; i++) {
          const x = s * (CHAMBER.naveHalfWidth - 0.95);
          linksAlong(sagCurve(new THREE.Vector3(x, 8.05, zs[i] - 0.7), new THREE.Vector3(x, 8.05, zs[i + 1] + 0.7), 1.1), out);
        }
      }
    }
    return { linkGeo, chainMatrices: out };
  }, [tier]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    LANTERNS.forEach((_, i) => {
      const g = groups.current[i];
      if (g) {
        g.rotation.z = Math.sin(t * 0.4 + i) * 0.012 + hero.shake * Math.sin(t * 9 + i) * 0.02;
        g.rotation.x = Math.cos(t * 0.33 + i * 2) * 0.01;
      }
      const l = lights.current[i];
      if (l) {
        const flicker = 0.9 + 0.06 * Math.sin(t * 8.3 + i * 5) + 0.04 * Math.sin(t * 17 + i);
        l.intensity = 30 * flicker * THREE.MathUtils.smoothstep(hero.intro, 0.25 + i * 0.1, 0.75);
      }
    });
  });

  return (
    <group>
      <StaticInstances geometry={linkGeo} material={materials.iron} matrices={chainMatrices} castShadow />
      {LANTERNS.map((pos, i) => (
        <group key={i} position={pos} ref={(el) => void (groups.current[i] = el)}>
          <mesh geometry={geo.iron} material={materials.iron} castShadow />
          <mesh geometry={geo.bronze} material={materials.bronze} />
          <mesh geometry={geo.glass} material={materials.glass} position-y={0.05} />
          <mesh geometry={geo.flame} position-y={-0.1}>
            <meshBasicMaterial color={[6, 3.2, 1.2]} toneMapped={false} />
          </mesh>
          {tier !== "low" || i < 2 ? (
            <pointLight ref={(el) => void (lights.current[i] = el)} position-y={-0.1} color="#ffb36b" intensity={0} distance={14} decay={2} />
          ) : null}
        </group>
      ))}
    </group>
  );
}
