"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  annularSectorShape,
  archRibGeometry,
  clusteredPierGeometry,
  bevelRingGeometry,
  circleHoleWallGeometry,
  taperedTubeGeometry,
} from "@/lib/three/geometry";
import { createBeyondGlowMaterial, createShaftMaterial } from "@/shaders/atmosphere";
import { hero } from "@/components/hero/heroState";
import { useChamberAssets } from "./ChamberAssets";
import { GateMechanism } from "./GateMechanism";
import { CHAMBER } from "./layout";
import { StaticInstances } from "./StaticInstances";

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Clockwise-from-12-o'clock polar → xy */
const polar = (r: number, phi: number) => new THREE.Vector2(Math.sin(phi) * r, Math.cos(phi) * r);

// ───────────────────────── serpents ─────────────────────────

class SerpentCurve extends THREE.Curve<THREE.Vector3> {
  constructor(
    private side: 1 | -1,
    private phiStart: number,
    private phiEnd: number,
  ) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const phi = this.phiStart + (this.phiEnd - this.phiStart) * t;
    const wave = Math.sin(phi * 13);
    const r = 5.6 + 0.2 * wave;
    const p = polar(r, phi * this.side);
    return target.set(p.x, p.y, 0.78 + 0.16 * Math.cos(phi * 13));
  }
}

function buildSerpentHead() {
  // A tapered, faceted head: skull, snout and brow ridges merged by hand.
  const skull = new THREE.SphereGeometry(0.3, 24, 16);
  skull.scale(1, 0.7, 1.55);
  const snout = new THREE.ConeGeometry(0.2, 0.42, 16, 1);
  snout.rotateX(Math.PI / 2);
  snout.scale(1, 0.62, 1);
  snout.translate(0, -0.03, 0.55);
  const parts: THREE.BufferGeometry[] = [skull, snout];
  for (const s of [-1, 1]) {
    const brow = new THREE.BoxGeometry(0.1, 0.06, 0.34);
    brow.rotateY(s * 0.25);
    brow.translate(s * 0.15, 0.17, 0.12);
    parts.push(brow);
  }
  return parts;
}

function Serpent({ side }: { side: 1 | -1 }) {
  const { materials, tier } = useChamberAssets();
  const group = useRef<THREE.Group>(null);

  const { body, headParts, headPos, headQuat, eyes } = useMemo(() => {
    // head beside the keystone (phi ≈ 9°), body coiling ~100° down the frame
    const curve = new SerpentCurve(side, 0.16, Math.PI * 0.6);
    const segs = tier === "low" ? 140 : 320;
    const body = taperedTubeGeometry(curve, segs, tier === "low" ? 8 : 14, (t) => {
      const neck = t < 0.05 ? 0.82 + (t / 0.05) * 0.18 : 1;
      return 0.24 * neck * (1 - Math.pow(t, 1.5) * 0.9);
    });
    const p0 = curve.getPointAt(0);
    const forward = curve.getTangentAt(0).negate(); // head faces up toward the keystone
    // build a basis whose up vector points at the viewer so the eyes and brow read from the front
    const up = new THREE.Vector3(0, 0, 1).addScaledVector(forward, -forward.z).normalize();
    const right = new THREE.Vector3().crossVectors(up, forward).normalize();
    const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, forward));
    const tangent = forward;
    return {
      body,
      headParts: buildSerpentHead(),
      headPos: p0.clone().add(tangent.clone().multiplyScalar(0.25)),
      headQuat: quat,
      eyes: [-1, 1].map((s) => new THREE.Vector3(s * 0.17, 0.1, 0.28)),
    };
  }, [side, tier]);

  const eyeGeo = useMemo(() => new THREE.SphereGeometry(0.055, 12, 8), []);

  useFrame(() => {
    if (!group.current) return;
    // serpents glide apart around the frame, tail first, until their tails meet at the base
    group.current.rotation.z = -side * easeInOut(hero.serpents) * THREE.MathUtils.degToRad(70);
  });

  return (
    <group ref={group}>
      <mesh geometry={body} material={materials.serpent} castShadow receiveShadow />
      <group position={headPos} quaternion={headQuat}>
        {headParts.map((g, i) => (
          <mesh key={i} geometry={g} material={materials.serpent} castShadow />
        ))}
        {eyes.map((p, i) => (
          <mesh key={i} geometry={eyeGeo} material={materials.gem} position={p} />
        ))}
      </group>
    </group>
  );
}

