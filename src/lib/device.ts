import type { DeviceProfile, QualityTier } from "@/stores/experience";

/** Feature-detect WebGL2 (falls back to WebGL1) without keeping a context alive. */
function detectWebGL(): { ok: boolean; renderer: string; maxTex: number } {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true }) as WebGLRenderingContext | null);
    if (!gl) return { ok: false, renderer: "", maxTex: 0 };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    const maxTex = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 2048;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { ok: true, renderer, maxTex };
  } catch {
    return { ok: false, renderer: "", maxTex: 0 };
  }
}

/**
 * Laptop/desktop GPUs that share memory with the CPU (Intel UHD/Iris/Arc iGPU,
 * AMD Radeon "Graphics"/Vega/7x0M APUs, e.g. the Ryzen 7 8840HS's Radeon 780M).
 * They run the chamber at roughly half the frame rate of a discrete GPU, so
 * they start one tier lower.
 */
const INTEGRATED_GPU =
  /intel.*(uhd|hd graphics|iris|arc\(tm\) graphics)|intel\(r\) graphics|radeon\(tm\) graphics|radeon graphics|radeon vega|vega \d+ graphics|radeon \d{3}m\b/i;
/** Phone and tablet GPUs that struggle with the full scene even at reduced resolution. */
const WEAK_MOBILE_GPU = /mali-(t|g[0-5]\d\b|g6[0-8]\b)|adreno \(tm\) ([1-5]\d\d|6[0-3]\d)|powervr|videocore/i;

/**
 * Heuristic starting tier. The PerformanceManager refines it at runtime from
 * measured frame times, so this only needs to be a sensible first guess.
 *
 * - discrete desktop GPU: high
 * - integrated laptop GPU (most college laptops) or a recent phone: medium
 * - older/weak phone GPU, <= 4 cores on a phone, little memory, software GL: low
 * - any phone reporting <= 4 GB: low. Budget 4 GB phones (Helio G-series,
 *   Dimensity 6000s, Snapdragon 4/6-series) lagged badly at medium; Chrome
 *   rounds 6 GB down to 4, so some 6 GB phones land here too.
 */
export function detectDevice(): DeviceProfile {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  const mobile = touch || window.innerWidth < 768;
  const { ok, renderer, maxTex } = detectWebGL();

  const nav = navigator as Navigator & { deviceMemory?: number };
  const memory = nav.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  const softwareGL = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  const integrated = INTEGRATED_GPU.test(renderer);
  const weakMobileGpu = WEAK_MOBILE_GPU.test(renderer);

  let tier: QualityTier = "high";
  if (mobile || integrated || memory <= 4 || cores <= 4 || maxTex < 8192) tier = "medium";
  if (softwareGL || memory <= 2 || (mobile && (cores <= 4 || memory <= 4 || weakMobileGpu))) tier = "low";

  return { webgl: ok, tier, reducedMotion, touch, mobile };
}

/**
 * Device-pixel-ratio range for each tier, shared by every WebGL canvas.
 * Phones report DPR 2-3 and laptops 1.25-1.5; rendering at full DPR on those
 * screens costs 2-9x the pixels for little visible gain under bloom and grain.
 */
export const DPR_RANGE: Record<QualityTier, [number, number]> = {
  high: [1, 1.75],
  medium: [0.75, 1.25],
  low: [0.6, 1],
};

/**
 * Phones get a higher floor. Their screens are 2.5-3x, so the low range above
 * drew the chamber at a third of the screen's resolution or less and it looked
 * smeared. The floor costs a weak phone some frame rate; it is the knob to
 * turn if the chamber stutters on real low-end devices.
 */
const PHONE_DPR_RANGE: Record<QualityTier, [number, number]> = {
  high: [1, 1.6],
  medium: [0.9, 1.35],
  low: [0.85, 1.1],
};

export function dprRange(tier: QualityTier, phone: boolean): [number, number] {
  return (phone ? PHONE_DPR_RANGE : DPR_RANGE)[tier];
}
