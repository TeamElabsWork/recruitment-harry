"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import type { QualityTier } from "@/stores/experience";
import { useLoading } from "@/stores/loading";
import { beatsAt, DUEL_TASK, duelState, smooth, SPELL, type Beats } from "./duelState";
import { buildWand, stoneTexture, woodTextures } from "./wand";
import * as G from "./glsl";

/**
 * The duel arena: a rune-engraved ring of standing stones under a dark sky,
 * two procedurally carved wands, and the spell beams that meet, lock and burst
 * between them. Everything is driven by one value, the scroll progress, plus a
 * clock for the living motion (hover, flicker, surge).
 */

const COL_A = new THREE.Color(SPELL.green);
const COL_B = new THREE.Color(SPELL.red);
const GOLD = new THREE.Color("#d9a85a");
const WARM = new THREE.Color(1, 0.85, 0.7);
const Y = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);
const WAND_LEN = 2.35;
const GRIP = 0.24; // pivot, as a fraction of length from the pommel

// ───────────────────────── per-frame shared state ─────────────────────────

interface WandPose {
  pivot: THREE.Vector3;
  dir: THREE.Vector3;
  quat: THREE.Quaternion;
  tip: THREE.Vector3;
}

const makePose = (): WandPose => ({ pivot: new THREE.Vector3(), dir: new THREE.Vector3(), quat: new THREE.Quaternion(), tip: new THREE.Vector3() });

/** Written by the Director (first in the frame), read by everything else. */
const F = {
  t: 0,
  p: 0,
  b: beatsAt(0) as Beats,
  A: makePose(),
  B: makePose(),
  C: new THREE.Vector3(0, 1.45, 0),
  /** Half the distance between the wands: closer on portrait screens (see Director). */
  spread: 4.4,
  headA: new THREE.Vector3(),
  headB: new THREE.Vector3(),
  surge: 0,
  flash: 0,
  shake: 0,
};

const damp = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt));

// camera keyframes: progress, azimuth (from +Z), radius, height, look-at height, fov
const KEYS: [number, number, number, number, number, number][] = [
  [0.0, -2.55, 9.4, 7.4, 0.4, 42],
  [0.14, -1.8, 9.3, 3.5, 1.2, 38],
  [0.3, -1.2, 7.4, 2.1, 1.5, 38],
  [0.44, -0.62, 9.2, 2.0, 1.5, 38],
  [0.58, -0.1, 9.5, 1.85, 1.45, 38],
  [0.71, 0.24, 8.8, 1.7, 1.45, 38],
  [0.8, 0.55, 9.5, 3.6, 1.2, 40],
  [1.0, 1.05, 9.3, 8.6, 0.2, 44],
];

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function cameraAt(p: number, out: number[]) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const k0 = KEYS[Math.max(0, i - 1)];
  const k1 = KEYS[i];
  const k2 = KEYS[i + 1];
  const k3 = KEYS[Math.min(KEYS.length - 1, i + 2)];
  const t = Math.min(1, Math.max(0, (p - k1[0]) / (k2[0] - k1[0])));
  for (let c = 1; c < 6; c++) out[c - 1] = catmull(k0[c], k1[c], k2[c], k3[c], t);
  return out;
}

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const upPose = new THREE.Vector3();
const aimPose = new THREE.Vector3();
const restPose = new THREE.Vector3();

function poseWand(w: WandPose, s: -1 | 1, b: Beats, p: number, t: number) {
  const ph = s < 0 ? 0 : 2.1;
  const bob = Math.sin(t * 1.15 + ph) * 0.06 + Math.sin(t * 0.53 + ph) * 0.03;
  const recoil = Math.sin(Math.PI * smooth(0.335, 0.41, p));
  const thrown = b.burstOn ? Math.sin(Math.PI * Math.min(1, b.burst * 1.6)) * (1 - b.settle * 0.6) : 0;

  w.pivot.set(s * (F.spread + 0.6 * thrown), 0.55 + 0.95 * b.arrive + bob + 0.5 * thrown, s * -0.05);

  // upright and twirling before the charge, aimed across the circle after it
  const aimBlend = smooth(0.1, 0.26, p);
  upPose.set(s * -0.18 + 0.16 * Math.cos(t * 1.2 + ph), 1, 0.16 * Math.sin(t * 1.2 + ph)).normalize();
  aimPose.set(-s * F.spread, 1.45 - w.pivot.y - 0.08, s * 0.05).normalize();
  restPose.set(-s * 0.32 + 0.1 * Math.cos(t * 0.9 + ph), 1, 0.1 * Math.sin(t * 0.9 + ph)).normalize();
  w.dir.copy(upPose).lerp(aimPose, aimBlend);
  if (thrown > 0) w.dir.lerp(tmpV.set(-s * 0.35, 1, 0).normalize(), thrown * 0.75);
  if (b.burstOn) w.dir.lerp(restPose, b.settle);
  // effort: trembling under the charge and the lock
  const effort = b.charge * 0.25 + b.lock * 0.7 + b.overload * 1.2;
  w.dir.x += Math.sin(t * 31 + ph) * 0.008 * effort;
  w.dir.y += Math.sin(t * 23 + ph * 2) * 0.012 * effort + Math.sin(t * 2.1 + ph) * 0.015;
  w.dir.z += Math.cos(t * 27 + ph) * 0.01 * effort;
  w.dir.normalize();
  w.pivot.addScaledVector(w.dir, -0.32 * recoil);

  // spin about its own axis: a flourish on arrival, then a slow roll
  const roll = (1 - b.arrive) * Math.PI * 5 + t * 0.35 * s + recoil * 1.5 + b.settle * Math.PI * 2 * s;
  w.quat.setFromUnitVectors(Y, w.dir).multiply(tmpQ.setFromAxisAngle(Y, roll));
  w.tip.copy(w.pivot).addScaledVector(w.dir, WAND_LEN * (1 - GRIP));
}

