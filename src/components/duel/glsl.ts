/* All shaders for the duel. Output is linear HDR; bloom picks up anything above 1. */

export const NOISE = /* glsl */ `
  float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
  float hash21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return s;
  }
  float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
  /* An invented glyph: a random subset of strokes on a 3x3 lattice. Distance in cell units. */
  float glyph(vec2 uv, float id) {
    float d = 9.0;
    float h0 = hash11(id * 3.17 + 1.0), h1 = hash11(id * 7.31 + 2.0), h2 = hash11(id * 1.93 + 3.0), h3 = hash11(id * 5.71 + 4.0);
    d = min(d, seg(uv, vec2(0.5, 0.12), vec2(0.5, 0.88)));
    if (h0 > 0.45) d = min(d, seg(uv, vec2(0.2, 0.2), vec2(0.5, 0.5)));
    if (h0 < 0.6) d = min(d, seg(uv, vec2(0.8, 0.2), vec2(0.5, 0.5)));
    if (h1 > 0.5) d = min(d, seg(uv, vec2(0.2, 0.8), vec2(0.5, 0.62)));
    if (h1 < 0.4) d = min(d, seg(uv, vec2(0.8, 0.8), vec2(0.5, 0.62)));
    if (h2 > 0.55) d = min(d, seg(uv, vec2(0.25, 0.35), vec2(0.75, 0.35)));
    if (h2 < 0.3) d = min(d, abs(length(uv - vec2(0.5, 0.72)) - 0.14));
    if (h3 > 0.6) d = min(d, seg(uv, vec2(0.25, 0.12), vec2(0.75, 0.12)));
    if (h3 < 0.25) d = min(d, seg(uv, vec2(0.2, 0.55), vec2(0.35, 0.88)));
    return d;
  }
`;

// ───────────────────────── floor ─────────────────────────

