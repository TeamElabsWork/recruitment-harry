/// <reference lib="webworker" />
import { generateAshlar, generateFlagstones, generateMetal } from "./textureKernels";

/** Builds the chamber's PBR pixel data off the main thread (see proceduralTextures.ts). */
self.onmessage = async (e: MessageEvent<{ size: number; metalSize: number }>) => {
  const { size, metalSize } = e.data;
  const parts = [0, 0, 0];
  const w = [0.4, 0.4, 0.2];
  let last = 0;
  const emit = () => {
    const p = parts.reduce((s, v, i) => s + v * w[i], 0);
    if (p - last > 0.02 || p >= 1) {
      last = p;
      self.postMessage({ type: "progress", p });
    }
  };
  const stone = await generateAshlar(size, (p) => ((parts[0] = p), emit()));
  const floor = await generateFlagstones(size, (p) => ((parts[1] = p), emit()));
  const metal = await generateMetal(metalSize, (p) => ((parts[2] = p), emit()));
  const buffers = [stone, floor, metal].flatMap((s) => [s.albedo.buffer, s.normal.buffer, s.orm.buffer]) as ArrayBuffer[];
  self.postMessage({ type: "done", stone, floor, metal }, buffers);
};