const camVals = [0, 0, 0, 0, 0];

function Director() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const look = useRef(new THREE.Vector3(0, 1.4, 0));
  // Portrait framing, eased so it never jitters with the wands' bobbing.
  const frame = useRef({ fov: 0, yaw: 0 });

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    const still = duelState.still;
    F.t = still ? 3.2 : state.clock.elapsedTime;
    F.p = still ? duelState.target : damp(F.p, duelState.target, 7, d);
    const t = F.t;
    const p = F.p;
    const b = beatsAt(p);
    F.b = b;
    // A tall phone frame can't hold wands 9 units apart from any angle without
    // one of them leaving the frame or the lens going fish-eye: there they stand
    // closer, and the lens is fitted to both below.
    F.spread = size.width < size.height ? 2.7 : 4.4;
    poseWand(F.A, -1, b, p, t);
    poseWand(F.B, 1, b, p, t);

    const surge = b.lock * (1 - b.overload * 0.85) * (0.55 * Math.sin(p * 46) + 0.3 * Math.sin(t * 1.7) * Math.cos(t * 0.61)) + b.overload * 0.06 * Math.sin(t * 13);
    F.surge = surge;
    if (b.burstOn) F.C.set(0, 1.42, 0);
    else F.C.lerpVectors(F.A.tip, F.B.tip, 0.5 + surge * 0.22);
    F.headA.lerpVectors(F.A.tip, F.C, b.fire);
    F.headB.lerpVectors(F.B.tip, F.C, b.fire);
    F.flash = b.burstOn ? Math.exp(-b.burst * 9) * (1 - b.settle) : 0;
    F.shake = b.overload * 0.03 + F.flash * 0.12;

    // camera
    const aspect = size.width / Math.max(1, size.height);
    const portrait = aspect < 1;
    cameraAt(p, camVals);
    const [az, R0, h, lookY, fov] = camVals;
    // Stay inside the ring of stones. On tall screens, look further along the
    // duel line so both wands fit, and fit the lens to them (below).
    const R = Math.min(portrait ? 9.6 : 10.2, R0 * (aspect < 1.4 ? 1.08 : 1));
    const azp = az + (portrait ? 0.62 : 0) + Math.sin(t * 0.21) * 0.015 * (still ? 0 : 1);
    const drift = still ? 0 : 1;
    camera.position.set(Math.sin(azp) * R, h + Math.sin(t * 0.33) * 0.06 * drift, Math.cos(azp) * R);
    look.current.set(0, lookY, 0);
    if (F.shake > 0 && !still) {
      look.current.x += Math.sin(t * 53) * F.shake;
      look.current.y += Math.cos(t * 47) * F.shake;
    }
    camera.lookAt(look.current);
    let targetFov = fov;
    let targetYaw = 0;
    if (portrait) {
      // Where both wands (pommel and tip) fall in the view: turn to centre the
      // pair, and widen the lens just enough to keep them inside a margin.
      camera.updateMatrixWorld();
      let lo = Infinity;
      let hi = -Infinity;
      let vMax = 0;
      for (const [w, end] of [[F.A, -GRIP], [F.A, 1 - GRIP], [F.B, -GRIP], [F.B, 1 - GRIP]] as const) {
        tmpV2.copy(w.pivot).addScaledVector(w.dir, WAND_LEN * end).applyMatrix4(camera.matrixWorldInverse);
        const z = Math.max(0.5, -tmpV2.z);
        lo = Math.min(lo, tmpV2.x / z);
        hi = Math.max(hi, tmpV2.x / z);
        vMax = Math.max(vMax, Math.abs(tmpV2.y / z));
      }
      targetYaw = -Math.atan((lo + hi) / 2);
      const half = (hi - lo) / 2 / 0.78;
      const need = (2 * Math.atan(Math.max(half / aspect, vMax / 0.8)) * 180) / Math.PI;
      targetFov = Math.min(78, Math.max(fov + 4, need));
    }
    const fr = frame.current;
    if (fr.fov === 0 || still) {
      fr.fov = targetFov;
      fr.yaw = targetYaw;
    } else {
      fr.fov = damp(fr.fov, targetFov, 4, d);
      fr.yaw = damp(fr.yaw, targetYaw, 4, d);
    }
    if (fr.yaw !== 0) camera.rotateY(fr.yaw);
    if (Math.abs(camera.fov - fr.fov) > 0.01) {
      camera.fov = fr.fov;
      camera.updateProjectionMatrix();
    }
  }, -2);
  return null;
}

// ───────────────────────── helpers ─────────────────────────

function additive<T extends THREE.ShaderMaterial>(m: T): T {
  m.transparent = true;
  m.depthWrite = false;
  m.blending = THREE.AdditiveBlending;
  m.toneMapped = false;
  return m;
}

