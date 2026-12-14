import * as THREE from "three";

/**
 * Procedurally modelled wands. Each is a lathe with a few hundred profile
 * rings, then carved: helical grooves in the grip, incised collars and flutes
 * (wand A), or knots and an off-round, branch-like shaft (wand B). Inlays are
 * separate meshes: gold rings and a gold wire laid in the helical groove, or
 * bone rings and a bone pommel.
 */

export type WandKind = "carved" | "gnarled";

export interface WandParts {
  body: THREE.BufferGeometry;
  /** Metal or bone details */
  inlay: THREE.BufferGeometry;
  /** Distance from pommel to tip, along +Y */
  length: number;
}

const gauss = (t: number, c: number, w: number) => Math.exp(-((t - c) * (t - c)) / (2 * w * w));

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normalised radius at t (0 = pommel, 1 = tip), as a fraction of length. */
function profile(kind: WandKind, t: number, knots: { c: number; a: number; w: number }[]) {
  let r: number;
  if (kind === "carved") {
    const handle = 0.0335 + 0.0045 * Math.sin((Math.PI * Math.min(1, Math.max(0, t - 0.09))) / 0.27);
    const shaft = 0.0255 + (0.0072 - 0.0255) * Math.pow(Math.max(0, (t - 0.37) / 0.63), 0.85);
    r = t < 0.37 ? handle : shaft;
    r += 0.022 * gauss(t, 0.032, 0.018); // pommel knob
    r -= 0.009 * gauss(t, 0.066, 0.008); // neck
    r += 0.011 * gauss(t, 0.088, 0.0055); // lower ring
    r += 0.012 * gauss(t, 0.352, 0.006); // collar
    r += 0.005 * gauss(t, 0.372, 0.0035);
    r -= 0.0045 * gauss(t, 0.362, 0.003);
  } else {
    const base = 0.038 + (0.0078 - 0.038) * Math.pow(t, 0.8);
    r = base;
    r += 0.012 * gauss(t, 0.035, 0.022); // swollen root end
    r += 0.006 * gauss(t, 0.29, 0.03);
    for (const k of knots) r += k.a * gauss(t, k.c, k.w);
  }
  // round the tip
  if (t > 0.975) r *= Math.sqrt(Math.max(0, (1 - t) / 0.025));
  return r;
}

