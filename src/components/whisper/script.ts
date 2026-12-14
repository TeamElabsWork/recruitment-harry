export type Hand = "visitor" | "elder";

export interface DiaryLine {
  text: string;
  hand: Hand;
  /** Seconds the dry ink rests before it sinks. */
  hold?: number;
  /** false: the line stays on the page. */
  vanish?: boolean;
  /** Writing speed multiplier. */
  speed?: number;
  /** Announce through the polite live region when it begins. */
  announce?: boolean;
}

/** The exchange the diary plays by itself once it is in view. */
export const EXCHANGE: DiaryLine[] = [
  { text: "Is anyone there?", hand: "visitor", hold: 1.1 },
  { text: "Who writes in me?", hand: "elder", hold: 1.6 },
  { text: "One who wishes to build.", hand: "visitor", hold: 1.1 },
  { text: "Then tell me what you would make.", hand: "elder", hold: 1.7 },
  { text: "Something no one has made yet.", hand: "visitor", hold: 1.2 },
  { text: "Every inventor here began with a single line.", hand: "elder", hold: 2.2 },
];

export const INVITATION: DiaryLine = { text: "Turn my pages, and write your name.", hand: "elder", vanish: false };

const MAKER = /\b(build|make|made|code|robot|app|game|circuit|design|machine|ai|engine|create|invent)/i;
const GREETING = /\b(hi|hello|hey|greetings|anyone)\b/i;

const GENERAL = [
  "I remember every hand that wrote here. Yours is new.",
  "Ideas are only ink until someone builds them.",
  "Then do not leave it in the margins.",
  "Bold. The chamber keeps a shelf for bold.",
];

let turn = 0;

/** A short canned reply in the diary's hand; no backend, no memory beyond this page. */
export function replyTo(input: string): string {
  const text = input.trim();
  turn++;
  if (text.endsWith("?")) return "Ask the ones who built me. They wait below.";
  if (MAKER.test(text)) return "Then build it. Every great machine began as ink.";
  if (GREETING.test(text)) return "Hello, stranger. Your ink tastes new.";
  return GENERAL[(turn - 1) % GENERAL.length];
}
