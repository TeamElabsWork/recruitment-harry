"use client";

import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, KernelSize, ToneMappingMode } from "postprocessing";
import type { QualityTier } from "@/stores/experience";

/**
 * Selective bloom (only HDR emissives above 1.0 bloom: flames, runes, gems),
 * AgX tone mapping, a restrained grade, vignette and fine film grain.
 * No chromatic aberration or lens distortion. Phones skip the grain: on a
 * small, upscaled render it reads as smear rather than film.
 *
 * Weak phones (`lite`) get a single small-kernel bloom at 240 px tall instead
 * of the full-resolution mipmap chain, which is about ten extra full-screen
 * passes, and no grade passes. That chain is most of the chamber's GPU cost on
 * a Mali or Adreno 6xx.
 */
export function PostProcessing({ tier, grain = true, lite = false }: { tier: QualityTier; grain?: boolean; lite?: boolean }) {
  if (lite)
    return (
      <EffectComposer multisampling={0} stencilBuffer={false}>
        <Bloom luminanceThreshold={1.0} luminanceSmoothing={0.25} intensity={0.75} kernelSize={KernelSize.SMALL} resolutionY={240} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <Vignette offset={0.26} darkness={0.78} eskil={false} />
      </EffectComposer>
    );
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