export function buildWand(kind: WandKind, length: number, seed: number, segments = 72, rings = 320): WandParts {
  const rand = rng(seed);
  const knots =
    kind === "gnarled"
      ? Array.from({ length: 7 }, (_, i) => ({ c: 0.2 + i * 0.1 + rand() * 0.05, a: 0.004 + rand() * 0.006, w: 0.008 + rand() * 0.01 }))
      : [];

  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  pts.push(new THREE.Vector2(profile(kind, 0, knots) * length * 0.82, 0.0015 * length));
  for (let i = 0; i <= rings; i++) {
    const t = 0.004 + (i / rings) * 0.996;
    pts.push(new THREE.Vector2(profile(kind, t, knots) * length, t * length));
  }
  const geo = new THREE.LatheGeometry(pts, segments);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const n = pts.length;

  // Carving: displace each vertex radially by angle and height.
  const twist = kind === "carved" ? 15 : 4.5;
  for (let i = 0; i <= segments; i++) {
    for (let j = 0; j < n; j++) {
      const idx = i * n + j;
      const x = pos.getX(idx);
      const y = pos.getY(idx);
      const z = pos.getZ(idx);
      const r = Math.hypot(x, z);
      if (r < 1e-6) continue;
      const th = Math.atan2(x, z);
      const t = y / length;
      let k = 1;
      if (kind === "carved") {
        // three-start helical grooves in the grip
        const grip = Math.min(1, Math.max(0, (t - 0.105) / 0.02)) * Math.min(1, Math.max(0, (0.335 - t) / 0.02));
        k -= 0.15 * grip * Math.pow(Math.max(0, Math.cos(3 * th - t * twist * 3)), 10);
        // shallow flutes below the collar, fading up the shaft
        const flute = Math.min(1, Math.max(0, (t - 0.385) / 0.015)) * Math.max(0, 1 - (t - 0.385) / 0.2);
        k -= 0.06 * flute * Math.pow(Math.max(0, Math.cos(8 * th)), 3);
        // incised rings
        k -= 0.11 * gauss(t, 0.41, 0.0022) + 0.11 * gauss(t, 0.425, 0.0022) + 0.08 * gauss(t, 0.08, 0.0018);
      } else {
        // off-round, slowly twisting branch
        k += 0.07 * Math.sin(2 * th + t * twist * 6.28) * Math.min(1, t * 6);
        k += 0.035 * Math.sin(5 * th - t * 20 + seed) * Math.min(1, t * 6);
        // bark-like fine ridges
        k -= 0.025 * Math.pow(Math.abs(Math.sin(9 * th + t * 30)), 6) * smoothRange(t, 0.12, 0.9);
      }
      pos.setX(idx, x * k);
      pos.setZ(idx, z * k);
    }
  }
  geo.computeVertexNormals();
  // weld the lathe seam normals
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let j = 0; j < n; j++) {
    const a = j;
    const b = segments * n + j;
    v.set(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize();
    nor.setXYZ(a, v.x, v.y, v.z);
    nor.setXYZ(b, v.x, v.y, v.z);
  }

  const parts: THREE.BufferGeometry[] = [];
  const ring = (t: number, tube: number, grow = 1) => {
    const g = new THREE.TorusGeometry(profile(kind, t, knots) * length * grow, tube * length, 10, 64);
    g.rotateX(Math.PI / 2);
    g.translate(0, t * length, 0);
    parts.push(g);
  };

  if (kind === "carved") {
    ring(0.088, 0.0042, 0.98);
    ring(0.352, 0.0046, 0.98);
    ring(0.372, 0.0022, 1.0);
    ring(0.41, 0.0016, 0.93);
    ring(0.425, 0.0016, 0.93);
    // gold wire inlaid along each helical groove
    for (let s = 0; s < 3; s++) {
      const curvePts: THREE.Vector3[] = [];
      for (let i = 0; i <= 120; i++) {
        const t = 0.115 + (i / 120) * 0.21;
        const th = (t * twist * 3 + s * Math.PI * 2) / 3;
        const r = profile(kind, t, knots) * length * 0.875;
        curvePts.push(new THREE.Vector3(Math.sin(th) * r, t * length, Math.cos(th) * r));
      }
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 160, 0.0026 * length, 6, false));
    }
    // pommel finial
    const cap = new THREE.SphereGeometry(0.012 * length, 20, 12);
    cap.translate(0, -0.004 * length, 0);
    parts.push(cap);
  } else {
    // bone pommel and ferrules
    const capPts: THREE.Vector2[] = [new THREE.Vector2(0, -0.012 * length)];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const r = (0.034 + 0.016 * Math.sin(Math.PI * t * 0.9 + 0.2)) * length * (t < 0.15 ? 0.6 + t * 2.6 : 1);
      capPts.push(new THREE.Vector2(r, (-0.012 + t * 0.07) * length));
    }
    capPts.push(new THREE.Vector2(0.03 * length, 0.06 * length));
    parts.push(new THREE.LatheGeometry(capPts, 48));
    ring(0.075, 0.0045, 0.98);
    ring(0.31, 0.0032, 1.0);
    ring(0.325, 0.0022, 1.0);
  }

  const inlay = mergeSimple(parts);
  parts.forEach((p) => p.dispose());
  return { body: geo, inlay, length };
}

function smoothRange(t: number, a: number, b: number) {
  return Math.min(1, Math.max(0, (t - a) / 0.03)) * Math.min(1, Math.max(0, (b - t) / 0.03));
}

