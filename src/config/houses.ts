export type HouseId = "software" | "hardware" | "creativity" | "outreach";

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
  /** One-line description, from the E-Labs domain prerequisites */
  blurb: string;
  /** What the domain looks for in applicants (E-Labs Domain Prerequisites, Oct 2026) */
  prerequisites: string[];
}

export interface House {
  id: HouseId;
  numeral: "I" | "II" | "III" | "IV";
  name: string;
  /** Title used in copy, e.g. "the House of Software" */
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

export const HOUSES: House[] = [
  {
    id: "software",
    numeral: "I",
    name: "Software",
    title: "the House of Software",
    tagline: "Where logic becomes limitless.",
    identity: ["Intelligence", "Logic", "Innovation"],
    summary:
      "Scholars of the invisible craft. Members of this house turn ideas into systems: the websites, apps and tools that people rely on every day.",
    environment:
      "An endless library where manuscripts drift between the stacks and constellations map how every idea connects to the next.",
    palette: {
      bg: "#0b1322",
      primary: "#18283f",
      metal: "#b9c3cf",
      accent: "#b89b59",
      glow: "#7fa6ff",
      text: "#e7ecf3",
    },
    domains: [
      { id: "web", label: "Web Development", blurb: "Full-stack products, from first pixel to production.", prerequisites: ["Proficiency in HTML, CSS, and JavaScript", "Experience with React, Vue, or Angular", "Understanding of responsive design principles", "Knowledge of version control (Git)", "Problem-solving and debugging skills"] },
      { id: "android", label: "Android Development", blurb: "Flutter and Kotlin apps for billions of pockets.", prerequisites: ["Working knowledge of Flutter (Dart) or Kotlin", "Understanding of activities, lifecycles or Compose basics", "At least one app you built, even a small one", "Familiarity with REST APIs and JSON", "An eye for clean, usable mobile UI"] },
      { id: "java", label: "Java", blurb: "Enterprise-grade engineering on the JVM.", prerequisites: ["Core Java: OOP, collections and exception handling", "Comfort solving DSA problems in Java", "Basic understanding of databases and SQL", "Interest in backend development or Spring Boot", "Clean, readable coding habits"] },
      { id: "ai", label: "AI / ML", blurb: "Models that see, hear, speak and reason.", prerequisites: ["Solid Python, including lists, dicts, functions and classes", "Comfort with basic statistics and linear algebra", "Exposure to NumPy, pandas or scikit-learn", "A small ML project or Kaggle notebook you can walk us through", "Willingness to read papers and documentation"] },
      { id: "cloud", label: "Cloud Computing", blurb: "Infrastructure that never goes down.", prerequisites: ["Comfort with the Linux command line", "Basic networking: IP, DNS, ports and HTTP", "Exposure to Docker or any cloud console", "Some scripting in Bash or Python", "Interest in automation and reliability"] },
      { id: "cyber", label: "Cyber Security", blurb: "Think like an attacker, build like a defender.", prerequisites: ["Basic networking and Linux fundamentals", "Curiosity about how systems break", "Any CTF, TryHackMe or HackTheBox experience", "Some scripting in Python or Bash", "A strong sense of ethics and responsible disclosure"] },
      { id: "data", label: "Data Science & Business Analytics", blurb: "Turning raw numbers into decisions.", prerequisites: ["Basic knowledge of Python, SQL and Excel.", "Basic understanding of statistics and probability.","Curiosity about machine learning and predictive analytics.","Ability to interpret data, identify trends and derive business insights.","Interest in data visualization, real-world problem-solving and data-driven decision-making."] },
    ],
      motif: "constellation",
  },
  {
    id: "hardware",
    numeral: "II",
    name: "Hardware",
    title: "the House of Hardware",
    tagline: "Build what others only imagine.",
    identity: ["Precision", "Engineering", "Ambition"],
    summary:
      "Artificers of the physical world. This house designs circuits, programs microcontrollers and builds machines that sense and respond.",
    environment:
      "An underground forge of turning gears and emerald conduits, where ancient blueprints are brought to life in copper and silicon.",
    palette: {
      bg: "#07130e",
      primary: "#173c2c",
      metal: "#9aa39e",
      accent: "#b89b59",
      glow: "#46d996",
      text: "#e4efe8",
    },
    domains: [
      { id: "iot", label: "IoT & Embedded Systems", blurb: "Microcontrollers, sensors, drones and the cloud that talks to them.", prerequisites: ["Basic electronics: voltage, current, resistors and breadboarding", "Comfort with C or C++ for microcontrollers", "Any hands-on project with Arduino, ESP32 or a Raspberry Pi", "Curiosity about sensors, networking and how devices talk", "Patience to debug hardware that fails without error messages"] },
      { id: "game", label: "Game Development & AR/VR", blurb: "From concept to controller.", prerequisites: ["Some programming, ideally C#, C++ or GDScript", "Any game you built or modded, however small", "Basic understanding of vectors and game loops", "Interest in design, art, audio or level building", "Ability to finish things, not just start them"] },
    ],
    motif: "gear",
  },
  {
    id: "creativity",
    numeral: "III",
    name: "Creativity",
    title: "the House of Creativity",
    tagline: "Give imagination a form.",
    identity: ["Imagination", "Expression", "Originality"],
    summary:
      "Keepers of the visual voice. This house shapes how E Labs looks, feels and is remembered, from interfaces to film.",
    environment:
      "A grand gallery where paintings breathe, frames float free of the walls and every brushstroke leaves a trail of gold.",
    palette: {
      bg: "#170a0d",
      primary: "#651f29",
      metal: "#d9c6a2",
      accent: "#f2e9d7",
      glow: "#ffb38a",
      text: "#f6ece0",
    },
    domains: [
      { id: "uiux", label: "UI / UX Design", blurb: "Interfaces people actually enjoy using.", prerequisites: ["A portfolio or a few case studies, even student work", "Working knowledge of Figma or a similar tool", "Understanding of layout, typography and colour", "Empathy for users and comfort talking to them", "Ability to explain the why behind your design choices"] },
      { id: "graphic", label: "Graphic Design", blurb: "Shape how the world sees ideas.", prerequisites: ["A portfolio of posters, logos or social creatives", "Proficiency in at least one of Illustrator, Photoshop or Figma", "A good eye for typography, colour and layout", "Ability to work to a brief and a deadline", "Openness to feedback and iteration"] },
      { id: "photo", label: "Photography & Video", blurb: "Visual storytelling, frame by frame.", prerequisites: ["A portfolio of photos or videos you shot", "Understanding of exposure: aperture, shutter speed and ISO", "Basic editing in Lightroom, Premiere or similar", "Availability to cover events", "A personal eye for composition and story"] },
      { id: "writing", label: "Content Writing", blurb: "Words build worlds.", prerequisites: ["Writing samples: blogs, articles, captions or docs", "Strong grammar and a clear, natural voice", "Ability to explain technical ideas simply", "Comfort with deadlines and editorial feedback", "Curiosity about tech and the people who build it"] },
    ],
    motif: "brush",
  },
  {
    id: "outreach",
    numeral: "IV",
    name: "Outreach",
    title: "the House of Outreach",
    tagline: "Connect people. Create impact.",
    identity: ["Community", "Communication", "Collaboration"],
    summary:
      "Messengers and connectors. This house carries the E Labs story to the campus and beyond, and brings people together around it.",
    environment:
      "A warm hall of messages where letters take flight, newspapers rewrite their headlines and lantern-lit paths join every voice.",
    palette: {
      bg: "#140d06",
      primary: "#3a2410",
      metal: "#c9a86a",
      accent: "#b9822f",
      glow: "#ffc163",
      text: "#f4ead8",
    },
    domains: [
      { id: "marketing", label: "Marketing, PR & Events", blurb: "Making the message impossible to ignore.", prerequisites: ["Experience running or growing a social page, club or event", "Strong communication, written and spoken", "Basic understanding of social media analytics", "Comfort reaching out to people and organisations", "Creativity under deadlines"] },
      { id: "venture", label: "Entrepreneurship", blurb: "Don't just build products. Build companies.", prerequisites: ["An idea, side project or problem you can't stop thinking about", "Interest in business, markets and how products make money", "Confidence presenting and pitching", "Willingness to talk to strangers about their problems", "Resilience when the first idea doesn't work"] },
    ],
    motif: "envelope",
  },
];

export const HOUSE_BY_ID: Record<HouseId, House> = Object.fromEntries(
  HOUSES.map((h) => [h.id, h]),
) as Record<HouseId, House>;

export const HOUSE_IDS = HOUSES.map((h) => h.id) as [HouseId, ...HouseId[]];
