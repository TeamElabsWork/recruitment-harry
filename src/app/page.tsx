import { ExperienceProvider } from "@/components/experience/ExperienceProvider";
import { SmoothScroll } from "@/components/shared/SmoothScroll";
import { Preloader } from "@/components/shared/Preloader";
import { Navigation } from "@/components/shared/Navigation";
import { MagicalCursor } from "@/components/shared/MagicalCursor";
import { AudioSync } from "@/components/shared/AudioController";
import { Footer } from "@/components/shared/Footer";
import { OffscreenPause } from "@/components/shared/OffscreenPause";
import { HeroSection } from "@/components/hero/HeroSection";
import { SerpentVault } from "@/components/serpent/SerpentVault";
import { MarauderMap } from "@/components/map/MarauderMap";
import { HouseShowcase } from "@/components/houses/HouseShowcase";
import { ArtefactGallery } from "@/components/projects/ArtefactGallery";
import { ThreeRelicsFable } from "@/components/fable/ThreeRelicsFable";
import { WandDuel } from "@/components/duel/WandDuel";
import { DisciplinesCodex } from "@/components/disciplines/DisciplinesCodex";
import { CeremonyStage } from "@/components/sorting/CeremonyStage";
import { EnchantedDiary } from "@/components/recruitment/EnchantedDiary";

/**
 * One continuous story: the chamber awakens, the gate opens, the footsteps
 * appear, the map reveals the houses, the student discovers their abilities,
 * the diary records the application, and a letter marks the beginning.
 */
export default function Home() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <ExperienceProvider />
      <SmoothScroll />
      <OffscreenPause />
      <AudioSync />
      <Preloader />
      <MagicalCursor />
      <Navigation />
      <main id="main">
        <HeroSection />
        <WandDuel />
        <ThreeRelicsFable />
        <HouseShowcase />
        <MarauderMap />
        <SerpentVault />
        <ArtefactGallery />
        <CeremonyStage />
        <DisciplinesCodex />
        <EnchantedDiary />
      </main>
      <Footer />
    </>
  );
}