function useDispose(...items: { dispose: () => void }[]) {
  useEffect(
    () => () => items.forEach((i) => i.dispose()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    items,
  );
}

function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Points geometry with random aSeed (vec4) and aDir (unit vec3) attributes. */
function seededPoints(count: number, seed: number, dirFn?: (r: () => number, out: number[]) => void) {
  const r = rand(seed);
  const seeds = new Float32Array(count * 4);
  const dirs = new Float32Array(count * 3);
  const o = [0, 0, 0];
  for (let i = 0; i < count; i++) {
    seeds.set([r(), r(), r(), r()], i * 4);
    if (dirFn) dirFn(r, o);
    else {
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      o[0] = Math.cos(a) * s;
      o[1] = u;
      o[2] = Math.sin(a) * s;
    }
    dirs.set(o, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  g.setAttribute("aDir", new THREE.BufferAttribute(dirs, 3));
  return g;
}

// ───────────────────────── arena ─────────────────────────

function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: G.SKY_VERT,
        fragmentShader: G.SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uEnergyA: { value: 0 }, uEnergyB: { value: 0 }, uFlash: { value: 0 }, uColA: { value: COL_A }, uColB: { value: COL_B } },
      }),
    [],
  );
  const geo = useMemo(() => new THREE.SphereGeometry(80, 48, 24), []);
  useDispose(mat, geo);
  useFrame(() => {
    const u = mat.uniforms;
    u.uTime.value = F.t;
    const e = F.b.heat * 0.6 + F.b.lock + F.b.overload;
    u.uEnergyA.value = e;
    u.uEnergyB.value = e;
    u.uFlash.value = F.flash;
  });
  return <mesh geometry={geo} material={mat} renderOrder={-10} frustumCulled={false} />;
}

function Floor() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: G.FLOOR_VERT,
        fragmentShader: G.FLOOR_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uArrive: { value: 0 },
          uCharge: { value: 0 },
          uLock: { value: 0 },
          uShock: { value: -10 },
          uShockAmp: { value: 0 },
          uScorch: { value: 0 },
          uFlash: { value: 0 },
          uBeamA: { value: 0 },
          uBeamB: { value: 0 },
          uSettle: { value: 0 },
          uC: { value: new THREE.Vector3() },
          uTipA: { value: new THREE.Vector3() },
          uTipB: { value: new THREE.Vector3() },
          uColA: { value: COL_A },
          uColB: { value: COL_B },
          uGold: { value: GOLD },
        },
      }),
    [],
  );
  const geo = useMemo(() => new THREE.CircleGeometry(40, 128).rotateX(-Math.PI / 2), []);
  useDispose(mat, geo);
  useFrame(() => {
    const u = mat.uniforms;
    const b = F.b;
    u.uTime.value = F.t;
    u.uArrive.value = b.arrive;
    u.uCharge.value = b.heat;
    u.uLock.value = b.lock + b.overload * 0.6;
    u.uShock.value = b.burstOn ? (1 - Math.pow(1 - b.burst, 2)) * 16 : -10;
    u.uShockAmp.value = b.burstOn ? Math.pow(1 - b.burst, 1.3) : 0;
    u.uScorch.value = b.burstOn ? smooth(0, 0.25, b.burst) * (1 - b.settle * 0.55) : 0;
    u.uFlash.value = F.flash;
    const beam = b.beams ? b.fire * (0.7 + b.lock * 0.3 + b.overload * 0.6) : 0;
    u.uBeamA.value = beam;
    u.uBeamB.value = beam;
    u.uSettle.value = b.settle;
    u.uC.value.copy(F.C);
    u.uTipA.value.copy(F.A.tip);
    u.uTipB.value.copy(F.B.tip);
  });
  return <mesh geometry={geo} material={mat} />;
}

const STONES = 14;
const STONE_R = 10.8;