export const FLOOR_VERT = /* glsl */ `
  varying vec2 vP;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vP = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const FLOOR_FRAG = /* glsl */ `
  uniform float uTime, uArrive, uCharge, uLock, uShock, uShockAmp, uScorch, uFlash, uBeamA, uBeamB, uSettle;
  uniform vec3 uC, uTipA, uTipB, uColA, uColB, uGold;
  varying vec2 vP;
  ${NOISE}
  float line(float d, float w) { float aa = fwidth(d) * 1.2; return 1.0 - smoothstep(w - aa, w + aa, d); }
  float segDist3(vec3 p, vec3 a, vec3 b) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(1e-4, dot(ba, ba)), 0.0, 1.0); return length(pa - ba * h); }
  float band(float r, float a, float r0, float r1, float N, float seed, float w) {
    if (r < r0 || r > r1) return 0.0;
    float u = (a / 6.28318 + 0.5) * N;
    float id = floor(u);
    vec2 uv = vec2(fract(u), (r - r0) / (r1 - r0));
    uv.x = (uv.x - 0.5) * (6.28318 * r / N) / (r1 - r0) + 0.5; // square cells
    float d = glyph(uv, id + seed) * (r1 - r0);
    return line(d, w);
  }
  void main() {
    vec2 p = vP;
    float r = length(p);
    float a = atan(p.y, p.x);

    // stone slabs
    float n = fbm(p * 0.55);
    float n2 = fbm(p * 2.7 + 7.0);
    vec3 stone = mix(vec3(0.004, 0.005, 0.005), vec3(0.02, 0.021, 0.019), n * 0.65 + n2 * 0.35);
    float ringJ = min(min(abs(r - 3.6), abs(r - 6.6)), abs(r - 9.7));
    float segs = r < 3.6 ? 8.0 : (r < 6.6 ? 16.0 : 24.0);
    float radJ = abs(fract(a / 6.28318 * segs + (r < 6.6 ? 0.0 : 0.5)) - 0.5) * 6.28318 / segs * r;
    float joint = max(line(ringJ, 0.02), r > 1.2 ? line(radJ, 0.018) : 0.0);
    stone *= 1.0 - 0.75 * joint;

    // engraved geometry
    float eng = 0.0;
    eng += line(abs(r - 1.15), 0.018) + line(abs(r - 2.35), 0.02) + line(abs(r - 3.25), 0.02);
    eng += line(abs(r - 7.35), 0.03) + line(abs(r - 7.55), 0.012) + line(abs(r - 8.85), 0.012) + line(abs(r - 9.05), 0.03);
    // two interlaced triangles
    for (int k = 0; k < 6; k++) {
      float a0 = float(k) * 2.0944 + (k < 3 ? 0.0 : 1.0472) + 1.5708;
      float a1 = a0 + 2.0944;
      vec2 P0 = vec2(cos(a0), sin(a0)) * 7.35, P1 = vec2(cos(a1), sin(a1)) * 7.35;
      eng += line(seg(p, P0, P1), 0.022);
    }
    // radial ticks
    float tick = abs(fract(a / 6.28318 * 72.0) - 0.5) * 6.28318 / 72.0 * r;
    eng += (r > 9.1 && r < 9.45) ? line(tick, 0.015) : 0.0;
    float runes = band(r, a, 7.72, 8.68, 40.0, 0.0, 0.035) + band(r, a, 2.5, 3.1, 18.0, 50.0, 0.022);
    eng = clamp(eng + runes, 0.0, 1.0);

    // energy: gold at rest, green on A's side, red on B's
    float side = smoothstep(-3.0, 3.0, p.x);
    float sweep = 0.55 + 0.45 * sin(a * 2.0 - uTime * 0.9 + r * 0.6);
    float ignite = smoothstep(r - 1.0, r + 1.0, uArrive * 12.0); // runes light from the centre out
    vec3 runeCol = uGold * (0.25 + 0.35 * sweep) * ignite * (0.5 + 0.5 * uArrive);
    vec3 duelTint = mix(uColA, uColB, side) * (uCharge * 0.35 + uLock * 0.45) * (0.6 + 0.4 * sweep);
    float shock = exp(-pow((r - uShock) / 0.45, 2.0)) * uShockAmp;
    vec3 glow = runeCol + duelTint + mix(uColA, uColB, side) * shock * 1.6 + vec3(1.0, 0.8, 0.55) * shock * 1.2;
    vec3 engr = stone * 0.3 + glow;

    // light pools: wand tips, beams, collision
    vec3 P3 = vec3(p.x, 0.0, p.y);
    float dA = length(P3 - uTipA), dB = length(P3 - uTipB), dC = length(P3 - uC);
    float bA = segDist3(P3, uTipA, uC), bB = segDist3(P3, uTipB, uC);
    vec3 light = vec3(0.02, 0.025, 0.03) * (0.5 + uArrive);
    light += uColA * (uCharge * 0.8 / (1.0 + dA * dA * 1.4) + uBeamA * 0.8 / (1.0 + bA * bA * 2.2));
    light += uColB * (uCharge * 0.8 / (1.0 + dB * dB * 1.4) + uBeamB * 0.8 / (1.0 + bB * bB * 2.2));
    light += mix(uColA, uColB, 0.5 + 0.3 * sin(uTime * 7.0)) * uLock * 1.2 / (1.0 + dC * dC * 1.1);
    light += vec3(1.0, 0.8, 0.6) * uFlash * 2.0 / (1.0 + dC * dC * 0.25);

    // a faint polished sheen: light pools read as reflections on dark stone
    vec3 col = stone * (1.0 + light * 14.0) + light * 0.035;
    col = mix(col, engr + stone * light * 8.0 + light * 0.05, eng);

    // scorched ring left by the burst
    vec2 q = p - uC.xz;
    float qr = length(q);
    float cn = fbm(q * 2.2 + 4.0);
    float crack = 1.0 - smoothstep(0.0, 0.035, abs(cn - 0.5));
    float zone = smoothstep(0.4, 1.0, qr) * smoothstep(2.6, 1.4, qr);
    float flick = 0.6 + 0.4 * sin(uTime * 1.7 + cn * 20.0);
    col *= 1.0 - 0.6 * uScorch * smoothstep(2.4, 0.3, qr);
    col += vec3(1.0, 0.38, 0.1) * crack * zone * uScorch * flick * 0.9;

    // the floor runs on into darkness, matching the sky's horizon
    col = mix(col, vec3(0.002, 0.003, 0.003), smoothstep(10.5, 22.0, r));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// ───────────────────────── sky ─────────────────────────

export const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SKY_FRAG = /* glsl */ `
  uniform float uTime, uEnergyA, uEnergyB, uFlash;
  uniform vec3 uColA, uColB;
  varying vec3 vDir;
  ${NOISE}
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 zen = vec3(0.0025, 0.0035, 0.005);
    vec3 hor = vec3(0.004, 0.006, 0.006);
    vec3 col = mix(hor, zen, smoothstep(-0.05, 0.6, h));
    vec2 sp = d.xz / (abs(h) + 0.35);
    float neb = fbm(sp * 1.4 + vec2(uTime * 0.01, 0.0)) * fbm(sp * 3.1 - vec2(0.0, uTime * 0.007));
    col += vec3(0.012, 0.02, 0.018) * neb * smoothstep(0.02, 0.5, h);
    // stars
    vec2 sc = vec2(atan(d.z, d.x) * 120.0, h * 120.0);
    vec2 cell = floor(sc);
    float s = hash21(cell);
    float sd = length(fract(sc) - 0.5 - (vec2(hash21(cell + 3.1), hash21(cell + 7.7)) - 0.5) * 0.6);
    float star = step(0.986, s) * smoothstep(0.12, 0.0, sd) * (0.5 + 0.5 * sin(uTime * (1.0 + s * 3.0) + s * 50.0));
    col += vec3(0.7, 0.75, 0.8) * star * smoothstep(0.05, 0.3, h) * 0.6;
    // horizon glow from the duel
    float hz = exp(-abs(h) * 7.0);
    col += uColA * uEnergyA * hz * 0.012 * smoothstep(0.4, -0.6, d.x);
    col += uColB * uEnergyB * hz * 0.012 * smoothstep(-0.4, 0.6, d.x);
    col += vec3(1.0, 0.75, 0.5) * uFlash * hz * 0.02;
    col *= smoothstep(-0.25, 0.0, h) * 0.85 + 0.15;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// ───────────────────────── beams ─────────────────────────

/* Unit cylinder along +X from 0 to 1, radius 1, scaled to (length, r, r). */
export const BEAM_VERT = /* glsl */ `
  uniform float uTime, uLen, uWob, uHead, uSeed, uBulge;
  varying float vX; varying float vA; varying vec3 vN; varying vec3 vV;
  void main() {
    vec3 p = position;
    float x = p.x;
    float taper = mix(0.3, 1.0, smoothstep(0.0, 0.05, x)) * mix(1.0, 0.35, smoothstep(0.8, 1.0, x) * uHead);
    float bulge = 1.0 + uBulge * (sin(x * uLen * 5.0 - uTime * 16.0 + uSeed) + 0.5 * sin(x * uLen * 11.0 + uTime * 9.0));
    p.yz *= taper * bulge;
    float env = sin(3.14159 * x);
    p.y += env * uWob * sin(x * uLen * 1.9 - uTime * 5.0 + uSeed);
    p.z += env * uWob * cos(x * uLen * 1.6 - uTime * 4.1 + uSeed);
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vec4 mv = viewMatrix * wp;
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    vX = x;
    vA = atan(position.z, position.y);
    gl_Position = projectionMatrix * mv;
  }
`;

export const BEAM_FRAG = /* glsl */ `
  uniform float uTime, uLen, uIntensity, uPow, uWhite, uSpeed, uSeed, uNoise;
  uniform vec3 uColor;
  varying float vX; varying float vA; varying vec3 vN; varying vec3 vV;
  ${NOISE}
  void main() {
    float facing = abs(dot(normalize(vN), normalize(vV)));
    float body = pow(facing, uPow);
    float l = vX * uLen;
    float flow = fbm(vec2(l * 1.6 - uTime * uSpeed, vA * 0.9 + uSeed));
    float streak = pow(fbm(vec2(l * 4.0 - uTime * uSpeed * 1.8, vA * 2.2 - uTime)), 2.0);
    float lum = mix(1.0, 0.45 + 1.1 * flow + 1.4 * streak, uNoise);
    float ends = smoothstep(0.0, 0.07, vX) * smoothstep(1.0, 0.97, vX);
    vec3 c = mix(uColor, vec3(1.0, 0.98, 0.92), pow(facing, 5.0) * uWhite);
    gl_FragColor = vec4(c * body * lum * ends * uIntensity, 1.0);
    #include <colorspace_fragment>
  }
`;

// ───────────────────────── orb / sparkle / halo (camera-facing quad) ─────────────────────────

export const ORB_VERT = /* glsl */ `
  uniform float uScale;
  varying vec2 vUv;
  void main() {
    vUv = position.xy;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uScale;
    gl_Position = projectionMatrix * mv;
  }
`;

export const ORB_FRAG = /* glsl */ `
  uniform float uTime, uIntensity, uStar, uRays, uRing, uSeed;
  uniform vec3 uColA, uColB;
  uniform vec2 uSplit;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 uv = vUv;
    float d = length(uv);
    float ang = atan(uv.y, uv.x);
    float core = exp(-d * d * 30.0);
    float glow = exp(-d * 4.2) * 0.55;
    float rays = pow(fbm(vec2(ang * 2.6 + uSeed, d * 3.0 - uTime * 2.5)), 3.0) * exp(-d * 2.4) * 2.2 * uRays;
    float star = (exp(-abs(uv.x) * 60.0) * exp(-abs(uv.y) * 3.5) + exp(-abs(uv.y) * 60.0) * exp(-abs(uv.x) * 3.5)) * uStar;
    float ring = exp(-pow((d - 0.72) / 0.05, 2.0)) * uRing;
    float sideN = dot(uv, uSplit) + (fbm(uv * 4.0 + uTime * 1.5) - 0.5) * 0.5;
    vec3 c = mix(uColB, uColA, smoothstep(-0.12, 0.12, sideN));
    vec3 col = c * (glow + rays + ring * 1.5) + mix(c, vec3(1.0, 0.97, 0.9), 0.75) * (core * 3.0 + star * 1.6);
    col *= smoothstep(1.0, 0.75, d) * uIntensity;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// ───────────────────────── particles ─────────────────────────

export const DOT_FRAG = /* glsl */ `
  varying vec3 vCol; varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    gl_FragColor = vec4(vCol * a * vAlpha, 1.0);
    #include <colorspace_fragment>
  }
`;

const BASIS = /* glsl */ `
  void basis(vec3 f, out vec3 r1, out vec3 r2) {
    vec3 up = abs(f.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    r1 = normalize(cross(f, up)); r2 = cross(f, r1);
  }
`;

/* Helix of motes running along a beam from uStart toward uEnd. aSeed = random vec4. */
export const SPIRAL_VERT = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uFill, uIntensity, uSize, uPR;
  uniform vec3 uStart, uEnd, uColor;
  varying vec3 vCol; varying float vAlpha;
  ${BASIS}
  void main() {
    vec3 dir = uEnd - uStart; float L = max(0.001, length(dir)); vec3 f = dir / L;
    vec3 r1, r2; basis(f, r1, r2);
    float s = fract(aSeed.x + uTime * (0.45 + aSeed.y * 0.5));
    float along = s * uFill;
    float spin = aSeed.w > 0.5 ? 1.0 : -1.0;
    float ang = aSeed.z * 6.2832 + along * L * 3.2 * spin - uTime * 5.0 * spin;
    float rad = (0.1 + aSeed.w * 0.32) * (0.4 + 0.6 * sin(3.14159 * clamp(s, 0.0, 1.0)));
    vec3 p = uStart + f * along * L + (r1 * cos(ang) + r2 * sin(ang)) * rad;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.5 + aSeed.y) * uPR / max(0.5, -mv.z);
    vAlpha = uIntensity * smoothstep(0.0, 0.1, s) * smoothstep(1.0, 0.85, s);
    vCol = mix(uColor, vec3(1.0), 0.35);
  }
