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
 * Heuristic starting tier. The PerformanceManager refines it at runtime from
 * measured frame times, so this only needs to be a sensible first guess.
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

  let tier: QualityTier = "high";
  if (mobile || memory <= 4 || cores <= 4 || maxTex < 8192) tier = "medium";
  if (softwareGL || memory <= 2 || (mobile && cores <= 4)) tier = "low";

  return { webgl: ok, tier, reducedMotion, touch, mobile };
}
