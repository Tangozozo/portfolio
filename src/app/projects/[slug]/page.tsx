import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from "lucide-react";
import { getProjectBySlug, PROJECTS } from "@/data/projects";
import { PROFILE } from "@/data/profile";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };
  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectCaseStudyPage({ params }: PageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const currentIdx = PROJECTS.findIndex((p) => p.slug === project.slug);
  const nextProject = PROJECTS[(currentIdx + 1) % PROJECTS.length];

  return (
    <article className="min-h-screen pt-28 pb-24 md:pt-36 md:pb-32">
      <div className="mx-auto max-w-5xl px-6 md:px-10">
        <Link
          href="/#work"
          className="link-underline inline-flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to selected work
        </Link>

        <header className="mt-10">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--ink-muted)]">
            <span className="text-[var(--accent)]">
              {project.index} / {project.year}
            </span>
            <span aria-hidden="true">·</span>
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.status}</span>
          </div>

          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-[var(--ink)] md:text-7xl">
            {project.title}
          </h1>

          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--ink-muted)] md:text-xl">
            {project.subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {project.repoUrl ? (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[var(--accent)]"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                View repository
              </a>
            ) : (
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 font-mono text-xs text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                GitHub profile (@{PROFILE.githubHandle})
              </a>
            )}
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                Live demo
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </header>

        {/* Cover visual */}
        <div className="relative mt-12 aspect-[16/9] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <Image
            src={project.image}
            alt={project.imageAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="object-cover"
            priority
          />
        </div>

        {/* Stack + Language telemetry */}
        <div className="mt-10 grid gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 p-6 md:grid-cols-2 md:p-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
              Tech Stack
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--ink)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {project.languages ? (
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                Codebase Breakdown
              </p>
              <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-[var(--bg)]">
                {project.languages.map((lang) => (
                  <div
                    key={lang.name}
                    style={{
                      width: `${lang.percent}%`,
                      backgroundColor: lang.color,
                    }}
                  />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-xs text-[var(--ink-muted)]">
                {project.languages.map((lang) => (
                  <span key={lang.name} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: lang.color }}
                      aria-hidden="true"
                    />
                    <span className="text-[var(--ink)]">{lang.name}</span>
                    <span>{lang.percent}%</span>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                Role & Scope
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[var(--ink)]">
                Solo developer — architecture, implementation, testing, and
                iteration.
              </p>
            </div>
          )}
        </div>

        {/* Case study narrative */}
        <div className="mt-16 space-y-14">
          <section className="grid gap-4 md:grid-cols-12">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] md:col-span-4">
              01 / Overview
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink)]/90 md:col-span-8 md:text-lg">
              {project.caseStudy.overview}
            </p>
          </section>

          <section className="grid gap-4 border-t border-[var(--border)] pt-12 md:grid-cols-12">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] md:col-span-4">
              02 / The Challenge
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-muted)] md:col-span-8">
              {project.caseStudy.challenge}
            </p>
          </section>

          <section className="grid gap-4 border-t border-[var(--border)] pt-12 md:grid-cols-12">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] md:col-span-4">
              03 / The Solution
            </h2>
            <div className="space-y-6 md:col-span-8">
              <p className="text-base leading-relaxed text-[var(--ink)]/90">
                {project.caseStudy.solution}
              </p>
              <ul className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/60 p-6 text-sm text-[var(--ink-muted)]">
                {project.caseStudy.architecture.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                      aria-hidden="true"
                    />
                    <span className="text-[var(--ink)]/90">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="grid gap-4 border-t border-[var(--border)] pt-12 md:grid-cols-12">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] md:col-span-4">
              04 / Key Takeaways
            </h2>
            <ul className="space-y-3 text-base text-[var(--ink-muted)] md:col-span-8">
              {project.caseStudy.learnings.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Next Project */}
        <div className="mt-20 border-t border-[var(--border)] pt-12">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            Next Project
          </p>
          <Link
            href={`/projects/${nextProject.slug}`}
            className="group mt-3 flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 p-6 transition-colors hover:border-[var(--accent)] md:p-8"
          >
            <div>
              <span className="font-mono text-xs text-[var(--accent)]">
                {nextProject.index} · {nextProject.category}
              </span>
              <h3 className="mt-2 font-display text-2xl font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)] md:text-4xl">
                {nextProject.title}
              </h3>
            </div>
            <ArrowRight
              className="h-6 w-6 text-[var(--ink-muted)] transition-transform duration-300 group-hover:translate-x-1.5 group-hover:text-[var(--accent)]"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
