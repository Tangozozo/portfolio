"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ArrowUpRight,
  FileDown,
  Github,
  Mail,
  MapPin,
  Phone,
  Scan,
  Terminal,
  X,
} from "lucide-react";
import { HeroCanvas } from "@/components/HeroCanvas";
import { CopyEmailButton } from "@/components/CopyEmailButton";
import { SpecTicketPrinter } from "@/components/SpecTicketPrinter";
import { CAPABILITIES, INTERESTS, JOURNEY, PROFILE } from "@/data/profile";
import { PROJECTS } from "@/data/projects";

gsap.registerPlugin(ScrollTrigger);

const RELIC_HOTSPOTS = [
  {
    id: "01",
    label: "GHOUL DEX",
    spec: "HTML 67.2% / JS 17.4% / PY 9% / CSS",
    detail: "Python data pipeline powering a fast vanilla-JS lore encyclopedia.",
    href: "/projects/ghoul-dex",
    cta: "Open Dossier",
    posClass: "left-[50%] top-[24%]",
  },
  {
    id: "02",
    label: "VINTED MONITOR",
    spec: "PYTHON / REAL-TIME FILTERING",
    detail: "Low-latency listing tracker with in-memory deduplication & instant alerts.",
    href: "/projects/vinted-live-monitor",
    cta: "Open Dossier",
    posClass: "left-[29%] top-[53%]",
  },
  {
    id: "03",
    label: "CORE STACK",
    spec: "NEXT.JS / THREE.JS / PYTHON",
    detail: "Full-stack foundations, WebGL shaders, GSAP choreography & clean tooling.",
    href: "/#capabilities",
    cta: "Inspect Matrix",
    posClass: "left-[50%] top-[76%]",
  },
] as const;

const LAB_SLOTS = [
  {
    code: "LAB—01",
    title: "X-Ray Relic Lens Shader",
    stack: "THREE.JS / GLSL / SOBEL",
    status: "LIVE IN HERO",
    note: "Pointer-reactive optical X-Ray lens with Sobel engraving detection, scan pulses, and clickable hotspots.",
  },
  {
    code: "LAB—02",
    title: "TD-OS Interactive Shell",
    stack: "TYPESCRIPT / KEYBOARD UX",
    status: "LIVE · PRESS /",
    note: "Lightweight UNIX-style command drawer for technical recruiters to query builds directly.",
  },
  {
    code: "LAB—03",
    title: "Next Full-Stack Build",
    stack: "NEXT.JS / PYTHON / API",
    status: "IN PROGRESS",
    note: "Actively expanding @Tangozozo with new production web apps and real-time automation tools.",
  },
] as const;