function Stones() {
  const { geo, mat, stripGeo, stripMat, tex, mats } = useMemo(() => {
    const base = new THREE.BoxGeometry(1, 1, 1, 4, 12, 3);
    base.deleteAttribute("normal");
    base.deleteAttribute("uv");
    const geo = mergeVertices(base);
    base.dispose();
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i) + 0.5;
      const z = pos.getZ(i);
      const k = 1 - 0.24 * y;
      // chipped, hand-hewn faces and a slanted, broken crown
      const n = Math.sin(x * 9.1 + y * 13.7) * Math.cos(z * 11.3 - y * 7.9) + 0.5 * Math.sin(y * 31 + x * 17);
      const j = 1 + 0.05 * n;
      pos.setX(i, x * k * j);
      pos.setZ(i, z * k * j);
      if (y > 0.99) pos.setY(i, pos.getY(i) - 0.06 * (x + 0.5) - 0.03 * Math.sin(z * 9));
      uv[i * 2] = x + z;
      uv[i * 2 + 1] = y;
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    geo.translate(0, 0.5, 0);
    const tex = stoneTexture(11);
    tex.repeat.set(1, 3);
    const mat = new THREE.MeshStandardMaterial({ color: "#5a605a", map: tex, bumpMap: tex, bumpScale: 4, roughness: 0.9, metalness: 0, envMapIntensity: 0.2 });
    const stripGeo = new THREE.PlaneGeometry(1, 1);
    stripGeo.translate(0, 0.5, 0);
    const stripMat = additive(
      new THREE.ShaderMaterial({
        vertexShader: G.RUNESTRIP_VERT,
        fragmentShader: G.RUNESTRIP_FRAG,
        uniforms: { uTime: { value: 0 }, uArrive: { value: 0 }, uFlash: { value: 0 }, uCharge: { value: 0 }, uGold: { value: GOLD }, uColA: { value: COL_A }, uColB: { value: COL_B } },
      }),
    );
    // stone layout
    const r = rand(42);
    const mats: { stone: THREE.Matrix4; strip: THREE.Matrix4 }[] = [];
    for (let i = 0; i < STONES; i++) {
      const a = (i / STONES) * Math.PI * 2 + (r() - 0.5) * 0.08;
      const broken = i === 3 || i === 10;
      const h = broken ? 1.8 + r() * 0.6 : 3.4 + r() * 1.8;
      const w = 0.85 + r() * 0.3;
      const dpt = 0.55 + r() * 0.15;
      const yaw = Math.atan2(-Math.cos(a), -Math.sin(a));
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.05, yaw, (r() - 0.5) * (broken ? 0.25 : 0.05)));
      const pos = new THREE.Vector3(Math.cos(a) * STONE_R, -0.05, Math.sin(a) * STONE_R);
      const stone = new THREE.Matrix4().compose(pos, q, new THREE.Vector3(w, h, dpt));
      const inward = new THREE.Vector3(0, 0, 1).applyQuaternion(q).multiplyScalar(dpt * 0.5 * 0.92 + 0.01);
      const strip = new THREE.Matrix4().compose(pos.clone().add(inward).setY(h * 0.16), q, new THREE.Vector3(0.2, h * 0.66, 1));
      mats.push({ stone, strip });
    }
    return { geo, mat, stripGeo, stripMat, tex, mats };
  }, []);
  useDispose(geo, mat, stripGeo, stripMat, tex);

  const stones = useRef<THREE.InstancedMesh>(null);
  const strips = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    mats.forEach((m, i) => {
      stones.current?.setMatrixAt(i, m.stone);
      strips.current?.setMatrixAt(i, m.strip);
    });
    if (stones.current) stones.current.instanceMatrix.needsUpdate = true;
    if (strips.current) strips.current.instanceMatrix.needsUpdate = true;
  }, [mats]);

  useFrame(() => {
    const u = stripMat.uniforms;
    const b = F.b;
    u.uTime.value = F.t;
    u.uArrive.value = smooth(0.0, 0.18, F.p);
    // the shockwave reaches the stones a third of the way through the burst
    u.uFlash.value = b.burstOn ? Math.exp(-Math.pow(((1 - Math.pow(1 - b.burst, 2)) * 16 - STONE_R) / 1.6, 2)) * 0.6 : 0;
    u.uCharge.value = b.heat * 0.3 + (b.lock + b.overload) * 0.25;
  });

  return (
    <>
      <instancedMesh ref={stones} args={[geo, mat, STONES]} />
      <instancedMesh ref={strips} args={[stripGeo, stripMat, STONES]} frustumCulled={false} />
    </>
  );
}

function Embers({ count, dust }: { count: number; dust?: boolean }) {
  const pr = useThree((s) => s.viewport.dpr);
  const { geo, mat } = useMemo(() => {
    const r = rand(dust ? 7 : 3);
    const home = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r()) * (dust ? 13 : 11);
      home.set([Math.cos(a) * rr, r() * 9, Math.sin(a) * rr], i * 3);
    }
    const geo = seededPoints(count, dust ? 99 : 5);
    geo.setAttribute("aHome", new THREE.BufferAttribute(home, 3));
    const mat = additive(
      new THREE.ShaderMaterial({
        vertexShader: G.EMBER_VERT,
        fragmentShader: G.DOT_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: dust ? 26 : 9 },
          uPR: { value: 1 },
          uHeat: { value: 1 },
          uRise: { value: dust ? 0.06 : 0.35 },
          uColor: { value: new THREE.Color(dust ? "#8fa3a0" : "#ffad5c") },
          uColA: { value: COL_A },
          uColB: { value: COL_B },
        },
      }),
    );
    return { geo, mat };
  }, [count, dust]);
  useDispose(geo, mat);
  useFrame(() => {
    const u = mat.uniforms;
    const b = F.b;
    u.uTime.value = F.t;
    u.uPR.value = pr;
    u.uHeat.value = dust ? 0.12 + b.arrive * 0.1 : 0.5 + b.arrive * 0.4 + b.lock * 0.4 + (b.burstOn ? 1.0 * (1 - b.burst) + b.settle * 1.3 : 0);
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

// ───────────────────────── wands ─────────────────────────

function Wand({ side, tier }: { side: -1 | 1; tier: QualityTier }) {
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const parts = useMemo(() => {
    const carved = side < 0;
    const seg = tier === "low" ? 40 : 72;
    const rings = tier === "low" ? 180 : 320;
    const w = buildWand(carved ? "carved" : "gnarled", WAND_LEN, carved ? 7 : 19, seg, rings);
    const wood = woodTextures(
      carved
        ? { dark: [26, 14, 9], light: [92, 56, 34], seed: 3, lines: 9 }
        : { dark: [70, 36, 24], light: [158, 104, 70], seed: 17, lines: 6 },
    );
    const body = new THREE.MeshPhysicalMaterial({
      map: wood.map,
      bumpMap: wood.bump,
      bumpScale: 1.2,
      roughness: carved ? 0.38 : 0.55,
      clearcoat: carved ? 0.85 : 0.35,
      clearcoatRoughness: carved ? 0.22 : 0.45,
      sheen: 0.3,
      sheenColor: new THREE.Color(carved ? "#6b4a2a" : "#a87a52"),
      envMapIntensity: 1.1,
    });
    const inlay = carved
      ? new THREE.MeshStandardMaterial({ color: "#e0b768", metalness: 1, roughness: 0.24, envMapIntensity: 1.5 })
      : new THREE.MeshPhysicalMaterial({ color: "#e9dfca", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color("#fff4dc") });
    return { geo: w.body, inlayGeo: w.inlay, body, inlay, map: wood.map, bump: wood.bump };
  }, [side, tier]);
  useDispose(parts.geo, parts.inlayGeo, parts.body, parts.inlay, parts.map, parts.bump);

  useFrame(() => {
    const g = group.current;
    const w = side < 0 ? F.A : F.B;
    if (g) {
      g.position.copy(w.pivot);
      g.quaternion.copy(w.quat);
    }
    const l = light.current;
    if (l) {
      const b = F.b;
      l.position.copy(w.tip).addScaledVector(w.dir, 0.15);
      const beam = b.beams ? b.fire * (1 + b.overload) : 0;
      l.intensity = (0.8 * b.arrive + b.heat * 4 + beam * 4) * (0.9 + 0.1 * Math.sin(F.t * 17 + side));
    }
  });

  return (
    <>
      <group ref={group}>
        <group position={[0, -WAND_LEN * GRIP, 0]}>
          <mesh geometry={parts.geo} material={parts.body} />
          <mesh geometry={parts.inlayGeo} material={parts.inlay} />
        </group>
      </group>
      <pointLight ref={light} color={side < 0 ? SPELL.green : SPELL.red} distance={14} decay={1.6} intensity={0} />
    </>
  );
}

// ───────────────────────── spells ─────────────────────────

function orbMaterial(opts: { star?: number; rays?: number; ring?: number; seed?: number; a?: THREE.Color; b?: THREE.Color }) {
  return additive(
    new THREE.ShaderMaterial({
      vertexShader: G.ORB_VERT,
      fragmentShader: G.ORB_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 1 },
        uIntensity: { value: 0 },
        uStar: { value: opts.star ?? 0 },
        uRays: { value: opts.rays ?? 1 },
        uRing: { value: opts.ring ?? 0 },
        uSeed: { value: opts.seed ?? 0 },
        uColA: { value: opts.a ?? COL_A },
        uColB: { value: opts.b ?? COL_B },
        uSplit: { value: new THREE.Vector2(-1, 0) },
      },
    }),
  );
}

