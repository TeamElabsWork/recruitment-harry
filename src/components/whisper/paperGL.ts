/**
 * The open journal, drawn entirely in shaders.
 *
 * Pass 1 (once per resize) bakes the book into a texture: tooled leather
 * boards, a stack of deckled pages, fibres, foxing, tide-line stains, aged
 * edges, the gutter's shadow and a curled corner.
 * Pass 2 (every frame) lights it by a flickering candle, ripples the page
 * where ink is absorbed, and lays the ink from the ink layer into the paper:
 * feathering along the fibres, wet sheen, soaking, and the eerie dissolve.
 */

export type Rect = [number, number, number, number];

export interface BookLayout {
  w: number; // css px
  h: number;
  cover: Rect;
  pageL: Rect | null;
  pageR: Rect;
  spread: boolean;
}

export interface FrameUniforms {
  time: number;
  light: [number, number, number]; // x, y (css px), intensity
  ripple: [number, number, number, number]; // cx, cy (css px), t (s), amplitude
  soak: number;
  bleed: number;
  dissolve: number;
  ghost: number;
  inkDry: [number, number, number];
  inkWet: [number, number, number];
  center: [number, number];
}

const VERT = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const COMMON = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return s;
}
float sdBox(vec2 p, vec4 r){
  vec2 c = (r.xy + r.zw) * 0.5; vec2 h = (r.zw - r.xy) * 0.5;
  vec2 d = abs(p - c) - h;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec2 cssPos(){ return vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr; }
`;

const BAKE = `${COMMON}
uniform vec4 uCover;
uniform vec4 uPageL;
uniform vec4 uPageR;
uniform float uSpread;

mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// Parchment: tone, stains with tide lines, foxing, fibres, grain, burnt edges.
vec3 paper(vec2 p, vec4 r, float side){
  vec2 size = r.zw - r.xy;
  vec3 c = vec3(0.84, 0.76, 0.60);
  float tone = fbm(p * 0.0045 + side * 7.0);
  c *= 0.86 + 0.22 * tone;
  // broad water/tea stains with darker tide lines
  float s = fbm(p * 0.006 + vec2(3.1, side * 4.0));
  float stain = smoothstep(0.6, 0.74, s);
  float tide = smoothstep(0.012, 0.0, abs(s - 0.615)) * smoothstep(0.35, 0.7, noise(p * 0.02));
  c = mix(c, c * vec3(0.9, 0.8, 0.64), stain * 0.22);
  c = mix(c, c * vec3(0.78, 0.64, 0.48), tide * 0.18);
  // foxing: small rust spots
  vec2 g = p / 34.0;
  vec2 gi = floor(g);
  float h = hash(gi + side * 13.0);
  vec2 cc = gi + vec2(0.2) + 0.6 * vec2(hash(gi + 1.7), hash(gi + 9.3));
  float rr = length(g - cc) / (0.05 + 0.14 * hash(gi + 4.1));
  float spot = step(0.9, h) * smoothstep(1.0, 0.2, rr + 0.35 * noise(p * 0.4));
  c = mix(c, vec3(0.55, 0.36, 0.2), spot * 0.38);
  // fibres: long thin anisotropic streaks at a few angles
  float fib = 0.0;
  for (int i = 0; i < 3; i++){
    float a = float(i) * 1.9 + 0.4;
    vec2 q = rot(a) * p;
    float n = noise(q * vec2(0.035, 0.9) + float(i) * 11.0);
    fib += smoothstep(0.78, 0.86, n) * (0.5 + 0.5 * noise(q * 0.02));
  }
  c += (fib * 0.03) * vec3(1.0, 0.95, 0.85);
  c -= smoothstep(0.84, 0.92, noise(rot(2.4) * p * vec2(0.05, 1.3))) * 0.02;
  // tooth of the paper
  c *= 0.955 + 0.07 * hash(floor(p * 1.5));
  // aged, slightly burnt edges
  float inside = -sdBox(p, r);
  float an = fbm(p * 0.025 + side);
  float edge = 1.0 - smoothstep(0.0, 26.0 * (0.45 + an), inside);
  c = mix(c, c * vec3(0.6, 0.44, 0.28), edge * 0.7);
  // gutter: pages dive into the spine; outer edge falls away gently
  float gx = side < 0.5 ? (r.z - p.x) : (p.x - r.x);
  float gutter = mix(0.38, 1.0, smoothstep(0.0, size.x * 0.24, gx));
  gutter *= 1.0 + 0.05 * smoothstep(size.x * 0.1, size.x * 0.5, gx);
  float ox = side < 0.5 ? (p.x - r.x) : (r.z - p.x);
  gutter *= mix(0.86, 1.0, smoothstep(0.0, size.x * 0.12, ox));
  if (uSpread < 0.5) gutter = mix(0.55, 1.0, smoothstep(0.0, size.x * 0.12, p.x - r.x)) * mix(0.88, 1.0, smoothstep(0.0, size.x * 0.1, r.z - p.x));
  c *= gutter;
  return c;
}

// Ragged (deckled) page edge, alpha
float deckle(vec2 p, vec4 r, float seed){
  float d = sdBox(p, r);
  float n = noise(p * 0.32 + seed) * 2.2 + noise(p * 1.4 + seed) * 0.9;
  return smoothstep(0.7, -0.7, d + n - 1.2);
}

vec3 leather(vec2 p){
  float n = fbm(p * 0.07);
  float cells = abs(noise(p * 0.22) - 0.5) * 2.0;
  vec3 c = vec3(0.17, 0.075, 0.06) * (0.62 + 0.75 * n);
  c *= 0.85 + 0.25 * smoothstep(0.0, 0.5, cells);
  c *= 1.0 + 0.4 * smoothstep(0.6, 0.95, fbm(p * 0.012 + 3.0)); // scuffs
  return c;
}

void main(){
  vec2 p = cssPos();
  vec4 col = vec4(0.0);
  // soft shadow of the book on the desk
  float sd = sdBox(p - vec2(4.0, 9.0), uCover);
  float shadow = (1.0 - smoothstep(-12.0, 24.0, sd)) * 0.7;
  col = vec4(0.0, 0.0, 0.0, shadow);

  // leather boards with rounded corners
  vec4 cv = uCover;
  float dc = sdBox(p, cv + vec4(10.0, 10.0, -10.0, -10.0)) - 10.0;
  if (dc < 1.0){
    float a = smoothstep(1.0, -1.0, dc);
    vec3 lc = leather(p);
    // worn, lighter rim
    lc *= 1.0 + 0.55 * smoothstep(-9.0, 0.0, dc);
    // a blind-tooled border line, faintly gilt
    float tool = smoothstep(1.2, 0.0, abs(dc + 9.0));
    lc = mix(lc, vec3(0.5, 0.38, 0.18), tool * 0.35);
    if (uSpread > 0.5){
      float sx = abs(p.x - (cv.x + cv.z) * 0.5);
      lc *= mix(0.35, 1.0, smoothstep(0.0, 26.0, sx));
    } else {
      float sx = p.x - cv.x;
      lc *= mix(0.5, 1.0, smoothstep(0.0, 22.0, sx));
    }
    col = mix(col, vec4(lc, 1.0), a);
  }

  // the stack of pages under each page: a few offset deckled sheets
  // which page this pixel belongs to (one paper evaluation per pixel)
  bool hasL = uPageL.z > uPageL.x;
  bool left = hasL && p.x < (uPageL.z + uPageR.x) * 0.5;
  vec4 r = left ? uPageL : uPageR;
  float side = left ? 0.0 : 1.0;
  float outward = left ? -1.0 : 1.0;
  // the stack of sheets beneath: a few offset deckled edges
  for (int k = 3; k >= 1; k--){
    float fk = float(k);
    vec4 rk = r + vec4(outward < 0.0 ? -fk * 1.7 : 0.0, -fk * 0.6, outward > 0.0 ? fk * 1.7 : 0.0, fk * 1.9);
    float sa = deckle(p, rk, fk * 13.0);
    vec3 sc = vec3(0.62, 0.53, 0.4) * (0.75 + 0.1 * fk) * (0.9 + 0.1 * hash(floor(p * 0.7)));
    col = mix(col, vec4(sc, 1.0), sa);
  }
  float pa = deckle(p, r, 0.0);
  if (pa > 0.0){
    col = mix(col, vec4(paper(p, r, side), 1.0), pa);
  }

  // Curled outer corner of the active page: a folded-back flap with its shadow.
  vec4 R = uPageR;
  vec2 C = R.zw;
  vec2 n = normalize(vec2(1.0, 0.85));
  float u = dot(C - p, n);
  float Rc = min(R.z - R.x, R.w - R.y) * 0.075;
  if (u < Rc && -sdBox(p, R) > -1.0){
    // the corner is folded away: show the sheet beneath, shadowed
    vec3 under = vec3(0.6, 0.51, 0.38) * (0.65 + 0.3 * smoothstep(0.0, Rc, u));
    col = vec4(under, 1.0);
  }
  vec2 mirror = p + 2.0 * (u - Rc) * n;
  if (u > Rc && u < Rc * 2.0 && sdBox(mirror, R) < 0.0){
    float f = (u - Rc) / Rc;
    vec3 back = vec3(0.86, 0.79, 0.64) * (0.78 + 0.3 * sin(f * 3.14159 * 0.5)) * (0.94 + 0.08 * noise(p * 0.8));
    col = vec4(back, 1.0);
  } else if (u > Rc * 2.0 && u < Rc * 2.6 && -sdBox(p, R) > 0.0){
    col.rgb *= mix(0.72, 1.0, smoothstep(Rc * 2.0, Rc * 2.6, u));
  }

  gl_FragColor = vec4(col.rgb * col.a, col.a);
}
`;

const FRAME = `${COMMON}
uniform sampler2D uPaper;
uniform sampler2D uInk;
uniform vec4 uPageR;
uniform vec4 uRipple;
uniform vec3 uLight;
uniform float uTime;
uniform float uSoak;
uniform float uBleed;
uniform float uDissolve;
uniform float uGhost;
uniform vec3 uInkDry;
uniform vec3 uInkWet;
uniform vec2 uInkTexel;
uniform vec2 uCenter;
uniform float uSpreadW;

void main(){
  vec2 p = cssPos();
  // A ring of ripple travelling out from where the ink is drunk.
  vec2 d = p - uRipple.xy;
  float dist = length(d);
  float t = uRipple.z;
  float x = dist - t * 150.0;
  float env = exp(-x * x / (2.0 * 70.0 * 70.0)) * exp(-t * 1.1) * uRipple.w * step(0.0, t);
  float ph = x * 0.08;
  float wave = sin(ph) * env;
  float slope = cos(ph) * env;
  vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
  vec2 sp = p + dir * wave * 5.0;

  vec2 tuv = vec2(sp.x * uDpr / uRes.x, 1.0 - sp.y * uDpr / uRes.y);
  vec4 base = texture2D(uPaper, tuv);
  vec3 col = base.rgb;
  float a = base.a;

  vec2 psize = uPageR.zw - uPageR.xy;
  vec2 iuv = (sp - uPageR.xy) / psize;
  if (iuv.x > 0.0 && iuv.y > 0.0 && iuv.x < 1.0 && iuv.y < 1.0){
    // As the ink sinks, the letters are drawn slightly inward.
    vec2 suv = uCenter + (iuv - uCenter) * (1.0 + uSoak * 0.012 + max(uDissolve, 0.0) * 0.02);
    vec4 k = texture2D(uInk, suv);
    float rad = 1.0 + uBleed * 3.2 + uSoak * 3.0;
    // grainy blur: the kernel turns per pixel, so the bleed reads as fibre, not copies
    float halo = 0.0;
    float spin = noise(sp * 0.45) * 9.0;
    for (int i = 0; i < 12; i++){
      float fi = float(i);
      float ang = fi * 2.39996 + spin;
      float rr = rad * sqrt((fi + 0.5) / 12.0);
      halo += texture2D(uInk, suv + vec2(cos(ang), sin(ang)) * rr * uInkTexel).r;
    }
    halo /= 12.0;
    if (k.r + halo > 0.002){
      vec2 pp = iuv * psize;
      // fibres wick the ink outward unevenly
      float fib = noise(vec2(pp.x * 0.9 + pp.y * 0.35, pp.y * 0.12 - pp.x * 0.05)) * 0.6 + noise(pp * 0.55) * 0.4;
      float feather = smoothstep(0.04, 0.7, halo) * smoothstep(0.25, 0.85, fib) * uBleed;
      float ink = max(k.r, feather * 0.5);
      float dens = 0.62 + 0.38 * clamp(k.b * 1.4, 0.0, 1.0) + 0.25 * k.g + uSoak * 0.4;

      // dissolve: a noise field eaten from the centre outward, in step with the ripple
      float dn = noise(sp * 0.05) * 0.55 + noise(sp * 0.19) * 0.3 + fib * 0.15;
      float dc = length((iuv - uCenter) * vec2(1.0, 1.25));
      float field = dn * 0.5 + dc * 1.1;
      float keep = smoothstep(uDissolve - 0.06, uDissolve + 0.05, field);
      float front = smoothstep(uDissolve + 0.22, uDissolve, field) * keep * step(-0.2, uDissolve);
      ink = max(ink, halo * front * 0.85);
      float A = clamp(ink * dens, 0.0, 1.0) * keep;
      vec3 inkc = mix(uInkDry, uInkWet, clamp(k.g * 1.3 + uSoak * 0.7 + front * 0.6, 0.0, 1.0));
      col = mix(col, inkc * a, A * 0.97);
      // wet ink catches the candle
      col += vec3(1.0, 0.82, 0.55) * k.g * k.r * 0.07 * uLight.z * a;
      // the ghost of what was written, a tea-coloured bruise that fades
      float eaten = 1.0 - keep;
      float ghost = smoothstep(0.0, 0.7, mix(k.r, halo, 0.6)) * eaten * uGhost;
      col = mix(col, col * vec3(0.66, 0.5, 0.38), ghost * 0.55);
      // a damp, slightly darker ring at the eating edge
      float rim = smoothstep(0.08, 0.0, abs(field - uDissolve)) * step(0.0, uDissolve) * smoothstep(0.0, 0.3, halo);
      col *= 1.0 - rim * 0.25;
    }
  }

  // Candlelight: warm, uneven, flickering; the rest falls into shadow.
  vec2 L = uLight.xy;
  float ld = length(p - L);
  float reach = uSpreadW * 0.62;
  float lit = 0.3 + uLight.z * 0.78 * exp(-ld * ld / (2.0 * reach * reach));
  vec3 warm = vec3(1.0, 0.8, 0.58);
  col *= mix(vec3(0.75, 0.8, 0.9), warm, 0.75) * lit;
  // ripple catches the light
  col += vec3(1.0, 0.84, 0.6) * slope * 0.07 * a * lit;
  col = max(col, 0.0);
  gl_FragColor = vec4(col, a);
}
`;

function compileOnly(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

/**
 * Link without blocking the main thread where the browser allows it
 * (KHR_parallel_shader_compile): the driver compiles in the background
 * while we poll once a frame.
 */
async function program(gl: WebGLRenderingContext, fs: string) {
  const ext = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  const p = gl.createProgram()!;
  const v = compileOnly(gl, gl.VERTEX_SHADER, VERT);
  const f = compileOnly(gl, gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (ext) {
    while (!gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) {
      await new Promise((r) => requestAnimationFrame(r));
      if (gl.isContextLost()) throw new Error("context lost");
    }
  }
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`shader: ${gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p)}`);
  }
  return p;
}

export class PaperGL {
  private gl: WebGLRenderingContext;
  private bake!: WebGLProgram;
  private frame!: WebGLProgram;
  private buf: WebGLBuffer;
  private paperTex: WebGLTexture;
  private fbo: WebGLFramebuffer;
  private inkTex: WebGLTexture;
  private loc = new Map<string, WebGLUniformLocation | null>();
  private layout: BookLayout | null = null;
  private dpr = 1;
  lost = false;

  private constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("webgl unavailable");
    this.gl = gl;
    this.buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.paperTex = this.tex();
    this.inkTex = this.tex();
    this.fbo = gl.createFramebuffer()!;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
    });
  }

  /** Create the renderer once both programs have linked. */
  static async create(canvas: HTMLCanvasElement) {
    const r = new PaperGL(canvas);
    const [bake, frame] = await Promise.all([program(r.gl, BAKE), program(r.gl, FRAME)]);
    r.bake = bake;
    r.frame = frame;
    return r;
  }

  private tex() {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private u(p: WebGLProgram, name: string) {
    const key = `${p === this.bake ? "b" : "f"}:${name}`;
    if (!this.loc.has(key)) this.loc.set(key, this.gl.getUniformLocation(p, name));
    return this.loc.get(key)!;
  }

  /** Re-bake the book for a new size. */
  resize(layout: BookLayout, dpr: number) {
    const gl = this.gl;
    this.layout = layout;
    this.dpr = dpr;
    const W = Math.max(2, Math.round(layout.w * dpr));
    const H = Math.max(2, Math.round(layout.h * dpr));
    this.canvas.width = W;
    this.canvas.height = H;

    gl.bindTexture(gl.TEXTURE_2D, this.paperTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.paperTex, 0);
    gl.viewport(0, 0, W, H);
    gl.useProgram(this.bake);
    const b = this.bake;
    gl.uniform2f(this.u(b, "uRes"), W, H);
    gl.uniform1f(this.u(b, "uDpr"), dpr);
    gl.uniform4f(this.u(b, "uCover"), ...layout.cover);
    gl.uniform4f(this.u(b, "uPageL"), ...(layout.pageL ?? ([0, 0, 0, 0] as Rect)));
    gl.uniform4f(this.u(b, "uPageR"), ...layout.pageR);
    gl.uniform1f(this.u(b, "uSpread"), layout.spread ? 1 : 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Upload the ink layer (only when it changed). */
  uploadInk(src: HTMLCanvasElement) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.inkTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }

  render(f: FrameUniforms, inkW: number, inkH: number) {
    const gl = this.gl;
    const L = this.layout;
    if (!L || this.lost) return;
    const p = this.frame;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.paperTex);
    gl.uniform1i(this.u(p, "uPaper"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.inkTex);
    gl.uniform1i(this.u(p, "uInk"), 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(this.u(p, "uRes"), this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u(p, "uDpr"), this.dpr);
    gl.uniform4f(this.u(p, "uPageR"), ...L.pageR);
    gl.uniform4f(this.u(p, "uRipple"), ...f.ripple);
    gl.uniform3f(this.u(p, "uLight"), ...f.light);
    gl.uniform1f(this.u(p, "uTime"), f.time);
    gl.uniform1f(this.u(p, "uSoak"), f.soak);
    gl.uniform1f(this.u(p, "uBleed"), f.bleed);
    gl.uniform1f(this.u(p, "uDissolve"), f.dissolve);
    gl.uniform1f(this.u(p, "uGhost"), f.ghost);
    gl.uniform3f(this.u(p, "uInkDry"), ...f.inkDry);
    gl.uniform3f(this.u(p, "uInkWet"), ...f.inkWet);
    gl.uniform2f(this.u(p, "uInkTexel"), 1 / Math.max(1, inkW), 1 / Math.max(1, inkH));
    gl.uniform2f(this.u(p, "uCenter"), ...f.center);
    gl.uniform1f(this.u(p, "uSpreadW"), Math.max(L.w, L.h * 1.1));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.paperTex);
    gl.deleteTexture(this.inkTex);
    gl.deleteFramebuffer(this.fbo);
    gl.deleteBuffer(this.buf);
    gl.deleteProgram(this.bake);
    gl.deleteProgram(this.frame);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