export function HomeClient() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: "0.50", y: "0.50" });
  const [xrayMode, setXrayMode] = useState(false);
  const [pulseTrigger, setPulseTrigger] = useState(0);
  const [activeSpot, setActiveSpot] = useState<string | null>(null);

  const handleTelemetry = useCallback((nx: number, ny: number) => {
    setCoords({ x: nx.toFixed(2), y: ny.toFixed(2) });
  }, []);

  const toggleXray = useCallback(() => {
    setXrayMode((prev) => !prev);
    setPulseTrigger((n) => n + 1);
  }, []);

  const selectedHotspot = RELIC_HOTSPOTS.find((s) => s.id === activeSpot);

  const openTerminal = () => {
    window.dispatchEvent(new CustomEvent("td:open-terminal"));
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-enter]", {
        y: 22,
        opacity: 0,
        duration: 0.85,
        ease: "power3.out",
        stagger: 0.08,
        clearProps: "transform,opacity",
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            once: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-stagger-group]").forEach((group) => {
        const items = group.querySelectorAll("[data-stagger-item]");
        if (!items.length) return;
        gsap.from(items, {
          y: 22,
          opacity: 0,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.07,
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: group,
            start: "top 84%",
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="pt-14">
      <div className="mx-auto max-w-[1440px] border-x border-[var(--line)]">
        {/* SEC.00 — HERO SPECIFICATION SHEET */}
        <section className="relative border-b border-[var(--line)]">
          {/* Top Dossier Metadata Strip */}
          <div
            data-hero-enter
            className="grid grid-cols-2 border-b border-[var(--line)] bg-[var(--surface)] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)] lg:grid-cols-4"
          >
            <div className="border-r border-[var(--line)] px-4 py-3 sm:px-6">
              DOC № <span className="text-[var(--ink)]">TD—2026</span>
            </div>
            <div className="px-4 py-3 sm:px-6 lg:border-r lg:border-[var(--line)]">
              CLASS <span className="text-[var(--ink)]">JUNIOR DEV</span>
            </div>
            <div className="border-t border-r border-[var(--line)] px-4 py-3 sm:px-6 lg:border-t-0">
              BASE <span className="text-[var(--ink)]">MONTPELLIER, FR</span>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--line)] px-4 py-3 sm:px-6 lg:border-t-0">
              <span className="inline-flex items-center gap-2 text-[var(--accent)]">
                <span className="h-1.5 w-1.5 bg-[var(--accent)]" aria-hidden="true" />
                OPEN TO HIRE
              </span>
              <span className="hidden text-[10px] sm:inline">REV.02</span>
            </div>
          </div>

          {/* Main Hero Split: Identity Sheet + Live WebGL Telemetry Instrument */}
          <div className="grid min-h-[calc(100svh-6.75rem)] lg:grid-cols-12">
            {/* Left Identity Column */}
            <div className="flex flex-col justify-between border-b border-[var(--line)] p-6 sm:p-10 lg:col-span-7 lg:border-r lg:border-b-0 lg:p-12">
              <div>
                <div data-hero-enter className="inline-flex items-center gap-3">
                  <span className="stamp-silver px-3 py-1 font-mono text-[10px] font-medium uppercase">
                    ARCHIVE // OPEN TO ROLES · APPRENTICESHIP · TRAINING
                  </span>
                </div>

                <h1
                  data-hero-enter
                  className="mt-8 font-display text-[clamp(3.6rem,8.4vw,7.4rem)] font-medium uppercase leading-[0.86] tracking-[-0.02em] text-[var(--ink)]"
                >
                  TANGUY
                  <br />
                  <span className="italic font-normal text-[var(--accent)]">
                    DELALANDRE
                  </span>
                  <span className="text-[var(--ink-muted)]">.</span>
                </h1>

                <p
                  data-hero-enter
                  className="mt-8 max-w-xl text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg"
                >
                  Self-driven{" "}
                  <span className="text-[var(--ink)]">junior developer</span>{" "}
                  combining two years of computer science foundations with
                  relentless solo shipping — fast web apps, real-time Python
                  monitors, and high-craft interactive interfaces.
                </p>

                <div
                  data-hero-enter
                  className="mt-9 flex flex-wrap items-center gap-3"
                >
                  <Link
                    href="/#work"
                    className="btn-tactile inline-flex items-center gap-2.5 bg-[var(--ink)] px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#030304] hover:bg-[var(--accent)]"
                  >
                    <span>Inspect Work</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    onClick={openTerminal}
                    className="btn-tactile inline-flex items-center gap-2.5 border border-[var(--line-strong)] bg-[var(--surface)] px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    <span>Launch Shell</span>
                    <kbd className="border border-[var(--line)] px-1 text-[10px] text-[var(--ink-muted)]">
                      /
                    </kbd>
                  </button>
                </div>
              </div>

              {/* Bottom Hero Spec Strip */}
              <div
                data-hero-enter
                className="mt-12 grid grid-cols-3 border-t border-[var(--line)] pt-6 font-mono text-[11px]"
              >
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    Core Stack
                  </p>
                  <p className="mt-1 text-[var(--ink)]">
                    HTML / JS / PY / NEXT
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    Education
                  </p>
                  <p className="mt-1 text-[var(--ink)]">BUT INFO · 2 YRS</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    Languages
                  </p>
                  <p className="mt-1 text-[var(--ink)]">FR NATIVE · EN PRO</p>
                </div>
              </div>
            </div>

            {/* Right Interactive Oxidized-Silver Mask Relic (X-Ray Lens + Hotspots) */}
            <div className="relative min-h-[460px] overflow-hidden bg-[var(--bg)] lg:col-span-5 lg:min-h-full">
              <HeroCanvas
                xrayMode={xrayMode}
                pulseTrigger={pulseTrigger}
                onTelemetry={handleTelemetry}
                onCanvasClick={() => setXrayMode((prev) => !prev)}
              />

              {/* Interactive Hotspots (Reality. By Design. callout pins) */}
              {RELIC_HOTSPOTS.map((spot) => {
                const isSelected = activeSpot === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSpot(isSelected ? null : spot.id);
                    }}
                    aria-expanded={isSelected}
                    aria-label={`Inspect ${spot.label}`}
                    className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 ${spot.posClass}`}
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center border font-mono text-[10px] transition-all duration-200 ${
                        isSelected
                          ? "scale-110 border-[var(--ink)] bg-[var(--ink)] text-[#020203]"
                          : "border-[var(--line-strong)] bg-[#020203]/80 text-[var(--accent)] backdrop-blur-sm hover:scale-110 hover:border-[var(--ink)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {spot.id}
                    </span>
                  </button>
                );
              })}

              {/* Floating Hotspot Inspection Card */}
              {selectedHotspot && (
                <div className="absolute inset-x-5 bottom-16 z-30 border border-[var(--line-strong)] bg-[#020203]/92 p-4 font-mono backdrop-blur-md">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                        NODE.{selectedHotspot.id} // {selectedHotspot.label}
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                        {selectedHotspot.spec}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSpot(null)}
                      aria-label="Close hotspot details"
                      className="border border-[var(--line)] p-1 text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="mt-2.5 font-sans text-xs leading-relaxed text-[var(--ink)]/90">
                    {selectedHotspot.detail}
                  </p>
                  <Link
                    href={selectedHotspot.href}
                    className="mt-3 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    <span>{selectedHotspot.cta}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {/* Top & Bottom HUD Controls */}
              <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-5 font-mono text-[10px] uppercase tracking-[0.18em]">
                <div className="flex items-start justify-between text-[var(--ink-muted)]">
                  <span className="border border-[var(--line)] bg-[var(--bg)]/80 px-2.5 py-1 backdrop-blur-sm">
                    + RELIC.01 // {xrayMode ? "X-RAY" : "OXIDIZED SILVER"}
                  </span>
                  <span className="border border-[var(--line)] bg-[var(--bg)]/80 px-2.5 py-1 text-[var(--ink)] backdrop-blur-sm">
                    X:{coords.x} · Y:{coords.y}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 text-[var(--ink-muted)]">
                  <span className="border border-[var(--line)] bg-[var(--bg)]/80 px-2.5 py-1 backdrop-blur-sm">
                    HOVER LENS · CLICK TO SCAN
                  </span>
                  <button
                    type="button"
                    onClick={toggleXray}
                    className={`pointer-events-auto btn-tactile inline-flex items-center gap-1.5 border px-2.5 py-1 backdrop-blur-sm ${
                      xrayMode
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[#020203]"
                        : "border-[var(--line-strong)] bg-[var(--bg)]/85 text-[var(--accent)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Scan className="h-3 w-3" aria-hidden="true" />
                    <span>{xrayMode ? "SURFACE" : "X-RAY"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEC.01 — SELECTED WORK (MARKING SHEET INDEX) */}
        <section id="work" className="border-b border-[var(--line)]">
          <div
            data-reveal
            className="grid gap-6 border-b border-[var(--line)] bg-[var(--surface)]/60 px-6 py-10 sm:px-10 md:grid-cols-12 md:items-end lg:px-12 lg:py-14"
          >
            <div className="md:col-span-7">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
                SEC.01 // SELECTED BUILDS
              </p>
              <h2 className="mt-3 font-display text-5xl font-medium uppercase tracking-tight text-[var(--ink)] sm:text-6xl lg:text-7xl">
                Work <span className="italic font-normal text-[var(--accent)]">Archive</span>
              </h2>
            </div>
            <p className="font-mono text-xs leading-relaxed text-[var(--ink-muted)] md:col-span-5 md:text-right">
              DOCUMENTED PROJECTS — DATA PIPELINES, REAL-TIME TOOLING &amp;
              CREATIVE ENGINEERING. CLICK ANY ROW TO OPEN ITS FULL DOSSIER.
            </p>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {PROJECTS.map((project, idx) => (
              <article
                key={project.slug}
                data-reveal
                className="group grid transition-colors duration-200 hover:bg-[var(--surface)]/70 lg:grid-cols-12"
              >
                {/* Left Index & Metadata */}
                <div className="flex flex-col justify-between border-b border-[var(--line)] p-6 sm:p-8 lg:col-span-7 lg:border-r lg:border-b-0 lg:p-10">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em]">
                      <div className="flex items-center gap-3">
                        <span className="text-[var(--accent)]">
                          № {project.index}
                        </span>
                        <span className="text-[var(--ink-muted)]">
                          {project.year}
                        </span>
                        <span className="text-[var(--ink-muted)]">
                          // {project.category}
                        </span>
                      </div>
                      <span className="border border-[var(--line-strong)] px-2 py-0.5 text-[10px] text-[var(--ink)]">
                        {project.status}
                      </span>
                    </div>

                    <h3 className="mt-5 font-display text-4xl font-medium uppercase tracking-tight text-[var(--ink)] sm:text-5xl lg:text-6xl">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="transition-colors duration-200 group-hover:text-[var(--accent)]"
                      >
                        {project.title}
                      </Link>
                    </h3>

                    <p className="mt-2 font-mono text-xs uppercase tracking-[0.12em] text-[var(--ink)]/80">
                      {project.stack.join(" / ")}
                    </p>

                    <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--ink-muted)]">
                      {project.summary}
                    </p>

                    {project.languages && (
                      <div className="mt-6 max-w-md border border-[var(--line)] bg-[var(--bg)] p-3.5">
                        <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                          <span>Codebase Telemetry</span>
                          <span>100%</span>
                        </div>
                        <div className="flex h-1.5 w-full overflow-hidden bg-[var(--surface-2)]">
                          {project.languages.map((lang) => (
                            <div
                              key={lang.name}
                              style={{
                                width: `${lang.percent}%`,
                                backgroundColor: lang.color,
                              }}
                              title={`${lang.name} ${lang.percent}%`}
                            />
                          ))}
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[var(--ink-muted)]">
                          {project.languages.map((lang) => (
                            <span
                              key={lang.name}
                              className="inline-flex items-center gap-1.5"
                            >
                              <span
                                className="h-2 w-2"
                                style={{ backgroundColor: lang.color }}
                                aria-hidden="true"
                              />
                              <span className="text-[var(--ink)]">
                                {lang.name}
                              </span>
                              <span>{lang.percent}%</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-8 flex items-center gap-5 pt-4">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] bg-[var(--bg)] px-4 py-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[var(--ink)] group-hover:border-[var(--accent)] group-hover:bg-[var(--accent)] group-hover:text-[#030304]"
                    >
                      <span>Open Dossier</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-underline font-mono text-xs uppercase tracking-[0.12em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                      >
                        Source
                      </a>
                    )}
                  </div>
                </div>

                {/* Right Bespoke Cover Artwork */}
                <Link
                  href={`/projects/${project.slug}`}
                  className="relative block aspect-[16/10] overflow-hidden bg-[var(--bg)] lg:col-span-5 lg:aspect-auto"
                >
                  <Image
                    src={project.image}
                    alt={project.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover opacity-90 transition-all duration-500 ease-out group-hover:scale-[1.03] group-hover:opacity-100"
                    priority={idx === 0}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030304]/70 via-transparent to-[#030304]/25" />
                  <span className="absolute right-4 bottom-4 border border-[var(--line-strong)] bg-[#030304]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink)]">
                    FIG.{project.index}
                  </span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* SEC.02 — LAB & EXPERIMENTS (MATHIS BIABIANY SPIRIT) */}
        <section id="lab" className="border-b border-[var(--line)]">
          <div
            data-reveal
            className="flex flex-col justify-between gap-4 border-b border-[var(--line)] bg-[var(--surface)]/60 px-6 py-8 sm:flex-row sm:items-end sm:px-10 lg:px-12"
          >
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
                SEC.02 // R&amp;D SANDBOX
              </p>
              <h2 className="mt-2 font-display text-4xl font-medium uppercase tracking-tight text-[var(--ink)] sm:text-5xl">
                The <span className="italic font-normal text-[var(--accent)]">Lab</span>
              </h2>
            </div>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tactile inline-flex w-fit items-center gap-2 border border-[var(--line-strong)] bg-[var(--bg)] px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              <span>@{PROFILE.githubHandle}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div
            data-stagger-group
            className="grid divide-y divide-[var(--line)] md:grid-cols-3 md:divide-x md:divide-y-0"
          >
            {LAB_SLOTS.map((slot) => (
              <div
                key={slot.code}
                data-stagger-item
                className="flex flex-col justify-between p-6 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
                    <span className="text-[var(--accent)]">{slot.code}</span>
                    <span className="text-[var(--ink-muted)]">{slot.status}</span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold uppercase text-[var(--ink)]">
                    {slot.title}
                  </h3>
                  <p className="mt-1.5 font-mono text-[11px] text-[var(--ink-muted)]">
                    {slot.stack}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {slot.note}
                  </p>
                </div>
                {slot.code === "LAB—02" && (
                  <button
                    type="button"
                    onClick={openTerminal}
                    className="mt-6 inline-flex w-fit items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--accent)] hover:underline"
                  >
                    <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Run Shell Now</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* SEC.03 — SPECIFICATION MATRIX (CAPABILITIES + JOURNEY) */}
        <section
          id="capabilities"
          className="sheet-grid border-b border-[var(--line)]"
        >
          <div
            data-reveal
            className="border-b border-[var(--line)] bg-[var(--surface)]/80 px-6 py-10 sm:px-10 lg:px-12 lg:py-14"
          >
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
              SEC.03 // SPECIFICATION MATRIX
            </p>
            <h2 className="mt-3 font-display text-5xl font-medium uppercase tracking-tight text-[var(--ink)] sm:text-6xl">
              Capabilities &amp;{" "}
              <span className="italic font-normal text-[var(--accent)]">Record</span>
            </h2>
          </div>

          {/* 3-Column Capability Matrix */}
          <div
            data-stagger-group
            className="grid divide-y divide-[var(--line)] border-b border-[var(--line)] bg-[var(--bg)]/90 md:grid-cols-3 md:divide-x md:divide-y-0"
          >
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.index}
                data-stagger-item
                className="flex flex-col justify-between p-6 sm:p-8 lg:p-10"
              >
                <div>
                  <span className="font-mono text-xs text-[var(--accent)]">
                    SPEC.{cap.index}
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-bold uppercase text-[var(--ink)]">
                    {cap.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {cap.description}
                  </p>
                </div>
                <p className="mt-8 border-t border-[var(--line)] pt-4 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink)]">
                  {cap.items.join(" / ")}
                </p>
              </div>
            ))}
          </div>

          {/* Candidate Timeline Log */}
          <div data-reveal className="bg-[var(--bg)]/95">
            <div className="border-b border-[var(--line)] bg-[var(--surface)] px-6 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-muted)] sm:px-10 lg:px-12">
              CHRONOLOGICAL LOG // EDUCATION &amp; EXPERIENCE
            </div>
            <div className="divide-y divide-[var(--line)]">
              {JOURNEY.map((entry) => (
                <div
                  key={`${entry.organization}-${entry.period}`}
                  className="grid gap-4 px-6 py-7 sm:px-10 md:grid-cols-12 md:gap-8 lg:px-12"
                >
                  <div className="font-mono md:col-span-3">
                    <p className="text-xs text-[var(--accent)]">
                      {entry.period}
                    </p>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                      {entry.kind} · {entry.location}
                    </p>
                  </div>
                  <div className="md:col-span-9">
                    <h3 className="font-display text-xl font-bold uppercase text-[var(--ink)]">
                      {entry.title}{" "}
                      <span className="font-mono text-xs font-normal text-[var(--ink-muted)]">
                        // {entry.organization}
                      </span>
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {entry.summary}
                    </p>
                    <ul className="mt-3.5 space-y-1.5 text-sm text-[var(--ink)]/90">
                      {entry.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2.5">
                          <span
                            className="mt-2 h-1 w-2 shrink-0 bg-[var(--accent)]"
                            aria-hidden="true"
                          />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SEC.04 — OPERATOR PROFILE (ABOUT) */}
        <section id="about" className="border-b border-[var(--line)]">
          <div className="grid lg:grid-cols-12">
            <div
              data-reveal
              className="flex flex-col justify-between border-b border-[var(--line)] bg-[var(--surface)]/50 p-6 sm:p-10 lg:col-span-5 lg:border-r lg:border-b-0 lg:p-12"
            >
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
                  SEC.04 // OPERATOR PROFILE
                </p>
                <h2 className="mt-3 font-display text-4xl font-medium uppercase leading-[0.94] tracking-tight text-[var(--ink)] sm:text-6xl">
                  Precision outside code,{" "}
                  <span className="italic font-normal text-[var(--accent)]">
                    precision inside code.
                  </span>
                </h2>
              </div>

              <div className="mt-10 grid grid-cols-2 border border-[var(--line)] bg-[var(--bg)] font-mono">
                {PROFILE.languages.map((lang, i) => (
                  <div
                    key={lang.name}
                    className={`p-4 ${
                      i === 0 ? "border-r border-[var(--line)]" : ""
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                      LANG.0{i + 1}
                    </p>
                    <p className="mt-1 text-xs font-semibold uppercase text-[var(--ink)]">
                      {lang.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--accent)]">
                      {lang.level}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div data-reveal className="flex flex-col justify-between lg:col-span-7">
              <div className="space-y-5 border-b border-[var(--line)] p-6 sm:p-10 lg:p-12">
                <p className="text-base leading-relaxed text-[var(--ink)] sm:text-lg">
                  Trained in computer science fundamentals, driven by building
                  real software from scratch. I learn fastest at the edge of a
                  hard problem — shipping tools that run clean, fast, and hold
                  up under scrutiny.
                </p>
                <p className="text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                  My background mixes CS fundamentals with high-volume
                  operational discipline (150–200 daily customers and onboarding
                  new hires at Carrefour) and early 3D/VR kitchen modeling.
                  I&apos;m actively looking for a{" "}
                  <span className="text-[var(--ink)]">
                    junior developer role, apprenticeship, or dev training
                  </span>{" "}
                  where I can contribute immediately and level up fast.
                </p>
              </div>

              <div
                data-stagger-group
                className="grid divide-y divide-[var(--line)] sm:grid-cols-2 sm:divide-y-0"
              >
                {INTERESTS.map((item, idx) => (
                  <div
                    key={item.label}
                    data-stagger-item
                    className={`p-6 sm:p-7 ${
                      idx % 2 === 0 ? "sm:border-r sm:border-[var(--line)]" : ""
                    } ${idx < 2 ? "sm:border-b sm:border-[var(--line)]" : ""}`}
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
                      DISCIPLINE // 0{idx + 1}
                    </p>
                    <p className="mt-2 font-display text-base font-bold uppercase text-[var(--ink)]">
                      {item.label}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SEC.05 — DISPATCH & TD-PRESS (RINAT SEIF INSPIRED IN ULTRA-DARK) */}
        <section id="contact" className="bg-[var(--surface)]/40">
          <div className="grid lg:grid-cols-12">
            {/* Left Direct Contact */}
            <div
              data-reveal
              className="flex flex-col justify-between border-b border-[var(--line)] p-6 sm:p-10 lg:col-span-6 lg:border-r lg:border-b-0 lg:p-12"
            >
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
                  SEC.05 // DIRECT DISPATCH
                </p>
                <h2 className="mt-4 font-display text-[clamp(3rem,6.4vw,5.6rem)] font-medium uppercase leading-[0.88] tracking-[-0.02em] text-[var(--ink)]">
                  Ready to{" "}
                  <span className="italic font-normal text-[var(--accent)]">
                    ship
                  </span>
                  .
                </h2>
                <p className="mt-5 max-w-md text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                  Hiring a driven junior developer, apprentice, or trainee in
                  Montpellier or remote? Copy my email in one click or print a
                  specification slip on the right.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <CopyEmailButton variant="primary" />
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] bg-[var(--bg)] px-5 py-3.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--ink)] hover:border-[var(--ink)]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    <span>Mail App</span>
                  </a>
                  {PROFILE.cvUrl && (
                    <a
                      href={PROFILE.cvUrl}
                      download
                      className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] bg-[var(--bg)] px-5 py-3.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--ink)] hover:border-[var(--ink)]"
                    >
                      <FileDown className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                      <span>CV PDF</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="mt-12 space-y-2.5 border-t border-[var(--line)] pt-6 font-mono text-xs text-[var(--ink-muted)]">
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between py-1 transition-colors hover:text-[var(--ink)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Github className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    GITHUB
                  </span>
                  <span>github.com/{PROFILE.githubHandle}</span>
                </a>
                <a
                  href={PROFILE.phoneHref}
                  className="flex items-center justify-between py-1 transition-colors hover:text-[var(--ink)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    PHONE
                  </span>
                  <span>{PROFILE.phone}</span>
                </a>
                <div className="flex items-center justify-between py-1">
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    LOCATION
                  </span>
                  <span>{PROFILE.location}</span>
                </div>
              </div>
            </div>

            {/* Right Interactive TD-Press Printer */}
            <div data-reveal className="p-6 sm:p-10 lg:col-span-6 lg:p-12">
              <SpecTicketPrinter />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
