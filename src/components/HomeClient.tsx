"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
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

const HERO_PINS = [
  {
    id: "01",
    label: "GHOUL DEX",
    spec: "HTML 67.2% / JS 17.4% / PY 9% / CSS",
    detail: "Python data pipeline powering a fast vanilla-JS lore encyclopedia.",
    href: "/projects/ghoul-dex",
    cta: "Open Dossier",
    posClass: "left-[62%] top-[34%]",
  },
  {
    id: "02",
    label: "VINTED MONITOR",
    spec: "PYTHON / REAL-TIME FILTERING",
    detail:
      "Low-latency listing tracker with in-memory deduplication & instant alerts.",
    href: "/projects/vinted-live-monitor",
    cta: "Open Dossier",
    posClass: "left-[76%] top-[56%]",
  },
  {
    id: "03",
    label: "CORE STACK",
    spec: "NEXT.JS / THREE.JS / PYTHON",
    detail:
      "Full-stack fundamentals, custom WebGL shaders, GSAP choreography & clean tooling.",
    href: "/#capabilities",
    cta: "Inspect Index",
    posClass: "left-[46%] top-[44%]",
  },
] as const;

const LAB_SLOTS = [
  {
    code: "01",
    title: "X-Ray Optical Lens Shader",
    stack: "THREE.JS / GLSL / SOBEL",
    status: "LIVE IN HERO",
    note: "Full-bleed pointer-reactive optical lens revealing engraved silver radiography and scan pulses on click.",
  },
  {
    code: "02",
    title: "TD-OS Interactive Shell",
    stack: "TYPESCRIPT / KEYBOARD UX",
    status: "LIVE · PRESS /",
    note: "Minimal UNIX-style command drawer for technical recruiters to query builds and contact directly.",
  },
  {
    code: "03",
    title: "Next Production Build",
    stack: "NEXT.JS / PYTHON / API",
    status: "IN PROGRESS",
    note: "Actively expanding @Tangozozo with new full-stack applications and real-time automation utilities.",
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

  const openTerminal = () => {
    window.dispatchEvent(new CustomEvent("td:open-terminal"));
  };

  const selectedPin = HERO_PINS.find((s) => s.id === activeSpot);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-enter]", {
        y: 26,
        opacity: 0,
        duration: 0.95,
        ease: "power3.out",
        stagger: 0.09,
        clearProps: "transform,opacity",
      });

      gsap.to("[data-hero-parallax]", {
        scale: 1.07,
        opacity: 0.22,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-hero-section]",
          start: "top top",
          end: "bottom top",
          scrub: 0.9,
        },
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 36,
          opacity: 0,
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 84%",
            once: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-stagger-group]").forEach((group) => {
        const items = group.querySelectorAll("[data-stagger-item]");
        if (!items.length) return;
        gsap.from(items, {
          y: 26,
          opacity: 0,
          duration: 0.75,
          ease: "power3.out",
          stagger: 0.08,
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
    <div ref={rootRef}>
      {/* FULL-BLEED MONUMENTAL HERO (100vw x 100svh, ZERO BOXES) */}
      <section
        data-hero-section
        className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[var(--bg)] pt-14"
      >
        {/* Full-bleed interactive WebGL hardware canvas */}
        <div
          data-hero-parallax
          className="absolute inset-0 will-change-transform"
        >
          <HeroCanvas
            xrayMode={xrayMode}
            pulseTrigger={pulseTrigger}
            onTelemetry={handleTelemetry}
            onCanvasClick={() => setXrayMode((prev) => !prev)}
          />
        </div>

        {/* Soft editorial legibility gradients (never boxing the image) */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020203] via-[#020203]/35 to-[#020203]/55"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#020203]/85 via-[#020203]/25 to-transparent"
          aria-hidden="true"
        />

        {/* Floating Interactive Callout Pins across the full-bleed canvas */}
        {HERO_PINS.map((pin) => {
          const isSelected = activeSpot === pin.id;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSpot(isSelected ? null : pin.id);
              }}
              aria-expanded={isSelected}
              aria-label={`Inspect ${pin.label}`}
              className={`group absolute z-20 hidden -translate-x-1/2 -translate-y-1/2 md:flex md:items-center md:gap-2.5 ${pin.posClass}`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center border font-mono text-[10px] transition-all duration-200 ${
                  isSelected
                    ? "scale-110 border-[var(--ink)] bg-[var(--ink)] text-[#020203]"
                    : "border-[var(--line-strong)] bg-[#020203]/70 text-[var(--accent)] backdrop-blur-sm group-hover:scale-110 group-hover:border-[var(--ink)] group-hover:text-[var(--ink)]"
                }`}
              >
                {pin.id}
              </span>
              <span className="h-px w-6 bg-[var(--line-strong)] transition-all duration-200 group-hover:w-10 group-hover:bg-[var(--ink)]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink)]/85 drop-shadow">
                {pin.label}
              </span>
            </button>
          );
        })}

        {/* Floating Hotspot Sheet */}
        {selectedPin && (
          <div className="absolute right-6 bottom-28 z-30 w-[min(340px,calc(100vw-3rem))] border border-[var(--line-strong)] bg-[#020203]/92 p-5 font-mono backdrop-blur-md lg:right-12">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
                  NODE.{selectedPin.id} // {selectedPin.label}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  {selectedPin.spec}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSpot(null)}
                aria-label="Close inspection panel"
                className="border border-[var(--line)] p-1 text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="mt-3 font-sans text-xs leading-relaxed text-[var(--ink)]/90">
              {selectedPin.detail}
            </p>
            <Link
              href={selectedPin.href}
              className="mt-4 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[var(--accent)] hover:text-[var(--ink)]"
            >
              <span>{selectedPin.cta}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* Top Editorial HUD Strip */}
        <div
          data-hero-enter
          className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 pt-8 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--ink-muted)] sm:px-10 lg:px-14"
        >
          <span className="inline-flex items-center gap-2.5 text-[var(--accent)]">
            <span className="h-1.5 w-1.5 bg-[var(--blood)]" aria-hidden="true" />
            OPEN TO ROLES · APPRENTICESHIP · TRAINING
          </span>

          <div className="pointer-events-auto flex items-center gap-3">
            <span className="hidden sm:inline text-[var(--ink)]/80">
              X:{coords.x} · Y:{coords.y}
            </span>
            <button
              type="button"
              onClick={toggleXray}
              className={`btn-tactile inline-flex items-center gap-1.5 border px-3 py-1.5 backdrop-blur-sm ${
                xrayMode
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[#020203]"
                  : "border-[var(--line-strong)] bg-[#020203]/70 text-[var(--accent)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
              }`}
            >
              <Scan className="h-3 w-3" aria-hidden="true" />
              <span>{xrayMode ? "SURFACE" : "X-RAY"}</span>
            </button>
          </div>
        </div>

        {/* Bottom Monumental Typography Overlay */}
        <div className="pointer-events-none relative z-10 mx-auto w-full max-w-[1440px] px-6 pb-10 sm:px-10 lg:px-14 lg:pb-14">
          <p
            data-hero-enter
            className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--ink-muted)]"
          >
            ARCHIVE № TD—26 · MONTPELLIER, FRANCE
          </p>

          <h1
            data-hero-enter
            className="mt-4 font-display text-[clamp(3.8rem,10.5vw,9.6rem)] font-medium uppercase leading-[0.82] tracking-[-0.025em] text-[var(--ink)]"
          >
            TANGUY
            <br />
            <span className="italic font-normal text-[var(--accent)]">
              DELALANDRE
            </span>
            <span className="text-[var(--blood)]">.</span>
          </h1>

          <div
            data-hero-enter
            className="mt-8 flex flex-col justify-between gap-8 border-t border-[var(--line)] pt-6 md:flex-row md:items-end"
          >
            <p className="max-w-lg text-sm leading-relaxed text-[var(--ink)]/85 sm:text-base">
              Self-driven{" "}
              <span className="text-[var(--accent)]">junior developer</span>{" "}
              crafting fast web applications, real-time Python tooling, and
              high-contrast interactive interfaces. Move cursor for X-Ray lens ·
              click anywhere to scan.
            </p>

            <div className="pointer-events-auto flex flex-wrap items-center gap-4">
              <Link
                href="/#work"
                className="btn-tactile inline-flex items-center gap-2.5 bg-[var(--ink)] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#020203] hover:bg-[var(--accent)]"
              >
                <span>Selected Work</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={openTerminal}
                className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] bg-[#020203]/75 px-5 py-3 font-mono text-xs uppercase tracking-[0.16em] text-[var(--ink)] backdrop-blur-sm hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>Shell</span>
                <kbd className="border border-[var(--line)] px-1 text-[10px] text-[var(--ink-muted)]">
                  /
                </kbd>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SEC.01 — SELECTED WORK (OPEN AVANT-GARDE COUTURE PLATES) */}
      <section id="work" className="relative py-28 sm:py-36 lg:py-44">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
          <div
            data-reveal
            className="mb-24 flex flex-col justify-between gap-6 border-b border-[var(--line)] pb-10 md:flex-row md:items-end"
          >
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--accent)]">
                01 // SELECTED ARCHIVE
              </p>
              <h2 className="mt-4 font-display text-5xl font-medium uppercase leading-[0.9] tracking-tight text-[var(--ink)] sm:text-7xl lg:text-8xl">
                Built to{" "}
                <span className="italic font-normal text-[var(--accent)]">
                  endure
                </span>
                <span className="text-[var(--blood)]">.</span>
              </h2>
            </div>
            <p className="max-w-sm font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-[var(--ink-muted)] md:text-right">
              DATA PIPELINES, REAL-TIME TOOLING &amp; CREATIVE ENGINEERING.
              SELECT ANY PLATE TO INSPECT ITS FULL DOSSIER.
            </p>
          </div>

          <div className="space-y-32 lg:space-y-44">
            {PROJECTS.map((project, idx) => {
              const reversed = idx % 2 === 1;
              return (
                <article
                  key={project.slug}
                  data-reveal
                  className="group relative grid items-center gap-10 lg:grid-cols-12 lg:gap-14"
                >
                  {/* Giant ghost index behind the plate (Yohji Yamamoto 1981 spirit) */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-16 font-display text-[11rem] font-normal leading-none text-[var(--ink)]/[0.045] select-none sm:text-[15rem] lg:-top-24 lg:text-[19rem] ${
                      reversed ? "left-0" : "right-0"
                    }`}
                  >
                    {project.index}
                  </span>

                  {/* Full-bleed dark visual plate (zero heavy box frame) */}
                  <Link
                    href={`/projects/${project.slug}`}
                    className={`relative block aspect-[16/10] overflow-hidden bg-[var(--surface)] lg:col-span-7 ${
                      reversed ? "lg:order-2" : ""
                    }`}
                  >
                    <Image
                      src={project.image}
                      alt={project.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover opacity-90 transition-all duration-700 ease-out group-hover:scale-[1.035] group-hover:opacity-100"
                      priority={idx === 0}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020203]/65 via-transparent to-[#020203]/15" />
                    <span className="absolute left-5 bottom-5 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--ink)]/80">
                      PLATE.{project.index} · {project.year}
                    </span>
                  </Link>

                  {/* Editorial copy column */}
                  <div
                    className={`relative z-10 lg:col-span-5 ${
                      reversed ? "lg:order-1" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                      <span className="text-[var(--accent)]">
                        № {project.index}
                      </span>
                      <span>//</span>
                      <span>{project.category}</span>
                    </div>

                    <h3 className="mt-5 font-display text-4xl font-medium uppercase leading-[0.92] tracking-tight text-[var(--ink)] sm:text-6xl">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="transition-colors duration-200 group-hover:text-[var(--accent)]"
                      >
                        {project.title}
                      </Link>
                    </h3>

                    <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)]/75">
                      {project.stack.join(" / ")}
                    </p>

                    <p className="mt-6 text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                      {project.summary}
                    </p>

                    {project.languages && (
                      <div className="mt-7 border-t border-[var(--line)] pt-5">
                        <div className="flex h-1 w-full overflow-hidden bg-[var(--surface-2)]">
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
                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-[var(--ink-muted)]">
                          {project.languages.map((lang) => (
                            <span
                              key={lang.name}
                              className="inline-flex items-center gap-1.5"
                            >
                              <span
                                className="h-1.5 w-1.5"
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

                    <div className="mt-9 flex items-center gap-6">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="link-underline inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
                      >
                        <span>Inspect Dossier</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-underline font-mono text-xs uppercase tracking-[0.16em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        >
                          Source
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SEC.02 — THE LAB (OPEN MINIMALIST STRIP) */}
      <section
        id="lab"
        className="border-y border-[var(--line)] bg-[var(--surface)]/40 py-24 sm:py-28"
      >
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
          <div
            data-reveal
            className="mb-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
          >
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--accent)]">
                02 // R&amp;D SANDBOX
              </p>
              <h2 className="mt-3 font-display text-4xl font-medium uppercase tracking-tight text-[var(--ink)] sm:text-6xl">
                The{" "}
                <span className="italic font-normal text-[var(--accent)]">
                  Lab
                </span>
              </h2>
            </div>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline inline-flex w-fit items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              <span>@{PROFILE.githubHandle}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div
            data-stagger-group
            className="grid gap-12 md:grid-cols-3 lg:gap-16"
          >
            {LAB_SLOTS.map((slot) => (
              <div
                key={slot.code}
                data-stagger-item
                className="flex flex-col justify-between border-t border-[var(--line)] pt-6"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em]">
                    <span className="text-[var(--accent)]">
                      LAB.{slot.code}
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      {slot.status}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-medium uppercase text-[var(--ink)]">
                    {slot.title}
                  </h3>
                  <p className="mt-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--ink-muted)]">
                    {slot.stack}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {slot.note}
                  </p>
                </div>
                {slot.code === "02" && (
                  <button
                    type="button"
                    onClick={openTerminal}
                    className="link-underline mt-6 inline-flex w-fit items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)]"
                  >
                    <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Launch Shell</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SEC.03 — CAPABILITIES & RECORD (EXHIBITION CATALOGUE INDEX) */}
      <section id="capabilities" className="py-28 sm:py-36">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
          <div data-reveal className="mb-16 max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--accent)]">
              03 // SPECIFICATION INDEX
            </p>
            <h2 className="mt-4 font-display text-5xl font-medium uppercase leading-[0.9] tracking-tight text-[var(--ink)] sm:text-7xl">
              Capabilities &amp;{" "}
              <span className="italic font-normal text-[var(--accent)]">
                Record
              </span>
            </h2>
          </div>

          <div
            data-stagger-group
            className="grid gap-12 border-t border-[var(--line)] pt-12 md:grid-cols-3 lg:gap-16"
          >
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.index}
                data-stagger-item
                className="flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent)]">
                    {cap.index}
                  </span>
                  <h3 className="mt-4 font-display text-3xl font-medium uppercase text-[var(--ink)]">
                    {cap.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {cap.description}
                  </p>
                </div>
                <p className="mt-8 border-t border-[var(--line)] pt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)]/85">
                  {cap.items.join(" / ")}
                </p>
              </div>
            ))}
          </div>

          {/* Chronological Record */}
          <div data-reveal className="mt-24">
            <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--ink-muted)]">
              CHRONOLOGICAL LOG // EDUCATION &amp; EXPERIENCE
            </p>
            <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {JOURNEY.map((entry) => (
                <div
                  key={`${entry.organization}-${entry.period}`}
                  className="grid gap-4 py-8 md:grid-cols-12 md:gap-10"
                >
                  <div className="font-mono md:col-span-3">
                    <p className="text-xs tracking-[0.14em] text-[var(--accent)]">
                      {entry.period}
                    </p>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                      {entry.kind} · {entry.location}
                    </p>
                  </div>
                  <div className="md:col-span-9">
                    <h3 className="font-display text-2xl font-medium uppercase text-[var(--ink)] sm:text-3xl">
                      {entry.title}{" "}
                      <span className="font-mono text-xs font-normal text-[var(--ink-muted)]">
                        // {entry.organization}
                      </span>
                    </h3>
                    <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)]">
                      {entry.summary}
                    </p>
                    <ul className="mt-4 space-y-1.5 text-sm text-[var(--ink)]/85">
                      {entry.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-3">
                          <span
                            className="mt-2.5 h-px w-3 shrink-0 bg-[var(--accent)]"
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
        </div>
      </section>

      {/* SEC.04 — ABOUT (EDITORIAL MANIFESTO) */}
      <section
        id="about"
        className="border-t border-[var(--line)] bg-[var(--surface)]/30 py-28 sm:py-36"
      >
        <div className="mx-auto grid max-w-[1440px] gap-16 px-6 sm:px-10 lg:grid-cols-12 lg:px-14">
          <div data-reveal className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--accent)]">
              04 // PROFILE
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium uppercase leading-[0.94] tracking-tight text-[var(--ink)] sm:text-6xl">
              Precision outside code,{" "}
              <span className="italic font-normal text-[var(--accent)]">
                precision inside code.
              </span>
            </h2>

            <div className="mt-10 flex gap-10 border-t border-[var(--line)] pt-6 font-mono">
              {PROFILE.languages.map((lang) => (
                <div key={lang.name}>
                  <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink)]">
                    {lang.name}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--accent)]">
                    {lang.level}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div data-reveal className="space-y-8 lg:col-span-7">
            <p className="font-display text-2xl font-normal leading-snug text-[var(--ink)] sm:text-3xl">
              Trained in computer science fundamentals, driven by building real
              software from scratch. I learn fastest at the edge of a hard
              problem — shipping tools that run clean, fast, and hold up under
              scrutiny.
            </p>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
              My background mixes CS foundations with high-volume operational
              discipline (150–200 daily customers and onboarding new hires at
              Carrefour) and early 3D/VR kitchen modeling. I&apos;m actively
              looking for a{" "}
              <span className="text-[var(--ink)]">
                junior developer role, apprenticeship, or dev training
              </span>{" "}
              where I can contribute immediately and keep raising the bar.
            </p>

            <div
              data-stagger-group
              className="grid gap-8 border-t border-[var(--line)] pt-8 sm:grid-cols-2"
            >
              {INTERESTS.map((item, idx) => (
                <div key={item.label} data-stagger-item>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
                    0{idx + 1} // {item.label}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SEC.05 — CONTACT & TD-PRESS */}
      <section
        id="contact"
        className="border-t border-[var(--line)] py-28 sm:py-36"
      >
        <div className="mx-auto grid max-w-[1440px] gap-16 px-6 sm:px-10 lg:grid-cols-12 lg:px-14">
          <div
            data-reveal
            className="flex flex-col justify-between lg:col-span-6"
          >
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--accent)]">
                05 // DIRECT DISPATCH
              </p>
              <h2 className="mt-4 font-display text-[clamp(3.2rem,7vw,6.4rem)] font-medium uppercase leading-[0.86] tracking-[-0.02em] text-[var(--ink)]">
                Ready to{" "}
                <span className="italic font-normal text-[var(--accent)]">
                  ship
                </span>
                <span className="text-[var(--blood)]">.</span>
              </h2>
              <p className="mt-6 max-w-md text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                Hiring a driven junior developer, apprentice, or trainee in
                Montpellier or remote? Copy my email in one click or print a
                custom pass on the right.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <CopyEmailButton variant="primary" />
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  <Mail
                    className="h-3.5 w-3.5 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <span>Mail App</span>
                </a>
                {PROFILE.cvUrl && (
                  <a
                    href={PROFILE.cvUrl}
                    download
                    className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-[var(--ink)] hover:border-[var(--ink)]"
                  >
                    <FileDown
                      className="h-3.5 w-3.5 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                    <span>CV PDF</span>
                  </a>
                )}
              </div>
            </div>

            <div className="mt-14 space-y-3 border-t border-[var(--line)] pt-6 font-mono text-xs text-[var(--ink-muted)]">
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between py-1 transition-colors hover:text-[var(--ink)]"
              >
                <span className="inline-flex items-center gap-2">
                  <Github
                    className="h-3.5 w-3.5 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  GITHUB
                </span>
                <span>github.com/{PROFILE.githubHandle}</span>
              </a>
              <a
                href={PROFILE.phoneHref}
                className="flex items-center justify-between py-1 transition-colors hover:text-[var(--ink)]"
              >
                <span className="inline-flex items-center gap-2">
                  <Phone
                    className="h-3.5 w-3.5 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  PHONE
                </span>
                <span>{PROFILE.phone}</span>
              </a>
              <div className="flex items-center justify-between py-1">
                <span className="inline-flex items-center gap-2">
                  <MapPin
                    className="h-3.5 w-3.5 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  LOCATION
                </span>
                <span>{PROFILE.location}</span>
              </div>
            </div>
          </div>

          <div data-reveal className="lg:col-span-6">
            <SpecTicketPrinter />
          </div>
        </div>
      </section>
    </div>
  );
}