/** Merge non-indexed/indexed geometries that share position+normal attributes. */
function mergeSimple(list: THREE.BufferGeometry[]) {
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let count = 0;
  for (const g of geos) count += g.attributes.position.count;
  const p = new Float32Array(count * 3);
  const nn = new Float32Array(count * 3);
  let o = 0;
  for (const g of geos) {
    p.set(g.attributes.position.array as Float32Array, o * 3);
    nn.set(g.attributes.normal.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  }
  geos.forEach((g, i) => g !== list[i] && g.dispose());
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(p, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nn, 3));
  out.computeBoundingSphere();
  return out;
}

// ───────────────────────── wood ─────────────────────────

function valueNoise(seed: number, periodX: number, periodY = 256) {
  const rand = rng(seed);
  const size = 256;
  const table = new Float32Array(size * size);
  for (let i = 0; i < table.length; i++) table[i] = rand();
  const at = (ix: number, iy: number) => {
    const x = ((ix % periodX) + periodX) % periodX;
    const y = ((iy % periodY) + periodY) % periodY;
    return table[y * size + (x % size)];
  };
  return (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
    const b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
    return a + (b - a) * sy;
  };
}

export interface WoodSpec {
  dark: [number, number, number];
  light: [number, number, number];
  seed: number;
  /** Ring-line density around the wand */
  lines: number;
}

/**
 * Long-grain wood: rings stretched along the length (canvas Y = wand length,
 * X wraps around the circumference and tiles seamlessly), with pores and a
 * slight figure. Returns a colour map and a matching bump map.
 */
export function woodTextures({ dark, light, seed, lines }: WoodSpec) {
  const W = 256;
  const H = 1024;
  const n1 = valueNoise(seed, 4);
  const n2 = valueNoise(seed + 7, 16);
  const n3 = valueNoise(seed + 13, 96);
  const colImg = new ImageData(W, H);
  const bumpImg = new ImageData(W, H);
  const col = colImg.data;
  const bump = bumpImg.data;
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const warp = 1.4 * n1(u * 4, v * 5) + 0.45 * n2(u * 16, v * 22);
      const s = u * lines + warp;
      const ring = Math.pow(0.5 + 0.5 * Math.sin(s * Math.PI * 2), 3);
      const pore = n3(u * 96, v * 9);
      const figure = n2(u * 16, v * 60);
      let k = 0.55 * ring + 0.25 * figure + 0.2 * pore;
      k = Math.min(1, Math.max(0, k));
      const i = (y * W + x) * 4;
      col[i] = light[0] + (dark[0] - light[0]) * k;
      col[i + 1] = light[1] + (dark[1] - light[1]) * k;
      col[i + 2] = light[2] + (dark[2] - light[2]) * k;
      col[i + 3] = 255;
      const b = 255 * (1 - 0.6 * ring - 0.4 * Math.pow(pore, 3));
      bump[i] = bump[i + 1] = bump[i + 2] = b;
      bump[i + 3] = 255;
    }
  }
  const make = (img: ImageData, srgb: boolean) => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    c.getContext("2d")!.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: make(colImg, true), bump: make(bumpImg, false) };
}

/** Low-contrast stone noise for the standing stones. */
export function stoneTexture(seed: number) {
  const S = 256;
  const n1 = valueNoise(seed, 8, 8);
  const n2 = valueNoise(seed + 3, 32, 32);
  const n3 = valueNoise(seed + 9, 128, 128);
  const img = new ImageData(S, S);
  const data = img.data;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const k = 0.5 * n1(u * 8, v * 8) + 0.3 * n2(u * 32, v * 32) + 0.2 * n3(u * 128, v * 128);
      const crack = Math.pow(1 - Math.abs(n2(u * 32 + 5, v * 32) - 0.5) * 2, 18);
      const g = 255 * Math.max(0, k - crack * 0.5);
      const i = (y * S + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = g;
      data[i + 3] = 255;
    }
  const c = document.createElement("canvas");
  c.width = c.height = S;
  c.getContext("2d")!.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
