import { HOUSES, type House, type HouseDomain } from "@/config/houses";

/**
 * Copy for the Codex of Disciplines. Domain data is read from HOUSES; the
 * lines below come from the "E-Labs Domain Prerequisites" PDF (Recruitment,
 * October 2026). Nothing here may be invented.
 */
export const CODEX_INTRO = "No gatekeeping: we look for curiosity and follow-through.";

export const PREREQUISITES_PDF = "/docs/e-labs-domain-prerequisites.pdf";

export const JOIN_STEPS = [
  { title: "Apply", text: "Pick a domain and fill in a short form: who you are, what you've built, and why this domain." },
  { title: "Screening task", text: "A small, domain-specific task. Build, design, write or analyse something real, at your own pace." },
  { title: "Interview", text: "A friendly conversation with the domain leads about your task and what you want to learn next." },
  { title: "Onboard", text: "You're in. Meet your domain, pick up a first project and join the next build session." },
] as const;

export const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"];

export interface Folio {
  domain: HouseDomain;
  house: House;
  /** 0-based position across the whole codex */
  index: number;
}

/** Every domain in codex order (house by house), with its house. */
export const FOLIOS: Folio[] = HOUSES.flatMap((house) => house.domains.map((domain) => ({ domain, house }))).map((f, index) => ({ ...f, index }));

export const FOLIO_BY_ID: Record<string, Folio> = Object.fromEntries(FOLIOS.map((f) => [f.domain.id, f]));

/** The ink every plate is drawn in. */
export const GOLD_INK = "#d9bf7f";
