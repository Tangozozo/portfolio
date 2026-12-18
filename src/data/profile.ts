export const PROFILE = {
  name: "Tanguy Delalandre",
  shortName: "Tanguy D.",
  role: "Junior Developer",
  tagline: "Building fast, deliberate software with an eye for precision.",
  availability: "Open to Junior Roles, Apprenticeships & Dev Training",
  location: "Montpellier, France",
  email: "tanguy.delalandre@icloud.com",
  phone: "+33 6 14 23 47 21",
  phoneHref: "tel:+33614234721",
  github: "https://github.com/Tangozozo",
  githubHandle: "Tangozozo",
  // Drop your cleaned PDF at public/Tanguy-Delalandre-CV.pdf and set to "/Tanguy-Delalandre-CV.pdf"
  cvUrl: null as string | null,
  languages: [
    { name: "French", level: "Native" },
    { name: "English", level: "Working Proficiency" },
  ],
} as const;

export interface CapabilityGroup {
  index: string;
  title: string;
  description: string;
  items: string[];
}

export const CAPABILITIES: CapabilityGroup[] = [
  {
    index: "01",
    title: "Frontend & Interfaces",
    description:
      "Semantic HTML, modern CSS, ES Modules / TypeScript, offline-capable PWAs, and motion that serves clarity.",
    items: ["TypeScript / ES Modules", "Next.js / React", "PWA & Web Workers", "CSS3 / Tailwind", "HTML5"],
  },
  {
    index: "02",
    title: "Systems, Data & Tooling",
    description:
      "Client-side binary tooling, Firebase & SQLite backends, Python pipelines, and automated verification.",
    items: ["Python", "Firebase / SQLite", "Binary & ASM Tooling", "Data Pipelines", "CLI & Test Suites"],
  },
  {
    index: "03",
    title: "3D, Visuals & Craft",
    description:
      "Spatial thinking from 3D/VR kitchen modeling and scale-model finishing, brought to native WebGL, GLSL, and UI polish.",
    items: ["WebGL / Three.js / GLSL", "GSAP & Lenis", "3D Modeling / VR", "Responsive Design", "Git & GitHub"],
  },
];

export interface JourneyItem {
  period: string;
  title: string;
  organization: string;
  location: string;
  kind: "Education" | "Experience";
  summary: string;
  highlights: string[];
}

export const JOURNEY: JourneyItem[] = [
  {
    period: "2024 — 2026",
    title: "BUT Informatique (2 Years Completed)",
    organization: "IUT Amiens · CNED",
    location: "Amiens, France",
    kind: "Education",
    summary:
      "Built core computer science foundations across algorithms, web development, and scripting before shifting focus to intensive hands-on project building.",
    highlights: [
      "Algorithms, data structures, and web fundamentals",
      "Independent project execution and self-directed learning",
    ],
  },
  {
    period: "07/2024 — 08/2024",
    title: "Commercial Associate & Checkout Lead",
    organization: "Carrefour",
    location: "Abbeville, France",
    kind: "Experience",
    summary:
      "High-throughput retail operations requiring speed, accuracy under pressure, and full station ownership.",
    highlights: [
      "Handled 150–200 customers daily (€6k–€9k daily flow) with zero-error discipline",
      "Managed opening/closing autonomously and onboarded new student hires",
    ],
  },
  {
    period: "2020 — 2023",
    title: "Baccalauréat Général (HGGSP & SES)",
    organization: "Lycée des Métiers Boucher de Perthes",
    location: "Abbeville, France",
    kind: "Education",
    summary:
      "General baccalaureate with analytical focus on geopolitics, economics, and structured argumentation.",
    highlights: [
      "Earlier 2020 Cuisinella internship: on-site measurements, 3D kitchen modeling, and VR client demos",
    ],
  },
];

export const INTERESTS = [
  {
    label: "Scale Modeling",
    detail: "Assembly, airbrush painting, and micro-scale finishing — where patience meets visual precision.",
  },
  {
    label: "Motorsport",
    detail: "Drawn to telemetry, aerodynamics, and the relentless pursuit of shaving milliseconds.",
  },
  {
    label: "Video Games",
    detail: "Interactive systems, game feel, and responsive interfaces that reward attention.",
  },
  {
    label: "Cooking & Pastry",
    detail: "Exact ratios, timing, and iteration until the result holds up on every plate.",
  },
] as const;
