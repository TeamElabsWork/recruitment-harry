/**
 * Site-wide configuration and editorial content.
 *
 * CONTENT POLICY: nothing in this file may be invented. Anything that needs
 * real E Labs information (dates, milestones, project details, photographs,
 * contact details) is marked with `placeholder: true` and rendered with a
 * visible "placeholder" annotation until the society replaces it.
 */

export const SITE = {
  name: "E Labs",
  tagline: "Four Houses. Infinite Possibilities. One E Labs.",
  secondaryTagline: "Magic is merely technology waiting to be discovered.",
  /** Placeholder: set to the society's real contact address before launch. */
  contactEmail: { value: "recruitment@example.edu", placeholder: true },
  /** Placeholder: the university name, used in the legacy section and footer. */
  university: { value: "Your University", placeholder: true },
  socials: [
    // Placeholders: replace with real profiles. Empty href hides the link.
    { label: "Instagram", href: "", placeholder: true },
    { label: "LinkedIn", href: "", placeholder: true },
    { label: "GitHub", href: "", placeholder: true },
  ],
} as const;

export interface NavItem {
  id: string;
  label: string;
  href: `#${string}`;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "chamber", label: "The Chamber", href: "#chamber" },
  { id: "legacy", label: "Our Legacy", href: "#fable" },
  { id: "houses", label: "Our Houses", href: "#houses" },
  { id: "projects", label: "Projects", href: "#projects" },
];

/** Section anchors used across the page, in story order. */
export const SECTION_IDS = {
  chamber: "chamber",
  vault: "vault",
  fable: "fable",
  houses: "houses",
  map: "map",
  legacy: "legacy",
  duel: "duel",
  projects: "projects",
  disciplines: "disciplines",
  sorting: "sorting",
  whisper: "whisper",
  recruitment: "recruitment",
} as const;

/**
 * Scroll length of each pinned, scroll-scrubbed section (the section's full
 * height; the stage stays pinned for this minus one screen). Phones scroll by
 * flicking with native momentum, so their tracks are much shorter: one swipe
 * moves the story on by a whole beat instead of a sliver of one. Tune here.
 */
export const TRACK = {
  chamber: { desktop: "360vh", phone: "210svh" },
  vault: { desktop: "180vh", phone: "150svh" },
  fable: { desktop: "540vh", phone: "330svh" },
  map: { desktop: "560vh", phone: "300svh" },
  duel: { desktop: "300vh", phone: "190svh" },
} as const;

export interface Placeholder<T> {
  value: T;
  placeholder: boolean;
}

export interface LegacyPillar {
  title: string;
  body: string;
}

/**
 * Descriptive copy about what E Labs does. These describe the society's
 * purpose as stated in the brief and make no factual claims about numbers,
 * dates or achievements.
 */
export const LEGACY = {
  title: "Every great legacy begins with curiosity.",
  intro:
    "E Labs is a student-led technical society: a place where people who like to build find each other. Engineers, designers, developers and storytellers work side by side, learning by making real things.",
  mission:
    "Our mission is simple: give every curious student the room, the tools and the company to turn an idea into something that works.",
  pillars: [
    { title: "Student-led innovation", body: "Projects are proposed, planned and shipped by students. Seniors mentor, juniors lead, and everyone learns from the attempt." },
    { title: "Technical learning", body: "Hands-on sessions across software, hardware and design, built around doing rather than only listening." },
    { title: "Collaborative projects", body: "Cross-house teams pair programmers with hardware builders, designers and communicators." },
    { title: "Workshops & events", body: "Workshops, build nights and showcases that open the society's work to the whole campus." },
    { title: "Community", body: "A network of peers and alumni who keep showing up for each other long after a project ends." },
  ] satisfies LegacyPillar[],
} as const;

export interface TimelineEntry {
  /** Year or date label. Placeholder until verified by E Labs. */
  when: Placeholder<string>;
  title: Placeholder<string>;
  body: Placeholder<string>;
  /** Path under /public/images/legacy. Empty = render an archival frame placeholder. */
  image: Placeholder<string>;
}

/**
 * TIMELINE: every entry is a placeholder. Replace with verified milestones
 * and real photographs (public/images/legacy/*) before launch.
 */
