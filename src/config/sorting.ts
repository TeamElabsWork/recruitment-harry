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
    "id": "reel",
    "theme": "Campus tech fest",
    "prompt": "E-Labs has 24 hours to pull off a campus tech fest. What’s your first move?",
    "options": [
      {
        "id": "a",
        "label": "Give me last year’s data. I want to know why half the teams got stuck on round two.",
        "weights": {
          "ravenclaw": 3
        },
        "trait": "you begin by looking for patterns",
        "domain": {
          "ravenclaw": "data"
        }
      },
      {
        "id": "b",
        "label": "Give me a sensor and a laptop. I’ll have a working demo by lunch.",
        "weights": {
          "hufflepuff": 3
        },
        "trait": "you turn an idea into a working demo",
        "domain": {
          "hufflepuff": "iot"
        }
      },
      {
        "id": "c",
        "label": "Kill the lights for ten seconds. I’ve got an opening shot.",
        "weights": {
          "gryffindor": 3
        },
        "trait": "you imagine a compelling opening shot",
        "domain": {
          "gryffindor": "photo"
        }
      },
      {
        "id": "d",
        "label": "How big is the venue? Because I just pitched it to three other societies.",
        "weights": {
          "slytherin": 3
        },
        "trait": "you take initiative and bring partners together",
        "domain": {
          "slytherin": "marketing"
        }
      }
    ]
  },
  {
    "id": "curiosity",
    "theme": "Starting an idea",
    "prompt": "What draws you into a new project?",
    "options": [
      {
        "id": "a",
        "label": "A question nobody has answered yet",
        "weights": {
          "ravenclaw": 3
        },
        "trait": "you enjoy investigating questions",
        "domain": {
          "ravenclaw": "ai"
        }
      },
      {
        "id": "b",
        "label": "A chance to build something useful",
        "weights": {
          "hufflepuff": 3
        },
        "trait": "you enjoy making useful things",
        "domain": {
          "hufflepuff": "web"
        }
      },
      {
        "id": "c",
        "label": "A chance to express an idea visually",
        "weights": {
          "gryffindor": 3
        },
        "trait": "you express ideas through design",
        "domain": {
          "gryffindor": "uiux"
        }
      },
      {
        "id": "d",
        "label": "A chance to bring people together",
        "weights": {
          "slytherin": 3
        },
        "trait": "you enjoy bringing people together",
        "domain": {
          "slytherin": "social"
        }
      }
    ]
  },
  {
    "id": "weekend",
    "theme": "Free afternoon",
    "prompt": "Which project would you choose for a free afternoon?",
    "options": [
      {
        "id": "a",
        "label": "A programming puzzle with a time limit",
        "weights": {
          "ravenclaw": 3
        },
        "trait": "you enjoy solving programming puzzles",
        "domain": {
          "ravenclaw": "competitive"
        }
      },
      {
        "id": "b",
        "label": "A mobile app prototype",
        "weights": {
          "hufflepuff": 3
        },
        "trait": "you like building applications",
        "domain": {
          "hufflepuff": "app"
        }
      },
      {
        "id": "c",
        "label": "A short edited film",
        "weights": {
          "gryffindor": 3
        },
        "trait": "you enjoy shaping footage into a story",
        "domain": {
          "gryffindor": "video"
        }
      },
      {
        "id": "d",
        "label": "A pitch for a new campus venture",
        "weights": {
          "slytherin": 3
        },
        "trait": "you enjoy pitching new ideas",
        "domain": {
          "slytherin": "venture"
        }
      }
    ]
  },
  {
    "id": "team",
    "theme": "Team role",
    "prompt": "What would you contribute to a team?",
    "options": [
      {
        "id": "a",
        "label": "Find patterns and compare possible explanations",
        "weights": {
          "ravenclaw": 3
        },
        "trait": "you find patterns in information",
        "domain": {
          "ravenclaw": "data"
        }
      },
      {
        "id": "b",
        "label": "Implement the working parts together",
        "weights": {
          "hufflepuff": 3
        },
        "trait": "you enjoy collaborative implementation",
        "domain": {
          "hufflepuff": "java"
        }
      },
      {
        "id": "c",
        "label": "Develop the visual direction",
        "weights": {
          "gryffindor": 3
        },
        "trait": "you develop a visual direction",
        "domain": {
          "gryffindor": "uiux"
        }
      },
      {
        "id": "d",
        "label": "Coordinate the people and the plan",
        "weights": {
          "slytherin": 3
        },
        "trait": "you coordinate people around a plan",
        "domain": {
          "slytherin": "marketing"
        }
      }
    ]
  },
  {
    "id": "demo",
    "theme": "Demo day",
    "prompt": "What would you most like to show at a demo?",
    "options": [
      {
        "id": "a",
        "label": "An intelligent model and what it learned",
        "weights": {
          "ravenclaw": 3
        },
        "trait": "you enjoy exploring intelligent models",
        "domain": {
          "ravenclaw": "ai"
        }
      },
      {
        "id": "b",
        "label": "A device that communicates with an app",
        "weights": {
          "hufflepuff": 3
        },
        "trait": "you connect devices with applications",
        "domain": {
          "hufflepuff": "iot"
        }
      },
      {
        "id": "c",
        "label": "A photo series with a clear story",
        "weights": {
          "gryffindor": 3
        },
        "trait": "you tell stories through photographs",
        "domain": {
          "gryffindor": "photo"
        }
      },
      {
        "id": "d",
        "label": "A campaign that reached its audience",
        "weights": {
          "slytherin": 3
        },
        "trait": "you connect campaigns with audiences",
        "domain": {
          "slytherin": "social"
        }
      }
    ]
  },
  {
    "id": "practice",
    "theme": "Learning",
    "prompt": "Which kind of learning session sounds most appealing?",
    "options": [
      {
        "id": "a",
        "label": "A challenging puzzle to reason through",
        "weights": {
          "ravenclaw": 3
        },
        "trait": "you like reasoning through challenges",
        "domain": {
          "ravenclaw": "competitive"
        }
      },
      {
        "id": "b",
        "label": "A workshop building a cloud application",
        "weights": {
          "hufflepuff": 3
        },
        "trait": "you like building applications in the cloud",
        "domain": {
          "hufflepuff": "cloud"
        }
      },
      {
        "id": "c",
        "label": "A hands-on design critique",
        "weights": {
          "gryffindor": 3
        },
        "trait": "you like refining visual designs",
        "domain": {
          "gryffindor": "uiux"
        }
      },
      {
        "id": "d",
        "label": "A workshop on pitching an idea",
        "weights": {
          "slytherin": 3
        },
        "trait": "you enjoy developing a pitch",
        "domain": {
          "slytherin": "venture"
        }
      }
    ]
  },
  {
    "id": "launch",
    "theme": "Launching a project",
    "prompt": "What part of a launch would you take on?",
    "options": [
      {
        "id": "a",
        "label": "Analyse the results and ask what they reveal",
        "weights": {
          "ravenclaw": 3
        },
        "trait": "you interpret results",
        "domain": {
          "ravenclaw": "data"
        }
      },
      {
        "id": "b",
        "label": "Get the application ready to run",
        "weights": {
          "hufflepuff": 3
        },
        "trait": "you make the application ready to use",
        "domain": {
          "hufflepuff": "web"
        }
      },
      {
        "id": "c",
        "label": "Edit the launch video",
        "weights": {
          "gryffindor": 3
        },
        "trait": "you shape video for an audience",
        "domain": {
          "gryffindor": "video"
        }
      },
      {
        "id": "d",
        "label": "Plan the launch event",
        "weights": {
          "slytherin": 3
        },
        "trait": "you organise events",
        "domain": {
          "slytherin": "marketing"
        }
      }
    ]
  },
  {
    "id": "collab",
    "theme": "Collaboration",
    "prompt": "What makes a collaboration rewarding?",
    "options": [
      {
        "id": "a",
        "label": "Discovering something unexpected",
        "weights": {
          "ravenclaw": 3
        },
        "trait": "you value discovery",
        "domain": {
          "ravenclaw": "ai"
        }
      },
      {
        "id": "b",
        "label": "Finishing a working prototype together",
        "weights": {
          "hufflepuff": 3
        },
        "trait": "you value building together",
        "domain": {
          "hufflepuff": "iot"
        }
      },
      {
        "id": "c",
        "label": "Making something expressive together",
        "weights": {
          "gryffindor": 3
        },
        "trait": "you value creative expression",
        "domain": {
          "gryffindor": "photo"
        }
      },
      {
        "id": "d",
        "label": "Getting others excited to participate",
        "weights": {
          "slytherin": 3
        },
        "trait": "you motivate others to participate",
        "domain": {
          "slytherin": "social"
        }
      }
    ]
  }
];

export const SORTING_HOUSE_ORDER: HouseId[] = ["ravenclaw", "hufflepuff", "gryffindor", "slytherin"];

export type Tally = Record<HouseId, number>;

export function emptyTally(): Tally {
  return { ravenclaw: 0, hufflepuff: 0, gryffindor: 0, slytherin: 0 };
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
