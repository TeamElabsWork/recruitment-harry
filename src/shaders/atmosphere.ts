import * as THREE from "three";
import { NOISE_GLSL } from "./chunks";

/** Fog uniforms/chunks so custom transparent materials fade with scene fog. */
const FOG_PARS_V = "#include <fog_pars_vertex>";
const FOG_V = "#include <fog_vertex>";
const FOG_PARS_F = "#include <fog_pars_fragment>";

// ───────────────────────── candle flame (instanced billboards) ─────────────────────────

export function createFlameMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uIntensity: { value: 1 } },
    transparent: true,
    depthWrite: false,
    // colour is already weighted, so add it straight (One, One)
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = aSeed;
        vec4 center = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        float flick = 1.0 + 0.14 * sin(uTime * 13.0 + aSeed * 40.0) + 0.08 * sin(uTime * 7.3 + aSeed * 13.0);
        float scale = length(instanceMatrix[0].xyz);
        vec3 pos = center.xyz
          + right * position.x * scale
          + vec3(0.0, 1.0, 0.0) * position.y * scale * flick;
        pos += right * sin(uTime * 2.1 + aSeed * 10.0) * 0.012 * position.y * scale * 8.0;
        gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec2 vUv;
      varying float vSeed;
      // The quad is 1.6 x 2.2 units; the flame itself occupies x in [-0.25, 0.25], y in [0, 1.25].
      void main() {
        float lx = (vUv.x - 0.5) * 1.6;
        float ly = vUv.y * 2.2 - 0.3;
        float x = lx / 0.25;
        float y = ly / 1.25;
        float w = 0.62 * pow(max(sin(3.14159 * pow(clamp(y, 0.0, 1.0), 0.62)), 0.0), 0.85) + 1e-4;
        float d = abs(x) / w;
        float inside = step(0.0, y) * step(y, 1.0);
        float body = inside * smoothstep(1.0, 0.15, d) * smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.55, y);
        float core = inside * smoothstep(0.55, 0.0, d) * smoothstep(0.7, 0.18, y) * smoothstep(0.02, 0.2, y);
        // keep the HDR range modest: AgX tone mapping bleaches very bright oranges to white
        vec3 col = mix(vec3(0.95, 0.28, 0.04), vec3(1.0, 0.62, 0.22), core);
        col += vec3(1.0, 0.85, 0.6) * core * core * 0.55;
        float base = smoothstep(0.24, 0.02, y) * smoothstep(1.0, 0.3, d);
        col = mix(col, vec3(0.3, 0.42, 1.0), base * 0.5 * inside);
        // soft warm glow around the flame (light scattering in the dusty air)
        vec2 g = vec2(lx, (ly - 0.5) * 0.75);
        float glow = exp(-dot(g, g) * 7.0) * 0.55 + exp(-dot(g, g) * 30.0) * 0.5;
        vec3 outCol = col * body * 1.7 + vec3(1.0, 0.55, 0.22) * glow * 0.9;
        float a = clamp(max(body, glow), 0.0, 1.0);
        gl_FragColor = vec4(outCol * uIntensity, a);
      }`,
  });
}

/** Soft halo sprite around each flame (cheap fake light bleed). */
export function createHaloMaterial(color = new THREE.Color("#ffb066")) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uColor: { value: color }, uTime: { value: 0 }, uIntensity: { value: 1 } },
    ]),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: true,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      varying vec2 vUv;
      varying float vFlick;
      ${FOG_PARS_V}
      void main() {
        vUv = uv;
        vFlick = 0.85 + 0.15 * sin(uTime * 9.0 + aSeed * 31.0);
        vec4 center = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float scale = length(instanceMatrix[0].xyz);
        vec4 mvPosition = viewMatrix * center;
        mvPosition.xy += position.xy * scale;
        gl_Position = projectionMatrix * mvPosition;
        ${FOG_V}
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying float vFlick;
      ${FOG_PARS_F}
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float a = pow(max(1.0 - d, 0.0), 2.2) * 0.55 * vFlick * uIntensity;
        gl_FragColor = vec4(uColor * a, a);
        #ifdef USE_FOG
          float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
          gl_FragColor.rgb *= 1.0 - fogFactor;
        #endif
      }`,
  });
}

// ───────────────────────── floating dust ─────────────────────────

