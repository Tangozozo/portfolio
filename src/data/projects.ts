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
    slug: "shinyforge",
    index: "01",
    title: "ShinyForge",
    subtitle: "100% client-side Pokémon shiny patcher (G2–G9) & deterministic randomizer (G1–G5)",
    year: "2026",
    status: "Live",
    category: "Systems & Binary Tooling · PWA",
    summary:
      "Zero-backend TypeScript/Vite PWA combining legal Pokémon shiny-rate binary patching across SM83, Thumb-1, ARM11, and AArch64 with custom test VMs and a deterministic G1–G5 randomizer.",
    image: `${BASE}/images/shinyforge-core-v1.jpg`,
    imageAlt: "Monochrome precision silicon die and metallic circuit traces representing ShinyForge",
    effect: "scan",
    stack: [
      "TypeScript",
      "Vite 6",
      "Web Workers",
      "SM83 / Thumb-1 / ARM11 / AArch64 ASM",
      "PWA",
      "Zero Runtime Deps",
    ],
    repoUrl: "https://github.com/Tangozozo/ShinyForge",
    liveUrl: "https://tangozozo.github.io/ShinyForge/",
    caseStudy: {
      overview:
        "ShinyForge is a 100% client-side offline-capable web application (bilingual FR/EN PWA with automatic language detection) that patches Pokémon shiny odds across generations 2 through 9 while keeping native shiny thresholds strictly intact, alongside a deterministic G1–G5 randomizer and QoL suite.",
      challenge:
        "Modifying compiled game binaries across four CPU architectures (SM83, Thumb-1 ARMv4T, ARM11, and AArch64) directly in the browser without any server, runtime dependencies, or broken RNG legality—and without triggering freezes on real hardware or emulators.",
      solution:
        "Engineered a strict TypeScript binary core running in Web Workers with zero external runtime dependencies, CSP connect-src 'none', and zero innerHTML. Built custom assembly patchers, ROM hack plugins (CFRU, pokeemerald, Boundless BW2, Drayano), a GBA v6 inline LCG stub synced to REG_VCOUNT [162..217] for Method_1 legality, and in-house SM83 & Thumb-1 test VMs.",
      architecture: [
        "100% client-side binary core handling IPS/BPS patching, LZ4/BLZ/NARC/NSO0 formats, and legality validation inside Web Workers",
        "Multi-architecture assembly patchers targeting GBC (SM83), GBA (Thumb-1), NDS, 3DS ExeFS (ARM11), and Switch NSO0 exefs/main (AArch64, including PLA & SwSh)",
        "Deterministic v4 randomizer (SF4:v1: seeds) with DFS anti-cycle evolution graphs and dedicated ROM hack plugins",
        "60/60 passing tests via node --test, custom SM83 & Thumb-1 test VMs, >92% coverage on src/core/, and emulator + PKHeX validation",
      ],
      learnings: [
        "Writing lightweight CPU test VMs for SM83 and Thumb-1 catches instruction-encoding and branch bugs before ever booting an emulator.",
        "Enforcing strict client-side constraints (zero backend, zero runtime deps, connect-src 'none') produces fast, auditable binary tooling that runs offline anywhere.",
      ],
    },
  },
  {
    slug: "ghoul-dex",
    index: "02",
    title: "Ghoul Dex",
    subtitle: "Zero-cost Monster High catalog & collection tracker PWA (1,068 entries)",
    year: "2025 — 2026",
    status: "Live",
    category: "Web Application · Firebase & PWA",
    summary:
      "A zero-framework ES Modules SPA and mobile-native PWA cataloging 1,068 Monster High releases across 84 characters on Firebase Spark (€0/month), with Firestore sync, App Check, and FR/EN i18n.",
    image: `${BASE}/images/ghoul-dex-thorns.jpg`,
    imageAlt: "Forged oxidized sterling silver thorns sculpture representing Ghoul Dex",
    effect: "relight",
    stack: [
      "JavaScript (ES Modules)",
      "Firebase Spark",
      "Firestore & Auth",
      "App Check",
      "PWA",
      "Python",
    ],
    repoUrl: "https://github.com/Tangozozo/ghoul-dex",
    liveUrl: "https://ghoul-dex.web.app",
    caseStudy: {
      overview:
        "Ghoul Dex is a community-oriented Monster High catalog and collection tracker covering G1, G2, G3, and Skullector releases (84 characters, 1,068 items), architected to stay 100% free for both users and the maintainer on Firebase's Spark tier (€0/month).",
      challenge:
        "Serving a media-rich 1,068-item catalog with user accounts, duplicate tracking, public profiles, and a friends list while staying strictly inside Firebase Spark quotas (360 MB/day Hosting egress and free Firestore read/write limits) and ensuring smooth mobile PWA performance.",
      solution:
        "Served the entire catalog as static JSON paired with WebP portraits compressed by 63%, consolidated each user's collection into a single Firestore document (users/{uid}/collection/public) to minimize reads, and built a zero-framework ES Modules PWA with 432/432 FR/EN i18n keys, App Check (reCAPTCHA Enterprise), and strict Firestore rules.",
      architecture: [
        "Zero-framework HTML5/CSS3/native ES Modules SPA with mobile-native PWA caching (public/sw.js) and complete FR/EN localization (432/432 keys)",
        "Static JSON catalog (84 characters, 1,068 entries) and compressed WebP assets (-63%) engineered for Firebase Spark's 360 MB/day egress budget",
        "Single-document Firestore collection model with strict firestore.rules, CSP, App Check, duplicate copies tracking (up to 10), paginated Friends book (15/page), CSV export, and share cards",
        "Python catalog/SEO pipelines and GitHub Actions CI with automated weekly release checks",
      ],
      learnings: [
        "Treating free-tier quotas as first-class architectural constraints—static JSON, 1-doc user state, and aggressive WebP compression—unlocks real production scale at €0/month.",
        "Testing on real mobile browsers exposed subtle issues like iOS pinch-zoom OOM crashes and cache-busting requirements for immutable WebP portraits.",
      ],
    },
  },
  {
    slug: "herbarium",
    index: "03",
    title: "Herbarium",
    subtitle: "Procedural 3D floral generator in native WebGL 1 & 4 GLSL shaders",
    year: "2026",
    status: "Completed",
    category: "Creative Engineering · Native WebGL",
    summary:
      "A zero-dependency native WebGL 1 procedural 3D botanical generator (7 files total) rendering 48 rare species across 14 morphological archetypes through a 2-pass pipeline and 4 GLSL post-process shaders.",
    image: `${BASE}/images/herbarium-flora-v1.jpg`,
    imageAlt: "Monochrome micro-pixel 3D botanical point-cloud specimen representing Herbarium",
    effect: "dither",
    stack: [
      "JavaScript (ES Modules)",
      "WebGL 1",
      "GLSL (4 Shaders)",
      "HTML5 / CSS3",
      "Zero Dependencies",
    ],
    repoUrl: "https://github.com/Tangozozo/Herbarium",
    caseStudy: {
      overview:
        "HERBARIUM // 3D Micro-Pixel is a 100% client-side procedural 3D floral composition generator built in pure ES Modules and native WebGL 1 across just 7 files, pairing deterministic #XXXX-XXXX seeds and 7 palettes with high-resolution PNG export.",
      challenge:
        "Generating dense, visually distinct 3D botanical compositions across 48 rare species without external 3D libraries, ensuring blooms never intersect in 3D space while keeping geometry generation deterministic and testable outside the browser.",
      solution:
        "Separated pure 3D point-cloud, edge-hair, and architectural wire generation (scene3d.js) from the 2-pass WebGL 1 renderer (webgl-app.js), adding a 3D anti-overlap bloom solver (>=90% sum of radii) and 4 custom GLSL post-process shaders (BAYER, GRAVURE, CEL, HALO) with density and trame controls.",
      architecture: [
        "Botanical database (flora-db.js) defining 48 rare and exotic species across 14 morphological 3D archetypes",
        "Pure 3D geometry engine (scene3d.js) with 3D anti-overlap solver, 7 color palettes, and deterministic #XXXX-XXXX hash seed parsing",
        "Two-pass native WebGL 1 renderer (webgl-app.js) with 3D flow-field animation, 4 GLSL post-process shaders (BAYER, GRAVURE, CEL, HALO), and preserveDrawingBuffer PNG export",
        "DOM-free Node self-check suite (test.mjs) asserting SHA-256 determinism, >6,000 points per species, 30-seed uniqueness, zero 3D overlap, and >20,000 points across all 7 palettes",
      ],
      learnings: [
        "Decoupling pure 3D geometry math from WebGL rendering makes procedural graphics unit-testable in plain Node with deterministic SHA-256 assertions.",
        "Writing raw WebGL 1 and custom GLSL post-process passes with zero dependencies deepens control over framebuffers, point sprites, and export buffers.",
      ],
    },
  },
  {
    slug: "portfolio-v1",
    index: "04",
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
    index: "05",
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
    index: "06",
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
  {
    slug: "vinted-live-monitor",
    index: "07",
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
];

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
