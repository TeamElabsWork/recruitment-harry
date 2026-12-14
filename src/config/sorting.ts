/**
 * The Sorting Ceremony: questions and transparent scoring.
 *
 * Every option lists the exact house weights it adds. The UI shows these
 * weights next to each answer and again in the final tally, so a student can
 * always see why they were placed where they were. Nothing is hidden.
 *
 * `domain` optionally hints at a domain id inside that house (see
 * src/config/houses.ts). The recommended domain is the one most hinted by the
 * student's answers within the winning house.
 *
 * The ceremony is optional and only a suggestion. It never limits which house
 * a student can apply to.
 */
import type { HouseId } from "@/config/houses";

export type HouseWeights = Partial<Record<HouseId, number>>;

export interface SortingOption {
  id: string;
  label: string;
  weights: HouseWeights;
  /** Short phrase used in the "why this house" explanation. */
  trait: string;
  /** Optional domain hints, keyed by house. */
  domain?: Partial<Record<HouseId, string>>;
}

export interface SortingQuestion {
  id: string;
  /** What the question explores, shown as a small label. */
  theme: string;
  prompt: string;
  options: SortingOption[];
}

export const SORTING_QUESTIONS: SortingQuestion[] = [
  {
    id: "midnight",
    theme: "Problem-solving",
    prompt: "It is past midnight and an idea will not let you sleep. What do you reach for first?",
    options: [
      { id: "a", label: "A blank file and a terminal", weights: { software: 3 }, trait: "you reach for a blank file when an idea arrives", domain: { software: "java" } },
      { id: "b", label: "A multimeter and a box of spare parts", weights: { hardware: 3 }, trait: "you test ideas with your hands and a multimeter", domain: { hardware: "iot" } },
      { id: "c", label: "A sketchbook, to see what it looks like", weights: { creativity: 3, software: 1 }, trait: "you sketch an idea before anything else", domain: { creativity: "uiux" } },
      { id: "d", label: "My phone, to tell someone who would love it", weights: { outreach: 3 }, trait: "you share an idea the moment it exists", domain: { outreach: "marketing" } },
    ],
  },
  {
    id: "code",
    theme: "Coding",
    prompt: "How does writing code feel to you?",
    options: [
      { id: "a", label: "Like home. I could do it for hours.", weights: { software: 3 }, trait: "code feels like home to you", domain: { software: "web" } },
      { id: "b", label: "Best when it makes something physical move or light up", weights: { hardware: 3, software: 1 }, trait: "you like code that moves real things", domain: { hardware: "iot" } },
      { id: "c", label: "A means to an end. I care how the result looks and feels.", weights: { creativity: 3 }, trait: "you care most about how the result looks and feels", domain: { creativity: "uiux" } },
      { id: "d", label: "I would rather explain what it does to the world", weights: { outreach: 3 }, trait: "you would rather explain the work than write it", domain: { outreach: "venture" } },
    ],
  },
  {
    id: "box",
    theme: "Electronics",
    prompt: "Someone leaves a box of old circuit boards on your desk. What happens next?",
    options: [
      { id: "a", label: "I salvage parts and build something new", weights: { hardware: 3 }, trait: "you would salvage a box of old boards into something new", domain: { hardware: "iot" } },
      { id: "b", label: "I connect one to the internet and log what it senses", weights: { hardware: 2, software: 2 }, trait: "you want devices to talk to the internet", domain: { hardware: "iot", software: "ai" } },
      { id: "c", label: "I photograph them. The traces are beautiful.", weights: { creativity: 3 }, trait: "you see beauty in a circuit board's traces", domain: { creativity: "photo" } },
      { id: "d", label: "I organise a repair workshop around them", weights: { outreach: 3, hardware: 1 }, trait: "you turn a box of parts into an event for others", domain: { outreach: "marketing" } },
    ],
  },
  {
    id: "afternoon",
    theme: "Creativity",
    prompt: "Pick the afternoon you would most enjoy.",
    options: [
      { id: "a", label: "Shipping a feature and watching people use it", weights: { software: 3 }, trait: "you enjoy shipping features people use", domain: { software: "web" } },
      { id: "b", label: "Soldering at a bench with music on", weights: { hardware: 3 }, trait: "an afternoon at the soldering bench sounds right", domain: { hardware: "iot" } },
      { id: "c", label: "Cutting a short film or laying out a poster", weights: { creativity: 3 }, trait: "you would spend an afternoon cutting film or setting type", domain: { creativity: "photo" } },
      { id: "d", label: "Planning an event and filling the room", weights: { outreach: 3 }, trait: "you like planning events that fill a room", domain: { outreach: "marketing" } },
    ],
  },
  {
    id: "app",
    theme: "Design",
    prompt: "An app you use every day is confusing. What do you want to do about it?",
    options: [
      { id: "a", label: "Redraw the screens so the flow makes sense", weights: { creativity: 3, software: 1 }, trait: "you want to redraw confusing screens", domain: { creativity: "uiux" } },
      { id: "b", label: "Rebuild it myself, properly", weights: { software: 3 }, trait: "you would rather rebuild a broken app yourself", domain: { software: "android" } },
      { id: "c", label: "Replace it with a physical button that just works", weights: { hardware: 3 }, trait: "you would replace a confusing app with a button that just works", domain: { hardware: "iot" } },
      { id: "d", label: "Write to the makers and gather others who agree", weights: { outreach: 3 }, trait: "you speak up and gather people who agree", domain: { outreach: "venture" } },
    ],
  },
  {
    id: "explain",
    theme: "Communication",
    prompt: "You have to explain a project to a room of first-years. How do you do it?",
    options: [
      { id: "a", label: "A live demo, with the code on screen", weights: { software: 2, outreach: 1 }, trait: "you explain with a live demo", domain: { software: "java" } },
      { id: "b", label: "Pass the device around the room", weights: { hardware: 3 }, trait: "you let people hold the thing you made", domain: { hardware: "iot" } },
      { id: "c", label: "A short film or a poster that says it all", weights: { creativity: 3 }, trait: "you tell the story with a film or a poster", domain: { creativity: "graphic" } },
      { id: "d", label: "Just talk. I love a room.", weights: { outreach: 3 }, trait: "you are comfortable holding a room", domain: { outreach: "venture" } },
    ],
  },
  {
    id: "role",
    theme: "Leadership",
    prompt: "In a team, which role do you naturally end up in?",
    options: [
      { id: "a", label: "The one who plans how it all fits together", weights: { software: 2, hardware: 1 }, trait: "you plan how the pieces fit together", domain: { software: "java" } },
      { id: "b", label: "The one who makes sure it works on demo day", weights: { hardware: 3 }, trait: "you make sure it works on demo day", domain: { hardware: "iot" } },
      { id: "c", label: "The one who holds the vision and the taste", weights: { creativity: 3 }, trait: "you hold a team's vision and taste", domain: { creativity: "graphic" } },
      { id: "d", label: "The one who keeps everyone talking", weights: { outreach: 3 }, trait: "you keep a team talking to each other", domain: { outreach: "marketing" } },
    ],
  },
  {
    id: "collab",
    theme: "Collaboration",
    prompt: "What does your best collaboration look like?",
    options: [
      { id: "a", label: "Pair programming until the tests go green", weights: { software: 3 }, trait: "you love pairing until the tests pass", domain: { software: "web" } },
      { id: "b", label: "A shared bench covered in parts and wires", weights: { hardware: 3 }, trait: "you collaborate best over a bench of parts", domain: { hardware: "iot" } },
      { id: "c", label: "A critique session where the work keeps getting better", weights: { creativity: 3 }, trait: "you thrive in critique sessions", domain: { creativity: "photo" } },
      { id: "d", label: "A campaign that gets the whole campus involved", weights: { outreach: 3 }, trait: "you like campaigns that involve the whole campus", domain: { outreach: "marketing" } },
    ],
  },
];

