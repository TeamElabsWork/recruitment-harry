/**
 * "The Fable of the Four Relics": an original E Labs folk tale about the
 * four houses. Eight beats, each a line or two. `at` is the beat's window on
 * the scroll timeline, in timeline units (the whole stage runs 0 to FABLE_END).
 */

import type { HouseId } from "@/config/houses";

export type RelicKind = "key" | "lens" | "brush" | "lantern";

export interface Beat {
  numeral: string;
  title: string;
  text: string;
  relic?: RelicKind | "emblem";
  /** The house this chapter belongs to: its story name and the E Labs house whose domains it carries. */
  house?: { name: string; id: HouseId };
  at: [number, number];
}

export const FABLE_TITLE = "The Fable of the Four Relics";
/** Length of the scrubbed timeline, in the same units as `at`. */
export const FABLE_END = 112.5;

export const BEATS: Beat[] = [
  {
    numeral: "I",
    title: "The Road",
    text: "Once, when the old towers still kept their secrets, four apprentices walked the winding road to the sealed Chamber, and reached its gate at midnight.",
    at: [9, 21.5],
  },
  {
    numeral: "II",
    title: "The Gate",
    text: "The gate knew them. It opened without a sound, and out of the dark rose four relics, one for each of them.",
    at: [23, 34],
  },
  {
    numeral: "III",
    title: "The Key",
    relic: "key",
    house: { name: "Ravenclaw", id: "ravenclaw" },
    text: "The clever one of Ravenclaw took the Key that opens any system. She opened every door in the land, and found every room empty, for she went in alone.",
    at: [36, 47.5],
  },
  {
    numeral: "IV",
    title: "The Lens",
    relic: "lens",
    house: { name: "Slytherin", id: "slytherin" },
    text: "The ambitious one of Slytherin took the Lens that shows how all things work. He built wheels within wheels for a hundred moons, and told no one what he saw.",
    at: [49.5, 60.5],
  },
  {
    numeral: "V",
    title: "The Brush",
    relic: "brush",
    house: { name: "Gryffindor", id: "gryffindor" },
    text: "The bold one of Gryffindor took the Brush that gives ideas a form. He painted wonders across the whole night sky, and no one came to see them.",
    at: [62.5, 73.5],
  },
  {
    numeral: "VI",
    title: "The Lantern",
    relic: "lantern",
    house: { name: "Hufflepuff", id: "hufflepuff" },
    text: "The kind one of Hufflepuff took the Lantern that lights the way for others. Wherever she walked, others followed, and by its light they built what none could build alone.",
    at: [75, 86],
  },
  {
    numeral: "VII",
    title: "The Shared Light",
    relic: "emblem",
    text: "In time the other three found their way to her fire. They set the Key, the Lens and the Brush beside the Lantern, and the four lights became one.",
    at: [88, 99],
  },
];

export const MORAL = {
  numeral: "VIII",
  title: "The Moral",
  text: "So the Chamber tells it still: the greatest relic is the one you share.",
  coda: "Ravenclaw · Hufflepuff · Gryffindor · Slytherin",
  invite: "Four houses keep that light. Come and carry it.",
  at: [101, FABLE_END] as [number, number],
};
