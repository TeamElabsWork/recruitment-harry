"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MeshReflectorMaterial } from "@react-three/drei";
import { archRibGeometry, clusteredPierGeometry, pointedArchApex, pointedArchPoints } from "@/lib/three/geometry";
import { createRuneDecalMaterial } from "@/shaders/atmosphere";
import { hero } from "@/components/hero/heroState";
import { useChamberAssets } from "./ChamberAssets";
import { CHAMBER } from "./layout";
import { StaticInstances } from "./StaticInstances";

const CEILING = 19.6;
const BAY = 4.5;

interface Opening {
  halfSpan: number;
  radius: number;
  spring: number;
  sill: number;
  x?: number;
}

/** A wall panel pierced by any number of pointed-arch openings. */
function bayWallGeometry(width: number, height: number, depth: number, openings: Opening[]) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -0.5);
  shape.lineTo(width / 2, -0.5);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  for (const o of openings) {
    const cx = o.x ?? 0;
    const hole = new THREE.Path();
    const pts = pointedArchPoints(o.halfSpan, o.radius, 18, o.spring);
    hole.moveTo(cx - o.halfSpan, o.sill);
    for (const p of pts) hole.lineTo(cx + p.x, p.y);
    hole.lineTo(cx + o.halfSpan, o.sill);
    hole.closePath();
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 3 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

const mat4 = (x: number, y: number, z: number, ry = 0, s = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
    new THREE.Vector3(s, s, s),
  );

function WetFloor() {
  const { textures, tier } = useChamberAssets();
  const { map, normalMap, ormMap } = textures.floor;
  useMemo(() => {
    for (const t of [map, normalMap, ormMap]) t.repeat.set(6, 11);
  }, [map, normalMap, ormMap]);

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(30, 50, 1, 1);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  if (tier === "high") {
    return (
      <mesh geometry={geo} position={[0, 0, 8]} receiveShadow>
        <MeshReflectorMaterial
          resolution={1024}
          blur={[400, 120]}
          mixBlur={1.4}
          mixStrength={9}
          mixContrast={1.15}
          mirror={0.92}
          depthScale={0.5}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          map={map}
          normalMap={normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughnessMap={ormMap}
          aoMap={ormMap}
          aoMapIntensity={0.8}
          roughness={1}
          metalness={0}
          color="#a3a59d"
        />
      </mesh>
    );
  }
  return (
    <mesh geometry={geo} position={[0, 0, 8]} receiveShadow>
      <meshStandardMaterial
        map={map}
        normalMap={normalMap}
        roughnessMap={ormMap}
        aoMap={ormMap}
        roughness={1}
        metalness={0}
        color="#9a9c95"
        envMapIntensity={1.6}
      />
    </mesh>
  );
}

export function GothicArchitecture() {
  const { materials, textures, tier } = useChamberAssets();
  const N = CHAMBER.naveHalfWidth;
  const pierZ = CHAMBER.pierZ;
  const springY = CHAMBER.pierHeight;

  const geos = useMemo(() => {
    const pier = clusteredPierGeometry(springY, CHAMBER.pierRadius, tier === "low" ? "low" : "high");
    const arcadeRib = archRibGeometry({ halfSpan: 1.48, radius: 2.3, thickness: 0.42, depth: 1.15, segments: 20 });
    const transverse = archRibGeometry({ halfSpan: N - 0.95, radius: 9.6, thickness: 0.72, depth: 0.95, segments: 40 });
    const transverseInner = archRibGeometry({ halfSpan: N - 1.15, radius: 9.35, thickness: 0.28, depth: 0.55, segments: 40 });
    const bayWall = bayWallGeometry(BAY, CEILING, 0.9, [
      { halfSpan: 1.48, radius: 2.3, spring: springY, sill: 0 },
      { halfSpan: 0.62, radius: 0.95, spring: 15.4, sill: 13.1 },
    ]);
    const aisleWall = bayWallGeometry(BAY, 11.6, 0.8, [{ halfSpan: 0.85, radius: 1.3, spring: 6.4, sill: 2.2 }]);
    const stringCourse = new THREE.BoxGeometry(0.34, 0.32, 30);
    const ceiling = new THREE.PlaneGeometry(2 * N + 2, 32);
    ceiling.rotateX(Math.PI / 2);
    const aisleRoof = new THREE.PlaneGeometry(CHAMBER.aisleWall - N, 32);
    aisleRoof.rotateX(Math.PI / 2);
    const path = new THREE.BoxGeometry(3.4, 0.05, 23.5);
    const pathEdge = new THREE.BoxGeometry(0.16, 0.08, 23.5);
    const runeStrip = new THREE.PlaneGeometry(23.2, 0.34);
    runeStrip.rotateX(-Math.PI / 2);
    runeStrip.rotateY(Math.PI / 2);
    const wallRunes = new THREE.PlaneGeometry(26, 0.42);
    const galleryRib = archRibGeometry({ halfSpan: 0.7, radius: 1.05, thickness: 0.18, depth: 0.3, legHeight: 1.6, segments: 14 });
    const galleryShaft = new THREE.CylinderGeometry(0.09, 0.09, 2.4, 10);
    const plinth = new THREE.BoxGeometry(0.5, 0.6, 30);
    return { pier, arcadeRib, transverse, transverseInner, bayWall, aisleWall, stringCourse, ceiling, aisleRoof, path, pathEdge, runeStrip, wallRunes, galleryRib, galleryShaft, plinth };
  }, [N, springY, tier]);

  // ── instance layouts ──
  const pierMatrices = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const z of pierZ) for (const s of [-1, 1]) out.push(mat4(s * N, 0, z));
    // engaged piers against the gate wall
    for (const s of [-1, 1]) out.push(mat4(s * N, 0, CHAMBER.gateZ + 0.35));
    return out;
  }, [N, pierZ]);

  const bayZs = useMemo(() => {
    const zs: number[] = [];
    const all = [...pierZ, CHAMBER.gateZ + 0.35];
    for (let i = 0; i < all.length - 1; i++) zs.push((all[i] + all[i + 1]) / 2);
    // one extra bay behind the camera so the walls don't end in view
    zs.unshift(pierZ[0] + BAY);
    return zs;
  }, [pierZ]);

  const arcadeMatrices = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const z of bayZs) for (const s of [-1, 1]) out.push(mat4(s * N, springY, z, Math.PI / 2));
    return out;
  }, [bayZs, N, springY]);

  const wallMatrices = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const z of bayZs) for (const s of [-1, 1]) out.push(mat4(s * (N + 0.05), 0, z, Math.PI / 2));
    return out;
  }, [bayZs, N]);

  const aisleMatrices = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const z of bayZs) for (const s of [-1, 1]) out.push(mat4(s * CHAMBER.aisleWall, 0, z, Math.PI / 2));
    return out;
  }, [bayZs]);

  const transverseMatrices = useMemo(() => pierZ.map((z) => mat4(0, springY, z)), [pierZ, springY]);

  const galleryMatrices = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    const count = 11;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 1.62;
      if (Math.abs(x) < 1.5) continue; // leave the centre for the arch apex
      out.push(mat4(x, 17.0, CHAMBER.gateZ + 0.2));
    }
    return out;
  }, []);

  // ── rune decals ──
  const pathRuneMat = useMemo(() => createRuneDecalMaterial(textures.runes, "#57ffb6", 7), [textures.runes]);
  const wallRuneMat = useMemo(() => createRuneDecalMaterial(textures.runesFine, "#ffcc7a", 5), [textures.runesFine]);
  const gateRuneMat = useMemo(() => createRuneDecalMaterial(textures.runes, "#57ffb6", 3), [textures.runes]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    pathRuneMat.uniforms.uTime.value = t;
    pathRuneMat.uniforms.uReveal.value = hero.pathRunes * 1.05 + (hero.intro > 0.99 ? 0.04 : 0);
    wallRuneMat.uniforms.uTime.value = t;
    wallRuneMat.uniforms.uReveal.value = Math.max(0, hero.pathRunes * 1.2 - 0.1);
    wallRuneMat.uniforms.uIntensity.value = 0.55;
    gateRuneMat.uniforms.uTime.value = t;
    gateRuneMat.uniforms.uReveal.value = hero.gateRunes * 1.05;
  });

  const apex = pointedArchApex(N - 0.95, 9.6);
  const pathCenterZ = (16 + (CHAMBER.gateZ + CHAMBER.stepRun * CHAMBER.stepCount + 0.2)) / 2;

  return (
    <group>
      <WetFloor />

      <StaticInstances geometry={geos.pier} material={materials.stone} matrices={pierMatrices} castShadow receiveShadow />
      <StaticInstances geometry={geos.arcadeRib} material={materials.stoneFrame} matrices={arcadeMatrices} castShadow receiveShadow />
      <StaticInstances geometry={geos.bayWall} material={materials.stone} matrices={wallMatrices} castShadow receiveShadow />
      <StaticInstances geometry={geos.aisleWall} material={materials.stoneDark} matrices={aisleMatrices} receiveShadow />
      <StaticInstances geometry={geos.transverse} material={materials.stoneFrame} matrices={transverseMatrices} castShadow receiveShadow />
      <StaticInstances geometry={geos.transverseInner} material={materials.stoneFrame} matrices={transverseMatrices} receiveShadow />
      <StaticInstances geometry={geos.galleryRib} material={materials.stoneFrame} matrices={galleryMatrices} receiveShadow />

      {/* string courses above the capitals and at the clerestory sill */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={geos.stringCourse} material={materials.stoneFrame} position={[s * (N - 0.42), springY + 0.18, 3]} receiveShadow castShadow />
          <mesh geometry={geos.stringCourse} material={materials.stoneFrame} position={[s * (N - 0.42), 12.95, 3]} receiveShadow />
          <mesh geometry={geos.plinth} material={materials.stoneDark} position={[s * (CHAMBER.aisleWall - 0.55), 0.3, 3]} receiveShadow />
          {/* runes carved along the wall above the arcade, igniting towards the gate */}
          <mesh
            geometry={geos.wallRunes}
            material={wallRuneMat}
            position={[s * (N - 0.62), springY + 0.85, 3]}
            rotation-y={s * -Math.PI / 2}
            scale-x={s}
          />
          {/* dark aisle vault */}
          <mesh geometry={geos.aisleRoof} material={materials.stoneDark} position={[s * (N + (CHAMBER.aisleWall - N) / 2), 11.6, 3]} />
        </group>
      ))}

      {/* nave vault */}
      <mesh geometry={geos.ceiling} material={materials.stoneDark} position={[0, Math.max(CEILING, springY + apex + 0.6), 3]} />

      {/* processional path with rune strips leading to the gate */}
      <mesh geometry={geos.path} material={materials.stoneFrame} position={[0, 0.02, pathCenterZ]} receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={geos.pathEdge} material={materials.bronze} position={[s * 1.78, 0.04, pathCenterZ]} receiveShadow />
          <mesh geometry={geos.runeStrip} material={pathRuneMat} position={[s * 1.38, 0.052, pathCenterZ]} />
        </group>
      ))}

      {/* rune band carved above the gate */}
      <mesh material={gateRuneMat} position={[0, 15.9, CHAMBER.gateZ + 0.02]}>
        <planeGeometry args={[18, 0.55]} />
      </mesh>
    </group>
  );
}
