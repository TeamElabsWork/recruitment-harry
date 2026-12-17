"use client";

import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import type { QualityTier } from "@/stores/experience";

/**
 * Selective bloom (only HDR emissives above 1.0 bloom: flames, runes, gems),
 * AgX tone mapping, a restrained grade, vignette and fine film grain.
 * No chromatic aberration or lens distortion. Phones skip the grain: on a
 * small, upscaled render it reads as smear rather than film.
 */
export function PostProcessing({ tier, grain = true }: { tier: QualityTier; grain?: boolean }) {
  return (
    <EffectComposer multisampling={tier === "high" ? 4 : 0} stencilBuffer={false}>
      <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.25} intensity={tier === "low" ? 0.6 : 0.85} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <HueSaturation saturation={-0.06} />
      <BrightnessContrast brightness={0.01} contrast={0.07} />
      <Vignette offset={0.26} darkness={0.78} eskil={false} />
      {grain ? <Noise blendFunction={BlendFunction.SOFT_LIGHT} opacity={tier === "low" ? 0.12 : 0.18} /> : <></>}
    </EffectComposer>
  );
}
