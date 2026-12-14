"use client";

import { useEffect } from "react";
import { detectDevice } from "@/lib/device";
import { useExperience, type QualityTier } from "@/stores/experience";
import { useLoading, LOADING_TASKS } from "@/stores/loading";

/**
 * Detects device capabilities once on the client, registers the loading
 * tasks the preloader waits for, and tracks reduced-motion changes.
 *
 * Testing overrides: `?quality=high|medium|low` forces a tier and `?lite`
 * forces the non-WebGL experience.
 */
export function ExperienceProvider() {
  const setDevice = useExperience((s) => s.setDevice);
  const setLiteMode = useExperience((s) => s.setLiteMode);
  const tier = useExperience((s) => s.device.tier);
  const { register, report, drop } = useLoading.getState();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const device = detectDevice();
    const forced = params.get("quality");
    if (forced === "high" || forced === "medium" || forced === "low") {
      device.tier = forced as QualityTier;
      device.tierLocked = true;
    }
    const lite = params.has("lite") || sessionStorage.getItem("elabs-lite") === "1";

    register(LOADING_TASKS.fonts.id, LOADING_TASKS.fonts.weight);
    if (device.webgl && !lite) {
      register(LOADING_TASKS.engine.id, LOADING_TASKS.engine.weight);
      register(LOADING_TASKS.textures.id, LOADING_TASKS.textures.weight);
      register(LOADING_TASKS.shaders.id, LOADING_TASKS.shaders.weight);
    } else {
      drop(LOADING_TASKS.engine.id);
      drop(LOADING_TASKS.textures.id);
      drop(LOADING_TASKS.shaders.id);
    }
    setDevice(device);
    setLiteMode(lite || !device.webgl);
    document.documentElement.classList.toggle("reduced-motion", device.reducedMotion);

    let alive = true;
    document.fonts.ready.then(() => alive && report(LOADING_TASKS.fonts.id, 1));

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      setDevice({ reducedMotion: mq.matches });
      document.documentElement.classList.toggle("reduced-motion", mq.matches);
    };
    mq.addEventListener("change", onChange);
    return () => {
      alive = false;
      mq.removeEventListener("change", onChange);
    };
  }, [register, report, drop, setDevice, setLiteMode]);

  // Exposes the current tier to CSS (html[data-quality]), including later automatic downgrades.
  useEffect(() => {
    document.documentElement.dataset.quality = tier;
  }, [tier]);

  return null;
}