const BEAM_LAYERS = [
  { r: 0.06, pow: 0.5, white: 1.0, intensity: 4.0, speed: 9, noise: 0.4, bulge: 0.12 },
  { r: 0.19, pow: 1.8, white: 0.2, intensity: 1.0, speed: 7, noise: 1.0, bulge: 0.07 },
  { r: 0.42, pow: 3.6, white: 0.0, intensity: 0.26, speed: 5, noise: 1.0, bulge: 0.04 },
];

function Beam({ side }: { side: -1 | 1 }) {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 28, 120, true);
    g.rotateZ(-Math.PI / 2);
    g.translate(0.5, 0, 0);
    return g;
  }, []);
  const mats = useMemo(
    () =>
      BEAM_LAYERS.map((L, i) =>
        additive(
          new THREE.ShaderMaterial({
            vertexShader: G.BEAM_VERT,
            fragmentShader: G.BEAM_FRAG,
            uniforms: {
              uBulge: { value: L.bulge },
              uTime: { value: 0 },
              uLen: { value: 1 },
              uWob: { value: 0 },
              uHead: { value: 1 },
              uSeed: { value: side * 3.1 + i * 1.7 },
              uIntensity: { value: 0 },
              uPow: { value: L.pow },
              uWhite: { value: L.white },
              uSpeed: { value: L.speed },
              uNoise: { value: L.noise },
              uColor: { value: side < 0 ? COL_A : COL_B },
            },
          }),
        ),
      ),
    [side],
  );
  useDispose(geo, ...mats);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const dir = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const b = F.b;
    const w = side < 0 ? F.A : F.B;
    const head = side < 0 ? F.headA : F.headB;
    const start = tmpV2.copy(w.tip).addScaledVector(w.dir, 0.02);
    dir.subVectors(head, start);
    const len = Math.max(0.001, dir.length());
    dir.divideScalar(len);
    const on = b.beams;
    const surgeBias = side < 0 ? F.surge : -F.surge; // the side pushing forward burns brighter
    const power = (0.75 + b.lock * 0.25 + b.overload * 0.9 + surgeBias * 0.2) * (0.92 + 0.08 * Math.sin(F.t * 31 + side * 2));
    meshes.current.forEach((m, i) => {
      if (!m) return;
      m.visible = on;
      if (!on) return;
      const L = BEAM_LAYERS[i];
      const r = L.r * (1 + b.overload * 0.6) * (0.6 + 0.4 * smooth(0, 0.3, b.fire));
      m.position.copy(start);
      m.quaternion.setFromUnitVectors(X, dir);
      m.scale.set(len, r, r);
      const u = mats[i].uniforms;
      u.uTime.value = F.t;
      u.uLen.value = len;
      u.uWob.value = (0.025 + b.overload * 0.04) / r;
      u.uHead.value = 1 - b.lock;
      u.uIntensity.value = L.intensity * power;
    });
  });

  return (
    <>
      {mats.map((m, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshes.current[i] = el;
          }}
          geometry={geo}
          material={m}
          frustumCulled={false}
          visible={false}
        />
      ))}
    </>
  );
}

