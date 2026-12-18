<div align="center">

# TANGUY DELALANDRE — PORTFOLIO

**Portfolio d'ingénierie créative conçu avec Next.js 15, Three.js / shaders GLSL sur mesure, GSAP, Lenis et synthèse Web Audio.**

[![Site en ligne](https://img.shields.io/badge/Site_en_ligne-GitHub_Pages-111111?style=flat-square&logo=githubpages&logoColor=white)](https://tangozozo.github.io/portfolio/)
[![Next.js](https://img.shields.io/badge/Next.js-15.3-000000?style=flat-square&logo=nextdotjs&logoColor=white)](#stack-technique)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](#stack-technique)
[![Three.js](https://img.shields.io/badge/Three.js-GLSL-18181b?style=flat-square&logo=threedotjs&logoColor=white)](#modes-webgl-du-héros)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](#stack-technique)

[🇬🇧 English](README.md) · **🇫🇷 Français** · [Site en ligne](https://tangozozo.github.io/portfolio/) · [Modes WebGL](#modes-webgl-du-héros) · [Projets présentés](#projets-présentés) · [Architecture](#architecture) · [Démarrage rapide](#démarrage-rapide)

<br />

<img src="public/images/portfolio-mono.jpg" alt="Aperçu visuel du portfolio de Tanguy Delalandre" width="100%" />

</div>

---

## Présentation

Portfolio d'ingénierie créative exporté en statique pour GitHub Pages, pensé pour les recruteurs et leads techniques. Il associe un **héros WebGL interactif Three.js / GLSL**, des études de cas générées depuis une source de vérité TypeScript unique, une chorégraphie de scroll fluide (`Lenis` + `GSAP ScrollTrigger`), un tiroir de commandes UNIX accessible au clavier et un retour sonore **Web Audio API** sans aucun fichier audio externe.

## Modes WebGL du héros

`HeroCanvas.tsx` embarque trois modes de shaders GLSL commutables avec télémétrie GPU en direct, mise en pause WebGL hors écran, nettoyage complet des ressources GPU au démontage et respect automatique de `prefers-reduced-motion` :

| Mode | Identifiant | Technique Shader |
| :--- | :--- | :--- |
| **01** | `X-RAY` | Tramage xérox ordonné 1-bit se propageant dynamiquement sous le curseur |
| **02** | `CHROME` | Rééclairage studio spéculaire calculé à partir de normales de surface reconstruites |
| **03** | `CLOTH` | Shader vertex & fragment de drapé cuir 3D temps réel (`ClothCanvas.tsx`) |

## Détails interactifs

- **Source de vérité unique :** Ajouter un projet dans `src/data/projects.ts` génère automatiquement sa carte d'accueil et sa page d'étude de cas statique `/projects/[slug]`.
- **Tiroir de commandes UNIX (`TerminalDrawer`) :** Appuie sur `/` n'importe où sur le site pour naviguer entre les projets, consulter les métadonnées ou accéder aux sections au clavier.
- **Imprimante de fiche technique (`SpecTicketPrinter`) :** Composant éditorial interactif de spécifications.
- **Web Audio zéro asset (`src/lib/sound.ts`) :** Synthèse procédurale d'ambiance et d'impulsions UI via la Web Audio API — aucun fichier `.mp3`/`.wav`.
- **Build double cible :** Tourne à la racine `/` en développement local et s'exporte dans `./out` avec `basePath: "/portfolio"` dès que `GITHUB_PAGES=true`.

## Projets présentés

| № | Projet | Stack principale | Liens |
| :---: | :--- | :--- | :--- |
| 01 | **ShinyForge** | TypeScript, Vite, ASM (SM83, Thumb, ARM11, AArch64), Web Workers | [Dépôt](https://github.com/Tangozozo/ShinyForge) · [Live](https://tangozozo.github.io/ShinyForge/) |
| 02 | **Ghoul Dex** | JS natif, Firebase Spark, PWA, Catalogue statique | — |
| 03 | **Herbarium** | WebGL 1.0 natif, Shaders GLSL sur mesure, Géométrie 3D procédurale (0 dép.) | [Dépôt](https://github.com/Tangozozo/Herbarium) · [Live](https://tangozozo.github.io/Herbarium/) |
| 04 | **Portfolio** | Next.js 15, React 19, TypeScript, Three.js / GLSL, GSAP, Lenis | [Dépôt](https://github.com/Tangozozo/portfolio) · [Live](https://tangozozo.github.io/portfolio/) |
| 05 | **OSSUARY** | PHP 8.1+, SQLite, PDO, Transactions atomiques, Protection CSRF/XSS | [Dépôt](https://github.com/Tangozozo/OSSUARY) · [Démo](https://tangozozo.github.io/OSSUARY/) |
| 06 | **Puissance 4 IA** | Java Swing, HTML/JS natif, Minimax & Élagage Alpha-Bêta | [Dépôt](https://github.com/Tangozozo/puissance-4-ia) · [Démo](https://tangozozo.github.io/puissance-4-ia/) |
| 07 | **Vinted Live Monitor** | Python, Playwright, SQLite, Veille passive & pacing anti-blocage | — |

## Architecture

```mermaid
flowchart TB
    Data["src/data/<br/>profile.ts · projects.ts"] --> Home["src/app/page.tsx<br/>HomeClient.tsx"]
    Data --> Case["src/app/projects/[slug]/page.tsx<br/>Études de cas statiques"]
    Home --> WebGL["HeroCanvas.tsx & ClothCanvas.tsx<br/>Three.js + 3 Modes GLSL"]
    Home --> Motion["SmoothScrollProvider.tsx<br/>Lenis + GSAP ScrollTrigger"]
    Home --> UI["TerminalDrawer ('/') · SpecTicketPrinter<br/>ReactiveImage · Web Audio (sound.ts)"]
    Home --> Export["next.config.ts<br/>GITHUB_PAGES=true → ./out"]
    Case --> Export
```

### Structure du projet

```text
portfolio/
├── .github/workflows/deploy.yml   # Build & déploiement statique GitHub Pages (branche master)
├── public/images/                 # Visuels éditoriaux des projets et textures WebGL
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Layout racine, métadonnées, SmoothScrollProvider
│   │   ├── page.tsx               # Page d'accueil
│   │   ├── globals.css            # Thème Tailwind CSS 4 & typographie éditoriale
│   │   ├── not-found.tsx          # Page 404 personnalisée
│   │   └── projects/[slug]/       # Études de cas générées statiquement
│   ├── components/                # HeroCanvas, ClothCanvas, ReactiveImage, HomeClient,
│   │                              # TerminalDrawer, SpecTicketPrinter, Navbar, Footer
│   ├── data/                      # profile.ts & projects.ts (source de vérité unique)
│   └── lib/                       # sound.ts (synthétiseur Web Audio & SFX UI)
└── next.config.ts                 # Export statique conditionnel + basePath /portfolio
```

## Stack technique

- **Framework :** Next.js 15.3 (App Router) · React 19.1 · TypeScript 5.8
- **Style :** Tailwind CSS 4 (`@tailwindcss/postcss`) · `lucide-react`
- **Graphismes & Motion :** Three.js 0.174 (GLSL) · GSAP 3.12 · Lenis 1.2
- **Audio & Hébergement :** Web Audio API native · Export statique GitHub Pages (branche `master`)

## Démarrage rapide

Nécessite **Node.js 18+**.

```bash
git clone https://github.com/Tangozozo/portfolio.git
cd portfolio
npm install
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000).

### Scripts

| Commande | Description |
| :--- | :--- |
| `npm run dev` | Lance le serveur de développement Next.js sur `http://localhost:3000` |
| `npm run build` | Build de production (`GITHUB_PAGES=true` génère `./out` avec `basePath: /portfolio`) |
| `npm run start` | Sert le build de production en local |
| `npx tsc --noEmit` | Vérification stricte des types TypeScript |

---

<div align="center">

Développé par **[Tanguy Delalandre](https://tangozozo.github.io/portfolio/)** · [GitHub](https://github.com/Tangozozo) · `tanguy.delalandre@icloud.com`

</div>