export const SORTING_HOUSE_ORDER: HouseId[] = ["software", "hardware", "creativity", "outreach"];

export type Tally = Record<HouseId, number>;

export function emptyTally(): Tally {
  return { software: 0, hardware: 0, creativity: 0, outreach: 0 };
}

/** answers[i] is the option id chosen for SORTING_QUESTIONS[i]. */
export function tallyAnswers(answers: (string | null)[]): Tally {
  const t = emptyTally();
  answers.forEach((optId, i) => {
    const opt = SORTING_QUESTIONS[i]?.options.find((o) => o.id === optId);
    if (!opt) return;
    for (const [h, w] of Object.entries(opt.weights) as [HouseId, number][]) t[h] += w;
  });
  return t;
}

export interface SortingResult {
  house: HouseId;
  tally: Tally;
  /** Houses sharing the top score (length > 1 means a tie was broken). */
  tied: HouseId[];
  domainId: string | null;
  /** Answers that added weight to the winning house, strongest first. */
  reasons: { trait: string; weight: number; question: string }[];
}

/**
 * Highest total wins. A tie goes to whichever tied house led most recently
 * as the answers accumulated, i.e. the house your later answers favoured.
 * If it is still level, house order (I to IV) decides.
 */
export function resolveSorting(answers: (string | null)[]): SortingResult {
  const tally = tallyAnswers(answers);
  const top = Math.max(...SORTING_HOUSE_ORDER.map((h) => tally[h]));
  const tied = SORTING_HOUSE_ORDER.filter((h) => tally[h] === top);

  let house = tied[0];
  if (tied.length > 1) {
    const running = emptyTally();
    answers.forEach((optId, i) => {
      const opt = SORTING_QUESTIONS[i]?.options.find((o) => o.id === optId);
      if (!opt) return;
      for (const [h, w] of Object.entries(opt.weights) as [HouseId, number][]) running[h] += w;
      const lead = Math.max(...tied.map((h) => running[h]));
      const leader = tied.find((h) => running[h] === lead);
      if (leader && tied.filter((h) => running[h] === lead).length === 1) house = leader;
    });
  }

  return { house, tally, tied, ...explainHouse(answers, house) };
}


/**
 * For any house: which answers added weight to it (strongest first) and the
 * domain your answers hinted at most within it (weighted by those answers).
 */
export function explainHouse(answers: (string | null)[], house: HouseId) {
  const hints = new Map<string, number>();
  const reasons: SortingResult["reasons"] = [];
  answers.forEach((optId, i) => {
    const q = SORTING_QUESTIONS[i];
    const opt = q?.options.find((o) => o.id === optId);
    if (!q || !opt) return;
    const w = opt.weights[house] ?? 0;
    if (w > 0) reasons.push({ trait: opt.trait, weight: w, question: q.theme });
    const d = opt.domain?.[house];
    if (d) hints.set(d, (hints.get(d) ?? 0) + Math.max(w, 1));
  });
  reasons.sort((a, b) => b.weight - a.weight);

  let domainId: string | null = null;
  let best = 0;
  for (const [d, n] of hints) {
    if (n > best) {
      best = n;
      domainId = d;
    }
  }
  return { domainId, reasons };
}
