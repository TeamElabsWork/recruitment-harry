import houseCatalog from "./house-catalog.json";

export type HouseId = "ravenclaw" | "hufflepuff" | "gryffindor" | "slytherin";

export interface HousePalette {
  /** Deep background tone of the house environment */
  bg: string;
  /** Primary identity colour */
  primary: string;
  /** Metallic secondary */
  metal: string;
  /** Accent used sparingly for highlights */
  accent: string;
  /** Emissive glow for particles and magic (hex, may exceed palette brightness) */
  glow: string;
  /** Readable text colour on the house background */
  text: string;
}

export interface HouseDomain {
  /** Matches the domain's motion-graphic key (see components/disciplines) */
  id: string;
  label: string;
  /** One-line description of the discipline */
  blurb: string;
  /** Suggested preparation prompts for applicants */
  prerequisites: string[];
}

export interface House {
  id: HouseId;
  numeral: "I" | "II" | "III" | "IV";
  name: string;
  /** Title used in copy, e.g. "the House of Ravenclaw" */
  title: string;
  tagline: string;
  identity: [string, string, string];
  summary: string;
  environment: string;
  palette: HousePalette;
  domains: HouseDomain[];
  /** Motif used by the crest and particle systems */
  motif: "constellation" | "gear" | "brush" | "envelope";
}

export const HOUSES = houseCatalog as House[];

export const HOUSE_BY_ID: Record<HouseId, House> = Object.fromEntries(
  HOUSES.map((h) => [h.id, h]),
) as Record<HouseId, House>;

export const HOUSE_IDS = HOUSES.map((h) => h.id) as [HouseId, ...HouseId[]];