`;

/* Motes spiralling into a wand tip while it charges. */
export const CHARGE_VERT = /* glsl */ `
  attribute vec4 aSeed; attribute vec3 aDir;
  uniform float uTime, uCharge, uSize, uPR;
  uniform vec3 uTip, uColor;
  varying vec3 vCol; varying float vAlpha;
  void main() {
    float life = fract(aSeed.x + uTime * (0.35 + aSeed.y * 0.45));
    float rad = (1.0 - life) * (0.5 + aSeed.z * 1.5) * (0.6 + 0.4 * uCharge);
    float a = life * 5.0 * (aSeed.w > 0.5 ? 1.0 : -1.0);
    vec3 d = normalize(aDir);
    vec3 dr = vec3(d.x * cos(a) - d.z * sin(a), d.y, d.x * sin(a) + d.z * cos(a));
    vec3 p = uTip + dr * rad;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.4 + aSeed.y * 0.8) * (0.5 + life) * uPR / max(0.5, -mv.z);
    vAlpha = uCharge * smoothstep(0.0, 0.3, life) * 1.6;
    vCol = mix(uColor, vec3(1.0), life * life * 0.6);
  }
`;

/* Sparks thrown off the locked collision point, looping. */
export const SPARK_VERT = /* glsl */ `
  attribute vec4 aSeed; attribute vec3 aDir;
  uniform float uTime, uLock, uSize, uPR;
  uniform vec3 uC, uColA, uColB;
  varying vec3 vCol; varying float vAlpha;
  void main() {
    float life = fract(aSeed.x + uTime * (0.7 + aSeed.y * 0.9));
    vec3 v = normalize(aDir) * (1.2 + aSeed.z * 3.4);
    vec3 p = uC + v * life * 0.75 + vec3(0.0, -3.2, 0.0) * life * life * 0.5;
    p.y = max(p.y, 0.03);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.4 + aSeed.w * 0.6) * (1.0 - life * 0.6) * uPR / max(0.5, -mv.z);
    vAlpha = uLock * pow(1.0 - life, 1.4) * 2.2;
    vCol = mix(aSeed.w > 0.5 ? uColA : uColB, vec3(1.0, 0.9, 0.7), (1.0 - life) * 0.5);
  }
