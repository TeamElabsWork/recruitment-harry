"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { hero } from "@/components/hero/heroState";
import { useExperience } from "@/stores/experience";

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Cinematic camera. Position and target come from the hero timeline; on top
 * of that sit a damped pointer parallax (like turning your head), a slow
 * breathing sway, and a weighted shake while the mechanism grinds.
 */
export function CameraController() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const reducedMotion = useExperience((s) => s.device.reducedMotion);
  const damp = useRef({ x: 0, y: 0 });
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const motion = reducedMotion ? 0 : 1;
    // frame-rate independent damping
    const k = 1 - Math.exp(-delta * 2.2);
    damp.current.x += (hero.pointerX * motion - damp.current.x) * k;
    damp.current.y += (hero.pointerY * motion - damp.current.y) * k;
    const px = damp.current.x;
    const py = damp.current.y;

    const intro = easeOutCubic(hero.intro);
    // the intro starts further back and lower, then glides into place
    const introBack = (1 - intro) * 9;
    const introDrop = (1 - intro) * 0.6;
    // parallax fades out as the camera passes through the gate
    const parallax = 1 - THREE.MathUtils.smoothstep(hero.door, 0.4, 1);

    const swayX = Math.sin(t * 0.13) * 0.07 * motion;
    const swayY = Math.cos(t * 0.11) * 0.045 * motion;
    const shake = hero.shake * motion;
    const shX = (Math.sin(t * 37.1) * 0.6 + Math.sin(t * 61.7) * 0.4) * 0.018 * shake;
    const shY = (Math.sin(t * 43.3) * 0.6 + Math.sin(t * 71.9) * 0.4) * 0.014 * shake;

    camera.position.set(
      px * 0.55 * parallax + swayX + shX,
      hero.camY - introDrop + py * 0.28 * parallax + swayY + shY,
      hero.camZ + introBack,
    );
    look.set(px * 1.1 * parallax + swayX * 0.5, hero.lookY + py * 0.55 * parallax, hero.lookZ);
    camera.lookAt(look);

    // keep the gate framed on portrait screens by widening the vertical fov
    const aspect = size.width / size.height;
    let fov = hero.fov;
    if (aspect < 1.25) {
      const half = THREE.MathUtils.degToRad(fov / 2);
      fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(half) * Math.pow(1.25 / aspect, 0.8)));
      fov = Math.min(fov, 78);
    }
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
