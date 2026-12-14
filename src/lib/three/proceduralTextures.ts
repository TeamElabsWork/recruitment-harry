import * as THREE from "three";
import { generateAshlar, generateFlagstones, generateMetal, mulberry32, type PBRPixels } from "./textureKernels";

/**
 * Procedural, tileable PBR textures generated on the client.
 *
 * The chamber ships no texture files: stone, flagstones and metal are
 * synthesised in a Web Worker (so the main thread, the preloader animation
 * and the other scenes building behind it stay responsive), and the rune
 * strips are drawn on a canvas here. Without Worker support the same kernels
 * run on the main thread, chunked so the browser can still paint.
 */

function dataTex(data: Uint8Array, size: number, srgb: boolean, anisotropy: number) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropy;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

export interface PBRSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  /** three.js ORM layout: R = ambient occlusion, G = roughness, B = cavity / wetness / patina mask */
  ormMap: THREE.Texture;
}

function toPBR(px: PBRPixels, aniso: number): PBRSet {
  return {
    map: dataTex(px.albedo, px.size, true, aniso),
    normalMap: dataTex(px.normal, px.size, false, aniso),
    ormMap: dataTex(px.orm, px.size, false, aniso),
  };
}

type PixelSets = { stone: PBRPixels; floor: PBRPixels; metal: PBRPixels };

/** Generate the three PBR sets in a worker; resolves null if workers are unavailable or fail. */
function generateInWorker(size: number, metalSize: number, onProgress: (p: number) => void): Promise<PixelSets | null> {
  if (typeof Worker === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./textureWorker.ts", import.meta.url), { type: "module" });
    } catch {
      resolve(null);
      return;
    }
    worker.onmessage = (e: MessageEvent<{ type: "progress"; p: number } | ({ type: "done" } & PixelSets)>) => {
      const d = e.data;
      if (d.type === "progress") onProgress(d.p);
      else {
        worker.terminate();
        resolve({ stone: d.stone, floor: d.floor, metal: d.metal });
      }
    };
    worker.onerror = () => {
      worker.terminate();
      resolve(null);
    };
    worker.postMessage({ size, metalSize });
  });
}

async function generateOnMainThread(size: number, metalSize: number, onProgress: (p: number) => void): Promise<PixelSets> {
  const parts = [0, 0, 0];
  const w = [0.4, 0.4, 0.2];
  const emit = () => onProgress(parts.reduce((s, p, i) => s + p * w[i], 0));
  const stone = await generateAshlar(size, (p) => ((parts[0] = p), emit()));
  const floor = await generateFlagstones(size, (p) => ((parts[1] = p), emit()));
  const metal = await generateMetal(metalSize, (p) => ((parts[2] = p), emit()));
  return { stone, floor, metal };
}

// ───────────────────────── rune strip ─────────────────────────

/**
 * A horizontal strip of original glyphs (white on black), used for engraved
 * and glowing runes. Glyphs are assembled from a small stroke vocabulary so
 * they read as an invented script rather than any real alphabet.
 */
function generateRuneStrip(width: number, height: number, glyphs: number, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const rnd = mulberry32(seed);
  const cell = width / glyphs;
  const pad = height * 0.2;
  ctx.lineWidth = Math.max(2, height * 0.07);

  for (let g = 0; g < glyphs; g++) {
    const x0 = g * cell + cell * 0.22;
    const x1 = (g + 1) * cell - cell * 0.22;
    const y0 = pad;
    const y1 = height - pad;
    const xm = (x0 + x1) / 2;
    const ym = (y0 + y1) / 2;
    ctx.beginPath();
    // every glyph has a stem
    const stemX = rnd() < 0.5 ? xm : rnd() < 0.5 ? x0 : x1;
    ctx.moveTo(stemX, y0);
    ctx.lineTo(stemX, y1);
    const strokes = 1 + Math.floor(rnd() * 3);
    for (let s = 0; s < strokes; s++) {
      const kind = Math.floor(rnd() * 6);
      if (kind === 0) {
        ctx.moveTo(x0, y0 + (y1 - y0) * rnd() * 0.5);
        ctx.lineTo(x1, y0 + (y1 - y0) * (0.5 + rnd() * 0.5));
      } else if (kind === 1) {
        ctx.moveTo(stemX, ym);
        ctx.lineTo(rnd() < 0.5 ? x0 : x1, rnd() < 0.5 ? y0 : y1);
      } else if (kind === 2) {
        ctx.moveTo(xm + (x1 - x0) * 0.35, y0 + (y1 - y0) * 0.3);
        ctx.arc(xm, y0 + (y1 - y0) * 0.3, (x1 - x0) * 0.35, 0, Math.PI, rnd() < 0.5);
      } else if (kind === 3) {
        const yy = y0 + (y1 - y0) * (0.25 + rnd() * 0.5);
        ctx.moveTo(x0, yy);
        ctx.lineTo(x1, yy);
      } else if (kind === 4) {
        ctx.moveTo(x0, y1);
        ctx.lineTo(xm, y0 + (y1 - y0) * 0.45);
        ctx.lineTo(x1, y1);
      } else {
        const r = (x1 - x0) * 0.12;
        ctx.moveTo(stemX + r, ym);
        ctx.arc(stemX, ym, r, 0, Math.PI * 2);
      }
    }
    ctx.stroke();
    // separator dot
    if (rnd() < 0.35) {
      ctx.beginPath();
      ctx.arc((g + 1) * cell, ym, ctx.lineWidth * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// ───────────────────────── public API ─────────────────────────

export interface ChamberTextures {
  stone: PBRSet;
  floor: PBRSet;
  metal: PBRSet;
  runes: THREE.CanvasTexture;
  runesFine: THREE.CanvasTexture;
}

let cache: Promise<ChamberTextures> | null = null;

export function generateChamberTextures(
  tier: "high" | "medium" | "low",
  maxAnisotropy: number,
  onProgress: (p: number) => void,
): Promise<ChamberTextures> {
  if (cache) {
    void cache.then(() => onProgress(1));
    return cache;
  }
  const size = tier === "high" ? 1024 : tier === "medium" ? 512 : 256;
  const metalSize = Math.min(size, 512);
  const aniso = Math.min(maxAnisotropy, tier === "high" ? 8 : 4);
  cache = (async () => {
    const pixelProgress = (p: number) => onProgress(p * 0.96);
    const px = (await generateInWorker(size, metalSize, pixelProgress)) ?? (await generateOnMainThread(size, metalSize, pixelProgress));
    const runes = generateRuneStrip(2048, 128, 36, 3);
    const runesFine = generateRuneStrip(2048, 96, 64, 11);
    onProgress(1);
    return { stone: toPBR(px.stone, aniso), floor: toPBR(px.floor, aniso), metal: toPBR(px.metal, aniso), runes, runesFine };
  })();
  return cache;
}
