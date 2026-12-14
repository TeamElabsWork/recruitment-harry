"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { generateChamberTextures, type ChamberTextures } from "@/lib/three/proceduralTextures";
import { createMetalMaterial, createStoneMaterial } from "@/lib/three/materials";
import { useLoading, LOADING_TASKS } from "@/stores/loading";
import type { QualityTier } from "@/stores/experience";
import { CHAMBER } from "./layout";

type MetalMat = ReturnType<typeof createMetalMaterial>;

export interface ChamberMaterials {
  stone: THREE.MeshStandardMaterial;
  stoneFrame: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  bronze: MetalMat;
  iron: MetalMat;
  gold: MetalMat;
  ringA: MetalMat;
  ringB: MetalMat;
  ringC: MetalMat;
  petals: MetalMat;
  medallion: MetalMat;
  insignia: MetalMat;
  serpent: MetalMat;
  gem: THREE.MeshPhysicalMaterial;
  wax: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
}

interface ChamberAssetsValue {
  tier: QualityTier;
  textures: ChamberTextures;
  materials: ChamberMaterials;
}

const Ctx = createContext<ChamberAssetsValue | null>(null);

export function useChamberAssets() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useChamberAssets must be used inside <ChamberAssets>");
  return v;
}

function buildMaterials(t: ChamberTextures): ChamberMaterials {
  const { metal, stone, runes, runesFine } = t;
  const r = CHAMBER.doorRadius;
  return {
    stone: createStoneMaterial({ textures: stone, scale: 0.12, tint: "#c4cac6", dampHeight: 1.8 }),
    stoneFrame: createStoneMaterial({ textures: stone, scale: 0.3, tint: "#d2cdc0", dampHeight: 0.6, normalStrength: 1.5 }),
    stoneDark: createStoneMaterial({ textures: stone, scale: 0.1, tint: "#8d948f", dampHeight: 2.4 }),
    bronze: createMetalMaterial({ textures: metal, color: "#9a7444", roughness: 0.5, patina: "#2f4a3b", patinaAmount: 0.5 }),
    iron: createMetalMaterial({ textures: metal, color: "#55595a", roughness: 0.62, patina: "#3b2c1f", patinaAmount: 0.4 }),
    gold: createMetalMaterial({ textures: metal, color: "#c2a462", roughness: 0.34, patina: "#4a3a1c", patinaAmount: 0.18 }),
    ringA: createMetalMaterial({
      textures: metal,
      runes,
      color: "#9c7748",
      roughness: 0.46,
      patina: "#29453a",
      patinaAmount: 0.45,
      runeBand: [r - 0.56, r - 0.2, 4],
      pattern: 1,
      glowColor: "#4dffb0",
    }),
    ringB: createMetalMaterial({ textures: metal, color: "#5b5f5e", roughness: 0.55, patina: "#3e3022", patinaAmount: 0.35, pattern: 1 }),
    ringC: createMetalMaterial({
      textures: metal,
      runes: runesFine,
      color: "#b39457",
      roughness: 0.38,
      patina: "#3f3a22",
      patinaAmount: 0.3,
      runeBand: [2.02, 2.48, 3],
      pattern: 1,
      glowColor: "#ffd27a",
    }),
    petals: createMetalMaterial({ textures: metal, color: "#3f4342", roughness: 0.66, patina: "#24332b", patinaAmount: 0.55, pattern: 2, detailScale: 0.45 }),
    medallion: createMetalMaterial({
      textures: metal,
      runes: runesFine,
      color: "#c8a964",
      roughness: 0.3,
      patina: "#4b3b1d",
      patinaAmount: 0.15,
      runeBand: [0.9, 1.16, 2],
      pattern: 1,
      glowColor: "#5dffb8",
    }),
    insignia: (() => {
      const m = createMetalMaterial({ textures: metal, color: "#d2b26c", roughness: 0.28, patina: "#4b3b1d", patinaAmount: 0.12 });
      m.emissive = new THREE.Color("#3dffaa");
      m.emissiveIntensity = 0;
      return m;
    })(),
    serpent: createMetalMaterial({ textures: metal, color: "#7c807c", roughness: 0.42, patina: "#1f3a2c", patinaAmount: 0.55, pattern: 3, detailScale: 1.4, engraveDepth: 0.8 }),
    gem: new THREE.MeshPhysicalMaterial({
      color: "#0e6b44",
      roughness: 0.06,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      emissive: new THREE.Color("#19ff8a"),
      emissiveIntensity: 0.3,
      sheen: 0.4,
      sheenColor: new THREE.Color("#6dffc0"),
    }),
    wax: new THREE.MeshStandardMaterial({ color: "#e9dcc0", roughness: 0.55, emissive: new THREE.Color("#ff9a4a"), emissiveIntensity: 0.06 }),
    glass: new THREE.MeshStandardMaterial({
      color: "#ffcf8a",
      emissive: new THREE.Color("#ffb062"),
      emissiveIntensity: 2.4,
      roughness: 0.2,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    }),
  };
}

export function ChamberAssets({ tier, children }: { tier: QualityTier; children: ReactNode }) {
  const gl = useThree((s) => s.gl);
  const report = useLoading((s) => s.report);
  const [textures, setTextures] = useState<ChamberTextures | null>(null);

  useEffect(() => {
    let alive = true;
    const maxAniso = gl.capabilities.getMaxAnisotropy();
    generateChamberTextures(tier, maxAniso, (p) => report(LOADING_TASKS.textures.id, p)).then((t) => {
      if (alive) setTextures(t);
    });
    return () => {
      alive = false;
    };
    // Textures are generated once per session at the initial tier.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const materials = useMemo(() => (textures ? buildMaterials(textures) : null), [textures]);

  useEffect(() => {
    return () => {
      if (!materials) return;
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const value = useMemo(
    () => (textures && materials ? { tier, textures, materials } : null),
    [tier, textures, materials],
  );

  if (!value) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
