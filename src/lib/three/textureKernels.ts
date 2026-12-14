
/**
 * Pure pixel kernels for the chamber's procedural PBR textures. No three.js
 * here, so this runs inside a Web Worker (textureWorker.ts) and hands raw
 * RGBA arrays back to the main thread; proceduralTextures.ts wraps them.
 */

// ───────────────────────── noise primitives ─────────────────────────

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class TileNoise {
  private perm = new Uint8Array(512);
  private vals = new Float32Array(256);
  constructor(seed: number) {
    const rnd = mulberry32(seed);
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) this.vals[i] = rnd();
  }
  private h(ix: number, iy: number) {
    return this.vals[this.perm[(this.perm[ix & 255] + iy) & 255]];
  }
  /** Value noise that tiles with integer `period` (≤ 256). */
  noise(x: number, y: number, period: number) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const x0 = ((xi % period) + period) % period;
    const y0 = ((yi % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = this.h(x0, y0);
    const b = this.h(x1, y0);
    const c = this.h(x0, y1);
    const d = this.h(x1, y1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  /** Fractal sum, tileable over the unit square when called with u,v ∈ [0,1). */
  fbm(u: number, v: number, baseFreq: number, octaves: number, gain = 0.5) {
    let sum = 0;
    let amp = 0.5;
    let f = baseFreq;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      sum += amp * this.noise(u * f, v * f, f);
      norm += amp;
      amp *= gain;
      f *= 2;
    }
    return sum / norm;
  }
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const nextFrame = () =>
  new Promise<void>((r) => {
    // In a worker (no window) just yield to the event loop: worker rAF may never fire.
    if (typeof window !== "undefined" && typeof requestAnimationFrame === "function") requestAnimationFrame(() => r());
    else setTimeout(r, 0);
  });

/** Row-chunked loop that yields to the browser and reports progress. */
async function forRows(size: number, onProgress: (p: number) => void, fn: (y: number) => void) {
  const budgetMs = 12;
  let start = performance.now();
  for (let y = 0; y < size; y++) {
    fn(y);
    if (performance.now() - start > budgetMs) {
      onProgress(y / size);
      await nextFrame();
      start = performance.now();
    }
  }
  onProgress(1);
}

function heightToNormal(height: Float32Array, size: number, strength: number, out: Uint8Array) {
  for (let y = 0; y < size; y++) {
    const yu = ((y - 1 + size) % size) * size;
    const yd = ((y + 1) % size) * size;
    const yc = y * size;
    for (let x = 0; x < size; x++) {
      const xl = (x - 1 + size) % size;
      const xr = (x + 1) % size;
      const dx = (height[yc + xr] - height[yc + xl]) * strength;
      const dy = (height[yd + x] - height[yu + x]) * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (yc + x) * 4;
      out[i] = (-dx * inv * 0.5 + 0.5) * 255;
      out[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
      out[i + 2] = (inv * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  }
}


export interface PBRPixels {
  size: number;
  albedo: Uint8Array;
  normal: Uint8Array;
  /** three.js ORM layout: R = ambient occlusion, G = roughness, B = cavity / wetness / patina mask */
  orm: Uint8Array;
}

// ───────────────────────── ashlar stone blocks ─────────────────────────

export async function generateAshlar(size: number, onProgress: (p: number) => void): Promise<PBRPixels> {
  const n = new TileNoise(7);
  const albedo = new Uint8Array(size * size * 4);
  const orm = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  const rows = 4;
  const cols = 2;
  const mortar = 0.007;

  await forRows(size, onProgress, (py) => {
    const v = py / size;
    const row = Math.floor(v * rows);
    const by = v * rows - row;
    const rowShift = row % 2 === 0 ? 0 : 0.5 / cols;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const su = (u + rowShift) % 1;
      const col = Math.floor(su * cols);
      const bx = su * cols - col;
      // block-local edge distance in texture units, roughened by noise
      const ex = Math.min(bx, 1 - bx) / cols;
      const ey = Math.min(by, 1 - by) / rows;
      const chip = (n.fbm(u, v, 24, 3) - 0.5) * 0.018;
      const edge = Math.min(ex, ey) + chip;
      const groove = smoothstep(mortar * 0.4, mortar * 2.2, edge);

      const id = (row * 31 + col * 17 + 5) % 97;
      const tint = 0.82 + ((id * 53) % 29) / 29 * 0.3;
      const broad = n.fbm(u, v, 3, 4);
      const fine = n.fbm(u, v, 32, 3);
      const grain = n.fbm(u, v, 96, 2);
      // vertical damp streaks running down from the top of each block
      const streak = smoothstep(0.55, 0.85, n.fbm(u * 1, v * 0.15, 16, 3)) * (1 - by * 0.6);

      // faces bulge slightly towards their centres, like hand-dressed ashlar
      const dome = Math.sqrt(Math.min(1, edge / (0.5 / rows)));
      const h = groove * (0.5 + dome * 0.08 + broad * 0.22 + fine * 0.1 + grain * 0.05);
      height[py * size + px] = h;

      const ao = 0.45 + 0.55 * smoothstep(0, mortar * 4, edge);
      let shade = tint * (0.62 + broad * 0.45 + fine * 0.2) * ao * (1 - streak * 0.28);
      if (groove < 0.5) shade *= 0.55;
      const i = (py * size + px) * 4;
      // weathered grey with faint green-brown variation
      const warm = n.fbm(u, v, 6, 2);
      // cool grey-green limestone with faint warm veins
      albedo[i] = Math.min(255, shade * (100 + warm * 16));
      albedo[i + 1] = Math.min(255, shade * (108 + (1 - warm) * 10));
      albedo[i + 2] = Math.min(255, shade * (104 + (1 - warm) * 8));
      albedo[i + 3] = 255;
      orm[i] = ao * 255;
      orm[i + 1] = Math.min(255, (0.92 - fine * 0.2 - streak * 0.35) * 255);
      orm[i + 2] = (1 - groove) * 255;
      orm[i + 3] = 255;
    }
  });
  const normal = new Uint8Array(size * size * 4);
  heightToNormal(height, size, size / 140, normal);
  return { size, albedo, normal, orm };
}

// ───────────────────────── wet flagstone floor ─────────────────────────

export async function generateFlagstones(size: number, onProgress: (p: number) => void): Promise<PBRPixels> {
  const n = new TileNoise(19);
  const albedo = new Uint8Array(size * size * 4);
  const orm = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  const rows = 3;
  const grout = 0.008;

  await forRows(size, onProgress, (py) => {
    const v = py / size;
    const row = Math.floor(v * rows);
    const by = v * rows - row;
    const cols = row === 1 ? 2 : 3;
    const shift = row === 1 ? 0.25 : row === 2 ? 0.17 : 0;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const su = (u + shift) % 1;
      const col = Math.floor(su * cols);
      const bx = su * cols - col;
      const ex = Math.min(bx, 1 - bx) / cols;
      const ey = Math.min(by, 1 - by) / rows;
      const wobble = (n.fbm(u, v, 12, 3) - 0.5) * 0.012;
      const edge = Math.min(ex, ey) + wobble;
      const groove = smoothstep(grout * 0.3, grout * 2.5, edge);

      const id = row * 7 + col * 3;
      const tiltX = ((id * 37) % 11) / 11 - 0.5;
      const tiltY = ((id * 23) % 13) / 13 - 0.5;
      const broad = n.fbm(u, v, 4, 4);
      const fine = n.fbm(u, v, 48, 3);
      const crack = smoothstep(0.495, 0.5, n.fbm(u, v, 9, 4)) * (1 - smoothstep(0.5, 0.505, n.fbm(u, v, 9, 4)));

      const h = groove * (0.6 + (tiltX * (bx - 0.5) + tiltY * (by - 0.5)) * 0.25 + broad * 0.18 + fine * 0.06) - crack * 0.05;
      height[py * size + px] = h;

      // puddles collect in low areas and grout lines
      const puddleField = n.fbm(u, v, 3, 3);
      const wet = Math.max(smoothstep(0.52, 0.6, puddleField + (1 - groove) * 0.25), 1 - groove);

      const tint = 0.8 + (((id * 41) % 17) / 17) * 0.28;
      const ao = 0.5 + 0.5 * smoothstep(0, grout * 4, edge);
      let shade = tint * (0.55 + broad * 0.4 + fine * 0.18) * ao * (1 - wet * 0.35);
      if (groove < 0.4) shade *= 0.5;
      const i = (py * size + px) * 4;
      albedo[i] = Math.min(255, shade * 96);
      albedo[i + 1] = Math.min(255, shade * 100);
      albedo[i + 2] = Math.min(255, shade * 94);
      albedo[i + 3] = 255;
      orm[i] = ao * 255;
      orm[i + 1] = Math.max(0, Math.min(255, (0.62 - wet * 0.52 + fine * 0.12) * 255));
      orm[i + 2] = wet * 255;
      orm[i + 3] = 255;
    }
  });
  const normal = new Uint8Array(size * size * 4);
  heightToNormal(height, size, size / 110, normal);
  return { size, albedo, normal, orm };
}

// ───────────────────────── scratched, weathered metal ─────────────────────────

export async function generateMetal(size: number, onProgress: (p: number) => void): Promise<PBRPixels> {
  const n = new TileNoise(41);
  const rnd = mulberry32(99);
  const scratch = new Float32Array(size * size);

  // Rasterise a few hundred fine scratches (wrapping at the edges).
  const count = Math.round(size * 0.9);
  for (let s = 0; s < count; s++) {
    const x0 = rnd() * size;
    const y0 = rnd() * size;
    const ang = rnd() < 0.6 ? rnd() * 0.5 - 0.25 + (rnd() < 0.5 ? 0 : Math.PI / 2) : rnd() * Math.PI;
    const len = (0.02 + rnd() * rnd() * 0.25) * size;
    const depth = 0.25 + rnd() * 0.75;
    const steps = Math.ceil(len);
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const fade = Math.sin(t * Math.PI);
      const x = Math.floor(x0 + Math.cos(ang) * k + size) % size;
      const y = Math.floor(y0 + Math.sin(ang) * k + size) % size;
      const i = y * size + x;
      scratch[i] = Math.max(scratch[i], depth * fade);
    }
  }
  onProgress(0.3);

  const albedo = new Uint8Array(size * size * 4);
  const orm = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  await forRows(size, (p) => onProgress(0.3 + p * 0.6), (py) => {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const broad = n.fbm(u, v, 4, 4);
      const fine = n.fbm(u, v, 40, 3);
      const pitting = smoothstep(0.68, 0.78, n.fbm(u, v, 80, 2));
      const sc = scratch[py * size + px];
      const i = (py * size + px) * 4;
      height[py * size + px] = broad * 0.25 + fine * 0.08 - sc * 0.12 - pitting * 0.1;
      const val = 0.72 + broad * 0.28 + sc * 0.22 - pitting * 0.25;
      albedo[i] = albedo[i + 1] = albedo[i + 2] = Math.min(255, val * 255);
      albedo[i + 3] = 255;
      // scratches are polished; tarnish patches are rough
      const rough = 0.42 + broad * 0.32 + fine * 0.12 - sc * 0.3 + pitting * 0.2;
      orm[i] = (1 - pitting * 0.5) * 255;
      orm[i + 1] = Math.max(0, Math.min(255, rough * 255));
      orm[i + 2] = smoothstep(0.45, 0.75, broad) * 255; // tarnish / patina mask
      orm[i + 3] = 255;
    }
  });
  const normal = new Uint8Array(size * size * 4);
  heightToNormal(height, size, size / 90, normal);
  onProgress(1);
  return { size, albedo, normal, orm };
}