export function createDustMaterial(pixelRatio: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uSize: { value: 26 },
      uHeight: { value: 16 },
      uWarm: { value: new THREE.Color("#ffcf8a") },
      uCool: { value: new THREE.Color("#9fb8d8") },
      uBoost: { value: 0 },
      uOpacity: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime, uPixelRatio, uSize, uHeight, uBoost;
      varying float vAlpha;
      varying float vWarm;
      void main() {
        vec3 p = position;
        float t = uTime * 0.06 + aSeed * 12.0;
        p.x += sin(t * 1.3 + aSeed * 6.0) * 0.7 + sin(t * 0.37) * 0.4;
        p.z += cos(t * 0.9 + aSeed * 4.0) * 0.6;
        p.y = mod(p.y + uTime * 0.05 * (0.25 + aSeed) + sin(t) * 0.3, uHeight);
        vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
        float dist = -mv.z;
        gl_PointSize = uSize * uPixelRatio * (0.35 + aSeed * 0.9) / max(dist, 0.5);
        float twinkle = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed) + aSeed * 40.0);
        vAlpha = smoothstep(0.6, 3.0, dist) * smoothstep(40.0, 18.0, dist) * twinkle * (0.55 + uBoost);
        vWarm = smoothstep(2.0, 9.0, p.y);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uWarm, uCool;
      uniform float uOpacity;
      varying float vAlpha;
      varying float vWarm;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        vec3 col = mix(uCool, uWarm, vWarm);
        gl_FragColor = vec4(col * a * vAlpha * 0.9 * uOpacity, a * vAlpha);
      }`,
  });
}

// ───────────────────────── volumetric light shaft ─────────────────────────

export function createShaftMaterial(color: THREE.ColorRepresentation, opacity = 0.18) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      ${NOISE_GLSL}
      void main() {
        float facing = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float edge = pow(facing, 2.2);
        // uv.y = 1 at the source (top of cylinder), 0 at the floor
        float along = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float n = fbm3(vec2(vUv.x * 9.0, vUv.y * 3.0 + uTime * 0.04));
        float streaks = 0.55 + 0.45 * n;
        float a = edge * along * streaks * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
}

// ───────────────────────── drifting fog sheet ─────────────────────────

export function createFogSheetMaterial(color: THREE.ColorRepresentation, opacity = 0.35) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uSeed: { value: Math.random() * 100 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vCamFade;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float d = distance(cameraPosition, wp.xyz);
        vCamFade = smoothstep(1.5, 7.0, d);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity, uSeed;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vCamFade;
      ${NOISE_GLSL}
      void main() {
        vec2 p = vUv * vec2(4.0, 1.6) + vec2(uTime * 0.012 + uSeed, uSeed * 0.3);
        float n = fbm3(p + fbm3(p * 1.7 - uTime * 0.008));
        float edges = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
        float a = smoothstep(0.35, 0.85, n) * edges * uOpacity * vCamFade;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
}

// ───────────────────────── light beyond the gate ─────────────────────────

export function createBeyondGlowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uColorA: { value: new THREE.Color("#ffd9a0") },
      uColorB: { value: new THREE.Color("#c27b2c") },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uIntensity;
      uniform vec3 uColorA, uColorB;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float core = exp(-r * r * 4.0);
        float halo = exp(-r * 1.8);
        float rays = 0.75 + 0.25 * fbm3(vec2(atan(p.y, p.x) * 4.0, r * 2.0 - uTime * 0.15));
        vec3 col = mix(uColorB, uColorA, core) * (core * 4.0 + halo * 1.2) * rays;
        float a = clamp((core + halo * 0.6) * uIntensity, 0.0, 1.0);
        gl_FragColor = vec4(col * uIntensity, a);
      }`,
  });
}

// ───────────────────────── glowing rune decal ─────────────────────────

/**
 * Runes painted onto stone. `uReveal` sweeps along the strip (0..1) so the
 * glyphs can ignite one after another; unlit glyphs read as dark engraving.
 */
export function createRuneDecalMaterial(runes: THREE.Texture, color: THREE.ColorRepresentation, repeat = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      tRunes: { value: runes },
      uColor: { value: new THREE.Color(color) },
      uReveal: { value: 0 },
      uIntensity: { value: 1 },
      uRepeat: { value: repeat },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tRunes;
      uniform vec3 uColor;
      uniform float uReveal, uIntensity, uRepeat, uTime;
      varying vec2 vUv;
      void main() {
        float g = texture2D(tRunes, vec2(vUv.x * uRepeat, vUv.y)).r;
        float lit = smoothstep(uReveal + 0.04, uReveal - 0.01, vUv.x);
        float pulse = 0.8 + 0.2 * sin(uTime * 2.0 + vUv.x * 30.0);
        vec3 glow = uColor * g * lit * uIntensity * pulse * 4.0;
        // engraved (unlit) glyphs darken the stone slightly
        float carve = g * (1.0 - lit) * 0.55;
        gl_FragColor = vec4(glow, max(carve, g * lit));
        if (lit < 0.01) gl_FragColor = vec4(0.0, 0.0, 0.0, carve);
      }`,
  });
}