export const TIMELINE: TimelineEntry[] = [
  {
    when: { value: "Year —", placeholder: true },
    title: { value: "The founding", placeholder: true },
    body: { value: "Add the verified founding story of E Labs here.", placeholder: true },
    image: { value: "", placeholder: true },
  },
  {
    when: { value: "Year —", placeholder: true },
    title: { value: "First flagship event", placeholder: true },
    body: { value: "Describe a verified early milestone with its real date.", placeholder: true },
    image: { value: "", placeholder: true },
  },
  {
    when: { value: "Year —", placeholder: true },
    title: { value: "The houses take shape", placeholder: true },
    body: { value: "Describe when the four domains were formalised, if applicable.", placeholder: true },
    image: { value: "", placeholder: true },
  },
  {
    when: { value: "Year —", placeholder: true },
    title: { value: "A recent chapter", placeholder: true },
    body: { value: "Add a verified recent achievement, event or project launch.", placeholder: true },
    image: { value: "", placeholder: true },
  },
];

export interface Project {
  id: string;
  name: Placeholder<string>;
  house: "software" | "hardware" | "creativity" | "outreach";
  summary: Placeholder<string>;
  description: Placeholder<string>;
  stack: Placeholder<string[]>;
  team: Placeholder<string[]>;
  /** Paths under /public/images/projects */
  images: Placeholder<string[]>;
  links: Placeholder<{ label: string; href: string }[]>;
}

/**
 * PROJECTS: no project data was supplied with the repository, so every
 * artefact below is a clearly marked placeholder slot, one per house.
 */
export const PROJECTS: Project[] = [
  {
    id: "artefact-software",
    house: "software",
    name: { value: "Software artefact", placeholder: true },
    summary: { value: "A software project by E Labs members.", placeholder: true },
    description: { value: "Replace with the real project description: the problem, what was built and what it achieved.", placeholder: true },
    stack: { value: ["Add", "technologies"], placeholder: true },
    team: { value: ["Add team members"], placeholder: true },
    images: { value: [], placeholder: true },
    links: { value: [], placeholder: true },
  },
  {
    id: "artefact-hardware",
    house: "hardware",
    name: { value: "Hardware artefact", placeholder: true },
    summary: { value: "A hardware or embedded project by E Labs members.", placeholder: true },
    description: { value: "Replace with the real project description, components used and outcomes.", placeholder: true },
    stack: { value: ["Add", "components"], placeholder: true },
    team: { value: ["Add team members"], placeholder: true },
    images: { value: [], placeholder: true },
    links: { value: [], placeholder: true },
  },
  {
    id: "artefact-creativity",
    house: "creativity",
    name: { value: "Creative artefact", placeholder: true },
    summary: { value: "A design, film or photography project by E Labs members.", placeholder: true },
    description: { value: "Replace with the real project description and process.", placeholder: true },
    stack: { value: ["Add", "tools"], placeholder: true },
    team: { value: ["Add team members"], placeholder: true },
    images: { value: [], placeholder: true },
    links: { value: [], placeholder: true },
  },
  {
    id: "artefact-outreach",
    house: "outreach",
    name: { value: "Outreach artefact", placeholder: true },
    summary: { value: "A campaign, event or partnership led by E Labs members.", placeholder: true },
    description: { value: "Replace with the real campaign or event description and its reach.", placeholder: true },
    stack: { value: ["Add", "channels"], placeholder: true },
    team: { value: ["Add team members"], placeholder: true },
    images: { value: [], placeholder: true },
    links: { value: [], placeholder: true },
  },
];

/** Years of study offered in the registration form. */
export const YEARS_OF_STUDY = ["1st year", "2nd year", "3rd year", "4th year", "Postgraduate"] as const;

/**
 * Recruitment copy. The privacy wording describes how the site handles data
 * (server-side storage, no third parties in code); the society should confirm
 * it matches their real retention practice before launch.
 */
export const RECRUITMENT = {
  privacyNote:
    "Your answers are sent securely to the E Labs recruitment team and stored only to process your application to the society. They are not shown publicly or shared outside the recruitment team.",
  submissionNote:
    "Sealing this page records your application. It is not an offer of selection: the recruitment team reviews every application and will contact you about next steps.",
  /** Placeholder: who signs the confirmation letter. */
  signatory: { value: "The E Labs Recruitment Team", placeholder: false },
} as const;
