"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { HOUSES, type House } from "@/config/houses";
import type { QualityTier } from "@/stores/experience";
import { emblemFor, shieldInner, shieldOutline, type Poly } from "./crestGeometry";
import { buildMotifField } from "./motifField";
import { houseState } from "./houseState";

/**
 * The showcase's single WebGL canvas: four extruded house crests that flip
 * from one to the next as the story scrolls, a motif particle field that
 * morphs between constellations, gears, brush ribbons and envelopes, and a
 * light rig that takes on each house's colour.
 */

const COLORS = {
  glow: HOUSES.map((h) => new THREE.Color(h.palette.glow)),
  bg: HOUSES.map((h) => new THREE.Color(h.palette.bg)),
};

function sampleColor(list: THREE.Color[], u: number, out: THREE.Color) {
  const i = Math.min(list.length - 2, Math.max(0, Math.floor(u)));
  return out.lerpColors(list[i], list[i + 1], Math.min(1, Math.max(0, u - i)));
}

const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));

// ───────────────────────── crest ─────────────────────────

function toShape(p: Poly, scale = 1) {
  const s = new THREE.Shape(p.outer.map(([x, y]) => new THREE.Vector2(x * scale, y * scale)));
  for (const h of p.holes ?? []) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x * scale, y * scale))));
  return s;
}

function extrude(shapes: THREE.Shape[], depth: number, bevel: number, z: number) {
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 3,
    curveSegments: 4,
  });
  g.translate(0, 0, z - depth / 2);
  return g;
}

function useCrestParts(house: House) {
  return useMemo(() => {
    const outer = shieldOutline();
    const inner = shieldInner(0.86);
    const rim = extrude([toShape({ outer, holes: [[...inner].reverse()] })], 0.2, 0.035, 0);
    const field = extrude([toShape({ outer: shieldInner(0.875) })], 0.08, 0.012, -0.03);
    const emblem = extrude(
      emblemFor(house.motif).map((p) => toShape(p, 0.95)),
      0.06,
      0.014,
      0.07,
    );

    const metal = new THREE.MeshStandardMaterial({ color: house.palette.metal, metalness: 1, roughness: 0.3 });
    const enamel = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(house.palette.primary).multiplyScalar(1.15),
      metalness: 0.15,
      roughness: 0.5,
      clearcoat: 1,
      clearcoatRoughness: 0.28,
    });
    const accent = house.id === "creativity" ? "#d9b26a" : house.palette.accent;
    const gilt = new THREE.MeshStandardMaterial({
      color: accent,
      metalness: 0.92,
      roughness: 0.34,
      emissive: new THREE.Color(house.palette.glow),
      emissiveIntensity: 0,
    });
    return { rim, field, emblem, metal, enamel, gilt };
  }, [house]);
}

function Crest({ house, index }: { house: House; index: number }) {
  const ref = useRef<THREE.Group>(null);
  const parts = useCrestParts(house);

  useEffect(
    () => () => {
      for (const o of Object.values(parts)) o.dispose();
    },
    [parts],
  );

  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = houseState.u - index;
    const visible = Math.abs(t) < 0.5;
    g.visible = visible;
    if (!visible) return;
    // coin flip: edge-on at the hand-over, so the swap is invisible
    g.rotation.y = t * Math.PI;
    const s = 1 - 0.12 * Math.sin(Math.abs(t) * Math.PI);
    g.scale.setScalar(s);
    g.position.y = Math.sin(state.clock.elapsedTime * 0.8 + index) * 0.04;
    parts.gilt.emissiveIntensity = (g.userData.hover ?? 0) * 0.35;
  });

  return (
    <group ref={ref} visible={index === 0}>
      <mesh geometry={parts.rim} material={parts.metal} />
      <mesh geometry={parts.field} material={parts.enamel} />
      <mesh geometry={parts.emblem} material={parts.gilt} />
    </group>
  );
}

// ───────────────────────── particles ─────────────────────────