function Spiral({ side, count }: { side: -1 | 1; count: number }) {
  const pr = useThree((s) => s.viewport.dpr);
  const geo = useMemo(() => seededPoints(count, side < 0 ? 11 : 23), [count, side]);
  const mat = useMemo(
    () =>
      additive(
        new THREE.ShaderMaterial({
          vertexShader: G.SPIRAL_VERT,
          fragmentShader: G.DOT_FRAG,
          uniforms: {
            uTime: { value: 0 },
            uFill: { value: 0 },
            uIntensity: { value: 0 },
            uSize: { value: 22 },
            uPR: { value: 1 },
            uStart: { value: new THREE.Vector3() },
            uEnd: { value: new THREE.Vector3() },
            uColor: { value: side < 0 ? COL_A : COL_B },
          },
        }),
      ),
    [side],
  );
  useDispose(geo, mat);
  const ref = useRef<THREE.Points>(null);
  useFrame(() => {
    const b = F.b;
    const w = side < 0 ? F.A : F.B;
    if (ref.current) ref.current.visible = b.beams;
    const u = mat.uniforms;
    u.uTime.value = F.t;
    u.uPR.value = pr;
    u.uStart.value.copy(w.tip);
    u.uEnd.value.copy(F.C);
    u.uFill.value = b.fire;
    u.uIntensity.value = 1.4 + b.overload * 1.5;
  });
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}

