"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  FileDown,
  Github,
  Mail,
  MapPin,
  Phone,
  Sparkles,
} from "lucide-react";
import { HeroCanvas } from "@/components/HeroCanvas";
import { CopyEmailButton } from "@/components/CopyEmailButton";
import { CAPABILITIES, INTERESTS, JOURNEY, PROFILE } from "@/data/profile";
import { PROJECTS } from "@/data/projects";

gsap.registerPlugin(ScrollTrigger);

export function HomeClient() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-enter]", {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.09,
        clearProps: "transform,opacity",
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 34,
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
            start: "top 82%",
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef}>
      {/* HERO */}
      <section className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden pt-24 pb-10">
        <HeroCanvas />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-12 md:px-10">
          <div
            data-hero-enter
            className="mb-8 inline-flex w-fit items-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)]/70 px-4 py-1.5 backdrop-blur-md"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
            </span>
            <span className="font-mono text-xs tracking-wide text-[var(--ink)]">
              {PROFILE.availability}
            </span>
          </div>

          <h1
            data-hero-enter
            className="max-w-5xl font-display text-[clamp(2.9rem,8.5vw,7.4rem)] font-extrabold leading-[0.92] tracking-[-0.035em] text-[var(--ink)]"
          >
            TANGUY
            <br />
            <span className="text-[var(--ink)]">DELALANDRE</span>
            <span className="text-[var(--accent)]">.</span>
          </h1>

          <div
            data-hero-enter
            className="mt-8 grid max-w-4xl gap-8 md:grid-cols-[1.2fr_auto] md:items-end"
          >
            <p className="max-w-xl text-lg leading-relaxed text-[var(--ink-muted)] md:text-xl">
              Self-driven{" "}
              <span className="font-medium text-[var(--ink)]">
                junior developer
              </span>{" "}
              based in Montpellier. Turning two years of computer science
              foundations into fast web apps, real-time Python tools, and
              high-craft interfaces.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/#work"
                className="btn-tactile inline-flex items-center gap-2.5 rounded-full bg-[var(--ink)] px-6 py-3.5 text-sm font-semibold text-[#070709] hover:bg-[var(--accent)]"
              >
                Explore work
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/#contact"
                className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg)]/60 px-6 py-3.5 text-sm font-medium text-[var(--ink)] backdrop-blur-md hover:border-[var(--ink)]"
              >
                Get in touch
              </Link>
            </div>
          </div>
        </div>

        <div
          data-hero-enter
          className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between border-t border-[var(--border)] px-6 pt-6 font-mono text-xs text-[var(--ink-muted)] md:px-10"
        >
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>{PROFILE.location}</span>
          </div>
          <div className="hidden items-center gap-6 sm:flex">
            <span>HTML · JS · Python · Next.js</span>
            <span>Interactive WebGL Hero</span>
          </div>
          <Link
            href="/#work"
            className="inline-flex items-center gap-1.5 text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
          >
            <span>Scroll</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* SELECTED WORK */}
      <section
        id="work"
        className="relative border-t border-[var(--border)] py-24 md:py-36"
      >
        <div className="mx-auto max-w-7xl px-6 md:px-10">
          <div
            data-reveal
            className="mb-16 flex flex-col justify-between gap-6 md:mb-24 md:flex-row md:items-end"
          >
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
                01 / Selected Work
              </p>
              <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-[var(--ink)] md:text-6xl">
                Built to run,
                <br />
                built to last.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[var(--ink-muted)] md:text-base">
              Every project here is a step forward in execution — from data
              pipelines and real-time monitors to WebGL engineering. More
              builds are actively in the pipeline.
            </p>
          </div>

          <div className="space-y-16 md:space-y-24">
            {PROJECTS.map((project, idx) => {
              const reversed = idx % 2 === 1;
              return (
                <article
                  key={project.slug}
                  data-reveal
                  className="group grid items-center gap-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/75 p-5 transition-colors duration-300 hover:border-[var(--border-strong)] md:grid-cols-12 md:gap-10 md:p-8"
                >
                  <Link
                    href={`/projects/${project.slug}`}
                    className={`relative block aspect-[16/10] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] md:col-span-7 ${
                      reversed ? "md:order-2" : ""
                    }`}
                  >
                    <Image
                      src={project.image}
                      alt={project.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 58vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      priority={idx === 0}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709]/60 via-transparent to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full border border-[var(--border-strong)] bg-[#070709]/80 px-3 py-1 font-mono text-[11px] text-[var(--ink)] backdrop-blur-md">
                      {project.index} · {project.year}
                    </span>
                  </Link>

                  <div
                    className={`flex flex-col justify-between md:col-span-5 ${
                      reversed ? "md:order-1" : ""
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-3 font-mono text-xs text-[var(--ink-muted)]">
                        <span>{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--accent)]">
                          {project.status}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--ink)] md:text-4xl">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="transition-colors duration-200 hover:text-[var(--accent)]"
                        >
                          {project.title}
                        </Link>
                      </h3>

                      <p className="mt-2 text-sm font-medium text-[var(--ink)]/85">
                        {project.subtitle}
                      </p>

                      <p className="mt-4 text-sm leading-relaxed text-[var(--ink-muted)]">
                        {project.summary}
                      </p>

                      {project.languages && (
                        <div className="mt-6">
                          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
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
                                  className="h-2 w-2 rounded-full"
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

                      <div className="mt-6 flex flex-wrap gap-2">
                        {project.stack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-muted)]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-8 flex items-center gap-4">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[var(--accent)]"
                      >
                        Read case study
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-underline font-mono text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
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

          {/* Active momentum banner */}
          <div
            data-reveal
            className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/40 px-6 py-6 sm:flex-row sm:items-center md:px-8"
          >
            <div className="flex items-start gap-3.5">
              <Sparkles
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]"
                aria-hidden="true"
              />
              <div>
                <p className="font-display text-lg font-bold text-[var(--ink)]">
                  In the Lab — More projects shipping soon
                </p>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Actively expanding my GitHub with full-stack web apps and
                  automation utilities. Follow progress directly on GitHub.
                </p>
              </div>
            </div>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tactile inline-flex shrink-0 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 font-mono text-xs text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              @{PROFILE.githubHandle}
            </a>
          </div>
        </div>
      </section>

      {/* CAPABILITIES & JOURNEY */}
      <section
        id="capabilities"
        className="bg-grid-subtle border-t border-[var(--border)] py-24 md:py-36"
      >
        <div className="mx-auto max-w-7xl px-6 md:px-10">
          <div data-reveal className="mb-16 max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
              02 / Capabilities & Journey
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-[var(--ink)] md:text-6xl">
              Strong fundamentals,
              <br />
              relentless execution.
            </h2>
          </div>

          <div
            data-stagger-group
            className="grid gap-6 md:grid-cols-3"
          >
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.index}
                data-stagger-item
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)]/90 p-7"
              >
                <div>
                  <span className="font-mono text-xs text-[var(--accent)]">
                    {cap.index}
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-bold text-[var(--ink)]">
                    {cap.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {cap.description}
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap gap-2 border-t border-[var(--border)] pt-5">
                  {cap.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-md bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink)]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Journey Timeline */}
          <div data-reveal className="mt-20">
            <h3 className="mb-8 font-mono text-xs uppercase tracking-[0.22em] text-[var(--ink-muted)]">
              Background & Experience
            </h3>
            <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--bg)]/90">
              {JOURNEY.map((entry) => (
                <div
                  key={`${entry.organization}-${entry.period}`}
                  className="grid gap-4 p-6 md:grid-cols-12 md:gap-8 md:p-8"
                >
                  <div className="md:col-span-3">
                    <p className="font-mono text-xs text-[var(--accent)]">
                      {entry.period}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                      {entry.kind} · {entry.location}
                    </p>
                  </div>
                  <div className="md:col-span-9">
                    <h4 className="font-display text-xl font-bold text-[var(--ink)]">
                      {entry.title}{" "}
                      <span className="font-normal text-[var(--ink-muted)]">
                        — {entry.organization}
                      </span>
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {entry.summary}
                    </p>
                    <ul className="mt-4 space-y-1.5 text-sm text-[var(--ink)]/90">
                      {entry.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2.5">
                          <span
                            className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]"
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

      {/* ABOUT */}
      <section
        id="about"
        className="border-t border-[var(--border)] py-24 md:py-36"
      >
        <div className="mx-auto grid max-w-7xl gap-14 px-6 md:grid-cols-12 md:px-10">
          <div data-reveal className="md:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
              03 / About
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-[var(--ink)] md:text-5xl">
              Precision outside
              <br />
              code, precision
              <br />
              inside code.
            </h2>

            <div className="mt-8 flex flex-wrap gap-3">
              {PROFILE.languages.map((lang) => (
                <div
                  key={lang.name}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5"
                >
                  <p className="font-mono text-xs text-[var(--ink)]">
                    {lang.name}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {lang.level}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div data-reveal className="space-y-6 md:col-span-7">
            <p className="text-lg leading-relaxed text-[var(--ink)]">
              After two years in a Computer Science degree (BUT Informatique), I
              chose to double down on building real software independently —
              learning fastest by shipping projects from scratch and solving
              concrete technical problems.
            </p>
            <p className="text-base leading-relaxed text-[var(--ink-muted)]">
              My background combines computer science fundamentals with
              high-pressure operational rigor (managing 150–200 customers a day
              and training new hires at Carrefour) and early hands-on 3D/VR
              modeling experience. I&apos;m currently looking for a{" "}
              <span className="text-[var(--ink)]">
                junior developer role, apprenticeship, or structured dev
                training
              </span>{" "}
              where I can contribute quickly and keep raising my bar alongside
              experienced engineers.
            </p>

            <div
              data-stagger-group
              className="grid gap-4 pt-4 sm:grid-cols-2"
            >
              {INTERESTS.map((item) => (
                <div
                  key={item.label}
                  data-stagger-item
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-5"
                >
                  <p className="font-display text-base font-bold text-[var(--ink)]">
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

      {/* CONTACT FINALE */}
      <section
        id="contact"
        className="relative overflow-hidden border-t border-[var(--border)] bg-[var(--surface)]/50 py-24 md:py-36"
      >
        <div
          className="pointer-events-none absolute -top-40 right-0 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, var(--accent) 0%, transparent 70%)",
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-6 md:px-10">
          <div data-reveal className="max-w-4xl">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
              04 / Contact
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.4rem,6.8vw,5.6rem)] font-extrabold leading-[0.95] tracking-[-0.03em] text-[var(--ink)]">
              Let&apos;s build something
              <br />
              worth shipping<span className="text-[var(--accent)]">.</span>
            </h2>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--ink-muted)] md:text-lg">
              Hiring a motivated junior developer, apprentice, or trainee in
              Montpellier or remote? Reach out directly — I reply fast.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <CopyEmailButton variant="primary" />
              <a
                href={`mailto:${PROFILE.email}`}
                className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-6 py-4 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <Mail className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                Open mail app
              </a>
              {PROFILE.cvUrl && (
                <a
                  href={PROFILE.cvUrl}
                  download
                  className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-6 py-4 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  <FileDown className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  Download CV
                </a>
              )}
            </div>

            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-[var(--border)] pt-8 font-mono text-xs text-[var(--ink-muted)]">
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-[var(--ink)]"
              >
                <Github className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                github.com/{PROFILE.githubHandle}
              </a>
              <a
                href={PROFILE.phoneHref}
                className="inline-flex items-center gap-2 transition-colors hover:text-[var(--ink)]"
              >
                <Phone className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                {PROFILE.phone}
              </a>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                {PROFILE.location}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