// ───────────────────────── falling dust ─────────────────────────

function FallingDust() {
  const { tier } = useChamberAssets();
  const count = tier === "high" ? 900 : tier === "medium" ? 500 : 240;
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const phi = (Math.random() - 0.5) * Math.PI * 0.9;
      const r = 4.9 + Math.random() * 1.6;
      const p = polar(r, phi);
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = Math.random() * 0.8;
      seed[i] = Math.random();
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uT, uPixelRatio;
        varying float vA;
        void main() {
          float delay = aSeed * 0.55;
          float t = max(uT * 2.6 - delay, 0.0);
          vec3 p = position;
          p.y -= 4.9 * t * t * (0.6 + aSeed * 0.5);
          p.x += sin(aSeed * 50.0) * t * 0.4;
          p.z += t * 0.6 * aSeed;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (2.0 + aSeed * 7.0) * uPixelRatio * 8.0 / -mv.z;
          vA = step(0.001, t) * smoothstep(2.2, 0.8, t) * (0.35 + aSeed * 0.5);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.1, d) * vA;
          gl_FragColor = vec4(vec3(0.62, 0.58, 0.5) * a, a);
        }`,
    });
    return { geo, mat };
  }, [count]);

  useFrame(() => {
    mat.uniforms.uT.value = hero.dust;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

// ───────────────────────── the gate assembly ─────────────────────────

export function ChamberGate() {
  const { materials, tier } = useChamberAssets();
  const { gateY, gateZ, wallDepth, holeRadius, frameOuter } = CHAMBER;

  const geos = useMemo(() => {
    const wall = circleHoleWallGeometry({ width: 30, height: CHAMBER.ceiling, depth: wallDepth, holeRadius, holeY: gateY });
    wall.translate(0, -gateY, -wallDepth / 2);

    const stoneCount = 40;
    const step = (Math.PI * 2) / stoneCount;
    const voussoir = new THREE.ExtrudeGeometry(annularSectorShape(holeRadius, frameOuter - 0.15, -step / 2, step / 2, 0.035), {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
      curveSegments: 3,
    });
    const keystone = new THREE.ExtrudeGeometry(annularSectorShape(holeRadius - 0.05, frameOuter + 0.9, -step * 1.3, step * 1.3, 0), {
      depth: 0.86,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 4,
    });
    const innerLip = bevelRingGeometry(holeRadius - 0.1, holeRadius + 0.06, 0.34, 0.04, 160);
    const outerRim = bevelRingGeometry(frameOuter - 0.15, frameOuter + 0.12, 0.5, 0.06, 160);
    const archMould = archRibGeometry({ halfSpan: 7.4, radius: 10.4, thickness: 0.62, depth: 0.55, legHeight: gateY, segments: 36 });
    const archMouldInner = archRibGeometry({ halfSpan: 6.95, radius: 9.8, thickness: 0.22, depth: 0.35, legHeight: gateY, segments: 36 });
    const gem = new THREE.SphereGeometry(0.2, 32, 20);
    gem.scale(1, 1, 0.48);
    const bezel = new THREE.TorusGeometry(0.22, 0.05, 10, 36);
    const bigGem = new THREE.SphereGeometry(0.34, 32, 20);
    bigGem.scale(0.8, 1.15, 0.5);
    const steps = Array.from({ length: CHAMBER.stepCount }, (_, i) => {
      const run = CHAMBER.stepRun * (CHAMBER.stepCount - i);
      const g = new THREE.BoxGeometry(12 - i * 0.6, CHAMBER.stepRise, run + 0.4);
      return { g, y: CHAMBER.stepRise * (i + 0.5), z: run / 2 - 0.2 };
    });
    const tunnelFloor = new THREE.PlaneGeometry(20, 30);
    tunnelFloor.rotateX(-Math.PI / 2);
    return { wall, voussoir, keystone, innerLip, outerRim, archMould, archMouldInner, gem, bezel, bigGem, steps, tunnelFloor, stoneCount, step };
  }, [gateY, holeRadius, frameOuter, wallDepth]);

  const voussoirMatrices = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let i = 0; i < geos.stoneCount; i++) {
      const ang = Math.PI / 2 + i * geos.step;
      // leave room for the keystone at the top
      if (Math.abs(Math.atan2(Math.sin(ang - Math.PI / 2), Math.cos(ang - Math.PI / 2))) < geos.step * 1.4) continue;
      const long = i % 2 === 0;
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang);
      sc.set(long ? 1 : 0.94, long ? 1 : 0.94, 1 + (i % 3) * 0.04);
      p.set(0, 0, (i % 3) * 0.015);
      out.push(new THREE.Matrix4().compose(p, q, sc));
    }
    return out;
  }, [geos]);

  const beyondMat = useMemo(() => createBeyondGlowMaterial(), []);
  const beyondLight = useRef<THREE.PointLight>(null);
  const tunnelLight = useRef<THREE.PointLight>(null);
  const gemMat = materials.gem;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    beyondMat.uniforms.uTime.value = t;
    beyondMat.uniforms.uIntensity.value = Math.min(0.62, hero.beyond * 0.5 + hero.door * 0.12);
    if (beyondLight.current) beyondLight.current.intensity = hero.beyond * 900;
    if (tunnelLight.current) tunnelLight.current.intensity = hero.door * 260;
    gemMat.emissiveIntensity = 0.25 + hero.gateGlow * 1.2 + hero.gateRunes * 1.4 + hero.flash * 3 + 0.12 * Math.sin(t * 1.7);
  });

  const frameGems = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];

  return (
    <group position={[0, gateY, gateZ]}>
      {/* Wall with the circular opening */}
      <mesh geometry={geos.wall} material={materials.stone} receiveShadow castShadow />

      {/* Pointed arch moulding framing the gate */}
      <mesh geometry={geos.archMould} material={materials.stoneFrame} position-z={0.28} castShadow receiveShadow />
      <mesh geometry={geos.archMouldInner} material={materials.stoneFrame} position-z={0.12} receiveShadow />

      {/* Voussoir ring and keystone */}
      <StaticInstances geometry={geos.voussoir} material={materials.stoneFrame} matrices={voussoirMatrices} castShadow receiveShadow />
      <mesh geometry={geos.keystone} material={materials.stoneFrame} rotation-z={Math.PI / 2} castShadow receiveShadow />
      <group position={[0, frameOuter + 0.25, 0.95]}>
        <mesh geometry={geos.bigGem} material={gemMat} />
        <mesh geometry={geos.bezel} material={materials.gold} scale={[1.3, 1.75, 1]} />
      </group>

      {/* Bronze rims */}
      <mesh geometry={geos.innerLip} material={materials.bronze} position-z={0.05} castShadow receiveShadow />
      <mesh geometry={geos.outerRim} material={materials.bronze} position-z={0.46} castShadow receiveShadow />

      {/* Emeralds set into the frame at the diagonals */}
      {frameGems.map((phi) => {
        const p = polar(5.55, phi);
        return (
          <group key={phi} position={[p.x, p.y, 0.72]}>
            <mesh geometry={geos.gem} material={gemMat} />
            <mesh geometry={geos.bezel} material={materials.gold} />
          </group>
        );
      })}

      <Serpent side={1} />
      <Serpent side={-1} />

      <GateMechanism />
      <FallingDust />

      {/* Steps rising to the threshold */}
      {geos.steps.map(({ g, y, z }, i) => (
        <mesh key={i} geometry={g} material={materials.stoneFrame} position={[0, y - gateY, z]} castShadow receiveShadow />
      ))}

      {/* Beyond: the threshold floor and the warm light behind the door */}
      <mesh geometry={geos.tunnelFloor} material={materials.stoneDark} position={[0, CHAMBER.stepRise * CHAMBER.stepCount - gateY - 0.01, -wallDepth - 15]} receiveShadow />
      <BeyondChamber />
      <mesh material={beyondMat} position={[0, 1.5, -26]} scale={[30, 26, 1]}>
        <planeGeometry />
      </mesh>
      <pointLight ref={beyondLight} position={[0, 2, -14]} color="#ffc27a" intensity={0} distance={60} decay={2} />
      <pointLight ref={tunnelLight} position={[0, -1.5, -2.6]} color="#ffb867" intensity={0} distance={18} decay={2} />

      {tier !== "low" && <GateDetailLights />}
    </group>
  );
}


/**
 * What waits behind the door: a warm colonnade receding towards a far arch,
 * with god-rays spilling back through the opening. Hidden by the closed iris.
 */
function BeyondChamber() {
  const { materials } = useChamberAssets();
  const { wallDepth } = CHAMBER;
  const floorY = CHAMBER.stepRise * CHAMBER.stepCount - CHAMBER.gateY;
  const geos = useMemo(() => {
    const pier = clusteredPierGeometry(11, 0.42, "low");
    const arch = archRibGeometry({ halfSpan: 4.2, radius: 6.4, thickness: 0.5, depth: 0.6, legHeight: 11, segments: 28 });
    const ray = new THREE.CylinderGeometry(0.35, 2.4, 22, 20, 1, true);
    return { pier, arch, ray };
  }, []);
  const pierMatrices = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const z of [-5.5, -10, -14.5, -19]) for (const x of [-3.6, 3.6]) out.push(new THREE.Matrix4().makeTranslation(x, floorY, -wallDepth + z));
    return out;
  }, [floorY, wallDepth]);
  const rays = useMemo(
    () =>
      [
        [-1.6, 0.9, 0.18],
        [1.4, 1.4, -0.12],
        [0.2, -0.6, 0.05],
        [-0.6, 2.2, -0.2],
        [2.2, -0.2, 0.22],
      ].map(([x, y, tilt], i) => {
        const mat = createShaftMaterial("#ffc98a", 0);
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.08 + y * 0.02, 0, tilt));
        return { mat, q, pos: new THREE.Vector3(x, y, 6), i };
      }),
    [],
  );
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const b = THREE.MathUtils.smoothstep(hero.door, 0.15, 0.9);
    for (const r of rays) {
      r.mat.uniforms.uTime.value = t;
      r.mat.uniforms.uOpacity.value = b * (0.22 + 0.06 * Math.sin(t * 0.7 + r.i * 1.7)) * (1 - hero.whiteout);
    }
  });
  return (
    <group>
      <StaticInstances geometry={geos.pier} material={materials.stoneDark} matrices={pierMatrices} receiveShadow />
      {[-8, -16].map((z) => (
        <mesh key={z} geometry={geos.arch} material={materials.stoneDark} position={[0, floorY + 11, -wallDepth + z]} receiveShadow />
      ))}
      {rays.map((r) => (
        <mesh key={r.i} geometry={geos.ray} material={r.mat} position={r.pos} quaternion={r.q} renderOrder={4} />
      ))}
    </group>
  );
}

/** Emerald key light raking across the mechanism. */
function GateDetailLights() {
  const emerald = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (emerald.current) emerald.current.intensity = (6 + hero.gateGlow * 30 + hero.gateRunes * 50 + hero.flash * 140) * (0.92 + 0.08 * Math.sin(t * 2.1));
  });
  return <pointLight ref={emerald} position={[0, -2.6, 2.4]} color="#34e39a" intensity={8} distance={14} decay={2} />;
}
