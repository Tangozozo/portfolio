# Tanguy Delalandre — Portfolio

Personal developer portfolio built with **Next.js 15**, **TypeScript**, **Tailwind CSS 4**, **Three.js / GLSL**, **GSAP**, and **Lenis**.

## Highlights

- **Interactive WebGL Hero (`HeroCanvas`)** — Three custom GLSL modes with live GPU telemetry and `prefers-reduced-motion` fallbacks:
  - `01 X-RAY` — 1-bit ordered xerox dither spreading under the cursor
  - `02 CHROME` — Studio relighting from rebuilt surface normals
  - `03 CLOTH` — Real-time 3D draped leather vertex/fragment shader
- **Data-Driven Case Studies** — Projects live in `src/data/projects.ts` and automatically generate dedicated routes at `/projects/[slug]`.
- **Interactive Details** — UNIX-style command drawer (`TerminalDrawer`, press `/`), spec ticket printer (`SpecTicketPrinter`), smooth scrolling (`Lenis` + `GSAP ScrollTrigger`), and subtle Web Audio feedback (`src/lib/sound.ts`).

## Featured Projects

| № | Project | Stack | Links |
| --- | --- | --- | --- |
| 01 | **Ghoul Dex** | HTML, JavaScript, Python, CSS | — |
| 02 | **Vinted Live Monitor** | Python, HTTP Polling, Automation | — |
| 03 | **Portfolio v1** | Next.js, TypeScript, Three.js / GLSL, GSAP, Lenis | [Repo](https://github.com/Tangozozo/portfolio) |
| 04 | **OSSUARY** | PHP, SQLite, PDO, CSS | [Repo](https://github.com/Tangozozo/OSSUARY) · [Demo](https://tangozozo.github.io/OSSUARY/) |
| 05 | **Puissance 4 IA** | Java, Swing, HTML / JS, Minimax / Alpha-Beta | [Repo](https://github.com/Tangozozo/puissance-4-ia) · [Demo](https://tangozozo.github.io/puissance-4-ia/) |

## Project Structure

```text
public/images/         Editorial visuals and textures
src/
├── app/               Next.js App Router pages (home + /projects/[slug])
├── components/        HeroCanvas, ClothCanvas, ReactiveImage, HomeClient, TerminalDrawer, etc.
├── data/              profile.ts & projects.ts (single source of truth)
└── lib/               sound.ts (Web Audio UI impulses)
```

## Getting Started

Requires **Node.js 18+**.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

- `npm run dev` — Start the local Next.js dev server
- `npm run build` — Build for production
- `npm run start` — Serve the production build
- `npm run lint` — Run ESLint

## Contact

- GitHub: [@Tangozozo](https://github.com/Tangozozo)
- Email: `tanguy.delalandre@icloud.com`
