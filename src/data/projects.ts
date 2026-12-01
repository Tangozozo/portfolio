import type { ImageEffect } from "@/components/ReactiveImage";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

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
  effect: ImageEffect;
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
    image: `${BASE}/images/ghoul-dex-thorns.jpg`,
    imageAlt: "Forged oxidized sterling silver thorns sculpture representing Ghoul Dex",
    effect: "relight",
    stack: ["HTML", "JavaScript", "Python", "CSS"],
    languages: [
      { name: "HTML", percent: 67.2, color: "#ECEAE4" },
      { name: "JavaScript", percent: 17.4, color: "#C9BDA8" },
      { name: "Python", percent: 9.0, color: "#8A8884" },
      { name: "CSS", percent: 6.4, color: "#4E4D4B" },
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
    image: `${BASE}/images/vinted-monitor-mono.jpg`,
    imageAlt: "Brutalist metallic prism and laser beam representing Vinted Live Monitor",
    effect: "scan",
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
    image: `${BASE}/images/portfolio-mono.jpg`,
    imageAlt: "Sculptural liquid dark mercury and oxidized silver topographic wave",
    effect: "mercury",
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
  {
    slug: "ossuary",
    index: "04",
    title: "OSSUARY",
    subtitle: "Dark archive clothing store built with PHP, SQLite & atomic checkout",
    year: "2026",
    status: "Live",
    category: "Full-Stack E-Commerce · PHP & SQLite",
    summary:
      "A fictional dark archive fashion storefront featuring category and season filters, session cart, SQL-transaction stock management, and a hardened admin back-office.",
    image: `${BASE}/images/ossuary-archive.jpg`,
    imageAlt: "Translucent smoked obsidian shards and suspended liquid chrome spheres representing OSSUARY",
    effect: "mercury",
    stack: ["PHP", "SQLite", "PDO", "CSS", "Security"],
    languages: [
      { name: "PHP", percent: 75.3, color: "#ECEAE4" },
      { name: "CSS", percent: 24.7, color: "#8A8884" },
    ],
    repoUrl: "https://github.com/Tangozozo/OSSUARY",
    liveUrl: "https://tangozozo.github.io/OSSUARY/",
    caseStudy: {
      overview:
        "OSSUARY is a full-stack e-commerce portfolio project built for BUT Informatique, modeling an archive clothing label with a dark editorial storefront, customer checkout flow, and complete inventory administration.",
      challenge:
        "Preventing race conditions and overselling on limited-stock items while hardening every endpoint and form against SQL injection, XSS, CSRF, and unsafe file uploads without relying on a framework.",
      solution:
        "Structured a clean PHP 8 + SQLite (PDO) architecture where checkout wraps stock decrements inside atomic SQL transactions, paired with prepared statements, CSRF tokens, password_hash authentication, and server-side MIME validation for product uploads.",
      architecture: [
        "Relational SQLite schema linking products, orders, order_items, and admin users via PDO",
        "Atomic SQL transaction checkout that verifies and decrements inventory without overselling",
        "Hardened back-office supporting product creation, MIME-checked image uploads, stock edits, and order tracking",
        "Security baseline across all routes: prepared statements, htmlspecialchars output escaping, CSRF tokens, and whitelisted sort keys",
      ],
      learnings: [
        "Implementing authentication, CSRF protection, and transactional stock updates from scratch builds real intuition for what web frameworks abstract away.",
        "Keeping database access isolated in a small PDO layer makes migrating from SQLite to MySQL straightforward.",
      ],
    },
  },
  {
    slug: "puissance-4-ia",
    index: "05",
    title: "Puissance 4 IA",
    subtitle: "Connect Four with 3-tier Minimax / Alpha-Beta AI (Web & Java Swing)",
    year: "2026",
    status: "Live",
    category: "Game AI · Algorithms",
    summary:
      "Playable Connect Four in the browser alongside a Java Swing desktop version, featuring a three-tier AI opponent scaling from random moves to depth-6 Minimax with alpha-beta pruning.",
    image: `${BASE}/images/hero-chrome-hardware.jpg`,
    imageAlt: "Precision dark chrome hardware representing Puissance 4 IA",
    effect: "relight",
    stack: ["Java", "Swing", "HTML / JS", "Minimax", "Alpha-Beta Pruning"],
    languages: [
      { name: "Java", percent: 58.3, color: "#ECEAE4" },
      { name: "HTML", percent: 41.7, color: "#C9BDA8" },
    ],
    repoUrl: "https://github.com/Tangozozo/puissance-4-ia",
    liveUrl: "https://tangozozo.github.io/puissance-4-ia/",
    caseStudy: {
      overview:
        "A dual-target Connect Four implementation offering instant browser play and a native Java Swing desktop client, designed to demonstrate adversarial search algorithms in an interactive format.",
      challenge:
        "Evaluating deep game trees quickly enough to keep turns responsive while making the AI play strategically rather than just reacting one move ahead.",
      solution:
        "Modeled the 6×7 board as a lightweight matrix and built three progressive AI tiers—random baseline, depth-4 Minimax, and depth-6 Minimax with alpha-beta pruning—guided by a heuristic scoring four-in-a-row threats, center control, and opponent blocks.",
      architecture: [
        "Compact 6×7 matrix board state with fast win-detection and column-drop mechanics",
        "Three AI difficulty levels: random moves, depth-4 Minimax, and depth-6 alpha-beta pruned Minimax",
        "Custom heuristic evaluation weighting immediate threats, center-column dominance, and defensive blocking",
        "Dual delivery: standalone Java Swing desktop application and GitHub Pages browser edition",
      ],
      learnings: [
        "Alpha-beta pruning dramatically cuts explored branches, enabling 6-ply lookahead with near-instant move times.",
        "A clear heuristic function matters as much as search depth—prioritizing center control immediately elevates play quality.",
      ],
    },
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
