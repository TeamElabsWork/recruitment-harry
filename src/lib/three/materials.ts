import * as THREE from "three";
import { NOISE_GLSL, PERTURB_GLSL, TRIPLANAR_GLSL } from "@/shaders/chunks";
import type { PBRSet } from "./proceduralTextures";

/**
 * Physically based materials extended with custom shader code.
 * Both factories patch MeshStandardMaterial so they keep three's full
 * lighting model, shadows, fog and environment reflections.
 */

const OBJ_VARYINGS_VERT = /* glsl */ `
varying vec3 vTPos;
varying vec3 vTNormal;
varying mat3 vObjToView;
`;

// ───────────────────────── weathered stone ─────────────────────────

export interface StoneOptions {
  textures: PBRSet;
  /** Texture repeats per world unit */
  scale?: number;
  tint?: THREE.ColorRepresentation;
  /** World height below which the stone gets damp, darker and glossier */
  dampHeight?: number;
  normalStrength?: number;
  roughness?: number;
}

export function createStoneMaterial(opts: StoneOptions): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.tint ?? "#ffffff",
    roughness: opts.roughness ?? 1,
    metalness: 0,
  });
  const uniforms = {
    tStoneMap: { value: opts.textures.map },
    tStoneNormal: { value: opts.textures.normalMap },
    tStoneOrm: { value: opts.textures.ormMap },
    uStoneScale: { value: opts.scale ?? 0.22 },
    uDampHeight: { value: opts.dampHeight ?? 1.6 },
    uNormalStrength: { value: opts.normalStrength ?? 1.4 },
  };
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${OBJ_VARYINGS_VERT}`)
      .replace(
        "#include <worldpos_vertex>",
        /* glsl */ `#include <worldpos_vertex>
        {
          vec4 tp = vec4(transformed, 1.0);
          vec3 tn = objectNormal;
          #ifdef USE_INSTANCING
            tp = instanceMatrix * tp;
            tn = mat3(instanceMatrix) * tn;
          #endif
          vTPos = (modelMatrix * tp).xyz;
          vTNormal = normalize(mat3(modelMatrix) * tn);
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform sampler2D tStoneMap; uniform sampler2D tStoneNormal; uniform sampler2D tStoneOrm;
        uniform float uStoneScale; uniform float uDampHeight; uniform float uNormalStrength;
        varying vec3 vTPos; varying vec3 vTNormal;
        ${TRIPLANAR_GLSL}
        ${NOISE_GLSL}`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        vec3 sN = normalize(vTNormal);
        vec3 sW = triWeights(sN);
        vec3 sP = vTPos * uStoneScale;
        vec4 sAlb = triSample(tStoneMap, sP, sW);
        vec4 sOrm = triSample(tStoneOrm, sP, sW);
        float damp = 1.0 - smoothstep(0.0, uDampHeight, vTPos.y);
        float grime = fbm3(vTPos.xz * 0.35 + vTPos.y * 0.2);
        diffuseColor.rgb *= sAlb.rgb * mix(1.0, 0.62, damp) * (0.85 + 0.3 * grime);
        diffuseColor.rgb *= mix(1.0, sOrm.r, 0.7);
        `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `float roughnessFactor = roughness * clamp(sOrm.g - damp * 0.38, 0.12, 1.0);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `
        vec3 sWN = triNormal(tStoneNormal, sP, sN, sW, uNormalStrength);
        normal = normalize((viewMatrix * vec4(sWN, 0.0)).xyz) * faceDirection;
        `,
      );
  };
  mat.customProgramCacheKey = () => "elabs-stone";
  return mat;
}

// ───────────────────────── engraved, weathered metal ─────────────────────────

export interface MetalOptions {
  textures: PBRSet;
  runes?: THREE.Texture;
  color: THREE.ColorRepresentation;
  roughness?: number;
  metalness?: number;
  /** Patina colour that collects in tarnished areas */
  patina?: THREE.ColorRepresentation;
  patinaAmount?: number;
  /** Polar rune band on the front (+Z) face: inner radius, outer radius, repeats */
  runeBand?: [number, number, number];
  /** 0 = plain, 1 = rings with lathe grooves, 2 = door with radial engravings, 3 = serpent scales (uv) */
  pattern?: 0 | 1 | 2 | 3;
  glowColor?: THREE.ColorRepresentation;
  detailScale?: number;
  engraveDepth?: number;
}

export interface MetalUniforms {
  uRuneGlow: { value: number };
  uRuneReveal: { value: number };
  uTime: { value: number };
}

export function createMetalMaterial(opts: MetalOptions): THREE.MeshStandardMaterial & { userData: { uniforms: MetalUniforms } } {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 1,
    envMapIntensity: 1,
  });
  const band = opts.runeBand ?? [0, 0, 1];
  const uniforms = {
    tMetalAlb: { value: opts.textures.map },
    tMetalNormal: { value: opts.textures.normalMap },
    tMetalOrm: { value: opts.textures.ormMap },
    tRunes: { value: opts.runes ?? opts.textures.map },
    uRuneBand: { value: new THREE.Vector3(band[0], band[1], band[2]) },
    uPattern: { value: opts.pattern ?? 0 },
    uPatina: { value: new THREE.Color(opts.patina ?? "#2c3a2c") },
    uPatinaAmount: { value: opts.patinaAmount ?? 0.45 },
    uGlowColor: { value: new THREE.Color(opts.glowColor ?? "#3dffa8") },
    uDetailScale: { value: opts.detailScale ?? 0.6 },
    uEngraveDepth: { value: opts.engraveDepth ?? 1.0 },
    uRuneGlow: { value: 0 },
    uRuneReveal: { value: 0 },
    uTime: { value: 0 },
  };
  mat.userData.uniforms = uniforms;
  if (opts.pattern === 3) mat.defines = { ...(mat.defines ?? {}), USE_UV: "" };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${OBJ_VARYINGS_VERT}`)
      .replace(
        "#include <worldpos_vertex>",
        /* glsl */ `#include <worldpos_vertex>
        {
          vTPos = transformed;
          vTNormal = normalize(objectNormal);
          mat3 nm = normalMatrix;
          #ifdef USE_INSTANCING
            nm = normalMatrix * mat3(instanceMatrix);
          #endif
          vObjToView = nm;
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <clipping_planes_pars_fragment>",
        /* glsl */ `#include <clipping_planes_pars_fragment>
        uniform sampler2D tMetalAlb; uniform sampler2D tMetalNormal; uniform sampler2D tMetalOrm; uniform sampler2D tRunes;
        uniform vec3 uRuneBand; uniform float uPattern; uniform vec3 uPatina; uniform float uPatinaAmount;
        uniform vec3 uGlowColor; uniform float uDetailScale; uniform float uEngraveDepth;
        uniform float uRuneGlow; uniform float uRuneReveal; uniform float uTime;
        varying vec3 vTPos; varying vec3 vTNormal; varying mat3 vObjToView;
        ${TRIPLANAR_GLSL}
        ${PERTURB_GLSL}

        float lineAA(float x, float halfWidth) {
          float fw = fwidth(x) + 1e-5;
          float d = abs(fract(x + 0.5) - 0.5);
          return 1.0 - smoothstep(halfWidth - fw, halfWidth + fw, d);
        }
        float ringAA(float r, float at, float halfWidth) {
          float fw = fwidth(r) + 1e-5;
          return 1.0 - smoothstep(halfWidth - fw, halfWidth + fw, abs(r - at));
        }
        // returns engraving mask (x) and the glowing-rune portion (y)
        vec2 engraving(vec3 p, vec3 n) {
          float scales = 0.0;
          #ifdef USE_UV
          if (uPattern > 2.5) {
            // overlapping scales along a serpent body (uv.x along, uv.y around)
            vec2 c = vec2(vUv.x * 150.0, vUv.y * 10.0);
            c.x += step(1.0, mod(floor(c.y), 2.0)) * 0.5;
            vec2 f = fract(c) - vec2(0.5, 0.25);
            float d = length(f * vec2(1.0, 1.5));
            scales = smoothstep(0.38, 0.5, d) * 0.85;
          }
          #endif
          float facing = smoothstep(0.55, 0.85, n.z);
          if (facing <= 0.0) return vec2(scales, 0.0);
          vec2 q = p.xy;
          float r = length(q);
          // clockwise angle from 12 o'clock, 0..1, continuous derivatives computed analytically
          float ang = fract(atan(q.x, q.y) / 6.2831853 + 1.0);
          vec2 dqx = dFdx(q); vec2 dqy = dFdy(q);
          float r2 = max(dot(q, q), 1e-4);
          float dax = (q.y * dqx.x - q.x * dqx.y) / r2 / 6.2831853;
          float day = (q.y * dqy.x - q.x * dqy.y) / r2 / 6.2831853;
          float m = 0.0;
          float glow = 0.0;
          if (uRuneBand.y > uRuneBand.x) {
            float bw = uRuneBand.y - uRuneBand.x;
            float t = (r - uRuneBand.x) / bw;
            if (t > 0.0 && t < 1.0) {
              vec2 uv = vec2(ang * uRuneBand.z, t);
              float rune = textureGrad(tRunes, uv, vec2(dax * uRuneBand.z, dFdx(r) / bw), vec2(day * uRuneBand.z, dFdy(r) / bw)).r;
              m = max(m, rune);
              float reveal = smoothstep(uRuneReveal + 0.015, uRuneReveal - 0.015, ang);
              glow = rune * reveal;
            }
            m = max(m, ringAA(r, uRuneBand.x - 0.035, 0.008));
            m = max(m, ringAA(r, uRuneBand.y + 0.035, 0.008));
          }
          if (uPattern > 0.5 && uPattern < 1.5) {
            // fine concentric lathe grooves
            m = max(m, lineAA(r * 9.0, 0.035) * 0.35);
          }
          if (uPattern > 1.5) {
            float ringIdx = floor(r / 0.55);
            m = max(m, lineAA(r / 0.55, 0.03));
            float spokes = lineAA(ang * (ringIdx > 4.0 ? 96.0 : 48.0), 0.06);
            m = max(m, spokes * step(0.5, mod(ringIdx, 2.0)) * 0.8);
            m = max(m, lineAA(r * 14.0, 0.04) * 0.18);
          }
          return vec2(max(m * facing, scales), glow * facing);
        }`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        vec3 mN = normalize(vTNormal);
        vec3 mW = triWeights(mN);
        vec3 mP = vTPos * uDetailScale;
        vec4 mAlb = triSample(tMetalAlb, mP, mW);
        vec4 mOrm = triSample(tMetalOrm, mP, mW);
        vec2 eng = engraving(vTPos, mN);
        float patina = mOrm.b * uPatinaAmount + eng.x * 0.35;
        diffuseColor.rgb *= mAlb.rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, uPatina, clamp(patina, 0.0, 1.0) * 0.7);
        diffuseColor.rgb *= mix(1.0, 0.35, eng.x * uEngraveDepth);
        `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `float roughnessFactor = clamp(roughness * (0.45 + mOrm.g * 1.1) + patina * 0.25 + eng.x * 0.2, 0.08, 1.0);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        /* glsl */ `float metalnessFactor = metalness * mix(1.0, 0.25, clamp(patina, 0.0, 1.0));`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `
        vec3 mON = triNormal(tMetalNormal, mP, mN, mW, 1.0);
        normal = normalize(vObjToView * mON) * faceDirection;
        vec2 dEng = vec2(dFdx(eng.x), dFdy(eng.x)) * -0.012 * uEngraveDepth;
        normal = perturbFromHeight(-vViewPosition, normal, dEng, faceDirection);
        `,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        float flick = 0.82 + 0.18 * sin(uTime * 2.3 + vTPos.x * 3.0 + vTPos.y * 2.0);
        totalEmissiveRadiance += uGlowColor * eng.y * uRuneGlow * 7.0 * flick;
        `,
      );
  };
  mat.customProgramCacheKey = () => `elabs-metal-${opts.pattern === 3 ? "uv" : "std"}`;
  return mat as THREE.MeshStandardMaterial & { userData: { uniforms: MetalUniforms } };
}
