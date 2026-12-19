"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { annularSectorShape, gearGeometry, insigniaShape, bevelRingGeometry } from "@/lib/three/geometry";
import { hero } from "@/components/hero/heroState";
import { useChamberAssets } from "./ChamberAssets";
import { CHAMBER } from "./layout";

/**
 * The door itself: an iris of six heavy petals behind three concentric
 * locking rings. The rings act as a combination lock: their final rotations
 * are whole multiples of 60°, so once unlocked every ring segment sits on
 * top of a petal and is carried with it as the iris retracts into the wall.
 */

const PETALS = 6;
const SEG = (Math.PI * 2) / PETALS;
/** Seams sit at 30° off vertical so no seam runs straight down the middle. */
const SEAM_OFFSET = Math.PI / 6;
/** Distance each petal travels into the wall when fully open. */
const TRAVEL = 5.1;

const RING_A = { r0: 4.05, r1: 4.7, depth: 0.3, z: -0.42, turns: (2 * Math.PI) / 3 };
const RING_B = { r0: 3.0, rRoot: 3.72, rTip: 3.94, depth: 0.26, z: -0.46, turns: -Math.PI };
const RING_C = { r0: 1.95, r1: 2.6, depth: 0.24, z: -0.4, turns: (4 * Math.PI) / 3 };

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function sectorGeo(r0: number, r1: number, a0: number, a1: number, depth: number, gap: number, bevel = 0.03) {
  const g = new THREE.ExtrudeGeometry(annularSectorShape(r0, r1, a0, a1, gap), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 40,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Sector of a ring whose outer edge carries gear teeth. */
function toothedSectorGeo(r0: number, rRoot: number, rTip: number, a0: number, a1: number, teethPerCircle: number, depth: number, gap: number) {
  const shape = new THREE.Shape();
  const g0 = gap / (2 * r0);
  const gR = gap / (2 * rTip);
  const step = (Math.PI * 2) / teethPerCircle;
  shape.moveTo(Math.cos(a0 + g0) * r0, Math.sin(a0 + g0) * r0);
  shape.lineTo(Math.cos(a0 + gR) * rRoot, Math.sin(a0 + gR) * rRoot);
  const start = Math.ceil((a0 + gR) / step) * step;
  for (let a = start; a < a1 - gR - step * 0.7; a += step) {
    const pts: [number, number][] = [
      [rRoot, a],
      [rTip, a + step * 0.22],
      [rTip, a + step * 0.48],
      [rRoot, a + step * 0.7],
    ];
    for (const [r, t] of pts) shape.lineTo(Math.cos(t) * r, Math.sin(t) * r);
  }
  shape.lineTo(Math.cos(a1 - gR) * rRoot, Math.sin(a1 - gR) * rRoot);
  shape.lineTo(Math.cos(a1 - g0) * r0, Math.sin(a1 - g0) * r0);
  shape.absarc(0, 0, r0, a1 - g0, a0 + g0, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2, curveSegments: 30 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function segmentAngles(k: number) {
  const a0 = SEAM_OFFSET + k * SEG;
  return { a0, a1: a0 + SEG, mid: a0 + SEG / 2 };
}

export function GateMechanism() {
  const { materials, tier } = useChamberAssets();
  const detail = tier === "low" ? 0.6 : 1;

  const geos = useMemo(() => {
    const petals: THREE.BufferGeometry[] = [];
    const medallion: THREE.BufferGeometry[] = [];
    const ringA: THREE.BufferGeometry[] = [];
    const ringB: THREE.BufferGeometry[] = [];
    const ringC: THREE.BufferGeometry[] = [];
    for (let k = 0; k < PETALS; k++) {
      const { a0, a1 } = segmentAngles(k);
      petals.push(sectorGeo(1.3, CHAMBER.doorRadius, a0, a1, 0.46, 0.04, 0.04));
      medallion.push(sectorGeo(0.001, 1.32, a0, a1, 0.26, 0.02, 0.03));
      ringA.push(sectorGeo(RING_A.r0, RING_A.r1, a0, a1, RING_A.depth, 0.03));
      ringB.push(toothedSectorGeo(RING_B.r0, RING_B.rRoot, RING_B.rTip, a0, a1, 96, RING_B.depth, 0.03));
      ringC.push(sectorGeo(RING_C.r0, RING_C.r1, a0, a1, RING_C.depth, 0.03));
    }
    const smallGear = gearGeometry(0.2, 0.26, 12, 0.16, 0.05);
    const tinyGear = gearGeometry(0.13, 0.18, 9, 0.14, 0.04);
    const pin = (() => {
      const shaft = new THREE.CylinderGeometry(0.1, 0.1, 0.9, Math.round(16 * detail));
      shaft.rotateZ(Math.PI / 2);
      return shaft;
    })();
    const pinCap = new THREE.SphereGeometry(0.14, Math.round(16 * detail), Math.round(10 * detail), 0, Math.PI * 2, 0, Math.PI / 2);
    pinCap.rotateZ(Math.PI / 2);
    const pinCollar = new THREE.TorusGeometry(0.13, 0.035, 8, Math.round(20 * detail));
    pinCollar.rotateY(Math.PI / 2);
    const insignia = new THREE.ExtrudeGeometry(insigniaShape(1.05), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    insignia.translate(0, 0, 0.02);
    const insigniaBack = bevelRingGeometry(0.62, 0.74, 0.08, 0.025, 96);
    const gem = new THREE.SphereGeometry(0.11, 24, 16);
    gem.scale(1, 1, 0.5);
    const bezel = new THREE.TorusGeometry(0.12, 0.028, 8, 28);
    const bolt = new THREE.CylinderGeometry(0.05, 0.06, 0.06, 10);
    bolt.rotateX(Math.PI / 2);
    // Parts that never move relative to their group are merged, to save draw
    // calls: each petal's three rivets, and each pin's bronze cap and collar.
    const rivets = petals.map((_, k) => {
      const { mid } = segmentAngles(k);
      const a = mid - SEG * 0.32;
      return mergeGeometries([1.6, 2.85, 3.95].map((r) => bolt.clone().translate(Math.cos(a) * r, Math.sin(a) * r, -0.66)), false)!;
    });
    const pinBronze = mergeGeometries([pinCap.clone().translate(-0.45, 0, 0), pinCollar.clone().translate(-0.18, 0, 0)], false)!;
    for (const g of [bolt, pinCap, pinCollar]) g.dispose();
    return { petals, medallion, ringA, ringB, ringC, smallGear, tinyGear, pin, pinBronze, insignia, insigniaBack, gem, bezel, rivets };
  }, [detail]);

  const petalGroups = useRef<(THREE.Group | null)[]>([]);
  const ringAGroup = useRef<THREE.Group>(null);
  const ringBGroup = useRef<THREE.Group>(null);
  const ringCGroup = useRef<THREE.Group>(null);
  const ringASegs = useRef<(THREE.Group | null)[]>([]);
  const ringBSegs = useRef<(THREE.Mesh | null)[]>([]);
  const ringCSegs = useRef<(THREE.Mesh | null)[]>([]);
  const gears = useRef<(THREE.Mesh | null)[]>([]);
  const pins = useRef<(THREE.Group | null)[]>([]);
  const insigniaRef = useRef<THREE.Group>(null);
  const insigniaMat = materials.insignia;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const door = easeInOut(hero.door);
    const travel = door * TRAVEL;

    // shared metal uniforms
    for (const m of [materials.ringA, materials.ringC, materials.medallion]) {
      m.userData.uniforms.uTime.value = t;
      m.userData.uniforms.uRuneReveal.value = hero.gateRunes * 1.02;
      m.userData.uniforms.uRuneGlow.value = Math.max(hero.gateRunes, hero.gateGlow * 0.4) + hero.flash * 0.6;
    }
    materials.medallion.userData.uniforms.uRuneReveal.value = Math.min(1.02, hero.insignia * 1.5 + hero.flash);
    materials.medallion.userData.uniforms.uRuneGlow.value = Math.max(hero.insignia, hero.flash) * 1.2;

    const rotA = easeInOut(hero.ringA) * RING_A.turns;
    const rotB = easeInOut(hero.ringB) * RING_B.turns;
    const rotC = easeInOut(hero.ringC) * RING_C.turns;
    if (ringAGroup.current) ringAGroup.current.rotation.z = rotA;
    if (ringBGroup.current) ringBGroup.current.rotation.z = rotB;
    if (ringCGroup.current) ringCGroup.current.rotation.z = rotC;

    for (let k = 0; k < PETALS; k++) {
      const { mid } = segmentAngles(k);
      const dx = Math.cos(mid) * travel;
      const dy = Math.sin(mid) * travel;
      // petals lag slightly behind each other for a mechanical, staggered feel
      const stagger = Math.max(0, Math.min(1, door * 1.15 - (k % 2) * 0.12));
      const p = petalGroups.current[k];
      if (p) p.position.set(Math.cos(mid) * stagger * TRAVEL, Math.sin(mid) * stagger * TRAVEL, -door * 0.15);
      const a = ringASegs.current[k];
      if (a) a.position.set(dx, dy, 0);
      const b = ringBSegs.current[k];
      if (b) b.position.set(dx, dy, 0);
      const c = ringCSegs.current[k];
      if (c) c.position.set(dx, dy, 0);
    }

    // small gears spin in proportion to the rings driving them
    gears.current.forEach((g, i) => {
      if (g) g.rotation.z = (i % 2 === 0 ? 1 : -1) * (rotB * 7.5 + rotC * 3) + t * 0.05;
    });

    // locking pins retract radially into the stone
    const pinOut = easeInOut(hero.pins) * 0.95;
    pins.current.forEach((p, i) => {
      if (!p) return;
      const ang = (i / 12) * Math.PI * 2 + Math.PI / 12;
      const r = 4.62 + pinOut;
      p.position.set(Math.cos(ang) * r, Math.sin(ang) * r, -0.12);
    });

    // insignia: lights up, turns like a key, then leads the way into the light
    const ins = insigniaRef.current;
    if (ins) {
      // one full revolution, like a key turned home, so the monogram ends upright
      const turn = easeInOut(hero.core) * Math.PI * 2;
      const lead = Math.max(0, (hero.door - 0.25) / 0.75);
      ins.rotation.z = turn;
      ins.position.z = 0.1 + hero.core * 0.12 - easeInOut(lead) * 14;
      const s = 1 - lead * 0.55;
      ins.scale.setScalar(s);
      insigniaMat.emissiveIntensity = (hero.insignia * 2.2 + hero.flash * 5 + lead * 4) * (0.9 + 0.1 * Math.sin(t * 3));
    }
  });

  return (
    <group>
      {/* Iris petals, each carrying its slice of the medallion and its gears */}
      {geos.petals.map((g, k) => {
        const { mid } = segmentAngles(k);
        return (
          <group key={k} ref={(el) => void (petalGroups.current[k] = el)}>
            <mesh geometry={g} material={materials.petals} position-z={-0.92} castShadow receiveShadow />
            <mesh geometry={geos.medallion[k]} material={materials.medallion} position-z={-0.12} castShadow receiveShadow />
            {/* gears in the gaps between medallion, ring C and ring B */}
            <mesh
              ref={(el) => void (gears.current[k * 2] = el)}
              geometry={geos.smallGear}
              material={materials.bronze}
              position={[Math.cos(mid) * 1.64, Math.sin(mid) * 1.64, -0.58]}
              castShadow
            />
            <mesh
              ref={(el) => void (gears.current[k * 2 + 1] = el)}
              geometry={geos.tinyGear}
              material={materials.iron}
              position={[Math.cos(mid + SEG / 2) * 2.8, Math.sin(mid + SEG / 2) * 2.8, -0.6]}
              castShadow
            />
            {/* rivets along the petal */}
            <mesh geometry={geos.rivets[k]} material={materials.iron} />
          </group>
        );
      })}

      {/* Ring C: inner, fast, gold with a fine rune band */}
      <group ref={ringCGroup} position-z={RING_C.z}>
        {geos.ringC.map((g, k) => (
          <mesh key={k} ref={(el) => void (ringCSegs.current[k] = el)} geometry={g} material={materials.ringC} castShadow receiveShadow />
        ))}
      </group>

      {/* Ring B: toothed iron, counter-rotating */}
      <group ref={ringBGroup} position-z={RING_B.z}>
        {geos.ringB.map((g, k) => (
          <mesh key={k} ref={(el) => void (ringBSegs.current[k] = el)} geometry={g} material={materials.ringB} castShadow receiveShadow />
        ))}
      </group>

      {/* Ring A: outer bronze ring of runes set with emeralds */}
      <group ref={ringAGroup} position-z={RING_A.z}>
        {geos.ringA.map((g, k) => {
          const { mid } = segmentAngles(k);
          const r = (RING_A.r0 + RING_A.r1) / 2;
          return (
            <group key={k} ref={(el) => void (ringASegs.current[k] = el)}>
              <mesh geometry={g} material={materials.ringA} castShadow receiveShadow />
              <group position={[Math.cos(mid) * r, Math.sin(mid) * r, RING_A.depth / 2 + 0.02]}>
                <mesh geometry={geos.bezel} material={materials.gold} />
                <mesh geometry={geos.gem} material={materials.gem} position-z={0.02} />
              </group>
            </group>
          );
        })}
      </group>

      {/* Twelve locking pins bridging the door and the frame */}
      {Array.from({ length: 12 }, (_, i) => {
        const ang = (i / 12) * Math.PI * 2 + Math.PI / 12;
        return (
          <group key={i} ref={(el) => void (pins.current[i] = el)} rotation-z={ang}>
            <mesh geometry={geos.pin} material={materials.iron} castShadow />
            <mesh geometry={geos.pinBronze} material={materials.bronze} castShadow />
          </group>
        );
      })}

      {/* The E Labs insignia, mounted on the medallion */}
      <group ref={insigniaRef} position-z={0.1}>
        <mesh geometry={geos.insignia} material={insigniaMat} castShadow />
        <mesh geometry={geos.insigniaBack} material={insigniaMat} />
      </group>
    </group>
  );
}
