"use client";

import { create } from "zustand";
import type { HouseId } from "@/config/houses";

export type QualityTier = "high" | "medium" | "low";

export interface DeviceProfile {
  /** null until detected on the client */
  webgl: boolean | null;
  tier: QualityTier;
  reducedMotion: boolean;
  touch: boolean;
  mobile: boolean;
  /** Tier forced via ?quality= (testing); adaptive downgrades are disabled */
  tierLocked?: boolean;
}

/**
 * A phone in the low tier. These get the cheapest version of everything: one
 * WebGL scene (the chamber) with a light bloom, 2D duel and diary, and
 * off-screen sections skipped entirely.
 */
export const isWeakPhone = (d: DeviceProfile) => d.mobile && d.tier === "low";

export type HeroPhase = "idle" | "awakening" | "unlocking" | "beyond";

interface ExperienceState {
  device: DeviceProfile;
  setDevice: (d: Partial<DeviceProfile>) => void;

  /** Preloader finished (or skipped); the chamber may begin its intro. */
  entered: boolean;
  setEntered: (v: boolean) => void;

  /** User asked for the lightweight, non-WebGL experience. */
  liteMode: boolean;
  setLiteMode: (v: boolean) => void;

  heroPhase: HeroPhase;
  setHeroPhase: (p: HeroPhase) => void;

  /** Visible section for nav highlighting */
  activeSection: string;
  setActiveSection: (id: string) => void;

  /** House preselected by a "Join this house" CTA or the sorting ceremony */
  selectedHouse: HouseId | null;
  selectHouse: (h: HouseId | null) => void;

  /** Result of the sorting ceremony, if taken */
  recommendedHouse: HouseId | null;
  setRecommendedHouse: (h: HouseId | null) => void;

  sound: { enabled: boolean; ambience: number; effects: number };
  setSound: (s: Partial<ExperienceState["sound"]>) => void;
}

export const useExperience = create<ExperienceState>((set) => ({
  device: { webgl: null, tier: "high", reducedMotion: false, touch: false, mobile: false },
  setDevice: (d) => set((s) => ({ device: { ...s.device, ...d } })),

  entered: false,
  setEntered: (entered) => set({ entered }),

  liteMode: false,
  setLiteMode: (liteMode) => set({ liteMode }),

  heroPhase: "idle",
  setHeroPhase: (heroPhase) => set({ heroPhase }),

  activeSection: "chamber",
  setActiveSection: (activeSection) => set({ activeSection }),

  selectedHouse: null,
  selectHouse: (selectedHouse) => set({ selectedHouse }),

  recommendedHouse: null,
  setRecommendedHouse: (recommendedHouse) => set({ recommendedHouse }),

  sound: { enabled: false, ambience: 0.6, effects: 0.8 },
  setSound: (s) => set((st) => ({ sound: { ...st.sound, ...s } })),
}));