const MOTIF_VERT = /* glsl */ `
  attribute vec3 aP0; attribute vec3 aP1; attribute vec4 aGear; attribute vec3 aP2; attribute vec3 aP3;
  attribute float aSeed;
  uniform float uMorph; uniform float uTime; uniform float uSize; uniform float uPR;
  varying float vAlpha;
  vec3 gearPos() {
    float a = uTime * aGear.z;
    float c = cos(a), s = sin(a);
    return vec3(aGear.x + c * aP1.x - s * aP1.y, aGear.y + s * aP1.x + c * aP1.y, aGear.w + aP1.z);
  }
  vec3 motif(float i) {
    if (i < 0.5) return aP0;
    if (i < 1.5) return gearPos();
    if (i < 2.5) return aP2 + vec3(sin(uTime * 0.25 + aP2.y) * 0.25, 0.0, 0.0);
    return aP3 + vec3(0.0, sin(uTime * 0.5 + aSeed * 6.0) * 0.08, 0.0);
  }
  void main() {
    float m = clamp(uMorph, 0.0, 3.0);
    float i0 = min(floor(m), 2.0);
    float f = m - i0;
    float d = aSeed * 0.4;
    float ff = smoothstep(d, d + 0.6, f);
    vec3 p = mix(motif(i0), motif(i0 + 1.0), ff);
    float mid = sin(ff * 3.14159);
    vec3 swirl = vec3(sin(aSeed * 91.7 + uTime * 0.6), cos(aSeed * 53.3 + uTime * 0.5), sin(aSeed * 27.1 + uTime * 0.3) * 0.6);
    p += swirl * mid * 1.2;
    p.xy += 0.04 * vec2(sin(uTime * 0.7 + aSeed * 40.0), cos(uTime * 0.6 + aSeed * 30.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.6 + 0.4 * sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 60.0);
    gl_PointSize = uSize * (0.5 + aSeed * 0.9) * uPR / max(0.5, -mv.z);
    vAlpha = tw * (0.6 + 0.6 * mid);
  }
`;

const ORBIT_VERT = /* glsl */ `
  attribute vec4 aOrbit; // angle, radius, speed, height
  attribute float aSeed;
  uniform float uTime; uniform float uSize; uniform float uPR; uniform float uHover;
  varying float vAlpha;
  void main() {
    float a = aOrbit.x + uTime * aOrbit.z;
    float r = aOrbit.y * (0.85 + 0.15 * uHover);
    vec3 p = vec3(cos(a) * r, aOrbit.w + sin(a) * r * 0.22, sin(a) * r * 0.55);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.6 + aSeed) * uPR / max(0.5, -mv.z);
    // fade the far side so the ring reads as wrapping behind the crest
    vAlpha = uHover * (0.45 + 0.55 * smoothstep(-0.6, 0.6, sin(a)));
  }
`;