`;

/* The burst: one-shot, scrubbed by uBurst (0..1). */
export const BURST_VERT = /* glsl */ `
  attribute vec4 aSeed; attribute vec3 aDir;
  uniform float uBurst, uSize, uPR;
  uniform vec3 uC, uColA, uColB;
  varying vec3 vCol; varying float vAlpha;
  void main() {
    float b = clamp(uBurst * (0.75 + aSeed.y * 0.5), 0.0, 1.0);
    float e = 1.0 - pow(1.0 - b, 3.0);
    vec3 v = normalize(aDir) * (3.0 + aSeed.z * 9.0);
    vec3 p = uC + v * e + vec3(0.0, -5.0, 0.0) * b * b;
    p.y = max(p.y, 0.04 + aSeed.x * 0.05);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.4 + aSeed.w * 0.9) * (1.0 - b * 0.5) * uPR / max(0.5, -mv.z);
    vAlpha = step(0.0001, uBurst) * pow(1.0 - b, 1.6) * 2.4;
    vec3 c = aSeed.x < 0.4 ? uColA : (aSeed.x < 0.8 ? uColB : vec3(1.0, 0.7, 0.35));
    vCol = mix(c, vec3(1.0, 0.95, 0.85), pow(1.0 - b, 4.0) * 0.6);
  }