function Charge({ side, count }: { side: -1 | 1; count: number }) {
  const pr = useThree((s) => s.viewport.dpr);
  const geo = useMemo(() => seededPoints(count, side < 0 ? 31 : 37), [count, side]);
  const mat = useMemo(
    () =>
      additive(
        new THREE.ShaderMaterial({
          vertexShader: G.CHARGE_VERT,
          fragmentShader: G.DOT_FRAG,
          uniforms: {
            uTime: { value: 0 },
            uCharge: { value: 0 },
            uSize: { value: 26 },
            uPR: { value: 1 },
            uTip: { value: new THREE.Vector3() },
            uColor: { value: side < 0 ? COL_A : COL_B },
          },
        }),
      ),
    [side],
  );
  useDispose(geo, mat);
  useFrame(() => {
    const b = F.b;
    const u = mat.uniforms;
    u.uTime.value = F.t;
    u.uPR.value = pr;
    u.uTip.value.copy(side < 0 ? F.A.tip : F.B.tip);
    // gathers during the charge, keeps feeding the beam faintly
    u.uCharge.value = b.charge * (1 - b.fire * 0.6) * (b.burstOn ? 0 : 1);
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

function Orbs() {
  const quad = useMemo(() => new THREE.PlaneGeometry(2, 2), []);
  const tipA = useMemo(() => orbMaterial({ star: 1, rays: 0.6, seed: 1, b: COL_A }), []);
  const tipB = useMemo(() => orbMaterial({ star: 1, rays: 0.6, seed: 2, a: COL_B }), []);
  const headA = useMemo(() => orbMaterial({ rays: 1, seed: 3, b: COL_A }), []);
  const headB = useMemo(() => orbMaterial({ rays: 1, seed: 4, a: COL_B }), []);
  const clash = useMemo(() => orbMaterial({ rays: 1.4, ring: 0.3, seed: 5 }), []);
  const halo = useMemo(() => orbMaterial({ rays: 0.3, seed: 6 }), []);
  useDispose(quad, tipA, tipB, headA, headB, clash, halo);
  const refs = useRef<Record<string, THREE.Mesh | null>>({});
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const pa = useMemo(() => new THREE.Vector3(), []);
  const pc = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const b = F.b;
    const t = F.t;
    const set = (k: string, pos: THREE.Vector3, scale: number, intensity: number) => {
      const m = refs.current[k];
      if (!m) return;
      m.visible = intensity > 0.002 && scale > 0.001;
      m.position.copy(pos);
      const u = (m.material as THREE.ShaderMaterial).uniforms;
      u.uScale.value = scale;
      u.uIntensity.value = intensity;
      u.uTime.value = t;
    };
    // screen direction from the clash toward wand A, so the orb splits green | red
    pa.copy(F.A.tip).project(camera);
    pc.copy(F.C).project(camera);
    const sx = (pa.x - pc.x) * (size.width / Math.max(1, size.height));
    const sy = pa.y - pc.y;
    const sl = Math.hypot(sx, sy) || 1;
    clash.uniforms.uSplit.value.set(sx / sl, sy / sl);
    halo.uniforms.uSplit.value.set(sx / sl, sy / sl);

    // tip sparkles: alive from the start, swelling with the charge
    const twA = 0.75 + 0.25 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
    const twB = 0.75 + 0.25 * Math.sin(t * 4.7 + 1) * Math.sin(t * 1.9);
    const fade = b.burstOn ? 0.25 + 0.75 * (1 - smooth(0, 0.3, b.burst)) : 1;
    // after the burst the tips keep a small, living sparkle
    const tipI = (0.35 * b.arrive + 1.1 * b.heat) * fade + 0.45 * b.settle;
    const tipS = 0.22 + 0.45 * b.heat + 0.15 * b.fire * (b.burstOn ? 0 : 1);
    set("tipA", tmpV.copy(F.A.tip).addScaledVector(F.A.dir, 0.03), tipS * twA, tipI * twA);
    set("tipB", tmpV.copy(F.B.tip).addScaledVector(F.B.dir, 0.03), tipS * twB, tipI * twB);

    // travelling heads while firing
    const travelling = b.beams && b.fire < 0.999 ? 1 : 0;
    set("headA", F.headA, 0.55, 1.6 * travelling);
    set("headB", F.headB, 0.55, 1.6 * travelling);

    // the clash, then the burst flare
    if (b.beams) {
      const meet = smooth(0.92, 1, b.fire);
      const s = (0.7 + 0.35 * b.lock + 0.55 * b.overload) * (1 + 0.08 * Math.sin(t * 23) + 0.05 * Math.sin(t * 37));
      set("clash", F.C, s * meet, (1.2 + 0.4 * b.lock + 0.6 * b.overload) * meet);
      set("halo", F.C, (2.0 + b.overload) * meet, 0.28 * meet);
    } else if (b.burstOn) {
      const k = b.burst;
      set("clash", F.C, 1.9 * (1 - smooth(0, 0.45, k)) + 0.3 * Math.exp(-k * 30), 1.6 * Math.exp(-k * 5));
      set("halo", F.C, 3.2 + k * 2, 0.35 * Math.exp(-k * 6));
    } else {
      set("clash", F.C, 0, 0);
      set("halo", F.C, 0, 0);
    }
  });

  const entries: [string, THREE.ShaderMaterial][] = [
    ["halo", halo],
    ["tipA", tipA],
    ["tipB", tipB],
    ["headA", headA],
    ["headB", headB],
    ["clash", clash],
  ];
  return (
    <>
      {entries.map(([k, m]) => (
        <mesh
          key={k}
          ref={(el) => {
            refs.current[k] = el;
          }}
          geometry={quad}
          material={m}
          frustumCulled={false}
          visible={false}
          renderOrder={5}
        />
      ))}
    </>
  );
}

function Sparks({ count }: { count: number }) {
  const pr = useThree((s) => s.viewport.dpr);
  const geo = useMemo(
    () =>
      seededPoints(count, 51, (r, o) => {
        // mostly perpendicular to the beam axis (X), fanning up and out
        const a = r() * Math.PI * 2;
        o[0] = (r() - 0.5) * 0.7;
        o[1] = Math.abs(Math.sin(a)) * 0.9 + 0.25;
        o[2] = Math.cos(a);
      }),
    [count],
  );
  const mat = useMemo(
    () =>
      additive(
        new THREE.ShaderMaterial({
          vertexShader: G.SPARK_VERT,
          fragmentShader: G.DOT_FRAG,
          uniforms: { uTime: { value: 0 }, uLock: { value: 0 }, uSize: { value: 18 }, uPR: { value: 1 }, uC: { value: new THREE.Vector3() }, uColA: { value: COL_A }, uColB: { value: COL_B } },
        }),
      ),
    [],
  );
  useDispose(geo, mat);
  useFrame(() => {
    const b = F.b;
    const u = mat.uniforms;
    u.uTime.value = F.t;
    u.uPR.value = pr;
    u.uC.value.copy(F.C);
    u.uLock.value = b.beams ? smooth(0.95, 1, b.fire) * (0.5 + b.lock * 0.5 + b.overload) : 0;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

function Burst({ count }: { count: number }) {
  const pr = useThree((s) => s.viewport.dpr);
  const geo = useMemo(() => seededPoints(count, 77, (r, o) => {
    const u = r() * 1.35 - 0.4; // a hemisphere-ish spray, never a straight-up column
    const a = r() * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    o[0] = Math.cos(a) * s;
    o[1] = u;
    o[2] = Math.sin(a) * s;
  }), [count]);
  const mat = useMemo(
    () =>
      additive(
        new THREE.ShaderMaterial({
          vertexShader: G.BURST_VERT,
          fragmentShader: G.DOT_FRAG,
          uniforms: { uBurst: { value: 0 }, uSize: { value: 64 }, uPR: { value: 1 }, uC: { value: new THREE.Vector3() }, uColA: { value: COL_A }, uColB: { value: COL_B } },
        }),
      ),
    [],
  );
  const quad = useMemo(() => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), []);
  const shockMats = useMemo(
    () =>
      [0, 1].map(() =>
        additive(
          new THREE.ShaderMaterial({
            vertexShader: G.SHOCK_VERT,
            fragmentShader: G.SHOCK_FRAG,
            side: THREE.DoubleSide,
            uniforms: { uAmp: { value: 0 }, uR: { value: 1 }, uTime: { value: 0 }, uColA: { value: COL_A }, uColB: { value: COL_B } },
          }),
        ),
      ),
    [],
  );
  useDispose(geo, mat, quad, ...shockMats);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const light = useRef<THREE.PointLight>(null);
  const pts = useRef<THREE.Points>(null);

  useFrame(() => {
    const b = F.b;
    const k = b.burst;
    const on = b.burstOn && k < 0.999;
    if (pts.current) pts.current.visible = on;
    const u = mat.uniforms;
    u.uBurst.value = on ? k : 0;
    u.uPR.value = pr;
    u.uC.value.copy(F.C);
    rings.current.forEach((m, i) => {
      if (!m) return;
      const kk = Math.max(0, k - i * 0.05);
      m.visible = on && kk > 0 && kk < 0.7;
      const R = 0.3 + (1 - Math.pow(1 - kk, 3)) * (i === 0 ? 7 : 4.2);
      // one ring flat at the clash height, a second, slower one just above it
      m.position.set(F.C.x, F.C.y + i * 0.35, F.C.z);
      m.scale.setScalar(R);
      const su = shockMats[i].uniforms;
      su.uR.value = R;
      su.uAmp.value = Math.pow(1 - Math.min(1, kk * 1.6), 2) * (i === 0 ? 1 : 0.55);
      su.uTime.value = F.t;
    });
    if (light.current) {
      light.current.position.copy(F.C);
      const lockGlow = b.beams ? smooth(0.95, 1, b.fire) * (2 + b.lock * 2.5 + b.overload * 4) : 0;
      light.current.intensity = lockGlow + F.flash * 14;
      light.current.color.copy(COL_A).lerp(COL_B, 0.5 + 0.5 * Math.sin(F.t * 6)).lerp(WARM, F.flash);
    }
  });
  return (
    <>
      <points ref={pts} geometry={geo} material={mat} frustumCulled={false} visible={false} />
      {shockMats.map((m, i) => (
        <mesh
          key={i}
          ref={(el) => {
            rings.current[i] = el;
          }}
          geometry={quad}
          material={m}
          visible={false}
          frustumCulled={false}
        />
      ))}
      <pointLight ref={light} distance={22} decay={1.4} intensity={0} />
    </>
  );
}

// ───────────────────────── warmup ─────────────────────────

/** Compile every program and render twice behind the preloader, then report done. */
function Warmup({ onReady }: { onReady?: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    let cancelled = false;
    const { report } = useLoading.getState();
    report(DUEL_TASK, 0.2);
    const id = requestAnimationFrame(() => {
      if (cancelled) return;
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      // Every frame is drawn through the EffectComposer into a HalfFloat buffer, and
      // programs are keyed by their output target: compile for that buffer, not the
      // canvas, or the first real frame recompiles everything synchronously.
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      const prev = gl.getRenderTarget();
      gl.setRenderTarget(rt);
      const done = gl.compileAsync(scene, camera).catch(() => gl.compile(scene, camera));
      gl.setRenderTarget(prev);
      hidden.forEach((o) => (o.visible = false));
      report(DUEL_TASK, 0.6);
      Promise.resolve(done).finally(() => {
        rt.dispose();
        if (cancelled) return;
        // render through the composer at a few beats so every pass and program is warm
        const p0 = duelState.target;
        for (const p of [0.6, 0.78, p0]) {
          duelState.target = p;
          F.p = p;
          advance(performance.now());
        }
        requestAnimationFrame(() => {
          if (cancelled) return;
          report(DUEL_TASK, 1);
          onReady?.();
        });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [gl, scene, camera, advance, onReady]);
  return null;
}

// ───────────────────────── canvas ─────────────────────────

export default function DuelCanvas({
  tier,
  mobile,
  active,
  still,
  onContextLost,
  onReady,
}: {
  tier: QualityTier;
  mobile: boolean;
  active: boolean;
  still: boolean;
  onContextLost?: () => void;
  onReady?: () => void;
}) {
  const lowish = tier === "low" || mobile;
  const n = tier === "high" && !mobile ? 1 : tier === "medium" || mobile ? 0.6 : 0.35;
  const dprMax = tier === "high" && !mobile ? 1.5 : tier === "medium" ? 1.25 : 1;
  return (
    <Canvas
      className="!absolute inset-0"
      frameloop={still ? "demand" : active ? "always" : "never"}
      dpr={[1, dprMax]}
      flat
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: true }}
      camera={{ fov: 36, near: 0.1, far: 200, position: [0, 6, 15] }}
      onCreated={({ gl }) => {
        gl.setClearColor("#020303", 1);
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onContextLost?.();
        });
      }}
      aria-hidden
    >
      <fogExp2 attach="fog" args={["#030504", 0.03]} />
      <Director />
      <hemisphereLight args={["#2b3b3a", "#050505", 0.5]} />
      <directionalLight position={[-6, 12, 4]} intensity={0.55} color="#a9bfd0" />
      <Sky />
      <Floor />
      <Stones />
      <Embers count={Math.round(700 * n)} />
      <Embers count={Math.round(260 * n)} dust />
      <Wand side={-1} tier={tier} />
      <Wand side={1} tier={tier} />
      <Charge side={-1} count={Math.round(180 * n)} />
      <Charge side={1} count={Math.round(180 * n)} />
      <Beam side={-1} />
      <Beam side={1} />
      <Spiral side={-1} count={Math.round(320 * n)} />
      <Spiral side={1} count={Math.round(320 * n)} />
      <Sparks count={Math.round(420 * n)} />
      <Burst count={Math.round(900 * n)} />
      <Orbs />
      <Environment resolution={128} frames={1} background={false} environmentIntensity={0.9}>
        <Lightformer form="rect" intensity={2.2} color="#ffe6c4" position={[-3, 6, 6]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#9fc7ff" position={[7, 3, -3]} rotation-y={-Math.PI / 2} scale={[3, 7, 1]} />
        <Lightformer form="ring" intensity={1.4} color="#7dffb1" position={[-8, 1.5, 0]} rotation-y={Math.PI / 2} scale={2.5} />
        <Lightformer form="ring" intensity={1.4} color="#ff6070" position={[8, 1.5, 0]} rotation-y={-Math.PI / 2} scale={2.5} />
        <Lightformer form="rect" intensity={0.6} color="#fff4e2" position={[0, -2, 10]} rotation-y={Math.PI} scale={[12, 3, 1]} />
      </Environment>
      <EffectComposer multisampling={lowish ? 0 : 4} stencilBuffer={false}>
        <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.25} intensity={lowish ? 0.7 : 0.85} radius={0.62} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <Vignette offset={0.28} darkness={0.72} eskil={false} />
        <Noise blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.08} />
      </EffectComposer>
      <Warmup onReady={onReady} />
    </Canvas>
  );
}
