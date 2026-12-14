"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Trail } from "@react-three/drei";
import { hero } from "@/components/hero/heroState";
import { CHAMBER } from "./layout";

/**
 * The golden spark the wand sends to the gate when the visitor presses
 * "Enter the Chamber". It travels a curved path from just below the camera
 * to the insignia, lighting the chamber as it passes.
 */
export function EnergyTrail() {
  const head = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const ribbon = useRef<THREE.Mesh>(null);
  const start = useMemo(() => new THREE.Vector3(), []);
  const ctrl = useMemo(() => new THREE.Vector3(), []);
  const end = useMemo(() => new THREE.Vector3(0, CHAMBER.gateY, CHAMBER.gateZ + 0.3), []);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(start, ctrl, end), [start, ctrl, end]);

  useFrame((state) => {
    const m = head.current;
    if (!m) return;
    const active = hero.trailActive;
    m.visible = active;
    // The ribbon is portalled into the scene, so hide it explicitly: while parked
    // near the camera, sway alone would otherwise draw a sliver in front of the lens.
    if (ribbon.current) ribbon.current.visible = active;
    if (light.current) light.current.intensity = active ? 60 * Math.sin(Math.PI * Math.min(1, hero.trail)) + 10 : 0;
    if (!active) {
      // park the head at the start so the trail doesn't streak in from the last position
      state.camera.getWorldDirection(fwd);
      m.position.copy(state.camera.position).addScaledVector(fwd, 1.6).add(tmp.set(0.25, -0.55, 0));
      return;
    }
    if (hero.trail <= 0.001) {
      state.camera.getWorldDirection(fwd);
      start.copy(state.camera.position).addScaledVector(fwd, 1.6).add(tmp.set(0.25, -0.55, 0));
      ctrl.copy(start).lerp(end, 0.45);
      ctrl.y += 3.2;
      ctrl.x -= 1.4;
    }
    const t = hero.trail;
    curve.getPoint(t, m.position);
    const s = 0.06 + Math.sin(state.clock.elapsedTime * 30) * 0.01;
    m.scale.setScalar(s / 0.06);
  });

  return (
    <group>
      <Trail
        // drei types this ref as MeshLineGeometry, but it is attached to the ribbon mesh.
        ref={(o) => {
          ribbon.current = o as unknown as THREE.Mesh | null;
        }}
        width={1.4} length={7} color="#ffcf7a" attenuation={(w) => w * w} decay={1.2}>
        <mesh ref={head} visible={false}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshBasicMaterial color={[8, 5.5, 2.2]} toneMapped={false} />
          <pointLight ref={light} color="#ffcc80" intensity={0} distance={12} decay={2} />
        </mesh>
      </Trail>
    </group>
  );
}
