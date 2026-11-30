export interface LanguageStat {
  name: string;
  percent: number;
  color: string;
}

export interface Project {
  slug: string;
  index: string;
  title: string;
  subtitle: string;
  year: string;
  status: "Completed" | "Active Iteration" | "Live";
  category: string;
  summary: string;
  image: string;
  imageAlt: string;
  stack: string[];
  languages?: LanguageStat[];
  repoUrl?: string;
  liveUrl?: string;
  caseStudy: {
    overview: string;
    challenge: string;
    solution: string;
    architecture: string[];
    learnings: string[];
  };
}

/**
 * Add any new project right here — it automatically appears on the home page
 * and generates its own dedicated case study route at /projects/[slug].
 */
export const PROJECTS: Project[] = [
  {
    slug: "ghoul-dex",
    index: "01",
    title: "Ghoul Dex",
    subtitle: "Interactive character & lore encyclopedia web app",
    year: "2025",
    status: "Active Iteration",
    category: "Web Application · Data Pipeline",
    summary:
      "A fast, structured web encyclopedia pairing a Python data-preparation pipeline with a clean HTML, CSS, and vanilla JavaScript interface.",
    image: "/images/ghoul-dex.jpg",
    imageAlt: "Dark crimson crystalline archive artwork representing Ghoul Dex",
    stack: ["HTML", "JavaScript", "Python", "CSS"],
    languages: [
      { name: "HTML", percent: 67.2, color: "#E34C26" },
      { name: "JavaScript", percent: 17.4, color: "#F1E05A" },
      { name: "Python", percent: 9.0, color: "#3572A5" },
      { name: "CSS", percent: 6.4, color: "#7B5EA7" },
    ],
    caseStudy: {
      overview:
        "Ghoul Dex is an independent encyclopedia project built to organize character profiles, classifications, and attributes into a fast, browsable web experience without relying on heavy frameworks.",
      challenge:
        "Structuring a large volume of catalog entries so every item stays consistent, searchable, and instant to navigate while keeping the codebase lightweight and maintainable.",
      solution:
        "Combined Python scripts to normalize and generate clean data structures with a vanilla JavaScript, HTML, and CSS frontend focused on direct DOM speed and clear visual hierarchy.",
      architecture: [
        "Python preprocessing pipeline to clean, structure, and update catalog records",
        "Semantic HTML templates driving 67% of the project for fast initial rendering",
        "Modular vanilla JavaScript for interactive browsing, lookup, and detail views",
        "Custom CSS layout system tailored for readable dark-themed entries",
      ],
      learnings: [
        "Separating data preparation (Python) from presentation (HTML/JS/CSS) makes scaling new entries painless.",
        "Building without a framework sharpened fundamentals in DOM manipulation, event handling, and state flow.",
      ],
    },
  },
  {
    slug: "vinted-live-monitor",
    index: "02",
    title: "Vinted Live Monitor",
    subtitle: "Real-time listing tracker & instant filtering engine",
    year: "2025",
    status: "Active Iteration",
    category: "Real-Time Tooling · Automation",
    summary:
      "A low-latency live monitoring utility that watches newly published marketplace listings, filters noise in real time, and surfaces exact matches seconds after posting.",
    image: "/images/vinted-monitor.jpg",
    imageAlt: "Precision obsidian optical prism with vermilion signal beam representing Vinted Live Monitor",
    stack: ["Python", "HTTP Polling", "Real-Time Filtering", "Automation"],
    caseStudy: {
      overview:
        "Built out of a practical need to spot underpriced or rare items the moment they appear, this tool continuously monitors incoming marketplace listings and filters them against custom criteria in real time.",
      challenge:
        "Marketplace feeds are noisy and time-sensitive: manual refreshing misses opportunities, while naive polling wastes requests, triggers rate limits, and surfaces duplicate entries.",
      solution:
        "Engineered a focused real-time watcher that deduplicates seen item IDs in memory, evaluates multi-criteria rules (brand, price ceiling, condition, keywords), and surfaces only verified new hits immediately.",
      architecture: [
        "Continuous polling loop with controlled intervals to respect request pacing",
        "In-memory deduplication index so previously seen listings are never re-triggered",
        "Configurable filter ruleset for price thresholds, categories, and keyword matching",
        "Instant notification output with direct item metadata for immediate inspection",
      ],
      learnings: [
        "Working with live HTTP responses taught defensive parsing, timeout handling, and graceful recovery from network hiccups.",
        "Designing clean filter logic early keeps the monitor fast even when watching multiple search queries.",
      ],
    },
  },
  {
    slug: "portfolio-v1",
    index: "03",
    title: "Portfolio v1",
    subtitle: "Custom WebGL shader, GSAP choreography & Next.js architecture",
    year: "2026",
    status: "Live",
    category: "Creative Engineering · WebGL",
    summary:
      "This site: a performance-conscious creative engineering showcase pairing a pointer-reactive Three.js GLSL topographic shader with Lenis smooth scroll and GSAP ScrollTrigger.",
    image: "/images/portfolio-v1.jpg",
    imageAlt: "Sculptural dark liquid obsidian topographic ridges with vermilion rim light",
    stack: ["Next.js", "TypeScript", "Three.js / GLSL", "GSAP", "Lenis", "Tailwind CSS"],
    caseStudy: {
      overview:
        "Designed as both a personal introduction for recruiters and a technical demonstration of modern frontend craft, visual restraint, and maintainable data-driven architecture.",
      challenge:
        "Delivering a bold, studio-grade visual experience with a live WebGL hero and smooth scroll choreography without sacrificing readability, accessibility, or 60fps performance.",
      solution:
        "Built a custom GLSL simplex-wave shader in Three.js with capped pixel ratio, offscreen pausing, and full WebGL resource disposal, paired with a single Lenis + GSAP ScrollTrigger pipeline and automatic prefers-reduced-motion fallbacks.",
      architecture: [
        "Next.js App Router with static generation for instant page loads and clean SEO metadata",
        "Single-file data architecture (src/data/projects.ts) so new projects ship in under a minute",
        "Custom Three.js fragment/vertex shader with throttled pointer uniforms and static fallback",
        "Unified Lenis smooth-scroll loop synced to GSAP ticker with full cleanup on unmount",
      ],
      learnings: [
        "Restraint makes motion feel expensive: one purposeful WebGL hero and crisp ease-out transitions beat cluttered animations.",
        "Designing for keyboard focus, reduced motion, and mobile viewports from day one keeps the UI solid everywhere.",
      ],
    },
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
