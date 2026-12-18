<div align="center">

# TANGUY DELALANDRE — PORTFOLIO

**Creative engineering portfolio built with Next.js 15, Three.js / custom GLSL shaders, GSAP, Lenis, and Web Audio synthesis.**

[![Live Site](https://img.shields.io/badge/Live_Site-GitHub_Pages-111111?style=flat-square&logo=githubpages&logoColor=white)](https://tangozozo.github.io/portfolio/)
[![Next.js](https://img.shields.io/badge/Next.js-15.3-000000?style=flat-square&logo=nextdotjs&logoColor=white)](#tech-stack)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](#tech-stack)
[![Three.js](https://img.shields.io/badge/Three.js-GLSL-18181b?style=flat-square&logo=threedotjs&logoColor=white)](#webgl-hero-modes)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](#tech-stack)

**🇬🇧 English** · [🇫🇷 Français](README.fr.md) · [Live Site](https://tangozozo.github.io/portfolio/) · [WebGL Modes](#webgl-hero-modes) · [Featured Projects](#featured-projects) · [Architecture](#architecture) · [Quick Start](#quick-start)

<br />

<img src="public/images/portfolio-mono.jpg" alt="Tanguy Delalandre Portfolio visual preview" width="100%" />

</div>

---

## Overview

A statically exported creative-engineering portfolio designed for recruiters and technical leads. It combines an interactive **Three.js / GLSL WebGL hero**, data-driven case studies generated from a single TypeScript source of truth, smooth scroll choreography (`Lenis` + `GSAP ScrollTrigger`), a keyboard-accessible UNIX command drawer, and zero-asset **Web Audio API** micro-feedback.

## WebGL Hero Modes

`HeroCanvas.tsx` runs three switchable custom GLSL shader modes with live GPU telemetry, off-screen WebGL pausing, full GPU disposal on unmount, and automatic `prefers-reduced-motion` fallbacks:

| Mode | Identifier | Shader Technique |
| :--- | :--- | :--- |
| **01** | `X-RAY` | 1-bit ordered xerox dithering spreading dynamically under the pointer |
| **02** | `CHROME` | Studio specular relighting computed from reconstructed surface normals |
| **03** | `CLOTH` | Real-time 3D draped leather vertex & fragment shader (`ClothCanvas.tsx`) |

## Interactive Highlights

- **Single Source of Truth:** Adding an entry to `src/data/projects.ts` automatically generates both its homepage card and its static case-study route at `/projects/[slug]`.
- **UNIX Command Drawer (`TerminalDrawer`):** Press `/` anywhere on the site to navigate projects, inspect metadata, or jump to sections via keyboard.
- **Spec Ticket Printer (`SpecTicketPrinter`):** Editorial interactive specification sheet component.
- **Zero-Asset Web Audio (`src/lib/sound.ts`):** Procedural ambient and UI impulse synthesis via the Web Audio API — no external audio files.
- **Dual-Target Build:** Runs at root `/` in local development and exports cleanly to `./out` with `basePath: "/portfolio"` when `GITHUB_PAGES=true`.

## Featured Projects

| № | Project | Core Stack | Links |
| :---: | :--- | :--- | :--- |
| 01 | **ShinyForge** | TypeScript, Vite, WebAssembly / ASM (SM83, Thumb, ARM11, AArch64), Web Workers | [Repo](https://github.com/Tangozozo/ShinyForge) · [Live](https://tangozozo.github.io/ShinyForge/) |
| 02 | **Ghoul Dex** | Vanilla JS, Firebase Spark, PWA, Static Catalog Architecture | — |
| 03 | **Herbarium** | Raw WebGL 1.0, Custom GLSL Shaders, Procedural 3D Geometry (0 deps) | [Repo](https://github.com/Tangozozo/Herbarium) · [Live](https://tangozozo.github.io/Herbarium/) |
| 04 | **Portfolio** | Next.js 15, React 19, TypeScript, Three.js / GLSL, GSAP, Lenis | [Repo](https://github.com/Tangozozo/portfolio) · [Live](https://tangozozo.github.io/portfolio/) |
| 05 | **OSSUARY** | PHP 8.1+, SQLite, PDO, Atomic Transactions, CSRF/XSS Protection | [Repo](https://github.com/Tangozozo/OSSUARY) · [Demo](https://tangozozo.github.io/OSSUARY/) |
| 06 | **Puissance 4 IA** | Java Swing, Vanilla HTML/JS, Minimax & Alpha-Beta Pruning | [Repo](https://github.com/Tangozozo/puissance-4-ia) · [Demo](https://tangozozo.github.io/puissance-4-ia/) |
| 07 | **Vinted Live Monitor** | Python, Playwright, SQLite, Passive Polling & Anti-Block Pacing | — |

## Architecture

```mermaid
flowchart TB
    Data["src/data/<br/>profile.ts · projects.ts"] --> Home["src/app/page.tsx<br/>HomeClient.tsx"]
    Data --> Case["src/app/projects/[slug]/page.tsx<br/>Static Case Studies"]
    Home --> WebGL["HeroCanvas.tsx & ClothCanvas.tsx<br/>Three.js + 3 Custom GLSL Modes"]
    Home --> Motion["SmoothScrollProvider.tsx<br/>Lenis + GSAP ScrollTrigger"]
    Home --> UI["TerminalDrawer ('/') · SpecTicketPrinter<br/>ReactiveImage · Web Audio (sound.ts)"]
    Home --> Export["next.config.ts<br/>GITHUB_PAGES=true → ./out"]
    Case --> Export
```

### Project Structure

```text
portfolio/
├── .github/workflows/deploy.yml   # Automated GitHub Pages static build & deploy (master)
├── public/images/                 # Editorial project visuals and WebGL textures
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root layout, metadata, SmoothScrollProvider
│   │   ├── page.tsx               # Landing entry
│   │   ├── globals.css            # Tailwind CSS 4 theme & editorial typography
│   │   ├── not-found.tsx          # Custom 404 page
│   │   └── projects/[slug]/       # Statically generated project case studies
│   ├── components/                # HeroCanvas, ClothCanvas, ReactiveImage, HomeClient,
│   │                              # TerminalDrawer, SpecTicketPrinter, Navbar, Footer
│   ├── data/                      # profile.ts & projects.ts (single source of truth)
│   └── lib/                       # sound.ts (procedural Web Audio synth & UI SFX)
└── next.config.ts                 # Conditional static export + /portfolio basePath
```

## Tech Stack

- **Framework:** Next.js 15.3 (App Router) · React 19.1 · TypeScript 5.8
- **Styling:** Tailwind CSS 4 (`@tailwindcss/postcss`) · `lucide-react`
- **Graphics & Motion:** Three.js 0.174 (GLSL) · GSAP 3.12 · Lenis 1.2
- **Audio & Hosting:** Native Web Audio API · GitHub Pages static export (`master` branch)

## Quick Start

Requires **Node.js 18+**.

```bash
git clone https://github.com/Tangozozo/portfolio.git
cd portfolio
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Next.js dev server at `http://localhost:3000` |
| `npm run build` | Production build (`GITHUB_PAGES=true` generates static `./out` with `/portfolio` basePath) |
| `npm run start` | Serve the production build locally |
| `npx tsc --noEmit` | Run strict TypeScript type-checking |

---

<div align="center">

Built by **[Tanguy Delalandre](https://tangozozo.github.io/portfolio/)** · [GitHub](https://github.com/Tangozozo) · `tanguy.delalandre@icloud.com`

</div>