`;

/* Ambient embers rising through the arena; and a slower layer of dust. */
export const EMBER_VERT = /* glsl */ `
  attribute vec4 aSeed; attribute vec3 aHome;
  uniform float uTime, uSize, uPR, uHeat, uRise;
  uniform vec3 uColor, uColA, uColB;
  varying vec3 vCol; varying float vAlpha;
  void main() {
    float H = 9.0;
    float y = mod(aHome.y + uTime * uRise * (0.4 + aSeed.x * 0.8), H);
    float sw = uTime * (0.2 + aSeed.y * 0.3) + aSeed.z * 6.28;
    vec3 p = vec3(aHome.x + sin(sw) * 0.6, y, aHome.z + cos(sw * 0.8) * 0.6);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.4 + aSeed.w) * uPR / max(0.5, -mv.z);
    float flick = 0.55 + 0.45 * sin(uTime * (2.0 + aSeed.x * 5.0) + aSeed.w * 40.0);
    vAlpha = smoothstep(0.0, 0.8, y) * smoothstep(H, H - 2.5, y) * flick * uHeat;
    float side = smoothstep(-4.0, 4.0, p.x);
    vCol = mix(uColor, mix(uColA, uColB, side), 0.0);
  }
`;

// ───────────────────────── shockwave ─────────────────────────

export const SHELL_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec4 mv = viewMatrix * wp;
    vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
    gl_Position = projectionMatrix * mv;
  }
`;