const DOT_FRAG = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    gl_FragColor = vec4(uColor * a * vAlpha * uOpacity, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Pure additive light that leaves the canvas alpha untouched, so it glows over the DOM backdrop. */
function additive(mat: THREE.ShaderMaterial) {
  mat.transparent = true;
  mat.depthWrite = false;
  mat.blending = THREE.CustomBlending;
  mat.blendEquation = THREE.AddEquation;
  mat.blendSrc = THREE.OneFactor;
  mat.blendDst = THREE.OneFactor;
  mat.blendSrcAlpha = THREE.ZeroFactor;
  mat.blendDstAlpha = THREE.OneFactor;
  return mat;
}

function MotifParticles({ count }: { count: number }) {
  const gl = useThree((s) => s.gl);
  const { geometry, material } = useMemo(() => {
    const f = buildMotifField(count);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(f.p0, 3));
    g.setAttribute("aP0", new THREE.BufferAttribute(f.p0, 3));
    g.setAttribute("aP1", new THREE.BufferAttribute(f.p1, 3));
    g.setAttribute("aGear", new THREE.BufferAttribute(f.gear, 4));
    g.setAttribute("aP2", new THREE.BufferAttribute(f.p2, 3));
    g.setAttribute("aP3", new THREE.BufferAttribute(f.p3, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(f.seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -3), 30);
    const m = additive(
      new THREE.ShaderMaterial({
        vertexShader: MOTIF_VERT,
        fragmentShader: DOT_FRAG,
        uniforms: {
          uMorph: { value: 0 },
          uTime: { value: 0 },
          uSize: { value: 34 },
          uPR: { value: 1 },
          uColor: { value: new THREE.Color() },
          uOpacity: { value: 0.9 },
        },
      }),
    );
    return { geometry: g, material: m };
  }, [count]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state) => {
    const u = material.uniforms;
    u.uMorph.value = houseState.u;
    u.uTime.value = state.clock.elapsedTime;
    u.uPR.value = gl.getPixelRatio();
    sampleColor(COLORS.glow, houseState.u, u.uColor.value);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

function OrbitParticles({ count, hover }: { count: number; hover: { current: number } }) {
  const gl = useThree((s) => s.gl);
  const { geometry, material } = useMemo(() => {
    const orbit = new Float32Array(count * 4);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const band = i % 3;
      orbit.set([(i / count) * Math.PI * 2 * 7.3, 1.55 + band * 0.18 + ((i * 37) % 11) * 0.01, 0.35 + band * 0.12, -0.15 + band * 0.08], i * 4);
      seed[i] = ((i * 7919) % 97) / 97;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aOrbit", new THREE.BufferAttribute(orbit, 4));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
    const m = additive(
      new THREE.ShaderMaterial({
        vertexShader: ORBIT_VERT,
        fragmentShader: DOT_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: 40 },
          uPR: { value: 1 },
          uHover: { value: 0 },
          uColor: { value: new THREE.Color() },
          uOpacity: { value: 1 },
        },
      }),
    );
    return { geometry: g, material: m };
  }, [count]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uPR.value = gl.getPixelRatio();
    u.uHover.value = hover.current;
    sampleColor(COLORS.glow, houseState.u, u.uColor.value);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

// ───────────────────────── rig ─────────────────────────

function CrestRig({ tier }: { tier: QualityTier }) {
  const rig = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const under = useRef<THREE.PointLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const hover = useRef(0);
  const glow = useMemo(() => new THREE.Color(), []);
  const white = useMemo(() => new THREE.Color("#fff6e8"), []);
  const viewport = useThree((s) => s.viewport);
  const size = useThree((s) => s.size);

  // Place the crest in the right-hand column and size it to the viewport height.
  const aspect = size.width / Math.max(1, size.height);
  const crestX = viewport.width * (aspect > 1.45 ? 0.23 : 0.2);
  const crestScale = Math.min((viewport.height * 0.46) / 2.45, (viewport.width * 0.3) / 2);

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    hover.current = damp(hover.current, houseState.hover, 6, d);
    const t = tilt.current;
    if (t) {
      // tilt toward the pointer
      t.rotation.y = damp(t.rotation.y, houseState.px * 0.38 - 0.12, 4, d);
      t.rotation.x = damp(t.rotation.x, -houseState.py * 0.22, 4, d);
      t.scale.setScalar(damp(t.scale.x, 1 + hover.current * 0.04, 6, d));
      t.children.forEach((c) => (c.userData.hover = hover.current));
    }
    sampleColor(COLORS.glow, houseState.u, glow);
    if (key.current) key.current.color.copy(white).lerp(glow, 0.22);
    if (rim.current) {
      rim.current.color.copy(glow);
      rim.current.intensity = 28 + hover.current * 30;
    }
    if (under.current) {
      under.current.color.copy(glow);
      under.current.intensity = 4 + hover.current * 6;
    }
    if (ambient.current) sampleColor(COLORS.bg, houseState.u, ambient.current.color).multiplyScalar(4);
    if (rig.current) rig.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.03 + viewport.height * 0.02;
  });

  return (
    <>
      <ambientLight ref={ambient} intensity={0.6} />
      <directionalLight ref={key} position={[-4, 5, 7]} intensity={2.4} />
      <group ref={rig} position={[crestX, 0, 0]} scale={crestScale}>
        <pointLight ref={rim} position={[1.6, 1.4, -1.8]} distance={10} decay={2} />
        <pointLight ref={under} position={[0, -2, 2.4]} distance={8} decay={2} />
        <group ref={tilt}>
          {HOUSES.map((h, i) => (
            <Crest key={h.id} house={h} index={i} />
          ))}
        </group>
        <OrbitParticles count={tier === "low" ? 90 : 180} hover={hover} />
      </group>
      <Environment resolution={tier === "high" ? 256 : 128} frames={1} background={false}>
        <Lightformer form="rect" intensity={2} color="#fff1dc" position={[-4, 6, 6]} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#a9c0ff" position={[8, 2, 2]} rotation-y={-Math.PI / 2} scale={[3, 8, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#ffd9a0" position={[0, 0, -8]} scale={5} />
        {/* broad soft key behind the camera so faces pointing at the viewer read as gilt, not black */}
        <Lightformer form="rect" intensity={1.05} color="#ffe8c4" position={[1, 2, 14]} rotation-y={Math.PI} scale={[16, 7, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#fff4e2" position={[-1, -3, 12]} rotation-y={Math.PI} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={0.3} color="#3a2a18" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[30, 30, 1]} />
      </Environment>
    </>
  );
}

/**
 * Compiles every shader and renders two frames as soon as the canvas mounts,
 * while the frameloop is still paused, so the crest is already on screen and
 * the first scroll into the section does not stall on shader compilation.
 */
function Warmup() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    let raf = 0;
    const hidden: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    try {
      gl.compile(scene, camera);
    } catch {
      /* compile is an optimisation only */
    }
    hidden.forEach((o) => (o.visible = false));
    advance(performance.now());
    raf = requestAnimationFrame(() => advance(performance.now()));
    return () => cancelAnimationFrame(raf);
  }, [gl, scene, camera, advance]);
  return null;
}

export default function HouseCanvas({
  tier,
  active,
  onContextLost,
}: {
  tier: QualityTier;
  active: boolean;
  onContextLost?: () => void;
}) {
  const count = tier === "high" ? 2600 : tier === "medium" ? 1600 : 900;
  return (
    <Canvas
      className="!absolute inset-0"
      frameloop={active ? "always" : "never"}
      dpr={tier === "high" ? [1, 1.75] : tier === "medium" ? [1, 1.4] : [0.75, 1]}
      gl={{ antialias: tier !== "low", alpha: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 32, near: 0.1, far: 60, position: [0, 0, 10] }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onContextLost?.();
        });
      }}
      aria-hidden
    >
      <MotifParticles count={count} />
      <CrestRig tier={tier} />
      <Warmup />
    </Canvas>
  );
}