export const SHELL_FRAG = /* glsl */ `
  uniform float uAmp, uTime;
  uniform vec3 uColA, uColB;
  varying vec3 vN; varying vec3 vV; varying vec3 vP;
  ${NOISE}
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
    float n = fbm(vP.xy * 3.0 + uTime) * 0.8 + 0.4;
    vec3 c = mix(uColA, uColB, smoothstep(-0.3, 0.3, vP.x)) * 0.8 + vec3(0.25, 0.2, 0.15);
    gl_FragColor = vec4(c * rim * n * uAmp, 1.0);
    #include <colorspace_fragment>
  }
`;

export const RUNESTRIP_VERT = /* glsl */ `
  varying vec2 vUv; varying vec3 vW;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vW = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const RUNESTRIP_FRAG = /* glsl */ `
  uniform float uTime, uArrive, uFlash, uCharge;
  uniform vec3 uGold, uColA, uColB;
  varying vec2 vUv; varying vec3 vW;
  ${NOISE}
  void main() {
    float cells = 7.0;
    float v = vUv.y * cells;
    float id = floor(v) + floor(vW.x * 3.0 + vW.z * 5.0) * 13.0;
    vec2 uv = vec2(vUv.x, fract(v));
    float d = glyph(uv, id) / cells * 2.0;
    float aa = fwidth(d) * 1.5;
    float g = 1.0 - smoothstep(0.02 - aa, 0.02 + aa, d);
    float side = smoothstep(-5.0, 5.0, vW.x);
    float wave = 0.5 + 0.5 * sin(uTime * 1.3 - vUv.y * 5.0 + vW.x);
    float lit = smoothstep(vUv.y - 0.2, vUv.y + 0.2, uArrive * 1.2);
    vec3 c = uGold * (0.35 + 0.4 * wave) * lit + mix(uColA, uColB, side) * uCharge * 1.4 + vec3(1.0, 0.85, 0.6) * uFlash * 3.0;
    gl_FragColor = vec4(c * g, 1.0);
    #include <colorspace_fragment>
  }
`;

/* Horizontal shockwave: a thin bright ring on a flat quad, with a faint turbulent wake. */
export const SHOCK_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = position.xz; // the quad lies flat (rotated into XZ)
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SHOCK_FRAG = /* glsl */ `
  uniform float uAmp, uR, uTime;
  uniform vec3 uColA, uColB;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float d = length(vUv);
    float w = 0.05 / max(uR, 0.2);
    float ring = exp(-pow((d - 0.96) / w, 2.0));
    float wake = smoothstep(0.96, 0.75, d) * smoothstep(0.5, 0.93, d) * fbm(vUv * 7.0 + uTime) * 0.12;
    vec3 c = mix(uColA, uColB, smoothstep(-0.4, 0.4, vUv.x));
    vec3 col = (mix(c, vec3(1.0, 0.9, 0.75), 0.55) * ring * 2.2 + c * wake) * uAmp;
    gl_FragColor = vec4(col * smoothstep(1.0, 0.98, d), 1.0);
    #include <colorspace_fragment>
  }
`;
